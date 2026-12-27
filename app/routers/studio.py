import asyncio,collections,fcntl,io,ipaddress,json,os,re,secrets,socket,sqlite3,ssl,tempfile,time,zipfile
from contextlib import closing
from pathlib import Path
from typing import Literal
import aiohttp
from fastapi import APIRouter,Depends,HTTPException,Request,Response
from pydantic import BaseModel,Field,SecretStr
from . import sales_bot as bot,my_domains as routes
from app import my_domains as domains

router=APIRouter(prefix="/api/studio",dependencies=[Depends(bot.select_slot)])
traffic=collections.defaultdict(lambda:[0,0])

def count(host,size,done):
    traffic[host][0]+=int(done)
    traffic[host][1]+=size

def atomic(path,body):
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as f:f.write(body)
    os.replace(f.name,path)

def now():return int(time.time())

def clean_host(s):
    if not re.fullmatch('[a-z0-9.-]+',s):raise HTTPException(422)
    return domains.validate_host(s)

async def tls(host):
    async with asyncio.timeout(8):
        records=await asyncio.get_running_loop().getaddrinfo(host,443,type=socket.SOCK_STREAM)
        addr=ipaddress.ip_address(records[0][4][0])
        if not addr.is_global or addr.is_multicast or addr.is_reserved:raise ValueError()
        _,writer=await asyncio.open_connection(str(addr),443,ssl=ssl.create_default_context(),server_hostname=host)
        try:
            cert=writer.get_extra_info("ssl_object").getpeercert()
            return int(ssl.cert_time_to_seconds(cert["notAfter"]))
        finally:writer.close()

async def check(r,target):
    dns=await routes.verify_dns(r,target)
    expiry=0
    if dns:
        try:expiry=await tls(r['host'])
        except (ValueError,OSError,TimeoutError):pass
    regions={}
    if dns and r.get('verified'):
        try:
            probes=json.loads(os.getenv('FARS_HTTPS_PROBES','{}'))
            async def ping(name,url):
                if not isinstance(url,str) or not url.startswith('https://'):return
                try:
                    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=7)) as c:
                        async with c.get(url,params={'host':r['host']},allow_redirects=False) as res:
                            regions[str(name)[:32]]=res.status==200 and (await res.json()).get('ok') is True
                except Exception:regions[str(name)[:32]]=None
            await asyncio.gather(*(ping(n,u) for n,u in list(probes.items())[:8]))
        except (ValueError,TypeError,AttributeError):pass
    return dict(dns=dns,tls=expiry,healthy=bool(dns and expiry),regions=regions,at=now())

def record(key,host,result,proof):
    def save(d):
        for r in d['records'].get(key,{}).values():
            if r['host']!=host or r['proof']!=proof:continue
            r.update(result)
            if result['dns'] and not r['verified']:r['enroll_until']=now()+900
            r['failures']=0 if result['healthy'] else r.get('failures',0)+1
            r['checks']=(r.get('checks',[])+[[result['at'],result['healthy']]])[-288:]
    domains.update(save)

class DomainOp(BaseModel):
    action:Literal['limit','check','failover','cloudflare','branding','alerts','expiry']
    host:str=Field('',max_length=253)
    admin:int=Field(0,ge=0)
    limit:int=Field(6,ge=1,le=20)
    enabled:bool=False
    token:SecretStr=SecretStr('')
    zone:str=Field('',max_length=32)
    expiry:int=Field(0,ge=0,le=4102444800)
    brand:str=Field('',max_length=48)
    logo:str=Field('',max_length=250)

async def authorize(a):
    if not (a.is_owner or domains.granted(a.id)) or not await domains.premium_active():raise HTTPException(403)

@router.get('/domains')
async def stats(a=Depends(routes.identity)):
    await authorize(a)
    d=domains.read()
    key=str(a.id or 0)
    return dict(events=d.get('events',{}).get(key,[]),brand=d.get('brands',{}).get(key,{}),
        admins=[dict(id=i,limit=d.get('limits',{}).get(str(i),6),hosts=[r['host'] for r in d['records'].get(str(i),{}).values()]) for i in d['permissions']] if a.is_owner else [])

@router.get('/qr')
async def qr(host:str,a=Depends(routes.identity)):
    await authorize(a)
    import qrcode,qrcode.image.svg
    from config import dashboard_settings
    for kind,r in domains.read()['records'].get(str(a.id or 0),{}).items():
        if r['host']==host and r['active']:
            url='https://'+host+('/'+dashboard_settings.path.strip('/')+'/' if kind.startswith('panel') else '/')
            f=io.BytesIO()
            qrcode.make(url,image_factory=qrcode.image.svg.SvgPathImage).save(f)
            return Response(f.getvalue(),media_type='image/svg+xml')
    raise HTTPException(404)

async def cf(cmd,r,target):
    if not re.fullmatch('[a-fA-F0-9]{32}',cmd.zone) or not target:raise HTTPException(422)
    token=cmd.token.get_secret_value().strip()
    if not re.fullmatch('[a-zA-Z0-9_-]{20,200}',token):raise HTTPException(422)
    url='https://api.cloudflare.com/client/v4/zones/'+cmd.zone+'/dns_records'
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=12),headers={'Authorization':'Bearer '+token}) as c:
        for kind,name,value in [('TXT','_fars.'+r['host'],'fars='+r['proof']),('CNAME',r['host'],target)]:
            async with c.get(url,params={'name':name,'type':kind},allow_redirects=False) as res:
                if res.status!=200:raise HTTPException(502)
                rows=(await res.json())['result']
            if any(row['content'].strip('"').rstrip('.')==value for row in rows):continue
            if rows and kind=='CNAME':raise HTTPException(409,'Existing CNAME')
            async with c.post(url,json=dict(type=kind,name=name,content=value,ttl=1,proxied=False),allow_redirects=False) as res:
                if res.status not in (200,201) or not (await res.json()).get('success'):raise HTTPException(502)
    return {'created':True}

@router.post('/domains')
async def control(cmd:DomainOp,a=Depends(routes.identity)):
    await authorize(a)
    key=str(a.id or 0)
    if cmd.action=='limit':
        if not a.is_owner:raise HTTPException(403)
        domains.update(lambda d:d.setdefault('limits',{}).update({str(cmd.admin):cmd.limit}))
        return {'saved':True}
    if cmd.action=='branding':
        if cmd.logo and not re.fullmatch(r'https://[a-zA-Z0-9.-]+/[a-zA-Z0-9_./-]+\.(png|webp|jpg)',cmd.logo):raise HTTPException(422)
        domains.update(lambda d:d.setdefault('brands',{}).update({key:dict(brand=cmd.brand,logo=cmd.logo)}))
        return {'saved':True}
    data=domains.read()
    for k,r in data['records'].get(key,{}).items():
        if r['host']!=cmd.host:continue
        target=(await routes.effective(data))[k.rstrip('0123456789')]
        if cmd.action=='cloudflare':return await cf(cmd,r,target)
        if cmd.action=='check':
            result=await check(r,target)
            record(key,cmd.host,result,r['proof'])
            return result
        if cmd.action=='alerts' and not a.is_owner:raise HTTPException(403)
        def toggle(d):
            entry=d['records'][key].get(k)
            if not entry or entry['proof']!=r['proof']:raise HTTPException(409)
            entry[cmd.action]=cmd.expiry if cmd.action=='expiry' else cmd.enabled
        domains.update(toggle)
        return {'saved':True}
    raise HTTPException(404)

@router.get('/brand')
async def public_brand():
    i=domains.panel_admin.get()
    return domains.read().get('brands',{}).get(str(i),{}) if i is not None else {}

class Task(BaseModel):
    action:Literal['summary','price','ban','reseller','gift','discount','settings','label','reply','schedule','backup','preview','message','report','title','toggle','cost','admins']
    key:int=Field(0,ge=0,le=9007199254740991)
    amount:int=Field(0,ge=0,le=10**12)
    text:str=Field('',max_length=2000)
    days:int=Field(7,ge=1,le=365)
    page:int=Field(0,ge=0,le=100000)
    password:SecretStr=SecretStr('')
    telegram:bool=False

def options(d):
    return bot.base/('automation-'+bot.bot_id(d)+'.json')

def prefs(d):
    path=options(d)
    return json.loads(path.read_bytes()) if path.exists() else {}

def archive(d):
    return bot.base/('history-'+bot.bot_id(d))

def seal(data,password):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.scrypt import Scrypt
    if len(password)<12 or len(password)>256:raise HTTPException(422,'Password length')
    salt=os.urandom(16)
    nonce=os.urandom(12)
    key=Scrypt(salt=salt,length=32,n=2**15,r=8,p=1).derive(password.encode())
    return b'FARS147'+salt+nonce+AESGCM(key).encrypt(nonce,data,b'FARS147')

def unseal(data,password):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    from cryptography.hazmat.primitives.kdf.scrypt import Scrypt
    if not data.startswith(b'FARS147'):return data
    try:
        key=Scrypt(salt=data[7:23],length=32,n=2**15,r=8,p=1).derive(password.encode())
        return AESGCM(key).decrypt(data[23:35],data[35:],b'FARS147')
    except Exception:raise HTTPException(422,'Invalid encrypted backup') from None

def make_backup(d,path,password=''):
    with tempfile.TemporaryDirectory(dir=bot.base) as tmp:
        f=Path(tmp)/'bot.zip'
        bot.bot_zip(path,d,f,Path(tmp))
        data=f.read_bytes()
        if password:data=seal(data,password)
    folder=archive(d)
    name=str(now())+'-'+secrets.token_hex(4)+('.fars' if password else '.zip')
    atomic(folder/name,data)
    for old in sorted(folder.glob('*.*'))[:-14]:old.unlink(missing_ok=True)
    return name

def summary(c,d,cmd):
    def rows(sql,*args):
        return [dict(x) for x in c.execute(sql,args)]
    skip=cmd.page*25
    values=prefs(d)
    series=rows("""SELECT date(created) day,sum(amount) total,count(*) orders FROM payments
        WHERE status='spent' AND method='wallet' AND date(created)>=date('now',?) GROUP BY day ORDER BY day""",f'-{cmd.days-1} days')
    sales=sum(x['total'] for x in series)
    cost=values.get('cost',{}).get(str(cmd.days),0)
    h=bot.base/'status/history'
    return dict(admins=d.get('extra_admins',[]),sales=sales,cost=cost,net=sales-cost,series=series,
        products=rows('SELECT id,title,price,active,gb,days FROM products ORDER BY id DESC LIMIT 25 OFFSET ?',skip),
        users=rows('SELECT id,username,balance,ref_earned,banned,is_reseller,reseller_pct,lang FROM users ORDER BY id DESC LIMIT 25 OFFSET ?',skip),
        tickets=rows('SELECT id,user_id,subject,status FROM tickets ORDER BY id DESC LIMIT 25 OFFSET ?',skip),
        payments=rows('SELECT id,user_id,amount,status,method,created FROM payments ORDER BY id DESC LIMIT 25 OFFSET ?',skip),
        codes=rows('SELECT id,code,kind,amount,percent,used,max_uses,active FROM codes ORDER BY id DESC LIMIT 25 OFFSET ?',skip),
        buttons=rows('SELECT id,label FROM menu_buttons ORDER BY id LIMIT 25 OFFSET ?',skip),
        options=rows("SELECT key,value FROM settings WHERE key IN ('trial_enabled','auto_renew_enabled','trial_max','trial_gap_hours','trial_need_verify','new_user_notify')"),
        backups=[f.name for f in sorted(archive(d).glob('*.*'),reverse=True)],
        logs=h.read_text().splitlines()[-30:] if h.exists() else [],telegram=values.get("telegram",False),schedule=values.get('hours',0),next=values.get('next'),delivery=values.get('delivery'))

def execute(request,a,cmd):
    with bot.backup_lock(request,a) as (d,path):
        v=prefs(d)
        if cmd.action=='admins':
            if not d.get('paused') or bot.state().get('state')!='paused':raise HTTPException(409)
            ids=cmd.text.strip().split(',')
            if not cmd.text.strip():ids=[]
            if len(ids)>10 or any(not re.fullmatch('[1-9][0-9]{0,15}',x.strip()) for x in ids):raise HTTPException(422)
            d['extra_admins']=sorted({int(x) for x in ids})
            d['revision']=secrets.token_hex(12)
            bot.save(d)
            return {'saved':True}
        if cmd.action=='schedule':
            if cmd.amount not in (0,1,6,12,24,168):raise HTTPException(422)
            v.update(hours=cmd.amount,next=now()+cmd.amount*3600,telegram=cmd.telegram)
            if cmd.telegram and not os.getenv("FARS_BACKUP_PASSWORD"):raise HTTPException(422,"Set FARS_BACKUP_PASSWORD")
        elif cmd.action=='cost':
            v.setdefault('cost',{})[str(cmd.days)]=cmd.amount
        elif cmd.action=='backup':
            return dict(file=make_backup(d,path,cmd.password.get_secret_value()))
        elif cmd.action=='message':
            if v.get('message'):raise HTTPException(409,'Broadcast pending')
            if not cmd.text.strip():raise HTTPException(422)
            v['message']=dict(text=cmd.text,after=cmd.amount or now(),cursor=0,sent=0,failed=0)
        else:
            with closing(sqlite3.connect(path,timeout=3)) as c,c:
                c.row_factory=sqlite3.Row
                c.execute('PRAGMA trusted_schema=OFF')
                if cmd.action=='summary':return summary(c,d,cmd)
                if cmd.action=='price':
                    changed=c.execute('UPDATE products SET price=? WHERE id=?',(cmd.amount,cmd.key))
                elif cmd.action=='toggle':
                    changed=c.execute('UPDATE products SET active=? WHERE id=?',(bool(cmd.amount),cmd.key))
                elif cmd.action=='ban':
                    changed=c.execute('UPDATE users SET banned=? WHERE id=? AND id!=?',(bool(cmd.amount),cmd.key,d['admin_id']))
                elif cmd.action=='reseller' and cmd.amount<=100:
                    changed=c.execute('UPDATE users SET is_reseller=?,reseller_pct=? WHERE id=?',(bool(cmd.amount),cmd.amount,cmd.key))
                elif cmd.action in ('gift','discount') and re.fullmatch('[A-Za-z0-9_-]{4,32}',cmd.text) and cmd.amount>0:
                    if cmd.action=='discount' and cmd.amount>100:raise HTTPException(422)
                    changed=c.execute('INSERT OR IGNORE INTO codes(code,kind,amount,percent,max_uses) VALUES(?,?,?,?,?)',(cmd.text.upper(),cmd.action,cmd.amount if cmd.action=='gift' else 0,cmd.amount if cmd.action=='discount' else 0,cmd.key or 1))
                elif cmd.action=='settings' and cmd.text in ('trial_enabled','auto_renew_enabled','trial_max','trial_gap_hours','trial_need_verify','new_user_notify'):
                    if cmd.amount>(10000 if cmd.text in ('trial_max','trial_gap_hours') else 1):raise HTTPException(422)
                    changed=c.execute('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)',(cmd.text,str(cmd.amount)))
                elif cmd.action in ('title','label') and re.fullmatch(r'[^<>\n]{1,80}',cmd.text):
                    changed=c.execute('UPDATE products SET title=? WHERE id=?' if cmd.action=='title' else 'UPDATE menu_buttons SET label=? WHERE id=?',(cmd.text,cmd.key))
                elif cmd.action=='reply' and cmd.text.strip():
                    changed=c.execute('INSERT INTO ticket_msgs(ticket_id,sender,text) SELECT id,?,? FROM tickets WHERE id=?',('admin',cmd.text,cmd.key))
                    c.execute('UPDATE tickets SET updated=? WHERE id=?',(now(),cmd.key))
                else:raise HTTPException(422)
                if changed.rowcount!=1:raise HTTPException(409)
                return {'saved':True}
        atomic(options(d),json.dumps(v).encode())
        return {'saved':True}

@router.post('/bot')
async def manage(cmd:Task,request:Request,a=Depends(bot.owner)):
    try:return await asyncio.to_thread(execute,request,a,cmd)
    except sqlite3.Error:raise HTTPException(409,'Database busy or schema incompatible') from None

@router.post('/history/{name}')
async def get_backup(name:str,request:Request,a=Depends(bot.owner)):
    if not re.fullmatch(r'[0-9]+-[a-f0-9]{8}\.(zip|fars)',name):raise HTTPException(404)
    with bot.backup_lock(request,a) as (d,_):
        p=archive(d)/name
        if not p.is_file():raise HTTPException(404)
        return Response(p.read_bytes(),media_type='application/octet-stream',headers={'Cache-Control':'no-store'})

@router.post('/preview')
async def preview(request:Request,a=Depends(bot.owner)):
    with bot.backup_lock(request,a) as (d,_):pass
    blob=bytearray()
    async for b in request.stream():
        if len(blob)+len(b)>65*1048576:raise HTTPException(413)
        blob.extend(b)
    raw=await asyncio.to_thread(unseal,bytes(blob),request.headers.get('x-backup-password',''))
    with tempfile.TemporaryDirectory(dir=bot.base) as tmp:
        p=Path(tmp)/'incoming'
        try:
            bot.extract_bot(io.BytesIO(raw),p,d)
            bot.schema(p)
            with closing(sqlite3.connect(p.as_uri()+'?immutable=1',uri=True)) as c:
                c.execute('PRAGMA trusted_schema=OFF')
                return {t:c.execute('SELECT count(*) FROM '+t).fetchone()[0] for t in ('users','products','payments','tickets')}
        except Exception:raise HTTPException(422,'Invalid backup') from None

async def telegram(d,chat,text,file=None):
    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=50)) as c:
            body={'chat_id':str(chat)}
            if file:
                if file.stat().st_size>49*1048576:return False
                form=aiohttp.FormData()
                form.add_field('chat_id',str(chat))
                form.add_field('document',file.read_bytes(),filename=file.name)
                body=form
            else:body['text']=text
            async with c.post('https://api.telegram.org/bot'+d['token']+('/sendDocument' if file else '/sendMessage'),data=body,allow_redirects=False) as response:
                return response.status==200 and bool((await response.json()).get('ok'))
    except Exception:return False

def work_due():
    if not bot.config.is_file():return
    with (bot.base/'setup.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        d=bot.read()
        if not d or not options(d).is_file():return
        v=prefs(d)
        path=bot.base.parent/bot.MEMBER
        if not path.is_file() or path.is_symlink() or path.parent.is_symlink():return
        if v.get('hours') and v.get('next',0)<=now():
            password=os.getenv('FARS_BACKUP_PASSWORD','')
            if v.get('telegram') and not password:raise ValueError()
            file=make_backup(d,path,password)
            v['next']=now()+v['hours']*3600
            atomic(options(d),json.dumps(v).encode())
            if v.get('telegram') or (password and os.getenv('FARS_DROPBOX_TOKEN')):return d,archive(d)/file,None
        m=v.get('message')
        if m and m['after']<=now() and not d.get('paused'):
            with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True)) as c:
                rows=c.execute('SELECT id FROM users WHERE banned=0 AND id>? ORDER BY id LIMIT 20',(m['cursor'],)).fetchall()
            if rows:m['cursor']=rows[-1][0]
            else:v.pop('message',None)
            atomic(options(d),json.dumps(v).encode())
            if rows:return d,None,(m['text'],rows)

async def maintain():
    if not domains.root.exists() and not any((bot.sales_root(i)/'sales/settings.json').exists() for i in range(3)):return
    if not await domains.premium_active():return
    for i in range(3):
        marker=bot.slot.set(i)
        try:
            job=await asyncio.to_thread(work_due)
            if job:
                d,file,msg=job
                if file:
                    delivered=await telegram(d,d['admin_id'],'',file) if prefs(d).get('telegram') else None
                    cloud=None
                    token=os.getenv('FARS_DROPBOX_TOKEN')
                    if token and file.suffix=='.fars':
                        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=90)) as client:
                            headers={'Authorization':'Bearer '+token,'Content-Type':'application/octet-stream',
                                'Dropbox-API-Arg':json.dumps({'path':'/fars-'+bot.bot_id(d)+'-'+file.name,'mode':'add'})}
                            async with client.post('https://content.dropboxapi.com/2/files/upload',headers=headers,data=file.read_bytes(),allow_redirects=False) as res:
                                cloud=res.status==200
                    with (bot.base/'setup.lock').open('a') as lock:
                        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
                        v=prefs(d)
                        v['delivery']=' · '.join(k+(' ✓' if x else ' ×') for k,x in [('Telegram',delivered),('Dropbox',cloud)] if x is not None)
                        atomic(options(d),json.dumps(v).encode())
                if msg:
                    for uid, in msg[1]:
                        if bot.read().get('generation')!=d['generation']:break
                        await telegram(d,uid,msg[0])
                        await asyncio.sleep(.08)
        except Exception:
            atomic(bot.base/'status/automation-error',str(now()).encode())
        finally:bot.slot.reset(marker)
    d=domains.read()
    targets=await routes.effective(d)
    for key,pair in d['records'].items():
        for k,r in pair.items():
            if not r['active'] or now()-r.get('at',0)<300:continue
            result=await check(r,targets[k.rstrip('0123456789')])
            record(key,r['host'],result,r['proof'])
            due=bool(r.get('expiry') and r['expiry']-now()<1209600)
            if r.get('alerts') and ((due and now()//86400!=r.get('at',0)//86400) or r.get('healthy')!=result['healthy'] or (result['tls'] and 0<result['tls']-now()<604800 and now()//86400!=r.get('at',0)//86400)):
                conf=bot.read()
                if conf:await telegram(conf,conf['admin_id'],r['host']+(' · Domain expires soon' if due else '')+' · '+('Offline' if not result['healthy'] else 'TLS expires soon' if result['tls']-now()<604800 else 'Online'))

async def scheduler():
    while True:
        await asyncio.sleep(30)
        try:
            if traffic:
                delta=dict(traffic)
                traffic.clear()
                def flush(d):
                    for pair in d['records'].values():
                        for r in pair.values():
                            hits,size=delta.get(r['host'],(0,0))
                            r['hits']=r.get('hits',0)+hits
                            r['bytes']=r.get('bytes',0)+size
                domains.update(flush)
            if not bot.data_dir().is_dir():continue
            with (bot.data_dir()/'studio.lock').open('a') as lock:
                fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
                await maintain()
        except Exception:
            import logging
            logging.getLogger(__name__).warning("Studio maintenance failed")

@router.get('/certificate')
async def allow_certificate(domain:str):
    host=clean_host(domain.lower())
    data=domains.read()
    for pair in data['records'].values():
        for k,r in pair.items():
            if host!=r['host'] or not (r['active'] or r.get('enroll_until',0)>now()):continue
            if await domains.premium_active() and await routes.verify_dns(r,(await routes.effective(data))[k.rstrip('0123456789')]):
                return Response(status_code=200,headers={'Cache-Control':'no-store'})
    raise HTTPException(403)

@router.get('/health')
async def health(a=Depends(routes.identity)):
    await authorize(a)
    targets=await routes.effective(domains.read())
    async def probe(target):
        if not target:return 'unset'
        try:return await tls(target)
        except (OSError,ValueError,TimeoutError):return 'failed'
    if not a.is_owner:return {'panel':'configured' if targets['panel'] else 'unset','sub':'configured' if targets['sub'] else 'unset'}
    return {k:await probe(h) for k,h in targets.items()}

import os,json,secrets,tempfile,time,fcntl
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import APIRouter,Depends,HTTPException,Response,Request
from pydantic import BaseModel,Field,SecretStr
from app.db import get_db
from app.models.api_key import APIKeyCreate
from .api_key import api_key_operator
from .authentication import get_current,get_current_session
from .premium import require_split


def data_dir():
    mounts={line.split()[4] for line in Path('/proc/self/mountinfo').read_text().splitlines()}
    return Path('/var/lib/fars-panel' if '/var/lib/fars-panel' in mounts else '/var/lib/pasarguard')
from contextvars import ContextVar
slot=ContextVar("sales_slot",default=0)
def sales_root(i):
    return data_dir()/("sales-instance-"+str(i)) if i else data_dir()

class SlotPath:
    def __init__(self,relative):
        self.relative=relative
    def path(self):
        return sales_root(slot.get())/self.relative
    def __fspath__(self):
        return str(self.path())
    def __truediv__(self,key):
        return self.path()/key
    def __getattr__(self,key):
        return getattr(self.path(),key)

async def select_slot(request:Request):
    index=request.headers.get("x-fars-bot","0")
    if index not in ("0","1","2"):raise HTTPException(422,"Bot")
    marker=slot.set(int(index))
    try:yield
    finally:slot.reset(marker)

base=SlotPath("sales")
config=SlotPath('sales/settings.json')

router=APIRouter(prefix="/api/sales-bot",dependencies=[Depends(select_slot)])

class Setup(BaseModel):
    token:SecretStr
    admin_id:int=Field(strict=True,ge=1,le=9007199254740991)

def read():
    return json.loads(config.read_text()) if config.exists() else {}

def save(d):
    with tempfile.NamedTemporaryFile('w',dir=base,delete=False) as f:
        json.dump(d,f)
    os.replace(f.name,config)

def state():
    try:
        h=json.loads((base/'status'/'state.json').read_text())
        if time.time()-h['at']<40:
            return h
    except (OSError,ValueError,KeyError,TypeError):
        pass
    return {'state':'offline'}

async def owner(admin=Depends(get_current_session)):
    if not admin.is_owner:raise HTTPException(403,"Owner required")
    await require_split()
    return admin

@router.get('/access')
async def access(response:Response,admin=Depends(get_current)):
    await require_split()
    response.headers['Cache-Control']='no-store'
    return {'enabled':True}

@router.get('/setup')
async def setup(response:Response,admin=Depends(owner)):
    response.headers['Cache-Control']='no-store'
    d=read()
    h=state()
    try:last_restart=int((base/'status'/'restart-minute').read_text())*60 if d else None
    except (OSError,ValueError):last_restart=None
    if slot.get() and not d and state()['state']=='offline':
        h={'state':'idle'}
    if not d and h['state']!='offline':h={'state':'idle'}
    return dict(enabled=True,previous_backup=bool(d and (base/('before-restore-'+bot_id(d)+'.zip')).is_file()),configured=bool(d),revision=d.get('revision',d.get('generation')),paused=d.get('paused',False),cron=d.get('cron',''),last_restart=last_restart,admin_id=d.get('admin_id'),username=d.get('username'),state=h['state'] if h['state']=='offline' or h.get('generation')==d.get('generation') else 'waiting')

@router.post('/setup')
async def activate(data:Setup,request:Request,admin=Depends(owner),db=Depends(get_db)):
    origin=request.headers.get('origin','')
    u=urlsplit(origin)
    if u.scheme!='https' or not u.hostname or u.username or u.password or u.netloc.lower()!=request.headers.get('host','').lower() or u.path or u.query or u.fragment:
        raise HTTPException(400,'HTTPS origin required')
    token=data.token.get_secret_value().strip()
    import re
    if not re.fullmatch(r'[0-9]{5,16}:[a-zA-Z0-9_-]{30,100}',token):
        raise HTTPException(400,'Invalid token')
    if not slot.get() and state()['state']=='offline':raise HTTPException(503,'Worker offline')

    base.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (data_dir()/'sales-enroll.lock').open('a') as fleet,(base/'setup.lock').open('a') as lock:
        try:fcntl.flock(fleet,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:raise HTTPException(409,'Setup busy')
        for i in range(3):
            other=sales_root(i)/'sales/settings.json'
            if i!=slot.get() and other.exists() and json.loads(other.read_bytes())['token'].split(':')[0]==token.split(':')[0]:
                raise HTTPException(409,'Already connected')
        try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:raise HTTPException(409,'Setup busy')
        d=read()
        if d and (d['url']!=origin or d['owner']!=admin.id):
            raise HTTPException(409,'Owner or domain changed')
        if d and d.get('token','').partition(':')[0]!=token.partition(':')[0]:
            raise HTTPException(409,'Delete the previous bot before connecting another')
        if not d:
            permissions=dict(users=dict(create=True,read=True,update=True,delete=True,reset_usage=True,revoke_sub=True),
                admins=dict(create=True,read=True,update=True,reset_usage=True),groups=dict(read=True,read_simple=True),
                admin_roles=dict(read=True,read_simple=True))
            k=await api_key_operator.create_api_key(db,admin=admin,model=APIKeyCreate(name='FARS BOT '+secrets.token_hex(5),inherit_permissions=False,permissions=permissions))
            d=dict(url=origin,owner=admin.id,key_id=k.id,key=k.api_key)
        d.update(revision=secrets.token_hex(12),token=token,admin_id=data.admin_id,generation=secrets.token_hex(12))
        with tempfile.NamedTemporaryFile("w",dir=base.parent,delete=False) as g:
            json.dump([admin.id,d["key_id"]],g)
        os.replace(g.name,base.parent/".sales-grant")
        save(d)
    return {'state':'waiting'}

from typing import Literal
from app.db.crud.api_key import get_api_key_by_id

class Control(BaseModel):
    action:Literal['pause','resume','restart','schedule','delete']
    revision:str=Field(min_length=12,max_length=64)
    cron:str=Field(default='',max_length=32)
    confirm:str=''

def validate_cron(value):
    import re
    if value and not re.fullmatch(r'(?:[0-9]|[1-5][0-9]) (?:[0-9]|1[0-9]|2[0-3]|\*/(?:1|2|3|4|6|8|12)) \* \* (?:\*|[0-6])',value):
        raise HTTPException(422,'Invalid UTC restart schedule')
    return value

@router.post('/control')
async def control(data:Control,request:Request,admin=Depends(owner),db=Depends(get_db)):
    base.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (base/'setup.lock').open('a') as lock:
        try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:raise HTTPException(409,'Setup busy')
        d=read()
        if not d or data.revision!=d.get('revision',d['generation']):
            raise HTTPException(409,'Reload bot settings')
        origin=request.headers.get('origin','')
        if d['owner']!=admin.id or not origin.startswith('https://') or origin!=d['url'] or urlsplit(origin).netloc.lower()!=request.headers.get('host','').lower():
            raise HTTPException(403,'Owner and HTTPS origin required')
        action=data.action
        if action=='delete':
            h=state()
            if data.confirm!='DELETE' or not d.get('paused') or h.get('generation')!=d['generation'] or h['state']!='paused':
                raise HTTPException(409,'Pause bot before deleting')
            key=await get_api_key_by_id(db,d['key_id'])
            if key:
                if key.admin_id!=admin.id or not key.name.startswith('FARS BOT '):
                    raise HTTPException(409,'Check key ownership')
                await api_key_operator.delete_api_key(db,admin=admin,key_id=d['key_id'])
            folder=base.parent/'sales-bot-data'
            if folder.exists():
                folder.rename(base.parent/('archived-bot-'+secrets.token_hex(10)))
            (base.parent/'.sales-grant').unlink(missing_ok=True)
            (base/'status'/'restart-minute').unlink(missing_ok=True)
            config.unlink()
            return {'state':'idle'}
        if action=='schedule':
            d['cron']=validate_cron(data.cron)
        else:
            if action=='restart' and d.get('paused'):raise HTTPException(409,'Paused')
            d.update(paused=action=='pause',generation=secrets.token_hex(12))
        d['revision']=secrets.token_hex(12)
        save(d)
        return {'state':'waiting'}

from contextlib import closing,contextmanager
import asyncio,sqlite3,zipfile,hashlib,shutil
from starlette.responses import FileResponse
from starlette.background import BackgroundTask

LIMIT=64*1024*1024
MEMBER='sales-bot-data/bot.db'

@contextmanager
def backup_lock(request,admin,restore=False):
    if getattr(admin,'custom_api_key_id',None) is not None:raise HTTPException(403,'Interactive session required')
    if not base.is_dir():raise HTTPException(404,'Bot not configured')
    with (base/'setup.lock').open('a') as lock:
        try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:raise HTTPException(409,'Bot busy')
        d=read()
        origin=request.headers.get('origin','')
        if not d or d.get('owner')!=admin.id or origin!=d.get('url') or not origin.startswith('https://') or urlsplit(origin).netloc.lower()!=request.headers.get('host','').lower():
            raise HTTPException(403,'Owner and HTTPS required')
        if request.headers.get('x-bot-revision')!=d.get('revision',d['generation']):
            raise HTTPException(409,'Refresh bot settings')
        if restore:
            h=state()
            if not d.get('paused') or h.get('state')!='paused' or h.get('generation')!=d['generation']:
                raise HTTPException(409,'Pause bot first')
        db=base.parent/MEMBER
        if db.parent.is_symlink() or db.is_symlink() or not db.is_file():raise HTTPException(404,'Missing bot database')
        yield d,db

def bot_id(d):
    ident=d['token'].split(':',1)[0]
    if not ident.isascii() or not ident.isdigit():raise ValueError()
    return ident

def snapshot(db,path):
    deadline=time.monotonic()+120
    def progress(status,remaining,total):
        if time.monotonic()>deadline:raise HTTPException(503,'Database busy')
    with closing(sqlite3.connect(db.resolve().as_uri()+'?mode=ro',uri=True)) as src, closing(sqlite3.connect(path)) as dst:
        src.backup(dst,pages=512,progress=progress)
        dst.execute('PRAGMA journal_mode=DELETE')
        if dst.execute('PRAGMA quick_check').fetchall()!=[('ok',)]:raise ValueError()

def fingerprint(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()

def bot_zip(db,d,target,work):
    snap=work/'snapshot.db'
    snapshot(db,snap)
    if snap.stat().st_size>LIMIT:raise HTTPException(413,'Bot database too large')
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        z.write(snap,MEMBER)
        z.writestr('manifest.json',json.dumps(dict(format='fars-sales-1',bot_id=bot_id(d),sha256=fingerprint(snap))))
    snap.unlink()

def schema(path):
    with closing(sqlite3.connect(path.resolve().as_uri()+'?mode=ro&immutable=1',uri=True)) as c:
        c.execute('PRAGMA trusted_schema=OFF')
        deadline=time.monotonic()+45
        c.set_progress_handler(lambda:int(time.monotonic()>deadline),10000)
        rows=c.execute("SELECT type,name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name").fetchall()
        if not any(t=='table' and n=='users' for t,n,_ in rows):raise ValueError()
        if c.execute('PRAGMA quick_check').fetchall()!=[('ok',)]:raise ValueError()
        return rows

def extract_bot(upload,target,d):
    with zipfile.ZipFile(upload) as z:
        names=z.namelist()
        if len(set(names))!=len(names) or MEMBER not in names or len(names)>1024:raise ValueError()
        if any(n.startswith('/') or '..' in n.split('/') or '\\' in n for n in names):raise ValueError()
        if 'manifest.json' in names:
            if z.getinfo('manifest.json').file_size>4096:raise ValueError()
            meta=json.loads(z.read('manifest.json'))
            if meta['format']!='fars-sales-1' or str(meta['bot_id'])!=bot_id(d):raise ValueError()
            digest=meta['sha256']
        else:
            if z.getinfo('sales/settings.json').file_size>65536:raise ValueError()
            if bot_id(json.loads(z.read('sales/settings.json')))!=bot_id(d):raise ValueError()
            digest=None
        if not 512<=z.getinfo(MEMBER).file_size<=LIMIT:raise ValueError()
        with z.open(MEMBER) as source,target.open('xb') as f:shutil.copyfileobj(source,f)
        if digest is not None and digest!=fingerprint(target):raise ValueError()

def export_bot(request,admin,work,previous):
    with backup_lock(request,admin) as (d,db):
        path=work/'backup.zip'
        if previous:
            prev=base/('before-restore-'+bot_id(d)+'.zip')
            if not prev.is_file():raise HTTPException(404,'No previous backup')
            shutil.copyfile(prev,path)
        else:bot_zip(db,d,path,work)
        return path

@router.post('/backup')
async def download_bot(request:Request,previous:bool=False,admin=Depends(owner)):
    work=Path(tempfile.mkdtemp(prefix='fars-sales-'))
    try:
        path=await asyncio.to_thread(export_bot,request,admin,work,previous)
        name='sales-bot-'+('previous-' if previous else '')+time.strftime('%Y%m%d-%H%M%S',time.gmtime())+'.zip'
        return FileResponse(path,filename=name,media_type='application/zip',headers={'Cache-Control':'private, no-store'},background=BackgroundTask(shutil.rmtree,work,ignore_errors=True))
    except BaseException:
        shutil.rmtree(work,ignore_errors=True)
        raise

def replace_bot(request,admin,upload):
    with backup_lock(request,admin,True) as (d,db),tempfile.TemporaryDirectory(dir=base) as tmp:
        work=Path(tmp)
        incoming=work/'incoming.db'
        try:
            extract_bot(upload,incoming,d)
            before=work/'before.zip'
            bot_zip(db,d,before,work)
            if schema(incoming)!=schema(db):raise ValueError()
        except HTTPException:raise
        except Exception:raise HTTPException(422,'Invalid or incompatible backup') from None
        mode=request.headers.get('x-restore-section','full')
        if mode!='full':
            if mode not in ('products','menu','codes'):raise HTTPException(422,'Section')
            subset={'products':['products'],'menu':['menu_buttons'],'codes':['codes','code_uses']}[mode]
            staged=work/'merged.db'
            snapshot(db,staged)
            with closing(sqlite3.connect(staged)) as c:
                c.execute('PRAGMA trusted_schema=OFF')
                c.execute("ATTACH DATABASE ? AS src",(str(incoming),))
                with c:
                    for table in subset:
                        if table=='products':
                            c.execute("UPDATE products SET title=s.title,price=s.price,gb=s.gb,days=s.days,active=s.active FROM src.products s WHERE products.id=s.id AND products.panel_id=s.panel_id")
                        else:
                            c.execute('DELETE FROM main.'+table)
                            c.execute('INSERT INTO main.'+table+' SELECT * FROM src.'+table)
            incoming=staged
        os.chmod(incoming,0o600)
        os.chown(incoming,db.stat().st_uid,db.stat().st_gid)
        os.chmod(before,0o600)
        os.replace(before,base/('before-restore-'+bot_id(d)+'.zip'))
        with closing(sqlite3.connect(db,timeout=5)) as c:
            if c.execute('PRAGMA wal_checkpoint(TRUNCATE)').fetchone()[0]:raise HTTPException(409,'Database busy')
        for suffix in ('-wal','-shm','-journal'):Path(str(db)+suffix).unlink(missing_ok=True)
        os.replace(incoming,db)
        d['revision']=secrets.token_hex(12)
        save(d)
        return {'restored':True,'paused':True}

@router.post('/restore')
async def restore_bot(request:Request,admin=Depends(owner)):
    if request.headers.get('x-confirm-restore')!='RESTORE':raise HTTPException(400,'Confirm restore')
    with backup_lock(request,admin,True):pass
    with tempfile.TemporaryFile() as upload:
        async for part in request.stream():
            if upload.tell()+len(part)>LIMIT+1048576:raise HTTPException(413,'Backup too large')
            upload.write(part)
        upload.seek(0)
        if upload.read(7)==b'FARS147':
            from .studio import unseal
            upload.seek(0)
            raw=await asyncio.to_thread(unseal,upload.read(),request.headers.get('x-backup-password',''))
            upload.seek(0)
            upload.truncate()
            upload.write(raw)
        upload.seek(0)
        return await asyncio.to_thread(replace_bot,request,admin,upload)

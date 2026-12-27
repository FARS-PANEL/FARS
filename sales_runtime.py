"""One private Telegram worker per panel volume. No port or Docker socket."""
import fcntl, hashlib, io, json, os, re, secrets, signal, subprocess, sys, tempfile, time, zipfile
from pathlib import Path
import httpx
import shutil

DIGEST='6c18dc5d62f5588d1c9615acf991de8c57875cbff77e0c95e3b7d6904256e8ab'
PRIVATE=Path('/code/sales.payload')
RUNTIME=Path('/opt/fars-python')
mounts={line.split()[4] for line in Path('/proc/self/mountinfo').read_text().splitlines()}
volume=Path('/var/lib/fars-panel' if '/var/lib/fars-panel' in mounts else '/var/lib/pasarguard')
primary=volume
instance=int(os.environ.get("FARS_BOT_INSTANCE","0"))
if instance:
    volume=primary/("sales-instance-"+str(instance))
base=volume/'sales'
data=volume/'sales-bot-data'
p=None
generation=None
code=None

last_status = (None, None, 0)
def status(s):
    global last_status
    now=time.monotonic()
    if (s,generation)==last_status[:2] and now-last_status[2]<15 and (base/'status'/'state.json').is_file():
        return
    f=base/'status'/'embedded.tmp'
    f.write_text(json.dumps(dict(state=s,at=time.time(),generation=generation,embedded=True)))
    f.replace(base/'status'/'state.json')
    if s!=last_status[0]:
        history=base/'status'/'history'
        lines=history.read_text().splitlines()[-99:] if history.exists() else []
        history.write_text('\n'.join(lines+[str(int(time.time()))+' '+s]))
    last_status=(s,generation,now)

def stop():
    global p
    if p and p.poll() is None:
        p.terminate()
        try:p.wait(10)
        except subprocess.TimeoutExpired:p.kill();p.wait()
    p=None

def secure(url):
    if not re.fullmatch(r'https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?',url):
        raise ValueError('HTTPS required')
    return url

def package():
    cache=base/('runtime-'+DIGEST)
    if PRIVATE.is_file():blob=PRIVATE.read_bytes()
    elif cache.is_file() and cache.stat().st_size<=8*1024*1024 and hashlib.sha256(blob:=cache.read_bytes()).hexdigest()==DIGEST:
        return blob
    else:
        origin=os.getenv('FARS_MASTER_URL','').strip() or (primary/'.fars-issuer').read_text().strip()
        device=(primary/'.fars-seat').read_text().strip()
        url=secure(origin.rstrip('/'))+'/api/sales-runtime/'+DIGEST
        with httpx.stream('POST',url,json={'device':device},timeout=15,follow_redirects=False) as r:
            r.raise_for_status()
            buf=bytearray()
            for chunk in r.iter_bytes():
                buf.extend(chunk)
                if len(buf)>8*1024*1024:raise ValueError('size')
            blob=bytes(buf)
    if hashlib.sha256(blob).hexdigest()!=DIGEST:raise ValueError('invalid package')
    if not PRIVATE.is_file():
        temp=base/'runtime.part'
        temp.write_bytes(blob)
        temp.replace(cache)
    return blob

def prepare():
    blob=package()
    directory=Path(tempfile.mkdtemp(prefix='fars-runtime-',dir='/opt'))
    try:
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            for i in z.infolist():
                name=Path(i.filename)
                if name.is_absolute() or '..' in name.parts:raise ValueError('path')
                dest=directory/name
                dest.parent.mkdir(parents=True,exist_ok=True)
                content=z.read(i)
                if i.filename=='config.py':
                    content=content.replace(b'admin_ids=[int(os.environ["ADMIN_IDS"])]',b'admin_ids=[int(os.environ["ADMIN_IDS"])]+[int(x) for x in os.environ.get("FARS_MORE_ADMINS","").split(",") if x.isdigit()]')
                dest.write_bytes(content)
                dest.chmod(0o644)
        for folder in directory.rglob('*'):
            if folder.is_dir():folder.chmod(0o755)
        directory.chmod(0o755)
        return directory
    except BaseException:
        shutil.rmtree(directory,ignore_errors=True)
        raise

def check(d):
    with httpx.Client(timeout=7) as c:
        r=c.get(secure(d['url'])+'/api/sales-bot/access',headers={'X-Api-Key':d['key']})
        if r.status_code==403:return 'premium'
        if r.status_code!=200 or r.json().get('enabled') is not True:return 'connection'
        if not p:
            url='https://api.telegram.org/bot'+d['token']
            if not c.get(url+'/getMe').json().get('ok'):return 'token'
            hook=c.get(url+'/getWebhookInfo').json()
            if not hook.get('ok'):return 'connection'
            if hook['result'].get('url'):return 'webhook'
    return 'ready'

def launch(d):
    if data.is_symlink():raise ValueError('data')
    data.mkdir(mode=0o700,exist_ok=True)
    if instance:os.chmod(volume,0o711)
    os.chown(data,(57391+instance),(57391+instance))
    (data/'ready').unlink(missing_ok=True)
    env=dict(PATH=str(RUNTIME/'bin')+':/usr/bin:/bin',HOME=str(data),LANG='C.UTF-8',
        PYTHONDONTWRITEBYTECODE='1',**({} if (RUNTIME/'pyvenv.cfg').exists() else dict(PYTHONHOME=str(RUNTIME))),LD_LIBRARY_PATH=str(RUNTIME/'lib'),
        FARS_PANEL_URL=d['url'],FARS_PANEL_API_KEY=d['key'],PANEL_URL=d['url'],PANEL_PASS=d['key'],
        BOT_TOKEN=d['token'],ADMIN_IDS=str(d['admin_id']),FARS_MORE_ADMINS=','.join(map(str,d.get('extra_admins',[]))),BOT_DATA_DIR=str(data),BOT_DB=str(data/'bot.db'),
        WEB_ADMIN_PASS=secrets.token_urlsafe(32),FARS_MANAGED='1')
    return subprocess.Popen([str(RUNTIME/'bin/python3.12'),'main.py','--port','0'],
        cwd=code,env=env,user=(57391+instance),group=(57391+instance),extra_groups=(),umask=0o077,
        stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)


def restart_due(expr,now,previous):
    if not expr:return False
    moment=time.gmtime(now)
    minute,hour,day,month,dow=expr.split()
    if day!='*' or month!='*' or moment.tm_min!=int(minute):return False
    if dow!='*' and int(dow)!=(moment.tm_wday+1)%7:return False
    if hour.startswith('*/'):
        if moment.tm_hour%int(hour[2:]):return False
    elif moment.tm_hour!=int(hour):return False
    return int(now//60)>previous

def scheduled(d):
    if not d.get('cron'):return False
    now=time.time()
    path=base/'status'/'restart-minute'
    last=int(path.read_text()) if path.exists() else -1
    if not restart_due(d['cron'],now,last):return False
    tmp=path.with_suffix('.tmp')
    tmp.write_text(str(int(now//60)))
    tmp.replace(path)
    return True

def serve():
    started=0.0
    global p,generation,code
    os.umask(0o077)
    (base/'status').mkdir(parents=True,exist_ok=True)
    lock=(base/'embedded.lock').open('a')
    fcntl.flock(lock,fcntl.LOCK_EX)
    for sig in (signal.SIGTERM,signal.SIGINT):
        signal.signal(sig,lambda *_:sys.exit(0))
    try:
        while True:
            try:
                file=base/'settings.json'
                if not file.exists():
                    stop();generation=None;status('idle');time.sleep(3);continue
                d=json.loads(file.read_text())
                if d['generation']!=generation:
                    stop();generation=d['generation']
                if d.get('paused'):
                    stop();status('paused');time.sleep(3);continue
                if scheduled(d):stop()
                if p and (p.poll() is not None or (time.monotonic()-started>120 and not (data/'ready').is_file())):
                    stop();status('failed');time.sleep(15);continue
                s=check(d)
                if s!='ready':stop()
                elif not p:
                    if not code:
                        status('installing')
                        try:code=prepare()
                        except Exception:
                            status('package');time.sleep(12);continue
                    started=time.monotonic()
                    p=launch(d)
                status(('running' if (data/'ready').is_file() else 'waiting') if p else s)
            except Exception:
                stop();status('connection')
            time.sleep(8)
    finally:
        stop()
        if code:
            shutil.rmtree(code,ignore_errors=True)
def supervise():
    children={}
    def shutdown(*_):raise SystemExit
    for sig in (signal.SIGTERM,signal.SIGINT):signal.signal(sig,shutdown)
    try:
        while True:
            for i in range(3):
                path=primary/('sales-instance-'+str(i)) if i else primary
                if i and not (path/'sales/settings.json').is_file():continue
                if i not in children or children[i].poll() is not None:
                    children[i]=subprocess.Popen([sys.executable,os.path.abspath(__file__)],env={**os.environ,'FARS_BOT_INSTANCE':str(i)})
            time.sleep(4)
    finally:
        for proc in children.values():
            if proc.poll() is None:proc.terminate()
        for proc in children.values():
            try:proc.wait(20)
            except subprocess.TimeoutExpired:proc.kill();proc.wait()
if __name__=='__main__':
    if 'FARS_BOT_INSTANCE' in os.environ:serve()
    else:supervise()

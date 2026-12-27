"""Install only requested local Warp-Plus profiles, sharing a verified executable."""
import fcntl, hashlib, json, os, platform, shutil, tempfile, zipfile
from contextlib import contextmanager
from pathlib import Path
import vpn142 as vpn

FREE=('psiphon','warp')
BASE=vpn.ROOT/'vpn-local-142'
BIN=BASE/'warp-plus'
ARCHIVE=Path(__file__).with_name('warp-plus.pack')
DIGEST='9b9fbc7d709966b2170c075c71ad3a78628bacf1daed3a960bfa8482faff4a1e'

@contextmanager
def lock():
    BASE.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (BASE/'.lock').open('a') as f:
        fcntl.flock(f,fcntl.LOCK_EX)
        yield

def flag(service):
    if service not in FREE:raise ValueError('Invalid service')
    return BASE/(service+'.enabled')

def installed(service):
    return flag(service).is_file() and BIN.is_file()

def valid():
    if not BIN.is_file():return False
    with BIN.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()==DIGEST

def install(service):
    mark=flag(service)
    if platform.machine()!='x86_64':raise ValueError('Linux amd64 required')
    with lock():
        if not valid():
            with zipfile.ZipFile(ARCHIVE) as z:data=z.read('warp-plus')
            if hashlib.sha256(data).hexdigest()!=DIGEST:raise ValueError('Integrity check failed')
            with tempfile.NamedTemporaryFile(dir=BASE,delete=False) as temp:
                try:
                    temp.write(data)
                    temp.flush()
                    os.fchmod(temp.fileno(),0o755)
                    os.replace(temp.name,BIN)
                finally:Path(temp.name).unlink(missing_ok=True)
        mark.touch(mode=0o600)

def migrate():
    try:routes=json.loads((vpn.ROOT/'traffic-139.json').read_text())['routes']
    except (OSError,ValueError,TypeError,KeyError):return
    for s in FREE:
        if any(isinstance(r,dict) and r.get('managed') and r.get('service')==s for r in routes):
            install(s)

def remove(service,read):
    mark=flag(service)
    with lock():
        if any(r.managed and r.service==service for r in read().routes):
            raise ValueError('Remove saved routes first')
        mark.unlink(missing_ok=True)
        settings_path(service).unlink(missing_ok=True)
        (vpn.ROOT/('prepare-'+service+'-142')).unlink(missing_ok=True)
        profile=vpn.ROOT/('warp-plus-'+service)
        if profile.is_symlink():raise ValueError('Unexpected profile')
        if profile.exists():shutil.rmtree(profile)
        if not any(flag(s).exists() for s in FREE):BIN.unlink(missing_ok=True)

def save(policy,previous,store):
    with lock():
        if any(r.managed and r.service in FREE and not installed(r.service) for r in policy.routes):
            raise ValueError('Install the local provider first')
        import providers142
        if any(r.managed and r.service in providers142.SERVICES and r not in previous.routes and not providers142.installed(r.service) for r in policy.routes):
            raise ValueError('Install the local provider first')
        store(policy,previous)

COUNTRIES='AT AU BE BG CA CH CZ DE DK EE ES FI FR GB HR HU IE IN IT JP LV NL NO PL PT RO RS SE SG SK US'.split()
def settings_path(s):
    return flag(s).with_suffix('.sealed')

def cipher():
    from cryptography.fernet import Fernet
    path=BASE/'.local-key'
    if not path.exists():
        with tempfile.NamedTemporaryFile(dir=BASE) as t:
            t.write(Fernet.generate_key());t.flush()
            try:os.link(t.name,path)
            except FileExistsError:pass
    return Fernet(path.read_bytes())

def options(s):
    path=settings_path(s)
    if not path.exists():return {}
    name,data=json.loads(cipher().decrypt(path.read_bytes()))
    if name!=s:raise ValueError()
    return data

def summary(s):
    try:d=options(s)
    except Exception:return dict(installed=installed(s),error=True)
    return dict(installed=installed(s),country=d.get('country','US'),endpoint=d.get('endpoint',''),has_key=bool(d.get('key')),has_profile=bool(d.get('profile')))

def configure(s,data):
    import re,ipaddress,providers142
    if not isinstance(data,dict) or set(data)-{'country','endpoint','key','profile','clear'}:raise ValueError()
    if not data:return
    old=options(s)
    new={} if data.get('clear') is True else old.copy()
    if s=='psiphon':
        country=data.get('country',old.get('country','US'))
        if country not in COUNTRIES:raise ValueError()
        new['country']=country
    elif data.get('country'):raise ValueError()
    endpoint=data.get('endpoint',old.get('endpoint',''))
    if endpoint:
        ip,port=endpoint.rsplit(':',1)
        addr=ipaddress.ip_address(ip.strip('[]'))
        if not addr.is_global or addr.is_multicast or not 1<=int(port)<=65535:raise ValueError()
        endpoint=(f'[{addr}]' if addr.version==6 else str(addr))+':'+str(int(port))
    if not isinstance(endpoint,str):raise ValueError()
    new['endpoint']=endpoint
    if data.get('key'):
        if not re.fullmatch('[A-Za-z0-9_-]{8,128}',data['key']):raise ValueError()
        new.pop('profile',None)
        new['key']=data['key']
    if data.get('profile'):
        if s!='warp' or data.get('key') or endpoint:raise ValueError()
        profile=data['profile'].strip()
        providers142.wireguard(profile)
        new.pop('key',None)
        new['profile']=profile
    if new.get('profile') and endpoint:raise ValueError()
    if new==old:return
    with tempfile.NamedTemporaryFile(dir=BASE,delete=False) as t:
        t.write(cipher().encrypt(json.dumps([s,new]).encode()))
    os.replace(t.name,settings_path(s))

@contextmanager
def launch_args(service):
    from contextlib import ExitStack
    with ExitStack() as stack:
        def memory(data):
            fd=os.memfd_create('vpn-options')
            stack.callback(os.close,fd)
            os.write(fd,data)
            os.lseek(fd,0,0)
            os.fchmod(fd,0o400)
            if os.geteuid()==0:os.fchown(fd,65534,65534)
            return fd
        data=options(service)
        args=[];fds=[]
        if service=='psiphon':args+=['--cfon','--country',data.get('country','US')]
        if data.get('endpoint'):args+=['--endpoint',data['endpoint']]
        if data.get('key'):
            fd=memory(json.dumps({'key':data['key']}).encode())
            fds.append(fd);args+=['--config','/proc/self/fd/'+str(fd)]
        if data.get('profile'):
            fd=memory(data['profile'].encode())
            fds.append(fd);args+=['--wgconf','/proc/self/fd/'+str(fd)]
        yield args,fds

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

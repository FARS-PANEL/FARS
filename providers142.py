"""Per-provider opt-in. Only an authenticated owner can install or import a profile."""
import hashlib, json, os, re, shlex, tempfile, subprocess, tarfile, fcntl, platform
from pathlib import Path
from vpn142 import ROOT,PORTS

SERVICES=('windscribe','hotspotshield','surfshark','expressvpn')
BASE=ROOT/'vpn-premium-142'
ENGINE=BASE/'sing-box'
RELEASE='sing-box-1.14.11-linux-amd64'
URL='https://github.com/SagerNet/sing-box/releases/download/v1.14.11/'+RELEASE+'.tar.gz'
ARCHIVE='4ee312005becc6cdb9315508f42238d2908eac62cde895d2000aa278ec7feeec'
DIGEST='3e061edbe5b44c1d6fcaa56858ed68bd3dec500151c2d183f7788dbc130b04a5'
def digest(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def file(s,ext):
    if s not in SERVICES:raise ValueError()
    return BASE/(s+'.'+ext)
def installed(s):
    return file(s,'enabled').exists() and ENGINE.is_file()
def atomic(path,data,mode=0o600):
    with tempfile.NamedTemporaryFile(dir=BASE,delete=False) as tmp:
        try:
            tmp.write(data)
            tmp.flush()
            os.fchmod(tmp.fileno(),mode)
            os.replace(tmp.name,path)
        finally:Path(tmp.name).unlink(missing_ok=True)
def install(s):
    flag=file(s,'enabled')
    if platform.machine()!='x86_64':raise ValueError()
    BASE.mkdir(mode=0o700,parents=True,exist_ok=True)
    BASE.chmod(0o700)
    with (BASE/'.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        if not ENGINE.exists() or digest(ENGINE)!=DIGEST:
            with tempfile.TemporaryDirectory(dir=BASE) as td:
                archive=Path(td)/'engine.tgz'
                subprocess.run(['/usr/bin/curl','-q','-fsSL','--proto','=https','--proto-redir','=https','--connect-timeout','12','--max-time','105','--max-filesize','31000000','-o',str(archive),URL],check=True)
                if digest(archive)!=ARCHIVE:raise ValueError()
                with tarfile.open(archive,'r:gz') as tar:
                    binary=tar.extractfile(RELEASE+'/sing-box').read()
                if hashlib.sha256(binary).hexdigest()!=DIGEST:raise ValueError()
                atomic(ENGINE,binary,0o755)
        atomic(flag,b'1')
def remove(s):
    flag=file(s,'enabled')
    if not BASE.exists():return
    with (BASE/'.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        flag.unlink(missing_ok=True)
        file(s,'json').unlink(missing_ok=True)
        (ROOT/('prepare-'+s+'-142')).unlink(missing_ok=True)
        if not any(installed(k) for k in SERVICES):ENGINE.unlink(missing_ok=True)
def parse(text,user,password):
    if not isinstance(text,str) or len(text)>196608:raise ValueError()
    if any(not isinstance(x,str) or len(x)>512 or '\n' in x or '\0' in x for x in (user,password)):raise ValueError()
    blocks={}
    def block(m):
        k=m[1].lower()
        if k not in ('ca','cert','key','tls-auth','tls-crypt','tls-crypt-v2','extra-certs'):raise ValueError()
        blocks[k]=m[2].strip()
        return '\n'
    rest=re.sub(r'(?ims)^\s*<([a-z0-9-]+)>\s*(.*?)\s*</\1>\s*$',block,text.replace('\r',''))
    opts={}
    for line in rest.splitlines():
        if not line.strip() or line.lstrip().startswith(('#',';')):continue
        row=shlex.split(line,comments=True)
        if not row:continue
        k=row[0].lower()
        if k in ('plugin','up','down','script-security','include','config','route-up','http-proxy','socks-proxy','peer-fingerprint','tls-verify','crl-verify','secret','ca','cert','key','tls-auth','tls-crypt','tls-crypt-v2','<connection>'):raise ValueError()
        opts.setdefault(k,row[1:])
    remote=opts['remote']
    host=remote[0]
    if not re.fullmatch(r'[A-Za-z0-9.:_-]{1,253}',host):raise ValueError()
    port=int(remote[1] if len(remote)>1 else opts.get('port',['1194'])[0])
    if not 0<port<=65535:raise ValueError()
    proto=remote[2] if len(remote)>2 else opts.get('proto',['udp'])[0]
    if proto not in ('udp','udp4','udp6','tcp','tcp-client','tcp4','tcp4-client','tcp6','tcp6-client'):raise ValueError()
    tls={'certificate':[blocks['ca']],'remote_certificate_tls':'server'}
    if 'cert' in blocks or 'key' in blocks:
        tls.update(client_certificate=[blocks['cert']+'\n'+blocks.get('extra-certs','')],client_key=[blocks['key']])
    if 'verify-x509-name' in opts:
        args=opts['verify-x509-name']
        tls.update(server_name=args[0],server_name_type=args[1] if len(args)>1 else 'subject')
    if 'tls-remote' in opts:raise ValueError()
    for k in ('tls-auth','tls-crypt','tls-crypt-v2'):
        if k in blocks:
            wrap={'type':k.replace('-','_'),'key':[blocks[k]]}
            if k=='tls-auth' and 'key-direction' in opts:wrap['direction']={'1':'client','0':'server'}[opts['key-direction'][0]]
            tls['control_wrap']=wrap
    e=dict(type='openvpn-client',tag='vpn',server=host,server_port=port,network=proto[:3],system=False,tls=tls,domain_resolver='local')
    if 'auth-user-pass' in opts or user or password:
        if not user or not password:raise ValueError()
        e.update(username=user,password=password)
    for k in ('cipher','auth','data-ciphers-fallback'):
        if k in opts:e[k.replace('-','_')]=opts[k][0]
    if 'data-ciphers' in opts:e['data_ciphers']=opts['data-ciphers'][0].split(':')
    return e
def config(e,port):
    return json.dumps(dict(log={'disabled':True},dns={'servers':[dict(type='local',tag='local'),dict(type='udp',tag='tunnel',server='1.1.1.1',detour='vpn')],'final':'tunnel'},inbounds=[dict(type='socks',listen='127.0.0.1',listen_port=port)],endpoints=[e],route={'final':'vpn','default_domain_resolver':'local','rules':[dict(action='resolve',server='tunnel',strategy='ipv4_only')]})).encode()
def wireguard(text):
    import base64,configparser,ipaddress
    ini=configparser.ConfigParser(interpolation=None,inline_comment_prefixes=('#',';'))
    ini.read_string(text)
    if set(ini)!= {'DEFAULT','Interface','Peer'} or ini.defaults():raise ValueError()
    local,peer=ini['Interface'],ini['Peer']
    if set(local)-{'privatekey','address','dns','mtu'} or set(peer)-{'endpoint','publickey','presharedkey','allowedips','persistentkeepalive'}:raise ValueError()
    def key(k):
        if len(base64.b64decode(k,validate=True))!=32:raise ValueError()
        return k
    host,port=peer['Endpoint'].rsplit(':',1)
    host=host.strip('[]')
    if not re.fullmatch('[a-zA-Z0-9.:-]{1,253}',host) or not 1<=int(port)<=65535:raise ValueError()
    nets=[str(ipaddress.ip_network(x.strip())) for x in peer['AllowedIPs'].split(',')]
    if '0.0.0.0/0' not in nets:raise ValueError()
    p=dict(address=host,port=int(port),public_key=key(peer['PublicKey']),allowed_ips=nets)
    if 'PresharedKey' in peer:p['pre_shared_key']=key(peer['PresharedKey'])
    if 'PersistentKeepalive' in peer:p['persistent_keepalive_interval']=int(peer['PersistentKeepalive'])
    return dict(type='wireguard',tag='vpn',system=False,private_key=key(local['PrivateKey']),
                address=[str(ipaddress.ip_interface(x.strip())) for x in local['Address'].split(',')],
                peers=[p],mtu=int(local.get('MTU','1408')),domain_resolver='local')

def vault():
    from cryptography.fernet import Fernet
    path=BASE/'.profiles.key'
    if not path.exists():
        with tempfile.NamedTemporaryFile(dir=BASE) as t:
            t.write(Fernet.generate_key());t.flush()
            try:os.link(t.name,path)
            except FileExistsError:pass
    return Fernet(path.read_bytes())

def store(s,e):
    token=vault().encrypt(json.dumps([s,e]).encode())
    atomic(file(s,'json'),token)

def load(s):
    name,e=json.loads(vault().decrypt(file(s,'json').read_bytes()))
    if name!=s:raise ValueError()
    return e

def migrate_profiles():
    import localR3
    with localR3.lock():
        for s in SERVICES:
            path=file(s,'json')
            if path.exists() and path.read_bytes().lstrip().startswith(b'{'):
                store(s,json.loads(path.read_bytes()))

def configure(s,data):
    if not installed(s) or digest(ENGINE)!=DIGEST:raise ValueError()
    text=data['profile'].lstrip('\ufeff').strip()
    if len(text)>196608:raise ValueError()
    if re.search(r'(?m)^\s*\[Interface\]',text):
        e=wireguard(text)
    else:
        e=parse(text,data.get('username',''),data.get('password',''))
    subprocess.run([str(ENGINE),'check','-c','stdin'],input=config(e,PORTS[s]),stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=12,check=True)
    store(s,e)

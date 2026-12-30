#!/usr/bin/env bash
set -euo pipefail

if [[ -z ${BASH_SOURCE[0]:-} && ${1:-} == install ]]; then shift; set -- node "$@"; fi
standalone=0
if [[ -z ${BASH_SOURCE[0]:-} || ! -f $(dirname -- "${BASH_SOURCE[0]:-./install.sh}")/fars-ui.sh ]];then standalone=1;fi
if [[ $standalone == 1 && ${1:-} == install ]];then shift; set -- node "$@";fi
# Online bootstrap for bash -c. Local installation uses the extracted bundle.
if [[ $standalone == 1 && ( ${1:-} == install || ${1:-} == node ) ]]; then
  (
    set -euo pipefail
    umask 077
    work=$(mktemp -d)
    trap 'rm -rf -- "$work"' EXIT
    if ! command -v python3 >/dev/null; then
      apt-get update -qq
      DEBIAN_FRONTEND=noninteractive apt-get install -y -qq python3
    fi
    repo=FARS-PANEL/FARS
    fetch(){ curl -fsSL --retry 3 --connect-timeout 15 --max-time 600 --proto '=https' --proto-redir '=https' "$@"; }
    ref=${FARS_REF:-latest}
    if [[ $ref == latest ]];then
      fetch "https://api.github.com/repos/$repo/releases/latest" -o "$work/meta"
      ref=$(python3 -c 'import json,sys;r=json.load(open(sys.argv[1]));print(r["tag_name"] if not r["draft"] and not r["prerelease"] else "")' "$work/meta")
    fi
    [[ $ref =~ ^v?[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Invalid release tag: $ref" >&2;exit 1; }
    asset="FARS-PANEL-${ref#v}.zip"
    url="https://github.com/$repo/releases/download/$ref/$asset"
    echo "FARS | Target $ref | Checking $asset"
    digest=''
    if [[ -s $work/meta ]];then
      digest=$(python3 -c 'import json,sys; print(next((a.get("digest") or "" for a in json.load(open(sys.argv[1]))["assets"] if a["name"]==sys.argv[2]),"").split(":")[-1])' "$work/meta" "$asset")
    fi
    if [[ -z $digest ]];then
      fetch "$url.sha256" -o "$work/hash" || fetch "https://raw.githubusercontent.com/$repo/main/$asset.sha256" -o "$work/hash"
      digest=$(awk 'NR==1{print $1}' "$work/hash")
    fi
    [[ $digest =~ ^[0-9a-f]{64}$ ]] || { echo 'Missing SHA256' >&2;exit 1; }
    fetch "$url" -o "$work/release.zip"
    (cd "$work" && echo "$digest  release.zip" | sha256sum -c -)
    python3 -m zipfile -e "$work/release.zip" "$work"
    root="$work/fars-panel"
    grep -Fxq "__version__ = \"${ref#v}\"" "$root/app/version.py" || { echo 'Release version mismatch' >&2; exit 1; }
    [[ ! -e $root/sales.payload ]] || exit 1
    export FARS_REF="$ref"
    chmod +x "$root/fars-panel" "$root/"*.sh
    if [[ $1 == node ]]; then
      if [[ ${2:-} == --help || ${2:-} == -h ]]; then bash "$root/install-node.sh" --help; exit 0; fi
      install -d -m 0700 /opt/fars-node-bundles
      base=$(mktemp -d /opt/fars-node-bundles/"$ref".XXXXXXXX)
      mkdir -p "$base/deploy/installer"
      cp "$root/fars-ui.sh" "$root/install-node.sh" "$base/"
      cp "$root/deploy/installer/prerequisites.sh" "$base/deploy/installer/"
      cp -a "$root/deploy/fars-node" "$base/deploy/"
      shift
      bash "$base/install-node.sh" install "$@"
    else
      bash "$root/install.sh" "$@"
    fi
  )
  exit $?
fi


die() { printf 'FARS PANEL: %s\n' "$*" >&2; exit 1; }

case "${1:-}" in
  -h|--help) printf 'Usage: %s install [node IPv4 address or DNS name]\n' "${0##*/}"; exit 0 ;;
  install) shift ;;
  *) die 'Use install-node.sh install [address].' ;;
esac
[[ $# -le 1 ]] || die 'Enter a single node address.'
[[ $(id -u) == 0 ]] || die 'Run with sudo.'
base=$(cd -- "$(dirname -- "${BASH_SOURCE[0]:-./install-node.sh}")" && pwd)
source_dir=$base/deploy/fars-node
for part in compose.yml Dockerfile go.mod go.sum Makefile; do
  [[ -s $source_dir/$part ]] || die 'Extract the complete FARS PANEL bundle before installing a node.'
done
port=${FARS_NODE_PORT:-62050}
[[ $port =~ ^[1-9][0-9]{0,4}$ && $port -le 65535 ]] || die 'Invalid node port'
node_ui=0
node_stage(){
  if ((node_ui)); then
    finish_step
    ui_step "$1" "$2" >&3
    step "$3"
  fi
}
node_exit(){
  local rc=$?
  if [[ -n ${stage:-} ]]; then rm -rf -- "$stage"; fi
  if ((rc)); then
    if ((node_ui)); then finish_step FAILED; fi
    printf 'Node installation failed. Log: %s\n' "$log" >&4
  fi
  exit "$rc"
}
stage=''
exec 3>&1 4>&2
log=$(mktemp /var/log/fars-node.XXXXXXXX 2>/dev/null || mktemp)
trap node_exit EXIT
if [[ ${FARS_PANEL_COMBINED:-0} == 1 ]]; then
  printf '%s\n' "$log" >&5
fi
if [[ -f $base/fars-ui.sh && -t 1 ]]; then
  . "$base/fars-ui.sh"
  node_ui=1
  UI_TOTAL=5
  ui_banner 'FARS NODE' 1.5.0 >&3
fi
exec >>"$log" 2>&1
node_stage 1 Prerequisites 'System packages and Docker'
bash "$base/deploy/installer/prerequisites.sh"
docker compose version >/dev/null || die 'Docker Compose v2 is required.'
docker info >/dev/null || die 'Docker Engine is unavailable.'

if ((node_ui)); then finish_step; ui_step 2 'Node settings' >&3; fi
data=/var/lib/fars-node
umask 077
install -d -m 0700 -- "$data"
exec 9>"$data/.install.lock"
flock -n 9 || die 'Another node installation is running.'

detect_node_address() {
  local local_address public_address
  local_address=$(ip -4 route get 1.1.1.1 2>/dev/null |
    awk '{for (i=1; i<NF; i++) if ($i=="src") {print $(i+1); exit}}' || true)
  if python3 -c 'from ipaddress import IPv4Address; import sys
try: sys.exit(not IPv4Address(sys.argv[1]).is_global)
except ValueError: sys.exit(1)' "$local_address"; then
    printf '%s\n' "$local_address"
    return
  fi
  public_address=$(curl -4fsS --noproxy '*' --connect-timeout 3 --max-time 5 https://api.ipify.org 2>/dev/null || true)
  python3 - "$public_address" "$local_address" <<'PYTHON'
import sys
from ipaddress import IPv4Address
for value in sys.argv[1:]:
    try:
        address = IPv4Address(value)
    except ValueError:
        continue
    if not address.is_unspecified and not address.is_multicast:
        print(address)
        break
else:
    print("127.0.0.1")
PYTHON
}

address=${1:-${FARS_NODE_ADDRESS:-}}
if [[ -z $address && -s $data/server.crt ]]; then
  address=$(openssl x509 -in "$data/server.crt" -noout -ext subjectAltName |
    sed -nE 's/^[[:space:]]*(IP Address:|DNS:)([^,[:space:]]+).*/\2/p' | head -n 1)
fi
stage=$(mktemp -d "$data/.settings.XXXXXXXX")
if [[ -s $data/node.env && -z ${1:-} && -z ${FARS_NODE_ADDRESS:-} ]]; then
  saved=$(sed -n 's/^FARS_NODE_ADDRESS=//p' "$data/node.env")
  address=${saved:-$address}
fi
if [[ -n ${FARS_NODE_PORT:-} && -s $data/node.env ]]; then
  grep -Fxq "FARS_NODE_PORT=$port" "$data/node.env" || die 'Existing node port differs'
fi
declare -f detect_node_address > "$stage/detect"
echo detect_node_address >> "$stage/detect"
exec 6<&0
if ! python3 - "$data" "$stage" "$address" "$port" <<'CONFIG'
import sys,os,uuid,ipaddress,re,socket,ssl,subprocess,shutil,getpass
from pathlib import Path
data,stage=map(Path,sys.argv[1:3])
default=sys.argv[3]
interactive=os.isatty(6)
out=os.fdopen(os.dup(3),'w',buffering=1)
inp=os.fdopen(os.dup(6))
def ask(text,default='',secret=False):
    if not interactive:return ''
    hint=f' [{default}]' if default else ''
    prompt=f'  › {text}{hint}: '
    if secret:return getpass.getpass(prompt,stream=out)
    print(prompt,end='',file=out,flush=True)
    s=inp.readline()
    if not s:raise SystemExit('Input closed')
    return s.strip()
def warn(text):
    print('  ! '+text,file=out)
    if not interactive:raise SystemExit(1)
def valid(host):
    try:
        a=ipaddress.IPv4Address(host)
        return not a.is_multicast and not a.is_unspecified
    except ValueError:
        return bool(len(host)<=253 and not host.replace('.','').isdigit() and re.fullmatch(r'(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z0-9][a-zA-Z0-9-]{0,62}',host))
saved=data/'node.env'
env=dict(line.split('=',1) for line in saved.read_text().splitlines() if '=' in line) if saved.exists() else {}
def get(k,d=''):return env.get('FARS_NODE_'+k,d)
import os,sys,termios,tty,shutil,select
def menu(title,items,info,review=False):
    with open('/dev/tty','r+b',buffering=0) as f:
        fd=f.fileno()
        def show(s):f.write((s+'\n').encode())
        pos=0
        while True:
            w=max(20,min(76,os.get_terminal_size(fd).columns-2))
            def row(msg,active=False):
                msg=''.join(c for c in msg if c.isprintable())
                show('\033[96m│\033[0m'+('\033[1;97;46m' if active else '')+' '+msg[:w-4].ljust(w-3)+'\033[0;96m│\033[0m')
            def line(a,b):show('\033[96m'+a+'─'*(w-2)+b+'\033[0m')
            show('\033[2J\033[H\033[1;96mFARS '+title+'   /   INSTALLER\033[0m')
            osname=next((x.split('=',1)[1].strip().strip('"') for x in open('/etc/os-release') if x.startswith('PRETTY_NAME=')),'Linux')
            show(osname+'  '+os.uname().machine+'  '+str(shutil.disk_usage('/').free//2**30)+' GB free')
            line('╭','╮')
            row('Review installation' if review else ('Choose installation method' if title=='PANEL' else 'Node configuration'))
            for i,item in enumerate(items):row(('❯ ' if i==pos else '  ')+str(i+1)+'  '+item,i==pos)
            line('├','┤')
            for item in info:row(item)
            line('╰','╯')
            show('↑ ↓  Enter  1-'+str(len(items))+'  Q Quit'+('  N Next' if title=='NODE' else ''))
            state=termios.tcgetattr(fd)
            try:
                tty.setcbreak(fd)
                key=f.read(1)
                if key==b'\x1b':
                    for _ in range(2):
                        if select.select([fd],[],[],.25)[0]:key=f.read(1)
            finally:termios.tcsetattr(fd,termios.TCSADRAIN,state)
            if key in (b'q',b'Q',b''):raise SystemExit(1)
            if key in (b'A',b'B'):pos=(pos+(1 if key==b'B' else -1))%len(items)
            elif key in (b'\r',b'\n'):return pos
            elif title=='NODE' and key.lower()==b'n':return len(items)-1
            elif key.isdigit() and 1<=int(key)<=len(items):return int(key)-1

answers={}
original=ask
def ask(text,default='',secret=False):
    for prefix in list(answers):
        if text.startswith(prefix):return answers.pop(prefix)
    return original(text,default,secret)
label=get('NAME','node')
if interactive:
    values=[label,default or '',str(get('PORT',sys.argv[4])),str(get('API_PORT',62051)),get('PROTOCOL','grpc'),'keep' if (data/'server.crt').exists() else 'auto','']
    titles=['Node name','IPv4 or DNS','Node port','Management port','Protocol','TLS','API key']
    while True:
        portstatus='Check port'
        try:
            with socket.socket() as test:
                test.bind(('0.0.0.0',int(values[2])))
                portstatus='Available'
        except (ValueError,OverflowError,OSError):portstatus='Busy or invalid'
        display=values[:6]+['Custom' if values[6] else ('Keep' if get('KEY') else 'Generate securely')]
        i=menu('NODE',[t+'  '+(v or 'Detect') for t,v in zip(titles,display)]+['Review settings'],['Docker   Ready','TCP '+values[2]+'   '+portstatus])
        if i==7:
            if not re.fullmatch('[A-Za-z0-9._-]{1,63}',values[0]):warn('Invalid node name');continue
            break
        hint={4:'grpc / rest',5:'auto / own PEM (own) / off / keep',6:'UUID or blank'}.get(i,values[i])
        value=original(titles[i],hint,i==6)
        if value or i==6:values[i]=value
    label=values[0]
    answers=dict(zip(['Node IPv4','Node port','Management port','Protocol','SSL','API key'],values[1:]))

while True:
    host=ask('Node IPv4 or DNS',default or 'Enter = detect') or default
    if not host:host=subprocess.check_output(['bash',str(stage/'detect')],text=True).strip()
    if valid(host):break
    warn('Enter an IPv4 address or DNS name.')
def port(label,default,exclude=0):
    while True:
        s=ask(label,default) or str(default)
        if re.fullmatch('[1-9][0-9]{0,4}',s) and int(s)<=65535 and int(s)!=exclude:
            if s in [get('PORT'),get('API_PORT')]:return int(s)
            try:
                with socket.socket() as sock:sock.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1);sock.bind(('0.0.0.0',int(s)))
                return int(s)
            except OSError:pass
        warn('Port busy, duplicate or invalid.')
port1=port('Node port',get('PORT',sys.argv[4]))
port2=port('Management port',get('API_PORT',62051 if port1!=62051 else 62052),port1)
while True:
    k=ask('API key (UUID)', 'Enter = keep' if get('KEY') else 'Enter = generate',True) or get('KEY') or str(uuid.uuid4())
    try:
        key=uuid.UUID(k)
        if key.int:break
    except ValueError:pass
    warn('Enter a non-zero UUID or press Enter.')
def choice(label,opts,d):
    while True:
        x=(ask(label,d) or d).lower()
        if opts[0]=='auto':x={'y':'auto','yes':'auto','n':'off','no':'off'}.get(x,x)
        if x in opts:return x
        if x in [str(i+1) for i in range(len(opts))]:return opts[int(x)-1]
        warn('Invalid choice.')
proto=choice('Protocol   1) gRPC   2) REST',['grpc','rest'],get('PROTOCOL','grpc'))
crt=data/'server.crt';priv=data/'server.key'
existing=crt.exists() or priv.exists()
mode=choice('SSL   1) Auto (Y)   2) Own PEM   3) Off (N, local only)'+('   4) Keep' if existing else ''),['auto','own','off']+(['keep'] if existing else []),'keep' if existing else get('TLS','auto'))
if interactive:
    print(f'  Review: {label}  {host}  {proto}  TLS {mode}  TCP {port1}/{port2}',file=out)
    if original('Install node?','y/N').lower() not in ('y','yes'):raise SystemExit('Cancelled')
bind=os.environ.get('FARS_LOCAL_BIND' ,'0.0.0.0')
if mode=='off':
    bind='127.0.0.1'
    print('  Local only. Remote panel requires TLS.',file=out)
else:
    if mode=='keep':
        mode=get('TLS','own')
        if mode=='off':mode='own'
    elif mode=='own':
        for name,pem_label in [('server.crt','Certificate chain path'),('server.key','Private key path')]:
            src=Path(ask(pem_label))
            if not src.is_file():raise SystemExit('PEM file missing')
            shutil.copyfile(src,stage/name)
        crt,priv=stage/'server.crt',stage/'server.key'
    else:
        def entry(h):
            try:return 'IP:'+str(ipaddress.IPv4Address(h))
            except ValueError:return 'DNS:'+h
        while True:
            extra=[h.strip() for h in ask('Extra SANs','IPv4/DNS, comma separated or Enter').split(',') if h.strip()]
            if len(extra)<=20 and all(valid(h) for h in extra):break
            warn('Invalid SAN')
        san=','.join(dict.fromkeys(entry(h) for h in [host,'localhost','127.0.0.1']+extra))
        crt,priv=stage/'server.crt',stage/'server.key'
        subprocess.run(['openssl','req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:P-256','-nodes','-days','825','-subj','/CN=FARS NODE','-addext','subjectAltName='+san,'-keyout',priv,'-out',crt],check=True)
    ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER).load_cert_chain(crt,priv,password='')
    opt='-checkip' if host.replace('.','').isdigit() else '-checkhost'
    check=subprocess.check_output(['openssl','x509','-in',crt,'-noout',opt,host],text=True)
    subprocess.run(['openssl','x509','-in',crt,'-noout','-checkend','0'],check=True)
    if 'does match certificate' not in check:raise SystemExit('Certificate mismatch. Select Auto or supply matching PEM files.')
env.update({'FARS_NODE_'+k:str(v) for k,v in dict(NAME=label,KEY=key,PORT=port1,API_PORT=port2,PROTOCOL=proto,TLS=mode,BIND=bind,ADDRESS=host,DATA=data).items()})
(stage/'node.env').write_text(''.join(f'{k}={v}\n' for k,v in env.items()))

CONFIG
then
  echo 'Invalid node settings. Check the address, ports, key and certificate.' >&4
  exit 1
fi
exec 6<&-
if ((node_ui)); then step 'Saving node settings'; fi
mkdir -p /var/backups
backup=$(mktemp -d /var/backups/fars-node.XXXXXXXX)
for part in server.key server.crt node.env; do
  if [[ -f $data/$part ]]; then cp -p "$data/$part" "$backup/"; fi
  if [[ -f $stage/$part ]]; then install -m600 "$stage/$part" "$data/$part"; fi
done
read_setting(){ sed -n "s/^FARS_NODE_$1=//p" "$data/node.env"; }
port=$(read_setting PORT)
management=$(read_setting API_PORT)
proto=$(read_setting PROTOCOL)
mode=$(read_setting TLS)
address=$(read_setting ADDRESS)
unset FARS_NODE_PORT FARS_NODE_KEY FARS_NODE_BIND FARS_NODE_DATA FARS_NODE_PROTOCOL FARS_NODE_TLS
node_stage 3 'FARS Node' 'Building and starting node'
python3 - "$source_dir" <<'GOCONFIG'
import sys
from pathlib import Path
base=Path(sys.argv[1])
def change(name,pairs):
    p=base/name
    s=p.read_text()
    for before,after in pairs:
        if after in s and not (before.startswith("grpcServer :=") and before in s):continue
        if before not in s:raise SystemExit('Unsupported source: '+name)
        s=s.replace(before,after,1)
    if s!=p.read_text():p.write_text(s)
change('compose.yml',[('SERVICE_PROTOCOL: grpc','SERVICE_PROTOCOL: "\x24{FARS_NODE_PROTOCOL:-grpc}"\n      FARS_LOCAL_PLAIN: "\x24{FARS_NODE_TLS:-auto}"')])
change('cmd/node/main.go',[('import (','import (\n\t"crypto/tls"'),('tlsConfig, err := tlsutil.LoadTLSCredentials(cfg.SslCertFile, cfg.SslKeyFile)','''var tlsConfig *tls.Config
	if os.Getenv("FARS_LOCAL_PLAIN") == "off" {
		if cfg.NodeHost != "127.0.0.1" { log.Fatal("Plain mode requires loopback") }
	} else {
		tlsConfig, err = tlsutil.LoadTLSCredentials(cfg.SslCertFile, cfg.SslKeyFile)
	}''')])
change('controller/rpc/service.go',[('creds := credentials.NewTLS(tlsConfig)','''var security []grpc.ServerOption
	if tlsConfig != nil {
		security = append(security, grpc.Creds(credentials.NewTLS(tlsConfig)))
	}'''),('grpcServer := grpc.NewServer(\n\t\tgrpc.Creds(creds),','security = append(security,'),('// Register the service','grpcServer := grpc.NewServer(security...)\n\t// Register the service')])
change('controller/rest/service.go',[('"net/http"','"net"\n\t"net/http"'),('listener, err := tls.Listen("tcp", addr, tlsConfig)','''listener, err := net.Listen("tcp", addr)
	if err == nil && tlsConfig != nil {
		listener = tls.NewListener(listener, tlsConfig)
	}''')])

GOCONFIG
# Repair only the original v1.5.0 release descriptor before building.
pb="$source_dir/common/service.pb.go"
if [[ $(sha256sum "$pb" | cut -d' ' -f1) == bc75bcecb954bb3065aeb569856a2191f8c7257fc2e3a69b0026636940f58b41 ]]; then
  sed -i 's|B#Z!github.com/FARS-PANEL|B4Z2github.com/FARS-PANEL|' "$pb"
  echo "4c405b706fc82f042bf246fe8a1e8cc88878422721e25c75f0cefe449c20c0d8  $pb" | sha256sum --status -c - || die 'Node descriptor verification failed'
fi
docker compose --env-file "$data/node.env" -p fars-node -f "$source_dir/compose.yml" up -d --build --wait --wait-timeout 90
node_stage 4 'Management' 'Starting management API'
install -d -m755 /usr/local/lib/fars-node
cat > "$stage/management.py" <<'MANAGER'
import hmac,ssl,subprocess,threading,os,json,sys
sys.path.insert(0,'/usr/local/lib/fars-node')
import egress
threading.Thread(target=egress.monitor,daemon=True).start()
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
data=Path('/var/lib/fars-node')
env=dict(x.split('=',1) for x in (data/'node.env').read_text().splitlines() if '=' in x)
key=env['FARS_NODE_KEY'].encode()
lock=threading.Lock()
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def reply(self,status,body):
        self.send_response(status)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if not hmac.compare_digest(self.headers.get('x-api-key','').encode(),key):
            return self.reply(401,b'{"detail":"Unauthorized"}')
        if self.command=='POST' and self.path=='/egress':
            try:
                n=int(self.headers.get('Content-Length','0'))
                if not 0<n<=8192:raise ValueError()
                payload=json.loads(self.rfile.read(n))
                if payload['source']!='wg0':raise ValueError()
                return self.reply(200,json.dumps(egress.request(payload)).encode())
            except Exception:
                return self.reply(409,b'{"detail":"Invalid routing settings"}')
        if self.command=='GET' and self.path=='/':
            return self.reply(200,b'{"service":"FARS Node"}')
        if self.command!='POST' or self.path!='/node/hard_reset':
            return self.reply(404,b'{"detail":"Unsupported operation"}')
        if not lock.acquire(False):return self.reply(409,b'{"detail":"Busy"}')
        try:
            subprocess.run(['/usr/bin/docker','restart','fars-node-fars-node-1'],timeout=50,check=True)
            self.reply(200,b'{"detail":"Restarted"}')
        except subprocess.SubprocessError:self.reply(500,b'{"detail":"Restart failed"}')
        finally:lock.release()
    do_POST=do_GET
class Server(ThreadingHTTPServer):
    def process_request_thread(self,request,client_address):
        request.settimeout(8)
        try:
            if ctx:request=ctx.wrap_socket(request,server_side=True)
            super().process_request_thread(request,client_address)
        except OSError:request.close()
ctx=None
if env['FARS_NODE_TLS']!='off':
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(data/'server.crt',data/'server.key')
srv=Server((env['FARS_NODE_BIND'] if ctx else '127.0.0.1',int(env['FARS_NODE_API_PORT'])),Handler)
srv.serve_forever()

MANAGER
install -m600 "$source_dir/egress.py" /usr/local/lib/fars-node/egress.py
cat > /etc/systemd/system/fars-egress.service <<'GUARD'
[Unit]
Description=FARS WireGuard guard
After=local-fs.target nftables.service
Before=docker.service
[Service]
Type=oneshot
ExecStart=/usr/bin/python3 -I -B /usr/local/lib/fars-node/egress.py
RemainAfterExit=yes
[Install]
WantedBy=multi-user.target
GUARD
install -m700 "$stage/management.py" /usr/local/lib/fars-node/management.py
cat > "$stage/management.service" <<'UNIT'
[Unit]
Description=FARS Node Management
After=docker.service network.target
[Service]
ExecStart=/usr/bin/python3 -I -B /usr/local/lib/fars-node/management.py
Restart=on-failure
RestartSec=4
NoNewPrivileges=yes
ProtectSystem=strict
ReadWritePaths=/var/lib/fars-node
ProtectHome=yes
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
UNIT
install -m644 "$stage/management.service" /etc/systemd/system/fars-node-management.service
systemctl daemon-reload
systemctl enable fars-egress.service fars-node-management.service
systemctl restart fars-node-management.service
node_stage 5 'Health check' 'Checking node and management API'
python3 - "$data" <<'CHECK'
import socket,ssl,sys,time,http.client
from pathlib import Path
data=Path(sys.argv[1])
env=dict(l.split('=',1) for l in (data/'node.env').read_text().splitlines() if '=' in l)
def val(k):return env['FARS_NODE_'+k]
def check(management):
    port=int(val('API_PORT' if management else 'PORT'))
    grpc=not management and val('PROTOCOL')=='grpc'
    sock=socket.create_connection((val('BIND') if val('BIND')!='0.0.0.0' else '127.0.0.1',port),3)
    try:
        if val('TLS')!='off':
            ctx=ssl.create_default_context(cafile=str(data/'server.crt'))
            ctx.set_alpn_protocols(['h2' if grpc else 'http/1.1'])
            sock=ctx.wrap_socket(sock,server_hostname=val('ADDRESS'))
            if grpc and sock.selected_alpn_protocol()!='h2':raise OSError('Expected HTTP/2')
        if grpc:
            sock.sendall(b'PRI * HTTP/2.0\r\n\r\nSM\r\n\r\n'+bytes.fromhex('000000040000000000'))
            with sock.makefile('rb') as f: header=f.read(9)
            if header[3:4]!=b'\x04':raise OSError('Missing HTTP/2 SETTINGS')
        else:
            url='/' if management else '/info'
            sock.sendall(('GET '+url+' HTTP/1.1\r\nHost: localhost\r\nx-api-key: '+val('KEY')+'\r\nConnection: close\r\n\r\n').encode())
            response=http.client.HTTPResponse(sock)
            response.begin()
            if response.status!=200:raise OSError('HTTP '+str(response.status))
    finally:sock.close()
for i in range(30):
    try:
        check(False)
        check(True)
        break
    except (OSError,http.client.HTTPException) as exc:
        if i==29:raise SystemExit('Node readiness: '+str(exc))
        time.sleep(2)

CHECK
exec >&3 2>&4
if [[ $mode == off ]]; then address=127.0.0.1; fi
if ((node_ui)); then
  finish_step
  ui_box 'FARS Node installed' "Address $address" "Protocol $proto" "Node port $port" "Management $management" "TLS $mode"
  ui_done
else
  printf 'FARS Node %s:%s (%s) management %s TLS %s\n' "$address" "$port" "$proto" "$management" "$mode"
fi
if [[ $mode != off ]]; then printf 'Certificate: %s/server.crt\n' "$data"; fi
printf 'API key: sudo sed -n "s/^FARS_NODE_KEY=//p" %s/node.env\n' "$data"

#!/usr/bin/env python3
import fcntl,json,os,re,secrets,shutil,subprocess,sys,tempfile,time,urllib.request
from pathlib import Path
src=Path(__file__).resolve().parents[2]
root=Path('/opt/fars-runtime')
code=root/'panel'
state=root/'state.json'
unit=Path('/etc/systemd/system/fars-runtime.service')
manager=Path('/usr/local/bin/fars-panel')
legacy=Path(os.environ.get('FARS_INSTALL_DIR','/opt/fars-panel'))
modes=('docker','native','binary')
def run(*args,**kw):
    return subprocess.run(list(map(str,args)),check=True,**kw)
def output(*args):
    return run(*args,text=True,stdout=subprocess.PIPE).stdout.strip()
def require(ok,msg):
    if not ok:raise SystemExit(msg)
def write(path,text,mode=0o600):
    with tempfile.NamedTemporaryFile('w',dir=path.parent,delete=False) as t:
        t.write(text);t.flush();os.fchmod(t.fileno(),mode)
    os.replace(t.name,path)
def save(d):write(state,json.dumps(d))
def inspect(name):
    return json.loads(output('docker','inspect',name))[0]
def detect():
    if state.exists():return json.loads(state.read_text())
    if not (legacy/'.installer.env').exists():
        require(not (legacy/'.env').exists(),'Unmanaged panel detected. No changes made.')
        if shutil.which('docker'):
            require(not output('docker','ps','-aq','--filter','label=com.docker.compose.service=fars-panel'),'Existing Docker panel found. Set FARS_INSTALL_DIR to its managed directory.')
        return {}
    def container(service):
        ids=output(legacy/'compose.sh','ps','-q',service).split()
        require(len(ids)==1,'Expected one running managed '+service)
        return inspect(ids[0])
    panel,db=container('fars-panel'),container('database')
    require(panel['HostConfig']['RestartPolicy']['Name']=='unless-stopped','Expected Docker unless-stopped restart policy')
    mounts=[m['Source'] for m in panel['Mounts'] if m['Destination'] in ('/var/lib/pasarguard','/var/lib/fars-panel')]
    require(len(mounts)==1 and Path(mounts[0]).is_dir(),'Cannot identify data volume')
    net=set(panel['NetworkSettings']['Networks']) & set(db['NetworkSettings']['Networks'])
    require(len(net)==1,'Expected one common Docker network')
    ports=panel['NetworkSettings']['Ports']['8000/tcp']
    require(len(ports)==1 and ports[0]['HostIp']=='127.0.0.1','Expected a loopback port behind a reverse proxy')
    require(output('docker','exec',panel['Id'],'cat','/code/app/version.py').strip()==(src/'app/version.py').read_text().strip(),'Update the Docker panel to this release before switching')
    require('@database:3306/' in (legacy/'.env').read_text(),'Unsupported database layout')
    return dict(mode='docker',env=str(legacy/'.env'),data=mounts[0],db=db['Id'],network=net.pop(),container=panel['Id'],port=int(ports[0]['HostPort']),legacy=str(legacy))
def prepare(binary):
    missing=[k for k in ('cc','curl','python3','systemctl') if not shutil.which(k)]
    if missing or not shutil.which('uv') and not (root/'tools/bin/uv').exists():
        run('apt-get','update')
        run('apt-get','install','-y','build-essential','python3-venv','curl','ca-certificates')
    uv=shutil.which('uv')
    if not uv:
        uv=root/'tools/bin/uv'
        if not uv.exists():
            run('python3','-m','venv',root/'tools')
            run(root/'tools/bin/pip','install','uv')
    if code.exists():
        require((code/'app/version.py').read_bytes()==(src/'app/version.py').read_bytes(),'Existing runtime release differs')
    if not code.exists():
        dest=Path(tempfile.mkdtemp(dir=root,prefix='stage-'))/'panel'
        require(not dest.exists(),'Review incomplete /opt/fars-runtime/staging before retry')
        shutil.copytree(src,dest,ignore=shutil.ignore_patterns('.git','.env','.installer.env','.venv','__pycache__','node_modules','*.db','compose.sh'))
        dest.rename(code)
        dest.parent.rmdir()
    os.chdir(code)
    os.environ.update(UV_PYTHON_INSTALL_DIR=str(root/'python'),UV_LINK_MODE='copy',UV_PROJECT_ENVIRONMENT=str(code/'.venv'))
    os.umask(0o022)
    try:
        run(uv,'python','install','3.14','3.12')
        run(uv,'sync','--python','3.14','--frozen','--no-dev','--no-install-project')
        if not (root/'sales/bin/python3.12').exists():run(uv,'venv','--python','3.12',root/'sales')
        run(uv,'pip','install','--python',root/'sales/bin/python3.12','-r','sales-requirements.txt')
        run(uv,'pip','install','--target',root/'ssh','paramiko==4.0.0')
        if binary:run('.venv/bin/python','deploy/runtime/build.py')
        run('.venv/bin/python','-c','import uvicorn,asyncmy,cryptography,dotenv')
    finally:os.umask(0o077)
def fresh():
    port=int(os.environ.get('FARS_PANEL_PORT','8000'))
    require(1024<=port<=65535,'Invalid port')
    import socket
    with socket.socket() as sock:sock.bind(('127.0.0.1',port))
    if not shutil.which('mysql') or not shutil.which('mysqld'):
        run('apt-get','update');run('apt-get','install','-y','mysql-server')
    run('systemctl','enable','--now','mysql')
    db='fars_'+secrets.token_hex(5)
    pw=secrets.token_hex(24)
    sql=f"CREATE DATABASE {db} CHARACTER SET utf8mb4;CREATE USER '{db}'@'127.0.0.1' IDENTIFIED BY '{pw}';GRANT ALL ON {db}.* TO '{db}'@'127.0.0.1';"
    run('mysql','--protocol=socket','-uroot',input=sql,text=True)
    env=root/'panel.env'
    write(env,f'SQLALCHEMY_DATABASE_URL=mysql+asyncmy://{db}:{pw}@127.0.0.1:3306/{db}\nUVICORN_HOST=127.0.0.1\nUVICORN_PORT={port}\nDASHBOARD_PATH=/dashboard/\n')
    data=root/'data';data.mkdir(mode=0o700,exist_ok=True)
    return dict(mode='pending',port=port,data=str(data),env=str(env))
def render(d,mode):
    dep='docker.service' if d.get('db') else 'mysql.service'
    require(re.fullmatch(r'/[A-Za-z0-9_./-]+',d['data']),'Unsupported volume path')
    return f"""[Unit]
Description=FARS Panel ({mode})
After=network-online.target {dep}
Wants=network-online.target {dep}
[Service]
Type=simple
WorkingDirectory={code}
BindPaths={d['data']}:/var/lib/pasarguard
BindReadOnlyPaths={root}/sales:/opt/fars-python {root}/ssh:/opt/fars-ssh
BindPaths={code}:/code
ExecStart={code}/.venv/bin/python {code}/deploy/runtime/run.py {mode}
Restart=on-failure
RestartSec=5
TimeoutStopSec=45
PrivateTmp=yes
UMask=0077
[Install]
WantedBy=multi-user.target
"""
def health(port):
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    for _ in range(60):
        try:
            with opener.open(f'http://127.0.0.1:{port}/health',timeout=2) as r:
                if json.load(r)=={'status':'ok'}:return True
        except Exception:pass
        time.sleep(2)
    return False
def control(d,op):
    if d['mode']=='docker':
        if op=='stop':run('docker','stop','-t','45',d['container'])
        elif op=='start':run('docker','start',d['container'])
        elif op=='status':run('docker','ps','-a','--filter','id='+d['container'])
        elif op=='logs':run('docker','logs','--tail','100',d['container'])
        else:run('docker','restart',d['container'])
    elif op=='logs':run('journalctl','-u',unit.name,'-n','100','--no-pager')
    elif op=='start':run('systemctl','enable','--now',unit.name)
    elif op=='stop':run('systemctl','disable','--now',unit.name)
    else:run('systemctl',op,unit.name,'--no-pager')
def activate(d):
    if d['mode']!='docker':
        write(unit,render(d,d['mode']),0o644)
        run('systemctl','daemon-reload')
    save(d)
    control(d,'start')
    require(health(d['port']),'Health check failed')
def switch(d,target):
    require(target in modes,'Unknown method')
    require(legacy.is_absolute(),'Absolute installation path required')
    if d.get('legacy') and d['mode']=='docker' and state.exists() and target!='docker':
        current=output(Path(d['legacy'])/'compose.sh','ps','-q','fars-panel')
        require(current==d['container'],'Docker container changed. Review the installation before switching.')
    if d.get('mode') in ('native','binary') and src!=code and (code/'app/version.py').read_bytes()!=(src/'app/version.py').read_bytes():
        require(target==d['mode'],'Run bash install.sh upgrade before changing method')
        return upgrade(d)
    if d.get('mode')==target:
        print('Already using',target);return
    if target=='docker' and d.get('container') and d.get('mode')!='docker':
        require(output('docker','inspect','--format','{{.State.Running}}',d['container'])=='false','Docker panel already running')
        require(output('docker','run','--rm','--network','none','--entrypoint','cat',inspect(d['container'])['Image'],'/code/app/version.py')==(code/'app/version.py').read_text().strip(),'Docker version differs. Update Docker image before switching.')
    if d and d['mode']!='pending':
        print('Switching',d['mode'],'->',target,'causes a short interruption. Database and data stay in place.')
        require(input('Confirm backup is ready and switch [yes/N] ').strip()=='yes','Cancelled')
    if d and d['mode']=='docker' and d.get('legacy'):
        print('The database and existing nodes remain in Docker.')
    if target!='docker':
        if (root/'prepared').exists() and src!=code:
            require((code/'app/version.py').read_bytes()==(src/'app/version.py').read_bytes(),'Existing prepared code differs. Refusing stale launch.')
        if not (root/'prepared').exists():
            require(not (code/'.env').exists(),'Unexpected environment file')
            prepare(target=='binary')
            write(root/'prepared','1')
        elif target=='binary' and not (code/'.venv/bin/fars-binary').exists():run(code/'.venv/bin/python','deploy/runtime/build.py',cwd=code)
        if target=='binary':run(code/'.venv/bin/fars-binary','--self-test',cwd=code)
        if not d:
            d=fresh()
            save(d)
    else:
        require(d and d.get('mode')!='pending','Use install.sh for initial Docker installation')
        if d.get('legacy'):
            require(inspect(d['container'])['State']['Running']==False,'Old Docker panel already running')
        elif not d.get('container'):
            require(shutil.which('docker'),'Install Docker Engine first. Current panel kept running.')
            run('docker','build','-t','fars-panel:runtime',code)
            d['container']=output('docker','create','--restart','unless-stopped','--network','host','--env-file',d['env'],'-v',d['data']+':/var/lib/pasarguard','fars-panel:runtime')
    if not state.exists():save(d)
    if d.get('db'):
        require(inspect(d['db'])['State']['Running'],'Database is not running')
    if d['mode']!='pending':
        run(code/'.venv/bin/python','deploy/runtime/run.py','check',cwd=code)
        require(health(d['port']),'Current panel is unhealthy. Not switching.')
    if not (root/'original-command').exists() and manager.exists():shutil.copy2(manager,root/'original-command')
    manager.parent.mkdir(parents=True,exist_ok=True)
    write(manager,'#!/bin/bash\n# Managed by the FARS PANEL installer\nexec python3 /opt/fars-runtime/panel/deploy/runtime/manage.py "$@"\n',0o755)
    new=dict(d,mode=target)
    write(root/'previous.json',json.dumps(d))
    if d['mode']!='pending':
        try:control(d,'stop')
        except BaseException:
            control(d,'start')
            raise
    try:activate(new)
    except BaseException:
        print('Activation failed. Stopping target and restoring previous method.',file=sys.stderr)
        try:control(new,'stop')
        except subprocess.CalledProcessError:
            if target=='docker' or subprocess.run(['systemctl','is-active','--quiet',unit.name]).returncode==0:raise
        save(d)
        if d['mode']!='pending':activate(d)
        raise
    print('FARS PANEL ready:',target,'http://127.0.0.1:'+str(d['port'])+'/dashboard/','| fars-panel owner-key')

def upgrade(d):
    require(d.get('mode') in ('native','binary'),'Use the Docker manager to update the Docker panel.')
    require(src!=code and (code/'.venv/bin/python').is_file(),'Run from the new extracted release')
    old=(code/'app/version.py').read_text()
    require('1.4.7' in old and '1.4.8' in (src/'app/version.py').read_text(),'Expected installed 1.4.7 and extracted 1.4.8')
    require((code/'sales.payload').exists()==(src/'sales.payload').exists(),'Wrong mother/child bundle')
    for rel in ['uv.lock','sales-requirements.txt','check_mysql.py']:
        require((code/rel).read_bytes().replace(b'1.4.7',b'1.4.8')==(src/rel).read_bytes(),'Incompatible dependencies or schema: '+rel)
    require(input('Backup ready? Update to 1.4.8 and restart [yes/N] ').strip()=='yes','Cancelled')
    run(code/'.venv/bin/python','deploy/runtime/run.py','check',cwd=code)
    require(health(d['port']),'Existing panel is unhealthy')
    stage=Path(tempfile.mkdtemp(prefix='release-',dir=root))
    target=stage/'panel'
    previous=stage/'previous'
    try:
        shutil.copytree(src,target,ignore=shutil.ignore_patterns('.git','.env','.installer.env','.venv','__pycache__','node_modules','*.db','compose.sh'))
        shutil.copytree(code/'.venv',target/'.venv',symlinks=True)
        elf=target/'.venv/bin/fars-binary'
        elf.unlink(missing_ok=True)
        if d['mode']=='binary':
            run(target/'.venv/bin/python','deploy/runtime/build.py',cwd=target)
            run(elf,'--self-test',cwd=target)
        run(target/'.venv/bin/python','-c','import uvicorn,asyncmy,cryptography,dotenv',cwd=target)
    except BaseException:
        shutil.rmtree(stage,ignore_errors=True)
        raise
    try:control(d,'stop')
    except BaseException:
        control(d,'start')
        raise
    try:
        code.rename(previous)
        target.rename(code)
        activate(d)
    except BaseException:
        if previous.exists():
            if code.exists():
                control(d,'stop')
                code.rename(target)
            previous.rename(code)
        activate(d)
        raise
    print('FARS 1.4.8 ready. Previous code retained at',previous)

def main(args):
    if args and args[0] in ('-h','--help','help'):
        print('fars-panel method [docker|native|binary] | status | start | stop | restart | logs | owner-key | cli');return
    require(os.geteuid()==0,'Run using sudo')
    require(Path('/run/systemd/system').is_dir(),'systemd required')
    os.umask(0o077)
    root.mkdir(exist_ok=True,parents=True)
    require(not root.is_symlink() and root.stat().st_uid==0,'Untrusted runtime directory')
    root.chmod(0o755)
    with (root/'.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        d=detect()
        if d.get('mode')=='docker' and d.get('legacy') and (not args or args[0]!='method'):
            os.environ['FARS_INSTALL_DIR']=d['legacy']
            os.execv('/bin/bash',['bash',str(code/'fars-panel'),*args])
        op=args[0] if args else 'menu'
        if op in ('menu','tui'):
            print('FARS PANEL |',d.get('mode','new'))
            opts=['method','status','start','stop','restart','logs','owner-key','cli']
            for i,name in enumerate(opts,1):print(i,name)
            choice=input('Select [Enter to exit] ').strip()
            if not choice:return
            require(choice in list('12345678'),'Invalid option')
            op=opts[int(choice)-1]
        if op=='upgrade':return upgrade(d)
        if op=='method':
            value=args[1] if len(args)>1 else input('1 Docker   2 Native (systemd)   3 Binary (systemd)   Enter to cancel: ').strip()
            if not value:return
            target=dict(zip('123',modes)).get(value,value.lower())
            require(not manager.is_symlink() and (not manager.exists() or 'Managed by the FARS PANEL installer' in manager.read_text()),'Refusing to overwrite an unmanaged command')
            require(not unit.exists() or state.exists(),'Service name already in use')
            switch(d,target);return
        require(d and d.get('mode')!='pending','Use fars-panel method to finish setup')
        op={'up':'start','down':'stop'}.get(op,op)
        if op in ('status','start','stop','restart','logs'):control(d,op);return
        if op in ('cli','owner-key'):
            extra=['generate-temp-key'] if op=='owner-key' else args[1:]
            if d['mode']=='docker':
                run('docker','exec','-it' if sys.stdin.isatty() else '-i',d['container'],'fars-panel-cli',*extra)
            else:run(code/'.venv/bin/python','deploy/runtime/run.py','cli',*extra,cwd=code)
            return
        raise SystemExit('Use fars-panel --help for supported commands')
if __name__=='__main__':main(sys.argv[1:])

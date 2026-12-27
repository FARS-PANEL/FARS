"""Loopback-only Warp-Plus workers. A Docker bridge accepts only its local gateway."""
import asyncio, json, os, socket, struct, time, subprocess, hashlib, platform
from pathlib import Path

PORTS={'warp':19841,'psiphon':19842}
PAID=('windscribe','hotspotshield','surfshark','expressvpn')
PORTS.update({s:19843+i for i,s in enumerate(PAID)})
LEASE=Path('/tmp/fars-premium-lease-142')

STATE=Path('/tmp/fars-vpn-state-142')
ROOT=Path('/var/lib/fars-panel' if any(r.split()[4]=='/var/lib/fars-panel' for r in Path('/proc/self/mountinfo').read_text().splitlines()) else '/var/lib/pasarguard')
def endpoint():
    if os.environ.get('UVICORN_HOST')=='fars-panel' or socket.gethostname()=='fars-panel':
        for line in Path('/proc/net/route').read_text().splitlines()[1:]:
            dev,dst,gw,*_=line.split()
            if dst=='00000000':
                host=socket.gethostbyname('fars-panel')
                import ipaddress
                if not ipaddress.ip_address(host).is_private: raise ValueError('Private bridge required')
                return host,socket.inet_ntoa(struct.pack('<I',int(gw,16)))
        raise ValueError('Docker gateway unavailable')
    return '127.0.0.1',None

PROBED={}
def verified(result):
    for service in PORTS:
        timestamp=result.pop('verified_'+service,0)
        if result.get(service) in ('starting','ready','retry') and not wanted(service):
            result[service]='off'
        if result.get(service)=='ready':
            try:requested=(ROOT/('prepare-'+service+'-142')).stat().st_mtime_ns
            except FileNotFoundError:requested=0
            if timestamp<requested or time.time_ns()-timestamp>30_000_000_000:
                result[service]='starting'
    return result

def status():
    try:
        if time.time()-STATE.stat().st_mtime<18:return verified(json.loads(STATE.read_text()))
    except (OSError,ValueError):pass
    return {k:'unavailable' for k in PORTS}

def request(service):
    if service not in PORTS: raise ValueError('Unknown provider')
    (ROOT/('prepare-'+service+'-142')).touch(mode=0o600)

def wanted(service):
    try:
        if time.time()-(ROOT/('prepare-'+service+'-142')).stat().st_mtime<300:return True
    except FileNotFoundError:pass
    try:
        return any(r['service']==service and r.get('managed') for r in json.loads((ROOT/'traffic-139.json').read_text())['routes'])
    except (OSError,KeyError,ValueError,TypeError):return False

async def forward(reader,writer,port,gateway):
    other=None
    async def pump(a,b):
        while buf:=await a.read(65536):
            b.write(buf)
            await b.drain()
        if b.can_write_eof():b.write_eof()
    try:
        if writer.get_extra_info('peername')[0]!=gateway:return
        remote,other=await asyncio.open_connection('127.0.0.1',port)
        async with asyncio.TaskGroup() as group:
            group.create_task(pump(reader,other))
            group.create_task(pump(remote,writer))
    except Exception:pass
    finally:
        writer.close()
        if other:other.close()

async def healthy(port):
    p=await asyncio.create_subprocess_exec('/usr/bin/curl','-q','--silent','--fail','--max-time','8','--noproxy','','--proxy',f'socks5h://127.0.0.1:{port}','https://www.cloudflare.com/cdn-cgi/trace',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env={'PATH':'/usr/bin:/bin'})
    return await p.wait()==0

def permitted(service):
    if service not in PAID:
        import localR3
        return localR3.installed(service)
    import providers142 as p
    try:return p.installed(service) and p.file(service,'json').exists() and time.time()-LEASE.stat().st_mtime<40
    except OSError:return False

async def worker(service,state):
    address,gateway=endpoint()
    external=PORTS[service]
    port=external+100 if gateway else external
    profile=ROOT/('warp-plus-'+service)
    while True:
        proc=server=None
        try:
            if not permitted(service) or not wanted(service):
                state[service]='off'
                await asyncio.sleep(2)
                continue
            state[service]='starting'
            with socket.socket() as test:test.bind(('127.0.0.1',port))
            updated=None
            if service in PAID:
                import providers142 as p
                if await asyncio.to_thread(p.digest,p.ENGINE)!=p.DIGEST:raise ValueError()
                source=p.file(service,'json')
                updated=source.stat().st_mtime_ns
                data=p.config(p.load(service),port)
                with p.ENGINE.open('rb') as exe:
                    proc=await asyncio.create_subprocess_exec('/proc/self/fd/'+str(exe.fileno()),'run','-c','stdin',pass_fds=(exe.fileno(),),cwd='/tmp',env={'HOME':'/tmp','PATH':'/usr/bin:/bin'},user=65530+PAID.index(service),group=65534,extra_groups=[],umask=0o077,stdin=subprocess.PIPE,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
                proc.stdin.write(data)
                await proc.stdin.drain()
                proc.stdin.close()
                del data
            else:
                import localR3
                with localR3.lock():
                    if not localR3.installed(service):continue
                    profile.mkdir(mode=0o700,exist_ok=True)
                if profile.is_symlink():raise ValueError()
                profile_id=profile.stat().st_ino
                opt=localR3.settings_path(service)
                stamp=opt.stat().st_mtime_ns if opt.exists() else 0
                os.chown(profile,65534,65534)
                import localR3
                if not await asyncio.to_thread(localR3.valid):raise ValueError()
                args=['--bind',f'127.0.0.1:{port}','--cache-dir','.']
                with localR3.launch_args(service) as (extra,fds),localR3.BIN.open('rb') as exe:
                    proc=await asyncio.create_subprocess_exec('/proc/self/fd/'+str(exe.fileno()),*args,*extra,pass_fds=(exe.fileno(),*fds),cwd=profile,env={'HOME':str(profile),'PATH':'/usr/bin:/bin'},user=65534,group=65534,extra_groups=[],umask=0o077,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
            def current():
                if not permitted(service) or not wanted(service):return False
                return source.stat().st_mtime_ns==updated if updated is not None else profile.is_dir() and profile.stat().st_ino==profile_id and (opt.stat().st_mtime_ns if opt.exists() else 0)==stamp
            failures=0
            while proc.returncode is None and current():
                started=time.time_ns()
                if await healthy(port) and proc.returncode is None and current():
                    PROBED['verified_'+service]=started
                    if gateway and server is None:
                        server=await asyncio.start_server(lambda r,w:forward(r,w,port,gateway),address,external)
                    state[service]='ready'
                    failures=0
                else:
                    failures+=1
                    state[service]='retry' if failures>=3 else 'starting'
                    if failures>=12:break
                for _ in range(10 if not failures else 3):
                    await asyncio.sleep(1)
                    if proc.returncode is not None or not current():break
        except Exception:
            state[service]='retry'
        finally:
            if server:server.close();await server.wait_closed()
            if proc and proc.returncode is None:
                try:
                    proc.terminate()
                    await asyncio.wait_for(proc.wait(),5)
                except asyncio.TimeoutError:
                    proc.kill()
                    await proc.wait()
                except ProcessLookupError:pass
        PROBED.pop('verified_'+service,None)
        state[service]='retry' if wanted(service) else 'off'
        await asyncio.sleep(10 if wanted(service) else 1)

async def main():
    import providers142
    try:await asyncio.to_thread(providers142.migrate_profiles)
    except Exception:print("VPN profile migration failed",flush=True)
    import localR3
    try:await asyncio.to_thread(localR3.migrate)
    except Exception:print('Warp-Plus migration failed',flush=True)
    state={s:'off' for s in PORTS}
    tasks=[asyncio.create_task(worker(s,state)) for s in PORTS]
    while not any(t.done() for t in tasks):
        tmp=STATE.with_suffix('.tmp')
        tmp.write_text(json.dumps(state|PROBED))
        tmp.replace(STATE)
        await asyncio.sleep(2)

if __name__=='__main__':
    import sys
    sys.modules['vpn142']=sys.modules[__name__]
    asyncio.run(main())

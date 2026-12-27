import os,sys,json,subprocess,time,ipaddress
from pathlib import Path
from dotenv import dotenv_values
state=json.loads(Path('/opt/fars-runtime/state.json').read_text())
os.chdir(Path(__file__).resolve().parents[2])
values=dotenv_values(state['env'],interpolate=False)
url=values['SQLALCHEMY_DATABASE_URL']
if state.get('db'):
    for attempt in range(40):
        result=subprocess.run(['docker','inspect','--format','{{json .NetworkSettings.Networks}}',state['db']],capture_output=True,text=True)
        if not result.returncode:
            ip=json.loads(result.stdout).get(state['network'],{}).get('IPAddress')
            if ip:
                url=url.replace('@database:', '@'+str(ipaddress.IPv4Address(ip))+':')
                break
        time.sleep(2)
    else:raise SystemExit('Docker MySQL unavailable')
os.environ.update({k:v for k,v in values.items() if v is not None})
os.environ.update(SQLALCHEMY_DATABASE_URL=url,UVICORN_HOST='127.0.0.1',UVICORN_PORT=str(state['port']),PATH=str(Path.cwd()/'.venv/bin')+':/usr/local/bin:/usr/bin:/bin')
python=str(Path.cwd()/'.venv/bin/python')
if sys.argv[1]=='cli':
    os.execv(python,[python,'fars-panel-cli.py',*sys.argv[2:]])
if sys.argv[1]=='check':
    os.execv(python,[python,'check_mysql.py'])
subprocess.run([python,'check_mysql.py','--startup'],check=True)
subprocess.Popen([python,'vpn142.py'])
subprocess.Popen(['/opt/fars-python/bin/python3.12','sales_runtime.py'])
if sys.argv[1]=='binary':
    path=str(Path.cwd()/'.venv/bin/fars-binary')
    os.execv(path,[path])
os.execv(python,[python,'main.py'])

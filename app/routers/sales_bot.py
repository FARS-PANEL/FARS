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

router=APIRouter(prefix="/api/sales-bot")
def data_dir():
    mounts={line.split()[4] for line in Path('/proc/self/mountinfo').read_text().splitlines()}
    return Path('/var/lib/fars-panel' if '/var/lib/fars-panel' in mounts else '/var/lib/pasarguard')
base=data_dir()/'sales' 
config=base/'settings.json'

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
    if not d and h['state']!='offline':h={'state':'idle'}
    return dict(enabled=True,configured=bool(d),revision=d.get('revision',d.get('generation')),paused=d.get('paused',False),cron=d.get('cron',''),last_restart=last_restart,admin_id=d.get('admin_id'),username=d.get('username'),state=h['state'] if h['state']=='offline' or h.get('generation')==d.get('generation') else 'waiting')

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
    if state()['state']=='offline':raise HTTPException(503,'Worker offline')
    # The isolated bot verifies credentials with Telegram, outside panel request logs.
    base.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (base/'setup.lock').open('a') as lock:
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

from fastapi import APIRouter,Depends,HTTPException,Response
import asyncio,time,os,psutil
from datetime import datetime,timezone
from pathlib import Path
from sqlalchemy import select,func,text
from app.db import get_db
from app.db.models import Node,User
from app import history as h
from .authentication import get_current_session

async def owner(admin=Depends(get_current_session)):
    if not admin.is_owner or admin.custom_api_key_id is not None or not await h.premium_active():
        raise HTTPException(403,"Owner and Premium required")
    return admin

router=APIRouter(prefix='/api/suite',dependencies=[Depends(owner)])

def metrics(scan):
    io=psutil.net_io_counters()
    result=dict(cpu=psutil.cpu_percent(interval=.12),ram=psutil.virtual_memory().percent,
        disk=psutil.disk_usage(h.folder.parent if h.folder.parent.exists() else '/').percent,
        rx=io.bytes_recv,tx=io.bytes_sent,at=time.time())
    if scan:
        path=os.environ.get('UVICORN_SSL_CERTFILE')
        result['tls']=None
        if path:
            try:
                from cryptography import x509
                cert=x509.load_pem_x509_certificate(Path(path).read_bytes())
                result['tls']=(cert.not_valid_after_utc-datetime.now(timezone.utc)).days
            except Exception:result['tls']='error'
    return result

@router.get('/live')
async def live(response:Response,scan:bool=False,db=Depends(get_db)):
    response.headers['Cache-Control']='no-store'
    out=await asyncio.to_thread(metrics,scan)
    start=time.monotonic()
    out['mysql']=await db.scalar(text('SELECT 1'))==1
    out['db_ms']=round((time.monotonic()-start)*1000,1)
    rows=await db.execute(select(Node.id,Node.name,Node.status,Node.xray_version,Node.uplink,Node.downlink).order_by(Node.id))
    out['nodes']=[dict(id=i,name=n,state=s.value,xray=v,up=u,down=d) for i,n,s,v,u,d in rows]
    if scan:
        out['revision']=await db.scalar(text('SELECT version_num FROM alembic_version'))
        checks={'cpu':out['cpu']<90,'ram':out['ram']<90,'disk':out['disk']<90,
                'mysql':out['mysql'] and out['revision']=='71bb133a0441'}
        if out['tls'] is not None:checks['tls']=isinstance(out['tls'],int) and out['tls']>=14
        enabled=[n for n in out['nodes'] if n['state']!='disabled']
        if enabled:
            checks['nodes']=all(n['state']=='connected' for n in enabled)
            checks['xray']=all(n['xray'] for n in enabled)
        out.update(checks=checks,score=round(sum(checks.values())*100/len(checks)))
    return out

@router.get('/history')
async def history(response:Response):
    response.headers['Cache-Control']='no-store'
    items=await asyncio.to_thread(h.journal)
    return [dict(id=x['id'],at=x['at'],actor=x['actor'],kind=x['kind'],done=x['done'],
                 name=x['before'].get('username'),changes=changes) for x in items if (changes:=h.diff(x))]

def require(ok):
    if not ok:raise HTTPException(409,'Record changed or cannot safely restore')

@router.post('/restore/{event}')
async def restore(event:str,admin=Depends(owner),db=Depends(get_db)):
    from .user import user_operator
    from .settings import settings_operator
    from app.models.user import UserModify,UserCreate
    from app.models.settings import SettingsSchema
    from app.db.crud.admin import get_admin_by_id,build_admin_details
    import fcntl
    h.folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (h.folder/'restore.lock').open('a') as lock:
        try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError:raise HTTPException(409,'Busy')
        events=await asyncio.to_thread(h.journal)
        x=next((x for x in events if x['id']==event),None)
        require(x and not x['done'] and h.diff(x))
        a,b=x['before'],x['after']
        if x['kind']=='settings':
            require(await h.preferences(db,True)==b)
            from app.db.models import Settings
            raw=await db.scalar(select(Settings.subscription).with_for_update())
            await settings_operator.modify_settings(db,SettingsSchema(subscription={**raw,**a}))
            await h.record('settings',admin,b,a)
        elif x['kind']=='delete':
            require(not any(y['kind']=='delete' and y['before']['username']==a['username'] for y in events[:events.index(x)]))
            require(not await db.scalar(select(User.id).where(User.username==a['username']).with_for_update()))
            require(a['admin_id'] and a['status']=='active' and a['group_ids'])
            account=await get_admin_by_id(db,a['admin_id'],load_users=False,load_usage_logs=False)
            require(account and account.status.value=='active')
            body={k:v for k,v in a.items() if k in UserCreate.model_fields and v is not None}
            if a['data_limit']:
                require(a['data_limit']>a['used_traffic'])
                body['data_limit']=a['data_limit']-a['used_traffic']
            if a['expire']:require(datetime.fromisoformat(a['expire'])>datetime.now(timezone.utc))
            await user_operator.create_user(db,new_user=UserCreate.model_validate(body),admin=build_admin_details(account))
        else:
            now=await h.snapshot(db,a['id'],True)
            require(now and all(now[k]==v for k,v in b.items() if k!='used_traffic'))
            values={k:a[k] for k in h.diff(x) if k in UserModify.model_fields}
            require(len(values)==len(h.diff(x)))
            require(values and values.get('status','active') in ('active','disabled','on_hold'))
            for key in ('expire','data_limit','speed_limit_bytes_per_second'):
                if key in values and values[key] is None:values[key]=0
            if 'note' in values and values['note'] is None:values['note']=''
            await user_operator.modify_user_by_id(db,a['id'],UserModify.model_validate(values),admin)
        await asyncio.to_thread(h.journal,None,event)
        return {'ok':True}

@router.get('/access')
async def access(response:Response):
    response.headers["Cache-Control"]="private, no-store"
    return {'enabled':True}

display=APIRouter()
@display.get('/api/suite/display')
async def display_policy(response:Response, admin=Depends(get_current_session)):
    response.headers['Cache-Control']='private, no-store'
    return {'advertising':not await h.premium_active()}

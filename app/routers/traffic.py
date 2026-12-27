from fastapi import Request
import localR3
import vpn142
from fastapi import APIRouter,Depends,HTTPException,Response
from sqlalchemy import select
from app.db.models import CoreConfig,CoreType
from app.db import get_db
from app import traffic_policy as tp
from .authentication import get_current_session
import asyncio
from app.personal_subscription import premium_active

async def owner(admin=Depends(get_current_session)):
    if not admin.is_owner or admin.custom_api_key_id is not None:raise HTTPException(403,"Owner only")

router=APIRouter(prefix="/api/traffic-routes",dependencies=[Depends(owner)])

async def cores(db):
    return (await db.execute(select(CoreConfig.id,CoreConfig.name,CoreConfig.config).where(CoreConfig.type==CoreType.xray))).all()

@router.get("")
async def get(response:Response,db=Depends(get_db)):
    response.headers["Cache-Control"]="private, no-store"
    return dict(installed={s:dict(installed=provider.installed(s),configured=provider.file(s,'json').exists()) for s in provider.SERVICES}|{s:localR3.summary(s) for s in localR3.FREE},local=vpn142.status(),premium=await premium_active(),policy=await asyncio.to_thread(tp.read),cores=[dict(id=i,name=n,
        inputs=[a["tag"] for a in c.get("inbounds",[]) if a.get("tag")],
        outputs=[dict(tag=a["tag"],protocol=a["protocol"]) for a in c.get("outbounds",[]) if a.get("tag") and a.get("protocol") in ("socks","wireguard")]) for i,n,c in await cores(db)])

@router.put("")
async def put(policy:tp.Policy,previous:tp.Policy,db=Depends(get_db)):
    paid=[r for r in policy.routes if r.service in tp.PREMIUM]
    if paid and not await premium_active():
        stored=await asyncio.to_thread(tp.read)
        if any(r not in stored.routes for r in paid):
            raise HTTPException(403,"Premium required")
    for route in policy.routes:
        if route.managed and route not in previous.routes and vpn142.status().get(route.service)!='ready':
            raise HTTPException(409,"Connect the local provider first")
    rows=await cores(db)
    try:
        if {r.core for r in policy.routes}-{i for i,n,c in rows}:raise ValueError("Unknown Xray core")
        for i,n,c in rows:tp.apply(c,i,policy)
        await asyncio.to_thread(localR3.save,policy,previous,tp.save)
    except ValueError as exc:raise HTTPException(409,str(exc)) from exc
    return {"saved":True}


@router.get('/local/{service}')
def local_status(service:str,response:Response):
    response.headers['Cache-Control']='no-store'
    if service not in vpn142.PORTS:raise HTTPException(404)
    return {'state':vpn142.status()[service]}

@router.post('/local/{service}')
async def local_start(service:str,response:Response,request:Request):
    if service not in vpn142.PORTS:raise HTTPException(404)
    if service in tp.PREMIUM:raise HTTPException(403,"Use the premium profile endpoint")
    raw=bytearray()
    async for chunk in request.stream():
        if len(raw)+len(chunk)>32768:raise HTTPException(413)
        raw.extend(chunk)
    if raw and request.headers.get('content-type','').split(';')[0]!='application/json':raise HTTPException(415)
    def prepare():
        import json
        with localR3.lock():
            if not localR3.installed(service):raise HTTPException(409,"Install first")
            try:localR3.configure(service,json.loads(raw or b'{}'))
            except Exception:raise HTTPException(422,'Invalid VPN settings') from None
            vpn142.request(service)
    await asyncio.to_thread(prepare)
    return local_status(service,response)

import providers142 as provider

async def authorize_provider(service):
    if service not in provider.SERVICES:raise HTTPException(404)
    if not await premium_active():raise HTTPException(403,"Premium required")

@router.post('/providers/{service}/install')
async def install_provider(service:str):
    await authorize_provider(service)
    try:await asyncio.to_thread(provider.install,service)
    except Exception:raise HTTPException(502,"Verified installation failed") from None
    return {'installed':True}

@router.post('/providers/{service}/connect')
async def connect_provider(service:str,request:Request):
    await authorize_provider(service)
    if request.headers.get('content-type','').split(';')[0]!='application/json':raise HTTPException(415)
    if not provider.installed(service):raise HTTPException(409,'Install first')
    raw=bytearray()
    async for chunk in request.stream():
        if len(raw)+len(chunk)>250000:raise HTTPException(413)
        raw.extend(chunk)
    import json
    try:
        data=json.loads(raw)
        def configure():
            with localR3.lock():
                if not provider.installed(service):raise ValueError()
                if data and not data.get('profile'):raise ValueError()
                if data.get('profile'):provider.configure(service,data)
                elif not provider.file(service,'json').exists():raise ValueError()
                vpn142.request(service)
        await asyncio.to_thread(configure)
    except Exception:raise HTTPException(422,'Check WireGuard or inline OpenVPN profile and service credentials') from None
    return {'state':'starting'}

@router.delete('/providers/{service}')
async def remove_provider(service:str):
    if service not in provider.SERVICES:raise HTTPException(404)
    def delete():
        with localR3.lock():
            if any(r.service==service and r.managed for r in tp.read().routes):raise HTTPException(409,'Remove linked routes first')
            provider.remove(service)
    await asyncio.to_thread(delete)
    return {'installed':False}


@router.post('/local/{service}/install')
def install_free(service:str):
    if service not in localR3.FREE:raise HTTPException(404)
    try:localR3.install(service)
    except Exception:raise HTTPException(503,"Local installation failed") from None
    return {'installed':True}

@router.delete('/local/{service}/install')
def remove_free(service:str):
    if service not in localR3.FREE:raise HTTPException(404)
    try:localR3.remove(service,tp.read)
    except ValueError:raise HTTPException(409,"Remove and save linked routes first") from None
    return {'installed':False}

@router.post('/providers/{service}/disconnect')
async def disconnect_provider(service:str):
    if service not in vpn142.PORTS:raise HTTPException(404)
    def stop():
        with localR3.lock():
            if any(r.service==service and r.managed for r in tp.read().routes):
                raise HTTPException(409,'Remove linked routes first')
            (vpn142.ROOT/('prepare-'+service+'-142')).unlink(missing_ok=True)
    await asyncio.to_thread(stop)
    return {'state':'stopping'}

@router.post('/providers/{service}/test')
async def probe_provider(service:str,response:Response):
    import ipaddress,subprocess
    if service not in localR3.FREE:await authorize_provider(service)
    response.headers['Cache-Control']='no-store'
    if vpn142.status()[service]!='ready' or not vpn142.wanted(service):raise HTTPException(503)
    _,gateway=vpn142.endpoint()
    port=vpn142.PORTS[service]+(100 if gateway else 0)
    try:
        raw=await asyncio.to_thread(subprocess.check_output,['/usr/bin/curl','-q','-fsS','--max-time','8','--max-filesize','4096','--noproxy','','--proxy',f'socks5h://127.0.0.1:{port}','https://www.cloudflare.com/cdn-cgi/trace'],stderr=subprocess.DEVNULL,timeout=10,env={'PATH':'/usr/bin:/bin'})
        ip=ipaddress.ip_address(next(x[3:] for x in raw.decode().splitlines() if x.startswith('ip=')))
        if not ip.is_global:raise ValueError()
        return {'ip':str(ip)}
    except Exception:raise HTTPException(502,'Tunnel probe failed') from None

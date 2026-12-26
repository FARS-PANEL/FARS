from fastapi import APIRouter,Depends,HTTPException,Response
from sqlalchemy import select
from app.db.models import CoreConfig,CoreType
from app.db import get_db
from app import traffic_policy as tp
from .authentication import get_current_session
import asyncio

async def owner(admin=Depends(get_current_session)):
    if not admin.is_owner or admin.custom_api_key_id is not None:raise HTTPException(403,"Owner only")

router=APIRouter(prefix="/api/traffic-routes",dependencies=[Depends(owner)])

async def cores(db):
    return (await db.execute(select(CoreConfig.id,CoreConfig.name,CoreConfig.config).where(CoreConfig.type==CoreType.xray))).all()

@router.get("")
async def get(response:Response,db=Depends(get_db)):
    response.headers["Cache-Control"]="private, no-store"
    return dict(policy=await asyncio.to_thread(tp.read),cores=[dict(id=i,name=n,
        inputs=[a["tag"] for a in c.get("inbounds",[]) if a.get("tag")],
        outputs=[dict(tag=a["tag"],protocol=a["protocol"]) for a in c.get("outbounds",[]) if a.get("tag") and a.get("protocol") in ("socks","wireguard")]) for i,n,c in await cores(db)])

@router.put("")
async def put(policy:tp.Policy,previous:tp.Policy,db=Depends(get_db)):
    rows=await cores(db)
    try:
        if {r.core for r in policy.routes}-{i for i,n,c in rows}:raise ValueError("Unknown Xray core")
        for i,n,c in rows:tp.apply(c,i,policy)
        await asyncio.to_thread(tp.save,policy,previous)
    except ValueError as exc:raise HTTPException(409,str(exc)) from exc
    return {"saved":True}

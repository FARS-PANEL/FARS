import re
import ssl
import aiohttp
from fastapi import APIRouter,Depends,HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from app.db import AsyncSession,get_db
from app.db.models import CoreConfig,CoreType,Node
from .authentication import get_current_session
from .premium import require_premium


async def owner(admin=Depends(get_current_session)):
    if not admin.is_owner:
        raise HTTPException(403,"Owner only")


router=APIRouter(prefix="/wireguard",dependencies=[Depends(owner),Depends(require_premium)])


def nodes():
    return select(Node,CoreConfig.config).join(CoreConfig,Node.core_config_id==CoreConfig.id).where(CoreConfig.type==CoreType.wg)


@router.get("/egress")
async def choices(db:AsyncSession=Depends(get_db)):
    return [{"id":n.id,"name":n.name} for n,c in (await db.execute(nodes())).all() if c.get("interface_name")=="wg0"]


class Policy(BaseModel):
    node_id:int
    target:str|None=None
    rules:list[dict[str,str]]|None=None


@router.post("/egress")
async def route(req:Policy,db:AsyncSession=Depends(get_db)):
    row=(await db.execute(nodes().where(Node.id==req.node_id))).first()
    if not row or row[1].get("interface_name")!="wg0":
        raise HTTPException(404,"Unknown WireGuard node")
    n=row[0]
    if not n.api_key or not n.server_ca or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.-]*",n.address):
        raise HTTPException(409,"IPv4 or DNS and management TLS required")
    try:
        ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
        ctx.load_verify_locations(cadata=n.server_ca)
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=15)) as session:
            async with session.post(f"https://{n.address}:{n.api_port}/egress",headers={"x-api-key":n.api_key},
                                    ssl=ctx,allow_redirects=False,json={"source":"wg0","target":req.target,"rules":req.rules}) as r:
                if r.status!=200:
                    raise HTTPException(409,"Check node, tunnel and routing settings")
                data=await r.json()
                return {k:data[k] for k in ("selected","rules","tunnels")}
    except (ValueError,TypeError,KeyError,OSError,TimeoutError,aiohttp.ClientError):
        raise HTTPException(502,"Check node TLS and management service") from None

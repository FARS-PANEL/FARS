import asyncio
from typing import Literal
from urllib.parse import urlsplit
import aiohttp
from fastapi import APIRouter,Depends,HTTPException,Response
from pydantic import BaseModel,ConfigDict,Field
from app import my_domains as domains
from .authentication import get_current_session
from config import dashboard_settings,subscription_env_settings
from app.settings import subscription_settings

router=APIRouter(prefix="/api/my-domains",tags=["My Domains"])

class Command(BaseModel):
    model_config=ConfigDict(extra="forbid")
    action:Literal["install","enable","disable","default","remove"]
    kind:Literal["panel","sub"]
    value:str=Field("",max_length=253)
    host:str=Field("",max_length=253)

async def identity(admin=Depends(get_current_session)):
    if admin.custom_api_key_id is not None or (admin.id is None and not admin.is_owner):
        raise HTTPException(403)
    return admin

class Origins(BaseModel):
    model_config=ConfigDict(extra="forbid")
    sub:str=Field(max_length=261)
    panel:str=Field(max_length=261)

def origin_name(raw):
    raw=raw.strip().lower().removeprefix("https://").removesuffix("/")
    return domains.validate_host(raw) if raw else ""

async def destinations():
    def host(url):
        try:
            name=urlsplit(url if "://" in url else "//"+url).hostname or ""
            return domains.validate_host(name)
        except (HTTPException,ValueError):
            return ""
    sub=subscription_env_settings.url_prefix.strip() or (await subscription_settings()).url_prefix or ""
    return {"panel":host(dashboard_settings.url_prefix),"sub":host(sub)}

async def effective(d):
    return {**await destinations(),**d.get("origins",{})}

@router.put("")
async def configure(body:Origins,a=Depends(identity)):
    if not a.is_owner or not await domains.premium_active():
        raise HTTPException(403)
    values={k:origin_name(v) for k,v in body.model_dump().items() if v.strip()}
    if not all(values.values()):
        raise HTTPException(422,"invalid")
    base=await destinations()
    def save(d):
        before={**base,**d.get("origins",{})}
        after={**base,**values}
        for pair in d["records"].values():
            for kind,r in pair.items():
                if r["active"] and before[kind.rstrip("0123456789")]!=after[kind.rstrip("0123456789")]:
                    raise HTTPException(409,"in_use")
                if r["verified"] and r["host"] in after.values():
                    raise HTTPException(409,"occupied")
        if any(h in d["retired"] for h in values.values()):
            raise HTTPException(409,"occupied")
        d["origins"]=values
    data=domains.update(save)
    return await view(data,a,True)

async def verify_dns(r,target):
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=7)) as session:
        async def lookup(name,kind):
            async with session.get("https://cloudflare-dns.com/dns-query",params={"name":name,"type":kind},
                    headers={"Accept":"application/dns-json"},allow_redirects=False) as res:
                res.raise_for_status()
                data=await res.json(content_type=None)
                return [x["data"].strip('"').rstrip(".").lower() for x in data.get("Answer",[])
                    if x["type"]==kind and x["name"].rstrip(".").lower()==name]
        try:
            cn,txt=await asyncio.gather(lookup(r["host"],5),lookup("_fars."+r["host"],16))
            return bool(target and target in cn and "fars="+r["proof"] in txt)
        except (aiohttp.ClientError,TimeoutError,KeyError,ValueError,TypeError):
            return False

async def view(d,a,active):
    key=a.id or 0
    permitted=a.is_owner or key in d["permissions"]
    result={"allowed":permitted,"premium":active}
    if permitted and active:
        result.update(limit=d.get("limits",{}).get(str(key),6),owner=a.is_owner,targets=await effective(d),path=("/"+dashboard_settings.path.strip("/")).rstrip("/")+"/",
            records={k:{x:y for x,y in r.items() if x!="nonce"} for k,r in d["records"].get(str(key),{}).items()})
    return result

@router.get("")
async def listing(response:Response,a=Depends(identity)):
    response.headers["Cache-Control"]="private, no-store"
    return await view(domains.read(),a,await domains.premium_active())

@router.post("")
async def change(cmd:Command,a=Depends(identity)):
    key=a.id or 0
    if not (a.is_owner or domains.granted(key)) or not await domains.premium_active():
        raise HTTPException(403)
    targets=await effective(domains.read())
    verified=None
    if cmd.action=="enable":
        r=next((v for k,v in domains.read()["records"].get(str(key),{}).items() if k.startswith(cmd.kind) and v["host"]==cmd.host),None)
        if not r or r["host"]!=cmd.host or cmd.value!=r["nonce"]:
            raise HTTPException(409,"probe")
        if not await verify_dns(r,targets[cmd.kind]):
            raise HTTPException(409,"dns")
        verified=r["nonce"]
    base=await destinations()
    def commit(data):
        if targets!={**base,**data.get("origins",{})}:
            raise HTTPException(409,"stale")
        if cmd.action in ("install","enable") and (cmd.host or cmd.value).strip().lower().rstrip(".") in base.values():
            raise HTTPException(422,"invalid")
        domains.apply(data,key,a.is_owner,cmd,targets,verified)
        import time
        events=data.setdefault("events",{}).setdefault(str(key),[])
        events.append([int(time.time()),cmd.action,cmd.host or cmd.value])
        del events[:-80]
    d=domains.update(commit)
    return await view(d,a,True)

import fcntl
import json
import os
import re
import secrets
import tempfile
from contextvars import ContextVar
from fastapi import HTTPException
from starlette.responses import Response
from app.personal_subscription import base, premium_active
from config import subscription_env_settings

root = base.parent / "my-domains"
scope_admin = ContextVar("domain_admin", default=None)
label = r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
zone_pattern = re.compile(rf"(?:{label}\.)+[a-z]{{2,63}}")
panel_admin = ContextVar("panel_admin",default=None)
probe_path = "/.well-known/fars-domain"

def read():
    try:
        return json.loads((root / "domains.json").read_bytes())
    except FileNotFoundError:
        return {"permissions":[], "records":{}, "retired":[]}

def update(fn):
    root.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (root / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        data = read()
        fn(data)
        with tempfile.NamedTemporaryFile(dir=root,delete=False) as out:
            out.write(json.dumps(data).encode())
            out.flush()
            os.fsync(out.fileno())
        os.replace(out.name, root / "domains.json")
        return data

def granted(key):
    return key in read()["permissions"]

def grant(key, enabled):
    if enabled is None or (not enabled and not root.exists()):
        return
    def change(d):
        if enabled:
            if key not in d["permissions"]:
                d["permissions"].append(key)
        else:
            d["permissions"] = [i for i in d["permissions"] if i != key]
            for r in d["records"].pop(str(key), {}).values():
                retire(d,r)
    update(change)

def retire(d,r):
    if r["verified"] and r["host"] not in d["retired"]:
        d["retired"].append(r["host"])

def validate_host(value):
    name=value.lower().strip().rstrip(".")
    if len(name)>253 or not zone_pattern.fullmatch(name):
        raise HTTPException(422,"invalid")
    return name

def apply(d,key,owner,cmd,targets,verified=None):
    if not owner and key not in d["permissions"]:
        raise HTTPException(403)
    records=d["records"].setdefault(str(key),{})
    slots=[cmd.kind]+[cmd.kind+str(i) for i in range(2,11)]
    if cmd.action=="install":
        selected=next((x for x in slots if x not in records),None)
        if not selected or len(records)>=d.get("limits",{}).get(str(key),6):raise HTTPException(409,"limit")
    else:
        selected=next((x for x in slots if records.get(x,{}).get("host")==cmd.host),None)
    r=records.get(selected)
    if cmd.action=="install":
        host=validate_host(cmd.value)
        if not targets[cmd.kind] or host in targets.values():
            raise HTTPException(422,"invalid")
        if r or any(x["host"]==host and (x["verified"] or pair is records)
                    for pair in d["records"].values() for x in pair.values()):
            raise HTTPException(409,"occupied")
        records[selected]=dict(host=host,active=False,default=False,verified=False,
            proof=secrets.token_hex(16),nonce=secrets.token_hex(24))
        return
    if not r or cmd.host!=r["host"]:
        raise HTTPException(409,"stale")
    if cmd.action=="remove":
        retire(d,r)
        del records[selected]
    elif cmd.action=="enable":
        if not verified or verified!=r["nonce"] or r["host"] in targets.values():
            raise HTTPException(409,"probe")
        if any(other is not r and other["verified"] and other["host"]==r["host"]
               for pair in d["records"].values() for other in pair.values()):
            raise HTTPException(409,"occupied")
        r.update(active=True,verified=True,nonce=secrets.token_hex(24))
        if r["host"] in d["retired"]:
            d["retired"].remove(r["host"])
    elif cmd.action=="disable":
        r.update(active=False,default=False,nonce=secrets.token_hex(24))
    elif cmd.action=="default":
        if not r["active"]:
            raise HTTPException(409,"inactive")
        flag=not r["default"]
        for k,item in records.items():
            if k.startswith(cmd.kind):item["default"]=False
        r["default"]=flag

def check_panel(key):
    if panel_admin.get() is not None and (key or 0)!=panel_admin.get():
        raise HTTPException(403,"Wrong panel domain")

def preferred(pair,kind):
    rows=[r for k,r in pair.items() if k.startswith(kind) and r["active"]]
    first=next((r for r in rows if r["default"]),None)
    if first and first.get("failover") and first.get("failures",0)>=3:
        return next((r for r in rows if r.get("healthy") and r.get("failures",0)==0),first)
    return first

async def subscription_origin(key):
    r=preferred(read()["records"].get(str(key),{}),"sub")
    if r and r["active"] and await premium_active():
        return "https://"+r["host"]

class DomainGate:
    def __init__(self,app):
        self.app=app

    async def __call__(self,scope,receive,send):
        if scope["type"] not in ("http","websocket"):
            return await self.app(scope,receive,send)
        host=dict(scope["headers"]).get(b"host",b"").decode("latin1").lower().split(":")[0].rstrip(".")
        data=read()
        path=scope["path"]
        if scope["type"]=="http" and path.startswith(probe_path+"/"):
            for pair in data["records"].values():
                for r in pair.values():
                    if host==r["host"] and path==probe_path+"/"+r["proof"]:
                        return await Response(r["nonce"],headers={"Cache-Control":"no-store","Access-Control-Allow-Origin":"*"})(scope,receive,send)
            return await Response(status_code=404)(scope,receive,send)
        for key,pair in data["records"].items():
            for kind,r in pair.items():
                if host!=r["host"] or not r["verified"]:
                    continue
                kind=kind.rstrip("0123456789")
                sub=(scope["type"]=="http" and scope.get("method")=="POST" and path=="/api/user/mobile/login" and kind=="sub") or path.startswith("/"+subscription_env_settings.path.strip("/")+"/")
                if r["active"] and (kind=="sub")==sub and await premium_active():
                    if kind=="panel" and path=="/" and scope["type"]=="http":
                        from config import dashboard_settings
                        route=dashboard_settings.path.strip("/")
                        if route:
                            return await Response(status_code=302,headers={"Location":"/"+route+"/","Cache-Control":"no-store"})(scope,receive,send)
                    context=scope_admin if sub else panel_admin
                    token=context.set(int(key))
                    try:
                        async def measured(message):
                            if message["type"]=="http.response.body":
                                from app.routers.studio import count
                                count(host,len(message.get("body",b"")),not message.get("more_body"))
                            await send(message)
                        return await self.app(scope,receive,measured)
                    finally:
                        context.reset(token)
                return await self.deny(scope,receive,send)
        if host in data["retired"]:
            return await self.deny(scope,receive,send)
        return await self.app(scope,receive,send)

    async def deny(self,scope,receive,send):
        if scope["type"]=="websocket":
            return await send({"type":"websocket.close","code":1008})
        return await Response(status_code=404)(scope,receive,send)

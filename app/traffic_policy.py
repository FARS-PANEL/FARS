"""Apply to each pristine Xray runtime configuration before distribution."""
from copy import deepcopy

COUNTRIES = ("ir", "ru", "cn", "vn")
TAG = "fars-global-deny-139"

def compile_policy(config, domains=(), ips=(), *, geoip_available=(), extra_domains=None):
    """Match country suffixes and optional curated domains. IPs require node GeoIP data."""
    selected, ranges = set(domains), set(ips)
    if (selected | ranges) - set(COUNTRIES):
        raise ValueError("Unsupported country")
    result = deepcopy(config)
    if not (selected or ranges):
        return result
    if ranges - set(geoip_available):
        raise ValueError("Missing GeoIP data for selected destinations")
    routes = result.setdefault("routing", {})
    if not isinstance(routes, dict):
        raise ValueError("Invalid Xray routing")
    rules = routes.setdefault("rules", [])
    out = result.get("outbounds")
    if not out or not isinstance(out, list) or not isinstance(rules, list):
        raise ValueError("Invalid Xray routing")
    if any(entry.get("tag") == TAG for entry in out + routes.get("balancers", [])):
        raise ValueError("Reserved outbound tag already present")
    deny = {"type": "field", "outboundTag": TAG}
    prefix = []
    if selected:
        names = {cc for cc in selected}
        if "ir" in selected:
            names.add("xn--mgba3a4f16a")
        for country in selected:
            for name in (extra_domains or {}).get(country, []):
                name = name.strip().rstrip(".").encode("idna").decode().lower()
                if not name or not all(label and label.replace("-", "").isalnum() and not label.startswith("-") and not label.endswith("-") for label in name.split(".")):
                    raise ValueError("Invalid domain")
                names.add(name)
        prefix.append(dict(deny, domain=["domain:" + name for name in sorted(names)]))
    if ranges:
        routes["domainStrategy"] = "IPOnDemand"
        prefix.append(dict(deny, ip=["geoip:" + cc for cc in sorted(ranges)]))
    out.append({"protocol":"blackhole","tag":TAG,"settings":{}})
    rules[:0] = prefix
    return result

import json
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

class Route(BaseModel):
    model_config=ConfigDict(extra="forbid")
    core:int=Field(gt=0)
    inbound:str=Field(min_length=1,max_length=256)
    outbound:str=Field(min_length=1,max_length=256)
    service:Literal["warp","psiphon"]

class Policy(BaseModel):
    model_config=ConfigDict(extra="forbid")
    domains:list[Literal["ir","cn","ru","vn"]]=Field(default_factory=list,max_length=4)
    ips:list[Literal["ir","cn","ru","vn"]]=Field(default_factory=list,max_length=4)
    routes:list[Route]=Field(default_factory=list,max_length=512)

def location():
    from app.personal_subscription import base
    return base.parent/'traffic-139.json'

def read():
    try:return Policy.model_validate_json(location().read_bytes())
    except FileNotFoundError:return Policy()

def apply(config,core,policy):
    out=compile_policy(config,policy.domains,policy.ips,geoip_available=COUNTRIES)
    inbound={i.get("tag") for i in config.get("inbounds",[])}
    ex={i.get("tag"):i.get("protocol") for i in config.get("outbounds",[])}
    used=set()
    rules=[]
    for r in policy.routes:
        if r.core!=core:continue
        protocols=("socks",) if r.service=="psiphon" else ("socks","wireguard")
        if r.inbound in used or r.inbound not in inbound or ex.get(r.outbound) not in protocols:
            raise ValueError("Check inbound and outbound tags and remove duplicate routes")
        used.add(r.inbound)
        rules.append(dict(type="field",inboundTag=[r.inbound],outboundTag=r.outbound))
    if rules:
        offset=bool(policy.domains)+bool(policy.ips)
        target=out.setdefault("routing",{}).setdefault("rules",[])
        target[offset:offset]=rules
    return out

def runtime(raw,core):
    p=read()
    if not (p.domains or p.ips or any(r.core==core for r in p.routes)):return raw
    return json.dumps(apply(json.loads(raw),core,p),ensure_ascii=False)

def save(policy,previous):
    import fcntl,tempfile,os
    path=location()
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with path.with_suffix('.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        if read()!=previous:raise ValueError("Reload to review concurrent changes")
        with tempfile.NamedTemporaryFile(dir=path.parent,delete=False) as tmp:
            try:
                tmp.write(policy.model_dump_json().encode())
                tmp.flush()
                os.fsync(tmp.fileno())
                os.replace(tmp.name,path)
            finally:
                if os.path.exists(tmp.name):
                    os.unlink(tmp.name)


def validate_change(ids, config=None):
    policy = read()
    if config is None:
        if any(route.core in ids for route in policy.routes):
            raise ValueError("Remove linked traffic routes before deleting or changing this core")
    elif policy.domains or policy.ips or any(route.core in ids for route in policy.routes):
        apply(config, ids[0], policy)

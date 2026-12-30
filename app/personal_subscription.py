import asyncio
import logging
import os
import re
import tempfile
from pathlib import Path
from pydantic import BaseModel, ConfigDict, Field, AnyHttpUrl, field_validator

class Preferences(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    hours: int | None = Field(default=None, strict=True, ge=1, le=168)
    title: str = Field(default="", max_length=100)
    support: str = Field(default="", max_length=512)
    website: str = Field(default="", max_length=512)
    announcement: str = Field(default="", max_length=300)
    link: str = Field(default="", max_length=512)

    @field_validator("title","support","website","announcement","link", mode="before")
    @classmethod
    def printable(cls,v):
        if not isinstance(v,str) or re.search(r"[\x00-\x1f\x7f]",v):
            raise ValueError("Invalid text")
        return v

    @field_validator("support","website","link")
    @classmethod
    def url(cls,v,info):
        if not v:
            return ""
        if info.field_name=="support" and re.fullmatch(r"@[a-zA-Z][a-zA-Z0-9_]{3,31}", v):
            v="https://t.me/"+v[1:]
        u=AnyHttpUrl(v)
        if u.username or u.password or len(str(u))>512:
            raise ValueError("Invalid URL")
        return str(u)

mounts={line.split()[4] for line in Path('/proc/self/mountinfo').read_text().splitlines()}
base=Path('/var/lib/fars-panel' if '/var/lib/fars-panel' in mounts else '/var/lib/pasarguard')/'personal-subscriptions'

def read(admin_id):
    try:
        return Preferences.model_validate_json((base/f"{int(admin_id)}.json").read_bytes())
    except FileNotFoundError:
        return Preferences()

def save(admin_id, prefs):
    base.mkdir(mode=0o700,parents=True,exist_ok=True)
    dest=base/f"{int(admin_id)}.json"
    if prefs==Preferences():
        dest.unlink(missing_ok=True)
        return
    with tempfile.NamedTemporaryFile(dir=base,delete=False) as f:
        try:
            f.write(prefs.model_dump_json().encode())
            f.flush()
            os.replace(f.name,dest)
        finally:
            Path(f.name).unlink(missing_ok=True)

_tokens=re.compile(r"\{(USERNAME|DATA_USAGE|DATA_LEFT|DATA_LIMIT|DAYS_LEFT|EXPIRE_DATE|JALALI_EXPIRE_DATE|TIME_LEFT|STATUS_EMOJI|USAGE_PERCENTAGE|ADMIN_USERNAME)\}")

def expand(template,values):
    return _tokens.sub(lambda m: str(values.get(m[1],m[0])),template)

async def apply_personal(user,headers,encode,info=False):
    key=getattr(user,"host_name_admin_id",None)
    if key is None:
        return headers
    try:
        p=await asyncio.to_thread(read,key)
    except (ValueError,OSError):
        logging.getLogger(__name__).warning("Invalid subscription preferences for admin %s",key)
        return headers
    if p==Preferences():
        return headers
    if not granted(key):
        from app.db import GetDB
        from app.db.models import Admin
        from sqlalchemy import select
        async with GetDB() as db:
            if await db.scalar(select(Admin.role_id).where(Admin.id==key))!=1:
                return headers
    if not await premium_active():
        return headers
    values={}
    if _tokens.search(p.announcement) or (not info and _tokens.search(p.title)):
        from app.subscription.share import setup_format_variables
        values=setup_format_variables(user)
    changes={"support-url":p.support,"announce":encode(expand(p.announcement,values)) if p.announcement else None,"announce-url":p.link}
    if not info:
        changes.update({"profile-title":encode(expand(p.title,values)) if p.title else None,"profile-update-interval":str(p.hours) if p.hours else None,"profile-web-page-url":p.website})
    updates={k:v for k,v in changes.items() if v}
    if not updates:
        return headers
    return {k:v for k,v in headers.items() if k.lower() not in updates} | updates

def granted(key):
    return (base/f"{int(key)}.allow").is_file()

def grant(key,enabled):
    if enabled is None:
        return
    path=base/f"{int(key)}.allow"
    if enabled:
        base.mkdir(mode=0o700,parents=True,exist_ok=True)
        path.touch(mode=0o600)
    else:
        path.unlink(missing_ok=True)

async def premium_active():
    from app.routers.premium import status
    return (await status()).get("state")=="active"

def clear_personal(key):
    (base/f"app-{int(key)}.json").unlink(missing_ok=True)
    grant(key,False)
    (base/f"{int(key)}.json").unlink(missing_ok=True)

async def require_feature():
    from fastapi import HTTPException
    if not await premium_active():
        raise HTTPException(403, "FARS PANEL Premium required")

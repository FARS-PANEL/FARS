import asyncio
import os
import re
import secrets
import time
from pathlib import Path

import aiohttp
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from .authentication import get_current_session

router = APIRouter(prefix="/api/premium")
directory = Path("/var/lib/pasarguard")
discovery = "https://raw.githubusercontent.com/FARS-PANEL/FARS/main/premium-server.txt"
guard = asyncio.Lock()
cached = {}
deadline = 0.0


def save(path, text):
    temp = path.with_name(path.name + secrets.token_hex(8))
    with os.fdopen(os.open(temp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w") as stream:
        stream.write(text)
    os.replace(temp, path)


def device():
    path = directory / ".fars-seat"
    if not path.exists():
        save(path, secrets.token_hex(32))
    value = path.read_text().strip()
    if not re.fullmatch("[a-f0-9]{64}", value):
        raise ValueError("Invalid installation ID")
    return value


async def query(key):
    endpoint = directory / ".fars-issuer"
    url = os.getenv("FARS_MASTER_URL", "").strip()
    if not url and endpoint.exists():
        url = endpoint.read_text().strip()
    if not key and (not url or not (directory / ".fars-seat").exists()):
        return {"state": "inactive"}
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=7)) as session:
        if not url:
            async with session.get(discovery, allow_redirects=False) as response:
                if response.status != 200:
                    return {"state": "unconfigured"}
                url = (await response.text()).strip()
        url = url.rstrip("/")
        if not re.fullmatch(r"https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?", url):
            return {"state": "unconfigured"}
        async with session.post(url + "/check", json={"device": device(), "key": key}, allow_redirects=False) as resp:
            if resp.status != 200:
                return {"state": "offline"}
            result = await resp.json()
            if not isinstance(result, dict):
                return {"state": "offline"}
            if result.get("state") == "active":
                if int(result.get("expires", 0)) <= time.time():
                    return {"state": "expired"}
                if key:
                    save(endpoint, url)
            return result


async def status(key=""):
    global cached, deadline
    async with guard:
        if not key and time.monotonic() < deadline and cached.get("expires", float("inf")) > time.time():
            return cached
        try:
            result = await query(key)
        except (OSError, ValueError, TypeError, aiohttp.ClientError, TimeoutError):
            result = {"state": "offline"}
        cached = result
        deadline = time.monotonic() + (0 if key and result["state"] != "active" else 15)
        return result


class Activation(BaseModel):
    key: str = Field(min_length=10, max_length=100)


@router.get("")
async def info(admin=Depends(get_current_session)):
    result = await status()
    return dict(result, owner=True) if admin.is_owner else {"state": result["state"]}


@router.post("")
async def activate(body: Activation, admin=Depends(get_current_session)):
    if not admin.is_owner:
        raise HTTPException(403)
    return dict(await status(body.key), owner=True)


async def require_premium():
    if (await status())["state"] != "active":
        raise HTTPException(403, "FARS PANEL Premium required")


async def require_split(admin=None):
    await require_premium()

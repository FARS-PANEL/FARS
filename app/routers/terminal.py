import asyncio
import json
import struct
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect

from app.db import GetDB
from app.db.models import AdminStatus
from app.models.admin import AdminDetails, admin_access_expired
from app.utils.logger import get_logger
from config import server_settings

from .authentication import get_admin, get_current_session

router = APIRouter(prefix="/api/system/terminal", tags=["System"])
logger = get_logger("host-terminal")
SOCKET_PATH = Path("/run/fars-terminal/terminal.sock")


@router.get("")
async def terminal_status(admin: AdminDetails = Depends(get_current_session)) -> dict[str, bool]:
    if not admin.is_owner:
        raise HTTPException(403, "Only the owner can access the host terminal")
    return {"enabled": server_settings.host_terminal_enabled and SOCKET_PATH.is_socket()}


def _allowed_origin(ws: WebSocket) -> bool:
    origin = urlsplit(ws.headers.get("origin", ""))
    host = ws.headers.get("host", "")
    return bool(
        origin.netloc
        and origin.netloc.lower() == host.lower()
        and origin.username is None
        and (
            origin.scheme == "https"
            or (origin.scheme == "http" and origin.hostname in ("localhost", "127.0.0.1", "::1"))
        )
    )


async def _owner_session(token: str) -> AdminDetails | None:
    async with GetDB() as db:
        try:
            admin = await get_admin(db, token)
        except HTTPException as exc:
            if exc.status_code not in (401, 403):
                raise
            return None
    if admin and admin.is_owner and admin.status == AdminStatus.active and not admin_access_expired(admin.expires_at):
        return admin
    return None


async def _forward_input(ws: WebSocket, writer: asyncio.StreamWriter) -> None:
    while True:
        message = await ws.receive()
        if message["type"] == "websocket.disconnect":
            return
        data = message.get("bytes")
        if data is not None:
            if len(data) > 65536:
                raise ValueError("terminal input too large")
            kind = 0
        else:
            control = message.get("text") or ""
            if len(control) > 128:
                raise ValueError("terminal control too large")
            resize = json.loads(control)
            if not isinstance(resize, dict):
                raise ValueError("invalid terminal control")
            cols, rows = resize.get("cols"), resize.get("rows")
            if type(cols) is not int or type(rows) is not int or not (1 <= cols <= 512 and 1 <= rows <= 256):
                raise ValueError("invalid terminal dimensions")
            kind = 1
            data = struct.pack("!HH", cols, rows)
        writer.write(struct.pack("!BI", kind, len(data)) + data)
        await writer.drain()


async def _forward_output(ws: WebSocket, reader: asyncio.StreamReader) -> None:
    while data := await reader.read(16384):
        await ws.send_bytes(data)


async def _watch_session(token: str) -> None:
    while True:
        await asyncio.sleep(15)
        if not await _owner_session(token):
            return


@router.websocket("/connect")
async def terminal_connect(ws: WebSocket) -> None:
    try:
        allowed = _allowed_origin(ws)
    except ValueError:
        allowed = False
    if not server_settings.host_terminal_enabled or not allowed:
        await ws.close(code=1008)
        return

    await ws.accept()
    writer = None
    tasks = set()
    close_code = 1000
    try:
        token = await asyncio.wait_for(ws.receive_text(), timeout=5)
        admin = await _owner_session(token) if len(token) <= 8192 else None
        if not admin:
            close_code = 1008
            return
        reader, writer = await asyncio.wait_for(asyncio.open_unix_connection(SOCKET_PATH), timeout=3)
        logger.info("Host terminal opened by owner %s", admin.username)
        await ws.send_text("ready")
        tasks = {
            asyncio.create_task(_forward_input(ws, writer)),
            asyncio.create_task(_forward_output(ws, reader)),
            asyncio.create_task(_watch_session(token)),
        }
        done, _ = await asyncio.wait(tasks, timeout=1800, return_when=asyncio.FIRST_COMPLETED)
        for task in done:
            task.result()
    except WebSocketDisconnect:
        pass
    except (TimeoutError, KeyError, ValueError):
        close_code = 1008
    except OSError:
        close_code = 1011
    finally:
        for task in tasks:
            task.cancel()
        if writer:
            writer.close()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
        try:
            await ws.close(code=close_code)
        except (RuntimeError, WebSocketDisconnect):
            pass

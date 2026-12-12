import asyncio
import json
import struct
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect

from app.db import GetDB
from app.models.admin import AdminDetails, admin_access_expired
from app.utils.logger import get_logger
from config import server_settings

from .authentication import get_admin, get_current_session

router = APIRouter(prefix="/api/system/terminal", tags=["System"])
logger = get_logger("host-terminal")
SOCKET_PATH = Path("/run/fars-terminal/terminal.sock")


@router.get("")
async def terminal_status(admin: AdminDetails = Depends(get_current_session)) -> dict[str, bool]:
    if not admin.can_access_server_tool("terminal"):
        raise HTTPException(403, "Host terminal permission required")
    return {"enabled": server_settings.host_terminal_enabled and SOCKET_PATH.is_socket()}


def _origin_parts(value: str) -> tuple[str, str, int] | None:
    origin = urlsplit(value)
    if (
        origin.hostname is None
        or origin.username is not None
        or origin.password is not None
        or origin.path not in ("", "/")
        or origin.query
        or origin.fragment
    ):
        return None
    if origin.scheme == "https":
        return origin.scheme, origin.hostname, origin.port or 443
    if origin.scheme == "http" and origin.hostname in ("localhost", "127.0.0.1", "::1"):
        return origin.scheme, origin.hostname, origin.port or 80
    return None


def _allowed_origin(ws: WebSocket) -> bool:
    origin = _origin_parts(ws.headers.get("origin", ""))
    if origin is None:
        return False
    expected = server_settings.host_terminal_origin or f"{origin[0]}://{ws.headers.get('host', '')}"
    return origin == _origin_parts(expected)


async def _terminal_session(token: str) -> AdminDetails | None:
    async with GetDB() as db:
        try:
            admin = await get_admin(db, token)
        except HTTPException as exc:
            if exc.status_code not in (401, 403):
                raise
            return None
    if admin and admin.can_access_server_tool("terminal") and not admin_access_expired(admin.expires_at):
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
        if not await _terminal_session(token):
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
        admin = await _terminal_session(token) if len(token) <= 8192 else None
        if not admin:
            close_code = 1008
            return
        try:
            reader, writer = await asyncio.wait_for(asyncio.open_unix_connection(SOCKET_PATH), timeout=3)
        except (OSError, TimeoutError) as exc:
            logger.warning("Host terminal socket unavailable: %s", exc)
            close_code = 1011
            return
        logger.info("Host terminal opened by admin %s", admin.username)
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

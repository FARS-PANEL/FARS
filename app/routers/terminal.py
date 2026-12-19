import asyncio
import hashlib
import os
import secrets
from dataclasses import dataclass
from datetime import datetime, timezone
import json
import struct
from pathlib import Path
from urllib.parse import urlsplit

from cryptography import x509
from fastapi import APIRouter, Depends, HTTPException, Request, Response, WebSocket, WebSocketDisconnect

from app.db import GetDB
from app.models.admin import AdminDetails, admin_access_expired
from app.utils.logger import get_logger
from config import dashboard_settings, server_settings

from .authentication import get_admin, get_current_session

router = APIRouter(prefix="/api/system/terminal", tags=["System"])
logger = get_logger("host-terminal")
SOCKET_PATH = Path("/run/fars-terminal/terminal.sock")


ROOT_SOCKET_PATH = Path("/run/fars-terminal/root.sock")


def _socket_for_admin(admin: AdminDetails) -> Path:
    if admin.is_owner and ROOT_SOCKET_PATH.is_socket():
        return ROOT_SOCKET_PATH
    return SOCKET_PATH


@router.get("/certificate")
def terminal_panel_certificate(admin: AdminDetails = Depends(get_current_session)) -> dict:
    if not admin.is_owner:
        raise HTTPException(403, "Panel owner required")
    if not server_settings.ssl_keyfile or not server_settings.ssl_certfile:
        return {"certificate": None}

    try:
        certificate = x509.load_pem_x509_certificate(Path(server_settings.ssl_certfile).read_bytes())
    except (OSError, ValueError):
        return {"certificate": None, "unreadable": True}

    try:
        names = certificate.extensions.get_extension_for_class(x509.SubjectAlternativeName).value
        domains = names.get_values_for_type(x509.DNSName) + [str(ip) for ip in names.get_values_for_type(x509.IPAddress)]
    except x509.ExtensionNotFound:
        domains = []
    if not domains:
        domains = [str(name.value) for name in certificate.subject.get_attributes_for_oid(x509.oid.NameOID.COMMON_NAME)]
    now = datetime.now(timezone.utc)
    return {
        "certificate": {
            "domains": domains,
            "startsAt": certificate.not_valid_before_utc.isoformat(),
            "expiresAt": certificate.not_valid_after_utc.isoformat(),
            "active": certificate.not_valid_before_utc <= now < certificate.not_valid_after_utc,
        }
    }


@router.get("")
async def terminal_status(admin: AdminDetails = Depends(get_current_session)) -> dict[str, bool | str]:
    if not admin.can_access_server_tool("terminal"):
        raise HTTPException(403, "Host terminal permission required")
    if not server_settings.host_terminal_enabled:
        return {"enabled": False, "reason": "disabled"}
    path = _socket_for_admin(admin)
    enabled = path.is_socket() and os.access(path, os.W_OK)
    if admin.is_owner and path != ROOT_SOCKET_PATH:
        return {"enabled": enabled, "reason": "root_missing"}
    if not enabled:
        return {"enabled": False, "reason": "socket_unavailable"}
    return {"enabled": True, **({"root": True} if path == ROOT_SOCKET_PATH else {})}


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
    expected = server_settings.host_terminal_origin or dashboard_settings.url_prefix or f"{origin[0]}://{ws.headers.get('host', '')}"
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


async def _watch_session(token: str, socket_path: Path) -> None:
    while True:
        await asyncio.sleep(15)
        admin = await _terminal_session(token)
        if not admin or _socket_for_admin(admin) != socket_path:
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
        socket_path = _socket_for_admin(admin)
        try:
            reader, writer = await asyncio.wait_for(asyncio.open_unix_connection(socket_path), timeout=3)
        except (OSError, TimeoutError) as exc:
            logger.warning("Host terminal socket unavailable: %s", exc)
            close_code = 1011
            return
        logger.info("Host terminal opened by admin %s", admin.username)
        await ws.send_text("ready")
        tasks = {
            asyncio.create_task(_forward_input(ws, writer)),
            asyncio.create_task(_forward_output(ws, reader)),
            asyncio.create_task(_watch_session(token, socket_path)),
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


@dataclass
class HttpTerminal:
    owner: bytes
    reader: asyncio.StreamReader
    writer: asyncio.StreamWriter
    read_lock: asyncio.Lock
    write_lock: asyncio.Lock
    expires_at: float
    idle_timer: asyncio.TimerHandle | None = None


_http_terminals: dict[str, HttpTerminal] = {}
_http_terminal_lock = asyncio.Lock()
_NO_STORE = {"Cache-Control": "no-store"}


def _close_http_terminal(session_id: str) -> None:
    session = _http_terminals.pop(session_id, None)
    if session:
        if session.idle_timer:
            session.idle_timer.cancel()
        session.writer.close()


def _touch_http_terminal(session_id: str, session: HttpTerminal) -> None:
    loop = asyncio.get_running_loop()
    if session.idle_timer:
        session.idle_timer.cancel()
    session.idle_timer = loop.call_at(min(loop.time() + 40, session.expires_at), _close_http_terminal, session_id)


async def _http_terminal_owner(request: Request, admin: AdminDetails = Depends(get_current_session)) -> tuple[bytes, Path]:
    if not server_settings.host_terminal_enabled or not admin.can_access_server_tool("terminal"):
        raise HTTPException(403, "Host terminal permission required")
    if server_settings.workers != 1:
        raise HTTPException(503, "HTTP terminal requires one panel worker")
    try:
        browser_origin = _origin_parts(request.headers.get("x-fars-terminal-origin", ""))
        origin = request.headers.get("origin")
        same_site = request.headers.get("sec-fetch-site", "same-origin") == "same-origin"
        if not browser_origin or not same_site or (origin and _origin_parts(origin) != browser_origin):
            raise HTTPException(403, "Terminal request origin rejected")
    except ValueError:
        raise HTTPException(403, "Terminal request origin rejected") from None
    authorization = request.headers.get("authorization", "")
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "A panel session is required")
    path = _socket_for_admin(admin)
    return hashlib.sha256(f"{path}\0{authorization}".encode()).digest(), path


def _get_http_terminal(session_id: str, owner: bytes) -> HttpTerminal:
    session = _http_terminals.get(session_id)
    if not session or not secrets.compare_digest(session.owner, owner):
        raise HTTPException(404, "Terminal session closed")
    _touch_http_terminal(session_id, session)
    return session


@router.post("/http-session", status_code=201)
async def create_http_terminal(response: Response, identity: tuple[bytes, Path] = Depends(_http_terminal_owner)):
    owner, socket_path = identity
    async with _http_terminal_lock:
        if len(_http_terminals) >= 4 or any(session.owner == owner for session in _http_terminals.values()):
            raise HTTPException(429, "Close the existing HTTP terminal or wait for it to expire")
        try:
            reader, writer = await asyncio.wait_for(asyncio.open_unix_connection(socket_path), timeout=3)
        except (OSError, TimeoutError):
            raise HTTPException(503, "Could not open the terminal socket") from None
        session_id = secrets.token_urlsafe(24)
        session = HttpTerminal(owner, reader, writer, asyncio.Lock(), asyncio.Lock(), asyncio.get_running_loop().time() + 1800)
        _http_terminals[session_id] = session
        _touch_http_terminal(session_id, session)
    response.headers.update(_NO_STORE)
    return {"id": session_id}


@router.get("/http-session/{session_id}")
async def read_http_terminal(session_id: str, identity: tuple[bytes, Path] = Depends(_http_terminal_owner)):
    session = _get_http_terminal(session_id, identity[0])
    if session.read_lock.locked():
        raise HTTPException(409, "Terminal output request already pending")
    async with session.read_lock:
        try:
            data = await asyncio.wait_for(session.reader.read(16384), timeout=8)
        except TimeoutError:
            return Response(status_code=204, headers=_NO_STORE)
        except OSError:
            data = b""
    if not data:
        _close_http_terminal(session_id)
        return Response(status_code=410, headers=_NO_STORE)
    return Response(data, media_type="application/octet-stream", headers=_NO_STORE)


@router.post("/http-session/{session_id}", status_code=204)
async def write_http_terminal(session_id: str, request: Request, identity: tuple[bytes, Path] = Depends(_http_terminal_owner)):
    session = _get_http_terminal(session_id, identity[0])
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > 65537:
            raise HTTPException(413, "Terminal input too large")
        body.extend(chunk)
    if not body:
        raise HTTPException(400, "Empty terminal frame")
    kind, data = body[0], body[1:]
    if kind == 1 and len(data) == 4:
        cols, rows = struct.unpack("!HH", data)
        if not (1 <= cols <= 512 and 1 <= rows <= 256):
            raise HTTPException(400, "Invalid terminal dimensions")
    elif kind != 0:
        raise HTTPException(400, "Invalid terminal frame")
    async with session.write_lock:
        try:
            session.writer.write(struct.pack("!BI", kind, len(data)) + data)
            await asyncio.wait_for(session.writer.drain(), timeout=3)
        except (OSError, TimeoutError):
            _close_http_terminal(session_id)
            return Response(status_code=410, headers=_NO_STORE)
    return Response(status_code=204, headers=_NO_STORE)


@router.delete("/http-session/{session_id}", status_code=204)
async def delete_http_terminal(session_id: str, identity: tuple[bytes, Path] = Depends(_http_terminal_owner)):
    _get_http_terminal(session_id, identity[0])
    _close_http_terminal(session_id)
    return Response(status_code=204, headers=_NO_STORE)

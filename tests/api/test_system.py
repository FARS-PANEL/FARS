import asyncio
import hmac
import socket
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import AsyncMock

from fastapi import WebSocketDisconnect, status
from pydantic import SecretStr
from pytest import MonkeyPatch, mark, raises, fixture

from app.db.models import Admin, AdminRole, System
from app.models.admin import hash_password as _hash_password
from app.utils.system import CPUStat, DiskStat, MemoryStat
from tests.api import TestSession, client
from tests.api.helpers import auth_headers, unique_name


@fixture(autouse=True)
def terminal_test_db(monkeypatch):
    # WebSocket authentication opens a context manager outside FastAPI Depends.
    monkeypatch.setattr("app.routers.terminal.GetDB", TestSession)


def test_system(access_token, monkeypatch: MonkeyPatch):
    system = System(873259981, 1547846375)
    system_mock = AsyncMock()
    system_mock.return_value = system
    monkeypatch.setattr("app.operation.system.get_system_usage", system_mock)
    monkeypatch.setattr("app.operation.system.memory_usage", lambda: MemoryStat(total=16_000, used=8_000, free=8_000))
    monkeypatch.setattr("app.operation.system.cpu_usage", lambda: CPUStat(cores=8, percent=42.5))
    monkeypatch.setattr("app.operation.system.disk_usage", lambda: DiskStat(total=100_000, used=40_000, free=60_000))
    monkeypatch.setattr("app.operation.system.get_uptime", lambda: 123)

    response = client.get(
        "/api/system",
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["uptime_seconds"] == 123
    assert body["disk_total"] == 100_000
    assert body["disk_used"] == 40_000


def test_system_resource_stats_excludes_user_metrics(access_token, monkeypatch: MonkeyPatch):
    monkeypatch.setattr("app.operation.system.memory_usage", lambda: MemoryStat(total=16_000, used=8_000, free=8_000))
    monkeypatch.setattr("app.operation.system.cpu_usage", lambda: CPUStat(cores=8, percent=42.5))
    monkeypatch.setattr("app.operation.system.disk_usage", lambda: DiskStat(total=100_000, used=40_000, free=60_000))
    monkeypatch.setattr("app.operation.system.get_uptime", lambda: 123)

    response = client.get("/api/system/resources", headers=auth_headers(access_token))

    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["uptime_seconds"] == 123
    assert body["disk_total"] == 100_000
    assert "total_user" not in body
    assert "online_users" not in body


def test_system_users_stats_requires_users_read_not_system_read(monkeypatch):
    username = unique_name("system_users_admin")
    password = "SystemUsers#123"
    role_name = unique_name("system_users_role")

    async def _create_admin() -> tuple[int, int]:
        async with TestSession() as session:
            role = AdminRole(
                name=role_name,
                permissions={"users": {"read": True}},
                limits={},
                features={},
                access={},
                hwid={},
            )
            session.add(role)
            await session.flush()
            admin = Admin(username=username, hashed_password=await _hash_password(password), role_id=role.id)
            session.add(admin)
            await session.commit()
            return role.id, admin.id

    async def _cleanup(role_id: int, admin_id: int) -> None:
        async with TestSession() as session:
            admin = await session.get(Admin, admin_id)
            if admin:
                await session.delete(admin)
            role = await session.get(AdminRole, role_id)
            if role:
                await session.delete(role)
            await session.commit()

    role_id, admin_id = asyncio.run(_create_admin())
    try:
        token_response = client.post(
            "/api/admin/token",
            data={"username": username, "password": password, "grant_type": "password"},
        )
        assert token_response.status_code == status.HTTP_200_OK
        headers = auth_headers(token_response.json()["access_token"])

        users_response = client.get("/api/system/users", headers=headers)
        assert users_response.status_code == status.HTTP_200_OK
        assert "total_user" in users_response.json()
        assert "uptime_seconds" not in users_response.json()

        resources_response = client.get("/api/system/resources", headers=headers)
        assert resources_response.status_code == status.HTTP_403_FORBIDDEN

        phpmyadmin_response = client.get("/api/system/phpmyadmin", headers=headers)
        assert phpmyadmin_response.status_code == status.HTTP_403_FORBIDDEN
        assert client.post("/api/system/phpmyadmin/ticket", headers=headers).status_code == status.HTTP_403_FORBIDDEN

        terminal_response = client.get("/api/system/terminal", headers=headers)
        assert terminal_response.status_code == status.HTTP_403_FORBIDDEN
        monkeypatch = MonkeyPatch()
        with monkeypatch.context() as settings:
            settings.setattr("app.routers.terminal.server_settings.host_terminal_enabled", True)
            with client.websocket_connect("/api/system/terminal/connect", headers={"origin": "https://testserver"}) as ws:
                ws.send_text(token_response.json()["access_token"])
                with raises(WebSocketDisconnect) as forbidden:
                    ws.receive_text()
            assert forbidden.value.code == 1008

        legacy_response = client.get("/api/system", headers=headers)
        assert legacy_response.status_code == status.HTTP_403_FORBIDDEN

        async def set_server_permissions(**permissions):
            async with TestSession() as session:
                role = await session.get(AdminRole, role_id)
                role.permissions = {"users": {"read": True}, "system": permissions}
                await session.commit()

        from app.routers import system

        key = bytes.fromhex("ac" * 32)
        monkeypatch.setattr(system, "database_settings", type(system.database_settings)(SQLALCHEMY_DATABASE_URL="mysql+asyncmy://db/fars_panel"))
        monkeypatch.setattr(system.server_settings, "phpmyadmin_url", "https://db.example.test/")
        monkeypatch.setattr(system.server_settings, "phpmyadmin_signon_key", SecretStr(key.hex()))

        asyncio.run(set_server_permissions(terminal=True, phpmyadmin=False))
        assert client.get("/api/system/terminal", headers=headers).status_code == status.HTTP_200_OK
        assert client.post("/api/system/phpmyadmin/ticket", headers=headers).status_code == status.HTTP_403_FORBIDDEN

        asyncio.run(set_server_permissions(terminal=False, phpmyadmin=True))
        assert client.get("/api/system/terminal", headers=headers).status_code == status.HTTP_403_FORBIDDEN
        assert client.get("/api/system/phpmyadmin", headers=headers).status_code == status.HTTP_200_OK
        response = client.post("/api/system/phpmyadmin/ticket", headers=headers)
        assert response.status_code == status.HTTP_200_OK
        payload, signature = response.json()["ticket"].rsplit(".", 1)
        assert hmac.compare_digest(signature, hmac.digest(key, f"ticket-reader:{payload}".encode(), "sha256").hex())
        assert not hmac.compare_digest(signature, hmac.digest(key, f"ticket:{payload}".encode(), "sha256").hex())
    finally:
        asyncio.run(_cleanup(role_id, admin_id))


def test_host_terminal_root_socket_is_selected_only_for_owner(monkeypatch, tmp_path):
    from types import SimpleNamespace

    from app.routers import terminal

    root_path = tmp_path / "root.sock"
    restricted_path = tmp_path / "restricted.sock"
    monkeypatch.setattr(terminal, "ROOT_SOCKET_PATH", root_path)
    monkeypatch.setattr(terminal, "SOCKET_PATH", restricted_path)
    owner = SimpleNamespace(is_owner=True)
    operator = SimpleNamespace(is_owner=False)
    assert terminal._socket_for_admin(owner) == restricted_path
    with socket.socket(socket.AF_UNIX) as root_socket:
        root_socket.bind(str(root_path))
        assert terminal._socket_for_admin(owner) == root_path
        assert terminal._socket_for_admin(operator) == restricted_path


def test_host_terminal_owner_status_and_origin(access_token, monkeypatch, tmp_path):
    from app.routers import terminal

    monkeypatch.setattr(terminal, "SOCKET_PATH", tmp_path / "terminal.sock")
    monkeypatch.setattr(terminal, "ROOT_SOCKET_PATH", tmp_path / "missing-root.sock")
    monkeypatch.setattr(terminal.server_settings, "host_terminal_enabled", True)
    assert client.get("/api/system/terminal").status_code == status.HTTP_401_UNAUTHORIZED
    assert client.get("/api/system/terminal", headers=auth_headers(access_token)).json() == {"enabled": False, "reason": "root_missing"}

    with raises(WebSocketDisconnect) as error, client.websocket_connect(
        "/api/system/terminal/connect", headers={"origin": "https://other.example.com"}
    ):
        pass
    assert error.value.code == 1008

    with client.websocket_connect("/api/system/terminal/connect", headers={"origin": "https://testserver"}) as ws:
        ws.send_text("invalid-session")
        with raises(WebSocketDisconnect) as error:
            ws.receive_text()
    assert error.value.code == 1008


def test_host_terminal_proxy_origin_and_unavailable_socket(access_token, monkeypatch, tmp_path):
    from app.routers import terminal

    monkeypatch.setattr(terminal, "SOCKET_PATH", tmp_path / "missing.sock")
    monkeypatch.setattr(terminal.server_settings, "host_terminal_enabled", True)
    with client.websocket_connect("/api/system/terminal/connect", headers={"origin": "https://testserver:443"}) as ws:
        ws.send_text(access_token)
        with raises(WebSocketDisconnect) as error:
            ws.receive_text()
    assert error.value.code == 1011

    monkeypatch.setattr(terminal.server_settings, "host_terminal_origin", "https://panel.example.com")
    with client.websocket_connect("/api/system/terminal/connect", headers={"origin": "https://panel.example.com"}) as ws:
        ws.send_text(access_token)
        with raises(WebSocketDisconnect) as error:
            ws.receive_text()
    assert error.value.code == 1011

    with raises(WebSocketDisconnect) as error, client.websocket_connect(
        "/api/system/terminal/connect", headers={"origin": "https://testserver"}
    ):
        pass
    assert error.value.code == 1008


def test_host_terminal_connects_to_real_pty(access_token, monkeypatch, tmp_path):
    from app.routers import terminal

    sock_path = tmp_path / "terminal.sock"
    monkeypatch.setattr(terminal, "SOCKET_PATH", sock_path)
    monkeypatch.setattr(terminal, "ROOT_SOCKET_PATH", tmp_path / "missing-root.sock")
    monkeypatch.setattr(terminal.server_settings, "host_terminal_enabled", True)
    script = Path(__file__).resolve().parents[2] / "deploy/terminal/host-pty.py"

    def run_host(listener):
        connection, _ = listener.accept()
        with connection:
            process = subprocess.Popen([sys.executable, str(script)], stdin=connection, stdout=connection)
        try:
            assert process.wait(timeout=10) == 0
        finally:
            if process.poll() is None:
                process.kill()
                process.wait()

    with socket.socket(socket.AF_UNIX) as listener, ThreadPoolExecutor(max_workers=1) as pool:
        listener.bind(str(sock_path))
        listener.listen(1)
        listener.settimeout(8)
        service = pool.submit(run_host, listener)
        assert client.get("/api/system/terminal", headers=auth_headers(access_token)).json() == {"enabled": True, "reason": "root_missing"}
        with client.websocket_connect("/api/system/terminal/connect", headers={"origin": "https://testserver"}) as ws:
            ws.send_text(access_token)
            assert ws.receive_text() == "ready"
            ws.send_text('{"cols":92,"rows":31}')
            ws.send_bytes(b"stty size; printf '\\110\\117\\123\\124\\n'; exit\n")
            output = b""
            while b"HOST" not in output:
                output += ws.receive_bytes()
            assert b"31 92" in output
            with raises(WebSocketDisconnect) as closed:
                while True:
                    ws.receive_bytes()
            assert closed.value.code == 1000
        service.result(timeout=12)


def test_host_terminal_http_fallback(access_token, monkeypatch, tmp_path):
    import httpx

    from app.routers import terminal

    sock_path = tmp_path / "terminal-http.sock"
    monkeypatch.setattr(terminal, "SOCKET_PATH", sock_path)
    monkeypatch.setattr(terminal.server_settings, "host_terminal_enabled", True)
    script = Path(__file__).resolve().parents[2] / "deploy/terminal/host-pty.py"
    path = "/api/system/terminal/http-session"
    headers = {
        **auth_headers(access_token),
        "X-Fars-Terminal-Origin": "https://panel.example.com",
        "Origin": "https://panel.example.com",
    }

    def run_host(listener):
        connection, _ = listener.accept()
        with connection:
            process = subprocess.Popen([sys.executable, str(script)], stdin=connection, stdout=connection)
        try:
            assert process.wait(timeout=10) == 0
        finally:
            if process.poll() is None:
                process.kill()
                process.wait()

    async def exercise():
        transport = httpx.ASGITransport(app=client.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://upstream.test") as browser:
            assert (await browser.post(path)).status_code == 401
            assert (await browser.post(path, headers={**headers, "Origin": "https://other.example.com"})).status_code == 403
            created = await browser.post(path, headers=headers)
            assert created.status_code == 201, created.text
            assert created.headers["cache-control"] == "no-store"
            session = f"{path}/{created.json()['id']}"
            try:
                written = await browser.post(session, headers=headers, content=b"\0pwd; printf '\\110\\124\\124\\120\\137\\120\\124\\131\\n'; exit\n")
                assert written.status_code == 204
                output = b""
                for _ in range(10):
                    chunk = await browser.get(session, headers=headers)
                    if chunk.status_code == 410:
                        break
                    assert chunk.status_code in (200, 204)
                    output += chunk.content
                assert b"HTTP_PTY" in output and b"\r/\r\n" in output
            finally:
                await browser.delete(session, headers=headers)

    with socket.socket(socket.AF_UNIX) as listener, ThreadPoolExecutor(max_workers=1) as pool:
        listener.bind(str(sock_path))
        listener.listen(1)
        listener.settimeout(8)
        service = pool.submit(run_host, listener)
        asyncio.run(exercise())
        service.result(timeout=12)


@mark.parametrize(
    ("driver", "configured", "expected"),
    [
        ("sqlite+aiosqlite", "https://db.example.test/", {"supported": False, "url": None}),
        ("postgresql+asyncpg", "https://db.example.test/", {"supported": False, "url": None}),
        ("mysql+asyncmy", "https://db.example.test/", {"supported": True, "url": "https://db.example.test/"}),
        ("mariadb+asyncmy", "https://db.example.test/", {"supported": True, "url": "https://db.example.test/"}),
        ("mysql+asyncmy", None, {"supported": True, "url": None}),
        ("mysql+asyncmy", "https://db.example.test/nested/", {"supported": True, "url": None}),
        ("mysql+asyncmy", "http://db.example.test/", {"supported": True, "url": None}),
        ("mysql+asyncmy", "https://user:pass@db.example.test/", {"supported": True, "url": None}),
        ("mysql+asyncmy", "https://db.example.test/?token=demo", {"supported": True, "url": None}),
    ],
)
def test_phpmyadmin_owner_checks_database_type(access_token, monkeypatch, driver, configured, expected):
    from app.routers import system

    # Exercise the route independently of the MySQL-only startup validator.
    monkeypatch.setattr(system, "database_settings", type(system.database_settings).model_construct(url=f"{driver}://db/fars_panel"))
    monkeypatch.setattr(system.server_settings, "phpmyadmin_url", configured)

    assert client.get("/api/system/phpmyadmin").status_code == status.HTTP_401_UNAUTHORIZED
    response = client.get("/api/system/phpmyadmin", headers=auth_headers(access_token))
    assert response.status_code == status.HTTP_200_OK
    assert response.json() == expected


def test_phpmyadmin_owner_ticket_is_short_lived_and_signed(access_token, monkeypatch):
    from app.routers import system

    monkeypatch.setattr(system, "database_settings", type(system.database_settings)(SQLALCHEMY_DATABASE_URL="mysql+asyncmy://db/fars_panel"))
    monkeypatch.setattr(system.server_settings, "phpmyadmin_url", "https://db.example.test/")
    monkeypatch.setattr(system.server_settings, "phpmyadmin_signon_key", None)
    headers = auth_headers(access_token)
    endpoint = "/api/system/phpmyadmin/ticket"
    assert client.post(endpoint).status_code == status.HTTP_401_UNAUTHORIZED
    assert client.post(endpoint, headers=headers).status_code == status.HTTP_503_SERVICE_UNAVAILABLE

    key = bytes.fromhex("ac" * 32)
    monkeypatch.setattr(system.server_settings, "phpmyadmin_signon_key", SecretStr(key.hex()))
    response = client.post(endpoint, headers=headers)
    assert response.status_code == status.HTTP_200_OK
    assert response.headers["cache-control"] == "no-store"
    payload, signature = response.json()["ticket"].rsplit(".", 1)
    expiry, nonce = payload.split(".")
    assert 0 < int(expiry) - int(time.time()) <= 30
    assert len(nonce) == 32
    assert hmac.compare_digest(signature, hmac.digest(key, f"ticket:{payload}".encode(), "sha256").hex())
    assert client.post(endpoint, headers=headers).json()["ticket"] != response.json()["ticket"]

"""Owner-only deployment of the bundled FARS node to one verified Ubuntu host."""
import asyncio
import base64
import hashlib
from functools import lru_cache
import io
import ipaddress
import json
import shlex
import socket
import sys
import tarfile
import time
from pathlib import Path
from uuid import UUID

from fastapi import Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, SecretStr, ValidationError

from .authentication import get_current_session

ROOT = Path(__file__).resolve().parents[2]
sys.path.append('/opt/fars-ssh')


class Target(BaseModel):
    address: ipaddress.IPv4Address
    ssh_port: int = Field(default=22, ge=1, le=65535)
    port: int = Field(default=62050, ge=1, le=65535)
    username: str = Field(pattern=r'^[a-zA-Z_][a-zA-Z0-9_-]{0,31}$')
    fingerprint: str = Field(default='', max_length=64)
    password: SecretStr = SecretStr('')


@lru_cache(maxsize=1)
def bundle():
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as archive:
        for name in ('install-node.sh', 'deploy/installer/prerequisites.sh', 'deploy/fars-node'):
            archive.add(ROOT / name, arcname=name)
    return buf.getvalue()


def deploy(target, progress):
    import paramiko

    host = str(target.address)
    with socket.create_connection((host, target.ssh_port), timeout=12) as sock, paramiko.Transport(sock) as ssh:
        ssh.start_client(timeout=15)
        ssh.set_keepalive(20)
        key = ssh.get_remote_server_key()
        digest = base64.b64encode(hashlib.sha256(key.asbytes()).digest()).decode().rstrip('=')
        fingerprint = 'SHA256:' + digest
        if not target.fingerprint:
            return dict(fingerprint=fingerprint)
        if fingerprint != target.fingerprint or not target.password.get_secret_value():
            return dict(error='fingerprint')
        progress[0] = 'auth'
        ssh.auth_timeout = 15
        ssh.auth_password(target.username, target.password.get_secret_value(), fallback=False)
        if not ssh.is_authenticated():
            return dict(error='auth')
        target.password = SecretStr('')
        progress[0] = 'install'
        script = f"""
set -eu
umask 077
. /etc/os-release
test "$ID" = ubuntu || exit 41
case "$VERSION_ID" in 22.04|24.04|26.04) ;; *) exit 41;; esac
install -d -m 0700 /opt/fars-node-bundles
dir=$(mktemp -d /opt/fars-node-bundles/release.XXXXXXXX)
trap 'rm -rf -- "$dir"' EXIT
cd "$dir"
tar xzf -
if test -s /var/lib/fars-node/node.env; then
  grep -qx 'FARS_NODE_PORT={target.port}' /var/lib/fars-node/node.env || exit 43
fi
log=$(mktemp /var/log/fars-node.XXXXXXXX)
FARS_NODE_PORT={target.port} bash install-node.sh install {host} >"$log" 2>&1 || exit 42
trap - EXIT
sed -n 's/^FARS_NODE_KEY=//p' /var/lib/fars-node/node.env
sed -n 's/^FARS_NODE_PORT=//p' /var/lib/fars-node/node.env
cat /var/lib/fars-node/server.crt
"""
        cmd = ('sudo -n ' if target.username != 'root' else '') + 'bash -c ' + shlex.quote(script)
        with ssh.open_session(timeout=15) as chan:
            chan.settimeout(45)
            chan.exec_command(cmd)
            chan.sendall(bundle())
            chan.shutdown_write()
            deadline = time.monotonic() + 1800
            data = bytearray()
            while not chan.exit_status_ready() or chan.recv_ready():
                if time.monotonic() > deadline or len(data) > 8192:
                    return dict(error='install')
                if chan.recv_ready():
                    data.extend(chan.recv(8192))
                else:
                    time.sleep(.2)
            rc = chan.recv_exit_status()
            if rc:
                return dict(error={41:'ubuntu',42:'install',43:'existing'}.get(rc,'sudo'))
            token, port, cert = data.decode().split('\n', 2)
            if int(port) != target.port or not cert.startswith('-----BEGIN CERTIFICATE-----'):
                return dict(error='install')
            return dict(api_key=str(UUID(token)), port=int(port), server_ca=cert.strip())


async def installer(request: Request, admin=Depends(get_current_session)):
    if not admin.is_owner:
        raise HTTPException(403, 'Owner only')
    if request.url.scheme != 'https':
        raise HTTPException(403, 'HTTPS required')
    if request.headers.get('content-type','').partition(';')[0].strip() != 'application/json':
        raise HTTPException(415)
    try:
        raw = bytearray()
        async for part in request.stream():
            if len(raw) + len(part) > 4096:
                raise HTTPException(413)
            raw.extend(part)
        target = Target.model_validate_json(raw)
        raw.clear()
    except ValidationError:
        raise HTTPException(400, 'Invalid SSH settings') from None
    if not target.address.is_global or target.address.is_multicast or target.port == target.ssh_port:
        raise HTTPException(400, 'Use a public IPv4 and distinct ports')

    if target.password.get_secret_value() and not target.fingerprint:
        raise HTTPException(400, 'Verify the SSH host key first')

    async def stream():
        progress = ['ssh']
        task = asyncio.create_task(asyncio.to_thread(deploy, target, progress))
        try:
            while not task.done():
                yield json.dumps(dict(stage=progress[0])) + '\n'
                await asyncio.wait([task], timeout=5)
            yield json.dumps(task.result()) + '\n'
        except Exception:
            yield json.dumps(dict(error=progress[0])) + '\n'

    return StreamingResponse(stream(), media_type='application/x-ndjson',
                             headers={'Cache-Control':'no-store','X-Accel-Buffering':'no'})

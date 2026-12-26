"""Ephemeral distinct source counters, shared by cards in this node worker."""
import asyncio
import hashlib
import ipaddress
import re
import secrets
import time
from collections import OrderedDict, Counter

_event = re.compile(r'\bfrom\s+(?:(?:tcp|udp):(?://)?)?(\[[0-9a-fA-F:.]+\]|[0-9a-fA-F:.]+):(\d{1,5})\s+accepted\s+(?:tcp|udp):.*?\bemail:\s*(\d{1,18})(?=\s|$)',re.I)
_key = secrets.token_bytes(32)
_seen = OrderedDict()
_counts = Counter()

def _discard_first():
    (uid,_),_stamp = _seen.popitem(last=False)
    _counts[uid] -= 1
    if not _counts[uid]:
        del _counts[uid]

def _expire(now):
    while _seen and next(iter(_seen.values())) <= now - 120:
        _discard_first()

_tasks = {}
_until = 0
_sweeper = None

def record(line):
    if ' accepted ' not in line or 'email:' not in line:
        return
    m = _event.search(line)
    if not m or not 0 < int(m[2]) <= 65535:
        return
    try:
        addr = ipaddress.ip_address(m[1].strip('[]'))
    except ValueError:
        return
    addr = getattr(addr,'ipv4_mapped',None) or addr
    token = hashlib.blake2s(addr.packed,key=_key,digest_size=16).digest()
    key = (int(m[3]),token)
    if key not in _seen:
        _counts[key[0]] += 1
    _seen[key] = time.monotonic()
    _seen.move_to_end(key)
    if len(_seen)>50000:
        _discard_first()

async def watch(node):
    while time.monotonic() < _until:
        try:
            async with node.stream_logs() as queue:
                n = 0
                while time.monotonic() < _until:
                    msg = await queue.get()
                    if isinstance(msg,Exception) or msg is None:
                        break
                    record(msg.decode(errors="replace") if isinstance(msg,bytes) else str(msg))
                    del msg
                    n += 1
                    if n % 128 == 0:
                        await asyncio.sleep(0)
        except Exception:
            pass
        await asyncio.sleep(4)

async def sweep():
    while time.monotonic() < _until:
        await asyncio.sleep(5)
        _expire(time.monotonic())
    for _,task in _tasks.values():
        task.cancel()
    _tasks.clear()
    _seen.clear()
    _counts.clear()

def sample(nodes,uid):
    global _until,_sweeper
    now = time.monotonic()
    _until = now+125
    if _sweeper is None or _sweeper.done():
        _sweeper = asyncio.create_task(sweep())
    current = dict(nodes)
    for nid,(node,task) in list(_tasks.items()):
        if current.get(nid) is not node or task.done():
            task.cancel()
            del _tasks[nid]
    for nid,node in current.items():
        if nid not in _tasks:
            _tasks[nid] = node,asyncio.create_task(watch(node))
    _expire(now)
    return _counts[int(uid)]

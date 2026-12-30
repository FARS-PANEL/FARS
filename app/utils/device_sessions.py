import sqlite3, secrets, time, asyncio
from pathlib import Path
from contextlib import closing
from app.utils.request import get_client_ip

ROOT=Path('/var/lib/pasarguard/admin-sessions')
def _run(fn,*args):
    ROOT.mkdir(mode=0o700,parents=True,exist_ok=True)
    with closing(sqlite3.connect(ROOT/'sessions.sqlite',timeout=6)) as db:
        db.row_factory=sqlite3.Row
        with db:
            db.execute("CREATE TABLE IF NOT EXISTS sessions(s TEXT PRIMARY KEY,u TEXT,ip TEXT,ua TEXT,start INTEGER,seen INTEGER,expiry INTEGER,closed INTEGER DEFAULT 0)")
            db.execute("CREATE INDEX IF NOT EXISTS account ON sessions(u,start)")
            db.execute("CREATE TABLE IF NOT EXISTS prefs(u TEXT PRIMARY KEY,days INTEGER,alerts INTEGER)")
            db.execute('BEGIN IMMEDIATE')
            return fn(db,int(time.time()),*args)

def owner(p):
    return str(p.get('aid'))+':'+p['sub']

def _new(db,now,p,ip,ua):
    db.execute('DELETE FROM sessions WHERE seen<?',(now-2592000,))
    db.execute('INSERT INTO sessions VALUES(?,?,?,?,?,?,?,0)',(p['sid'],owner(p),ip,ua,now,now,int(p['exp'].timestamp()) if 'exp' in p else 253402300799))

async def issue(p,request):
    p['sid']=secrets.token_hex(24)
    await asyncio.to_thread(_run,_new,p,get_client_ip(request) if request else '-',request.headers.get('user-agent','')[:400] if request else '')

def _manage(db,now,p,action,target):
    u,s=owner(p),p.get('sid')
    days,alerts=db.execute('SELECT days,alerts FROM prefs WHERE u=?',(u,)).fetchone() or (7,1)
    row=db.execute('SELECT * FROM sessions WHERE s=? AND u=? AND closed=0 AND expiry>? AND seen>?',(s,u,now,now-days*86400)).fetchone()
    if not row:return None
    if row['seen']<now-30:db.execute('UPDATE sessions SET seen=? WHERE s=?',(now,s))
    if action=='check':return True
    db.execute('UPDATE sessions SET closed=1 WHERE u=? AND (expiry<=? OR seen<=?)',(u,now,now-days*86400))
    if action in ('one','others'):
        db.execute("UPDATE sessions SET closed=1 WHERE u=? AND s!=? AND (s=? OR ?='others')",(u,s,target,action))
    elif action in ('days','alerts'):
        if action=='days':
            days=int(target)
            db.execute('UPDATE sessions SET closed=1 WHERE u=? AND seen<=?',(u,now-days*86400))
        else:alerts=int(target)
        db.execute('INSERT OR REPLACE INTO prefs VALUES(?,?,?)',(u,days,alerts))
    rows=db.execute('SELECT * FROM sessions WHERE u=? ORDER BY closed,start DESC',(u,))
    active=[]; history=[]
    for r in rows:
        item=dict(id=r['s'],ip=r['ip'],ua=r['ua'],start=r['start'],seen=r['seen'],current=s==r['s'])
        if r['closed']:
            if len(history)>=30:break
            history.append(item)
        else:active.append(item)
    return dict(active=active,history=history,alerts=bool(alerts),days=days)

async def manage(p,action='check',target=''):
    if not p.get('sid'):return None
    return await asyncio.to_thread(_run,_manage,p,action,target)

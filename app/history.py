"""Private rolling history. Store no proxy credentials, tokens or passwords."""
import asyncio, json, os, fcntl, tempfile, time, secrets, logging
from datetime import timezone
from cryptography.fernet import Fernet
from app.personal_subscription import base, premium_active

folder=base.parent/'history-138'
log=logging.getLogger(__name__)
FIELDS=('profile_title','support_url','update_interval','announce','announce_url','allow_browser_config','disable_sub_template','randomize_order')
ATTR=('id','username','admin_id','status','_expire','note','data_limit','usage_coefficient','ip_limit','speed_limit_bytes_per_second','hwid_limit','data_limit_reset_strategy','auto_delete_in_days','on_hold_timeout','on_hold_expire_duration','used_traffic','edit_at','created_at')

def journal(event=None,done=None):
    folder.mkdir(mode=0o700,parents=True,exist_ok=True)
    key=folder/'key'
    file=folder/'records'
    with (folder/'lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        if not key.exists() and not file.exists():
            with key.open('xb') as f:
                os.fchmod(f.fileno(),0o600)
                f.write(Fernet.generate_key())
        cipher=Fernet(key.read_bytes())
        items=json.loads(cipher.decrypt(file.read_bytes())) if file.exists() else []
        if done:
            for item in items:
                if item['id']==done:item['done']=True
        if event:
            items.insert(0,event)
        if event or done:
            items=items[:500]
            with tempfile.NamedTemporaryFile(dir=folder,delete=False) as tmp:
                tmp.write(cipher.encrypt(json.dumps(items,ensure_ascii=False).encode()))
                tmp.flush()
                os.fsync(tmp.fileno())
            os.replace(tmp.name,file)
        return items

async def record(kind,actor,before,after):
    if not before or before==after or (not after and kind!='delete'):return
    try:
        if kind!='delete' and not diff(dict(before=before,after=after)):return
        item=dict(id=secrets.token_hex(12),at=int(time.time()),kind=kind,actor=actor.username,
                  before=before,after=after,done=False)
        await asyncio.to_thread(journal,item)
    except Exception:
        log.exception('Could not write panel history')

async def snapshot(db,uid,lock=False):
    from app.db.models import User,users_groups_association as links
    from sqlalchemy import select
    q=select(*(getattr(User,k) for k in ATTR)).where(User.id==uid)
    row=(await db.execute(q.with_for_update() if lock else q)).first()
    if not row:return None
    data={}
    for k,v in zip(ATTR,row):
        if hasattr(v,'isoformat'):
            v=(v if v.tzinfo else v.replace(tzinfo=timezone.utc)).isoformat()
        data['expire' if k=='_expire' else k]=getattr(v,'value',v)
    g=select(links.c.groups_id).where(links.c.user_id==uid)
    data['group_ids']=sorted((await db.scalars(g.with_for_update() if lock else g)).all())
    return data

async def capture(db,uid):
    try:
        if await premium_active():return await snapshot(db,uid)
    except Exception:
        log.exception('Could not capture history')

async def after_edit(db,actor,before):
    try:
        after=await snapshot(db,before['id'])
        if after:await record("edit",actor,before,after)
    except Exception:
        log.exception('Could not capture completed change')

async def capture_preferences(db):
    try:
        if await premium_active():return await preferences(db)
    except Exception:
        log.exception('Could not capture subscription history')

async def preferences(db,lock=False):
    from app.db.models import Settings
    from app.models.settings import Subscription
    from sqlalchemy import select
    q=select(Settings.subscription)
    raw=await db.scalar(q.with_for_update() if lock else q)
    return Subscription.model_validate(raw).model_dump(mode='json',include=set(FIELDS))

def diff(item):
    a,b=item['before'],item['after']
    return {k:[v,b.get(k)] for k,v in a.items() if k not in ('edit_at','created_at','used_traffic','id','admin_id','username') and (not b or v!=b.get(k))}

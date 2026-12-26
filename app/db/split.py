"""One saved route per membership. Regular groups keep all their tags."""
from heapq import heapify, heapreplace

from sqlalchemy import bindparam, func, select, update
from sqlalchemy.orm.attributes import set_committed_value

from app.db.models import Group, MembershipRoute, users_groups_association as links, inbounds_groups_association as tags


def distribute(members, heap):
    for uid in members:
        if not heap:
            return
        size, key = heap[0]
        heapreplace(heap, (size + 1, key))
        yield {"uid": uid, "choice": key}


async def check_split_access(admin=None):
    from app.routers.premium import require_split
    await require_split(admin)


async def allocate(db, group_ids, *, reset=False):
    """Lock groups in the same order. Only explicit group changes move existing members."""
    ids = sorted(set(group_ids))
    if not ids:
        return
    groups = (await db.execute(select(Group.id, Group.split_inbounds)
        .where(Group.id.in_(ids)).order_by(Group.id).with_for_update())).all()
    if any(split for _, split in groups):
        await check_split_access()
    for gid, split in groups:
        match = links.c.groups_id == gid
        if reset:
            await db.execute(update(links).where(match).values(assigned_inbound=None))
        if not split:
            continue
        pick = links.c.assigned_inbound
        batch_size = 5000
        query = select(links.c.user_id).where(match, pick.is_(None)).order_by(links.c.user_id).limit(batch_size).with_for_update()
        pending = (await db.scalars(query)).all()
        if not pending:
            continue
        options = list((await db.scalars(select(tags.c.inbound_id).where(tags.c.group_id == gid).with_for_update())).all())
        if not options:
            continue
        count_query = select(pick, func.count()).where(match, pick.is_not(None)).group_by(pick)
        if db.get_bind().dialect.name in ("mysql", "mariadb"):
            count_query = count_query.with_for_update()
        counts = {} if reset else dict((await db.execute(count_query)).all())
        stmt = update(links).where(match, links.c.user_id == bindparam("uid")).values(assigned_inbound=bindparam("choice"))
        heap = [(counts.get(key, 0), key) for key in options]
        heapify(heap)
        while pending:
            await db.execute(stmt, list(distribute(pending, heap)))
            if len(pending) < batch_size:
                break
            pending = (await db.scalars(query.where(links.c.user_id > pending[-1]))).all()


async def assign_users(db, users, groups):
    await db.flush()
    await allocate(db, [g.id for g in groups])
    for start in range(0, len(users), 500):
        chunk = users[start:start+500]
        routes = {u.id: [] for u in chunk}
        rows = await db.scalars(select(MembershipRoute).where(
            links.c.user_id.in_(list(routes)), links.c.assigned_inbound.is_not(None)
        ).execution_options(populate_existing=True))
        for row in rows:
            routes[row.user_id].append(row)
        for user in chunk:
            user.__dict__.pop("_wireguard_inbounds", None)
            set_committed_value(user, "membership_routes", routes[user.id])

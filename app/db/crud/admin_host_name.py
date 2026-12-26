from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base import begin_immediate_if_sqlite
from app.db.models import Admin, AdminHostName, ProxyHost


async def get_admin_host_names(db: AsyncSession, admin_id: int) -> dict[int, str]:
    rows = await db.execute(
        select(AdminHostName.host_id, AdminHostName.name).where(AdminHostName.admin_id == admin_id, Admin.id == AdminHostName.admin_id, (Admin.role_id == 1) | Admin.can_rename_configs.is_(True))
    )
    return {row.host_id: row.name for row in rows}


async def list_admin_hosts(db: AsyncSession, admin_id: int):
    result = await db.execute(
        select(ProxyHost.id, ProxyHost.remark, AdminHostName.name)
        .outerjoin(AdminHostName, (AdminHostName.host_id == ProxyHost.id) & (AdminHostName.admin_id == admin_id))
        .order_by(ProxyHost.priority, ProxyHost.id)
    )
    return result.all()


async def save_admin_host_name(db: AsyncSession, admin_id: int, host_id: int, name: str) -> bool:
    await begin_immediate_if_sqlite(db)
    admin = await db.scalar(select(Admin.id).where(Admin.id == admin_id).with_for_update())
    host = await db.scalar(select(ProxyHost.id).where(ProxyHost.id == host_id).with_for_update())
    if admin is None or host is None:
        return False
    saved = await db.get(AdminHostName, (admin_id, host_id))
    if saved is not None:
        if name:
            saved.name = name
        else:
            await db.delete(saved)
    elif name:
        db.add(AdminHostName(admin_id=admin_id, host_id=host_id, name=name))
    await db.commit()
    return True

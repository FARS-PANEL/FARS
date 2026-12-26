"""Read-only by default. Only startup may initialize or upgrade an eligible MySQL database."""
import asyncio
import sys
from sqlalchemy import inspect, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.ext.asyncio import create_async_engine

PREVIOUS = "16a3ab2c9b12"
CURRENT = "71bb133a0441"


def check(connection):
    schema = inspect(connection)
    tables = set(schema.get_table_names())
    if not tables and not schema.get_view_names():
        return "empty"
    if not {"alembic_version", "groups", "users_groups_association", "inbounds", "users"} <= tables:
        raise ValueError("Incomplete panel database")
    rows = connection.execute(text("SELECT version_num FROM alembic_version")).scalars().all()
    if rows not in ([PREVIOUS], [CURRENT]):
        raise ValueError("Unknown or ambiguous MySQL revision")
    group = {c["name"] for c in schema.get_columns("groups")}
    members = {c["name"] for c in schema.get_columns("users_groups_association")}
    indexes = {i["name"]: i["column_names"] for i in schema.get_indexes("users_groups_association")}
    if not {"groups_id", "user_id"} <= members or "id" not in group:
        raise ValueError("Missing membership keys")
    if rows == [PREVIOUS]:
        if "split_inbounds" in group or "assigned_inbound" in members or "ix_group_assignment" in indexes:
            raise ValueError("Partial inbound migration. Review before retrying")
    elif "split_inbounds" not in group or "assigned_inbound" not in members or indexes.get("ix_group_assignment") != ["groups_id","assigned_inbound"]:
        raise ValueError("Incomplete inbound schema")
    return rows[0]


async def upgrade(conn):
    # Already-current databases need no advisory lock or schema writes.
    version = await conn.run_sync(check)
    await conn.commit()
    if version == CURRENT:
        return
    import hashlib
    database = await conn.scalar(text("SELECT DATABASE()"))
    if not database:
        raise RuntimeError("Missing MySQL database name")
    # Keep the existing, non-secret lock identifier for mixed-version deployments.
    lock_name = "fars:" + hashlib.md5(database.encode("utf-8"), usedforsecurity=False).hexdigest()
    if await conn.scalar(text("SELECT GET_LOCK(:name, 120)"), {"name": lock_name}) != 1:
        raise RuntimeError("Migration lock unavailable")
    try:
        version = await conn.run_sync(check)
        await conn.commit()
        if version == CURRENT:
            return
        print("Initializing MySQL" if version == "empty" else "Applying inbound assignment migration", flush=True)
        process = await asyncio.create_subprocess_exec(sys.executable, "-m", "alembic", "upgrade", CURRENT)
        if await process.wait() or await conn.run_sync(check) != CURRENT:
            raise RuntimeError("Migration incomplete")
    finally:
        await conn.execute(text("SELECT RELEASE_LOCK(:name)"), {"name": lock_name})


async def main():
    from config import database_settings
    url = database_settings.url
    if not url.startswith("mysql+asyncmy://"):
        raise ValueError("MySQL required")
    engine = create_async_engine(url)
    try:
        for attempt in range(16):
            try:
                conn = await engine.connect()
                break
            except OperationalError:
                if attempt == 15:
                    raise
                await asyncio.sleep(2)
        try:
            if sys.argv[1:] == ["--startup"]:
                await upgrade(conn)
            else:
                version = await conn.run_sync(check)
                print("MySQL revision:", version)
                if version != CURRENT and not (version == PREVIOUS and sys.argv[1:] == ["--preflight"]):
                    sys.exit(10)
        finally:
            await conn.close()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (ValueError, RuntimeError) as error:
        sys.exit(str(error))
    except Exception as error:
        args = getattr(getattr(error, "orig", None), "args", ())
        code = args[0] if args and isinstance(args[0], int) else "unknown"
        sys.exit(f"MySQL check failed ({type(error).__name__}, code={code})")

import sys, json, asyncio
from sqlalchemy import select
from app.db.base import GetDB
from app.db.models import CoreConfig, CoreType, Node
from app.db.crud.node import create_node
from app.models.node import NodeCreate


async def register():
    args = json.load(sys.stdin)
    async with GetDB() as db:
        if await db.scalar(
            select(Node.id).where(
                (Node.name == "Local")
                | ((Node.address == args["address"]) & (Node.port == args["port"]))
            )
        ):
            raise SystemExit("Existing node unchanged. Check Nodes.")
        core = await db.scalar(
            select(CoreConfig.id)
            .where(CoreConfig.type == CoreType.xray)
            .order_by(CoreConfig.id)
        )
        if not core:
            default = CoreConfig(
                name="Xray",
                type=CoreType.xray,
                config={
                    "inbounds": [],
                    "outbounds": [{"tag": "direct", "protocol": "freedom"}],
                },
            )
            db.add(default)
            await db.flush()
            core = default.id
        node = NodeCreate(name="Local", keep_alive=60, core_config_id=core, **args)
        await create_node(db, node)
        await db.commit()
    print("Local registered")


asyncio.run(register())

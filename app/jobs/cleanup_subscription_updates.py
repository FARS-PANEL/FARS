from sqlalchemy import delete, func, select

from app import scheduler
from app.db import GetDB
from app.db.models import UserSubscriptionUpdate
from app.settings import subscription_settings
from app.subscription.sub_update_buffer import flush_user_sub_updates
from app.utils.logger import get_logger
from config import job_settings, runtime_settings

logger = get_logger("jobs")


async def cleanup_user_subscription_updates():
    """Clean up excess user subscription updates."""

    clients_limit = (await subscription_settings()).clients_limit

    if clients_limit <= 0:
        return

    await flush_user_sub_updates()

    async with GetDB() as db:




        ranked = select(
            UserSubscriptionUpdate.id,
            func.row_number()
            .over(
                partition_by=UserSubscriptionUpdate.user_id,
                order_by=(UserSubscriptionUpdate.created_at.desc(), UserSubscriptionUpdate.id.desc()),
            )
            .label("rn"),
        ).subquery()
        excess_ids = select(ranked.c.id).where(ranked.c.rn > clients_limit)
        result = await db.execute(
            delete(UserSubscriptionUpdate)
            .where(UserSubscriptionUpdate.id.in_(excess_ids))
            .execution_options(synchronize_session=False)
        )
        await db.commit()

        if result.rowcount:
            logger.info(f"Cleaned up {result.rowcount} old subscription updates")
        else:
            logger.info("No users with excess subscription updates")


if runtime_settings.role.runs_scheduler:

    scheduler.add_job(
        cleanup_user_subscription_updates,
        "interval",
        seconds=job_settings.cleanup_subscription_updates_interval,
        max_instances=1,
        id="cleanup_user_subscription_updates",
        replace_existing=True,
    )

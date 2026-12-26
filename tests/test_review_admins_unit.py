from unittest.mock import AsyncMock, MagicMock, patch
from uuid import uuid4

import pytest
from sqlalchemy import select

from app.db.crud.admin import bulk_create_admin_notification_reminders, update_admin
from app.db.models import Admin, AdminNotificationReminder, AdminRole, ReminderType
from app.jobs.review_admins import _send_usage_limit_warning_notifications
from app.models.admin import AdminModify
from tests.api import TestSession, engine


@pytest.fixture(autouse=True)
async def setup_database():
    from app.db import base


    proxy_default = None
    proxy_column = None
    is_mysql = engine.dialect.name == "mysql"
    if is_mysql:
        users_table = base.Base.metadata.tables["users"]
        proxy_column = users_table.c.proxy_settings
        proxy_default = proxy_column.server_default
        proxy_column.server_default = None

    try:
        async with engine.begin() as conn:
            await conn.run_sync(base.Base.metadata.create_all)
    finally:
        if is_mysql and proxy_column is not None:
            proxy_column.server_default = proxy_default

    async with TestSession() as session:

        existing_roles = (await session.execute(select(AdminRole))).scalars().all()
        if not existing_roles:
            owner = AdminRole(name="owner", is_owner=True, permissions={}, limits={}, features={}, access={})
            owner.id = 1
            administrator = AdminRole(
                name="administrator", is_owner=False, permissions={}, limits={}, features={}, access={}
            )
            administrator.id = 2
            operator = AdminRole(name="operator", is_owner=False, permissions={}, limits={}, features={}, access={})
            operator.id = 3
            session.add_all([owner, administrator, operator])
            await session.commit()


@pytest.mark.asyncio
async def test_bulk_create_admin_notification_reminders_idempotency():
    async with TestSession() as session:

        admin = Admin(username=f"idempotent_{uuid4().hex[:8]}", hashed_password="secret", role_id=3)
        session.add(admin)
        await session.flush()

        reminder_data = [
            {"admin_id": admin.id, "type": ReminderType.data_usage, "threshold": 80},
            {"admin_id": admin.id, "type": ReminderType.data_usage, "threshold": 80},
        ]


        inserted = await bulk_create_admin_notification_reminders(session, reminder_data)


        assert len(inserted) == 1
        assert inserted[0]["admin_id"] == admin.id
        assert inserted[0]["threshold"] == 80


        db_reminders = (
            (
                await session.execute(
                    select(AdminNotificationReminder).where(AdminNotificationReminder.admin_id == admin.id)
                )
            )
            .scalars()
            .all()
        )
        assert len(db_reminders) == 1
        assert db_reminders[0].threshold == 80


        inserted_second = await bulk_create_admin_notification_reminders(session, reminder_data)
        assert len(inserted_second) == 0


        db_reminders_second = (
            (
                await session.execute(
                    select(AdminNotificationReminder).where(AdminNotificationReminder.admin_id == admin.id)
                )
            )
            .scalars()
            .all()
        )
        assert len(db_reminders_second) == 1


@pytest.mark.asyncio
@patch("app.jobs.review_admins.notification")
@patch("app.jobs.review_admins.notification_enable")
@patch("app.jobs.review_admins.get_usage_percentage_reached_admins")
@patch("app.jobs.review_admins._admin_usage_warning_details")
async def test_send_usage_limit_warning_notifications_idempotent(
    mock_details, mock_get_admins, mock_notif_enable, mock_notification
):
    async with TestSession() as session:

        admin = Admin(
            username=f"notif_{uuid4().hex[:8]}",
            hashed_password="secret",
            role_id=3,
            data_limit=1000,
            used_traffic=850,
        )
        session.add(admin)
        await session.flush()


        mock_details.return_value = MagicMock()

        mock_notif_enable.return_value = AsyncMock()
        mock_notif_enable.return_value.admin.usage_limit_warning = True
        mock_notif_enable.return_value.admin.usage_limit_warning_percentages = [80]

        mock_get_admins.return_value = [admin]

        mock_notification.admin_usage_limit_reached = AsyncMock()


        await _send_usage_limit_warning_notifications(session)
        assert mock_notification.admin_usage_limit_reached.call_count == 1


        mock_notification.admin_usage_limit_reached.reset_mock()


        await _send_usage_limit_warning_notifications(session)
        assert mock_notification.admin_usage_limit_reached.call_count == 0


@pytest.mark.asyncio
@patch("app.jobs.review_admins.notification")
@patch("app.jobs.review_admins.notification_enable")
@patch("app.jobs.review_admins.get_usage_percentage_reached_admins")
@patch("app.jobs.review_admins._admin_usage_warning_details")
async def test_send_usage_limit_warning_notifications_failure_handling(
    mock_details, mock_get_admins, mock_notif_enable, mock_notification
):
    async with TestSession() as session:

        admin_ok = Admin(
            username=f"ok_{uuid4().hex[:8]}",
            hashed_password="secret",
            role_id=3,
            data_limit=1000,
            used_traffic=850,
        )
        admin_fail = Admin(
            username=f"fail_{uuid4().hex[:8]}",
            hashed_password="secret",
            role_id=3,
            data_limit=1000,
            used_traffic=850,
        )
        session.add_all([admin_ok, admin_fail])
        await session.flush()

        mock_details.side_effect = lambda admin: MagicMock(id=admin.id)

        mock_notif_enable.return_value = AsyncMock()
        mock_notif_enable.return_value.admin.usage_limit_warning = True
        mock_notif_enable.return_value.admin.usage_limit_warning_percentages = [80]

        mock_get_admins.return_value = [admin_ok, admin_fail]


        async def side_effect(admin_model, usage_percentage, threshold):
            if admin_model.id == admin_fail.id:
                raise RuntimeError("Network failure")

        mock_notification.admin_usage_limit_reached = AsyncMock(side_effect=side_effect)


        await _send_usage_limit_warning_notifications(session)


        reminders = (await session.execute(select(AdminNotificationReminder))).scalars().all()

        admin_ids_with_reminders = {r.admin_id for r in reminders}
        assert admin_ok.id in admin_ids_with_reminders
        assert admin_fail.id not in admin_ids_with_reminders


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("new_limit_gb", "kept_thresholds"),
    [
        (150, [50]),
        (0, []),
        (90, [50, 80]),
    ],
)
async def test_changing_admin_data_limit_rearms_usage_warnings_above_the_new_usage(new_limit_gb, kept_thresholds):
    gb = 1024**3
    async with TestSession() as session:
        admin = Admin(
            username=f"rearm_{uuid4().hex[:8]}",
            hashed_password="secret",
            role_id=3,
            data_limit=100 * gb,
            used_traffic=85 * gb,
        )
        session.add(admin)
        await session.flush()
        session.add_all(
            [
                AdminNotificationReminder(admin_id=admin.id, type=ReminderType.data_usage, threshold=threshold)
                for threshold in (50, 80)
            ]
        )
        await session.commit()

        await update_admin(session, admin, AdminModify(data_limit=new_limit_gb * gb))

        thresholds = (
            await session.execute(
                select(AdminNotificationReminder.threshold).where(AdminNotificationReminder.admin_id == admin.id)
            )
        ).scalars()
        assert sorted(thresholds) == kept_thresholds

import asyncio
import warnings
from datetime import datetime as dt

from sqlalchemy import case, func, select
from sqlalchemy.exc import IntegrityError

from app import notification
from app.db import AsyncSession
from app.db.base import begin_immediate_if_sqlite
from app.db.crud.admin import (
    build_admin_details,
    create_admin,
    find_admins_by_telegram_id,
    get_admin_usages,
    get_admins,
    get_admins_count,
    get_admins_simple,
    remove_admin,
    remove_admins,
    reset_admin_usage,
    update_admin,
)
from app.db.crud.bulk import activate_all_disabled_users, disable_all_active_users
from app.db.crud.user import get_admin_users_for_node_sync, get_users, remove_users
from app.db.models import Admin, AdminRole, AdminStatus, User
from app.models.admin import (
    AdminCreate,
    AdminDetails,
    AdminListQuery,
    AdminModify,
    AdminSimple,
    AdminSimpleListQuery,
    AdminsResponse,
    AdminsSimpleResponse,
    AdminUsageQuery,
    BulkAdminsActionResponse,
    BulkAdminSelection,
    RemoveAdminsResponse,
    admin_access_expired,
)
from app.models.admin_role import RoleLimits
from app.models.stats import USAGE_RECORD_GRANULARITY, Period, UserUsageStatsList
from app.models.user import UserListQuery
from app.node.sync import remove_user as sync_remove_user, sync_users
from app.operation import BaseOperation
from app.operation.admin_sync import admin_users_sync_blocked, sync_admin_users_for_block_transition
from app.operation.permissions import PermissionDenied, enforce_permission
from app.operation.user import UserOperation
from app.utils.logger import get_logger

logger = get_logger("admin-operation")


def _set_limits(limits: RoleLimits | None) -> dict:
    """The limits that are actually set; no overrides and all-null overrides are the same."""
    return limits.model_dump(exclude_none=True) if limits is not None else {}


def _stored_overrides(admin: Admin) -> RoleLimits | None:
    return RoleLimits.model_validate(admin.permission_overrides) if admin.permission_overrides else None


def _sales_grant(admin):
    if not admin.custom_api_key_id:return False
    import json
    from pathlib import Path
    try:
        from app.routers.sales_bot import data_dir
        from app.routers.sales_bot import sales_root
        return any(json.loads(path.read_text())==[admin.id,admin.custom_api_key_id]
                   for i in range(3) if (path:=sales_root(i)/".sales-grant").is_file())
    except (OSError,ValueError):
        return False


class AdminOperation(BaseOperation):
    @staticmethod
    def _is_owner_admin(db_admin: Admin) -> bool:
        return db_admin.role_id == 1

    async def _ensure_owner_target_access(
        self, db_admin: Admin, current_admin: AdminDetails, *, allow_self: bool = False
    ) -> None:
        if current_admin.is_owner:
            return
        if self._is_owner_admin(db_admin):
            await self.raise_error(message="Owner account is not accessible.", code=403)
        if current_admin.id == db_admin.id and (allow_self or not current_admin.can_manage_sub_admins):
            return
        is_scoped = (
            current_admin.can_manage_sub_admins
            or db_admin.parent_admin_id is not None
            or db_admin.can_manage_sub_admins
        )
        is_direct_parent = (
            current_admin.can_manage_sub_admins
            and current_admin.id is not None
            and current_admin.id == db_admin.parent_admin_id
            and current_admin.custom_api_key_id is None
        )
        if is_scoped and not is_direct_parent:
            await self.raise_error(message="admins.delegation.targetDenied", code=403)

    async def _ensure_server_tool_role_access(
        self, db: AsyncSession, admin: AdminDetails, *role_ids: int
    ) -> None:
        if admin.is_owner:
            return

        roles = await db.scalars(select(AdminRole.permissions).where(AdminRole.id.in_(role_ids)))
        for permissions in roles:
            system = permissions.get("system") or {}
            for tool in ("terminal", "phpmyadmin"):
                if system.get(tool) is True and not admin.can_access_server_tool(tool):
                    await self.raise_error(message="Server tool permission required to manage this role.", code=403, db=db)

    async def _check_sub_admin_quota(
        self,
        db: AsyncSession,
        parent_id: int,
        parent_limit: int | None,
        child_limit: int | None = None,
        *,
        child_id: int | None = None,
        allocating: bool = True,
    ) -> None:
        if not parent_limit or parent_limit < 0:
            return
        stmt = select(
            func.coalesce(func.sum(Admin.data_limit), 0),
            func.count(case((Admin.data_limit.is_(None) | (Admin.data_limit <= 0), 1))),
        ).where(Admin.parent_admin_id == parent_id)
        if child_id is not None:
            stmt = stmt.where(Admin.id != child_id)
        allocated, unlimited = (await db.execute(stmt)).one()
        if unlimited or (allocating and (child_limit or 0) <= 0) or allocated + (child_limit or 0) > parent_limit:
            await self.raise_error(message="admins.delegation.quotaExceeded", code=400, db=db)

    async def create_admin(self, db: AsyncSession, new_admin: AdminCreate, admin: AdminDetails) -> AdminDetails:
        """Create a new admin."""
        if not admin.is_owner and (
            new_admin.deny_user_edit is not None
            or new_admin.deny_user_delete is not None
            or new_admin.can_rename_configs is not None
            or new_admin.can_subscription is not None
            or new_admin.can_domain is not None
        ):
            await self.raise_error(message="Only the owner can change per-admin user permissions.", code=403)
        if new_admin.role_id == 1:
            await self.raise_error(
                message="Owner role cannot be assigned via this endpoint. Use the setup flow.", code=403
            )
        if new_admin.usage_coefficient is not None and not admin.is_owner and not _sales_grant(admin):
            await self.raise_error(message="admins.usageCoefficient.ownerOnly", code=403)
        if new_admin.can_manage_sub_admins and not admin.is_owner:
            await self.raise_error(message="admins.delegation.ownerOnly", code=403)

        parent_id = None
        if not admin.is_owner and admin.can_manage_sub_admins:
            if admin.id is None or admin.custom_api_key_id is not None:
                await self.raise_error(message="admins.delegation.targetDenied", code=403)
            await begin_immediate_if_sqlite(db)
            parent = (
                await db.execute(
                    select(Admin)
                    .where(Admin.id == admin.id)
                    .with_for_update()
                    .execution_options(populate_existing=True)
                )
            ).scalar_one_or_none()
            if (
                parent is None
                or not parent.can_manage_sub_admins
                or parent.status != AdminStatus.active
                or admin_access_expired(parent.expires_at)
            ):
                await self.raise_error(message="admins.delegation.targetDenied", code=403, db=db)
            await self._check_sub_admin_quota(db, parent.id, parent.data_limit, new_admin.data_limit)
            parent_id = parent.id
            new_admin = new_admin.model_copy(
                update={
                    "role_id": parent.role_id,
                    "permission_overrides": _stored_overrides(parent),
                    "deny_user_edit": parent.deny_user_edit,
                    "deny_user_delete": parent.deny_user_delete,
                    "can_manage_sub_admins": False,
                }
            )

        await self._ensure_server_tool_role_access(db, admin, new_admin.role_id)

        if new_admin.telegram_id is not None:
            existing_admins = await find_admins_by_telegram_id(db, new_admin.telegram_id, limit=1)
            if existing_admins:
                await self.raise_error(message="Telegram ID is already assigned to another admin.", code=409, db=db)

        if (new_admin.can_subscription or new_admin.can_domain) and not await premium_active():
            await self.raise_error(message="Workspace feature requires Premium", code=403, db=db)
        try:
            db_admin = await create_admin(
                db, new_admin, parent_admin_id=parent_id, created_by_username=admin.username
            )
        except IntegrityError:
            await db.rollback()
            taken = await db.scalar(select(Admin.id).where(Admin.username == new_admin.username).limit(1))
            detail = "Admin username already exists" if taken is not None else "Admin already exists"
            await self.raise_error(message=detail, code=409, db=db)

        logger.info(f'New admin "{db_admin.username}" with id "{db_admin.id}" added by admin "{admin.username}"')
        grant(db_admin.id, new_admin.can_subscription)
        domain_grant(db_admin.id, new_admin.can_domain)
        new_admin_details = build_admin_details(db_admin, include_loaded_metrics=True)
        asyncio.create_task(notification.create_admin(new_admin_details, admin.username))
        return new_admin_details

    async def modify_admin(
        self, db: AsyncSession, username: str, modified_admin: AdminModify, current_admin: AdminDetails
    ) -> AdminDetails:
        warnings.warn(
            "modify_admin(username, ...) is deprecated. Use modify_admin_by_id(admin_id, ...).",
            DeprecationWarning,
            stacklevel=2,
        )
        await begin_immediate_if_sqlite(db)
        db_admin = await self.get_validated_admin(db, username=username)
        return await self._modify_admin(db, db_admin, modified_admin, current_admin)

    async def _modify_admin(
        self, db: AsyncSession, db_admin: Admin, modified_admin: AdminModify, current_admin: AdminDetails
    ) -> AdminDetails:
        """Modify an existing admin's details."""
        target_id = db_admin.id
        ids = [target_id] if db_admin.parent_admin_id is None else [db_admin.parent_admin_id, target_id]
        rows = (
            await db.execute(
                select(Admin)
                .where(Admin.id.in_(ids))
                .order_by(Admin.id)
                .with_for_update()
                .execution_options(populate_existing=True)
            )
        ).scalars()
        locked = {row.id: row for row in rows}
        if target_id not in locked:
            await self.raise_error(message="Admin not found", code=404, db=db)
        db_admin = locked[target_id]
        await self._ensure_owner_target_access(db_admin, current_admin)
        await self._ensure_server_tool_role_access(
            db, current_admin, db_admin.role_id, modified_admin.role_id or db_admin.role_id
        )
        if not current_admin.is_owner and (
            modified_admin.deny_user_edit is not None or modified_admin.deny_user_delete is not None
            or modified_admin.can_rename_configs is not None
            or modified_admin.can_subscription is not None
            or modified_admin.can_domain is not None
        ):
            await self.raise_error(message="Only the owner can change per-admin user permissions.", code=403, db=db)
        if modified_admin.usage_coefficient is not None and not current_admin.is_owner and not _sales_grant(current_admin):
            await self.raise_error(message="admins.usageCoefficient.ownerOnly", code=403, db=db)
        if modified_admin.can_manage_sub_admins is not None and (
            not current_admin.is_owner or db_admin.parent_admin_id is not None or db_admin.role_id == 1
        ):
            await self.raise_error(message="admins.delegation.ownerOnly", code=403, db=db)

        if db_admin.parent_admin_id is not None:
            parent = locked[db_admin.parent_admin_id]
            if (
                not current_admin.is_owner
                and current_admin.id != db_admin.id
                and (
                    not parent.can_manage_sub_admins
                    or parent.status != AdminStatus.active
                    or admin_access_expired(parent.expires_at)
                )
            ):
                await self.raise_error(message="admins.delegation.targetDenied", code=403, db=db)
            if modified_admin.deny_user_edit is not None or modified_admin.deny_user_delete is not None:
                await self.raise_error(message="Sub-admins inherit user permissions from their parent.", code=403, db=db)
            if modified_admin.role_id not in (None, db_admin.role_id) or (
                modified_admin.permission_overrides is not None
                and _set_limits(modified_admin.permission_overrides) != _set_limits(_stored_overrides(db_admin))
            ):
                await self.raise_error(message="admins.delegation.inheritedRole", code=403, db=db)
            if modified_admin.data_limit is not None:
                await self._check_sub_admin_quota(
                    db,
                    parent.id,
                    parent.data_limit,
                    modified_admin.data_limit,
                    child_id=target_id,
                )
        elif modified_admin.data_limit is not None:
            await self._check_sub_admin_quota(db, target_id, modified_admin.data_limit, allocating=False)


        is_owner_target = self._is_owner_admin(db_admin)
        is_self = current_admin.id is not None and db_admin.id == current_admin.id

        if "expires_in_days" in modified_admin.model_fields_set and (is_owner_target or is_self):
            await self.raise_error(message="admins.validity.changeDenied", code=403, db=db)

        if is_owner_target and not is_self:
            await self.raise_error(message="Owner cannot be modified via this endpoint. Use the setup flow.", code=403)

        if modified_admin.role_id == 1 and not (is_owner_target and is_self and db_admin.role_id == 1):
            await self.raise_error(
                message="Owner role cannot be assigned via this endpoint. Use the setup flow.", code=403
            )

        if is_owner_target and modified_admin.role_id is not None and modified_admin.role_id != db_admin.role_id:
            await self.raise_error(
                message="Owner role cannot be changed via this endpoint. Use the setup flow.", code=403
            )

        if (
            not current_admin.is_owner
            and is_self
            and modified_admin.role_id is not None
            and modified_admin.role_id != db_admin.role_id
        ):
            await self.raise_error(message="You're not allowed to change your own role.", code=403)

        if (
            not current_admin.is_owner
            and is_self
            and modified_admin.status is not None
            and modified_admin.status == AdminStatus.disabled
        ):
            await self.raise_error(message="You're not allowed to disable your own account.", code=403)


        if not current_admin.is_owner and is_self:
            new_overrides = modified_admin.permission_overrides


            if new_overrides is not None and _set_limits(new_overrides) != _set_limits(
                current_admin.permission_overrides
            ):
                await self.raise_error(message="You're not allowed to change your own limits.", code=403)
            if modified_admin.data_limit is not None and (modified_admin.data_limit or 0) != (
                current_admin.data_limit or 0
            ):
                await self.raise_error(message="You're not allowed to change your own data limit.", code=403)

        if modified_admin.telegram_id:
            existing_admins = await find_admins_by_telegram_id(
                db, modified_admin.telegram_id, exclude_admin_id=db_admin.id, limit=1
            )
            if existing_admins:
                await self.raise_error(message="Telegram ID is already assigned to another admin.", code=409, db=db)

        if (modified_admin.can_subscription or modified_admin.can_domain) and not await premium_active():
            await self.raise_error(message="Workspace feature requires Premium", code=403, db=db)
        old_users_sync_blocked = await admin_users_sync_blocked(db_admin)
        db_admin = await update_admin(db, db_admin, modified_admin)


        await sync_admin_users_for_block_transition(db, db_admin, old_users_sync_blocked)

        logger.info(f'Admin "{db_admin.username}" with id "{db_admin.id}" modified by admin "{current_admin.username}"')

        grant(db_admin.id, modified_admin.can_subscription)
        domain_grant(db_admin.id, modified_admin.can_domain)
        modified_admin_details = build_admin_details(db_admin, include_loaded_metrics=True)
        asyncio.create_task(notification.modify_admin(modified_admin_details, current_admin.username))
        return modified_admin_details

    async def modify_admin_by_id(
        self, db: AsyncSession, admin_id: int, modified_admin: AdminModify, current_admin: AdminDetails
    ) -> AdminDetails:
        await begin_immediate_if_sqlite(db)
        db_admin = await self.get_validated_admin_by_id(db, admin_id)
        return await self._modify_admin(db, db_admin, modified_admin, current_admin)

    async def _ensure_admins_removable(
        self, db: AsyncSession, admin_ids: list[int], current_admin: AdminDetails | None
    ) -> None:
        await db.execute(select(Admin.id).where(Admin.id.in_(admin_ids)).order_by(Admin.id).with_for_update())
        child_id = await db.scalar(select(Admin.id).where(Admin.parent_admin_id.in_(admin_ids)).limit(1))
        if child_id is not None:
            await self.raise_error(message="admins.delegation.hasChildren", code=409, db=db)
        if current_admin is not None and current_admin.can_manage_sub_admins and not current_admin.is_owner:
            user_id = await db.scalar(select(User.id).where(User.admin_id.in_(admin_ids)).limit(1))
            if user_id is not None:
                await self.raise_error(message="admins.delegation.hasUsers", code=409, db=db)

    async def remove_admin(self, db: AsyncSession, username: str, current_admin: AdminDetails | None = None):
        warnings.warn(
            "remove_admin(username, ...) is deprecated. Use remove_admin_by_id(admin_id, ...).",
            DeprecationWarning,
            stacklevel=2,
        )
        await begin_immediate_if_sqlite(db)
        db_admin = await self.get_validated_admin(db, username=username)
        if current_admin is not None:
            await self._ensure_owner_target_access(db_admin, current_admin)
        await self._remove_admin(db, db_admin, current_admin)

    async def _remove_admin(self, db: AsyncSession, db_admin: Admin, current_admin: AdminDetails | None = None):
        """Remove an admin from the database."""
        if db_admin.role_id == 1:
            await self.raise_error(message="Owner cannot be deleted via this endpoint. Use the setup flow.", code=403)

        await self._ensure_admins_removable(db, [db_admin.id], current_admin)
        try:
            await remove_admin(db, db_admin)
            clear_personal(db_admin.id)
            domain_grant(db_admin.id,False)
        except IntegrityError:
            await self.raise_error(message="admins.delegation.hasChildren", code=409, db=db)
        if current_admin:
            logger.info(
                f'Admin "{db_admin.username}" with id "{db_admin.id}" deleted by admin "{current_admin.username}"'
            )
            asyncio.create_task(notification.remove_admin(db_admin.username, current_admin.username))

    async def remove_admin_by_id(self, db: AsyncSession, admin_id: int, current_admin: AdminDetails | None = None):
        await begin_immediate_if_sqlite(db)
        db_admin = await self.get_validated_admin_by_id(db, admin_id)
        if current_admin is not None:
            await self._ensure_owner_target_access(db_admin, current_admin)
        await self._remove_admin(db, db_admin, current_admin)

    async def get_admins(self, db: AsyncSession, query: AdminListQuery, admin: AdminDetails) -> AdminsResponse:
        """Retrieve a list of admins with optional filters and pagination."""
        admins, total, active, disabled, limited = await get_admins(
            db,
            query,
            return_with_count=True,
            compact=True,
            include_owner=admin.is_owner,
            actor=admin,
        )
        return AdminsResponse(admins=admins, total=total, active=active, disabled=disabled, limited=limited)

    async def get_admins_simple(
        self, db: AsyncSession, query: AdminSimpleListQuery, admin: AdminDetails
    ) -> AdminsSimpleResponse:
        """Get lightweight admin list with only id and username."""
        rows, total = await get_admins_simple(db=db, query=query, include_owner=admin.is_owner, actor=admin)
        admins = [AdminSimple(id=row[0], username=row[1]) for row in rows]
        return AdminsSimpleResponse(admins=admins, total=total)

    async def get_admins_count(self, db: AsyncSession) -> int:
        return await get_admins_count(db)

    async def disable_all_active_users(self, db: AsyncSession, username: str, admin: AdminDetails):
        warnings.warn(
            "disable_all_active_users(username, ...) is deprecated. Use disable_all_active_users_by_id(admin_id, ...).",
            DeprecationWarning,
            stacklevel=2,
        )
        db_admin = await self.get_validated_admin(db, username=username)
        await self._ensure_owner_target_access(db_admin, admin)
        await self._disable_all_active_users_for_admin(db, db_admin, admin)

    async def _disable_all_active_users_for_admin(self, db: AsyncSession, db_admin: Admin, admin: AdminDetails):
        """Disable all active users under a specific admin."""
        if not admin.is_owner and admin.deny_user_edit:
            await self.raise_error(message="This admin is restricted from user edit operations.", code=403, db=db)
        await disable_all_active_users(db=db, admin=db_admin)
        users = await get_admin_users_for_node_sync(db, db_admin.id)
        await sync_users(users)
        logger.info(f'Admin "{db_admin.username}" users has been disabled by admin "{admin.username}"')

    async def disable_all_active_users_by_id(self, db: AsyncSession, admin_id: int, admin: AdminDetails):
        db_admin = await self.get_validated_admin_by_id(db, admin_id)
        await self._ensure_owner_target_access(db_admin, admin)
        await self._disable_all_active_users_for_admin(db, db_admin, admin)

    async def activate_all_disabled_users(self, db: AsyncSession, username: str, admin: AdminDetails):
        warnings.warn(
            "activate_all_disabled_users(username, ...) is deprecated. Use activate_all_disabled_users_by_id(admin_id, ...).",
            DeprecationWarning,
            stacklevel=2,
        )
        db_admin = await self.get_validated_admin(db, username=username)
        await self._ensure_owner_target_access(db_admin, admin)
        await self._activate_all_disabled_users_for_admin(db, db_admin, admin)

    async def _activate_all_disabled_users_for_admin(self, db: AsyncSession, db_admin: Admin, admin: AdminDetails):
        """Activate all disabled users under a specific admin."""
        if not admin.is_owner and admin.deny_user_edit:
            await self.raise_error(message="This admin is restricted from user edit operations.", code=403, db=db)
        await activate_all_disabled_users(db=db, admin=db_admin)
        users = await get_admin_users_for_node_sync(db, db_admin.id)
        await sync_users(users)
        logger.info(f'Admin "{db_admin.username}" users has been activated by admin "{admin.username}"')

    async def activate_all_disabled_users_by_id(self, db: AsyncSession, admin_id: int, admin: AdminDetails):
        db_admin = await self.get_validated_admin_by_id(db, admin_id)
        await self._ensure_owner_target_access(db_admin, admin)
        await self._activate_all_disabled_users_for_admin(db, db_admin, admin)

    async def remove_all_users(self, db: AsyncSession, username: str, admin: AdminDetails) -> int:
        warnings.warn(
            "remove_all_users(username, ...) is deprecated. Use remove_all_users_by_id(admin_id, ...).",
            DeprecationWarning,
            stacklevel=2,
        )
        db_admin = await self.get_validated_admin(db, username=username)
        await self._ensure_owner_target_access(db_admin, admin)
        return await self._remove_all_users_for_admin(db, db_admin, admin)

    async def _remove_all_users_for_admin(self, db: AsyncSession, db_admin: Admin, admin: AdminDetails) -> int:
        """Delete all users that belong to the specified admin."""
        if not admin.is_owner and admin.deny_user_delete:
            await self.raise_error(message="This admin is restricted from user delete operations.", code=403, db=db)
        users = await get_users(db, query=UserListQuery(), admin=db_admin, load_admin_role=True)
        if not users:
            return 0

        user_operation = UserOperation(self.operator_type)
        serialized_users = [await user_operation.validate_user(user) for user in users]

        await remove_users(db, users)
        for user in serialized_users:
            await sync_remove_user(user)
        for user in serialized_users:
            asyncio.create_task(notification.remove_user(user, admin))

        logger.info(
            f'Admin "{admin.username}" deleted {len(serialized_users)} users belonging to admin "{db_admin.username}"'
        )
        return len(serialized_users)

    async def remove_all_users_by_id(self, db: AsyncSession, admin_id: int, admin: AdminDetails) -> int:
        db_admin = await self.get_validated_admin_by_id(db, admin_id)
        await self._ensure_owner_target_access(db_admin, admin)
        return await self._remove_all_users_for_admin(db, db_admin, admin)

    async def reset_admin_usage(self, db: AsyncSession, username: str, admin: AdminDetails) -> AdminDetails:
        warnings.warn(
            "reset_admin_usage(username, ...) is deprecated. Use reset_admin_usage_by_id(admin_id, ...).",
            DeprecationWarning,
            stacklevel=2,
        )
        db_admin = await self.get_validated_admin(db, username=username)
        await self._ensure_owner_target_access(db_admin, admin)
        return await self._reset_admin_usage(db, db_admin, admin)

    async def _reset_admin_usage(self, db: AsyncSession, db_admin: Admin, admin: AdminDetails) -> AdminDetails:
        """Reset an admin's traffic usage and log the action."""
        if db_admin.parent_admin_id is not None and not admin.is_owner:
            await self.raise_error(message="admins.delegation.targetDenied", code=403)
        old_status = db_admin.status
        db_admin = await reset_admin_usage(db, db_admin=db_admin)


        if old_status == AdminStatus.limited and db_admin.status == AdminStatus.active:
            await sync_admin_users_for_block_transition(db, db_admin, was_blocked=True)

        logger.info(f'Admin "{db_admin.username}" usage has been reset by admin "{admin.username}"')
        reseted_admin_details = build_admin_details(db_admin, include_loaded_metrics=True)
        asyncio.create_task(notification.admin_usage_reset(reseted_admin_details, admin.username))
        return reseted_admin_details

    async def reset_admin_usage_by_id(self, db: AsyncSession, admin_id: int, admin: AdminDetails) -> AdminDetails:
        db_admin = await self.get_validated_admin_by_id(db, admin_id)
        await self._ensure_owner_target_access(db_admin, admin)
        return await self._reset_admin_usage(db, db_admin, admin)

    async def get_admin_usage(
        self, db: AsyncSession, username: str, admin: AdminDetails, query: AdminUsageQuery
    ) -> UserUsageStatsList:
        warnings.warn(
            "get_admin_usage(username, ...) is deprecated. Use get_admin_usage_by_id(admin_id, ...).",
            DeprecationWarning,
            stacklevel=2,
        )
        db_admin = await self.get_validated_admin(db, username=username)
        await self._ensure_owner_target_access(db_admin, admin, allow_self=True)
        return await self._get_admin_usage(
            db,
            db_admin,
            admin,
            start=query.start,
            end=query.end,
            period=query.period,
            node_id=query.node_id,
            group_by_node=query.group_by_node,
        )

    async def _get_admin_usage(
        self,
        db: AsyncSession,
        db_admin: Admin,
        admin: AdminDetails,
        start: dt | None = None,
        end: dt | None = None,
        period: Period = Period.hour,
        node_id: int | None = None,
        group_by_node: bool = False,
    ) -> UserUsageStatsList:
        """Get aggregated usage for an admin's users."""
        start, end = await self.validate_dates(start, end, True, period=period, granularity=USAGE_RECORD_GRANULARITY)

        is_self = db_admin.username == admin.username
        if not is_self:

            try:
                enforce_permission(admin, "admins", "read", allow_admin_delegation=True)
            except PermissionDenied:
                await self.raise_error(message="You're not allowed", code=403)
        else:

            node_id = None
            group_by_node = False

        return await get_admin_usages(
            db=db,
            admin_id=db_admin.id,
            start=start,
            end=end,
            period=period,
            node_id=node_id,
            group_by_node=group_by_node,
        )

    async def get_admin_usage_by_id(
        self, db: AsyncSession, admin_id: int, admin: AdminDetails, query: AdminUsageQuery
    ) -> UserUsageStatsList:
        db_admin = await self.get_validated_admin_by_id(db, admin_id)
        await self._ensure_owner_target_access(db_admin, admin, allow_self=True)
        return await self._get_admin_usage(
            db,
            db_admin,
            admin,
            start=query.start,
            end=query.end,
            period=query.period,
            node_id=query.node_id,
            group_by_node=query.group_by_node,
        )

    async def bulk_remove_admins(
        self, db: AsyncSession, bulk_admins: BulkAdminSelection, admin: AdminDetails
    ) -> RemoveAdminsResponse:
        """Remove multiple admins by ID."""
        await begin_immediate_if_sqlite(db)
        db_admins = await self._get_validated_bulk_admins(db, bulk_admins.ids, admin)
        if any(self._is_owner_admin(db_admin) for db_admin in db_admins):
            await self.raise_error(message="Owner cannot be deleted via this endpoint. Use the setup flow.", code=403)

        usernames = [a.username for a in db_admins]
        admin_ids = [a.id for a in db_admins]
        await self._ensure_admins_removable(db, admin_ids, admin)
        try:
            await remove_admins(db, admin_ids)
            for key in admin_ids:
                clear_personal(key)
                domain_grant(key,False)
        except IntegrityError:
            await self.raise_error(message="admins.delegation.hasChildren", code=409, db=db)

        for username in usernames:
            logger.info(f'Admin "{username}" deleted by admin "{admin.username}"')
            asyncio.create_task(notification.remove_admin(username, admin.username))

        return RemoveAdminsResponse(admins=usernames, count=len(db_admins))

    @staticmethod
    def _build_bulk_action_response(admins: list) -> BulkAdminsActionResponse:
        usernames = [a.username for a in admins]
        return BulkAdminsActionResponse(admins=usernames, count=len(usernames))

    async def _get_validated_bulk_admins(
        self, db: AsyncSession, ids: list[int] | set[int], current_admin: AdminDetails
    ) -> list[Admin]:
        if not ids:
            return []

        ids_list = list(ids)

        admins = await get_admins(db, AdminListQuery(ids=ids_list, limit=len(ids_list)))


        found_ids = {a.id for a in admins}
        missing = set(ids_list) - found_ids
        if missing:
            await self.raise_error(message="Admin not found", code=404)

        for db_admin in admins:
            await self._ensure_owner_target_access(db_admin, current_admin)

        return admins

    async def bulk_set_admins_disabled(
        self, db: AsyncSession, bulk_admins: BulkAdminSelection, current_admin: AdminDetails, *, is_disabled: bool
    ) -> BulkAdminsActionResponse:
        """Enable or disable selected admins in bulk."""
        db_admins = await self._get_validated_bulk_admins(db, bulk_admins.ids, current_admin)
        target_status = AdminStatus.disabled if is_disabled else AdminStatus.active

        for db_admin in db_admins:
            if is_disabled and db_admin.username == current_admin.username:
                await self.raise_error(message="You're not allowed to disable your own account.", code=403)

        admins_to_update = [a for a in db_admins if a.status != target_status]
        old_sync_blocked = {a.id: await admin_users_sync_blocked(a) for a in admins_to_update}
        for db_admin in admins_to_update:
            db_admin.status = target_status
        await db.commit()

        for db_admin in admins_to_update:
            await sync_admin_users_for_block_transition(db, db_admin, old_sync_blocked[db_admin.id])
            modified_admin = build_admin_details(db_admin, include_loaded_metrics=True)
            asyncio.create_task(notification.modify_admin(modified_admin, current_admin.username))
            logger.info(
                f'Admin "{db_admin.username}" bulk {"disabled" if is_disabled else "enabled"} by admin "{current_admin.username}"'
            )

        return self._build_bulk_action_response(admins_to_update)

    async def bulk_reset_admins_usage(
        self, db: AsyncSession, bulk_admins: BulkAdminSelection, admin: AdminDetails
    ) -> BulkAdminsActionResponse:
        """Reset usage for selected admins by ID."""
        db_admins = await self._get_validated_bulk_admins(db, bulk_admins.ids, admin)
        if not admin.is_owner and any(db_admin.parent_admin_id is not None for db_admin in db_admins):
            await self.raise_error(message="admins.delegation.targetDenied", code=403)
        for db_admin in db_admins:
            old_users_sync_blocked = await admin_users_sync_blocked(db_admin)
            db_admin = await reset_admin_usage(db, db_admin=db_admin)
            await sync_admin_users_for_block_transition(db, db_admin, old_users_sync_blocked)
            reseted_admin = build_admin_details(db_admin, include_loaded_metrics=True)
            asyncio.create_task(notification.admin_usage_reset(reseted_admin, admin.username))
            logger.info(f'Admin "{db_admin.username}" usage has been reset by admin "{admin.username}"')
        return self._build_bulk_action_response(db_admins)

    async def bulk_disable_all_active_users_for_admins(
        self, db: AsyncSession, bulk_admins: BulkAdminSelection, admin: AdminDetails
    ) -> BulkAdminsActionResponse:
        """Disable all active users under selected admins."""
        db_admins = await self._get_validated_bulk_admins(db, bulk_admins.ids, admin)
        for db_admin in db_admins:
            await self._disable_all_active_users_for_admin(db, db_admin, admin)
        return self._build_bulk_action_response(db_admins)

    async def bulk_activate_all_disabled_users_for_admins(
        self, db: AsyncSession, bulk_admins: BulkAdminSelection, admin: AdminDetails
    ) -> BulkAdminsActionResponse:
        """Activate all disabled users under selected admins."""
        db_admins = await self._get_validated_bulk_admins(db, bulk_admins.ids, admin)
        for db_admin in db_admins:
            await self._activate_all_disabled_users_for_admin(db, db_admin, admin)
        return self._build_bulk_action_response(db_admins)

    async def bulk_remove_all_users_for_admins(
        self, db: AsyncSession, bulk_admins: BulkAdminSelection, admin: AdminDetails
    ) -> BulkAdminsActionResponse:
        """Remove all users under selected admins."""
        db_admins = await self._get_validated_bulk_admins(db, bulk_admins.ids, admin)
        for db_admin in db_admins:
            await self._remove_all_users_for_admin(db, db_admin, admin)
        return self._build_bulk_action_response(db_admins)

from app.personal_subscription import grant, premium_active

from app.personal_subscription import clear_personal

from app.my_domains import grant as domain_grant

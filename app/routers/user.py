from datetime import datetime as dt
from typing import Annotated

from fastapi import APIRouter, Depends, Request, status

from app.db import AsyncSession, get_db
from app.models.admin import AdminDetails
from app.models.settings import ConfigFormat
from app.models.stats import (
    Period,
    UserCountMetric,
    UserCountMetricStatsList,
    UserUsageStatsList,
)
from app.models.user import (
    BulkUser,
    BulkUsersActionResponse,
    BulkUsersApplyTemplate,
    BulkUsersCreateResponse,
    BulkUsersFromTemplate,
    BulkUsersProxy,
    BulkUsersSelection,
    BulkUsersSetOwner,
    CreateUserFromTemplate,
    ExpiredUsersQuery,
    ModifyUserByTemplate,
    RemoveUsersResponse,
    UserCreate,
    UserListQuery,
    UserModify,
    UserResponse,
    UserSimpleListQuery,
    UsersResponse,
    UsersSimpleResponse,
    UserStatusToggle,
    UserSubscriptionUpdateChart,
    UserSubscriptionUpdateList,
    UsersUsageBreakdownQuery,
    UsersUsageQuery,
    UserUsageQuery,
)
from app.operation import OperatorType
from app.operation.node import NodeOperation
from app.operation.subscription import SubscriptionOperation
from app.operation.user import UserOperation
from app.utils import responses

from .authentication import require_permission, require_scope_all
from .dependencies import (
    get_expired_users_query,
    get_user_list_query,
    get_user_simple_list_query,
    get_user_usage_query,
    get_users_usage_breakdown_query,
    get_users_usage_query,
)

user_operator = UserOperation(operator_type=OperatorType.API)
node_operator = NodeOperation(operator_type=OperatorType.API)
subscription_operator = SubscriptionOperation(operator_type=OperatorType.API)
router = APIRouter(tags=["User"], prefix="/api/user", responses={401: responses._401})


@router.post(
    "",
    response_model=UserResponse,
    responses={400: responses._400, 409: responses._409},
    status_code=status.HTTP_201_CREATED,
)
async def create_user(
    new_user: UserCreate,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "create")),
):
    """
    Create a new user

    - **username**: 3 to 32 characters, can include a-z, 0-9, and underscores.
    - **status**: User's status, defaults to `active`. Special rules if `on_hold`.
    - **expire**: UTC datetime for account expiration. Use `0` for unlimited.
    - **data_limit**: Max data usage in bytes (e.g., `1073741824` for 1GB). `0` means unlimited.
    - **data_limit_reset_strategy**: Defines how/if data limit resets. `no_reset` means it never resets.
    - **proxy_settings**: Dictionary of protocol settings (e.g., `vmess`, `vless`) will generate data for all protocol by default.
    - **group_ids**: List of group IDs to assign to the user.
    - **note**: Optional text field for additional user information or notes.
    - **on_hold_timeout**: UTC timestamp when `on_hold` status should start or end.
    - **on_hold_expire_duration**: Duration (in seconds) for how long the user should stay in `on_hold` status.
    - **next_plan**: Next user plan (resets after use).
    """

    return await user_operator.create_user(db, new_user=new_user, admin=admin)


@router.put(
    "/{username}",
    response_model=UserResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def modify_user(
    username: str,
    modified_user: UserModify,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    """
    Modify an existing user

    - **username**: Cannot be changed. Used to identify the user.
    - **status**: User's new status. Can be 'active', 'disabled', 'on_hold', 'limited', or 'expired'.
    - **expire**: UTC datetime for new account expiration. Set to `0` for unlimited, `null` for no change.
    - **data_limit**: New max data usage in bytes (e.g., `1073741824` for 1GB). Set to `0` for unlimited, `null` for no change.
    - **data_limit_reset_strategy**: New strategy for data limit reset. Options include 'daily', 'weekly', 'monthly', or 'no_reset'.
    - **proxies**: Dictionary of new protocol settings (e.g., `vmess`, `vless`). Empty dictionary means no change.
    - **group_ids**: List of new group IDs to assign to the user. Empty list means no change.
    - **note**: New optional text for additional user information or notes. `null` means no change.
    - **on_hold_timeout**: New UTC timestamp for when `on_hold` status should start or end. Only applicable if status is changed to 'on_hold'.
    - **on_hold_expire_duration**: New duration (in seconds) for how long the user should stay in `on_hold` status. Only applicable if status is changed to 'on_hold'.
    - **next_plan**: Next user plan (resets after use).

    Note: Fields set to `null` or omitted will not be modified.
    """
    return await user_operator.modify_user(db, username=username, modified_user=modified_user, admin=admin)


@router.put(
    "/by-username/{username}",
    response_model=UserResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def modify_user_by_username(
    username: str,
    modified_user: UserModify,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.modify_user(db, username=username, modified_user=modified_user, admin=admin)


@router.put(
    "/by-id/{user_id}",
    response_model=UserResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def modify_user_by_id(
    user_id: int,
    modified_user: UserModify,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.modify_user_by_id(db, user_id=user_id, modified_user=modified_user, admin=admin)


@router.put(
    "/{username}/disabled",
    response_model=UserResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def set_user_disabled(
    username: str,
    body: UserStatusToggle,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.set_user_disabled(db, username=username, toggle=body, admin=admin)


@router.put(
    "/by-username/{username}/disabled",
    response_model=UserResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def set_user_disabled_by_username(
    username: str,
    body: UserStatusToggle,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.set_user_disabled(db, username=username, toggle=body, admin=admin)


@router.put(
    "/by-id/{user_id}/disabled",
    response_model=UserResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def set_user_disabled_by_id(
    user_id: int,
    body: UserStatusToggle,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.set_user_disabled_by_id(db, user_id=user_id, toggle=body, admin=admin)


@router.delete(
    "/{username}", responses={403: responses._403, 404: responses._404}, status_code=status.HTTP_204_NO_CONTENT
)
async def remove_user(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "delete")),
):
    """Remove a user"""
    return await user_operator.remove_user(db, username=username, admin=admin)


@router.delete(
    "/by-username/{username}",
    responses={403: responses._403, 404: responses._404},
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_user_by_username(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "delete")),
):
    return await user_operator.remove_user(db, username=username, admin=admin)


@router.delete(
    "/by-id/{user_id}",
    responses={403: responses._403, 404: responses._404},
    status_code=status.HTTP_204_NO_CONTENT,
)
async def remove_user_by_id(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "delete")),
):
    return await user_operator.remove_user_by_id(db, user_id=user_id, admin=admin)


@router.post("/{username}/reset", response_model=UserResponse, responses={403: responses._403, 404: responses._404})
async def reset_user_data_usage(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "reset_usage")),
):
    """Reset user data usage"""
    return await user_operator.reset_user_data_usage(db, username=username, admin=admin)


@router.post(
    "/by-username/{username}/reset",
    response_model=UserResponse,
    responses={403: responses._403, 404: responses._404},
)
async def reset_user_data_usage_by_username(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "reset_usage")),
):
    return await user_operator.reset_user_data_usage(db, username=username, admin=admin)


@router.post(
    "/by-id/{user_id}/reset", response_model=UserResponse, responses={403: responses._403, 404: responses._404}
)
async def reset_user_data_usage_by_id(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "reset_usage")),
):
    return await user_operator.reset_user_data_usage_by_id(db, user_id=user_id, admin=admin)


@router.post(
    "/{username}/revoke_sub", response_model=UserResponse, responses={403: responses._403, 404: responses._404}
)
async def revoke_user_subscription(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "revoke_sub")),
):
    """Revoke users subscription (Subscription link and proxies)"""
    return await user_operator.revoke_user_sub(db, username=username, admin=admin)


@router.post(
    "/by-username/{username}/revoke_sub",
    response_model=UserResponse,
    responses={403: responses._403, 404: responses._404},
)
async def revoke_user_subscription_by_username(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "revoke_sub")),
):
    return await user_operator.revoke_user_sub(db, username=username, admin=admin)


@router.post(
    "/by-id/{user_id}/revoke_sub",
    response_model=UserResponse,
    responses={403: responses._403, 404: responses._404},
)
async def revoke_user_subscription_by_id(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "revoke_sub")),
):
    return await user_operator.revoke_user_sub_by_id(db, user_id=user_id, admin=admin)


@router.post("s/reset", responses={403: responses._403, 404: responses._404})
async def reset_users_data_usage(
    db: AsyncSession = Depends(get_db), admin: AdminDetails = Depends(require_scope_all("users", "reset_usage"))
):
    """Reset all users data usage"""
    await user_operator.reset_users_data_usage(db, admin)
    await node_operator.restart_all_node(db, admin)
    return {}


@router.get(
    "s/sub_update/chart",
    response_model=UserSubscriptionUpdateChart,
    responses={403: responses._403, 404: responses._404},
)
async def get_users_sub_update_chart(
    user_id: int | None = None,
    username: str | None = None,
    admin_id: int | None = None,
    period: Period = Period.hour,
    start: dt | None = None,
    end: dt | None = None,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get subscription agent distribution over a period (optionally filtered by user_id/username)."""
    return await user_operator.get_users_sub_update_chart(
        db,
        admin=admin,
        user_id=user_id,
        username=username,
        admin_id=admin_id,
        period=period,
        start=start,
        end=end,
    )


@router.put("/{username}/set_owner", response_model=UserResponse, responses={403: responses._403})
async def set_owner(
    username: str,
    admin_username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "set_owner")),
):
    """Set a new owner (admin) for a user."""
    return await user_operator.set_owner(db, username=username, admin_username=admin_username, admin=admin)


@router.put("/by-username/{username}/set_owner", response_model=UserResponse, responses={403: responses._403})
async def set_owner_by_username(
    username: str,
    admin_username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "set_owner")),
):
    return await user_operator.set_owner(db, username=username, admin_username=admin_username, admin=admin)


@router.put("/by-id/{user_id}/set_owner", response_model=UserResponse, responses={403: responses._403})
async def set_owner_by_id(
    user_id: int,
    admin_username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "set_owner")),
):
    return await user_operator.set_owner_by_id(db, user_id=user_id, admin_username=admin_username, admin=admin)


@router.post(
    "/{username}/active_next", response_model=UserResponse, responses={403: responses._403, 404: responses._404}
)
async def active_next_plan(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "activate_next_plan")),
):
    """Reset user by next plan"""
    return await user_operator.active_next_plan(db, username=username, admin=admin)


@router.post(
    "/by-username/{username}/active_next",
    response_model=UserResponse,
    responses={403: responses._403, 404: responses._404},
)
async def active_next_plan_by_username(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "activate_next_plan")),
):
    return await user_operator.active_next_plan(db, username=username, admin=admin)


@router.post(
    "/by-id/{user_id}/active_next", response_model=UserResponse, responses={403: responses._403, 404: responses._404}
)
async def active_next_plan_by_id(
    user_id: int,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "activate_next_plan")),
):
    return await user_operator.active_next_plan_by_id(db, user_id=user_id, admin=admin)


@router.get("/{username}", response_model=UserResponse, responses={403: responses._403, 404: responses._404})
async def get_user(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get user information"""
    return await user_operator.get_user(db=db, username=username, admin=admin)


@router.get(
    "/by-username/{username}", response_model=UserResponse, responses={403: responses._403, 404: responses._404}
)
async def get_user_by_username(
    username: str,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    return await user_operator.get_user(db=db, username=username, admin=admin)


@router.get("/by-id/{user_id}", response_model=UserResponse, responses={403: responses._403, 404: responses._404})
async def get_user_by_id(
    user_id: int, db: AsyncSession = Depends(get_db), admin: AdminDetails = Depends(require_permission("users", "read"))
):
    return await user_operator.get_user_by_id(db=db, user_id=user_id, admin=admin)


@router.get(
    "/{user_id}/subscription/{client_type}",
    responses={403: responses._403, 404: responses._404},
)
async def get_user_subscription_by_id(
    request: Request,
    user_id: int,
    client_type: ConfigFormat,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get a user's subscription content in the requested format."""
    return await subscription_operator.user_subscription_by_id(
        db,
        user_id=user_id,
        admin=admin,
        client_type=client_type,
        request_url=str(request.url),
    )


@router.get(
    "/{username}/sub_update",
    response_model=UserSubscriptionUpdateList,
    responses={403: responses._403, 404: responses._404},
)
async def get_user_sub_update_list(
    username: str,
    offset: int = 0,
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get user subscription agent list"""
    return await user_operator.get_users_sub_update_list(db, username=username, admin=admin, offset=offset, limit=limit)


@router.get(
    "/by-username/{username}/sub_update",
    response_model=UserSubscriptionUpdateList,
    responses={403: responses._403, 404: responses._404},
)
async def get_user_sub_update_list_by_username(
    username: str,
    offset: int = 0,
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    return await user_operator.get_users_sub_update_list(db, username=username, admin=admin, offset=offset, limit=limit)


@router.get(
    "/by-id/{user_id}/sub_update",
    response_model=UserSubscriptionUpdateList,
    responses={403: responses._403, 404: responses._404},
)
async def get_user_sub_update_list_by_id(
    user_id: int,
    offset: int = 0,
    limit: int = 10,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    return await user_operator.get_users_sub_update_list_by_id(
        db,
        user_id=user_id,
        admin=admin,
        offset=offset,
        limit=limit,
    )


@router.get(
    "s", response_model=UsersResponse, responses={400: responses._400, 403: responses._403, 404: responses._404}
)
async def get_users(
    query: Annotated[UserListQuery, Depends(get_user_list_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get all users"""
    return await user_operator.get_users(db=db, admin=admin, query=query)


@router.get(
    "s/simple",
    response_model=UsersSimpleResponse,
    summary="Get lightweight user list",
    description="Returns only id and username for users. Optimized for dropdowns and autocomplete.",
    responses={400: responses._400, 403: responses._403},
)
async def get_users_simple(
    query: Annotated[UserSimpleListQuery, Depends(get_user_simple_list_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read_simple")),
):
    """Get lightweight user list with only id and username"""
    return await user_operator.get_users_simple(db=db, admin=admin, query=query)


@router.get(
    "/{username}/usage", response_model=UserUsageStatsList, responses={403: responses._403, 404: responses._404}
)
async def get_user_usage(
    username: str,
    query: Annotated[UserUsageQuery, Depends(get_user_usage_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get users usage"""
    return await user_operator.get_user_usage(db, username=username, admin=admin, query=query)


@router.get(
    "/by-username/{username}/usage",
    response_model=UserUsageStatsList,
    responses={403: responses._403, 404: responses._404},
)
async def get_user_usage_by_username(
    username: str,
    query: Annotated[UserUsageQuery, Depends(get_user_usage_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    return await user_operator.get_user_usage(db, username=username, admin=admin, query=query)


@router.get(
    "/by-id/{user_id}/usage",
    response_model=UserUsageStatsList,
    responses={403: responses._403, 404: responses._404},
)
async def get_user_usage_by_id(
    user_id: int,
    query: Annotated[UserUsageQuery, Depends(get_user_usage_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    return await user_operator.get_user_usage_by_id(db, user_id=user_id, admin=admin, query=query)


@router.get("s/usage", response_model=UserUsageStatsList)
async def get_users_usage(
    query: Annotated[UsersUsageBreakdownQuery, Depends(get_users_usage_breakdown_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get all users usage"""
    return await user_operator.get_users_usage(db, admin=admin, query=query)


@router.get("s/counts/{metric}", response_model=UserCountMetricStatsList)
async def get_users_count_metric(
    metric: UserCountMetric,
    query: Annotated[UsersUsageQuery, Depends(get_users_usage_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "read")),
):
    """Get one users activity/status count metric from usage rows."""
    return await user_operator.get_users_count_metric(db, admin=admin, metric=metric, query=query)


@router.get("s/expired", response_model=list[str])
async def get_expired_users(
    query: Annotated[ExpiredUsersQuery, Depends(get_expired_users_query)],
    db: AsyncSession = Depends(get_db),
    _: AdminDetails = Depends(require_scope_all("users", "read")),
):
    """
    Get cleanup-target users in the specified scope.

    - **target**: `expired` | `limited` | `on_hold` | `disabled` | `inactive`
    - **expired_after** / **expired_before** UTC datetime (optional)
    - For `expired`: filters by expiration date.
    - For `limited` / `on_hold` / `disabled`: filters by last_status_change (when they entered that status).
    - For `inactive`: filters by last activity (online_at, or created_at if never online); expired_before is required.
    """

    return await user_operator.get_expired_users(db, query=query)


@router.delete("s/expired", response_model=RemoveUsersResponse)
async def delete_expired_users(
    query: Annotated[ExpiredUsersQuery, Depends(get_expired_users_query)],
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_scope_all("users", "delete")),
):
    """
    Delete cleanup-target users in the specified scope.

    - **target**: `expired` | `limited` | `on_hold` | `disabled` | `inactive`
    - **expired_after** / **expired_before** UTC datetime (optional)
    - For `expired`: filters by expiration date.
    - For `limited` / `on_hold` / `disabled`: filters by last_status_change (when they entered that status).
    - For `inactive`: filters by last activity (online_at, or created_at if never online); expired_before is required.
    - **dry_run**: if true, returns users that would be deleted without deleting them.
    """
    return await user_operator.delete_expired_users(db, admin, query=query)


@router.post(
    "s/bulk/delete",
    response_model=RemoveUsersResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def bulk_delete_users(
    bulk_users: BulkUsersSelection,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "delete")),
):
    """Delete selected users by ID."""
    return await user_operator.bulk_remove_users(db, bulk_users, admin)


@router.post(
    "s/bulk/reset",
    response_model=BulkUsersActionResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def bulk_reset_users_data_usage(
    bulk_users: BulkUsersSelection,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "reset_usage")),
):
    """Reset usage for selected users by ID."""
    return await user_operator.bulk_reset_user_data_usage(db, bulk_users, admin)


@router.post(
    "s/bulk/disable",
    response_model=BulkUsersActionResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def bulk_disable_users(
    bulk_users: BulkUsersSelection,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    """Disable selected users by ID."""
    return await user_operator.bulk_disable_users(db, bulk_users, admin)


@router.post(
    "s/bulk/enable",
    response_model=BulkUsersActionResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def bulk_enable_users(
    bulk_users: BulkUsersSelection,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    """Enable selected users by ID."""
    return await user_operator.bulk_enable_users(db, bulk_users, admin)


@router.post(
    "s/bulk/revoke_sub",
    response_model=BulkUsersActionResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def bulk_revoke_users_subscription(
    bulk_users: BulkUsersSelection,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "revoke_sub")),
):
    """Revoke subscriptions for selected users by ID."""
    return await user_operator.bulk_revoke_user_sub(db, bulk_users, admin)


@router.put(
    "s/bulk/set_owner",
    response_model=BulkUsersActionResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def bulk_set_owner(
    bulk_users: BulkUsersSetOwner,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "set_owner")),
):
    """Set a new owner for selected users by ID."""
    return await user_operator.bulk_set_owner(db, bulk_users, admin)


@router.post("/from_template", status_code=status.HTTP_201_CREATED, response_model=UserResponse)
async def create_user_from_template(
    new_template_user: CreateUserFromTemplate,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "create")),
):
    return await user_operator.create_user_from_template(db, new_template_user, admin)


@router.post(
    "s/bulk/from_template",
    status_code=status.HTTP_201_CREATED,
    response_model=BulkUsersCreateResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404, 409: responses._409},
)
async def bulk_create_users_from_template(
    bulk_template_users: BulkUsersFromTemplate,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "create")),
):
    """
    Bulk create users from a template using configurable username strategies.

    - Includes the template creation fields plus `count`, `strategy`, and `start_number` (for sequences).
    - **strategy**: Username generation strategy — `sequence` or `random`.
    - **start_number**: Optional starting suffix for `sequence` strategy. Defaults to `1` and does not parse numbers from the base username.

    Returns subscription URLs for created users.
    """

    return await user_operator.bulk_create_users_from_template(db, bulk_template_users, admin)


@router.post(
    "s/bulk/apply_template",
    response_model=BulkUsersActionResponse,
    responses={400: responses._400, 403: responses._403, 404: responses._404},
)
async def bulk_apply_template_to_users(
    body: BulkUsersApplyTemplate,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    """Apply a user template to selected existing users by ID."""
    return await user_operator.bulk_apply_template_to_users(db, body, admin)


@router.put("/from_template/{username}", response_model=UserResponse)
async def modify_user_with_template(
    username: str,
    modify_template_user: ModifyUserByTemplate,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.modify_user_with_template(db, username, modify_template_user, admin)


@router.put("/from_template/by-username/{username}", response_model=UserResponse)
async def modify_user_with_template_by_username(
    username: str,
    modify_template_user: ModifyUserByTemplate,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.modify_user_with_template(db, username, modify_template_user, admin)


@router.put("/from_template/by-id/{user_id}", response_model=UserResponse)
async def modify_user_with_template_by_id(
    user_id: int,
    modify_template_user: ModifyUserByTemplate,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_permission("users", "update")),
):
    return await user_operator.modify_user_with_template_by_id(db, user_id, modify_template_user, admin)


@router.post("s/bulk/expire", summary="Bulk sum/sub to expire of users", response_description="Success confirmation")
async def bulk_modify_users_expire(
    bulk_model: BulkUser,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_scope_all("users", "update")),
):
    """
    Bulk expire users based on the provided criteria.

    - **amount**: amount to adjust the user's quota (in seconds, positive to increase, negative to decrease) required
    - **user_ids**: Optional list of user IDs to modify
    - **admins**: Optional list of admin IDs — their users will be targeted
    - **status**: Optional status to filter users (e.g., "expired", "active"), Empty means no filtering
    - **group_ids**: Optional list of group IDs to filter users by their group membership
    - **expire_after**: Optional UTC datetime to filter users whose expire date is on or after this date
    - **expire_before**: Optional UTC datetime to filter users whose expire date is on or before this date
    """
    return await user_operator.bulk_modify_expire(db, bulk_model, admin)


@router.post(
    "s/bulk/data_limit", summary="Bulk sum/sub to data limit of users", response_description="Success confirmation"
)
async def bulk_modify_users_datalimit(
    bulk_model: BulkUser,
    db: AsyncSession = Depends(get_db),
    admin: AdminDetails = Depends(require_scope_all("users", "update")),
):
    """
    Bulk modify users' data limit based on the provided criteria.

    - **amount**: amount to adjust the user's quota (positive to increase, negative to decrease) required
    - **user_ids**: Optional list of user IDs to modify
    - **admins**: Optional list of admin IDs — their users will be targeted
    - **status**: Optional status to filter users (e.g., "expired", "active"), Empty means no filtering
    - **group_ids**: Optional list of group IDs to filter users by their group membership
    - **expire_after**: Optional UTC datetime to filter users whose expire date is on or after this date
    - **expire_before**: Optional UTC datetime to filter users whose expire date is on or before this date
    """
    return await user_operator.bulk_modify_datalimit(db, bulk_model, admin)


@router.post(
    "s/bulk/proxy_settings", summary="Bulk modify users proxy settings", response_description="Success confirmation"
)
async def bulk_modify_users_proxy_settings(
    bulk_model: BulkUsersProxy,
    db: AsyncSession = Depends(get_db),
    _: AdminDetails = Depends(require_scope_all("users", "update")),
):
    return await user_operator.bulk_modify_proxy_settings(db, bulk_model)

from fastapi import Response as CounterResponse
from app.personal_subscription import require_feature as require_counter_license

@router.get("/{user_id}/connection-counts", dependencies=[Depends(require_counter_license)])
async def connection_counts(user_id: int, response: CounterResponse, db: AsyncSession = Depends(get_db),
                            admin: AdminDetails = Depends(require_permission("users", "read"))):
    from app.operation.user import _has_permission
    from app.db.crud.hwid import get_user_hwid_count
    from .node import node_operator
    import ipaddress
    response.headers["Cache-Control"] = "private, no-store"
    user = await user_operator.get_validated_user_by_id(db,user_id,admin,load_usage_logs=False,join_groups=True,load_lifetime_used_traffic=False)
    devices = await get_user_hwid_count(db,user_id) if _has_permission(admin,"hwids","read") else None
    recent_devices = None
    if devices == 0:
        from datetime import UTC, datetime, timedelta
        from sqlalchemy import text
        recent_devices = await db.scalar(text("""
            SELECT COUNT(DISTINCT TRIM(hwid)) FROM user_subscription_updates
            WHERE user_id = :uid AND created_at >= :since
              AND LOWER(TRIM(hwid)) NOT IN ('', 'unknown', 'none', 'null', 'undefined', '0', '-')
        """), {"uid": user_id, "since": datetime.now(UTC).replace(tzinfo=None) - timedelta(days=30)})
    partial = False
    ip_state = "denied"
    count = None
    if _has_permission(admin,"nodes","stats"):
        import asyncio
        from fastapi import HTTPException
        try:
            async with asyncio.timeout(5):
                result = await node_operator.get_user_ip_list_all_nodes(db=db,user_id=user_id,observe=True)
        except (HTTPException, RuntimeError, OSError) as error:
            return {"ips":None,"devices":devices,"recent_devices":recent_devices,"ip_state":"timeout" if isinstance(error,TimeoutError) else "error"}
        unique = set()
        complete = bool(result.nodes)
        for row in result.nodes.values():
            if row is None:
                complete = False
                continue
            for key,connections in row.ips.items():
                if connections <= 0:
                    continue
                value = key.strip()
                if value.startswith(("tcp:", "udp:")):
                    value = value[4:].removeprefix("//")
                if value.startswith("[") and "]" in value:
                    value = value[1:value.index("]")]
                elif value.count(":")==1 and value.rsplit(":",1)[1].isdigit():
                    value = value.rsplit(":",1)[0]
                try:
                    addr = ipaddress.ip_address(value)
                except ValueError:
                    complete = False
                    continue
                unique.add(getattr(addr,"ipv4_mapped",None) or addr)

        from datetime import UTC, datetime
        from fastapi import HTTPException
        import asyncio
        recent = user.online_at and (datetime.now(UTC)-user.online_at.replace(tzinfo=UTC)).total_seconds() <= 120
        count = len(unique) if unique or complete else None
        partial = not complete
        observed = getattr(result, "recent_count", None)
        if observed and len(unique) < observed:
            return {"ips": observed, "devices": devices, "recent_devices":recent_devices,
                    "partial": True, "ip_state":"observed"}
        if not unique and recent:

            positives = []
            missing = len(result.nodes)
            deadline = asyncio.get_running_loop().time() + 4
            for nid in result.nodes:
                remaining = deadline - asyncio.get_running_loop().time()
                if remaining <= 0:
                    break
                try:
                    async with asyncio.timeout(min(remaining, 1.25)):
                        stats = await node_operator.get_user_online_stats_by_node(db, nid, user_id)
                    value = stats.get(nid, stats.get(str(nid)))
                    if type(value) is int and value >= 0:
                        missing -= 1
                        if value:
                            positives.append(value)
                except (HTTPException, RuntimeError, OSError):
                    continue

            partial = bool(missing or len(positives) > 1)
            count = max(positives, default=0 if result.nodes and not missing else None)
        ip_state = "ok" if count is not None else ("missing" if result.nodes else "empty")
    return {"ips":count,"devices":devices,"ip_state":ip_state,"partial":partial,"recent_devices":recent_devices}

import hashlib as _mh, secrets as _ms, json as _mj, os as _mo
from pathlib import Path as _MP
from fastapi import HTTPException as _ME
from pydantic import BaseModel as _MB, Field as _MF
from .authentication import get_current_session as _mobile_admin
from app.db.models import User as _MobileUser
from app.utils.jwt import create_subscription_token as _mobile_token

class MobileIssue(_MB):
    username:str=_MF(min_length=1,max_length=128)
    revoke:bool=False

class MobileLogin(_MB):
    username:str=_MF(min_length=1,max_length=128)
    password:str=_MF(min_length=30,max_length=80)
    hwid:str=_MF(pattern=r'^[a-f0-9]{16,64}$')

def _mobile_path(name):
    return _MP('/var/lib/pasarguard/mobile-users')/_mh.sha256(name.encode()).hexdigest()

from contextlib import contextmanager as _mobile_context

@_mobile_context
def _mobile_lock(p):
    import fcntl
    p.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with (p.parent/('.lock-'+p.name[:2])).open('ab') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        yield

def _mobile_store(p,record):
    tmp=p.with_suffix('.'+_ms.token_hex(12))
    try:
        with _mo.fdopen(_mo.open(tmp,_mo.O_CREAT|_mo.O_EXCL|_mo.O_WRONLY,0o600),'w') as stream:
            _mj.dump(record,stream)
        tmp.replace(p)
    finally:
        tmp.unlink(missing_ok=True)

def _mobile_record(p,digest):
    try:
        data=_mj.loads(p.read_text())
        if len(data) in (2,3) and _ms.compare_digest(data[1],digest):
            return data[0],data[2] if len(data)==3 else None
    except (FileNotFoundError,ValueError,TypeError,KeyError):
        pass
    raise _ME(401)

class _MobileSubscription(SubscriptionOperation):
    single=False
    def check_device(self,bound):
        if self.single and bound and not _ms.compare_digest(bound,self.device):
            raise _ME(403,'App password already linked to another device')

    async def validate_and_register_hwid(self,db,user_id,user_hwid_limit,role_hwid_settings,*args,**kwargs):
        effective=getattr(kwargs.get('user'),'effective_hwid_limit',None)
        self.single=(user_hwid_limit if user_hwid_limit is not None else effective)==1
        self.check_device(self.bound)
        return await super().validate_and_register_hwid(db,user_id,user_hwid_limit,role_hwid_settings,*args,**kwargs)

@router.post('/mobile/credentials')
async def mobile_issue(body:MobileIssue,db:AsyncSession=Depends(get_db),admin=Depends(_mobile_admin)):
    from fastapi.responses import JSONResponse
    from urllib.parse import urlsplit
    if not admin.is_owner:raise _ME(403)
    p=_mobile_path(body.username)
    if body.revoke:
        with _mobile_lock(p):p.unlink(missing_ok=True)
        return {'revoked':True}
    await require_counter_license()
    u=await user_operator.get_user(db=db,username=body.username,admin=admin)
    if u.username!=body.username:raise _ME(404)
    sub=u.subscription_url.strip()
    try:
        parts=urlsplit(sub)
        valid=parts.scheme=='https' and parts.hostname and '@' not in parts.netloc and chr(92) not in sub and parts.port!=0 and parts.path.strip('/') and not any(ch.isspace() for ch in sub)
        _=parts.port
    except ValueError:
        valid=False
    if not valid:raise _ME(409,'subscription_origin_missing')
    p.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    password=_ms.token_urlsafe(27)
    with _mobile_lock(p):
        _mobile_store(p,[u.id,_mh.sha256(password.encode()).hexdigest()])
    return JSONResponse({'username':u.username,'password':password,'active':getattr(u.status,'value',u.status)=='active','subscription_url':'https://'+parts.netloc},headers={'Cache-Control':'private, no-store'})

@router.post('/mobile/login')
async def mobile_login(body:MobileLogin,request:Request,db:AsyncSession=Depends(get_db)):
    p=_mobile_path(body.username)
    digest=_mh.sha256(body.password.encode()).hexdigest()
    uid,bound=_mobile_record(p,digest)
    await require_counter_license()
    u=await db.get(_MobileUser,uid)
    if not u or u.username!=body.username or getattr(u.status,'value',u.status)!='active':raise _ME(403)
    op=_MobileSubscription(operator_type=OperatorType.API)
    op.device=_mh.sha256((digest+':'+body.hwid).encode()).hexdigest()
    op.bound=bound
    result=await op.user_subscription_with_client_type(db,token=await _mobile_token(uid),client_type=ConfigFormat.xray,x_hwid=body.hwid,x_device_os='Android',include_mobile_title=True)
    if result.status_code==200 and result.body:
        with _mobile_lock(p):
            current,saved=_mobile_record(p,digest)
            if current!=uid:raise _ME(401)
            op.check_device(saved)
            if op.single and not saved:
                _mobile_store(p,[uid,digest,op.device])
    if result.status_code==200 and result.body and request.headers.get("X-FARS-Branding")=="1":
        import base64
        from fastapi.responses import JSONResponse
        from app.app_brand import effective_brand
        brand=await effective_brand(u.admin_id)
        return JSONResponse({"version":1,"app_name":brand.name,"app_icon":brand.icon,
                             "profile_title":result.headers.get("X-FARS-Profile-Title",""),
                             "config_base64":base64.b64encode(result.body).decode()},
                            headers={"Cache-Control":"private, no-store","Vary":"X-FARS-Branding"})
    result.headers['Cache-Control']='no-store'
    return result

@router.get('/mobile/access/{username}')
async def mobile_access(username:str,db:AsyncSession=Depends(get_db),admin=Depends(_mobile_admin)):
    from fastapi.responses import JSONResponse
    if not admin.is_owner:raise _ME(403)
    await require_counter_license()
    u=await user_operator.get_user(db=db,username=username,admin=admin)
    if u.username!=username:raise _ME(404)
    try:linked=_mj.loads(_mobile_path(username).read_text())[0]==u.id
    except FileNotFoundError:linked=False
    return JSONResponse({'linked':linked,'active':linked and getattr(u.status,'value',u.status)=='active'},headers={'Cache-Control':'no-store'})

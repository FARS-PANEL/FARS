from fastapi import APIRouter

from . import (
    domain_home,
    sales_bot,
    premium,
    admin,
    admin_role,
    api_key,
    client_template,
    core,
    group,
    home,
    host,
    hwid,
    node,
    passkey,
    settings,
    setup,
    subscription,
    system,
    terminal,
    user,
    user_template,
)

from . import assistant

api_router = APIRouter()

from . import studio, personal, suite, traffic, my_domains

routers = [
    personal.router,
    my_domains.router,
    suite.router,
    suite.display,
    traffic.router,
    domain_home.router,
    sales_bot.router,
    studio.router,
    assistant.router,
    premium.router,
    home.router,
    admin.router,
    api_key.router,
    admin_role.router,
    setup.router,
    system.router,
    terminal.router,
    settings.router,
    group.router,
    core.router,
    client_template.router,
    host.router,
    node.router,
    user.router,
    subscription.router,
    user_template.router,
    hwid.router,
    passkey.router,
]

for router in routers:
    api_router.include_router(router)

__all__ = ["api_router"]

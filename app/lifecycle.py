import asyncio
import inspect
from contextlib import asynccontextmanager

startup_functions = []
shutdown_functions = []


def on_startup(func):
    if func not in startup_functions:
        startup_functions.append(func)
    return func


def on_shutdown(func):
    if func not in shutdown_functions:
        shutdown_functions.append(func)
    return func


def _accepts_app(func) -> bool:
    try:
        return "app" in inspect.signature(func).parameters
    except TypeError, ValueError:
        return False


async def _invoke(func, app):
    if not callable(func):
        return
    accepts_app = _accepts_app(func)
    if asyncio.iscoroutinefunction(func):
        if accepts_app:
            await func(app=app)
        else:
            await func()
    else:
        if accepts_app:
            func(app=app)
        else:
            func()


@asynccontextmanager
async def lifespan(app):
    for func in startup_functions:
        await _invoke(func, app)
    async def premium_lease():
        import providers142 as provider
        import vpn142
        from app.personal_subscription import premium_active
        while True:
            try:
                if any(provider.installed(k) and vpn142.wanted(k) for k in provider.SERVICES):
                    if await premium_active():vpn142.LEASE.touch(mode=0o600)
                    else:vpn142.LEASE.unlink(missing_ok=True)
            except Exception:
                pass
            await asyncio.sleep(10)
    from app.routers.studio import scheduler
    maintenance=asyncio.create_task(scheduler())
    refresh=asyncio.create_task(premium_lease())
    try:
        yield
    finally:
        maintenance.cancel()
        refresh.cancel()
        await asyncio.gather(maintenance,refresh,return_exceptions=True)

    for func in shutdown_functions:
        await _invoke(func, app)

from starlette.concurrency import run_in_threadpool
from .domain_home import homepage
from fastapi import APIRouter, Request, status
from fastapi.responses import HTMLResponse, RedirectResponse

from app.templates import render_template
from config import dashboard_settings, template_settings

DASHBOARD_ROUTE = dashboard_settings.path.rstrip("/")
router = APIRouter()


@router.get("/", response_class=HTMLResponse)
async def base(request: Request):
    page = await run_in_threadpool(homepage, request)
    if page is not None:
        return page
    if DASHBOARD_ROUTE and dashboard_settings.matches_host(request.headers.get("host", "")):
        return RedirectResponse(dashboard_settings.public_url, status_code=302, headers={"Cache-Control": "no-store"})
    return render_template(template_settings.home_page_template)


@router.get("/health", response_model=dict, status_code=status.HTTP_200_OK)
async def health():
    return {"status": "ok"}

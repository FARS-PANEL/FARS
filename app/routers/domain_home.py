"""Public, static information pages. One owner-edited page per exact domain."""
import fcntl
import json
import secrets
import os
import re
import tempfile
from html import escape
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field, field_validator

from .authentication import get_current_session


def domain(value):
    name = value.lower().rstrip(".")
    if len(name) > 253 or not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}", name):
        raise ValueError("Invalid domain")
    return name


class Page(BaseModel):
    host: str = Field(max_length=254)
    title: str = Field(max_length=90)
    body: str = Field(max_length=1200)
    design: int | None = Field(default=None, ge=1, le=1000)
    automatic: bool = False
    _host = field_validator("host")(domain)

    @field_validator("title", "body")
    @classmethod
    def clean(cls, text):
        if not text.strip():
            raise ValueError("Empty content")
        return text.strip()


async def owner(admin=Depends(get_current_session)):
    if not admin.is_owner:
        raise HTTPException(403)


router = APIRouter(prefix="/api/domain-home", dependencies=[Depends(owner)])


def storage():
    mounts = {row.split()[4] for row in Path("/proc/self/mountinfo").read_text().splitlines()}
    for root in ("/var/lib/fars-panel", "/var/lib/pasarguard"):
        if root in mounts:
            return Path(root) / "domain-pages.json"
    return Path("/var/lib/fars-panel/domain-pages.json")


STORE = storage()


def pages():
    try:
        return json.loads(STORE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}


@router.get("")
def listing():
    return pages()


def choose(page, data):
    current = data.get(page.host, {}).get("design")
    taken = {v["design"] for k, v in data.items() if k != page.host}
    design = page.design
    if page.automatic and current:
        design = current
    elif design in taken and not page.automatic:
        raise HTTPException(409, "Design already assigned")
    elif not design or design in taken:
        available = [n for n in range(1, 1001) if n not in taken]
        if not available:
            raise HTTPException(409, "No free designs")
        design = current or secrets.choice(available)
    return page.model_copy(update={"design": design})


def change(host, page):
    STORE.parent.mkdir(parents=True, exist_ok=True)
    with STORE.with_suffix(".lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        data = pages()
        if page:
            data[host] = choose(page, data).model_dump(exclude={"automatic"})
        else:
            data.pop(host, None)
        with tempfile.NamedTemporaryFile("w", dir=STORE.parent, delete=False) as out:
            json.dump(data, out)
            out.flush()
            os.fsync(out.fileno())
        os.replace(out.name, STORE)
    return data


@router.put("")
def publish(page: Page):
    return change(page.host, page)


@router.delete("")
def remove(host: str):
    try:
        return change(domain(host), None)
    except ValueError:
        raise HTTPException(422, "Invalid domain")


PALETTES = [
    "09162d e6f0ff 6ae5d4", "fff4e3 401d24 bf4132", "14102d f1eaff b493ff",
    "e5f7ec 103630 017268", "2c1622 ffeacb ff9168", "f7f6fe 20254b 424cc7",
    "1c2731 fdf6ea f4ba50", "f9ecef 421833 aa2464", "0e2d29 e4fff4 9ae879",
    "eef5ff 102c43 007593",
]
LAYOUTS = [
    "text-align:center", "flex-direction:column-reverse", "border-inline-start:6px solid;padding:5vw",
    "border:1px solid;border-radius:32px;padding:5vw;text-align:center", "flex-direction:row",
    "flex-direction:row-reverse", "border-block:3px double;padding:4vw", "text-align:end;flex-direction:column-reverse",
    "background:color-mix(in srgb,currentColor 7%,transparent);padding:5vw;border-radius:0 70px",
    "text-align:center;border:2px dashed;border-radius:70px 0;padding:5vw;flex-direction:column-reverse",
]


def render(page):
    n = page.design - 1
    bg, fg, ink = PALETTES[n // 10 % 10].split()
    layout = LAYOUTS[n // 100]
    petals = 3 + n % 10
    art = "".join(f'<ellipse cx="100" cy="61" rx="{26-i%3*3}" ry="51" transform="rotate({360*i/petals} 100 100)"/>' for i in range(petals))
    title = escape(page.title)
    lang = "fa" if re.search("[\u0600-\u06ff]", title+page.body) else "en"
    return f"""<!doctype html><html lang="{lang}" dir="{'rtl' if lang=='fa' else 'ltr'}"><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>{title}</title>
<style>*{{box-sizing:border-box}}body{{margin:0;padding:7vw;display:grid;place-items:center;min-height:100svh;
background:radial-gradient(circle at 85% 0,#{ink}26,transparent 58%),#{bg};color:#{fg};font:18px/1.95 system-ui}}
main{{display:flex;flex-direction:column;align-items:center;gap:32px;width:min(100%,950px);min-width:0;{layout}}}
svg{{width:min(37vw,240px);flex:none;color:#{ink}}}section{{min-width:0;overflow-wrap:anywhere;width:100%}}
h1{{font-size:clamp(28px,5vw,60px);line-height:1.45;margin:14px 0}}p{{white-space:pre-wrap;margin:0}}
bdi{{font:600 16px monospace;color:#{ink}}}@media(max-width:640px){{main{{flex-wrap:wrap;justify-content:center}}}}
</style><main><svg viewBox="0 0 200 200" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true">{art}</svg>
<section><bdi dir="ltr">{escape(page.host)}</bdi><h1 dir="auto">{title}</h1><p dir="auto">{escape(page.body)}</p></section></main></html>"""


@router.post("/preview", response_class=HTMLResponse)
def preview(page: Page):
    return render(choose(page, pages()))


def homepage(request: Request):
    try:
        host = domain(request.url.hostname or "")
        data = pages().get(host)
        if data:
            return HTMLResponse(render(Page(**data)), headers={"Cache-Control": "no-store",
                "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"})
    except (ValueError, OSError):
        return None

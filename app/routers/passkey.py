import json
import secrets
from datetime import UTC, datetime, timedelta
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from webauthn import (
    generate_authentication_options,
    generate_registration_options,
    verify_authentication_response,
    verify_registration_response,
)
from webauthn.helpers import options_to_json
from webauthn.helpers.structs import (
    AuthenticatorSelectionCriteria,
    PublicKeyCredentialDescriptor,
    ResidentKeyRequirement,
    UserVerificationRequirement,
)

from app.db import AsyncSession, get_db
from app.db.models import Admin, AdminPasskey, AdminStatus, PasskeyChallenge
from app.models.admin import AdminDetails, Token, admin_access_expired
from app.operation import OperatorType
from app.operation.admin import AdminOperation
from app.operation.permissions import PermissionDenied, enforce_permission
from app.utils.jwt import create_admin_token

from .authentication import get_current, get_current_session

from app.personal_subscription import require_feature
router = APIRouter(dependencies=[Depends(require_feature)],tags=["Passkeys"], prefix="/api/admin/passkey")


class PasskeyOptionsRequest(BaseModel):
    username: str | None = Field(default=None, max_length=128)


class PasskeyRegistrationRequest(BaseModel):
    credential: dict
    name: str = Field(default="This device", max_length=128)


class PasskeyInfo(BaseModel):
    id: int
    name: str


class PasskeyAuthenticationRequest(BaseModel):
    username: str | None = Field(default=None, max_length=128)
    credential: dict


@router.get("", response_model=list[PasskeyInfo])
async def list_passkeys(admin: AdminDetails = Depends(get_current), db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(select(AdminPasskey).where(AdminPasskey.admin_id == admin.id).order_by(AdminPasskey.id))
    ).scalars().all()
    return [{"id": row.id, "name": row.name} for row in rows]


async def _authorize_target_admin(target_id: int, current_admin: AdminDetails, db: AsyncSession) -> Admin:
    target = (await db.execute(select(Admin).where(Admin.id == target_id))).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="Admin not found")



    if current_admin.id != target_id:
        await AdminOperation(OperatorType.API)._ensure_owner_target_access(target, current_admin)
        try:
            enforce_permission(current_admin, "admins", "passkeys")
        except PermissionDenied as exc:
            raise HTTPException(status_code=403, detail=str(exc)) from exc
    return target


@router.get("/admins/{admin_id}", response_model=list[PasskeyInfo])
async def list_admin_passkeys(
    admin_id: int,
    current_admin: AdminDetails = Depends(get_current),
    db: AsyncSession = Depends(get_db),
):
    target = await _authorize_target_admin(admin_id, current_admin, db)
    rows = (
        await db.execute(select(AdminPasskey).where(AdminPasskey.admin_id == target.id).order_by(AdminPasskey.id))
    ).scalars().all()
    return [{"id": row.id, "name": row.name} for row in rows]


@router.delete("/admins/{admin_id}/{passkey_id}")
async def delete_admin_passkey(
    admin_id: int,
    passkey_id: int,
    current_admin: AdminDetails = Depends(get_current),
    db: AsyncSession = Depends(get_db),
):
    target = await _authorize_target_admin(admin_id, current_admin, db)
    passkey = (
        await db.execute(select(AdminPasskey).where(AdminPasskey.id == passkey_id, AdminPasskey.admin_id == target.id))
    ).scalar_one_or_none()
    if passkey is None:
        raise HTTPException(status_code=404, detail="Passkey not found")
    await db.delete(passkey)
    await db.commit()
    return {"ok": True}


@router.delete("/{passkey_id}")
async def delete_passkey(passkey_id: int, admin: AdminDetails = Depends(get_current), db: AsyncSession = Depends(get_db)):
    passkey = (
        await db.execute(select(AdminPasskey).where(AdminPasskey.id == passkey_id, AdminPasskey.admin_id == admin.id))
    ).scalar_one_or_none()
    if passkey is None:
        raise HTTPException(status_code=404, detail="Passkey not found")
    await db.delete(passkey)
    await db.commit()
    return {"ok": True}


import asyncio
import base64
from app.utils.device_sessions import _run
from app.utils.request import get_client_ip
from app import notification
from app.my_domains import check_panel

def _setting(db,now,aid,enabled):
    db.execute('CREATE TABLE IF NOT EXISTS passkey_settings (aid INTEGER PRIMARY KEY, enabled INTEGER NOT NULL)')
    if enabled is not None:
        db.execute('INSERT OR REPLACE INTO passkey_settings VALUES (?,?)',(aid,int(enabled)))
    item=db.execute('SELECT enabled FROM passkey_settings WHERE aid=?',(aid,)).fetchone()
    return bool(item[0]) if item else True

async def _enabled(aid,enabled=None):
    if not aid:raise HTTPException(403,"Database account required")
    return await asyncio.to_thread(_run,_setting,aid,enabled)

@router.post("/preferences")
async def preferences(body:dict,admin:AdminDetails=Depends(get_current_session)):
    if body and (set(body)!={'enabled'} or type(body['enabled']) is not bool):
        raise HTTPException(400,"Invalid preference")
    return {"enabled":await _enabled(admin.id,body.get('enabled'))}

def _client_challenge(credential):
    try:
        data=json.loads(base64.urlsafe_b64decode(credential["response"]["clientDataJSON"]+"=="))
        if data.get("crossOrigin"):raise ValueError()
        challenge=base64.urlsafe_b64decode(data["challenge"]+"==")
        if len(challenge)!=32:raise ValueError()
        return challenge
    except (TypeError,KeyError,AttributeError,ValueError):
        raise HTTPException(400,"Invalid client data")

def _rp_config(request):
    from config import auth_settings
    origin=request.headers.get("origin","").rstrip("/")
    cfg=auth_settings.passkey_origin.strip().rstrip("/")
    try:
        parsed=urlsplit(origin)
        host=parsed.hostname
        if not host or parsed.scheme!="https" or parsed.path or parsed.username or parsed.query or parsed.fragment:
            raise ValueError()
        if cfg:
            if origin!=cfg:raise ValueError()
        elif host!=request.url.hostname or (parsed.port or 443)!=(request.url.port or 443):
            raise ValueError()
        rp=auth_settings.passkey_rp_id.strip().lower() or host
        if rp!=host and not (cfg and host.endswith("."+rp)):raise ValueError()
    except ValueError:
        raise HTTPException(403,"Check HTTPS origin and PASSKEY_ORIGIN")
    return rp,origin

async def _save_challenge(db: AsyncSession, challenge: bytes, kind: str, admin_id: int | None) -> None:
    await db.execute(delete(PasskeyChallenge).where(PasskeyChallenge.expires_at < datetime.now(UTC)))
    db.add(
        PasskeyChallenge(
            challenge=challenge,
            admin_id=admin_id,
            kind=kind,
            expires_at=datetime.now(UTC) + timedelta(minutes=2),
        )
    )
    await db.commit()


async def _consume_challenge(db: AsyncSession, challenge: bytes, kind: str, admin_id: int | None) -> None:

    result = await db.execute(
        delete(PasskeyChallenge).where(
            PasskeyChallenge.challenge == challenge,
            PasskeyChallenge.kind == kind,
            PasskeyChallenge.admin_id == admin_id,
            PasskeyChallenge.expires_at >= datetime.now(UTC),
        )
    )
    if result.rowcount != 1:
        await db.rollback()
        raise HTTPException(status_code=400, detail="Passkey challenge is invalid or expired")
    await db.commit()


@router.post("/login/options")
async def passkey_login_options(body: PasskeyOptionsRequest, request: Request, db: AsyncSession = Depends(get_db)):
    username = body.username.strip() if body.username else None
    admin = None
    passkeys = []
    if username:
        admin = (await db.execute(select(Admin).where(Admin.username == username))).scalar_one_or_none()
        if admin is None or admin.status == AdminStatus.disabled or admin_access_expired(admin.expires_at):
            raise HTTPException(status_code=401, detail="Incorrect username or passkey")
        passkeys = (await db.execute(select(AdminPasskey).where(AdminPasskey.admin_id == admin.id))).scalars().all()
        if not passkeys:
            raise HTTPException(status_code=404, detail="No passkey is registered for this account")
    rp_id, _ = _rp_config(request)
    challenge = secrets.token_bytes(32)
    options = generate_authentication_options(
        rp_id=rp_id,
        challenge=challenge,
        allow_credentials=(
            [PublicKeyCredentialDescriptor(id=key.credential_id) for key in passkeys] if username else None
        ),
        user_verification=UserVerificationRequirement.REQUIRED,
    )


    await _save_challenge(db, challenge, "login", admin.id if admin else None)
    return json.loads(options_to_json(options))


@router.post("/login/verify", response_model=Token)
async def passkey_login_verify(body: PasskeyAuthenticationRequest, request: Request, db: AsyncSession = Depends(get_db)):
    username = body.username.strip() if body.username else None
    admin = None
    if username:
        admin = (await db.execute(select(Admin).where(Admin.username == username))).scalar_one_or_none()
        if admin is None or admin.status == AdminStatus.disabled or admin_access_expired(admin.expires_at):
            raise HTTPException(status_code=401, detail="Incorrect username or passkey")
    credential_id = _credential_id(body.credential)
    passkey_query = select(AdminPasskey).where(AdminPasskey.credential_id == credential_id)
    if admin is not None:
        passkey_query = passkey_query.where(AdminPasskey.admin_id == admin.id)
    passkey = (await db.execute(passkey_query)).scalar_one_or_none()
    if passkey is None:
        raise HTTPException(status_code=401, detail="Passkey is not registered for this account")
    if admin is None:
        admin = (await db.execute(select(Admin).where(Admin.id == passkey.admin_id))).scalar_one_or_none()
        if admin is None or admin.status == AdminStatus.disabled or admin_access_expired(admin.expires_at):
            raise HTTPException(status_code=401, detail="Incorrect username or passkey")
    check_panel(admin.id)
    if not await _enabled(admin.id):raise HTTPException(403,"Passkey login disabled")
    challenge_bytes = _client_challenge(body.credential)
    await _consume_challenge(db, challenge_bytes, "login", admin.id if username else None)
    rp_id, origin = _rp_config(request)
    try:
        verified = verify_authentication_response(
            credential=body.credential,
            expected_challenge=challenge_bytes,
            expected_rp_id=rp_id,
            expected_origin=origin,
            require_user_verification=True,
            credential_public_key=passkey.public_key,
            credential_current_sign_count=passkey.sign_count,
        )
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Passkey verification failed") from exc
    passkey.sign_count = verified.new_sign_count
    await db.commit()
    asyncio.create_task(notification.admin_login(admin.username,"",get_client_ip(request),True))
    return Token(access_token=await create_admin_token(admin.id, admin.username, admin.hashed_password,request=request))


@router.post("/register/options")
async def passkey_register_options(
    request: Request, admin: AdminDetails = Depends(get_current_session), db: AsyncSession = Depends(get_db)
):
    db_admin = (await db.execute(select(Admin).where(Admin.id == admin.id))).scalar_one_or_none()
    if db_admin is None:
        raise HTTPException(status_code=400, detail="Passkeys are unavailable for this account")
    rp_id, _ = _rp_config(request)
    existing = (await db.execute(select(AdminPasskey).where(AdminPasskey.admin_id == db_admin.id))).scalars().all()
    challenge = secrets.token_bytes(32)
    options = generate_registration_options(
        rp_id=rp_id,
        rp_name="FARS PANEL",
        user_name=db_admin.username,
        user_id=str(db_admin.id).encode(),
        user_display_name=db_admin.username,
        challenge=challenge,
        authenticator_selection=AuthenticatorSelectionCriteria(
            resident_key=ResidentKeyRequirement.REQUIRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
        exclude_credentials=[PublicKeyCredentialDescriptor(id=key.credential_id) for key in existing],
    )
    await _save_challenge(db, challenge, "register", db_admin.id)
    return json.loads(options_to_json(options))


@router.post("/register/verify")
async def passkey_register_verify(
    body: PasskeyRegistrationRequest,
    request: Request,
    admin: AdminDetails = Depends(get_current_session),
    db: AsyncSession = Depends(get_db),
):
    db_admin = (await db.execute(select(Admin).where(Admin.id == admin.id))).scalar_one_or_none()
    if db_admin is None:
        raise HTTPException(status_code=400, detail="Passkeys are unavailable for this account")
    challenge = _client_challenge(body.credential)
    await _consume_challenge(db, challenge, "register", db_admin.id)
    rp_id, origin = _rp_config(request)
    try:
        verified = verify_registration_response(
            credential=body.credential,
            expected_challenge=challenge,
            expected_rp_id=rp_id,
            expected_origin=origin,
            require_user_verification=True,
        )
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Passkey registration failed") from exc
    db.add(AdminPasskey(admin_id=db_admin.id, credential_id=verified.credential_id, public_key=verified.credential_public_key, sign_count=verified.sign_count, name=body.name.strip() or "This device"))
    from sqlalchemy.exc import IntegrityError
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(409,"Key already registered")
    return {"ok": True}


@router.post("/admins/{admin_id}/register/options")
async def admin_passkey_register_options(
    admin_id: int,
    request: Request,
    current_admin: AdminDetails = Depends(get_current_session),
    db: AsyncSession = Depends(get_db),
):
    target = await _authorize_target_admin(admin_id, current_admin, db)
    if current_admin.id != target.id:
        raise HTTPException(status_code=403, detail="You can only register passkeys for your own account")
    target_details = AdminDetails(id=target.id, username=target.username, status=target.status)
    return await passkey_register_options(request=request, admin=target_details, db=db)


@router.post("/admins/{admin_id}/register/verify")
async def admin_passkey_register_verify(
    admin_id: int,
    body: PasskeyRegistrationRequest,
    request: Request,
    current_admin: AdminDetails = Depends(get_current_session),
    db: AsyncSession = Depends(get_db),
):
    target = await _authorize_target_admin(admin_id, current_admin, db)
    if current_admin.id != target.id:
        raise HTTPException(status_code=403, detail="You can only register passkeys for your own account")
    target_details = AdminDetails(id=target.id, username=target.username, status=target.status)
    return await passkey_register_verify(body=body, request=request, admin=target_details, db=db)


def _credential_id(credential: dict) -> bytes:
    import base64
    try:
        return base64.urlsafe_b64decode(credential["rawId"] + "==")
    except (TypeError,KeyError, ValueError):
        raise HTTPException(status_code=400, detail="Invalid passkey credential")

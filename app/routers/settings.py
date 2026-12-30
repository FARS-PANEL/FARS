from fastapi import APIRouter, Depends

from app.db import AsyncSession, get_db
from app.models.settings import General, SettingsSchema
from app.operation import OperatorType
from app.operation.settings import SettingsOperation
from app.utils import responses

from .authentication import require_permission

settings_operator = SettingsOperation(operator_type=OperatorType.API)
router = APIRouter(tags=["Settings"], prefix="/api/settings", responses={401: responses._401, 403: responses._403})


@router.get("", response_model=SettingsSchema)
async def get_settings(db: AsyncSession = Depends(get_db), _=Depends(require_permission("settings", "read"))):
    return await settings_operator.get_settings(db)


@router.get("/general", response_model=General)
async def get_general_settings(
    db: AsyncSession = Depends(get_db), _=Depends(require_permission("settings", "read_general"))
):
    return await settings_operator.get_general_settings(db)


@router.put("", response_model=SettingsSchema)
async def modify_settings(
    modify: SettingsSchema, db: AsyncSession = Depends(get_db), _=Depends(require_permission("settings", "update"))
):
    from app import history as audit
    saved = await audit.capture_preferences(db) if modify.subscription else None
    result = await settings_operator.modify_settings(db, modify)
    if saved:
        await audit.record("settings",_,saved,await audit.capture_preferences(db))
    return result

import asyncio
from fastapi import Response
from app.app_brand import Branding,read_brand,write_brand

@router.get("/app-branding")
async def get_default_brand(response:Response,_=Depends(require_permission("settings","read"))):
    response.headers["Cache-Control"]="private, no-store"
    return await asyncio.to_thread(read_brand,None)

@router.put("/app-branding")
async def put_default_brand(value:Branding,_=Depends(require_permission("settings","update"))):
    await asyncio.to_thread(write_brand,None,value)
    return value

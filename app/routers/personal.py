import asyncio
from fastapi import APIRouter,Depends,HTTPException,Response
from app.personal_subscription import Preferences,read,save,granted,premium_active
from .authentication import get_current_session

router=APIRouter(prefix="/api/my-subscription",tags=["My Subscription"])

async def identity(admin=Depends(get_current_session)):
    if admin.id is None or admin.custom_api_key_id is not None:
        raise HTTPException(403)
    return admin

async def allowed(admin):
    return (admin.is_owner or granted(admin.id)) and await premium_active()

@router.get("")
async def get_settings(response:Response,admin=Depends(identity)):
    response.headers["Cache-Control"]="private, no-store"
    premium=await premium_active()
    enabled=premium and (admin.is_owner or granted(admin.id))
    return {"premium":premium,"subscription":enabled,"settings":await asyncio.to_thread(read,admin.id) if enabled else None,"hosts":bool(admin.is_owner or admin.can_rename_configs)}

@router.put("")
async def set_settings(prefs:Preferences,admin=Depends(identity)):
    if not await allowed(admin):
        raise HTTPException(403,"My Subscription requires permission and Premium")
    await asyncio.to_thread(save,admin.id,prefs)
    return prefs

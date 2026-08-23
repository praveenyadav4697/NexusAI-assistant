"""User settings endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User
from app.services.settings_service import get_settings, update_settings
from app.api.v1.schemas.all import SettingsResponse, SettingsUpdateRequest

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("", response_model=SettingsResponse)
async def get_settings_endpoint(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    settings = await get_settings(db, current_user.id)
    return SettingsResponse.model_validate(settings)


@router.put("", response_model=SettingsResponse)
async def update_settings_endpoint(body: SettingsUpdateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    update_data = body.model_dump(exclude_unset=True)
    settings = await update_settings(db, current_user.id, **update_data)
    return SettingsResponse.model_validate(settings)

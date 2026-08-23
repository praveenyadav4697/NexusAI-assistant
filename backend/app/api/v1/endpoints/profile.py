"""User profile endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User
from app.services.settings_service import get_settings, update_settings
from app.api.v1.schemas.all import ProfileResponse, ProfileUpdateRequest

router = APIRouter(prefix="/profile", tags=["profile"])


@router.get("", response_model=ProfileResponse)
async def get_profile(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    settings = await get_settings(db, current_user.id)
    return ProfileResponse(
        id=current_user.id,
        email=current_user.email,
        name=current_user.name,
        plan=current_user.plan,
        timezone=settings.timezone,
        language=settings.default_language,
        created_at=current_user.created_at,
    )


@router.put("", response_model=ProfileResponse)
async def update_profile(body: ProfileUpdateRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    update_data = body.model_dump(exclude_unset=True)
    if "name" in update_data:
        current_user.name = update_data["name"]
    settings_updates = {k: v for k, v in update_data.items() if k in ("timezone", "language")}
    if settings_updates:
        if "language" in settings_updates:
            settings_updates["default_language"] = settings_updates.pop("language")
        await update_settings(db, current_user.id, **settings_updates)
    await db.flush()
    await db.refresh(current_user)
    settings = await get_settings(db, current_user.id)
    return ProfileResponse(
        id=current_user.id,
        email=current_user.email,
        name=current_user.name,
        plan=current_user.plan,
        timezone=settings.timezone,
        language=settings.default_language,
        created_at=current_user.created_at,
    )

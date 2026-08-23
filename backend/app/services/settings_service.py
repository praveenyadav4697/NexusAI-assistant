"""User settings service."""
from typing import Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import UserSettings


async def get_settings(db: AsyncSession, user_id) -> UserSettings:
    result = await db.execute(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )
    settings = result.scalar_one_or_none()
    if not settings:
        settings = UserSettings(user_id=user_id)
        db.add(settings)
        await db.flush()
        await db.refresh(settings)
    return settings


async def update_settings(db: AsyncSession, user_id, **updates) -> UserSettings:
    settings = await get_settings(db, user_id)
    for key, value in updates.items():
        if hasattr(settings, key):
            setattr(settings, key, value)
    await db.flush()
    await db.refresh(settings)
    return settings

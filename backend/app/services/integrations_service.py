"""Integration management service."""
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Integration


async def list_integrations(db: AsyncSession, user_id) -> List[Integration]:
    result = await db.execute(
        select(Integration).where(Integration.user_id == user_id).order_by(Integration.created_at.desc())
    )
    return list(result.scalars().all())


async def create_integration(db: AsyncSession, user_id, name: str, description: Optional[str], category: str, config: dict) -> Integration:
    integration = Integration(
        user_id=user_id,
        name=name,
        description=description,
        category=category,
        config=config,
        status="connected",
    )
    db.add(integration)
    await db.flush()
    await db.refresh(integration)
    return integration


async def get_integration(db: AsyncSession, user_id, integration_id) -> Optional[Integration]:
    result = await db.execute(
        select(Integration).where(Integration.id == integration_id, Integration.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def update_integration(db: AsyncSession, user_id, integration_id, **updates) -> Optional[Integration]:
    integration = await get_integration(db, user_id, integration_id)
    if not integration:
        return None
    for key, value in updates.items():
        if hasattr(integration, key):
            setattr(integration, key, value)
    await db.flush()
    await db.refresh(integration)
    return integration


async def delete_integration(db: AsyncSession, user_id, integration_id) -> bool:
    integration = await get_integration(db, user_id, integration_id)
    if not integration:
        return False
    await db.delete(integration)
    return True

"""Integration management endpoints."""
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User
from app.services.integrations_service import (
    list_integrations,
    create_integration,
    get_integration,
    update_integration,
    delete_integration,
)
from app.api.v1.schemas.all import (
    IntegrationCreate,
    IntegrationResponse,
    IntegrationDetailResponse,
)

router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("", response_model=list[IntegrationResponse])
async def list_integrations_endpoint(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    integrations = await list_integrations(db, current_user.id)
    return [
        IntegrationResponse(
            id=i.id,
            name=i.name,
            description=i.description,
            category=i.category,
            status=i.status,
            last_sync=i.last_sync,
            created_at=i.created_at,
            updated_at=i.updated_at,
        )
        for i in integrations
    ]


@router.post("", response_model=IntegrationDetailResponse, status_code=201)
async def create_integration_endpoint(body: IntegrationCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    integration = await create_integration(
        db,
        current_user.id,
        body.name,
        body.description,
        body.category,
        body.config,
    )
    return IntegrationDetailResponse(
        id=integration.id,
        name=integration.name,
        description=integration.description,
        category=integration.category,
        status=integration.status,
        last_sync=integration.last_sync,
        created_at=integration.created_at,
        updated_at=integration.updated_at,
        config=integration.config,
    )


@router.get("/{integration_id}", response_model=IntegrationDetailResponse)
async def get_integration_endpoint(integration_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    integration = await get_integration(db, current_user.id, integration_id)
    if not integration:
        raise NotFoundError("Integration not found")
    return IntegrationDetailResponse(
        id=integration.id,
        name=integration.name,
        description=integration.description,
        category=integration.category,
        status=integration.status,
        last_sync=integration.last_sync,
        created_at=integration.created_at,
        updated_at=integration.updated_at,
        config=integration.config,
    )


@router.put("/{integration_id}", response_model=IntegrationDetailResponse)
async def update_integration_endpoint(integration_id: uuid.UUID, body: dict, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    integration = await update_integration(db, current_user.id, integration_id, **body)
    if not integration:
        raise NotFoundError("Integration not found")
    return IntegrationDetailResponse(
        id=integration.id,
        name=integration.name,
        description=integration.description,
        category=integration.category,
        status=integration.status,
        last_sync=integration.last_sync,
        created_at=integration.created_at,
        updated_at=integration.updated_at,
        config=integration.config,
    )


@router.delete("/{integration_id}", status_code=204)
async def delete_integration_endpoint(integration_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    success = await delete_integration(db, current_user.id, integration_id)
    if not success:
        raise NotFoundError("Integration not found")


@router.post("/{integration_id}/sync")
async def sync_integration(integration_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    integration = await get_integration(db, current_user.id, integration_id)
    if not integration:
        raise NotFoundError("Integration not found")
    integration.status = "connected"
    integration.last_sync = datetime.utcnow()
    await db.commit()
    await db.refresh(integration)
    return IntegrationResponse(
        id=integration.id,
        name=integration.name,
        description=integration.description,
        category=integration.category,
        status=integration.status,
        last_sync=integration.last_sync,
        created_at=integration.created_at,
        updated_at=integration.updated_at,
    )

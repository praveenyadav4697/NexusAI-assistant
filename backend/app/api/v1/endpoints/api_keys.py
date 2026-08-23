"""API key management endpoints."""
import uuid
import secrets
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User
from app.services.api_key_service import (
    create_api_key, list_api_keys, delete_api_key, get_api_key_by_id,
    hash_key, encrypt_key, decrypt_key, mask_key
)
from app.api.v1.schemas.all import APIKeyCreate, APIKeyResponse, APIKeyDetailResponse

router = APIRouter(prefix="/api-keys", tags=["api-keys"])

KEY_MASK = "nxus_" + "•" * 22


@router.get("", response_model=list[APIKeyResponse])
async def list_api_keys_endpoint(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    keys = await list_api_keys(db, current_user.id)
    return [
        APIKeyResponse(
            id=k.id,
            name=k.name,
            provider=k.provider,
            is_active=k.is_active,
            last_used=k.last_used,
            created_at=k.created_at,
            key_masked=KEY_MASK,
        )
        for k in keys
    ]


@router.post("", response_model=APIKeyDetailResponse, status_code=201)
async def create_api_key_endpoint(body: APIKeyCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    generated_key = f"nxus_{secrets.token_urlsafe(16)}"
    key = await create_api_key(db, current_user.id, body.name, generated_key, body.provider)
    return APIKeyDetailResponse(
        id=key.id,
        name=key.name,
        provider=key.provider,
        is_active=key.is_active,
        last_used=key.last_used,
        created_at=key.created_at,
        key=generated_key,
    )


@router.delete("/{key_id}", status_code=204)
async def delete_api_key_endpoint(key_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    success = await delete_api_key(db, current_user.id, key_id)
    if not success:
        raise NotFoundError("API key not found")

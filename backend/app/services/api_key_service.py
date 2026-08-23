"""Secure API key management with encryption."""
import base64
import hashlib
import hmac
import secrets
from typing import List, Optional
from cryptography.fernet import Fernet
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import APIKey
from app.config import settings


_key_cache = None


def _get_encryption_key() -> bytes:
    global _key_cache
    if _key_cache is None:
        key = settings.SECRET_KEY.encode()
        digest = hashlib.sha256(key).digest()
        _key_cache = base64.urlsafe_b64encode(digest)
    return _key_cache


def encrypt_key(plain_key: str) -> str:
    f = Fernet(_get_encryption_key())
    return f.encrypt(plain_key.encode()).decode()


def decrypt_key(encrypted: str) -> str:
    f = Fernet(_get_encryption_key())
    return f.decrypt(encrypted.encode()).decode()


def hash_key(plain_key: str) -> str:
    return hashlib.sha256(plain_key.encode()).hexdigest()


async def create_api_key(db: AsyncSession, user_id, name: str, plain_key: str, provider: str) -> APIKey:
    key_hash = hash_key(plain_key)
    encrypted = encrypt_key(plain_key)
    api_key = APIKey(
        user_id=user_id,
        name=name,
        key_hash=key_hash,
        key_encrypted=encrypted,
        provider=provider,
    )
    db.add(api_key)
    await db.flush()
    await db.refresh(api_key)
    return api_key


def mask_key(plain_key: str) -> str:
    if len(plain_key) <= 8:
        return plain_key
    return plain_key[:4] + "••••••••" + plain_key[-4:]


async def get_api_key_by_id(db: AsyncSession, user_id, key_id) -> Optional[APIKey]:
    result = await db.execute(
        select(APIKey).where(APIKey.id == key_id, APIKey.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def list_api_keys(db: AsyncSession, user_id) -> List[APIKey]:
    result = await db.execute(
        select(APIKey).where(APIKey.user_id == user_id).order_by(APIKey.created_at.desc())
    )
    return list(result.scalars().all())


async def delete_api_key(db: AsyncSession, user_id, key_id) -> bool:
    key = await get_api_key_by_id(db, user_id, key_id)
    if not key:
        return False
    await db.delete(key)
    return True


async def get_user_api_keys_map(db: AsyncSession, user_id) -> dict:
    """Get a map of provider -> decrypted key for the user."""
    keys = await list_api_keys(db, user_id)
    key_map = {}
    for k in keys:
        if k.is_active:
            try:
                key_map[k.provider] = decrypt_key(k.key_encrypted)
            except Exception:
                continue
    return key_map

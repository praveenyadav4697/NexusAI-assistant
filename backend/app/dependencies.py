import redis.asyncio as redis
from fastapi import Depends, HTTPException
from fastapi import status as http_status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.db.session import get_db
from app.models import User

_redis_client = None


async def get_redis():
    global _redis_client
    if _redis_client is None:
        _redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _redis_client


async def get_default_user(db: AsyncSession = Depends(get_db)) -> User:
    """Provide the local workspace owner now that authentication is disabled."""
    user = (await db.execute(select(User).order_by(User.created_at))).scalars().first()
    if user:
        return user

    user = User(email="local@localhost", name="Local User")
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def check_rate_limit(user: User, r: redis.Redis) -> None:
    key = f"rate_limit:{user.id}"
    count = await r.incr(key)
    if count == 1:
        await r.expire(key, settings.RATE_LIMIT_WINDOW)
    if count > settings.RATE_LIMIT_REQUESTS:
        raise HTTPException(
            status_code=http_status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Try again later.",
        )

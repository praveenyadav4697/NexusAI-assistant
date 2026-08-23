"""Memory management endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError, ServiceUnavailableError
from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User, UsageLog
from app.memory.memory_manager import memory_manager
from app.api.v1.schemas.all import (
    AddMemoryRequest, MemoryFactResponse, MemorySearchRequest, UsageSummaryResponse
)

memory_router = APIRouter(prefix="/memory", tags=["memory"])
usage_router = APIRouter(prefix="/usage", tags=["usage"])


@memory_router.get("", response_model=list[MemoryFactResponse])
async def list_memory(current_user: User = Depends(get_default_user)):
    facts = memory_manager.list_facts(str(current_user.id))
    return [MemoryFactResponse(id=f["id"], fact=f["fact"], category=f["category"]) for f in facts]


@memory_router.post("", response_model=MemoryFactResponse, status_code=201)
async def add_memory(
    body: AddMemoryRequest,
    current_user: User = Depends(get_default_user),
):
    try:
        fact_id = await memory_manager.add_fact(str(current_user.id), body.fact, body.category)
        return MemoryFactResponse(id=fact_id, fact=body.fact, category=body.category)
    except Exception as e:
        error_text = str(e).lower()
        if "quota" in error_text or "insufficient_quota" in error_text:
            raise ServiceUnavailableError(
                "Memory storage is unavailable because the OpenAI account has reached its usage limit."
            )
        if "rate limit" in error_text or "rate_limit_exceeded" in error_text:
            raise ServiceUnavailableError(
                "Memory storage is temporarily rate-limited by OpenAI. Please try again shortly."
            )
        raise


@memory_router.delete("/{fact_id}", status_code=204)
async def delete_memory(fact_id: str, current_user: User = Depends(get_default_user)):
    success = memory_manager.delete_fact(str(current_user.id), fact_id)
    if not success:
        raise NotFoundError("Memory fact not found")


@memory_router.post("/search", response_model=list[MemoryFactResponse])
async def search_memory(
    body: MemorySearchRequest,
    current_user: User = Depends(get_default_user),
):
    try:
        results = await memory_manager.search_memory(str(current_user.id), body.query, body.top_k)
        return [MemoryFactResponse(id=r["id"], fact=r["fact"], category=r["category"]) for r in results]
    except Exception as e:
        error_text = str(e).lower()
        if "quota" in error_text or "insufficient_quota" in error_text:
            raise ServiceUnavailableError(
                "Memory search is unavailable because the OpenAI account has reached its usage limit."
            )
        if "rate limit" in error_text or "rate_limit_exceeded" in error_text:
            raise ServiceUnavailableError(
                "Memory search is temporarily rate-limited by OpenAI. Please try again shortly."
            )
        raise


@usage_router.get("/summary", response_model=UsageSummaryResponse)
async def get_usage_summary(
    period: str = "month",
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
):
    from datetime import datetime, timedelta
    now = datetime.utcnow()
    if period == "day":
        since = now - timedelta(days=1)
    elif period == "week":
        since = now - timedelta(days=7)
    else:
        since = now - timedelta(days=30)

    result = await db.execute(
        select(
            func.count(UsageLog.id).label("total"),
            func.sum(UsageLog.tokens_in).label("tokens_in"),
            func.sum(UsageLog.tokens_out).label("tokens_out"),
            func.sum(UsageLog.cost_usd).label("cost"),
        ).where(UsageLog.user_id == current_user.id, UsageLog.created_at >= since)
    )
    row = result.first()
    return UsageSummaryResponse(
        total_messages=row.total or 0,
        total_tokens_in=row.tokens_in or 0,
        total_tokens_out=row.tokens_out or 0,
        total_cost_usd=float(row.cost or 0),
        period=period,
    )

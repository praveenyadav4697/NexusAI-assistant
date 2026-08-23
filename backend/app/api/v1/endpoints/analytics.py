"""Analytics endpoints."""
from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime, time, timedelta

from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User, ChatSession, Message, UsageLog
from app.api.v1.schemas.all import (
    AnalyticsOverviewResponse, DailyUsageResponse
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview", response_model=AnalyticsOverviewResponse)
async def get_analytics_overview(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    now = datetime.utcnow()
    month_ago = now - timedelta(days=30)

    sessions_result = await db.execute(
        select(func.count(ChatSession.id)).where(ChatSession.user_id == current_user.id)
    )
    total_sessions = sessions_result.scalar() or 0

    messages_result = await db.execute(
        select(func.count(Message.id)).where(Message.session_id.in_(
            select(ChatSession.id).where(ChatSession.user_id == current_user.id)
        ))
    )
    total_messages = messages_result.scalar() or 0

    usage_month = await db.execute(
        select(
            func.sum(UsageLog.tokens_in).label("tokens_in"),
            func.sum(UsageLog.tokens_out).label("tokens_out"),
            func.sum(UsageLog.cost_usd).label("cost"),
        ).where(UsageLog.user_id == current_user.id, UsageLog.created_at >= month_ago)
    )
    row = usage_month.first()
    tokens_in = int(row.tokens_in or 0)
    tokens_out = int(row.tokens_out or 0)
    cost = float(row.cost or 0)

    return AnalyticsOverviewResponse(
        total_sessions=total_sessions,
        total_messages=total_messages,
        total_tokens_in=tokens_in,
        total_tokens_out=tokens_out,
        total_cost_usd=cost,
        avg_session_length=round(total_messages / total_sessions, 1) if total_sessions > 0 else 0,
    )


@router.get("/daily", response_model=list[DailyUsageResponse])
async def get_daily_usage(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user), days: int = 14):
    day_count = max(1, min(days, 90))
    today = datetime.utcnow().date()
    start_date = today - timedelta(days=day_count - 1)
    start_at = datetime.combine(start_date, time.min)

    result = await db.execute(
        select(
            func.date(UsageLog.created_at).label("date"),
            func.count(UsageLog.id).label("messages"),
            func.sum(UsageLog.tokens_in).label("tokens_in"),
            func.sum(UsageLog.tokens_out).label("tokens_out"),
            func.sum(UsageLog.cost_usd).label("cost"),
        )
        .where(
            UsageLog.user_id == current_user.id,
            UsageLog.created_at >= start_at,
        )
        .group_by(func.date(UsageLog.created_at))
    )
    by_date = {str(row.date): row for row in result.all()}

    rows = []
    for i in range(day_count):
        day = start_date + timedelta(days=i)
        key = day.strftime("%Y-%m-%d")
        row = by_date.get(key)
        rows.append({
            "date": key,
            "messages": int(row.messages) if row else 0,
            "tokens_in": int(row.tokens_in or 0) if row else 0,
            "tokens_out": int(row.tokens_out or 0) if row else 0,
            "cost": float(row.cost or 0.0) if row else 0.0,
        })
    return rows


@router.get("/conversations", response_model=list[dict])
async def get_conversations(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    result = await db.execute(
        select(
            func.date(ChatSession.created_at).label("date"),
            func.count(ChatSession.id).label("count"),
        ).where(
            ChatSession.user_id == current_user.id,
            ChatSession.created_at >= thirty_days_ago,
        ).group_by(func.date(ChatSession.created_at))
    )
    rows = result.all()
    return [{"date": row.date, "count": row.count} for row in rows]

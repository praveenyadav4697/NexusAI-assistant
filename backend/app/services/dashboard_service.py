"""Dashboard metrics and summary service."""
from datetime import datetime, timedelta
from typing import Any

from sqlalchemy import case, select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import ChatSession, Document, UsageLog, Message, DocumentChunk


async def get_dashboard_summary(db: AsyncSession, user_id) -> dict[str, Any]:
    now = datetime.utcnow()
    last_week_start = now - timedelta(days=7)
    prev_week_start = now - timedelta(days=14)

    session_result = await db.execute(
        select(
            func.count(ChatSession.id).label("total"),
            func.sum(
                case((ChatSession.created_at >= last_week_start, 1), else_=0)
            ).label("last_week"),
            func.sum(
                case(
                    (
                        (ChatSession.created_at >= prev_week_start)
                        & (ChatSession.created_at < last_week_start),
                        1,
                    ),
                    else_=0,
                )
            ).label("prev_week"),
        )
        .where(ChatSession.user_id == user_id)
    )
    session_counts = session_result.one()
    total_conversations = int(session_counts.total or 0)
    conv_last = int(session_counts.last_week or 0)
    conv_prev = int(session_counts.prev_week or 0)
    conversations_change = round((conv_last - conv_prev) / conv_prev * 100, 1) if conv_prev > 0 else (100.0 if conv_last > 0 else 0.0)

    docs_result = await db.execute(
        select(
            func.count(Document.id).label("total"),
            func.sum(case((Document.status == "failed", 1), else_=0)).label("failed"),
            func.sum(case((Document.created_at >= last_week_start, 1), else_=0)).label("last_week"),
            func.sum(
                case(
                    (
                        (Document.created_at >= prev_week_start)
                        & (Document.created_at < last_week_start),
                        1,
                    ),
                    else_=0,
                )
            ).label("prev_week"),
        )
        .where(Document.user_id == user_id)
    )
    doc_counts = docs_result.one()
    documents_indexed = int(doc_counts.total or 0)
    failed_docs = int(doc_counts.failed or 0)
    docs_last = int(doc_counts.last_week or 0)
    docs_prev = int(doc_counts.prev_week or 0)
    success_rate = round(((documents_indexed - failed_docs) / documents_indexed * 100), 1) if documents_indexed > 0 else 100.0
    documents_change = round((docs_last - docs_prev) / docs_prev * 100, 1) if docs_prev > 0 else (100.0 if docs_last > 0 else 0.0)

    usage_result = await db.execute(
        select(
            func.count(UsageLog.id).label("total"),
            func.sum(case((UsageLog.created_at >= last_week_start, 1), else_=0)).label("last_week"),
            func.sum(
                case(
                    (
                        (UsageLog.created_at >= prev_week_start)
                        & (UsageLog.created_at < last_week_start),
                        1,
                    ),
                    else_=0,
                )
            ).label("prev_week"),
        )
        .where(UsageLog.user_id == user_id)
    )
    usage_counts = usage_result.one()
    api_calls = int(usage_counts.total or 0)
    api_last = int(usage_counts.last_week or 0)
    api_prev = int(usage_counts.prev_week or 0)
    api_calls_change = round((api_last - api_prev) / api_prev * 100, 1) if api_prev > 0 else (100.0 if api_last > 0 else 0.0)

    avg_latency_result = await db.execute(
        select(func.avg(Message.latency_ms)).where(
            Message.session_id.in_(select(ChatSession.id).where(ChatSession.user_id == user_id)),
            Message.role == "assistant",
        )
    )
    avg_response_time = float(avg_latency_result.scalar() or 0)

    return {
        "total_conversations": total_conversations,
        "documents_indexed": documents_indexed,
        "api_calls": api_calls,
        "success_rate": success_rate,
        "avg_response_time": avg_response_time,
        "conversations_change": conversations_change,
        "documents_change": documents_change,
        "api_calls_change": api_calls_change,
    }


async def get_dashboard_metrics(db: AsyncSession, user_id) -> dict[str, Any]:
    now = datetime.utcnow()
    thirty_days_ago = now - timedelta(days=30)

    conv_result = await db.execute(
        select(
            func.date(ChatSession.created_at).label("date"),
            func.count(ChatSession.id).label("count"),
        ).where(
            ChatSession.user_id == user_id,
            ChatSession.created_at >= thirty_days_ago,
        ).group_by(func.date(ChatSession.created_at))
    )
    conversations_over_time = [{"date": row.date, "count": row.count} for row in conv_result.all()]

    top_docs_result = await db.execute(
        select(
            Document.filename,
            func.count(DocumentChunk.id).label("count"),
        ).join(DocumentChunk, DocumentChunk.document_id == Document.id)
        .where(Document.user_id == user_id)
        .group_by(Document.filename)
        .order_by(func.count(DocumentChunk.id).desc())
        .limit(5)
    )
    top_documents = [{"filename": row.filename, "count": row.count} for row in top_docs_result.all()]

    usage_by_model: list[dict[str, Any]] = []

    source_result = await db.execute(
        select(
            Document.file_type,
            func.count(Document.id).label("count"),
        ).where(Document.user_id == user_id)
        .group_by(Document.file_type)
    )
    source_distribution = [{"source": row.file_type, "count": row.count} for row in source_result.all()]

    return {
        "conversations_over_time": conversations_over_time,
        "top_documents": top_documents,
        "usage_by_model": usage_by_model,
        "source_distribution": source_distribution,
    }


async def get_system_status() -> dict[str, str]:
    return {
        "api_server": "healthy",
        "vector_db": "healthy",
        "llm_service": "healthy",
        "storage": "healthy",
    }

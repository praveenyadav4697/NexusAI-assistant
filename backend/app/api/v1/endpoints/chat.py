"""Chat endpoints with SSE streaming."""
import json
import uuid

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User, ChatSession, Message, UsageLog
from app.agents.nexus_agent import run_agent_stream
from app.memory.memory_manager import memory_manager
from app.api.v1.schemas.all import (
    SendMessageRequest, SessionResponse, SessionDetailResponse,
    CreateSessionRequest, MessageResponse
)

router = APIRouter(prefix="/chat", tags=["chat"])


async def _auto_title(message: str) -> str:
    """Generate a short title from the first message."""
    return message[:60] + "..." if len(message) > 60 else message


@router.post("/message")
async def send_message(
    body: SendMessageRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
):
    """Send a message and receive a streamed response via SSE."""

    # Get or create session
    if body.session_id:
        result = await db.execute(
            select(ChatSession).where(
                ChatSession.id == body.session_id,
                ChatSession.user_id == current_user.id,
            )
        )
        session = result.scalar_one_or_none()
        if not session:
            raise NotFoundError("Session not found")
    else:
        session = ChatSession(
            user_id=current_user.id,
            title=await _auto_title(body.message),
        )
        db.add(session)
        await db.flush()
        await db.refresh(session)

    # Fetch conversation history
    history_result = await db.execute(
        select(Message.role, Message.content)
        .where(Message.session_id == session.id)
        .order_by(Message.created_at.desc())
        .limit(20)
    )
    messages_history = list(reversed(history_result.all()))
    conversation = [{"role": row.role, "content": row.content} for row in messages_history]

    # Save user message
    user_msg = Message(
        session_id=session.id,
        role="user",
        content=body.message,
    )
    db.add(user_msg)
    await db.commit()

    # Get memory context if enabled
    memory_context = None
    if body.enable_memory:
        memory_context = await memory_manager.get_memory_context(
            str(current_user.id), body.message
        )

    async def event_generator():
        full_response = ""
        sources = []
        tool_calls = []
        latency_ms = 0

        # Send session info first
        yield f"data: {json.dumps({'type': 'session', 'session_id': str(session.id)})}\n\n"

        async for event in run_agent_stream(
            user_message=body.message,
            conversation_history=conversation,
            memory_context=memory_context,
            enable_web_search=body.enable_web_search,
            user_id=str(current_user.id),
            kb_id=str(body.kb_id) if body.kb_id else None,
        ):
            yield f"data: {json.dumps(event)}\n\n"

            if event["type"] == "token":
                full_response += event["content"]
            elif event["type"] == "done":
                full_response = event.get("full_response", full_response)
                sources = event.get("sources", [])
                tool_calls = event.get("tool_calls", [])
                latency_ms = event.get("latency_ms", 0)

        # Save assistant message to DB
        async with db.begin():
            assistant_msg = Message(
                session_id=session.id,
                role="assistant",
                content=full_response,
                tool_calls=tool_calls,
                sources=sources,
                latency_ms=latency_ms,
            )
            db.add(assistant_msg)

            # Auto-extract memory facts from response
            if body.enable_memory and len(full_response) > 50:
                # Simple heuristic: save factual responses to memory
                await memory_manager.add_fact(
                    str(current_user.id),
                    f"User asked: {body.message[:200]}",
                    category="interaction",
                )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/sessions", response_model=list[SessionResponse])
async def list_sessions(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
    archived: bool = False,
    skip: int = 0,
    limit: int = 50,
):
    message_counts = (
        select(
            Message.session_id,
            func.count(Message.id).label("message_count"),
        )
        .group_by(Message.session_id)
        .subquery()
    )
    result = await db.execute(
        select(ChatSession)
        .add_columns(func.coalesce(message_counts.c.message_count, 0))
        .outerjoin(message_counts, message_counts.c.session_id == ChatSession.id)
        .where(
            ChatSession.user_id == current_user.id,
            ChatSession.is_archived == archived,
        )
        .order_by(ChatSession.updated_at.desc())
        .offset(skip)
        .limit(limit)
    )

    response = []
    for s, count in result.all():
        data = SessionResponse.model_validate(s)
        data.message_count = int(count or 0)
        response.append(data)
    return response


@router.post("/sessions", response_model=SessionResponse, status_code=201)
async def create_session(
    body: CreateSessionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
):
    session = ChatSession(user_id=current_user.id, title=body.title)
    db.add(session)
    await db.flush()
    await db.refresh(session)
    return SessionResponse.model_validate(session)


@router.get("/sessions/{session_id}", response_model=SessionDetailResponse)
async def get_session(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
):
    result = await db.execute(
        select(ChatSession)
        .options(selectinload(ChatSession.messages))
        .where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise NotFoundError("Session not found")
    return SessionDetailResponse.model_validate(session)


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise NotFoundError("Session not found")
    await db.delete(session)

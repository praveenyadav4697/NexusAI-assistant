"""Chat endpoints with SSE streaming."""
import json
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.session import get_db
from app.dependencies import get_current_user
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
    current_user: User = Depends(get_current_user),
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
            raise HTTPException(status_code=404, detail="Session not found")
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
        select(Message)
        .where(Message.session_id == session.id)
        .order_by(Message.created_at.desc())
        .limit(20)
    )
    messages_history = list(reversed(history_result.scalars().all()))
    conversation = [{"role": m.role, "content": m.content} for m in messages_history]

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
    current_user: User = Depends(get_current_user),
    archived: bool = False,
    skip: int = 0,
    limit: int = 50,
):
    result = await db.execute(
        select(ChatSession)
        .where(
            ChatSession.user_id == current_user.id,
            ChatSession.is_archived == archived,
        )
        .order_by(ChatSession.updated_at.desc())
        .offset(skip)
        .limit(limit)
    )
    sessions = result.scalars().all()

    # Get message counts
    response = []
    for s in sessions:
        count_result = await db.execute(
            select(func.count()).where(Message.session_id == s.id)
        )
        count = count_result.scalar() or 0
        data = SessionResponse.model_validate(s)
        data.message_count = count
        response.append(data)
    return response


@router.post("/sessions", response_model=SessionResponse, status_code=201)
async def create_session(
    body: CreateSessionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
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
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ChatSession)
        .options(selectinload(ChatSession.messages))
        .where(ChatSession.id == session_id, ChatSession.user_id == current_user.id)
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return SessionDetailResponse.model_validate(session)


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(
    session_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    session = result.scalar_one_or_none()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    await db.delete(session)

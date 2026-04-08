"""Pydantic schemas for the NexusAI API."""
import uuid
from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, EmailStr


# Auth Schemas
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str = ""


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    name: Optional[str]
    plan: str
    created_at: datetime

    class Config:
        from_attributes = True


# Chat Schemas
class SendMessageRequest(BaseModel):
    session_id: Optional[uuid.UUID] = None
    message: str
    enable_web_search: bool = True
    enable_memory: bool = True


class MessageResponse(BaseModel):
    id: uuid.UUID
    role: str
    content: str
    tool_calls: Optional[List[Any]] = None
    sources: Optional[List[Any]] = None
    tokens_used: Optional[int] = None
    latency_ms: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class SessionResponse(BaseModel):
    id: uuid.UUID
    title: Optional[str]
    summary: Optional[str]
    is_archived: bool
    message_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SessionDetailResponse(SessionResponse):
    messages: List[MessageResponse] = []


class CreateSessionRequest(BaseModel):
    title: Optional[str] = None


# Memory Schemas
class AddMemoryRequest(BaseModel):
    fact: str
    category: str = "general"


class MemoryFactResponse(BaseModel):
    id: str
    fact: str
    category: str


class MemorySearchRequest(BaseModel):
    query: str
    top_k: int = 5


# Usage Schemas
class UsageSummaryResponse(BaseModel):
    total_messages: int
    total_tokens_in: int
    total_tokens_out: int
    total_cost_usd: float
    period: str

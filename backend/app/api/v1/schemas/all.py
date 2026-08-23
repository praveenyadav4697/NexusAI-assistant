"""Pydantic schemas for the NexusAI API."""
import uuid
from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel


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
    kb_id: Optional[uuid.UUID] = None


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


# Knowledge Base Schemas
class KnowledgeBaseCreate(BaseModel):
    name: str
    description: Optional[str] = None


class KnowledgeBaseResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str]
    is_default: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class KnowledgeBaseDetailResponse(KnowledgeBaseResponse):
    pass


# Document Schemas
class DocumentResponse(BaseModel):
    id: uuid.UUID
    kb_id: uuid.UUID
    filename: str
    file_type: str
    file_size: Optional[int]
    status: str
    chunk_count: int
    error_message: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# RAG Schemas
class RAGSearchRequest(BaseModel):
    query: str
    kb_id: Optional[uuid.UUID] = None
    top_k: int = 5


class RAGSearchResult(BaseModel):
    content: str
    doc_id: str
    relevance: float
    kb_id: Optional[str] = None


# API Key Schemas
class APIKeyCreate(BaseModel):
    name: str
    key: str
    provider: str


class APIKeyResponse(BaseModel):
    id: uuid.UUID
    name: str
    provider: str
    is_active: bool
    last_used: Optional[datetime]
    created_at: datetime
    key_masked: Optional[str] = None

    class Config:
        from_attributes = True


class APIKeyDetailResponse(APIKeyResponse):
    key: str


# Analytics Schemas
class AnalyticsOverviewResponse(BaseModel):
    total_sessions: int
    total_messages: int
    total_tokens_in: int
    total_tokens_out: int
    total_cost_usd: float
    avg_session_length: float


class DailyUsageResponse(BaseModel):
    date: str
    messages: int
    tokens_in: int
    tokens_out: int
    cost: float


class IntegrationCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category: str
    config: dict = {}


class IntegrationResponse(BaseModel):
    id: uuid.UUID
    name: str
    description: Optional[str]
    category: str
    status: str
    last_sync: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class IntegrationDetailResponse(IntegrationResponse):
    config: dict


class SettingsResponse(BaseModel):
    assistant_name: Optional[str]
    default_language: Optional[str]
    timezone: Optional[str]
    date_format: Optional[str]
    enable_markdown: bool
    auto_save: bool
    show_suggestions: bool
    enable_code_highlight: bool
    theme: Optional[str]
    primary_color: Optional[str]

    class Config:
        from_attributes = True


class SettingsUpdateRequest(BaseModel):
    assistant_name: Optional[str] = None
    default_language: Optional[str] = None
    timezone: Optional[str] = None
    date_format: Optional[str] = None
    enable_markdown: Optional[bool] = None
    auto_save: Optional[bool] = None
    show_suggestions: Optional[bool] = None
    enable_code_highlight: Optional[bool] = None
    theme: Optional[str] = None
    primary_color: Optional[str] = None


class ProfileResponse(UserResponse):
    timezone: Optional[str] = None
    language: Optional[str] = None


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = None
    timezone: Optional[str] = None
    language: Optional[str] = None

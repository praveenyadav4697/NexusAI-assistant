"""Knowledge base management endpoints."""
import uuid
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User, KnowledgeBase
from app.services.rag_service import rag_service
from app.api.v1.schemas.all import (
    KnowledgeBaseCreate, KnowledgeBaseResponse, KnowledgeBaseDetailResponse
)

router = APIRouter(prefix="/knowledge-bases", tags=["knowledge-bases"])


@router.get("", response_model=list[KnowledgeBaseResponse])
async def list_knowledge_bases(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    result = await db.execute(
        select(KnowledgeBase).where(KnowledgeBase.user_id == current_user.id).order_by(KnowledgeBase.created_at.desc())
    )
    kbs = result.scalars().all()
    return [KnowledgeBaseResponse.model_validate(kb) for kb in kbs]


@router.post("", response_model=KnowledgeBaseResponse, status_code=201)
async def create_knowledge_base(body: KnowledgeBaseCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    kb = KnowledgeBase(user_id=current_user.id, name=body.name, description=body.description)
    db.add(kb)
    await db.flush()
    await db.refresh(kb)
    return KnowledgeBaseResponse.model_validate(kb)


@router.get("/{kb_id}", response_model=KnowledgeBaseDetailResponse)
async def get_knowledge_base(kb_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    result = await db.execute(
        select(KnowledgeBase).where(KnowledgeBase.id == kb_id, KnowledgeBase.user_id == current_user.id)
    )
    kb = result.scalar_one_or_none()
    if not kb:
        raise NotFoundError("Knowledge base not found")
    return KnowledgeBaseDetailResponse.model_validate(kb)


@router.delete("/{kb_id}", status_code=204)
async def delete_knowledge_base(kb_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    result = await db.execute(
        select(KnowledgeBase).where(KnowledgeBase.id == kb_id, KnowledgeBase.user_id == current_user.id)
    )
    kb = result.scalar_one_or_none()
    if not kb:
        raise NotFoundError("Knowledge base not found")
    await db.delete(kb)

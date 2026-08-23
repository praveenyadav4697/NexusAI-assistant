"""Document ingestion endpoints."""
import uuid
from fastapi import APIRouter, Depends, UploadFile, File, Form
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    NotFoundError,
    ValidationError,
    InternalServerError,
    ServiceUnavailableError,
)
from app.db.session import get_db
from app.dependencies import get_default_user
from app.models import User, KnowledgeBase, Document, UsageLog, DocumentChunk
from app.services.document_processor import parse_document, chunk_text, compute_content_hash, get_file_type
from app.services.rag_service import rag_service
from app.api.v1.schemas.all import DocumentResponse

router = APIRouter(prefix="/documents", tags=["documents"])


async def _get_default_knowledge_base(
    db: AsyncSession,
    current_user: User,
) -> KnowledgeBase:
    result = await db.execute(
        select(KnowledgeBase).where(
            KnowledgeBase.user_id == current_user.id,
            KnowledgeBase.is_default.is_(True),
        )
    )
    kb = result.scalar_one_or_none()
    if kb:
        return kb

    kb = KnowledgeBase(
        user_id=current_user.id,
        name="Default Knowledge Base",
        is_default=True,
    )
    db.add(kb)
    await db.flush()
    await db.refresh(kb)
    return kb


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    kb_id: uuid.UUID | None = Form(None),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
):
    from datetime import datetime

    if kb_id is None:
        kb = await _get_default_knowledge_base(db, current_user)
        kb_id = kb.id
    else:
        kb_result = await db.execute(
            select(KnowledgeBase).where(
                KnowledgeBase.id == kb_id,
                KnowledgeBase.user_id == current_user.id,
            )
        )
        kb = kb_result.scalar_one_or_none()
    if not kb:
        raise NotFoundError("Knowledge base not found")

    if not file.filename:
        raise ValidationError("Filename is required")

    file_type = get_file_type(file.filename)
    content = await file.read()
    file_size = len(content)

    doc = Document(
        kb_id=kb_id,
        user_id=current_user.id,
        filename=file.filename,
        file_type=file_type,
        file_size=file_size,
        status="processing",
    )
    db.add(doc)
    await db.flush()
    await db.refresh(doc)

    try:
        text = parse_document(content, file.filename)
        if not text.strip():
            raise ValidationError("The document does not contain readable text")
        chunks = chunk_text(text)
        chunk_count = await rag_service.ingest_chunks(str(current_user.id), str(kb_id), str(doc.id), chunks)

        for idx, chunk_text_content in enumerate(chunks):
            db.add(DocumentChunk(
                document_id=doc.id,
                kb_id=kb_id,
                user_id=current_user.id,
                chunk_index=idx,
                content=chunk_text_content,
            ))

        doc.status = "ready"
        doc.chunk_count = chunk_count
        kb.updated_at = datetime.utcnow()
        await db.commit()
    except ValidationError:
        doc.status = "failed"
        doc.error_message = "The document does not contain readable text"
        await db.commit()
        raise
    except Exception as e:
        doc.status = "failed"
        doc.error_message = str(e)
        await db.commit()
        error_text = str(e).lower()
        if "quota" in error_text or "insufficient_quota" in error_text:
            raise ServiceUnavailableError(
                "Document indexing is unavailable because the OpenAI account has reached its usage limit."
            )
        if "rate limit" in error_text or "rate_limit_exceeded" in error_text:
            raise ServiceUnavailableError(
                "Document indexing is temporarily rate-limited by OpenAI. Please try again shortly."
            )
        raise InternalServerError(f"Document processing failed: {e}")

    await db.refresh(doc)
    return DocumentResponse.model_validate(doc)


@router.get("", response_model=list[DocumentResponse])
async def list_documents(
    kb_id: uuid.UUID | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_default_user),
):
    filters = [Document.user_id == current_user.id]
    if kb_id is not None:
        kb_result = await db.execute(
            select(KnowledgeBase).where(
                KnowledgeBase.id == kb_id,
                KnowledgeBase.user_id == current_user.id,
            )
        )
        if not kb_result.scalar_one_or_none():
            raise NotFoundError("Knowledge base not found")
        filters.append(Document.kb_id == kb_id)

    result = await db.execute(select(Document).where(*filters).order_by(Document.created_at.desc()))
    docs = result.scalars().all()
    return [DocumentResponse.model_validate(d) for d in docs]


@router.delete("/{doc_id}", status_code=204)
async def delete_document(doc_id: uuid.UUID, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_default_user)):
    result = await db.execute(
        select(Document).where(Document.id == doc_id, Document.user_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise NotFoundError("Document not found")

    rag_service.delete_document_chunks(str(current_user.id), str(doc.kb_id), str(doc.id))
    await db.delete(doc)

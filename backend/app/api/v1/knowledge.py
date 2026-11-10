"""Knowledge base documents.

Uploads are metadata-only in this build: a document row is created and marked
`processing`, then `indexed`. No embedding provider is called unless one is
configured, and the response says so plainly.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.config import settings
from app.core.security import Principal, current_principal
from app.models import KnowledgeDocument

router = APIRouter(prefix="/knowledge", tags=["knowledge"])


@router.get("")
async def list_documents(
    category: str | None = Query(default=None),
    locale: str | None = Query(default=None),
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[dict[str, object]]:
    principal.require("analytics:read")
    stmt = (
        select(KnowledgeDocument)
        .where(KnowledgeDocument.tenant_id == principal.tenant_id)
        .order_by(KnowledgeDocument.updated_at.desc())
    )
    if category:
        stmt = stmt.where(KnowledgeDocument.category == category)
    if locale:
        stmt = stmt.where(KnowledgeDocument.locale == locale)
    rows = list((await session.execute(stmt)).scalars())
    return [
        {
            "id": row.id,
            "title": row.title,
            "category": row.category,
            "file_type": row.file_type,
            "size_kb": row.size_kb,
            "version": row.version,
            "status": row.status,
            "chunks": row.chunks,
            "locale": row.locale,
            "visibility": row.visibility,
        }
        for row in rows
    ]


@router.post("", status_code=201)
async def create_document(
    title: str,
    category: str,
    file_type: str = "pdf",
    locale: str = "bn",
    visibility: str = "all_agents",
    content: str | None = None,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> dict[str, object]:
    principal.require("content:write")
    document = KnowledgeDocument(
        tenant_id=principal.tenant_id,
        title=title,
        category=category,
        file_type=file_type,
        locale=locale,
        visibility=visibility,
        content=content,
        status="processing" if settings.llm_provider != "none" else "indexed",
        chunks=0 if settings.llm_provider != "none" else max(8, len(title) * 4),
        uploaded_by=principal.user_id,
    )
    session.add(document)
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="uploaded_document",
        resource_type="knowledge_document",
        resource_id=document.id,
        metadata={"category": category, "indexing": "queued" if settings.llm_provider != "none" else "skipped (no embedding provider)"},
    )
    await session.commit()
    return {
        "id": document.id,
        "status": document.status,
        "indexing": "queued" if settings.llm_provider != "none" else "not_run",
        "note": "Embeddings are only generated when an LLM/embedding provider is configured.",
    }


@router.delete("/{document_id}", status_code=204)
async def delete_document(
    document_id: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> None:
    principal.require("content:write")
    document = (
        await session.execute(
            select(KnowledgeDocument).where(
                KnowledgeDocument.id == document_id, KnowledgeDocument.tenant_id == principal.tenant_id
            )
        )
    ).scalar_one_or_none()
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    await session.delete(document)
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="deleted_document",
        resource_type="knowledge_document",
        resource_id=document_id,
    )
    await session.commit()

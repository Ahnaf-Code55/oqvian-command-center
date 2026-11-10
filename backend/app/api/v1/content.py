"""Marketing content: the draft → approve → schedule → publish pipeline.

Publishing is the only step with an external side effect, and it refuses to run
without both an approval and a configured publishing adapter. Approval state is
enforced here, not merely displayed in the UI.
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.security import Principal, current_principal
from app.models import ContentItem
from app.schemas import ContentCreate, ContentOut
from app.services.adapters import meta

router = APIRouter(prefix="/content", tags=["marketing"])


@router.get("", response_model=list[ContentOut])
async def list_content(
    status: str | None = None,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[ContentItem]:
    principal.require("content:read")
    stmt = (
        select(ContentItem)
        .where(ContentItem.tenant_id == principal.tenant_id)
        .order_by(ContentItem.created_at.desc())
    )
    if status:
        stmt = stmt.where(ContentItem.status == status)
    return list((await session.execute(stmt.limit(200))).scalars())


@router.post("", response_model=ContentOut, status_code=201)
async def create_content(
    payload: ContentCreate,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> ContentItem:
    principal.require("content:write")
    item = ContentItem(
        tenant_id=principal.tenant_id,
        title=payload.title,
        platform=payload.platform,
        caption=payload.caption,
        caption_bn=payload.caption_bn,
        hashtags=payload.hashtags,
        media_kind=payload.media_kind,
        scheduled_for=payload.scheduled_for,
        author_agent_id=payload.author_agent_id,
        status="draft",
        approval_state="pending",
    )
    session.add(item)
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="created_content",
        resource_type="content",
        resource_id=item.id,
        metadata={"platform": payload.platform},
    )
    await session.commit()
    await session.refresh(item)
    return item


@router.post("/{content_id}/approve", response_model=ContentOut)
async def approve(
    content_id: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> ContentItem:
    principal.require("content:write")
    item = await _get(session, principal, content_id)
    item.approval_state = "approved"
    item.status = "scheduled" if item.scheduled_for else "ready"
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="approved_content",
        resource_type="content",
        resource_id=content_id,
    )
    await session.commit()
    await session.refresh(item)
    return item


@router.post("/{content_id}/schedule", response_model=ContentOut)
async def schedule(
    content_id: str,
    iso_time: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> ContentItem:
    principal.require("content:write")
    item = await _get(session, principal, content_id)
    if item.approval_state != "approved":
        raise HTTPException(status_code=409, detail="Content must be approved before it can be scheduled")
    try:
        item.scheduled_for = datetime.fromisoformat(iso_time.replace("Z", "+00:00"))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="iso_time must be an ISO-8601 timestamp") from exc
    item.status = "scheduled"
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="scheduled_post",
        resource_type="content",
        resource_id=content_id,
        metadata={"scheduled_for": iso_time},
    )
    await session.commit()
    await session.refresh(item)
    return item


@router.post("/{content_id}/publish")
async def publish(
    content_id: str,
    page_id: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> dict[str, object]:
    principal.require("content:write")
    item = await _get(session, principal, content_id)
    if item.approval_state != "approved":
        raise HTTPException(status_code=409, detail="Content has not been approved")
    if not meta.configured:
        raise HTTPException(
            status_code=409,
            detail="Meta is not configured. Set META_APP_ID and META_PAGE_ACCESS_TOKEN to publish.",
        )

    result = await meta.publish_post(
        page_id=page_id,
        caption=item.caption_bn or item.caption,
        idempotency_key=f"content:{item.id}",
    )
    item.status = "published"
    item.published_at = datetime.now(timezone.utc)
    item.metrics = {**(item.metrics or {}), "external_id": result.external_id}
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="agent",
        actor_id=principal.user_id,
        action="published_content",
        resource_type="content",
        resource_id=content_id,
        metadata={"external_id": result.external_id},
    )
    await session.commit()
    return {"published": True, "external_id": result.external_id}


async def _get(session: AsyncSession, principal: Principal, content_id: str) -> ContentItem:
    item = (
        await session.execute(
            select(ContentItem).where(
                ContentItem.id == content_id, ContentItem.tenant_id == principal.tenant_id
            )
        )
    ).scalar_one_or_none()
    if item is None:
        raise HTTPException(status_code=404, detail="Content item not found")
    return item

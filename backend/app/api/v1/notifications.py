"""Notification centre."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.security import Principal, current_principal
from app.models import Notification

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("")
async def list_notifications(
    unread_only: bool = False,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[dict[str, object]]:
    principal.require("analytics:read")
    stmt = (
        select(Notification)
        .where(Notification.tenant_id == principal.tenant_id)
        .order_by(Notification.created_at.desc())
        .limit(200)
    )
    if unread_only:
        stmt = stmt.where(Notification.read_at.is_(None))
    rows = list((await session.execute(stmt)).scalars())
    return [
        {
            "id": row.id,
            "level": row.level,
            "title": row.title,
            "body": row.body,
            "href": row.href,
            "read": row.read_at is not None,
            "created_at": row.created_at,
        }
        for row in rows
    ]


@router.post("/read-all", status_code=204)
async def mark_all_read(
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> None:
    principal.require("analytics:read")
    await session.execute(
        update(Notification)
        .where(Notification.tenant_id == principal.tenant_id, Notification.read_at.is_(None))
        .values(read_at=datetime.now(timezone.utc))
    )
    await session.commit()

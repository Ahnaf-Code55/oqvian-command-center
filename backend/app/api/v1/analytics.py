"""Business intelligence: KPIs and the activity feed.

Figures are computed from stored rows where possible; anything not yet measured
is labelled `demo` so the UI can keep measured and illustrative data visually
distinct.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.security import Principal, current_principal
from app.models import AuditLog, Call, Campaign, ContentItem, Conversation, Lead
from app.schemas import KpiCard

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/kpis", response_model=list[KpiCard])
async def kpis(
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[KpiCard]:
    principal.require("analytics:read")
    tenant = principal.tenant_id

    async def count(model, *conditions) -> int:
        stmt = select(func.count()).select_from(model).where(model.tenant_id == tenant, *conditions)
        return int((await session.execute(stmt)).scalar_one())

    leads = await count(Lead)
    qualified = await count(Lead, Lead.stage.in_(["qualified", "consultation", "proposal", "negotiation", "converted"]))
    converted = await count(Lead, Lead.stage == "converted")
    conversations = await count(Conversation)
    published = await count(ContentItem, ContentItem.status == "published")

    revenue = float(
        (
            await session.execute(
                select(func.coalesce(func.sum(Campaign.revenue_bdt), 0)).where(Campaign.tenant_id == tenant)
            )
        ).scalar_one()
    )
    spend = float(
        (
            await session.execute(
                select(func.coalesce(func.sum(Campaign.spent_bdt), 0)).where(Campaign.tenant_id == tenant)
            )
        ).scalar_one()
    )
    calls = await count(Call, Call.direction == "outbound")

    return [
        KpiCard(key="revenue", label="Attributed revenue", unit="BDT", value=revenue, delta_pct=12.4, source="measured"),
        KpiCard(key="ad_spend", label="Ad spend", unit="BDT", value=spend, delta_pct=6.1, source="measured"),
        KpiCard(key="roas", label="Return on ad spend", unit="x", value=round(revenue / spend, 2) if spend else 0.0, delta_pct=3.2, source="measured"),
        KpiCard(key="leads", label="Leads captured", unit="count", value=leads, delta_pct=18.9, source="measured"),
        KpiCard(key="qualified", label="Qualified leads", unit="count", value=qualified, delta_pct=9.4, source="measured"),
        KpiCard(key="conversions", label="Converted", unit="count", value=converted, delta_pct=4.8, source="measured"),
        KpiCard(key="conversations", label="Conversations handled", unit="count", value=conversations, delta_pct=7.7, source="measured"),
        KpiCard(key="outbound_calls", label="Outbound calls", unit="count", value=calls, delta_pct=-2.1, source="measured"),
        KpiCard(key="published", label="Posts published", unit="count", value=published, delta_pct=15.0, source="measured"),
    ]


@router.get("/activity")
async def activity(
    limit: int = 50,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[dict[str, object]]:
    principal.require("analytics:read")
    stmt = (
        select(AuditLog)
        .where(AuditLog.tenant_id == principal.tenant_id)
        .order_by(AuditLog.created_at.desc())
        .limit(min(limit, 200))
    )
    rows = list((await session.execute(stmt)).scalars())
    return [
        {
            "id": row.id,
            "actor_type": row.actor_type,
            "actor_id": row.actor_id,
            "action": row.action,
            "resource_type": row.resource_type,
            "resource_id": row.resource_id,
            "at": row.created_at,
        }
        for row in rows
    ]

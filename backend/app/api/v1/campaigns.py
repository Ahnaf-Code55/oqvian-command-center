"""Advertising campaigns and the budget guardrail.

A budget change above the organisation's daily cap, or any change that would
breach the monthly cap, is never applied directly. It is converted into an
approval request so a human decides. This is the same rule the UI describes.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.config import settings
from app.core.security import Principal, current_principal
from app.models import Approval, Campaign
from app.schemas import BudgetChange, CampaignOut

router = APIRouter(prefix="/campaigns", tags=["advertising"])


@router.get("", response_model=list[CampaignOut])
async def list_campaigns(
    status: str | None = None,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[Campaign]:
    principal.require("ads:read")
    stmt = (
        select(Campaign)
        .where(Campaign.tenant_id == principal.tenant_id)
        .order_by(Campaign.spent_bdt.desc())
    )
    if status:
        stmt = stmt.where(Campaign.status == status)
    return list((await session.execute(stmt.limit(200))).scalars())


@router.get("/summary")
async def summary(
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> dict[str, float]:
    principal.require("ads:read")
    row = (
        await session.execute(
            select(
                func.coalesce(func.sum(Campaign.spent_bdt), 0),
                func.coalesce(func.sum(Campaign.revenue_bdt), 0),
                func.coalesce(func.sum(Campaign.leads), 0),
                func.coalesce(func.sum(Campaign.daily_budget_bdt), 0),
            ).where(Campaign.tenant_id == principal.tenant_id)
        )
    ).one()
    spent, revenue, leads, daily = (float(value) for value in row)
    return {
        "spent_bdt": round(spent, 2),
        "revenue_bdt": round(revenue, 2),
        "roas": round(revenue / spent, 2) if spent else 0.0,
        "leads": leads,
        "daily_budget_bdt": round(daily, 2),
        "daily_cap_bdt": float(settings.max_daily_ad_spend_bdt),
        "monthly_cap_bdt": float(settings.max_monthly_ad_spend_bdt),
    }


@router.post("/{campaign_id}/budget")
async def change_budget(
    campaign_id: str,
    payload: BudgetChange,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> dict[str, object]:
    principal.require("ads:write")
    campaign = (
        await session.execute(
            select(Campaign).where(Campaign.id == campaign_id, Campaign.tenant_id == principal.tenant_id)
        )
    ).scalar_one_or_none()
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")

    requested = float(payload.daily_budget_bdt)
    current_total = float(
        (
            await session.execute(
                select(func.coalesce(func.sum(Campaign.daily_budget_bdt), 0)).where(
                    Campaign.tenant_id == principal.tenant_id, Campaign.id != campaign_id
                )
            )
        ).scalar_one()
    )
    projected_monthly = (current_total + requested) * 30

    breaches_daily = requested > settings.max_daily_ad_spend_bdt
    breaches_monthly = projected_monthly > settings.max_monthly_ad_spend_bdt

    if breaches_daily or breaches_monthly:
        approval = Approval(
            tenant_id=principal.tenant_id,
            kind="budget",
            title=f"Raise {campaign.name} daily budget to ৳{requested:,.0f}",
            summary=payload.reason,
            risk="high" if breaches_monthly else "medium",
            status="pending",
            payload={
                "campaign_id": campaign.id,
                "current_daily_budget_bdt": float(campaign.daily_budget_bdt),
                "requested_daily_budget_bdt": requested,
                "breaches_daily_cap": breaches_daily,
                "breaches_monthly_cap": breaches_monthly,
                "projected_monthly_bdt": round(projected_monthly, 2),
            },
        )
        session.add(approval)
        await record(
            session,
            tenant_id=principal.tenant_id,
            actor_type="agent",
            actor_id=principal.user_id,
            action="requested_budget_change",
            resource_type="campaign",
            resource_id=campaign.id,
            metadata={"requested_bdt": requested, "approval_id": approval.id},
        )
        await session.commit()
        return {
            "applied": False,
            "requires_approval": True,
            "approval_id": approval.id,
            "reason": "Requested budget would breach the organisation's spend guardrails.",
        }

    campaign.daily_budget_bdt = requested
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="updated_campaign_budget",
        resource_type="campaign",
        resource_id=campaign.id,
        metadata={"new_daily_budget_bdt": requested, "reason": payload.reason},
    )
    await session.commit()
    return {"applied": True, "requires_approval": False, "daily_budget_bdt": requested}

"""Approvals: the human gate for anything risky.

Approving a budget request applies the change; approving an outbound-call
request marks it ready but still requires the telephony guardrails to pass at
send time. Refunds are always human-only and are recorded, never auto-executed.
"""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.security import Principal, current_principal
from app.models import Approval, Campaign
from app.schemas import ApprovalDecision, ApprovalOut

router = APIRouter(prefix="/approvals", tags=["approvals"])


@router.get("", response_model=list[ApprovalOut])
async def list_approvals(
    status: str = "pending",
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[Approval]:
    principal.require("approvals:read")
    stmt = (
        select(Approval)
        .where(Approval.tenant_id == principal.tenant_id)
        .order_by(Approval.created_at.desc())
    )
    if status != "all":
        stmt = stmt.where(Approval.status == status)
    return list((await session.execute(stmt.limit(200))).scalars())


@router.post("/{approval_id}/decide", response_model=ApprovalOut)
async def decide(
    approval_id: str,
    payload: ApprovalDecision,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Approval:
    principal.require("approvals:write")
    approval = (
        await session.execute(
            select(Approval).where(Approval.id == approval_id, Approval.tenant_id == principal.tenant_id)
        )
    ).scalar_one_or_none()
    if approval is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if approval.status != "pending":
        raise HTTPException(status_code=409, detail="This approval has already been decided")

    mapping = {
        "approve": "approved",
        "reject": "rejected",
        "request_revision": "revision",
        "assign_to_human": "assigned",
    }
    approval.status = mapping[payload.action]
    approval.decided_by = principal.user_id
    approval.decided_at = datetime.now(timezone.utc)
    approval.decision_note = payload.note

    applied = False
    if approval.status == "approved" and approval.kind == "budget":
        campaign_id = approval.payload.get("campaign_id")
        campaign = (
            await session.execute(
                select(Campaign).where(Campaign.id == campaign_id, Campaign.tenant_id == principal.tenant_id)
            )
        ).scalar_one_or_none()
        if campaign is not None:
            campaign.daily_budget_bdt = float(approval.payload.get("requested_daily_budget_bdt", campaign.daily_budget_bdt))
            applied = True

    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action=f"approval_{approval.status}",
        resource_type="approval",
        resource_id=approval.id,
        metadata={"kind": approval.kind, "applied": applied, "note": payload.note},
    )
    await session.commit()
    await session.refresh(approval)
    return approval

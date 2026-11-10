"""Leads: the top of the sales funnel."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.security import Principal, current_principal
from app.models import Lead
from app.schemas import LeadCreate, LeadOut, LeadStageUpdate

router = APIRouter(prefix="/leads", tags=["crm"])

SCORE_BY_SOURCE = {"facebook": 62, "instagram": 58, "whatsapp": 66, "website": 70, "referral": 78, "manual": 50, "call": 64}


def _score(lead: LeadCreate) -> int:
    base = SCORE_BY_SOURCE.get(lead.source, 55)
    if lead.requirement and len(lead.requirement) > 40:
        base += 8
    if lead.email:
        base += 4
    if lead.phone:
        base += 6
    return min(base, 97)


@router.get("", response_model=list[LeadOut])
async def list_leads(
    stage: str | None = Query(default=None),
    min_score: int | None = Query(default=None, ge=0, le=100),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=100, ge=1, le=500),
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[Lead]:
    principal.require("crm:read")
    stmt = select(Lead).where(Lead.tenant_id == principal.tenant_id).order_by(Lead.created_at.desc())
    if stage:
        stmt = stmt.where(Lead.stage == stage)
    if min_score is not None:
        stmt = stmt.where(Lead.score >= min_score)
    if q:
        like = f"%{q.lower()}%"
        stmt = stmt.where(Lead.name.ilike(like) | Lead.phone.ilike(like) | Lead.email.ilike(like))
    return list((await session.execute(stmt.limit(limit))).scalars())


@router.post("", response_model=LeadOut, status_code=201)
async def create_lead(
    payload: LeadCreate,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Lead:
    principal.require("crm:write")
    lead = Lead(
        tenant_id=principal.tenant_id,
        name=payload.name,
        phone=payload.phone,
        email=str(payload.email) if payload.email else None,
        location=payload.location,
        locale=payload.locale,
        source=payload.source,
        requirement=payload.requirement,
        value_bdt=payload.value_bdt,
        score=_score(payload),
        stage="new",
    )
    session.add(lead)
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="created_lead",
        resource_type="lead",
        resource_id=lead.id,
        metadata={"source": payload.source},
    )
    await session.commit()
    await session.refresh(lead)
    return lead


@router.post("/{lead_id}/stage", response_model=LeadOut)
async def move_stage(
    lead_id: str,
    payload: LeadStageUpdate,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Lead:
    principal.require("crm:write")
    lead = (
        await session.execute(select(Lead).where(Lead.id == lead_id, Lead.tenant_id == principal.tenant_id))
    ).scalar_one_or_none()
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")

    previous = lead.stage
    lead.stage = payload.stage
    if payload.stage in {"qualified", "consultation"}:
        lead.score = max(lead.score, 70)
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="moved_lead_stage",
        resource_type="lead",
        resource_id=lead.id,
        metadata={"from": previous, "to": payload.stage, "note": payload.note},
    )
    await session.commit()
    await session.refresh(lead)
    return lead


@router.get("/{lead_id}", response_model=LeadOut)
async def get_lead(
    lead_id: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Lead:
    principal.require("crm:read")
    lead = (
        await session.execute(select(Lead).where(Lead.id == lead_id, Lead.tenant_id == principal.tenant_id))
    ).scalar_one_or_none()
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead

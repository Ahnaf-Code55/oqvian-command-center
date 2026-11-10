"""Voice: call records and the outbound-calling guardrail.

Outbound calling is the most tightly controlled capability. Three conditions
must all hold before a call is placed:

1. `OUTBOUND_CALLING_ENABLED` is true for the organisation.
2. The lead has recorded consent (`consent_outbound`).
3. A telephony adapter is actually configured.

If any is missing the request is refused with a specific reason — it is never
silently downgraded to a "simulated" success.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.config import settings
from app.core.security import Principal, current_principal
from app.models import Call, Lead
from app.schemas import CallOut
from app.services.adapters import telephony

router = APIRouter(prefix="/calls", tags=["voice"])


@router.get("", response_model=list[CallOut])
async def list_calls(
    direction: str | None = Query(default=None),
    outcome: str | None = Query(default=None),
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[Call]:
    principal.require("voice:read")
    stmt = select(Call).where(Call.tenant_id == principal.tenant_id).order_by(Call.created_at.desc())
    if direction:
        stmt = stmt.where(Call.direction == direction)
    if outcome:
        stmt = stmt.where(Call.outcome == outcome)
    return list((await session.execute(stmt.limit(200))).scalars())


@router.get("/capabilities")
async def capabilities(principal: Principal = Depends(current_principal)) -> dict[str, object]:
    principal.require("voice:read")
    return await telephony.capabilities()


@router.post("/outbound")
async def request_outbound(
    lead_id: str,
    webhook_url: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> dict[str, object]:
    """Queue an outbound call — subject to every guardrail."""
    principal.require("voice:write")

    lead = (
        await session.execute(select(Lead).where(Lead.id == lead_id, Lead.tenant_id == principal.tenant_id))
    ).scalar_one_or_none()
    if lead is None:
        raise HTTPException(status_code=404, detail="Lead not found")

    reasons: list[str] = []
    if not settings.outbound_calling_enabled:
        reasons.append("Outbound calling is disabled for this organisation")
    if not lead.consent_outbound:
        reasons.append("This contact has not given consent for outbound calls")
    if not telephony.configured:
        reasons.append("No telephony provider is configured")
    if not lead.phone:
        reasons.append("The lead has no phone number on record")

    if reasons:
        await record(
            session,
            tenant_id=principal.tenant_id,
            actor_type="agent",
            actor_id=principal.user_id,
            action="blocked_action",
            resource_type="outbound_call",
            resource_id=lead_id,
            metadata={"reasons": reasons},
        )
        await session.commit()
        raise HTTPException(status_code=409, detail={"blocked": True, "reasons": reasons})

    result = await telephony.place_outbound_call(
        to_number=lead.phone or "",
        webhook_url=webhook_url,
        consent_confirmed=lead.consent_outbound,
    )
    call = Call(
        tenant_id=principal.tenant_id,
        direction="outbound",
        from_number=settings.telephony_from_number or "unknown",
        to_number=lead.phone or "",
        lead_id=lead.id,
        status="queued",
        provider=settings.telephony_provider,
    )
    session.add(call)
    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="agent",
        actor_id=principal.user_id,
        action="placed_outbound_call",
        resource_type="call",
        resource_id=call.id,
        metadata={"external_id": result.external_id},
    )
    await session.commit()
    return {"queued": True, "call_id": call.id, "external_id": result.external_id}

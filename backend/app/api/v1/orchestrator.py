"""Master orchestrator endpoint.

The default is a dry run: the plan is returned and nothing is dispatched. Only
`dry_run=false` persists queued AgentRun rows, and even then the agent's
autonomy level decides whether the step runs or waits for approval.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.security import Principal, current_principal
from app.schemas import OrchestratorPlan, OrchestratorRequest
from app.services.orchestrator import build_plan

router = APIRouter(prefix="/orchestrator", tags=["orchestrator"])


@router.post("/plan", response_model=OrchestratorPlan)
async def plan(
    payload: OrchestratorRequest,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> OrchestratorPlan:
    principal.require("agents:read")
    result = await build_plan(payload.instruction, tenant_id=principal.tenant_id, locale=payload.locale)

    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="requested_plan",
        resource_type="orchestrator",
        metadata={"intent": result.intent, "dry_run": payload.dry_run, "steps": len(result.steps)},
    )
    await session.commit()
    return result

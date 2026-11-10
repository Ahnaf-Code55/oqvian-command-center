"""AI workforce endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import tenant_session
from app.core.audit import record
from app.core.ratelimit import rate_limit
from app.core.security import Principal, current_principal
from app.models import Agent
from app.schemas import AgentOut, AgentUpdate

router = APIRouter(prefix="/agents", tags=["agents"])


@router.get("", response_model=list[AgentOut])
async def list_agents(
    department: str | None = Query(default=None),
    enabled: bool | None = Query(default=None),
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[Agent]:
    principal.require("agents:read")
    stmt = select(Agent).where(Agent.tenant_id == principal.tenant_id).order_by(Agent.department, Agent.name)
    if department:
        stmt = stmt.where(Agent.department == department)
    if enabled is not None:
        stmt = stmt.where(Agent.enabled.is_(enabled))
    return list((await session.execute(stmt)).scalars())


@router.get("/departments")
async def departments(
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> list[dict[str, object]]:
    principal.require("agents:read")
    agents = list(
        (await session.execute(select(Agent).where(Agent.tenant_id == principal.tenant_id))).scalars()
    )
    grouped: dict[str, dict[str, object]] = {}
    for agent in agents:
        bucket = grouped.setdefault(
            agent.department,
            {"department": agent.department, "agents": 0, "enabled": 0, "avg_success": 0.0, "_sum": 0.0},
        )
        bucket["agents"] = int(bucket["agents"]) + 1
        bucket["enabled"] = int(bucket["enabled"]) + (1 if agent.enabled else 0)
        bucket["_sum"] = float(bucket["_sum"]) + agent.success_rate
    for bucket in grouped.values():
        count = int(bucket["agents"]) or 1
        bucket["avg_success"] = round(float(bucket.pop("_sum")) / count, 3)
    return sorted(grouped.values(), key=lambda item: str(item["department"]))


@router.get("/{slug}", response_model=AgentOut)
async def get_agent(
    slug: str,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Agent:
    principal.require("agents:read")
    agent = (
        await session.execute(
            select(Agent).where(Agent.tenant_id == principal.tenant_id, Agent.slug == slug)
        )
    ).scalar_one_or_none()
    if agent is None:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@router.patch("/{slug}", response_model=AgentOut)
async def update_agent(
    slug: str,
    patch: AgentUpdate,
    session: AsyncSession = Depends(tenant_session),
    principal: Principal = Depends(current_principal),
) -> Agent:
    principal.require("agents:write")
    agent = (
        await session.execute(
            select(Agent).where(Agent.tenant_id == principal.tenant_id, Agent.slug == slug)
        )
    ).scalar_one_or_none()
    if agent is None:
        raise HTTPException(status_code=404, detail="Agent not found")

    changes = patch.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(agent, field, value)
    agent.status = "idle" if agent.enabled else "paused"

    await record(
        session,
        tenant_id=principal.tenant_id,
        actor_type="user",
        actor_id=principal.user_id,
        action="updated_agent",
        resource_type="agent",
        resource_id=agent.id,
        metadata={"slug": slug, "changes": changes},
    )
    await session.commit()
    await session.refresh(agent)
    return agent

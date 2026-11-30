"""Liveness and readiness probes.

`/health/live` never touches the database. `/health/ready` checks the database
and reports which integrations hold credentials, so an operator can see at a
glance what is real and what is still in demo mode.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.session import get_session
from app.services.adapters import ALL_ADAPTERS

router = APIRouter(tags=["health"])


@router.get("/health/live")
async def live() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/health/ready")
async def ready(session: AsyncSession = Depends(get_session)) -> dict[str, object]:
    database_ok = True
    database_detail = "ok"
    try:
        await session.execute(text("SELECT 1"))
    except Exception as exc:  # noqa: BLE001
        database_ok = False
        database_detail = "unavailable" if settings.is_production else f"error: {exc}"

    if settings.is_production:
        return {"status": "ok" if database_ok else "degraded"}

    return {
        "status": "ok" if database_ok else "degraded",
        "env": settings.env,
        "demo_mode": settings.demo_mode,
        "database": database_detail,
        "integrations": {adapter.provider: adapter.status()["status"] for adapter in ALL_ADAPTERS},
        "llm": "configured" if settings.llm_provider != "none" and settings.llm_api_key else "not_configured",
    }

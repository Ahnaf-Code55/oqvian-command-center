"""Integration status.

This endpoint reports the truth about each adapter: configured or not, and
which environment variables are missing. It never reports "connected" for an
adapter that has no credentials.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.core.config import settings
from app.core.security import Principal, current_principal
from app.services.adapters import ALL_ADAPTERS

router = APIRouter(prefix="/integrations", tags=["integrations"])


@router.get("")
async def list_integrations(principal: Principal = Depends(current_principal)) -> dict[str, object]:
    principal.require("analytics:read")
    return {
        "demo_mode": settings.demo_mode,
        "adapters": [adapter.status() for adapter in ALL_ADAPTERS],
        "capabilities": settings.integration_status(),
    }

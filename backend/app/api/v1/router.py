"""Aggregate API v1 router."""

from __future__ import annotations

from fastapi import APIRouter

from app.api.v1 import (
    agents,
    analytics,
    approvals,
    auth,
    calls,
    campaigns,
    content,
    conversations,
    health,
    integrations,
    knowledge,
    leads,
    notifications,
    orchestrator,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(agents.router)
api_router.include_router(leads.router)
api_router.include_router(conversations.router)
api_router.include_router(calls.router)
api_router.include_router(content.router)
api_router.include_router(campaigns.router)
api_router.include_router(approvals.router)
api_router.include_router(notifications.router)
api_router.include_router(analytics.router)
api_router.include_router(integrations.router)
api_router.include_router(knowledge.router)
api_router.include_router(orchestrator.router)

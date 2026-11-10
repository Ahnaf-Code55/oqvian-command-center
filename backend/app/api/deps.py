"""Shared FastAPI dependencies.

`tenant_session` is the important one: it opens a database session, installs
the caller's tenant into the Postgres session variable used by the Row Level
Security policies, and yields. Even if a route forgets a `tenant_id` filter,
RLS still confines it to the caller's rows.
"""

from __future__ import annotations

from collections.abc import AsyncIterator

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.ratelimit import rate_limit
from app.core.security import Principal, current_principal, require_scope
from app.db.session import SessionLocal, set_tenant


async def tenant_session(
    principal: Principal = Depends(current_principal),
) -> AsyncIterator[AsyncSession]:
    session = SessionLocal()
    try:
        await set_tenant(session, principal.tenant_id)
        yield session
    finally:
        await session.close()


# Convenience aliases used by routers.
AuthedPrincipal = Depends(current_principal)
TenantSession = Depends(tenant_session)
Guarded = Depends(rate_limit)

__all__ = [
    "AuthedPrincipal",
    "Guarded",
    "Principal",
    "TenantSession",
    "current_principal",
    "rate_limit",
    "require_scope",
    "tenant_session",
]

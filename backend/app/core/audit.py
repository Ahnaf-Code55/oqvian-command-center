"""Audit trail helper.

Every privileged action — human or agent — is written here. The table is
append-only from the application's point of view: no route exposes update or
delete, and the DB role used by the API has no DELETE grant on `audit_logs`
(see `infra/postgres/policies.sql`).
"""

from __future__ import annotations

import logging
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import AuditLog

log = logging.getLogger(__name__)


async def record(
    session: AsyncSession,
    *,
    tenant_id: str,
    actor_type: str,
    actor_id: str | None,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    ip_address: str | None = None,
    metadata: dict[str, Any] | None = None,
) -> AuditLog:
    entry = AuditLog(
        tenant_id=tenant_id,
        actor_type=actor_type,
        actor_id=actor_id,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        ip_address=ip_address,
        metadata_json=metadata or {},
    )
    session.add(entry)
    log.info("audit tenant=%s actor=%s/%s action=%s %s=%s",
             tenant_id, actor_type, actor_id, action, resource_type, resource_id)
    return entry

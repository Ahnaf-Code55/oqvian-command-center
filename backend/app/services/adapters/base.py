"""Adapter contract shared by every external integration.

Hard rules encoded here:

1. An adapter that lacks credentials reports `status = "not_configured"` and
   raises `IntegrationNotConfigured` on use. It never fabricates success.
2. Every outbound write is idempotent: callers pass a key so a retried webhook
   or job cannot double-post or double-charge.
3. `demo` mode is explicit in every response object (`simulated: true`).
"""

from __future__ import annotations

import hashlib
import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

import httpx

log = logging.getLogger(__name__)


class IntegrationNotConfigured(RuntimeError):
    pass


class IntegrationError(RuntimeError):
    pass


@dataclass(slots=True)
class AdapterResult:
    ok: bool
    external_id: str | None = None
    simulated: bool = False
    detail: str = ""
    payload: dict[str, Any] = field(default_factory=dict)


class BaseAdapter(ABC):
    provider: str = "base"
    category: str = "generic"
    required_settings: tuple[str, ...] = ()

    def __init__(self) -> None:
        self._client: httpx.AsyncClient | None = None
        self._seen_keys: set[str] = set()

    # ------------------------------------------------------------- status
    @property
    def configured(self) -> bool:
        from app.core.config import settings

        return all(bool(getattr(settings, key, None)) for key in self.required_settings)

    def status(self) -> dict[str, Any]:
        from app.core.config import settings

        return {
            "provider": self.provider,
            "category": self.category,
            "status": "configured" if self.configured else "not_configured",
            "missing": [k for k in self.required_settings if not getattr(settings, k, None)],
        }

    # ------------------------------------------------------------ helpers
    async def http(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=20)
        return self._client

    def idempotency_guard(self, key: str) -> None:
        digest = hashlib.sha256(key.encode()).hexdigest()
        if digest in self._seen_keys:
            raise IntegrationError(f"Duplicate operation ignored (idempotency key {digest[:12]})")
        self._seen_keys.add(digest)

    def _require(self) -> None:
        if not self.configured:
            raise IntegrationNotConfigured(
                f"{self.provider} is not configured. Set the required environment variables "
                "and reconnect the account from Settings → Integrations."
            )

    @staticmethod
    def now() -> datetime:
        return datetime.now(timezone.utc)

    @abstractmethod
    async def health(self) -> AdapterResult:
        """Cheap authenticated ping used by the Integrations page."""

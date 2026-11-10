"""Adapter registry.

`ALL_ADAPTERS` powers the Integrations page and the readiness probe. Order is
significant only for display.
"""

from __future__ import annotations

from app.services.adapters.base import (
    AdapterResult,
    BaseAdapter,
    IntegrationError,
    IntegrationNotConfigured,
)
from app.services.adapters.messaging import N8nAdapter, TelephonyAdapter, WhatsAppAdapter, n8n, telephony, whatsapp
from app.services.adapters.meta import MetaAdapter, meta

ALL_ADAPTERS: list[BaseAdapter] = [meta, whatsapp, telephony, n8n]

__all__ = [
    "ALL_ADAPTERS",
    "AdapterResult",
    "BaseAdapter",
    "IntegrationError",
    "IntegrationNotConfigured",
    "MetaAdapter",
    "N8nAdapter",
    "TelephonyAdapter",
    "WhatsAppAdapter",
    "meta",
    "n8n",
    "telephony",
    "whatsapp",
]

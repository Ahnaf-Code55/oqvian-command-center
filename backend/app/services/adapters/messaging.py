"""WhatsApp Cloud API and telephony adapters.

Telephony note for Bangladesh: no provider is assumed to offer BD local numbers
or Bangla TTS. The adapter reports exactly what is configured and refuses to
place a call otherwise. Outbound calling additionally requires
`OUTBOUND_CALLING_ENABLED=true` and per-contact consent recorded in CRM.
"""

from __future__ import annotations

import logging
from typing import Any

from app.core.config import settings
from app.services.adapters.base import (
    AdapterResult,
    BaseAdapter,
    IntegrationError,
    IntegrationNotConfigured,
)

log = logging.getLogger(__name__)


class WhatsAppAdapter(BaseAdapter):
    provider = "whatsapp_cloud"
    category = "messaging"
    required_settings = ("whatsapp_phone_number_id", "whatsapp_access_token")

    async def health(self) -> AdapterResult:
        if not self.configured:
            return AdapterResult(ok=False, detail="WhatsApp Cloud credentials missing")
        client = await self.http()
        response = await client.get(
            f"https://graph.facebook.com/v21.0/{settings.whatsapp_phone_number_id}",
            headers={"Authorization": f"Bearer {settings.whatsapp_access_token}"},
        )
        return AdapterResult(ok=response.status_code < 400, detail=response.text[:300])

    async def send_text(self, *, to: str, body: str, idempotency_key: str) -> AdapterResult:
        self._require()
        self.idempotency_guard(idempotency_key)
        client = await self.http()
        response = await client.post(
            f"https://graph.facebook.com/v21.0/{settings.whatsapp_phone_number_id}/messages",
            headers={"Authorization": f"Bearer {settings.whatsapp_access_token}"},
            json={
                "messaging_product": "whatsapp",
                "to": to.lstrip("+"),
                "type": "text",
                "text": {"body": body, "preview_url": False},
            },
        )
        if response.status_code >= 400:
            raise IntegrationError(response.text[:300])
        return AdapterResult(ok=True, external_id=response.json()["messages"][0]["id"])

    async def send_template(
        self, *, to: str, template: str, language: str, variables: list[str], idempotency_key: str
    ) -> AdapterResult:
        """Templates must be pre-approved by Meta before use."""
        self._require()
        self.idempotency_guard(idempotency_key)
        client = await self.http()
        response = await client.post(
            f"https://graph.facebook.com/v21.0/{settings.whatsapp_phone_number_id}/messages",
            headers={"Authorization": f"Bearer {settings.whatsapp_access_token}"},
            json={
                "messaging_product": "whatsapp",
                "to": to.lstrip("+"),
                "type": "template",
                "template": {
                    "name": template,
                    "language": {"code": language},
                    "components": [
                        {"type": "body", "parameters": [{"type": "text", "text": v} for v in variables]}
                    ],
                },
            },
        )
        if response.status_code >= 400:
            raise IntegrationError(response.text[:300])
        return AdapterResult(ok=True)


class TelephonyAdapter(BaseAdapter):
    provider = "telephony"
    category = "voice"
    required_settings = ("telephony_account_sid", "telephony_auth_token", "telephony_from_number")

    async def health(self) -> AdapterResult:
        if not self.configured:
            return AdapterResult(ok=False, detail="No telephony provider configured")
        return AdapterResult(
            ok=True,
            detail=f"Configured provider: {settings.telephony_provider}",
            payload={"from": settings.telephony_from_number},
        )

    async def capabilities(self) -> dict[str, Any]:
        """Report what the selected provider has actually confirmed for BD."""
        return {
            "provider": settings.telephony_provider,
            "bangladesh_numbers": "verify_with_provider",
            "bangla_tts": bool(settings.voice_ai_provider != "none" and settings.voice_ai_voice_id_bn),
            "english_tts": bool(settings.voice_ai_provider != "none" and settings.voice_ai_voice_id_en),
            "inbound": settings.telephony_provider != "none",
            "outbound": settings.outbound_calling_enabled,
        }

    async def place_outbound_call(
        self, *, to_number: str, webhook_url: str, consent_confirmed: bool
    ) -> AdapterResult:
        if not settings.outbound_calling_enabled:
            raise IntegrationNotConfigured(
                "Outbound calling is disabled for this organisation. Enable it in "
                "Settings → Autonomy after confirming consent and local regulations."
            )
        if not consent_confirmed:
            raise IntegrationError("Outbound call blocked: contact consent is not recorded")
        self._require()

        if settings.telephony_provider == "twilio":
            client = await self.http()
            response = await client.post(
                f"https://api.twilio.com/2010-04-01/Accounts/{settings.telephony_account_sid}/Calls.json",
                auth=(settings.telephony_account_sid or "", settings.telephony_auth_token or ""),
                data={
                    "To": to_number,
                    "From": settings.telephony_from_number,
                    "Url": webhook_url,
                    "MachineDetection": "Enable",
                },
            )
            if response.status_code >= 400:
                raise IntegrationError(response.text[:300])
            return AdapterResult(ok=True, external_id=response.json().get("sid"))

        raise IntegrationNotConfigured(
            f"Outbound calling is not implemented for provider '{settings.telephony_provider}'"
        )


class N8nAdapter(BaseAdapter):
    provider = "n8n"
    category = "automation"
    required_settings = ("n8n_base_url", "n8n_api_key")

    async def health(self) -> AdapterResult:
        if not self.configured:
            return AdapterResult(ok=False, detail="n8n is not connected")
        client = await self.http()
        response = await client.get(
            f"{settings.n8n_base_url}/api/v1/workflows",
            headers={"X-N8N-API-KEY": settings.n8n_api_key or ""},
        )
        return AdapterResult(ok=response.status_code < 400, detail=f"HTTP {response.status_code}")

    async def trigger_webhook(self, *, path: str, payload: dict[str, Any]) -> AdapterResult:
        self._require()
        client = await self.http()
        response = await client.post(
            f"{settings.n8n_base_url}/webhook/{path}",
            json=payload,
            headers={"X-N8N-API-KEY": settings.n8n_api_key or ""},
        )
        if response.status_code >= 400:
            raise IntegrationError(f"n8n webhook failed: {response.text[:200]}")
        return AdapterResult(ok=True, detail="Workflow triggered")


whatsapp = WhatsAppAdapter()
telephony = TelephonyAdapter()
n8n = N8nAdapter()

"""Meta Graph API adapter — Pages, Messenger, Instagram, Marketing API.

Uses only official, authorized Graph API endpoints. No browser automation, no
scraping, no unofficial token workarounds. Every write respects the app's
granted scopes; if a scope is missing the call fails loudly with the Graph
error message instead of being retried blindly.
"""

from __future__ import annotations

import logging
from typing import Any

from app.core.config import settings
from app.services.adapters.base import AdapterResult, BaseAdapter, IntegrationError

log = logging.getLogger(__name__)

GRAPH = "https://graph.facebook.com/v21.0"


class MetaAdapter(BaseAdapter):
    provider = "meta"
    category = "social"
    required_settings = ("meta_app_id", "meta_page_access_token")

    async def health(self) -> AdapterResult:
        if not self.configured:
            return AdapterResult(ok=False, detail="Meta app credentials missing")
        client = await self.http()
        response = await client.get(
            f"{GRAPH}/me", params={"access_token": settings.meta_page_access_token}
        )
        if response.status_code >= 400:
            return AdapterResult(ok=False, detail=response.text[:400])
        return AdapterResult(ok=True, detail="Page token valid", payload=response.json())

    # ------------------------------------------------------------- pages
    async def list_pages(self) -> list[dict[str, Any]]:
        self._require()
        client = await self.http()
        response = await client.get(
            f"{GRAPH}/me/accounts",
            params={
                "access_token": settings.meta_page_access_token,
                "fields": "id,name,category,followers_count,link",
            },
        )
        response.raise_for_status()
        return response.json().get("data", [])

    # --------------------------------------------------------- publishing
    async def publish_post(
        self,
        *,
        page_id: str,
        caption: str,
        media_url: str | None = None,
        idempotency_key: str,
    ) -> AdapterResult:
        self._require()
        self.idempotency_guard(idempotency_key)
        client = await self.http()

        if media_url:
            endpoint = f"{GRAPH}/{page_id}/photos"
            payload = {"url": media_url, "caption": caption}
        else:
            endpoint = f"{GRAPH}/{page_id}/feed"
            payload = {"message": caption}

        response = await client.post(
            endpoint, data={**payload, "access_token": settings.meta_page_access_token}
        )
        if response.status_code >= 400:
            log.error("meta.publish failed %s", response.text[:500])
            raise IntegrationError(f"Meta rejected the post: {response.text[:300]}")
        data = response.json()
        return AdapterResult(
            ok=True,
            external_id=data.get("id"),
            detail="Published to Facebook Page",
            payload=data,
        )

    # ---------------------------------------------------------- messenger
    async def send_message(self, *, psid: str, text: str, idempotency_key: str) -> AdapterResult:
        self._require()
        self.idempotency_guard(idempotency_key)
        client = await self.http()
        response = await client.post(
            f"{GRAPH}/me/messages",
            params={"access_token": settings.meta_page_access_token},
            json={
                "recipient": {"id": psid},
                "messaging_type": "RESPONSE",
                "message": {"text": text},
            },
        )
        if response.status_code >= 400:
            raise IntegrationError(f"Messenger send failed: {response.text[:300]}")
        return AdapterResult(ok=True, external_id=response.json().get("message_id"))

    async def reply_to_comment(
        self, *, comment_id: str, message: str, idempotency_key: str
    ) -> AdapterResult:
        self._require()
        self.idempotency_guard(idempotency_key)
        client = await self.http()
        response = await client.post(
            f"{GRAPH}/{comment_id}/comments",
            data={"message": message, "access_token": settings.meta_page_access_token},
        )
        if response.status_code >= 400:
            raise IntegrationError(f"Comment reply failed: {response.text[:300]}")
        return AdapterResult(ok=True, external_id=response.json().get("id"))

    # -------------------------------------------------------------- ads
    async def campaign_insights(self, *, campaign_id: str) -> dict[str, Any]:
        self._require()
        client = await self.http()
        response = await client.get(
            f"{GRAPH}/{campaign_id}/insights",
            params={
                "access_token": settings.meta_page_access_token,
                "fields": "spend,impressions,reach,clicks,ctr,cpc,actions",
                "date_preset": "last_30d",
            },
        )
        response.raise_for_status()
        rows = response.json().get("data", [])
        return rows[0] if rows else {}

    async def update_campaign_budget(self, *, campaign_id: str, daily_budget_bdt: float) -> AdapterResult:
        """Budget is sent in the ad account's minor currency unit.

        Guardrails (daily/monthly caps, approval) are enforced *before* this
        method is called — see `app/api/v1/campaigns.py`.
        """
        self._require()
        client = await self.http()
        if settings.max_daily_ad_spend_bdt and daily_budget_bdt > settings.max_daily_ad_spend_bdt:
            raise IntegrationError("Daily budget exceeds the organisation's hard cap")
        response = await client.post(
            f"{GRAPH}/{campaign_id}",
            data={
                "daily_budget": int(round(daily_budget_bdt * 100)),
                "access_token": settings.meta_page_access_token,
            },
        )
        if response.status_code >= 400:
            raise IntegrationError(f"Budget update rejected: {response.text[:300]}")
        return AdapterResult(ok=True, detail="Budget updated", payload=response.json())


meta = MetaAdapter()

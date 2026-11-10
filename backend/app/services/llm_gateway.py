"""Provider-agnostic LLM gateway.

Every agent shares this gateway; an "agent" is a configuration (system prompt,
tools, temperature, autonomy level) — not a separate model instance. This keeps
cost predictable and makes model swaps a one-line change.

When no provider key is configured the gateway returns an explicit
`LLMUnavailable` result rather than inventing an answer. Callers must handle it.
"""

from __future__ import annotations

import asyncio
import json
import logging
from dataclasses import dataclass, field
from typing import Any

import httpx

from app.core.config import settings

log = logging.getLogger(__name__)


class LLMUnavailable(RuntimeError):
    """Raised when the gateway cannot reach a configured provider."""


@dataclass(slots=True)
class LLMResult:
    text: str
    model: str
    tokens_in: int
    tokens_out: int
    cost_bdt: float
    latency_ms: int
    raw: dict[str, Any] = field(default_factory=dict)


# Rough BDT per 1K tokens; replace with provider invoices in production.
_PRICE_PER_1K_BDT = {"fast": 0.12, "default": 0.9}


class LLMGateway:
    def __init__(self) -> None:
        self._client: httpx.AsyncClient | None = None

    async def _http(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=settings.llm_timeout_seconds)
        return self._client

    @property
    def configured(self) -> bool:
        return settings.llm_provider != "none" and bool(settings.llm_api_key)

    async def complete(
        self,
        *,
        system: str,
        messages: list[dict[str, str]],
        model: str | None = None,
        temperature: float = 0.3,
        json_schema: dict[str, Any] | None = None,
        tenant_id: str,
        agent_slug: str,
    ) -> LLMResult:
        if not self.configured:
            raise LLMUnavailable(
                "No LLM provider is configured. Set LLM_PROVIDER and LLM_API_KEY, "
                "or keep the platform in demo mode."
            )

        model = model or settings.llm_default_model
        payload: dict[str, Any] = {
            "model": model,
            "messages": [{"role": "system", "content": system}, *messages],
            "temperature": temperature,
        }
        if json_schema:
            payload["response_format"] = {
                "type": "json_schema",
                "json_schema": {"name": "result", "schema": json_schema, "strict": True},
            }

        started = asyncio.get_event_loop().time()
        last_error: Exception | None = None

        for attempt in range(settings.llm_max_retries + 1):
            try:
                response = await self._call_provider(payload, model)
                latency_ms = int((asyncio.get_event_loop().time() - started) * 1000)
                usage = response.get("usage", {})
                tokens_in = int(usage.get("prompt_tokens", 0))
                tokens_out = int(usage.get("completion_tokens", 0))
                price = _PRICE_PER_1K_BDT["fast" if "nano" in model or "mini" in model else "default"]
                log.info(
                    "llm.complete tenant=%s agent=%s model=%s in=%s out=%s",
                    tenant_id, agent_slug, model, tokens_in, tokens_out,
                )
                return LLMResult(
                    text=response["choices"][0]["message"]["content"],
                    model=model,
                    tokens_in=tokens_in,
                    tokens_out=tokens_out,
                    cost_bdt=round((tokens_in + tokens_out) / 1000 * price, 4),
                    latency_ms=latency_ms,
                    raw=response,
                )
            except Exception as exc:  # noqa: BLE001
                last_error = exc
                log.warning("llm.attempt %s failed: %s", attempt + 1, exc)
                await asyncio.sleep(0.6 * (attempt + 1))

        raise LLMUnavailable(f"LLM provider failed after retries: {last_error}")

    async def _call_provider(self, payload: dict[str, Any], model: str) -> dict[str, Any]:
        client = await self._http()
        if settings.llm_provider in {"openai", "azure", "local"}:
            base = settings.llm_base_url or "https://api.openai.com/v1"
            response = await client.post(
                f"{base}/chat/completions",
                headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                json=payload,
            )
            response.raise_for_status()
            return response.json()

        if settings.llm_provider == "anthropic":
            # Translate the OpenAI-style payload to the Messages API.
            system = payload["messages"][0]["content"]
            rest = [m for m in payload["messages"] if m["role"] != "system"]
            response = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": settings.llm_api_key or "",
                    "anthropic-version": "2023-06-01",
                },
                json={
                    "model": model,
                    "system": system,
                    "messages": rest,
                    "max_tokens": 2048,
                    "temperature": payload.get("temperature", 0.3),
                },
            )
            response.raise_for_status()
            data = response.json()
            return {
                "choices": [{"message": {"content": data["content"][0]["text"]}}],
                "usage": {
                    "prompt_tokens": data["usage"]["input_tokens"],
                    "completion_tokens": data["usage"]["output_tokens"],
                },
            }

        raise LLMUnavailable(f"Unsupported provider '{settings.llm_provider}'")

    async def structured(
        self, *, schema: dict[str, Any], system: str, user: str, **kwargs: Any
    ) -> dict[str, Any]:
        result = await self.complete(
            system=system,
            messages=[{"role": "user", "content": user}],
            json_schema=schema,
            **kwargs,
        )
        try:
            return json.loads(result.text)
        except json.JSONDecodeError as exc:
            raise LLMUnavailable("Model returned prose instead of the requested JSON") from exc


gateway = LLMGateway()

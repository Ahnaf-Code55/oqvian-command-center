"""Application configuration.

All values come from environment variables (12-factor). No secret is ever
hardcoded; `.env.example` documents every variable. In `demo` mode the
platform boots with SQLite and simulated adapters so the product can be
evaluated without a single external credential.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _function_type_probe() -> None:
    pass


class Settings(BaseSettings):
    # Cython-compiled methods are not plain functions, so pydantic has to be
    # told to ignore their type or the compiled image fails at import.
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        ignored_types=(type(_function_type_probe),),
    )

    # ---------------------------------------------------------------- core
    app_name: str = "AI Business Command Center"
    vendor_name: str = "OQVIAN"
    env: Literal["development", "staging", "production"] = "development"
    api_v1_prefix: str = "/api/v1"
    secret_key: str = Field(default="dev-only-change-me", min_length=8)
    access_token_ttl_minutes: int = 60
    refresh_token_ttl_days: int = 14
    cors_origins: str = "http://localhost:3000"

    # ------------------------------------------------------------ database
    database_url: str = "sqlite+aiosqlite:///./oqvian.db"
    redis_url: str = "redis://localhost:6379/0"

    # ---------------------------------------------------------- ai gateway
    llm_provider: Literal["openai", "anthropic", "azure", "local", "none"] = "none"
    llm_api_key: str | None = None
    llm_base_url: str | None = None
    llm_default_model: str = "gpt-4.1-mini"
    llm_fast_model: str = "gpt-4.1-nano"
    llm_timeout_seconds: int = 60
    llm_max_retries: int = 2

    # --------------------------------------------------------- integrations
    # Meta (Facebook Pages, Messenger, Instagram, Marketing API)
    meta_app_id: str | None = None
    meta_app_secret: str | None = None
    meta_verify_token: str | None = None
    meta_page_access_token: str | None = None
    meta_ad_account_id: str | None = None

    # WhatsApp Cloud API
    whatsapp_phone_number_id: str | None = None
    whatsapp_access_token: str | None = None
    whatsapp_verify_token: str | None = None

    # Telephony / voice AI (Bangladesh-capable providers only when verified)
    telephony_provider: Literal["none", "twilio", "bics", "local_sip"] = "none"
    telephony_account_sid: str | None = None
    telephony_auth_token: str | None = None
    telephony_from_number: str | None = None
    voice_ai_provider: Literal["none", "elevenlabs", "azure_speech", "google"] = "none"
    voice_ai_api_key: str | None = None
    voice_ai_voice_id_bn: str | None = None
    voice_ai_voice_id_en: str | None = None

    # Email / calendar / automation
    smtp_url: str | None = None
    n8n_base_url: str | None = None
    n8n_api_key: str | None = None

    # ------------------------------------------------------------ guardrails
    demo_mode: bool = True
    max_daily_ad_spend_bdt: int = 5_000
    max_monthly_ad_spend_bdt: int = 80_000
    outbound_calling_enabled: bool = False
    rate_limit_per_minute: int = 120
    audit_retention_days: int = 365

    @field_validator("secret_key")
    @classmethod
    def _reject_default_in_production(cls, value: str, info):
        env = (info.data or {}).get("env", "development")
        if env == "production":
            if value in {"dev-only-change-me", "changeme", "secret"} or len(value) < 32:
                raise ValueError(
                    "SECRET_KEY must be replaced with a random >=32-character secret in production"
                )
        return value

    @property
    def is_production(self) -> bool:
        return self.env == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_demo(self) -> bool:
        return self.demo_mode

    def integration_status(self) -> dict[str, bool]:
        """Which adapters have credentials. Used by the Integrations page."""
        return {
            "meta_pages": bool(self.meta_app_id and self.meta_page_access_token),
            "meta_messenger": bool(self.meta_app_secret and self.meta_verify_token),
            "meta_ads": bool(self.meta_ad_account_id),
            "whatsapp": bool(self.whatsapp_phone_number_id and self.whatsapp_access_token),
            "telephony": bool(self.telephony_provider != "none" and self.telephony_auth_token),
            "voice_ai": bool(self.voice_ai_provider != "none" and self.voice_ai_api_key),
            "llm": bool(self.llm_provider != "none" and self.llm_api_key),
            "n8n": bool(self.n8n_base_url and self.n8n_api_key),
            "email": bool(self.smtp_url),
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()

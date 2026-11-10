"""Pydantic schemas for request/response contracts."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

BD_PHONE = r"^\+8801[3-9]\d{8}$"


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ------------------------------------------------------------------- auth
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    tenant_slug: str | None = None


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class MeResponse(BaseModel):
    id: str
    email: str
    full_name: str
    role: str
    tenant_id: str
    tenant_name: str
    locale: str
    timezone: str
    currency: str


# ------------------------------------------------------------------ agent
class AgentOut(ORMModel):
    id: str
    slug: str
    name: str
    name_bn: str | None
    department: str
    role: str
    description: str
    status: str
    enabled: bool
    model: str
    autonomy_level: str
    requires_approval: bool
    tools: list[str]
    success_rate: float
    tasks_completed: int
    avg_latency_ms: int
    last_active_at: datetime | None


class AgentUpdate(BaseModel):
    enabled: bool | None = None
    autonomy_level: Literal["readonly", "recommend", "approve", "autonomous"] | None = None
    requires_approval: bool | None = None
    model: str | None = None
    tools: list[str] | None = None
    knowledge_scope: list[str] | None = None


# ------------------------------------------------------------------- lead
class LeadCreate(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    phone: str | None = Field(default=None, pattern=BD_PHONE)
    email: EmailStr | None = None
    location: str | None = None
    locale: Literal["bn", "en"] = "bn"
    source: str = "manual"
    requirement: str | None = None
    value_bdt: float = 0

    @field_validator("phone", mode="before")
    @classmethod
    def _normalise_bd_phone(cls, value: str | None) -> str | None:
        if not value:
            return None
        digits = "".join(ch for ch in value if ch.isdigit())
        if digits.startswith("880"):
            return "+" + digits
        if digits.startswith("0"):
            return "+88" + digits
        return "+880" + digits if len(digits) == 10 else value


class LeadOut(ORMModel):
    id: str
    name: str
    phone: str | None
    email: str | None
    location: str | None
    locale: str
    source: str
    requirement: str | None
    score: int
    stage: str
    value_bdt: float
    tags: list[str]
    next_follow_up_at: datetime | None


class LeadStageUpdate(BaseModel):
    stage: Literal[
        "new", "contacted", "qualified", "consultation", "proposal",
        "negotiation", "converted", "lost",
    ]
    note: str | None = None


# ----------------------------------------------------------- conversation
class MessageOut(ORMModel):
    id: str
    direction: str
    author_type: str
    author_name: str
    body: str
    locale: str
    created_at: datetime


class ConversationOut(ORMModel):
    id: str
    channel: str
    status: str
    sentiment: str
    qualification_score: int
    unread: int
    tags: list[str]
    last_message_at: datetime | None


class ReplyRequest(BaseModel):
    body: str = Field(min_length=1, max_length=4000)
    locale: Literal["bn", "en"] = "bn"
    send_as: Literal["ai", "human"] = "human"


# ------------------------------------------------------------------- call
class CallOut(ORMModel):
    id: str
    direction: str
    from_number: str
    to_number: str
    status: str
    outcome: str | None
    duration_seconds: int
    locale: str
    provider: str
    summary: str | None
    sentiment: str
    cost_bdt: float


# ---------------------------------------------------------------- content
class ContentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    platform: Literal["facebook", "instagram", "both"]
    caption: str = Field(min_length=3)
    caption_bn: str | None = None
    hashtags: list[str] = Field(default_factory=list, max_length=30)
    scheduled_for: datetime | None = None
    media_kind: Literal["image", "video", "carousel", "text"] = "image"
    author_agent_id: str | None = None


class ContentOut(ORMModel):
    id: str
    title: str
    platform: str
    caption: str
    caption_bn: str | None
    hashtags: list[str]
    status: str
    approval_state: str
    scheduled_for: datetime | None
    media_kind: str


# --------------------------------------------------------------- campaign
class CampaignOut(ORMModel):
    id: str
    name: str
    objective: str
    status: str
    daily_budget_bdt: float
    spent_bdt: float
    impressions: int
    clicks: int
    leads: int
    conversions: int
    revenue_bdt: float


class BudgetChange(BaseModel):
    daily_budget_bdt: float = Field(gt=0, le=50_000)
    reason: str = Field(min_length=10)


# --------------------------------------------------------------- approval
class ApprovalOut(ORMModel):
    id: str
    kind: str
    title: str
    summary: str
    risk: str
    status: str
    payload: dict[str, Any]
    created_at: datetime


class ApprovalDecision(BaseModel):
    action: Literal["approve", "reject", "request_revision", "assign_to_human"]
    note: str | None = Field(default=None, max_length=1000)


# ------------------------------------------------------------ orchestrator
class OrchestratorRequest(BaseModel):
    instruction: str = Field(min_length=5, max_length=2000)
    locale: Literal["bn", "en"] = "en"
    dry_run: bool = True


class TaskPlanStep(BaseModel):
    order: int
    agent_slug: str
    agent_name: str
    action: str
    requires_approval: bool
    estimated_seconds: int


class OrchestratorPlan(BaseModel):
    intent: str
    summary: str
    confidence: float = Field(ge=0, le=1)
    steps: list[TaskPlanStep]
    blockers: list[str] = Field(default_factory=list)
    demo_mode: bool = True


# -------------------------------------------------------------- analytics
class KpiCard(BaseModel):
    key: str
    label: str
    value: float
    unit: str
    delta_pct: float
    source: Literal["measured", "estimated", "demo"]

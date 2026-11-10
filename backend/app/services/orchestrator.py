"""Master orchestrator.

Turns a natural-language instruction into a task plan across specialist agents.
Two execution modes:

* `dry_run=True` (default) — returns the plan only. Nothing is dispatched.
* `dry_run=False` — persists AgentRun rows in `queued` state. External side
  effects only happen through adapters that are configured AND permitted by the
  agent's autonomy level; otherwise the run stops at `awaiting_approval`.

The rule planner below is deterministic and auditable. When an LLM is
configured, `llm_plan` refines intent + wording, but the tool/agent catalogue
is always enforced by the rule planner, so a hallucinated agent slug cannot be
dispatched.
"""

from __future__ import annotations

import re
from dataclasses import dataclass

from app.schemas import OrchestratorPlan, TaskPlanStep
from app.services.llm_gateway import LLMUnavailable, gateway

AGENT_CATALOGUE: dict[str, str] = {
    "marketing-strategist": "Marketing Strategist",
    "market-research": "Market Research Agent",
    "competitor-research": "Competitor Research Agent",
    "content-planner": "Content Planner",
    "ai-copywriter": "AI Copywriter",
    "creative-director": "Creative Director",
    "image-generation": "Image Generation Agent",
    "video-content": "Video Content Agent",
    "social-publisher": "Social Media Publisher",
    "comment-management": "Comment Management Agent",
    "community-engagement": "Community Engagement Agent",
    "spam-detection": "Spam Detection Agent",
    "reputation-management": "Reputation Management Agent",
    "messenger-support": "Messenger Support Agent",
    "customer-inquiry": "Customer Inquiry Agent",
    "complaint-resolution": "Complaint Resolution Agent",
    "customer-escalation": "Customer Escalation Agent",
    "incoming-call": "Incoming Call Agent",
    "outbound-calling": "Outbound Calling Agent",
    "voice-sales": "Voice Sales Agent",
    "appointment-booking": "Appointment Booking Agent",
    "call-analysis": "Call Analysis Agent",
    "lead-capture": "Lead Capture Agent",
    "lead-qualification": "Lead Qualification Agent",
    "sales-consultant": "Sales Consultant Agent",
    "sales-followup": "Sales Follow-up Agent",
    "conversion-optimization": "Conversion Optimization Agent",
    "campaign-analyst": "Campaign Analyst",
    "advertising-strategist": "Advertising Strategist",
    "campaign-optimization": "Campaign Optimization Agent",
    "business-intelligence": "Business Intelligence Agent",
    "business-strategy": "Business Strategy Consultant",
    "competitor-intelligence": "Competitor Intelligence Agent",
    "performance-analyst": "Performance Analyst",
}

INTENTS: list[tuple[str, list[str], list[tuple[str, str]]]] = [
    (
        "campaign_creation",
        ["campaign", "ad", "boost", "promote", "advert", "বিজ্ঞাপন", "ক্যাম্পেইন"],
        [
            ("market-research", "Identify the audience segment and competing offers"),
            ("advertising-strategist", "Draft campaign objective, budget split and targeting"),
            ("ai-copywriter", "Write Bangla + English ad copy variants"),
            ("creative-director", "Produce three creative directions"),
            ("campaign-analyst", "Attach a measurement plan and success thresholds"),
        ],
    ),
    (
        "content_calendar",
        ["content", "calendar", "post", "schedule", "কনটেন্ট", "পোস্ট", "ক্যালেন্ডার"],
        [
            ("content-planner", "Build a 7-day bilingual content calendar"),
            ("ai-copywriter", "Write captions for each planned slot"),
            ("social-publisher", "Queue approved slots for publishing"),
        ],
    ),
    (
        "lead_followup",
        ["lead", "follow up", "follow-up", "prospect", "লিড", "ফলো"],
        [
            ("lead-qualification", "Re-score stale leads using conversation intent signals"),
            ("sales-followup", "Draft consent-compliant follow-up messages"),
            ("appointment-booking", "Offer consultation slots to qualified leads"),
        ],
    ),
    (
        "performance_review",
        ["analyse", "analyze", "performance", "report", "why", "decrease", "drop", "বিশ্লেষণ", "রিপোর্ট"],
        [
            ("performance-analyst", "Pull the last 30 days of channel performance"),
            ("business-intelligence", "Attribute changes to spend, creative and response time"),
            ("business-strategy", "Produce three prioritised recommendations"),
        ],
    ),
    (
        "customer_support",
        ["conversation", "inbox", "message", "complaint", "support", "গ্রাহক", "অভিযোগ"],
        [
            ("customer-inquiry", "Cluster open conversations by intent"),
            ("messenger-support", "Draft replies grounded in the knowledge base"),
            ("complaint-resolution", "Flag conversations that need human escalation"),
        ],
    ),
    (
        "voice_operation",
        ["call", "voice", "phone", "কল", "ফোন"],
        [
            ("call-analysis", "Summarise today's calls and extract objections"),
            ("incoming-call", "Confirm the inbound call script is current"),
            ("appointment-booking", "Book callbacks for unresolved enquiries"),
        ],
    ),
]

DEFAULT_INTENT = (
    "general_operations",
    [
        ("business-intelligence", "Clarify the request against current business data"),
        ("business-strategy", "Propose the smallest useful next action"),
    ],
)

HIGH_RISK = {"campaign_creation", "voice_operation"}


@dataclass(slots=True)
class PlannerOutput:
    intent: str
    steps: list[TaskPlanStep]
    confidence: float
    blockers: list[str]


def _matched_intent(instruction: str) -> tuple[str, list[tuple[str, str]], float]:
    text = instruction.lower()
    best: tuple[str, list[tuple[str, str]], float] = (*DEFAULT_INTENT, 0.45)
    best_hits = 0
    for name, keywords, steps in INTENTS:
        hits = sum(1 for kw in keywords if kw in text)
        if hits > best_hits:
            best_hits = hits
            best = (name, steps, min(0.6 + 0.1 * hits, 0.95))
    return best


def plan(instruction: str) -> PlannerOutput:
    intent, steps, confidence = _matched_intent(instruction)
    plan_steps: list[TaskPlanStep] = []
    for index, (slug, action) in enumerate(steps, start=1):
        if slug not in AGENT_CATALOGUE:
            continue
        needs_approval = intent in HIGH_RISK or index == 1
        plan_steps.append(
            TaskPlanStep(
                order=index,
                agent_slug=slug,
                agent_name=AGENT_CATALOGUE[slug],
                action=action,
                requires_approval=needs_approval,
                estimated_seconds=45 + index * 30,
            )
        )

    blockers: list[str] = []
    if intent in HIGH_RISK:
        blockers.append("Requires owner approval before any spend or outbound call.")
    if intent == "voice_operation":
        blockers.append("Telephony provider is not configured; calls cannot be placed.")
    if re.search(r"(refund|payment|transfer money|রিফান্ড)", instruction, re.I):
        blockers.append("Financial actions are always human-approved — no agent may execute them.")

    return PlannerOutput(intent=intent, steps=plan_steps, confidence=confidence, blockers=blockers)


PLAN_JSON_SCHEMA = {
    "type": "object",
    "properties": {
        "intent": {"type": "string"},
        "summary": {"type": "string"},
        "confidence": {"type": "number"},
    },
    "required": ["intent", "summary", "confidence"],
    "additionalProperties": False,
}


async def build_plan(instruction: str, *, tenant_id: str, locale: str = "en") -> OrchestratorPlan:
    """Deterministic plan, optionally narrated by the LLM."""
    base = plan(instruction)
    summary = (
        f"{len(base.steps)} agents will handle this request. "
        f"Detected intent: {base.intent.replace('_', ' ')}."
    )

    if gateway.configured:
        try:
            refined = await gateway.structured(
                schema=PLAN_JSON_SCHEMA,
                system=(
                    "You are the master orchestrator of an AI business workforce. "
                    "Summarise the plan for a Bangladeshi business owner in one or two "
                    "sentences. Never claim an action has been executed."
                ),
                user=instruction,
                tenant_id=tenant_id,
                agent_slug="master-orchestrator",
            )
            summary = str(refined.get("summary") or summary)
        except LLMUnavailable:
            summary += " (LLM narration unavailable; deterministic plan shown.)"

    return OrchestratorPlan(
        intent=base.intent,
        summary=summary,
        confidence=round(base.confidence, 2),
        steps=base.steps,
        blockers=base.blockers,
        demo_mode=not gateway.configured,
    )

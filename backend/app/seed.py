"""Demo seed.

Creates one fully-populated tenant (Rongdhonu Interiors Ltd.) so the platform
is usable the moment it boots. Every row is illustrative data — the frontend
labels it as such. Run directly with:

    python -m app.seed          # create if the database is empty
    python -m app.seed --reset  # drop and recreate every table first
"""

from __future__ import annotations

import argparse
import asyncio
import os
import random
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine, init_models
from app.models import (
    Agent,
    AgentMemory,
    Approval,
    AuditLog,
    Call,
    Campaign,
    ContentItem,
    Conversation,
    Customer,
    Integration,
    KnowledgeDocument,
    Lead,
    Membership,
    Message,
    Notification,
    Organization,
    SocialAccount,
    UsageRecord,
    User,
    Workflow,
)

rng = random.Random(20261110)
NOW = datetime(2026, 11, 10, 9, 0, tzinfo=timezone.utc)


def ago(**kwargs) -> datetime:
    return NOW - timedelta(**kwargs)


DEPARTMENTS: dict[str, list[tuple[str, str, str]]] = {
    "marketing": [
        ("marketing-strategist", "Marketing Strategist", "Owns the quarterly marketing plan"),
        ("market-research", "Market Research Agent", "Tracks demand, pricing and seasonality"),
        ("competitor-research", "Competitor Research Agent", "Monitors competitor offers daily"),
        ("content-planner", "Content Planner", "Builds the bilingual content calendar"),
        ("ai-copywriter", "AI Copywriter", "Writes Bangla and English captions"),
        ("creative-director", "Creative Director", "Sets visual direction and reviews assets"),
        ("image-generation", "Image Generation Agent", "Produces creative variants"),
        ("video-content", "Video Content Agent", "Turns products into short vertical video"),
        ("social-publisher", "Social Media Publisher", "Publishes approved posts"),
    ],
    "community": [
        ("comment-management", "Comment Management Agent", "Replies to comments within minutes"),
        ("community-engagement", "Community Engagement Agent", "Nurtures top fans and groups"),
        ("spam-detection", "Spam Detection Agent", "Filters spam and abuse"),
        ("reputation-management", "Reputation Management Agent", "Watches sentiment and reviews"),
    ],
    "support": [
        ("messenger-support", "Messenger Support Agent", "Answers Messenger enquiries"),
        ("customer-inquiry", "Customer Inquiry Agent", "Handles WhatsApp and web chat"),
        ("complaint-resolution", "Complaint Resolution Agent", "Resolves delivery and quality complaints"),
        ("customer-escalation", "Customer Escalation Agent", "Hands sensitive cases to humans"),
    ],
    "voice": [
        ("incoming-call", "Incoming Call Agent", "Answers inbound calls in Bangla"),
        ("outbound-calling", "Outbound Calling Agent", "Calls consented leads"),
        ("voice-sales", "Voice Sales Agent", "Converts warm callers"),
        ("appointment-booking", "Appointment Booking Agent", "Books site-visit slots"),
        ("call-analysis", "Call Analysis Agent", "Summarises calls and objections"),
    ],
    "sales": [
        ("lead-capture", "Lead Capture Agent", "Captures and de-duplicates leads"),
        ("lead-qualification", "Lead Qualification Agent", "Scores intent and budget"),
        ("sales-consultant", "Sales Consultant Agent", "Drafts quotes and options"),
        ("sales-followup", "Sales Follow-up Agent", "Runs consent-compliant follow-ups"),
        ("conversion-optimization", "Conversion Optimization Agent", "Finds drop-off causes"),
    ],
    "advertising": [
        ("campaign-analyst", "Campaign Analyst", "Reads performance and cost per lead"),
        ("advertising-strategist", "Advertising Strategist", "Designs audience and creative tests"),
        ("campaign-optimization", "Campaign Optimization Agent", "Proposes budget shifts"),
    ],
    "consultancy": [
        ("business-intelligence", "Business Intelligence Agent", "Produces the daily owner report"),
        ("business-strategy", "Business Strategy Consultant", "Recommends growth moves"),
        ("competitor-intelligence", "Competitor Intelligence Agent", "Tracks rival pricing"),
        ("performance-analyst", "Performance Analyst", "Explains metric movements"),
    ],
}

FIRST = ["Arif", "Nusrat", "Tanvir", "Nabila", "Sabbir", "Rumana", "Farhan", "Mehjabin", "Rakib", "Sumaiya", "Imran", "Tasnim", "Shakib", "Anika", "Rezaul", "Jannat"]
LAST = ["Rahman", "Chowdhury", "Ahmed", "Karim", "Hossain", "Haque", "Kabir", "Islam", "Akter", "Sarker", "Mahmud", "Bhuiyan"]
AREAS = ["Dhaka", "Chattogram", "Sylhet", "Khulna", "Rajshahi", "Barishal", "Gazipur", "Narayanganj"]
REQUIREMENTS = [
    "Full modular kitchen for a 3-bedroom flat in Dhanmondi",
    "Wardrobe and study unit for a new apartment",
    "Complete interior for a 1,600 sq ft duplex",
    "Living room renovation, budget around 8 lakh",
    "Office interior for a 12-person startup",
    "Hotel lobby and 8 rooms, phased delivery",
    "Master bedroom makeover with false ceiling",
    "Kitchen refit — needs delivery before Eid",
    "Full flat furnishing, moving in next month",
    "Restaurant fit-out with custom seating",
]


async def _exists(session: AsyncSession, model) -> bool:
    return bool((await session.execute(select(func.count()).select_from(model))).scalar_one())


async def seed(session: AsyncSession) -> dict[str, int]:
    counts: dict[str, int] = {}

    org = Organization(
        name="Rongdhonu Interiors Ltd.",
        slug="rongdhonu",
        industry="Interior design & modular furniture",
        plan="scale",
        status="active",
        settings={
            "daily_spend_cap_bdt": 5000,
            "monthly_spend_cap_bdt": 80000,
            "outbound_calling_enabled": False,
            "recording_consent_required": True,
        },
    )
    session.add(org)

    # The documented demo password applies to local development only.
    default_password = "oqvian-demo" if settings.env == "development" else secrets.token_urlsafe(18)
    bootstrap_password = os.environ.get("OQVIAN_DEMO_PASSWORD") or default_password

    owner = User(
        email="arif@rongdhonu.com.bd",
        full_name="Arif Rahman Chowdhury",
        password_hash=hash_password(bootstrap_password),
        locale="bn",
        mfa_enabled=True,
        last_login_at=ago(hours=1),
    )
    session.add(owner)
    await session.flush()

    session.add(Membership(user_id=owner.id, tenant_id=org.id, role="owner", accepted_at=ago(days=214)))

    for name, email, role in [
        ("Nusrat Jahan", "nusrat@rongdhonu.com.bd", "manager"),
        ("Tanvir Ahmed", "tanvir@rongdhonu.com.bd", "manager"),
        ("Nabila Karim", "nabila@rongdhonu.com.bd", "manager"),
        ("Sabbir Hossain", "sabbir@rongdhonu.com.bd", "viewer"),
    ]:
        member = User(email=email, full_name=name, password_hash=hash_password(bootstrap_password), locale="bn")
        session.add(member)
        await session.flush()
        session.add(Membership(user_id=member.id, tenant_id=org.id, role=role, accepted_at=ago(days=30)))

    # ------------------------------------------------------------- agents
    tenant_agents: list[Agent] = []
    for department, specs in DEPARTMENTS.items():
        for slug, name, role in specs:
            agent = Agent(
                tenant_id=org.id,
                slug=slug,
                name=name,
                department=department,
                role=role,
                description=f"{name} operates inside the {department} department under owner-set guardrails.",
                status=rng.choice(["idle", "working", "working", "idle"]),
                enabled=True,
                autonomy_level="autonomous" if department in {"support", "community"} else "approve",
                requires_approval=department not in {"support", "community"},
                tools=["knowledge.search", "crm.read"] + (["ads.write"] if department == "advertising" else []),
                knowledge_scope=["services", "pricing", "policies"],
                success_rate=round(rng.uniform(0.82, 0.99), 3),
                tasks_completed=rng.randint(120, 3400),
                avg_latency_ms=rng.randint(700, 4200),
                last_active_at=ago(minutes=rng.randint(3, 900)),
            )
            session.add(agent)
            tenant_agents.append(agent)
    await session.flush()
    counts["agents"] = len(tenant_agents)

    # --------------------------------------------------------------- CRM
    leads: list[Lead] = []
    for index in range(268):
        first, last = rng.choice(FIRST), rng.choice(LAST)
        stage = rng.choices(
            ["new", "contacted", "qualified", "consultation", "proposal", "negotiation", "converted", "lost"],
            weights=[62, 58, 40, 26, 18, 12, 23, 29],
        )[0]
        lead = Lead(
            tenant_id=org.id,
            name=f"{first} {last}",
            phone=f"+8801{rng.randint(3, 9)}{rng.randint(10000000, 99999999)}",
            email=f"{first.lower()}.{last.lower()}{index}@example.com.bd",
            location=rng.choice(AREAS),
            locale=rng.choice(["bn", "bn", "en"]),
            source=rng.choice(["facebook", "instagram", "whatsapp", "website", "referral", "call"]),
            requirement=rng.choice(REQUIREMENTS),
            score=rng.randint(38, 96),
            stage=stage,
            value_bdt=float(rng.randint(180_000, 2_400_000)),
            next_follow_up_at=ago(days=-rng.randint(1, 6)) if stage not in {"converted", "lost"} else None,
            tags=[rng.choice(AREAS), "modular-kitchen" if rng.random() > 0.5 else "full-interior"],
            consent_outbound=rng.random() > 0.45,
            created_at=ago(days=rng.randint(1, 90)),
        )
        session.add(lead)
        leads.append(lead)
    await session.flush()
    counts["leads"] = len(leads)

    customers: list[Customer] = []
    for lead in rng.sample(leads, 64):
        customer = Customer(
            tenant_id=org.id,
            lead_id=lead.id,
            name=lead.name,
            phone=lead.phone,
            email=lead.email,
            locale=lead.locale,
            segment=rng.choice(["new", "repeat", "vip", "at_risk"]),
            lifetime_value_bdt=float(rng.randint(90_000, 3_800_000)),
            sentiment=rng.choice(["positive", "positive", "neutral", "negative"]),
        )
        session.add(customer)
        customers.append(customer)
    await session.flush()
    counts["customers"] = len(customers)

    # -------------------------------------------------------- conversations
    channels = ["messenger", "whatsapp", "instagram", "webchat"]
    conversation_count = 0
    for customer in customers[:48]:
        channel = rng.choice(channels)
        conversation = Conversation(
            tenant_id=org.id,
            customer_id=customer.id,
            channel=channel,
            external_thread_id=f"{channel}-{rng.randint(10**8, 10**9)}",
            status=rng.choice(["ai_handled", "ai_handled", "human_handling", "escalated", "closed"]),
            sentiment=customer.sentiment,
            qualification_score=rng.randint(20, 95),
            unread=rng.randint(0, 3),
            tags=[rng.choice(["pricing", "delivery", "warranty", "booking"])],
            last_message_at=ago(minutes=rng.randint(5, 5000)),
        )
        session.add(conversation)
        await session.flush()
        conversation_count += 1

        opening = rng.choice([
            "Modular kitchen-এর জন্য কত লাগবে?",
            "আমার ফ্ল্যাটে ওয়ারড্রোব বানাতে চাই।",
            "What is the price for a full interior?",
            "ডেলিভারি কত দিনে হবে?",
            "Do you offer EMI on installations?",
        ])
        session.add(Message(
            tenant_id=org.id, conversation_id=conversation.id, direction="in", author_type="customer",
            author_name=customer.name, body=opening, locale="bn" if any("\u0980" <= ch <= "\u09ff" for ch in opening) else "en",
        ))
        session.add(Message(
            tenant_id=org.id, conversation_id=conversation.id, direction="out", author_type="ai",
            author_name="Messenger Support Agent",
            body="আমাদের সার্ভিস ক্যাটালগ অনুযায়ী একটি সাইট ভিজিট ঠিক করে দিই — কোন এলাকায় থাকেন?",
            locale="bn",
        ))
    counts["conversations"] = conversation_count

    # --------------------------------------------------------------- calls
    call_count = 0
    for lead in rng.sample(leads, 40):
        call = Call(
            tenant_id=org.id,
            direction=rng.choice(["outbound", "inbound", "inbound"]),
            from_number="+8809610007788",
            to_number=lead.phone or "+8801700000000",
            lead_id=lead.id,
            status="completed",
            outcome=rng.choice(["appointment_booked", "not_interested", "follow_up", "info_sent", "no_answer"]),
            duration_seconds=rng.randint(48, 640),
            locale=lead.locale,
            provider="demo",
            recording_consent=lead.consent_outbound,
            summary="Customer asked about timelines and warranty coverage.",
            sentiment=rng.choice(["positive", "neutral", "negative"]),
            cost_bdt=round(rng.uniform(6, 42), 2),
            created_at=ago(days=rng.randint(0, 14), hours=rng.randint(0, 20)),
        )
        session.add(call)
        call_count += 1
    counts["calls"] = call_count

    # ----------------------------------------------------------- marketing
    for platform, handle, followers in [
        ("facebook", "Rongdhonu Interiors", 184_320),
        ("instagram", "@rongdhonu.interiors", 96_540),
        ("linkedin", "Rongdhonu Interiors Ltd.", 8_210),
    ]:
        session.add(SocialAccount(
            tenant_id=org.id, platform=platform, handle=handle, followers=followers,
            status="demo", token_expires_at=ago(days=-20),
        ))

    content_titles = [
        "Modular kitchen reveal — Dhanmondi", "৫টি ছোট রান্নাঘরের ডিজাইন আইডিয়া",
        "Wardrobe organisation tips", "Client walkthrough — Banani duplex",
        "Budget vs premium interiors", "Eid offer announcement",
        "Behind the scenes: factory visit", "Before / after — living room",
        "How we measure a site", "Monsoon-proof your wooden furniture",
    ]
    for index, title in enumerate(content_titles):
        status = rng.choice(["draft", "ready", "scheduled", "published", "published"])
        session.add(ContentItem(
            tenant_id=org.id, title=title,
            platform=rng.choice(["facebook", "instagram", "both"]),
            caption=f"{title} — রংধনু ইন্টেরিয়র্স। বুক করুন ফ্রি সাইট ভিজিট।",
            caption_bn=f"{title} — রংধনু ইন্টেরিয়র্স। ফ্রি সাইট ভিজিট বুক করুন।",
            hashtags=["#interiordesign", "#modularkitchen", "#dhaka", "#rongdhonu"],
            media_kind=rng.choice(["image", "video", "carousel"]),
            status=status,
            approval_state="approved" if status in {"scheduled", "published"} else "pending",
            scheduled_for=ago(days=-rng.randint(1, 10)) if status in {"scheduled", "published"} else None,
            published_at=ago(days=rng.randint(1, 30)) if status == "published" else None,
            metrics={"impressions": rng.randint(2000, 90000), "likes": rng.randint(40, 3200), "comments": rng.randint(3, 180)} if status == "published" else {},
            created_at=ago(days=rng.randint(1, 45)),
        ))

    campaigns = [
        ("Kitchen season — Meta lead ads", "leads", 4500),
        ("Full home interior — retargeting", "conversions", 6200),
        ("Wardrobe offer — Instagram reels", "awareness", 2800),
        ("Chattogram expansion", "leads", 3500),
        ("Eid collection — carousel", "traffic", 2200),
    ]
    for name, objective, daily in campaigns:
        spent = float(rng.randint(daily, daily * 30))
        revenue = spent * rng.uniform(2.4, 5.6)
        session.add(Campaign(
            tenant_id=org.id, name=name, objective=objective,
            status=rng.choice(["active", "active", "paused", "completed"]),
            daily_budget_bdt=float(daily), spent_bdt=spent,
            impressions=rng.randint(40_000, 900_000), reach=rng.randint(20_000, 500_000),
            clicks=rng.randint(800, 24_000), leads=rng.randint(20, 420),
            conversions=rng.randint(2, 46), revenue_bdt=round(revenue, 2),
            start_date=ago(days=60), end_date=ago(days=-20),
        ))

    # ----------------------------------------------------------- knowledge
    docs = [
        ("Service catalogue 2026", "Services", "pdf", "en", 1842, "customer_facing", 214),
        ("মূল্য তালিকা — নভেম্বর ২০২৬", "Pricing", "pdf", "bn", 962, "customer_facing", 128),
        ("Price list — November 2026 (English)", "Pricing", "docx", "en", 486, "customer_facing", 96),
        ("Warranty & service policy", "Policies", "pdf", "en", 342, "all_agents", 48),
        ("ওয়ারেন্টি ও সার্ভিস নীতি", "Policies", "docx", "bn", 298, "all_agents", 44),
        ("FAQ — customer enquiries", "FAQ", "md", "bn", 84, "customer_facing", 62),
        ("Brand voice & visual guidelines", "Brand", "pdf", "en", 2640, "all_agents", 186),
        ("Service recovery policy", "Policies", "docx", "en", 156, "restricted", 32),
    ]
    for title, category, file_type, locale, size_kb, visibility, chunks in docs:
        session.add(KnowledgeDocument(
            tenant_id=org.id, title=title, category=category, file_type=file_type,
            size_kb=size_kb, version=rng.randint(1, 12), status="indexed", chunks=chunks,
            locale=locale, visibility=visibility, uploaded_by=owner.id,
            created_at=ago(days=rng.randint(2, 40)),
        ))

    # ---------------------------------------------------------- workflows
    for name, trigger, status, rate in [
        ("New lead qualification", "webhook", "active", 0.982),
        ("Content production pipeline", "schedule", "active", 0.94),
        ("Ad budget guardian", "schedule", "paused", 0.88),
        ("Daily owner report", "schedule", "active", 0.999),
        ("Weekly competitor digest", "schedule", "draft", 0.0),
    ]:
        session.add(Workflow(
            tenant_id=org.id, name=name, trigger_type=trigger, status=status,
            runs_total=rng.randint(20, 900), success_rate=rate,
            last_run_at=ago(hours=rng.randint(1, 72)),
        ))

    # --------------------------------------------------------- governance
    session.add(Approval(
        tenant_id=org.id, kind="budget", title="Raise 'Kitchen season' daily budget to ৳7,500",
        summary="Cost per lead fell 22% this week and the campaign is pacing under budget.",
        risk="medium", status="pending",
        payload={"requested_daily_budget_bdt": 7500, "reason": "Scale a winning campaign"},
    ))
    session.add(Approval(
        tenant_id=org.id, kind="content", title="Publish 'Eid offer announcement'",
        summary="Bangla + English caption ready; creative approved by Nusrat.",
        risk="low", status="pending", payload={"platform": "both"},
    ))
    session.add(Approval(
        tenant_id=org.id, kind="outbound_call", title="Call 24 consented leads in Chattogram",
        summary="Voice agent proposes a callback round for leads aged 5+ days.",
        risk="high", status="pending", payload={"count": 24, "consent": True},
    ))
    session.add(Approval(
        tenant_id=org.id, kind="refund", title="Refund ৳18,500 — order RI-2291",
        summary="Customer reported a damaged wardrobe panel; photographic evidence attached.",
        risk="high", status="pending", amount_bdt=18500, payload={"order": "RI-2291"},
    ))

    for level, title, body in [
        ("critical", "Meta access token expired", "The ad budget guardian workflow failed twice. Reconnect the Marketing API."),
        ("warning", "Negative sentiment clustered", "Three comments about delivery delays across two posts."),
        ("info", "4 approvals waiting", "Two content posts, one budget increase and one outbound calling list."),
        ("success", "Consultation booked by voice agent", "A qualified lead booked a site visit for 12 Nov."),
    ]:
        session.add(Notification(
            tenant_id=org.id, level=level, title=title, body=body, href="/notifications",
            created_at=ago(hours=rng.randint(1, 20)),
        ))

    for actor, actor_type, action, resource_type in [
        ("Arif Rahman Chowdhury", "user", "approved_content", "content"),
        ("Campaign Optimization Agent", "agent", "requested_budget_change", "campaign"),
        ("Nabila Karim", "user", "took_over_conversation", "conversation"),
        ("Social Media Publisher", "agent", "scheduled_post", "content"),
        ("Outbound Calling Agent", "agent", "blocked_action", "outbound_call"),
        ("System", "system", "rotated_api_token", "integration"),
    ]:
        session.add(AuditLog(
            tenant_id=org.id, actor_type=actor_type, actor_id=actor, action=action,
            resource_type=resource_type, ip_address="internal" if actor_type != "user" else "103.68.14.22",
            created_at=ago(hours=rng.randint(1, 72)),
        ))

    for provider, category, status, account in [
        ("Meta — Facebook Pages", "social", "demo", "Rongdhonu Interiors"),
        ("Meta — Marketing API", "ads", "error", "act_1029384756"),
        ("WhatsApp Business Cloud API", "messaging", "demo", "+880 9610-007788"),
        ("Telephony provider", "voice", "not_configured", None),
        ("LLM provider", "ai", "not_configured", None),
        ("n8n automation", "automation", "not_configured", None),
        ("Email (SMTP)", "email", "not_configured", None),
        ("bKash Business (payments)", "payments", "not_configured", None),
    ]:
        session.add(Integration(
            tenant_id=org.id, provider=provider, category=category, status=status,
            account_label=account, scopes=["pages_manage_posts", "pages_read_engagement"] if category == "social" else [],
            last_synced_at=ago(hours=2) if status in {"demo", "error"} else None,
        ))

    for period, llm, voice, messages_count in [
        ("2026-06", 124_000, 38_400, 8_200),
        ("2026-07", 148_000, 46_800, 9_100),
        ("2026-08", 136_000, 42_100, 8_600),
        ("2026-09", 162_000, 51_600, 9_800),
        ("2026-10", 184_000, 58_200, 10_400),
        ("2026-11", 96_400, 31_800, 6_200),
    ]:
        for category, quantity, unit, amount in [
            ("llm", llm, "tokens", round(llm / 1000 * 0.9, 2)),
            ("voice", voice, "minutes", round(voice * 0.83, 2)),
            ("messages", messages_count, "conversations", round(messages_count * 4.83, 2)),
        ]:
            session.add(UsageRecord(
                tenant_id=org.id, period=period, category=category,
                quantity=quantity, unit=unit, amount_bdt=amount,
            ))

    for key, value in [
        ("brand.voice", "Warm, precise, never over-promising. Use Bangla by default."),
        ("pricing.currency", "BDT only; never quote in another currency without owner approval."),
        ("service.areas", "Dhaka, Chattogram, Sylhet, Khulna — others on request."),
    ]:
        session.add(AgentMemory(tenant_id=org.id, scope="business", key=key, value=value))

    await session.commit()
    counts["departments"] = len(DEPARTMENTS)
    counts["campaigns"] = len(campaigns)
    counts["knowledge_documents"] = len(docs)
    counts["approvals"] = 4
    counts["integrations"] = 8
    return counts


async def seed_if_empty() -> dict[str, int] | None:
    await init_models()
    async with SessionLocal() as session:
        if await _exists(session, Organization):
            return None
        return await seed(session)


async def _reset() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await init_models()


async def main() -> None:
    parser = argparse.ArgumentParser(description="Seed the demo tenant")
    parser.add_argument("--reset", action="store_true", help="drop and recreate all tables first")
    args = parser.parse_args()

    if args.reset:
        await _reset()
        print("· tables recreated")

    async with SessionLocal() as session:
        counts = await seed(session)
    print("· seeded demo tenant 'Rongdhonu Interiors Ltd.'")
    for key, value in counts.items():
        print(f"   {key:<22} {value}")


if __name__ == "__main__":
    asyncio.run(main())

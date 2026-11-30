# AI Business Command Center — Backend

FastAPI + SQLAlchemy (async) + PostgreSQL/SQLite service for the OQVIAN AI
Business Command Center. It boots in **demo mode with zero external
credentials**: SQLite database, a seeded demo tenant, and every integration
reporting its real configuration state. Nothing is ever faked.

---

## Design rules baked into the code

1. **No fabricated success.** An adapter without credentials reports
   `not_configured` and raises `IntegrationNotConfigured` on use. Callers never
   receive a fake `ok`.
2. **Tenant isolation is structural.** The tenant comes from the JWT, never the
   request body. On PostgreSQL, Row Level Security (`infra/postgres/policies.sql`)
   confines every query to `app.tenant_id` even if a route forgets a filter.
3. **Guardrails are enforced server-side.** Ad budget caps, outbound-calling
   consent and refund limits are checked in code, not just greyed out in the UI.
4. **Everything privileged is audited.** Every write appends to `audit_logs`,
   which the API role cannot delete.
5. **Measured ≠ demo.** Analytics endpoints label the provenance of each figure.

---

## Quick start (demo mode)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env          # optional — a missing .env also works
uvicorn app.main:app --reload --port 8000
```

Open http://localhost:8000/docs for the OpenAPI console.

The first boot creates `oqvian.db` and seeds the demo tenant
**Rongdhonu Interiors Ltd.** (owner `arif@rongdhonu.com.bd` / `oqvian-demo`).
Subsequent boots detect the existing data and skip seeding.
Outside `ENV=development` the password is random unless `OQVIAN_DEMO_PASSWORD`
is set.

### Seed on demand

```bash
python -m app.seed            # create only if the database is empty
python -m app.seed --reset    # drop every table, recreate, then seed
```

---

## Environment

Every variable is documented in [`.env.example`](./.env.example). The two that
matter for safety:

| Variable | Default | Effect |
| --- | --- | --- |
| `SECRET_KEY` | `dev-only-change-me` | JWT signing key. **Rejected at startup** in production if left default. |
| `DEMO_MODE` | `true` | `true` = SQLite + seeded fixtures + no outbound calls. Set `false` for live operation. |

Guardrails: `MAX_DAILY_AD_SPEND_BDT` (5000), `MAX_MONTHLY_AD_SPEND_BDT`
(80000), `OUTBOUND_CALLING_ENABLED` (false).

---

## Layout

```
app/
  main.py              FastAPI app, CORS, lifespan, error handlers
  seed.py              Deterministic demo tenant (python -m app.seed)
  core/
    config.py          Pydantic settings (12-factor, no hardcoded secrets)
    security.py        scrypt passwords + HS256 JWT + RBAC scopes
    audit.py           Append-only audit helper
    ratelimit.py       Per-tenant in-process rate limit
  db/session.py        Async engine, session factory, tenant set_config
  models/__init__.py   One tenant-scoped table per business object
  schemas/__init__.py  Pydantic request/response contracts
  api/
    deps.py            tenant_session, principal, rate-limit dependencies
    v1/                Route modules (health, auth, agents, leads, …)
  services/
    llm_gateway.py     Provider-agnostic model gateway (explicit when absent)
    orchestrator.py    Deterministic planner (+ optional LLM narration)
    adapters/          Meta, WhatsApp, Telephony, n8n (status-driven)
```

---

## API surface (v1)

| Area | Endpoints |
| --- | --- |
| Health | `GET /health/live`, `GET /health/ready` |
| Auth | `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`, `POST /auth/logout` |
| Agents | `GET /agents`, `GET /agents/departments`, `GET/PATCH /agents/{slug}` |
| CRM | `GET/POST /leads`, `GET /leads/{id}`, `POST /leads/{id}/stage` |
| Inbox | `GET /conversations`, `GET /conversations/{id}/messages`, `POST /conversations/{id}/reply`, `POST /conversations/{id}/takeover` |
| Voice | `GET /calls`, `GET /calls/capabilities`, `POST /calls/outbound` |
| Marketing | `GET/POST /content`, `POST /content/{id}/{approve,schedule,publish}` |
| Advertising | `GET /campaigns`, `GET /campaigns/summary`, `POST /campaigns/{id}/budget` |
| Governance | `GET /approvals`, `POST /approvals/{id}/decide` |
| Notifications | `GET /notifications`, `POST /notifications/read-all` |
| Analytics | `GET /analytics/kpis`, `GET /analytics/activity` |
| Knowledge | `GET/POST /knowledge`, `DELETE /knowledge/{id}` |
| Integrations | `GET /integrations` |
| Orchestrator | `POST /orchestrator/plan` |

---

## Roles and scopes

| Role | Can |
| --- | --- |
| `owner` | Everything, including billing, security and autonomy settings |
| `manager` | Read/write across CRM, content, ads, inbox, approvals, voice |
| `agent` | Read-only across CRM, content, analytics |
| `viewer` | Read-only dashboards |
| `oqvian_admin` | Platform operator portal (never reads tenant content) |

Scopes are enforced via `principal.require(scope)` on every route.

---

## Production

```bash
docker build -t oqvian-backend .
docker run --env-file .env -p 8000:8000 oqvian-backend
```

For the full stack (PostgreSQL + Redis + API + web + Nginx + TLS) use the
repository-root `docker-compose.yml`. Set `DEMO_MODE=false`, provide a real
`SECRET_KEY` and a PostgreSQL `DATABASE_URL`, then apply
`infra/postgres/init.sql` and `infra/postgres/policies.sql`.

# Architecture

## Overview

```
┌────────────┐  HTTPS  ┌───────┐  ┌──────────┐  ┌────────────┐
│  Browser   │────────▶│ Nginx │─▶│ Next.js  │  │ FastAPI    │
│ (React 19) │         │ (TLS) │  │ (web)    │──│ (api)      │
└────────────┘         └───────┘  └──────────┘  └─────┬──────┘
                                                      │
                                              ┌───────┴────────┐
                                              │ PostgreSQL     │
                                              │ Redis          │
                                              └────────────────┘
```

## Frontend (`src/`)

- **App Router** with route groups: `app/(app)/...` for the authenticated
  shell, plus standalone `app/login`, `app/onboarding`, `app/admin`.
- **State**: `lib/store.tsx` (React context + `localStorage` `oqvian.state.v1`)
  holds autonomy, emergency stop, notifications and demo interactions.
  `lib/i18n/provider.tsx` holds locale; `lib/theme.tsx` holds theme.
- **Data**: `lib/data/*.ts` deterministic seeded fixtures (LCG `seeded(n)`).
  All labelled as `demo` via `SourceTag`/`ProvenanceNote`.
- **UI kit**: `components/ui/*` (primitives, surface, form, overlay, table,
  toast) in shadcn style but with no Radix dependency.
- **Charts**: `components/charts/charts.tsx` (Recharts wrappers).
- **Domain**: `components/domain/*` (KpiCard, bits, inbox workspace, call
  detail, lead detail, campaign detail).

## Backend (`backend/`)

- **FastAPI** with async SQLAlchemy. SQLite in demo mode, PostgreSQL in
  production.
- **Auth**: scrypt passwords + HS256 JWT (stdlib only). `Principal` carries
  `user_id`, `tenant_id`, `role`. Tenant is taken from the token, never the
  body.
- **RBAC**: `ROLE_SCOPES` in `core/security.py`, enforced via
  `principal.require(scope)`.
- **Adapters**: `services/adapters/*` — Meta, WhatsApp, Telephony, n8n. Each
  reports `configured`/`not_configured` and raises `IntegrationNotConfigured`
  on use.
- **LLM gateway**: provider-agnostic; returns `LLMUnavailable` when no key.
- **Orchestrator**: deterministic rule planner (+ optional LLM narration).

## Multi-tenancy

Every business table carries `tenant_id`. The API opens a session, calls
`set_tenant(session, tenant_id)` which runs `set_config('app.tenant_id', …)`
on PostgreSQL, enabling Row Level Security policies in
`infra/postgres/policies.sql`. SQLite (demo) relies on the query-layer filter.

## Data flow

1. Browser calls `/api/v1/...` with `Authorization: Bearer <jwt>`.
2. `current_principal` verifies the JWT and builds a `Principal`.
3. `tenant_session` opens a session scoped to that tenant.
4. Route enforces a scope, queries, writes an audit row, commits.
5. Response is typed by Pydantic schemas.

## Agent model

An "agent" is a configuration row (`agents` table): system prompt, tools,
autonomy level, knowledge scope. All agents share one LLM gateway and one
orchestrator. Autonomy levels: `readonly`, `recommend`, `approve`, `autonomous`.
Anything that spends, calls or refunds requires `approve` or human approval.

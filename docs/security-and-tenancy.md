# Security and tenancy

## Threat model

- **Cross-tenant data leak** — mitigated by JWT-derived tenant + RLS.
- **Privilege escalation** — RBAC scopes enforced on every route; owner-only
  actions (billing, security, autonomy) require the `owner` role.
- **Secret exposure** — no secrets in code; `.env` is gitignored; production
  rejects the default `SECRET_KEY`.
- **Fake success** — adapters report real state; missing credentials raise
  `IntegrationNotConfigured` (HTTP 409) instead of returning `ok`.
- **Audit tampering** — `audit_logs` has no DELETE/UPDATE policy for the app
  role; append-only at the DB level.

## Authentication

- Passwords: memory-hard **scrypt** (N=2^15, r=8, p=1, 32-byte key).
- Sessions: **HS256 JWT**, 60-minute access + 14-day refresh. Tenant and role
  are carried in the token and never accepted from the request body.
- MFA: enforced for the owner in production (flag `mfa_enabled`).

## Authorisation (RBAC)

| Role | Scope |
| --- | --- |
| `owner` | `*` (everything) |
| `manager` | read/write across CRM, content, ads, inbox, approvals, voice, analytics |
| `agent` | read-only across CRM, content, analytics |
| `viewer` | read-only dashboards |
| `oqvian_admin` | platform operator portal only — never reads tenant content |

## Tenant isolation

1. JWT carries `tid` (tenant id).
2. `tenant_session` dependency calls `set_config('app.tenant_id', tid, true)`.
3. PostgreSQL RLS policies in `infra/postgres/policies.sql` confine every
   tenant-scoped table.
4. Application queries also filter by `tenant_id` as defence in depth.

## Guardrails

- **Spend caps**: `MAX_DAILY_AD_SPEND_BDT` / `MAX_MONTHLY_AD_SPEND_BDT`. A
  budget change that would breach either is converted into an approval request
  instead of being applied.
- **Outbound calling**: disabled by default (`OUTBOUND_CALLING_ENABLED=false`).
  Requires per-contact consent (`consent_outbound`) and a configured telephony
  adapter. All three must hold or the call is refused with the specific reason.
- **Refunds**: always human-approved; recorded, never auto-executed.
- **Rate limiting**: per-tenant, per-route (default 120/min).
- **Emergency stop**: frontend + backend honour a global kill switch that
  pauses all agent execution.

## Audit

Every privileged action (sign-in, lead creation, stage move, content approval,
budget request, outbound call attempt, approval decision, document upload/delete)
appends a row to `audit_logs` with actor type/id, action, resource, IP and
metadata. Retention: `AUDIT_RETENTION_DAYS` (default 365).

## Data handling

- No unofficial Facebook automation. Only the official Graph API with granted
  scopes.
- No hardcoded API keys. Missing credentials → honest `not_configured`.
- Demo data is always labelled `demo` and never presented as measured.
- Restricted knowledge documents are never quoted to customers.

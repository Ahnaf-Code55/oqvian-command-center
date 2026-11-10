# AI Business Command Center

A multi-agent business operating platform for Bangladeshi business owners,
delivered by **OQVIAN**. One command centre for marketing, community
management, customer service, voice AI, sales, advertising and business
consultancy — powered by an AI workforce of ~34 specialist agents.

- **Web app** (this directory): Next.js 16 · React 19 · TypeScript · Tailwind v4
  · shadcn-style primitives · Lucide · Recharts. Dark + light mode, Bangla/English,
  BDT currency, Asia/Dhaka time.
- **Backend**: `backend/` — FastAPI · async SQLAlchemy · PostgreSQL/SQLite.
- **Infra**: `docker-compose.yml` · Nginx (TLS) · Postgres + Redis · RLS policies.

---

## Quick start (frontend only)

```bash
npm install
npm run dev          # http://localhost:3000  → redirects to /command-center
```

The frontend is fully functional on its own with seeded demo data. It never
presents demo data as live — every screen carries a source tag
(`measured` / `estimated` / `demo`).

### Standalone pages

| Route | Purpose |
| --- | --- |
| `/login` | Sign-in (demo: any credentials work) |
| `/onboarding` | 7-step setup wizard |
| `/admin` | OQVIAN operator portal (cross-tenant) |

## Backend

See [`backend/README.md`](./backend/README.md). Quick version:

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

## Full stack (Docker)

```bash
cp .env.example .env
# edit POSTGRES_PASSWORD, SECRET_KEY, DEMO_MODE
docker compose up -d --build
```

Services: `postgres`, `redis`, `api` (8000), `web` (3000), `nginx` (80/443).
Apply `infra/postgres/policies.sql` after the first boot for row-level security.

## Design principles

- Premium enterprise SaaS aesthetic (Linear/Stripe/Vercel): dark navy/charcoal,
  subtle blue/violet accents, excellent spacing and typography.
- Every visible button does something. Forms validate. Tables search/sort.
  No lorem ipsum, no empty placeholder pages.
- Outbound calling, budget changes and refunds require human approval.
  Emergency stop, spend caps, audit logs, RBAC, tenant isolation.
- No hardcoded API keys. Every integration honestly reports its state.

## Documentation

- [`docs/architecture.md`](./docs/architecture.md)
- [`docs/security-and-tenancy.md`](./docs/security-and-tenancy.md)
- [`docs/localisation.md`](./docs/localisation.md)
- [`docs/operations.md`](./docs/operations.md)

## Scripts

```bash
npm run dev     # development server (Turbopack)
npm run build   # production build
npm run lint    # ESLint
npx tsc --noEmit
```

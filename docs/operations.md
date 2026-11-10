# Operations

## Running locally

### Frontend
```bash
npm install
npm run dev        # http://localhost:3000
```

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

### Full stack
```bash
cp .env.example .env
docker compose up -d --build
```

## Health checks

- `GET /api/v1/health/live` — process alive (no DB touch).
- `GET /api/v1/health/ready` — DB reachable + integration status snapshot.

## Backups

- PostgreSQL: daily `pg_dump` of the `oqvian` database, encrypted at rest.
- Audit logs: retained `AUDIT_RETENTION_DAYS` (default 365).
- Knowledge base documents: stored in object storage; DB holds metadata only.

## Migrations

- Demo/dev: SQLAlchemy `create_all` runs on startup.
- Production: use Alembic (`alembic upgrade head`) and disable auto-create by
  setting `DEMO_MODE=false`.

## Monitoring

- Container healthchecks are defined in `docker-compose.yml` and the Dockerfiles.
- Nginx access logs + structured JSON application logs.
- `/api/v1/health/ready` feeds an external uptime probe.

## Incident response

- **Emergency stop**: toggled from the command centre or by setting
  `OUTBOUND_CALLING_ENABLED=false` and restarting the API. Pauses all agent
  execution.
- **Credential rotation**: update `.env`, restart the API. Adapters re-check
  configuration on the next request.
- **Tenant suspension**: OQVIAN operator portal (`/admin`) → Suspend. Data is
  retained, not deleted.

## Upgrading

1. Pull new images / code.
2. Run migrations.
3. Restart services in order: postgres → redis → api → web → nginx.
4. Verify `/api/v1/health/ready` returns `ok`.

## Support

- Operator portal: `/admin` (OQVIAN team only).
- Audit trail: `/activity` (tenant) and `audit_logs` table.
- Integration status: `/integrations` and `/api/v1/integrations`.

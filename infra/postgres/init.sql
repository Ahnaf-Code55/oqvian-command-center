-- ============================================================================
-- init.sql — one-time database bootstrap (run by docker-entrypoint-initdb.d).
-- Creates the application and read-only roles and grants least privilege.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'oqvian_app') THEN
    CREATE ROLE oqvian_app LOGIN PASSWORD 'change_me_in_production';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'oqvian_readonly') THEN
    CREATE ROLE oqvian_readonly LOGIN PASSWORD 'change_me_readonly';
  END IF;
END $$;

GRANT CONNECT ON DATABASE oqvian TO oqvian_app, oqvian_readonly;
GRANT USAGE ON SCHEMA public TO oqvian_app, oqvian_readonly;

-- Default privileges for tables created by future migrations.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO oqvian_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO oqvian_readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO oqvian_app, oqvian_readonly;

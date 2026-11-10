-- ============================================================================
-- policies.sql — Row Level Security for tenant isolation.
--
-- Apply after the tables exist (SQLAlchemy create_all or Alembic). The API
-- calls `SELECT set_config('app.tenant_id', :tid, true)` per session, so even
-- a forgotten `WHERE tenant_id = ...` cannot leak rows across tenants.
--
-- The `oqvian_app` role has no DELETE on audit_logs (see init.sql grants),
-- which keeps the audit trail append-only at the database level too.
-- ============================================================================

-- Helper: enable RLS + a tenant-isolation policy on every tenant-scoped table.
DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
    'organizations','memberships','agents','agent_runs','agent_memory','leads',
    'customers','conversations','messages','calls','social_accounts','content_items',
    'campaigns','knowledge_documents','workflows','workflow_runs','approvals',
    'notifications','audit_logs','integrations','usage_records'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format(
      'DROP POLICY IF EXISTS tenant_isolation ON %I', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation ON %I '
      'USING (tenant_id = current_setting(''app.tenant_id'', true)) '
      'WITH CHECK (tenant_id = current_setting(''app.tenant_id'', true))',
      tbl);
  END LOOP;
END $$;

-- organizations is keyed by id rather than tenant_id; bridge it.
DROP POLICY IF EXISTS tenant_isolation ON organizations;
CREATE POLICY tenant_isolation ON organizations
  USING (id = current_setting('app.tenant_id', true))
  WITH CHECK (id = current_setting('app.tenant_id', true));

-- Audit log is append-only: no UPDATE either.
DROP POLICY IF EXISTS audit_append_only ON audit_logs;
CREATE POLICY audit_append_only ON audit_logs
  FOR UPDATE USING (false);
CREATE POLICY audit_no_delete ON audit_logs
  FOR DELETE USING (false);

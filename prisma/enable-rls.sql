-- Supabase exposes every table in the "public" schema through its REST/GraphQL API (roles `anon`, `authenticated`).
-- GradLink never uses that API: the app reaches Postgres through Prisma, as the table owner (`postgres`), which
-- bypasses RLS. So every GradLink table must have RLS ON with NO policies, and no privileges for the API roles.
--
-- This is already done for every existing table by the migration
--   prisma/migrations/20261128050000_lock_down_supabase_api
--
-- When a future migration CREATES a table, add these lines (with the real table name) to the end of that migration:

ALTER TABLE public."NewTable" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."NewTable" FROM anon, authenticated;

-- Check that nothing is exposed (should return no rows):
--   SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
--   WHERE n.nspname = 'public' AND c.relkind = 'r'
--     AND (NOT c.relrowsecurity OR has_table_privilege('anon', c.oid, 'SELECT'));

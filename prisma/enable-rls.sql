-- Run this once after your first migration, and again after any migration that adds tables.
--
-- Why: Supabase exposes every table in the "public" schema through its own REST API, protected only by Row Level Security.
-- GradLink never uses that API (the app talks to the database through Prisma on the server), so every table should
-- have RLS ON with NO policies: that blocks the REST API completely, while Prisma's connection (the postgres role,
-- which bypasses RLS) keeps working.
--
-- How:   npx prisma migrate dev --create-only --name enable_rls
--        paste this file's SQL into the new prisma/migrations/<timestamp>_enable_rls/migration.sql
--        npx prisma migrate dev

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
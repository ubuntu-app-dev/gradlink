-- Lock GradLink's tables away from Supabase's auto-generated REST/GraphQL API.
--
-- Supabase exposes every table in "public" to the `anon` and `authenticated` roles. GradLink never uses that API: the
-- app talks to Postgres through Prisma on the server, as the table owner (`postgres`), which bypasses RLS. So:
--   1. RLS on, with NO policies  -> the API can't read or write a single row;
--   2. API roles' privileges revoked -> a second lock, in case a policy is ever added by mistake.
-- Only GradLink's own tables are touched: other tables in this schema are left as they are.
--
-- Any future migration that creates a table must do the same for it (see prisma/enable-rls.sql).

DO $$
DECLARE
  t text;
  api_roles text;
BEGIN
  SELECT string_agg(quote_ident(rolname), ', ') INTO api_roles
  FROM pg_roles WHERE rolname IN ('anon', 'authenticated');

  FOREACH t IN ARRAY ARRAY[
    'AlumniEvent', 'Announcement', 'AuditLog', 'ClaimAttempt', 'ClaimDocument', 'ClaimReview', 'Department',
    'EmploymentRecord', 'EventRegistration', 'Graduate', 'GraduateProfile', 'JobPosting', 'Notification',
    'NotificationPreference', 'Program', 'SavedJob', 'Survey', 'SurveyAssignment', 'SurveyResponse', 'University',
    'User', '_prisma_migrations'
  ] LOOP
    IF to_regclass(format('public.%I', t)) IS NOT NULL THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
      -- Skipped on plain PostgreSQL (no Supabase API roles), so this migration runs anywhere.
      IF api_roles IS NOT NULL THEN
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM %s', t, api_roles);
      END IF;
    END IF;
  END LOOP;
END $$;

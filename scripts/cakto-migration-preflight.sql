-- Read-only metadata check for the production Focli Supabase project.
-- Confirm the project reference in the connection outside SQL before running.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '2s';

DO $cakto_preflight$
DECLARE
  v_head record;
  v_legacy_source text := $legacy$ SELECT EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = auth.uid() AND environment = public.premium_environment() AND price_id IN ('premium_monthly','premium_yearly') AND ((status IN ('active','trialing','past_due') AND (current_period_end IS NULL OR current_period_end > now())) OR (status = 'canceled' AND current_period_end > now()))) $legacy$;
BEGIN
  IF to_regclass('drizzle.__drizzle_migrations') IS NULL THEN
    RAISE EXCEPTION 'Drizzle history is missing';
  END IF;
  SELECT hash, created_at INTO v_head
  FROM drizzle.__drizzle_migrations ORDER BY created_at DESC, id DESC LIMIT 1;
  IF v_head.created_at IS DISTINCT FROM 1794040000002::bigint OR
     v_head.hash IS DISTINCT FROM 'b5ab36156c4d548f7699a52e9268372d584e256142fa64ccc6372b1cb31c911e' THEN
    RAISE EXCEPTION 'Unexpected production migration head';
  END IF;
  IF to_regnamespace('focli_billing') IS NOT NULL OR
     to_regprocedure('public.cakto_membership_status()') IS NOT NULL OR
     to_regprocedure('public.reserve_cakto_checkout(uuid,text,text,text)') IS NOT NULL OR
     to_regprocedure('public.apply_cakto_order(text,text,text,text,text,integer,text,timestamptz,timestamptz,text,timestamptz,timestamptz)') IS NOT NULL THEN
    RAISE EXCEPTION 'Existing Cakto objects require reconciliation';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc
    WHERE oid = to_regprocedure('public.has_premium_access()')
      AND prosecdef AND provolatile = 's'
      AND proconfig = ARRAY['search_path=public']
      AND btrim(prosrc) = btrim(v_legacy_source)
  ) THEN
    RAISE EXCEPTION 'Unexpected legacy Premium entitlement definition';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM pg_catalog.pg_proc AS function
    JOIN pg_catalog.pg_roles AS owner ON owner.oid = function.proowner
    WHERE function.oid = to_regprocedure('public.has_premium_access()')
      AND owner.rolname = 'postgres'
      AND ARRAY(
        SELECT grantee.rolname::text
        FROM aclexplode(function.proacl) AS grant_entry
        LEFT JOIN pg_catalog.pg_roles AS grantee ON grantee.oid = grant_entry.grantee
        WHERE grant_entry.grantor = function.proowner
          AND grant_entry.privilege_type = 'EXECUTE'
          AND NOT grant_entry.is_grantable
        ORDER BY grantee.rolname::text COLLATE "C"
      ) = ARRAY['anon','authenticated','focli_enem_executor','postgres','service_role']
      AND (SELECT count(*) FROM aclexplode(function.proacl)) = 5
  ) THEN
    RAISE EXCEPTION 'Unexpected production Premium entitlement grants';
  END IF;
END;
$cakto_preflight$;

SELECT current_database() AS database_name, public.premium_environment() AS payment_environment,
       '0013_enem_archive_catalog' AS verified_migration_head;
COMMIT;

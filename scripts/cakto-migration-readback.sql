-- Read-only metadata check. Independently compare the returned recorded SHA-256
-- to the digest of the exact approved migration bytes before enabling checkout.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '2s';

DO $cakto_readback$
DECLARE
  v_head record;
  v_status text := 'public.cakto_membership_status()';
  v_reserve text := 'public.reserve_cakto_checkout(uuid,text,text,text)';
  v_apply text := 'public.apply_cakto_order(text,text,text,text,text,integer,text,timestamptz,timestamptz,text,timestamptz,timestamptz)';
BEGIN
  SELECT hash, created_at INTO v_head
  FROM drizzle.__drizzle_migrations ORDER BY created_at DESC, id DESC LIMIT 1;
  IF v_head.created_at IS DISTINCT FROM 1794566400000::bigint OR
     v_head.hash IS NULL OR v_head.hash !~ '^[0-9a-f]{64}$' OR
     (SELECT count(*) FROM drizzle.__drizzle_migrations WHERE created_at = 1794566400000) <> 1 THEN
    RAISE EXCEPTION 'Cakto migration is not the verified Drizzle head';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc
    WHERE oid = to_regprocedure('public.has_premium_access()')
      AND prosecdef AND provolatile = 's'
      AND proconfig = ARRAY['search_path=pg_catalog']
      AND prosrc LIKE '%OR public.cakto_membership_status() IS NOT NULL%'
  ) OR NOT has_function_privilege('authenticated', 'public.has_premium_access()', 'EXECUTE') OR
     NOT has_function_privilege('service_role', 'public.has_premium_access()', 'EXECUTE') OR
     NOT has_function_privilege('focli_enem_executor', 'public.has_premium_access()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Premium entitlement function or existing grants changed unexpectedly';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_proc AS function
    CROSS JOIN LATERAL aclexplode(function.proacl) AS grant_entry
    LEFT JOIN pg_catalog.pg_roles AS grantee ON grantee.oid = grant_entry.grantee
    WHERE function.oid = to_regprocedure('public.has_premium_access()')
      AND (
        grant_entry.grantor <> function.proowner
        OR grant_entry.privilege_type <> 'EXECUTE'
        OR grant_entry.is_grantable
        OR coalesce(grantee.rolname::text, '') NOT IN
          ('postgres', 'anon', 'authenticated', 'service_role', 'focli_enem_executor')
      )
  ) THEN
    RAISE EXCEPTION 'Unexpected Premium entitlement ACL';
  END IF;
  IF (
    SELECT count(*)
    FROM pg_catalog.pg_class AS relation
    JOIN pg_catalog.pg_namespace AS namespace ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = 'focli_billing'
      AND relation.relname IN ('cakto_memberships', 'cakto_checkout_intents', 'cakto_orders')
      AND relation.relkind = 'r' AND relation.relrowsecurity
  ) <> 3 OR
     has_schema_privilege('anon', 'focli_billing', 'USAGE') OR
     has_schema_privilege('authenticated', 'focli_billing', 'USAGE') OR
     has_schema_privilege('service_role', 'focli_billing', 'USAGE') THEN
    RAISE EXCEPTION 'Cakto ledger must be private with RLS enabled';
  END IF;
  IF (
    SELECT count(*) FROM pg_catalog.pg_proc
    WHERE oid IN (to_regprocedure(v_status), to_regprocedure(v_reserve), to_regprocedure(v_apply))
      AND prosecdef AND proconfig = ARRAY['search_path=pg_catalog']
  ) <> 3 OR
     has_function_privilege('anon', v_status, 'EXECUTE') OR
     has_function_privilege('service_role', v_status, 'EXECUTE') OR
     NOT has_function_privilege('authenticated', v_status, 'EXECUTE') OR
     has_function_privilege('anon', v_reserve, 'EXECUTE') OR
     has_function_privilege('authenticated', v_reserve, 'EXECUTE') OR
     NOT has_function_privilege('service_role', v_reserve, 'EXECUTE') OR
     has_function_privilege('anon', v_apply, 'EXECUTE') OR
     has_function_privilege('authenticated', v_apply, 'EXECUTE') OR
     NOT has_function_privilege('service_role', v_apply, 'EXECUTE') THEN
    RAISE EXCEPTION 'Unexpected Cakto RPC privileges';
  END IF;
END;
$cakto_readback$;

SELECT current_database() AS database_name, public.premium_environment() AS payment_environment,
       hash AS recorded_migration_sha256, created_at AS recorded_migration_timestamp
FROM drizzle.__drizzle_migrations WHERE created_at = 1794566400000;
COMMIT;

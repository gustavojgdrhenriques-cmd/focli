-- Supabase may grant EXECUTE directly to API roles when a function is created.
-- Keep trigger functions private and preserve the authenticated Premium RPCs.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.has_premium_access() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.premium_environment() FROM PUBLIC, anon;

-- This configuration is accessed through privileged functions and server code.
-- RLS currently denies direct API access; remove the unused table grants too.
REVOKE ALL ON TABLE public.premium_access_config FROM PUBLIC, anon, authenticated;

-- The event trigger is provisioned outside the Drizzle migrations.
DO $focli_acl$
BEGIN
  IF to_regprocedure('public.rls_auto_enable()') IS NOT NULL THEN
    EXECUTE 'REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated';
  END IF;
END $focli_acl$;

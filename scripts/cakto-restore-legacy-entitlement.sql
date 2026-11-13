-- Emergency compensation for migration 0014. Use only before Cakto sales,
-- with checkout and webhook traffic stopped and no links in circulation.
-- Keep the Cakto schema, ledger and Drizzle history. Restore via a new
-- forward migration if the replacement entitlement is needed later.
BEGIN;
SET LOCAL statement_timeout = '10s';
SET LOCAL lock_timeout = '2s';

LOCK TABLE focli_billing.cakto_checkout_intents, focli_billing.cakto_memberships, focli_billing.cakto_orders
  IN SHARE ROW EXCLUSIVE MODE;

DO $cakto_restore_guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_proc
    WHERE oid = to_regprocedure('public.has_premium_access()')
      AND prosecdef AND provolatile = 's'
      AND proconfig = ARRAY['search_path=pg_catalog']
      AND prosrc LIKE '%OR public.cakto_membership_status() IS NOT NULL%'
  ) THEN
    RAISE EXCEPTION 'Unexpected current Premium entitlement definition';
  END IF;
  IF EXISTS (SELECT 1 FROM focli_billing.cakto_checkout_intents) OR
     EXISTS (SELECT 1 FROM focli_billing.cakto_memberships) OR
     EXISTS (SELECT 1 FROM focli_billing.cakto_orders) THEN
    RAISE EXCEPTION 'Cakto activity exists. Preserve paid access and use the checkout flag to roll back';
  END IF;
END;
$cakto_restore_guard$;

-- Restore the exact legacy body and settings, retaining the original owner.
CREATE OR REPLACE FUNCTION public.has_premium_access() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = auth.uid() AND environment = public.premium_environment() AND price_id IN ('premium_monthly','premium_yearly') AND ((status IN ('active','trialing','past_due') AND (current_period_end IS NULL OR current_period_end > now())) OR (status = 'canceled' AND current_period_end > now()))) $$;
REVOKE EXECUTE ON FUNCTION public.has_premium_access() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_premium_access() TO authenticated, service_role, focli_enem_executor;

COMMIT;

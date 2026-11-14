-- Run against a disposable database initialized from the repository migrations.
BEGIN;

DO $fixture_guard$
BEGIN
  IF current_database() <> 'focli_premium_test' THEN
    RAISE EXCEPTION 'Cakto SQL fixture requires the isolated test database';
  END IF;
  IF has_function_privilege('anon', 'public.reserve_cakto_checkout(uuid,text,text,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.reserve_cakto_checkout(uuid,text,text,text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.apply_cakto_order(text,text,text,text,text,integer,text,timestamptz,timestamptz,text,timestamptz,timestamptz)', 'EXECUTE')
     OR has_schema_privilege('service_role', 'focli_billing', 'USAGE')
     OR has_schema_privilege('authenticated', 'focli_billing', 'USAGE')
     OR has_function_privilege('anon', 'public.cakto_membership_status()', 'EXECUTE')
     OR NOT has_function_privilege('focli_enem_executor', 'public.has_premium_access()', 'EXECUTE') THEN
    RAISE EXCEPTION 'Cakto privilege boundary or ENEM grants changed';
  END IF;
END
$fixture_guard$;

INSERT INTO auth.users (id, email) VALUES
  ('98610890-3f15-4cdf-b1e8-3bb1375405cb', 'cakto-quarterly@example.invalid'),
  ('98610890-3f15-4cdf-b1e8-3bb1375405cc', 'cakto-annual@example.invalid'),
  ('98610890-3f15-4cdf-b1e8-3bb1375405cd', 'cakto-legacy-stripe@example.invalid');

INSERT INTO public.premium_access_config (environment) VALUES ('sandbox')
  ON CONFLICT (id) DO UPDATE SET environment = 'sandbox';

SET LOCAL ROLE service_role;
DO $sandbox$
BEGIN
  BEGIN
    PERFORM public.reserve_cakto_checkout(
      '98610890-3f15-4cdf-b1e8-3bb1375405cb', 'product', 'q', 'premium_quarterly'
    );
    RAISE EXCEPTION 'Sandbox checkout reservation must be refused';
  EXCEPTION WHEN SQLSTATE '22023' THEN
    NULL;
  END;
END
$sandbox$;
RESET ROLE;
UPDATE public.premium_access_config SET environment = 'live' WHERE id;

INSERT INTO public.subscriptions (
  user_id, stripe_subscription_id, stripe_customer_id, product_id, price_id, status,
  current_period_end, environment
) VALUES (
  '98610890-3f15-4cdf-b1e8-3bb1375405cd', 'cakto-fixture-stripe-sub', 'cakto-fixture-stripe-user',
  'stripe-fixture', 'premium_monthly', 'canceled', now() + interval '1 day', 'live'
);

SET LOCAL ROLE service_role;
DO $reserve$
DECLARE
  quarterly text := '98610890-3f15-4cdf-b1e8-3bb1375405cb';
  annual text := '98610890-3f15-4cdf-b1e8-3bb1375405cc';
  stripe text := '98610890-3f15-4cdf-b1e8-3bb1375405cd';
  q_token text;
BEGIN
  q_token := public.reserve_cakto_checkout(quarterly::uuid, 'product', 'q', 'premium_quarterly');
  IF q_token IS NULL OR q_token IS DISTINCT FROM
    public.reserve_cakto_checkout(quarterly::uuid, 'product', 'q', 'premium_quarterly')
  THEN
    RAISE EXCEPTION 'Checkout retry must reuse intent';
  END IF;
  IF public.reserve_cakto_checkout(stripe::uuid, 'product', 'q', 'premium_quarterly') IS NOT NULL THEN
    RAISE EXCEPTION 'Stripe subscriber must retain access and avoid duplicate checkout';
  END IF;
  PERFORM set_config('focli.fixture.q_token', q_token, true);
  PERFORM set_config('focli.fixture.a_token',
    public.reserve_cakto_checkout(annual::uuid, 'product', 'a', 'premium_yearly'), true);
END
$reserve$;
RESET ROLE;

-- Model a buyer whose PIX cleared after the intent expired.
UPDATE focli_billing.cakto_checkout_intents
SET created_at = now() - interval '31 days', expires_at = now() - interval '1 day'
WHERE token = current_setting('focli.fixture.q_token')::uuid;

SET LOCAL ROLE service_role;
DO $ingest$
DECLARE
  q_token text := current_setting('focli.fixture.q_token');
  a_token text := current_setting('focli.fixture.a_token');
  q_created timestamptz := now() - interval '2 days';
BEGIN
  -- The first renewal arrives before initial approval, without an identity token.
  IF public.apply_cakto_order('live', 'product', 'q', 'q-sub', 'q-renewal', 2, 'paid',
    now(), now(), NULL, now(), now() + interval '90 days') <> 'pending_binding' THEN
    RAISE EXCEPTION 'Unbound renewal should be stored';
  END IF;
  -- Wrong offer and environment cannot consume the initial checkout token.
  IF public.apply_cakto_order('live', 'product', 'wrong', 'bad-offer-sub', 'bad-offer-order',
    1, 'paid', q_created, now(), q_token, now(), now() + interval '90 days') <> 'pending_binding' OR
     public.apply_cakto_order('sandbox', 'product', 'q', 'wrong-env-sub', 'wrong-env-order',
    1, 'paid', q_created, now(), q_token, now(), now() + interval '90 days') <> 'pending_binding' THEN
    RAISE EXCEPTION 'Intent crossed offer or environment';
  END IF;
  IF public.apply_cakto_order('live', 'product', 'q', 'q-sub', 'q-initial', 1, 'paid',
    q_created, now(), q_token, now(), now() + interval '1 day') <> 'applied' THEN
    RAISE EXCEPTION 'Delayed PIX should bind to its owner';
  END IF;
  IF public.apply_cakto_order('live', 'product', 'q', 'q-sub', 'q-initial', 1, 'paid',
    q_created, now(), q_token, now(), now() + interval '1 day') <> 'duplicate' THEN
    RAISE EXCEPTION 'Duplicate paid order should be idempotent';
  END IF;
  IF public.apply_cakto_order('live', 'product', 'q', 'q-sub', 'q-initial', 1, 'refunded',
    q_created, now()) <> 'applied' THEN
    RAISE EXCEPTION 'Initial refund should be recorded';
  END IF;
  IF public.apply_cakto_order('live', 'product', 'q', 'q-sub', 'q-initial', 1, 'paid',
    q_created, now(), q_token, now(), now() + interval '1 day') <> 'ignored_stale' THEN
    RAISE EXCEPTION 'Stale delivery resurrected refunded payment';
  END IF;
  IF public.apply_cakto_order('live', 'product', 'q', 'other-sub', 'reused-order', 1, 'paid',
    q_created, now(), q_token, now(), now() + interval '90 days') <> 'pending_binding' THEN
    RAISE EXCEPTION 'Consumed checkout token bound another subscription';
  END IF;
  -- A chargeback received first must also prevent resurrection.
  IF public.apply_cakto_order('live', 'product', 'a', 'a-sub', 'a-initial', NULL, 'chargedback',
    now(), now()) <> 'applied' OR
     public.apply_cakto_order('live', 'product', 'a', 'a-sub', 'a-initial', 0, 'paid',
    now(), now(), a_token, now(), now() + interval '365 days') <> 'ignored_stale' THEN
    RAISE EXCEPTION 'Early chargeback did not prevent access';
  END IF;
  IF public.apply_cakto_order('live', 'product', 'a', 'a-sub', 'a-renewal', 2, 'paid',
    now(), now(), NULL, now(), now() + interval '365 days') <> 'applied' THEN
    RAISE EXCEPTION 'Verified renewal of an established owner must succeed';
  END IF;
END
$ingest$;
RESET ROLE;

SET LOCAL ROLE authenticated;
DO $access$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '98610890-3f15-4cdf-b1e8-3bb1375405cb', true);
  IF NOT public.has_premium_access() OR
     public.cakto_membership_status()->>'plan' IS DISTINCT FROM 'premium_quarterly' OR
     (public.cakto_membership_status()->>'paidUntil')::timestamptz IS DISTINCT FROM now() + interval '90 days' THEN
    RAISE EXCEPTION 'Quarterly renewal should survive refund of an older payment';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', '98610890-3f15-4cdf-b1e8-3bb1375405cc', true);
  IF NOT public.has_premium_access() OR
     public.cakto_membership_status()->>'plan' IS DISTINCT FROM 'premium_yearly' THEN
    RAISE EXCEPTION 'Annual owner should see only their paid plan';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', '98610890-3f15-4cdf-b1e8-3bb1375405cd', true);
  IF NOT public.has_premium_access() OR public.cakto_membership_status() IS NOT NULL THEN
    RAISE EXCEPTION 'Canceled Stripe access should still last through its paid term';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  IF public.has_premium_access() OR public.cakto_membership_status() IS NOT NULL THEN
    RAISE EXCEPTION 'No identity must have no entitlement';
  END IF;
END
$access$;
RESET ROLE;

SET LOCAL ROLE service_role;
SELECT public.apply_cakto_order('live', 'product', 'q', 'q-sub', 'q-renewal', 2, 'chargedback', now(), now());
RESET ROLE;

SET LOCAL ROLE authenticated;
DO $revocation$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', '98610890-3f15-4cdf-b1e8-3bb1375405cb', true);
  IF public.has_premium_access() OR public.cakto_membership_status() IS NOT NULL THEN
    RAISE EXCEPTION 'Chargeback of the only paid term should revoke access';
  END IF;
END
$revocation$;
RESET ROLE;

ROLLBACK;

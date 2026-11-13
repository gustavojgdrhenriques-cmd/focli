-- Additive billing storage. Keep the Stripe tables, webhooks and entitlement
-- rules available to existing subscribers while Cakto checkout is prepared.
CREATE SCHEMA focli_billing;
REVOKE ALL ON SCHEMA focli_billing FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE focli_billing.cakto_memberships (
  environment text NOT NULL CHECK (environment IN ('sandbox', 'live')),
  subscription_id text NOT NULL CHECK (length(subscription_id) BETWEEN 1 AND 255),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id text NOT NULL CHECK (length(product_id) BETWEEN 1 AND 255),
  offer_id text NOT NULL CHECK (length(offer_id) BETWEEN 1 AND 255),
  plan text NOT NULL CHECK (plan IN ('premium_monthly', 'premium_quarterly', 'premium_yearly')),
  PRIMARY KEY (environment, subscription_id)
);
CREATE INDEX cakto_memberships_user_idx
  ON focli_billing.cakto_memberships (user_id, environment);

CREATE TABLE focli_billing.cakto_checkout_intents (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  environment text NOT NULL CHECK (environment IN ('sandbox', 'live')),
  product_id text NOT NULL CHECK (length(product_id) BETWEEN 1 AND 255),
  offer_id text NOT NULL CHECK (length(offer_id) BETWEEN 1 AND 255),
  plan text NOT NULL CHECK (plan IN ('premium_monthly', 'premium_quarterly', 'premium_yearly')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  claimed_subscription_id text,
  CHECK (created_at < expires_at)
);
CREATE INDEX cakto_checkout_intents_user_idx
  ON focli_billing.cakto_checkout_intents (user_id, environment, product_id, offer_id, plan)
  WHERE claimed_subscription_id IS NULL;
CREATE INDEX cakto_checkout_intents_owner_idx
  ON focli_billing.cakto_checkout_intents (user_id);

-- An order may be refunded before the approved webhook is delivered. Its
-- tombstone is independent of a membership, so no account must be guessed.
CREATE TABLE focli_billing.cakto_orders (
  environment text NOT NULL CHECK (environment IN ('sandbox', 'live')),
  order_id text NOT NULL CHECK (length(order_id) BETWEEN 1 AND 255),
  subscription_id text NOT NULL CHECK (length(subscription_id) BETWEEN 1 AND 255),
  product_id text NOT NULL CHECK (length(product_id) BETWEEN 1 AND 255),
  offer_id text NOT NULL CHECK (length(offer_id) BETWEEN 1 AND 255),
  subscription_period integer CHECK (subscription_period >= 0),
  payment_state text NOT NULL CHECK (payment_state IN ('paid', 'refunded', 'chargedback')),
  order_created_at timestamptz NOT NULL,
  event_at timestamptz NOT NULL,
  paid_from timestamptz,
  paid_until timestamptz,
  CHECK (event_at >= order_created_at),
  CHECK ((paid_from IS NULL AND paid_until IS NULL AND payment_state <> 'paid')
    OR (paid_from IS NOT NULL AND paid_until IS NOT NULL AND paid_from < paid_until)),
  PRIMARY KEY (environment, order_id)
);
CREATE INDEX cakto_orders_paid_membership_idx
  ON focli_billing.cakto_orders (environment, subscription_id, paid_until DESC)
  WHERE payment_state = 'paid';

ALTER TABLE focli_billing.cakto_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE focli_billing.cakto_checkout_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE focli_billing.cakto_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA focli_billing FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
CREATE FUNCTION focli_billing.active_cakto_membership(p_user_id uuid, p_environment text)
RETURNS jsonb
LANGUAGE sql STABLE SET search_path = pg_catalog
AS $active_cakto$
  SELECT jsonb_build_object('plan', membership.plan, 'paidUntil', orders.paid_until)
  FROM focli_billing.cakto_memberships AS membership
  JOIN focli_billing.cakto_orders AS orders
    ON orders.environment = membership.environment
   AND orders.subscription_id = membership.subscription_id
   AND orders.product_id = membership.product_id
   AND orders.offer_id = membership.offer_id
  WHERE membership.user_id = p_user_id
    AND membership.environment = p_environment
    AND orders.payment_state = 'paid'
    AND orders.paid_from <= now()
    AND orders.paid_until > now()
  ORDER BY orders.paid_until DESC, orders.order_id
  LIMIT 1
$active_cakto$;
REVOKE ALL ON FUNCTION focli_billing.active_cakto_membership(uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.cakto_membership_status()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $cakto_status$
  SELECT focli_billing.active_cakto_membership(auth.uid(), public.premium_environment())
$cakto_status$;
REVOKE ALL ON FUNCTION public.cakto_membership_status()
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cakto_membership_status() TO authenticated;

-- CREATE OR REPLACE keeps the ACL, including the ENEM executor grant.
CREATE OR REPLACE FUNCTION public.has_premium_access()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $premium_access$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions
    WHERE user_id = auth.uid()
      AND environment = public.premium_environment()
      AND price_id IN ('premium_monthly', 'premium_yearly')
      AND (
        (status IN ('active', 'trialing', 'past_due')
          AND (current_period_end IS NULL OR current_period_end > now()))
        OR (status = 'canceled' AND current_period_end > now())
      )
  ) OR public.cakto_membership_status() IS NOT NULL
$premium_access$;
--> statement-breakpoint
CREATE FUNCTION public.reserve_cakto_checkout(
  p_user_id uuid, p_product_id text, p_offer_id text, p_plan text
)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $reserve_cakto$
DECLARE
  v_environment text := public.premium_environment();
  v_token uuid;
BEGIN
  -- Cakto's public API does not expose a sandbox. Check the authoritative
  -- database environment again in the reservation transaction.
  IF v_environment <> 'live' THEN
    RAISE EXCEPTION 'Cakto checkout requires live payments' USING ERRCODE = '22023';
  END IF;
  IF p_user_id IS NULL
    OR p_product_id IS NULL OR length(btrim(p_product_id)) NOT BETWEEN 1 AND 255
    OR p_offer_id IS NULL OR length(btrim(p_offer_id)) NOT BETWEEN 1 AND 255
    OR p_plan IS NULL OR p_plan NOT IN ('premium_monthly', 'premium_quarterly', 'premium_yearly')
  THEN
    RAISE EXCEPTION 'Invalid Cakto checkout' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(
    'focli.cakto.checkout/' || v_environment || '/' || p_user_id::text, 0
  ));

  IF EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = p_user_id AND environment = v_environment
      AND price_id IN ('premium_monthly', 'premium_yearly')
      AND (
        (status IN ('active', 'trialing', 'past_due')
          AND (current_period_end IS NULL OR current_period_end > now()))
        OR (status = 'canceled' AND current_period_end > now())
      )
  ) OR focli_billing.active_cakto_membership(p_user_id, v_environment) IS NOT NULL THEN
    RETURN NULL;
  END IF;

  SELECT token INTO v_token
  FROM focli_billing.cakto_checkout_intents
  WHERE user_id = p_user_id AND environment = v_environment
    AND product_id = p_product_id AND offer_id = p_offer_id AND plan = p_plan
    AND expires_at > now() AND claimed_subscription_id IS NULL
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_token IS NULL THEN
    INSERT INTO focli_billing.cakto_checkout_intents (user_id, environment, product_id, offer_id, plan)
    VALUES (p_user_id, v_environment, p_product_id, p_offer_id, p_plan)
    RETURNING token INTO v_token;
  END IF;

  RETURN v_token::text;
END;
$reserve_cakto$;
REVOKE ALL ON FUNCTION public.reserve_cakto_checkout(uuid, text, text, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reserve_cakto_checkout(uuid, text, text, text) TO service_role;
--> statement-breakpoint
CREATE FUNCTION public.apply_cakto_order(
  p_environment text,
  p_product_id text,
  p_offer_id text,
  p_subscription_id text,
  p_order_id text,
  p_subscription_period integer,
  p_payment_state text,
  p_order_created_at timestamptz,
  p_event_at timestamptz,
  p_callback text DEFAULT NULL,
  p_paid_from timestamptz DEFAULT NULL,
  p_paid_until timestamptz DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $apply_cakto$
DECLARE
  v_order focli_billing.cakto_orders%ROWTYPE;
  v_intent focli_billing.cakto_checkout_intents%ROWTYPE;
  v_membership focli_billing.cakto_memberships%ROWTYPE;
  v_order_exists boolean;
  v_outcome text := 'applied';
BEGIN
  IF p_environment IS NULL OR p_environment NOT IN ('sandbox', 'live')
    OR p_product_id IS NULL OR length(btrim(p_product_id)) NOT BETWEEN 1 AND 255
    OR p_offer_id IS NULL OR length(btrim(p_offer_id)) NOT BETWEEN 1 AND 255
    OR p_subscription_id IS NULL OR length(btrim(p_subscription_id)) NOT BETWEEN 1 AND 255
    OR p_order_id IS NULL OR length(btrim(p_order_id)) NOT BETWEEN 1 AND 255
    OR p_subscription_period < 0
    OR p_payment_state IS NULL OR p_payment_state NOT IN ('paid', 'refunded', 'chargedback')
    OR p_order_created_at IS NULL OR NOT isfinite(p_order_created_at)
    OR p_event_at IS NULL OR NOT isfinite(p_event_at)
    OR p_event_at < p_order_created_at OR p_event_at > now() + interval '5 minutes'
  THEN
    RAISE EXCEPTION 'Invalid Cakto order' USING ERRCODE = '22023';
  END IF;
  IF p_payment_state = 'paid' AND (
    p_paid_from IS NULL OR p_paid_until IS NULL
    OR NOT isfinite(p_paid_from) OR NOT isfinite(p_paid_until)
    OR p_paid_from >= p_paid_until OR p_event_at >= p_paid_until
  ) THEN
    RAISE EXCEPTION 'Invalid Cakto paid period' USING ERRCODE = '22023';
  END IF;

  -- Serialize all orders on a subscription. The unique order key also rejects
  -- a concurrent attempt to attach the same order to another subscription.
  PERFORM pg_advisory_xact_lock(hashtextextended(
    'focli.cakto.subscription/' || p_environment || '/' || p_subscription_id, 0
  ));
  SELECT * INTO v_order
  FROM focli_billing.cakto_orders
  WHERE environment = p_environment AND order_id = p_order_id
  FOR UPDATE;
  v_order_exists := FOUND;
  IF v_order_exists AND (
    v_order.subscription_id <> p_subscription_id OR v_order.product_id <> p_product_id
    OR v_order.offer_id <> p_offer_id
    OR (v_order.subscription_period IS NOT NULL AND p_subscription_period IS NOT NULL
      AND v_order.subscription_period <> p_subscription_period)
    OR v_order.order_created_at <> p_order_created_at
  ) THEN
    RAISE EXCEPTION 'Cakto order identity changed' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_membership
  FROM focli_billing.cakto_memberships
  WHERE environment = p_environment AND subscription_id = p_subscription_id;
  IF FOUND THEN
    IF v_membership.product_id <> p_product_id OR v_membership.offer_id <> p_offer_id THEN
      RAISE EXCEPTION 'Cakto subscription identity changed' USING ERRCODE = '23514';
    END IF;
  ELSIF p_payment_state = 'paid' THEN
    IF p_callback ~ '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$' THEN
      SELECT * INTO v_intent
      FROM focli_billing.cakto_checkout_intents
      WHERE token = p_callback::uuid AND environment = p_environment
        AND product_id = p_product_id AND offer_id = p_offer_id
        AND claimed_subscription_id IS NULL
        AND p_order_created_at >= created_at - interval '5 minutes'
        AND p_order_created_at <= expires_at
      FOR UPDATE;
    END IF;

    IF v_intent.token IS NULL THEN
      v_outcome := 'pending_binding';
    ELSE
      INSERT INTO focli_billing.cakto_memberships (
        environment, subscription_id, user_id, product_id, offer_id, plan
      ) VALUES (p_environment, p_subscription_id, v_intent.user_id, p_product_id, p_offer_id, v_intent.plan);
      UPDATE focli_billing.cakto_checkout_intents
        SET claimed_subscription_id = p_subscription_id WHERE token = v_intent.token;
    END IF;
  END IF;

  IF v_order_exists THEN
    IF v_order.payment_state = p_payment_state THEN
      IF p_payment_state = 'paid' AND (
        v_order.paid_from <> p_paid_from OR v_order.paid_until <> p_paid_until
      ) THEN
        RAISE EXCEPTION 'Cakto paid period changed' USING ERRCODE = '23514';
      END IF;
      RETURN CASE WHEN v_outcome = 'pending_binding' THEN v_outcome ELSE 'duplicate' END;
    END IF;
    IF v_order.payment_state <> 'paid' AND (
      p_payment_state = 'paid' OR v_order.event_at > p_event_at
    ) THEN
      RETURN 'ignored_stale';
    END IF;
    UPDATE focli_billing.cakto_orders
      SET payment_state = p_payment_state, event_at = p_event_at
      WHERE environment = p_environment AND order_id = p_order_id;
  ELSE
    INSERT INTO focli_billing.cakto_orders (
      environment, order_id, subscription_id, product_id, offer_id, subscription_period,
      payment_state, order_created_at, event_at, paid_from, paid_until
    ) VALUES (
      p_environment, p_order_id, p_subscription_id, p_product_id, p_offer_id, p_subscription_period,
      p_payment_state, p_order_created_at, p_event_at,
      CASE WHEN p_payment_state = 'paid' THEN p_paid_from END,
      CASE WHEN p_payment_state = 'paid' THEN p_paid_until END
    );
  END IF;

  RETURN v_outcome;
END;
$apply_cakto$;
REVOKE ALL ON FUNCTION public.apply_cakto_order(
  text, text, text, text, text, integer, text, timestamptz, timestamptz, text, timestamptz, timestamptz
) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.apply_cakto_order(
  text, text, text, text, text, integer, text, timestamptz, timestamptz, text, timestamptz, timestamptz
) TO service_role;

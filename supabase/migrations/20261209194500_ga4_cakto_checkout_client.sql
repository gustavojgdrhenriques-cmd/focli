-- Additive GA4 client id for a Cakto checkout intent.
-- Does not replace checkout reservation or order application.

ALTER TABLE focli_billing.cakto_checkout_intents
  ADD COLUMN ga_client_id text;

ALTER TABLE focli_billing.cakto_checkout_intents
  ADD CONSTRAINT cakto_checkout_intents_ga_client_id_check
  CHECK (ga_client_id IS NULL OR ga_client_id ~ '^[0-9]{1,20}\.[0-9]{1,20}$');

CREATE FUNCTION public.attach_ga_client(p_user_id uuid, p_token uuid, p_client_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $attach_ga$
DECLARE
  v_updated integer;
BEGIN
  IF p_user_id IS NULL
    OR p_token IS NULL
    OR p_client_id IS NULL
    OR p_client_id !~ '^[0-9]{1,20}\.[0-9]{1,20}$'
  THEN
    RETURN false;
  END IF;

  UPDATE focli_billing.cakto_checkout_intents
  SET ga_client_id = p_client_id
  WHERE token = p_token
    AND user_id = p_user_id
    AND claimed_subscription_id IS NULL
    AND environment = 'live';
  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated = 1;
END;
$attach_ga$;

REVOKE ALL ON FUNCTION public.attach_ga_client(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.attach_ga_client(uuid, uuid, text) TO service_role;

CREATE FUNCTION public.ga4_checkout_context(p_environment text, p_order_id text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog
AS $ga4_context$
  SELECT jsonb_build_object(
    'clientId', intent.ga_client_id,
    'plan', membership.plan,
    'userId', membership.user_id
  )
  FROM focli_billing.cakto_orders AS orders
  JOIN focli_billing.cakto_memberships AS membership
    ON membership.environment = orders.environment
   AND membership.subscription_id = orders.subscription_id
   AND membership.product_id = orders.product_id
   AND membership.offer_id = orders.offer_id
  LEFT JOIN focli_billing.cakto_checkout_intents AS intent
    ON intent.environment = orders.environment
   AND intent.claimed_subscription_id = orders.subscription_id
   AND intent.user_id = membership.user_id
   AND intent.product_id = orders.product_id
   AND intent.offer_id = orders.offer_id
  WHERE p_environment IN ('sandbox', 'live')
    AND orders.environment = p_environment
    AND orders.order_id = p_order_id
    AND orders.payment_state = 'paid'
    AND NOT EXISTS (
      SELECT 1
      FROM focli_billing.cakto_orders AS earlier
      WHERE earlier.environment = orders.environment
        AND earlier.subscription_id = orders.subscription_id
        AND earlier.payment_state = 'paid'
        AND (earlier.event_at, earlier.order_id) < (orders.event_at, orders.order_id)
    )
  ORDER BY (intent.ga_client_id IS NULL), intent.created_at DESC NULLS LAST
  LIMIT 1
$ga4_context$;

REVOKE ALL ON FUNCTION public.ga4_checkout_context(text, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ga4_checkout_context(text, text) TO service_role;

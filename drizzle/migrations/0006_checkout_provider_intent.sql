-- Additive PAY-R1 rollout. Hosted execution requires separate explicit approval.
ALTER TABLE public.checkout_attempts
  ADD COLUMN provider_operation text,
  ADD COLUMN provider_state text,
  ADD COLUMN provider_target text,
  ADD CONSTRAINT checkout_provider_intent CHECK (
    (provider_operation IS NULL AND provider_state IS NULL AND provider_target IS NULL)
    OR (provider_operation IS NOT NULL AND provider_state IS NOT NULL
      AND provider_operation IN ('customer','checkout','expire')
      AND provider_state IN ('inflight','uncertain')
      AND ((provider_operation = 'expire' AND provider_target IS NOT NULL)
        OR (provider_operation IN ('customer','checkout') AND provider_target IS NULL)))
  );

-- Lease fencing alone cannot fence a provider POST. An inflight intent pins its
-- owner without a TTL takeover. A crashed owner requires explicit reconciliation.
-- A settled ambiguous call may be retried only as the same durable operation.
CREATE OR REPLACE FUNCTION public.manage_checkout_attempt(
  p_user_id uuid, p_action text, p_price_id text DEFAULT NULL,
  p_return_url text DEFAULT NULL, p_email text DEFAULT NULL,
  p_attempt_id uuid DEFAULT NULL, p_lease_token uuid DEFAULT NULL,
  p_customer_id text DEFAULT NULL, p_stripe_price_id text DEFAULT NULL,
  p_session_id text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE selected_env text := public.premium_environment(); attempt public.checkout_attempts;
  operation_kind text; operation_target text;
BEGIN
  IF p_action IS NULL OR p_action NOT IN ('claim','save','rotate','release','reset_stale',
      'begin_customer','begin_checkout','begin_expire','uncertain','finish_expire') THEN
    RAISE EXCEPTION 'Invalid checkout operation';
  END IF;
  IF p_action = 'claim' THEN
    INSERT INTO public.checkout_attempts(user_id,environment,price_id,return_url,customer_email)
      VALUES (p_user_id,selected_env,p_price_id,p_return_url,p_email)
      ON CONFLICT (user_id,environment) DO NOTHING;
  END IF;
  SELECT * INTO attempt FROM public.checkout_attempts
    WHERE user_id=p_user_id AND environment=selected_env FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Checkout reservation missing'; END IF;
  IF p_action = 'claim' THEN
    IF attempt.provider_state = 'inflight' THEN
      RETURN jsonb_build_object('busy',true,'reconciliation_required',true);
    END IF;
    IF attempt.lease_until > clock_timestamp() THEN RETURN jsonb_build_object('busy',true); END IF;
    UPDATE public.checkout_attempts SET lease_token=gen_random_uuid(),lease_until=clock_timestamp()+interval '2 minutes'
      WHERE user_id=p_user_id AND environment=selected_env RETURNING * INTO attempt;
    RETURN to_jsonb(attempt);
  END IF;
  IF attempt.attempt_id IS DISTINCT FROM p_attempt_id OR attempt.lease_token IS NULL OR attempt.lease_token IS DISTINCT FROM p_lease_token THEN
    RAISE EXCEPTION 'Checkout lease changed' USING ERRCODE='40001';
  END IF;

  IF p_action = 'uncertain' THEN
    -- A lost response to a successful save must not recreate the cleared intent.
    IF attempt.provider_operation IS NOT NULL THEN
      UPDATE public.checkout_attempts SET provider_state='uncertain'
        WHERE user_id=p_user_id AND environment=selected_env RETURNING * INTO attempt;
    END IF;
  ELSIF p_action = 'release' THEN
    IF attempt.provider_state = 'inflight' THEN RAISE EXCEPTION 'Checkout reconciliation required'; END IF;
    UPDATE public.checkout_attempts SET lease_token=NULL,lease_until=NULL
      WHERE user_id=p_user_id AND environment=selected_env RETURNING * INTO attempt;
  ELSIF p_action = 'finish_expire' THEN
    IF attempt.provider_operation IS DISTINCT FROM 'expire' OR attempt.provider_state IS DISTINCT FROM 'inflight'
      OR attempt.provider_target IS DISTINCT FROM p_session_id OR attempt.stripe_session_id IS DISTINCT FROM p_session_id THEN
      RAISE EXCEPTION 'Checkout expiry intent changed' USING ERRCODE='40001';
    END IF;
    UPDATE public.checkout_attempts SET provider_operation=NULL,provider_state=NULL,provider_target=NULL,
      lease_until=clock_timestamp()+interval '2 minutes'
      WHERE user_id=p_user_id AND environment=selected_env RETURNING * INTO attempt;
  ELSIF p_action IN ('begin_customer','begin_checkout','begin_expire') THEN
    IF attempt.lease_until IS NULL OR attempt.lease_until <= clock_timestamp() THEN
      RAISE EXCEPTION 'Checkout lease expired' USING ERRCODE='40001';
    END IF;
    operation_kind := substr(p_action,7);
    operation_target := CASE WHEN operation_kind='expire' THEN p_session_id ELSE NULL END;
    IF attempt.provider_operation IS NOT NULL AND
      (attempt.provider_state IS DISTINCT FROM 'uncertain' OR attempt.provider_operation IS DISTINCT FROM operation_kind
        OR attempt.provider_target IS DISTINCT FROM operation_target) THEN
      RAISE EXCEPTION 'Checkout operation unresolved' USING ERRCODE='40001';
    END IF;
    IF operation_kind IN ('customer','checkout') AND
      (NOT isfinite(attempt.started_at) OR attempt.started_at > clock_timestamp()
        OR attempt.started_at <= clock_timestamp()-interval '20 hours') THEN
      RAISE EXCEPTION 'Checkout reconciliation required';
    END IF;
    IF (operation_kind='customer' AND attempt.stripe_customer_id IS NOT NULL)
      OR (operation_kind='checkout' AND (attempt.stripe_customer_id IS NULL OR attempt.stripe_price_id IS NULL OR attempt.stripe_session_id IS NOT NULL))
      OR (operation_kind='expire' AND (p_session_id IS NULL OR attempt.stripe_session_id IS DISTINCT FROM p_session_id)) THEN
      RAISE EXCEPTION 'Checkout operation target invalid';
    END IF;
    UPDATE public.checkout_attempts SET provider_operation=operation_kind,provider_state='inflight',provider_target=operation_target
      WHERE user_id=p_user_id AND environment=selected_env RETURNING * INTO attempt;
  ELSIF p_action = 'save' THEN
    IF attempt.provider_operation IS NOT NULL THEN
      IF attempt.provider_state IS DISTINCT FROM 'inflight'
        OR (attempt.provider_operation='customer' AND (coalesce(p_customer_id,'')='' OR p_session_id IS NOT NULL OR p_stripe_price_id IS NOT NULL))
        OR (attempt.provider_operation='checkout' AND (coalesce(p_session_id,'')='' OR p_customer_id IS NOT NULL OR p_stripe_price_id IS NOT NULL))
        OR attempt.provider_operation='expire' THEN
        RAISE EXCEPTION 'Checkout operation unresolved' USING ERRCODE='40001';
      END IF;
    ELSIF attempt.lease_until IS NULL OR attempt.lease_until <= clock_timestamp() THEN
      RAISE EXCEPTION 'Checkout lease expired' USING ERRCODE='40001';
    END IF;
    IF (attempt.stripe_customer_id IS NOT NULL AND p_customer_id IS NOT NULL AND attempt.stripe_customer_id IS DISTINCT FROM p_customer_id)
      OR (attempt.stripe_price_id IS NOT NULL AND p_stripe_price_id IS NOT NULL AND attempt.stripe_price_id IS DISTINCT FROM p_stripe_price_id)
      OR (attempt.stripe_session_id IS NOT NULL AND p_session_id IS NOT NULL AND attempt.stripe_session_id IS DISTINCT FROM p_session_id) THEN
      RAISE EXCEPTION 'Checkout provider identity changed' USING ERRCODE='40001';
    END IF;
    UPDATE public.checkout_attempts SET stripe_customer_id=coalesce(p_customer_id,stripe_customer_id),
      stripe_price_id=coalesce(p_stripe_price_id,stripe_price_id),stripe_session_id=coalesce(p_session_id,stripe_session_id),
      provider_operation=NULL,provider_state=NULL,provider_target=NULL,
      lease_until=CASE WHEN attempt.provider_operation IS NOT NULL THEN clock_timestamp()+interval '2 minutes' ELSE lease_until END
      WHERE user_id=p_user_id AND environment=selected_env RETURNING * INTO attempt;
  ELSE
    IF attempt.provider_operation IS NOT NULL THEN RAISE EXCEPTION 'Checkout operation unresolved' USING ERRCODE='40001'; END IF;
    IF attempt.lease_until IS NULL OR attempt.lease_until <= clock_timestamp() THEN
      RAISE EXCEPTION 'Checkout lease expired' USING ERRCODE='40001';
    END IF;
    IF p_action='rotate' AND attempt.stripe_session_id IS NULL THEN RAISE EXCEPTION 'Unresolved checkout cannot rotate'; END IF;
    IF p_action='reset_stale' AND (attempt.stripe_session_id IS NOT NULL OR attempt.started_at >= clock_timestamp()-interval '25 hours') THEN
      RAISE EXCEPTION 'Checkout attempt is not stale';
    END IF;
    UPDATE public.checkout_attempts SET attempt_id=gen_random_uuid(),price_id=p_price_id,return_url=p_return_url,
      stripe_price_id=NULL,stripe_session_id=NULL,started_at=clock_timestamp(),lease_until=clock_timestamp()+interval '2 minutes'
      WHERE user_id=p_user_id AND environment=selected_env RETURNING * INTO attempt;
  END IF;
  RETURN to_jsonb(attempt);
END $$;
REVOKE ALL ON FUNCTION public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text) TO service_role;

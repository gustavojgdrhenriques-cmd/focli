-- Additive only. Apply to a hosted database only after explicit approval.
CREATE TABLE public.checkout_attempts (
  user_id uuid NOT NULL REFERENCES auth.users(id),
  environment text NOT NULL CHECK (environment IN ('live', 'sandbox')),
  attempt_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  price_id text NOT NULL CHECK (price_id IN ('premium_monthly', 'premium_yearly')),
  return_url text NOT NULL,
  customer_email text,
  stripe_customer_id text,
  stripe_price_id text,
  stripe_session_id text,
  started_at timestamptz NOT NULL DEFAULT now(),
  lease_token uuid,
  lease_until timestamptz,
  PRIMARY KEY (user_id, environment)
);
ALTER TABLE public.checkout_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.checkout_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.checkout_attempts TO service_role;

-- Row locking coordinates distinct application instances. Fencing tokens stop
-- an expired worker from saving/releasing a lease acquired by another worker.
CREATE FUNCTION public.manage_checkout_attempt(
  p_user_id uuid, p_action text, p_price_id text DEFAULT NULL,
  p_return_url text DEFAULT NULL, p_email text DEFAULT NULL,
  p_attempt_id uuid DEFAULT NULL, p_lease_token uuid DEFAULT NULL,
  p_customer_id text DEFAULT NULL, p_stripe_price_id text DEFAULT NULL,
  p_session_id text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE selected_env text := public.premium_environment(); attempt public.checkout_attempts;
BEGIN
  IF p_action IS NULL OR p_action NOT IN ('claim', 'save', 'rotate', 'release') THEN RAISE EXCEPTION 'Invalid checkout operation'; END IF;
  IF p_action = 'claim' THEN
    INSERT INTO public.checkout_attempts(user_id, environment, price_id, return_url, customer_email)
      VALUES (p_user_id, selected_env, p_price_id, p_return_url, p_email)
      ON CONFLICT (user_id, environment) DO NOTHING;
  END IF;
  SELECT * INTO attempt FROM public.checkout_attempts
    WHERE user_id = p_user_id AND environment = selected_env FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Checkout reservation missing'; END IF;
  IF p_action = 'claim' THEN
    IF attempt.lease_until > now() THEN RETURN jsonb_build_object('busy', true); END IF;
    UPDATE public.checkout_attempts SET lease_token = gen_random_uuid(), lease_until = now() + interval '2 minutes'
      WHERE user_id = p_user_id AND environment = selected_env RETURNING * INTO attempt;
  ELSE
    IF attempt.attempt_id IS DISTINCT FROM p_attempt_id OR attempt.lease_token IS NULL OR attempt.lease_token IS DISTINCT FROM p_lease_token THEN
      RAISE EXCEPTION 'Checkout lease changed' USING ERRCODE = '40001';
    END IF;
    IF p_action = 'save' THEN
      UPDATE public.checkout_attempts SET
        stripe_customer_id = coalesce(p_customer_id, stripe_customer_id),
        stripe_price_id = coalesce(p_stripe_price_id, stripe_price_id),
        stripe_session_id = coalesce(p_session_id, stripe_session_id)
        WHERE user_id = p_user_id AND environment = selected_env RETURNING * INTO attempt;
    ELSIF p_action = 'rotate' THEN
      -- Server rotates only after expiry or a completed checkout whose subscription is terminal.
      IF attempt.stripe_session_id IS NULL THEN RAISE EXCEPTION 'Unresolved checkout cannot rotate'; END IF;
      UPDATE public.checkout_attempts SET attempt_id = gen_random_uuid(), price_id = p_price_id,
        return_url = p_return_url, stripe_price_id = NULL, stripe_session_id = NULL,
        started_at = now(), lease_until = now() + interval '2 minutes'
        WHERE user_id = p_user_id AND environment = selected_env RETURNING * INTO attempt;
    ELSE
      UPDATE public.checkout_attempts SET lease_token = NULL, lease_until = NULL
        WHERE user_id = p_user_id AND environment = selected_env RETURNING * INTO attempt;
    END IF;
  END IF;
  RETURN to_jsonb(attempt);
END $$;
REVOKE ALL ON FUNCTION public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text) TO service_role;

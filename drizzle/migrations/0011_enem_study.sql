-- Authenticated ENEM history is corrected by the server. Browser input never
-- supplies a user id, answer key, entitlement, correctness or timestamp.
CREATE ROLE focli_enem_executor NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
-- The creator already receives ADMIN on PostgreSQL 16+. Grant a separate
-- ordinary membership for SET ROLE and inherited owner privileges. Requesting
-- ADMIN here fails for a non-superuser granting membership back to itself.
GRANT focli_enem_executor TO CURRENT_USER;
--> statement-breakpoint
CREATE SCHEMA enem_internal;
REVOKE ALL ON SCHEMA enem_internal FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA enem_internal TO authenticated, focli_enem_executor;
-- CREATE is temporary: PostgreSQL requires it to transfer function ownership.
GRANT CREATE ON SCHEMA enem_internal TO focli_enem_executor;
GRANT USAGE ON SCHEMA public TO focli_enem_executor;
GRANT EXECUTE ON FUNCTION public.has_premium_access() TO focli_enem_executor;
-- Supabase owns auth: a project administrator can use auth.uid(), but cannot
-- grant its schema privileges. Delegate only that read of request identity.
-- This argument-free helper stays owned by the migrator (postgres); it never
-- reads application tables and is callable only by the restricted executor.
CREATE FUNCTION enem_internal.current_user_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $enem_identity$ SELECT auth.uid() $enem_identity$;
REVOKE ALL ON FUNCTION enem_internal.current_user_id() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION enem_internal.current_user_id() TO focli_enem_executor;
--> statement-breakpoint
CREATE TABLE enem_internal.question_catalog (
  id text PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 160),
  answer_index integer NOT NULL CHECK (answer_index BETWEEN 0 AND 4),
  explanation jsonb NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(explanation) = 'array')
);
ALTER TABLE enem_internal.question_catalog ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE enem_internal.question_catalog FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE enem_internal.question_catalog TO focli_enem_executor;
CREATE POLICY enem_catalog_executor_read ON enem_internal.question_catalog
  FOR SELECT TO focli_enem_executor USING (true);
--> statement-breakpoint
CREATE TABLE public.enem_attempts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  question_id text NOT NULL REFERENCES enem_internal.question_catalog(id),
  selected integer NOT NULL CHECK (selected BETWEEN 0 AND 4),
  answer_index integer NOT NULL CHECK (answer_index BETWEEN 0 AND 4),
  correct boolean GENERATED ALWAYS AS (selected = answer_index) STORED,
  answered_at timestamptz NOT NULL,
  PRIMARY KEY (user_id, request_id)
);
CREATE INDEX enem_attempts_owner_time ON public.enem_attempts(user_id, answered_at, request_id);
CREATE INDEX enem_attempts_owner_question ON public.enem_attempts(user_id, question_id);
CREATE INDEX enem_attempts_question_fk ON public.enem_attempts(question_id);
ALTER TABLE public.enem_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.enem_attempts FROM PUBLIC, anon, authenticated, service_role;
-- This existing hosted role receives table grants through postgres defaults.
-- Restrict only the new ENEM table; preserve defaults and all older objects.
DO $enem_inherited_acl$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname = 'sandbox_exec') THEN
    REVOKE ALL ON TABLE public.enem_attempts FROM sandbox_exec;
  END IF;
END;
$enem_inherited_acl$;
GRANT SELECT ON TABLE public.enem_attempts TO authenticated;
GRANT SELECT, INSERT ON TABLE public.enem_attempts TO focli_enem_executor;
CREATE POLICY enem_attempts_owner_read ON public.enem_attempts
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY enem_attempts_executor_read ON public.enem_attempts
  FOR SELECT TO focli_enem_executor
  USING (user_id = (SELECT enem_internal.current_user_id()));
CREATE POLICY enem_attempts_executor_insert ON public.enem_attempts
  FOR INSERT TO focli_enem_executor
  WITH CHECK (user_id = (SELECT enem_internal.current_user_id()));
--> statement-breakpoint
CREATE FUNCTION enem_internal.study_snapshot() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $enem_snapshot$
DECLARE
  v_user uuid := enem_internal.current_user_id();
  v_attempts jsonb;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', a.request_id,
    'questionId', a.question_id,
    'selected', a.selected,
    'correct', a.correct,
    'at', a.answered_at
  ) ORDER BY a.answered_at, a.request_id), '[]'::jsonb)
  INTO v_attempts
  FROM public.enem_attempts a WHERE a.user_id = v_user;
  RETURN jsonb_build_object(
    'userId', v_user,
    'hasPlus', public.has_premium_access(),
    'attempts', v_attempts
  );
END;
$enem_snapshot$;
ALTER FUNCTION enem_internal.study_snapshot() OWNER TO focli_enem_executor;
REVOKE ALL ON FUNCTION enem_internal.study_snapshot() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION enem_internal.study_snapshot() TO authenticated;
--> statement-breakpoint
CREATE FUNCTION enem_internal.submit_attempt(
  p_request_id uuid, p_question_id text, p_selected integer
) RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog
AS $enem_submit$
DECLARE
  v_user uuid := enem_internal.current_user_id();
  v_plus boolean;
  v_at timestamptz;
  v_day_start timestamptz;
  v_day_end timestamptz;
  v_attempt public.enem_attempts%ROWTYPE;
  v_catalog enem_internal.question_catalog%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  IF p_request_id IS NULL OR p_question_id IS NULL
    OR length(p_question_id) NOT BETWEEN 1 AND 160
    OR p_selected IS NULL OR p_selected NOT BETWEEN 0 AND 4 THEN
    RAISE EXCEPTION 'invalid_attempt' USING ERRCODE = '22023';
  END IF;

  -- Serialize all new answers for this identity, including concurrent requests
  -- on different connections. A UUID idempotency retry is checked before quotas.
  PERFORM pg_advisory_xact_lock(hashtextextended('focli:enem:' || v_user::text, 0));
  v_at := clock_timestamp();
  v_plus := public.has_premium_access();
  SELECT * INTO v_attempt FROM public.enem_attempts a
    WHERE a.user_id = v_user AND a.request_id = p_request_id;
  IF FOUND THEN
    IF v_attempt.question_id <> p_question_id OR v_attempt.selected <> p_selected THEN
      RAISE EXCEPTION 'idempotency_conflict' USING ERRCODE = '23505';
    END IF;
  ELSE
    SELECT * INTO v_catalog FROM enem_internal.question_catalog q WHERE q.id = p_question_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'unknown_question' USING ERRCODE = '22023';
    END IF;
    IF NOT v_plus THEN
      IF EXISTS (
        SELECT 1 FROM public.enem_attempts a
        WHERE a.user_id = v_user AND a.question_id = p_question_id
      ) THEN
        RAISE EXCEPTION 'plus_required_to_retry' USING ERRCODE = 'P0001';
      END IF;
      v_day_start := date_trunc('day', v_at AT TIME ZONE 'America/Fortaleza')
        AT TIME ZONE 'America/Fortaleza';
      v_day_end := (date_trunc('day', v_at AT TIME ZONE 'America/Fortaleza')
        + interval '1 day') AT TIME ZONE 'America/Fortaleza';
      IF (SELECT count(*) FROM public.enem_attempts a
        WHERE a.user_id = v_user AND a.answered_at >= v_day_start
          AND a.answered_at < v_day_end) >= 5 THEN
        RAISE EXCEPTION 'daily_limit_reached' USING ERRCODE = 'P0001';
      END IF;
    END IF;
    INSERT INTO public.enem_attempts(user_id, request_id, question_id, selected, answer_index, answered_at)
      VALUES(v_user, p_request_id, p_question_id, p_selected, v_catalog.answer_index, v_at)
      RETURNING * INTO v_attempt;
  END IF;
  -- Answer correction is returned only after a recorded answer. Explanations
  -- stay private and are released exclusively to the current Plus entitlement.
  IF v_plus THEN
    SELECT * INTO v_catalog FROM enem_internal.question_catalog q WHERE q.id = p_question_id;
  END IF;
  RETURN jsonb_build_object(
    'id', v_attempt.request_id,
    'questionId', v_attempt.question_id,
    'selected', v_attempt.selected,
    'correct', v_attempt.correct,
    'at', v_attempt.answered_at,
    'answerIndex', v_attempt.answer_index,
    'explanation', CASE WHEN v_plus THEN v_catalog.explanation ELSE NULL END,
    'hasPlus', v_plus
  );
END;
$enem_submit$;
ALTER FUNCTION enem_internal.submit_attempt(uuid, text, integer) OWNER TO focli_enem_executor;
REVOKE ALL ON FUNCTION enem_internal.submit_attempt(uuid, text, integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION enem_internal.submit_attempt(uuid, text, integer) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION enem_internal.study_solution(p_question_id text) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $enem_solution$
DECLARE
  v_user uuid := enem_internal.current_user_id();
  v_catalog enem_internal.question_catalog%ROWTYPE;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  IF NOT public.has_premium_access() THEN
    RAISE EXCEPTION 'plus_required' USING ERRCODE = '42501';
  END IF;
  IF p_question_id IS NULL OR length(p_question_id) NOT BETWEEN 1 AND 160 THEN
    RAISE EXCEPTION 'invalid_question' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.enem_attempts a
    WHERE a.user_id = v_user AND a.question_id = p_question_id AND NOT a.correct
  ) THEN
    RAISE EXCEPTION 'solution_unavailable' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_catalog FROM enem_internal.question_catalog q WHERE q.id = p_question_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'solution_unavailable' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'questionId', v_catalog.id,
    'answerIndex', v_catalog.answer_index,
    'explanation', v_catalog.explanation
  );
END;
$enem_solution$;
ALTER FUNCTION enem_internal.study_solution(text) OWNER TO focli_enem_executor;
REVOKE ALL ON FUNCTION enem_internal.study_solution(text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION enem_internal.study_solution(text) TO authenticated;
--> statement-breakpoint
CREATE FUNCTION public.enem_study_snapshot() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog
AS $enem_api$ SELECT enem_internal.study_snapshot() $enem_api$;
CREATE FUNCTION public.enem_submit_attempt(
  p_request_id uuid, p_question_id text, p_selected integer
) RETURNS jsonb
LANGUAGE sql VOLATILE SECURITY INVOKER SET search_path = pg_catalog
AS $enem_api$ SELECT enem_internal.submit_attempt(p_request_id, p_question_id, p_selected) $enem_api$;
REVOKE ALL ON FUNCTION public.enem_study_snapshot() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.enem_submit_attempt(uuid, text, integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enem_study_snapshot() TO authenticated;
GRANT EXECUTE ON FUNCTION public.enem_submit_attempt(uuid, text, integer) TO authenticated;
CREATE FUNCTION public.enem_study_solution(p_question_id text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog
AS $enem_api$ SELECT enem_internal.study_solution(p_question_id) $enem_api$;
REVOKE ALL ON FUNCTION public.enem_study_solution(text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.enem_study_solution(text) TO authenticated;
REVOKE CREATE ON SCHEMA enem_internal FROM focli_enem_executor;

REVOKE INSERT, UPDATE, DELETE ON public.focus_sessions, public.mission_completions FROM anon, authenticated;
GRANT SELECT ON public.focus_sessions, public.mission_completions TO authenticated;

CREATE OR REPLACE FUNCTION public.require_full_focus_duration()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status <> 'completed' AND
    (NEW.accumulated_seconds < NEW.selected_duration_seconds OR NEW.completed_at IS NULL) THEN
    RAISE EXCEPTION 'Focus duration not completed' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.require_full_focus_duration() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER require_full_focus_duration BEFORE UPDATE ON public.validated_focus_attempts
FOR EACH ROW EXECUTE FUNCTION public.require_full_focus_duration();

CREATE OR REPLACE FUNCTION public.reward_verified_focus()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE v_day date;
BEGIN
  IF NEW.status <> 'completed' OR OLD.status = 'completed' THEN RETURN NEW; END IF;
  IF NEW.accumulated_seconds < NEW.selected_duration_seconds OR NEW.completed_at IS NULL THEN
    RAISE EXCEPTION 'Focus duration not completed' USING ERRCODE = '22023';
  END IF;
  v_day := (NEW.completed_at AT TIME ZONE 'UTC')::date;
  INSERT INTO public.focus_sessions(id,user_id,minutes,xp,created_at)
    VALUES (NEW.id,NEW.user_id,NEW.selected_duration_seconds / 60,20,NEW.completed_at)
    ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.mission_completions(user_id,mission_key,day,xp,created_at)
    VALUES (NEW.user_id,'comece',v_day,10,NEW.completed_at)
    ON CONFLICT (user_id,mission_key,day) DO NOTHING;
  IF NEW.selected_duration_seconds >= 900 THEN
    INSERT INTO public.mission_completions(user_id,mission_key,day,xp,created_at)
      VALUES (NEW.user_id,'foco',v_day,25,NEW.completed_at)
      ON CONFLICT (user_id,mission_key,day) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.reward_verified_focus() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER reward_verified_focus AFTER UPDATE ON public.validated_focus_attempts
FOR EACH ROW EXECUTE FUNCTION public.reward_verified_focus();

CREATE OR REPLACE FUNCTION public.claim_verified_mission(p_mission_key text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz;
  v_day date;
  v_xp integer;
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  v_xp := CASE p_mission_key WHEN 'comece' THEN 10 WHEN 'foco' THEN 25 WHEN 'ciclo' THEN 15 ELSE NULL END;
  IF v_xp IS NULL THEN RAISE EXCEPTION 'Invalid mission' USING ERRCODE = '22023'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text,18074));
  v_now := clock_timestamp();
  v_day := (v_now AT TIME ZONE 'UTC')::date;
  IF NOT EXISTS (
    SELECT 1 FROM public.validated_focus_attempts a
    JOIN public.focus_sessions s ON s.id = a.id AND s.user_id = a.user_id
    WHERE a.user_id = v_uid AND a.status = 'completed'
      AND a.accumulated_seconds >= a.selected_duration_seconds
      AND (a.completed_at AT TIME ZONE 'UTC')::date = v_day
      AND (p_mission_key <> 'foco' OR a.selected_duration_seconds >= 900)
  ) THEN RAISE EXCEPTION 'Verified session required today' USING ERRCODE = '22023'; END IF;
  INSERT INTO public.mission_completions(user_id,mission_key,day,xp,created_at)
    VALUES (v_uid,p_mission_key,v_day,v_xp,v_now)
    ON CONFLICT (user_id,mission_key,day) DO NOTHING;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count = 1;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_verified_mission(text) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.claim_verified_mission(text) TO authenticated;
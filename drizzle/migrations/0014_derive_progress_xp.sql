CREATE FUNCTION public.derive_mission_completion_xp()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  NEW.xp := CASE NEW.mission_key
    WHEN 'comece' THEN 10
    WHEN 'foco' THEN 25
    WHEN 'ciclo' THEN 15
    ELSE NULL
  END;
  IF NEW.xp IS NULL THEN
    RAISE EXCEPTION 'Invalid mission' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.derive_mission_completion_xp() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER derive_mission_completion_xp
BEFORE INSERT OR UPDATE ON public.mission_completions
FOR EACH ROW EXECUTE FUNCTION public.derive_mission_completion_xp();

CREATE FUNCTION public.derive_focus_session_xp()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  NEW.xp := 20;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.derive_focus_session_xp() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER derive_focus_session_xp
BEFORE INSERT OR UPDATE ON public.focus_sessions
FOR EACH ROW EXECUTE FUNCTION public.derive_focus_session_xp();
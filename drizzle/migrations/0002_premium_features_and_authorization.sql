CREATE TABLE public.premium_access_config (id boolean PRIMARY KEY DEFAULT true, environment text NOT NULL DEFAULT 'live', CONSTRAINT singleton_config CHECK (id), CONSTRAINT valid_environment CHECK (environment IN ('live','sandbox')));
GRANT ALL ON public.premium_access_config TO service_role;
ALTER TABLE public.premium_access_config ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.premium_environment() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT coalesce((SELECT environment FROM public.premium_access_config WHERE id = true), 'live') $$;
REVOKE ALL ON FUNCTION public.premium_environment() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.premium_environment() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.has_premium_access() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = auth.uid() AND environment = public.premium_environment() AND price_id IN ('premium_monthly','premium_yearly') AND ((status IN ('active','trialing','past_due') AND (current_period_end IS NULL OR current_period_end > now())) OR (status = 'canceled' AND current_period_end > now()))) $$;
REVOKE ALL ON FUNCTION public.has_premium_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_premium_access() TO authenticated, service_role;
CREATE TABLE public.custom_journeys (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, title text NOT NULL DEFAULT '', description text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'draft', steps jsonb NOT NULL DEFAULT '[]'::jsonb, revision integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_journeys TO authenticated;
GRANT ALL ON public.custom_journeys TO service_role;
ALTER TABLE public.custom_journeys ENABLE ROW LEVEL SECURITY;
CREATE POLICY premium_own_journeys ON public.custom_journeys FOR ALL TO authenticated USING (auth.uid() = user_id AND public.has_premium_access()) WITH CHECK (auth.uid() = user_id AND public.has_premium_access());
CREATE TABLE public.weekly_plans (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, week_start date NOT NULL, priorities jsonb NOT NULL DEFAULT '[]'::jsonb, tasks jsonb NOT NULL DEFAULT '[]'::jsonb, revision integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id, week_start));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_plans TO authenticated;
GRANT ALL ON public.weekly_plans TO service_role;
ALTER TABLE public.weekly_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY premium_own_plans ON public.weekly_plans FOR ALL TO authenticated USING (auth.uid() = user_id AND public.has_premium_access()) WITH CHECK (auth.uid() = user_id AND public.has_premium_access());
CREATE OR REPLACE FUNCTION public.validate_premium_document() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' THEN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN RAISE EXCEPTION 'Owner cannot change'; END IF;
  IF NEW.revision <> OLD.revision + 1 THEN RAISE EXCEPTION 'Revision conflict' USING ERRCODE = '40001'; END IF;
 END IF;
 IF TG_TABLE_NAME = 'custom_journeys' THEN
  IF length(trim(NEW.title)) NOT BETWEEN 1 AND 120 OR length(NEW.description) > 2000 OR NEW.status NOT IN ('draft','active','paused','completed') OR jsonb_typeof(NEW.steps) <> 'array' OR jsonb_array_length(NEW.steps) > 200 THEN RAISE EXCEPTION 'Invalid journey'; END IF;
 ELSE
  IF jsonb_typeof(NEW.priorities) <> 'array' OR jsonb_typeof(NEW.tasks) <> 'array' OR jsonb_array_length(NEW.priorities) > 50 OR jsonb_array_length(NEW.tasks) > 500 THEN RAISE EXCEPTION 'Invalid plan'; END IF;
 END IF;
 NEW.updated_at = now(); RETURN NEW;
END $$;
CREATE TRIGGER validate_custom_journey BEFORE INSERT OR UPDATE ON public.custom_journeys FOR EACH ROW EXECUTE FUNCTION public.validate_premium_document();
CREATE TRIGGER validate_weekly_plan BEFORE INSERT OR UPDATE ON public.weekly_plans FOR EACH ROW EXECUTE FUNCTION public.validate_premium_document();
CREATE OR REPLACE FUNCTION public.guard_mascot_palette() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF (TG_OP = 'INSERT' OR NEW.mascot_color IS DISTINCT FROM OLD.mascot_color) THEN
  IF NEW.mascot_color NOT IN ('lavanda','menta','dourado','rosa','oceano') THEN RAISE EXCEPTION 'Invalid palette'; END IF;
  IF NEW.mascot_color IN ('dourado','rosa','oceano') AND NOT public.has_premium_access() AND current_user NOT IN ('service_role','postgres') THEN RAISE EXCEPTION 'Premium required' USING ERRCODE = '42501'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_mascot_palette BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_mascot_palette();
CREATE INDEX custom_journeys_owner ON public.custom_journeys(user_id);
CREATE INDEX weekly_plans_owner ON public.weekly_plans(user_id, week_start);
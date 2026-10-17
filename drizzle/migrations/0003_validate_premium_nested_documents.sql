CREATE OR REPLACE FUNCTION public.validate_premium_nested_document() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE item jsonb; child jsonb; keys text[]; task_keys text[]; step_keys text[]; day_value date;
BEGIN
 IF TG_TABLE_NAME = 'custom_journeys' THEN
  step_keys := ARRAY[]::text[];
  FOR child IN SELECT value FROM jsonb_array_elements(NEW.steps) LOOP
   IF jsonb_typeof(child) <> 'object' OR coalesce(child->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR jsonb_typeof(child->'title') IS DISTINCT FROM 'string' OR length(trim(child->>'title')) NOT BETWEEN 1 AND 200 OR jsonb_typeof(child->'done') IS DISTINCT FROM 'boolean' OR (child->>'id') = ANY(step_keys) THEN RAISE EXCEPTION 'Invalid journey step'; END IF;
   step_keys := array_append(step_keys,child->>'id');
   IF NEW.status = 'completed' AND child->>'done' <> 'true' THEN RAISE EXCEPTION 'Incomplete journey'; END IF;
  END LOOP;
  IF NEW.status = 'completed' AND jsonb_array_length(NEW.steps) = 0 THEN RAISE EXCEPTION 'Empty completed journey'; END IF;
 ELSE
  IF extract(isodow FROM NEW.week_start) <> 1 THEN RAISE EXCEPTION 'Week must start on Monday'; END IF;
  keys := ARRAY[]::text[]; task_keys := ARRAY[]::text[];
  FOR item IN SELECT value FROM jsonb_array_elements(NEW.priorities) LOOP
   IF jsonb_typeof(item) <> 'object' OR coalesce(item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR jsonb_typeof(item->'title') IS DISTINCT FROM 'string' OR length(trim(item->>'title')) NOT BETWEEN 1 AND 120 OR (item->>'id') = ANY(keys) THEN RAISE EXCEPTION 'Invalid priority'; END IF;
   keys := array_append(keys,item->>'id');
  END LOOP;
  FOR item IN SELECT value FROM jsonb_array_elements(NEW.tasks) LOOP
   IF jsonb_typeof(item) <> 'object' OR coalesce(item->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR jsonb_typeof(item->'title') IS DISTINCT FROM 'string' OR length(trim(item->>'title')) NOT BETWEEN 1 AND 200 OR jsonb_typeof(item->'done') IS DISTINCT FROM 'boolean' OR jsonb_typeof(item->'steps') IS DISTINCT FROM 'array' OR (item->>'id') = ANY(task_keys) THEN RAISE EXCEPTION 'Invalid task'; END IF;
   task_keys := array_append(task_keys,item->>'id');
   IF coalesce(item->>'day','') !~ '^\d{4}-\d{2}-\d{2}$' THEN RAISE EXCEPTION 'Invalid task date'; END IF;
   day_value := (item->>'day')::date;
   IF day_value < NEW.week_start OR day_value >= NEW.week_start + 7 OR (item->>'priority_id' IS NOT NULL AND NOT (item->>'priority_id') = ANY(keys)) THEN RAISE EXCEPTION 'Invalid task day or priority'; END IF;
   IF item->>'minutes' IS NOT NULL AND (jsonb_typeof(item->'minutes') <> 'number' OR (item->>'minutes') !~ '^\d+$' OR (item->>'minutes')::numeric NOT BETWEEN 1 AND 600) THEN RAISE EXCEPTION 'Invalid duration'; END IF;
   IF jsonb_array_length(item->'steps') > 100 THEN RAISE EXCEPTION 'Too many task steps'; END IF;
   step_keys := ARRAY[]::text[];
   FOR child IN SELECT value FROM jsonb_array_elements(item->'steps') LOOP
    IF jsonb_typeof(child) <> 'object' OR coalesce(child->>'id','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR jsonb_typeof(child->'title') IS DISTINCT FROM 'string' OR length(trim(child->>'title')) NOT BETWEEN 1 AND 200 OR jsonb_typeof(child->'done') IS DISTINCT FROM 'boolean' OR (child->>'id') = ANY(step_keys) THEN RAISE EXCEPTION 'Invalid task step'; END IF;
    step_keys := array_append(step_keys,child->>'id');
   END LOOP;
  END LOOP;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_journey_nested BEFORE INSERT OR UPDATE ON public.custom_journeys FOR EACH ROW EXECUTE FUNCTION public.validate_premium_nested_document();
CREATE TRIGGER validate_plan_nested BEFORE INSERT OR UPDATE ON public.weekly_plans FOR EACH ROW EXECUTE FUNCTION public.validate_premium_nested_document();
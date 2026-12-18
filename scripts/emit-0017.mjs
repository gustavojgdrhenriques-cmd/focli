import { readFileSync, writeFileSync } from "node:fs";

function quote(body) {
  return `'${body.replaceAll("'", "''")}'`;
}

function fn(header, body) {
  return `${header}\nAS ${quote(body)};`;
}

function mustReplace(text, old, next, label) {
  if (!text.includes(old)) throw new Error(`pattern missing: ${label}`);
  return text.replace(old, next);
}

function extract(sql, needle) {
  const start = sql.indexOf(needle);
  if (start < 0) throw new Error(`missing ${needle}`);
  const asAt = sql.indexOf("as $$", start);
  if (asAt < 0 || asAt - start > 900) throw new Error(`delimiter missing for ${needle}`);
  const bodyStart = asAt + "as $$".length;
  const bodyEnd = sql.indexOf("$$", bodyStart);
  const header = sql.slice(start, asAt).replace(/^create function/i, "CREATE OR REPLACE FUNCTION");
  return { header, body: sql.slice(bodyStart, bodyEnd) };
}

const reward = `
DECLARE
  v_day date := (NEW.answered_at AT TIME ZONE 'America/Sao_Paulo')::date;
  v_day_start timestamptz;
  v_day_end timestamptz;
  v_repeat boolean;
  v_awarded integer;
  v_xp integer;
  v_points integer;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.user_id::text, 18075));
  v_day_start := v_day::timestamp AT TIME ZONE 'America/Sao_Paulo';
  v_day_end := (v_day + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo';
  SELECT EXISTS (
    SELECT 1 FROM public.question_xp_awards x
    WHERE x.user_id = NEW.user_id AND x.day = v_day AND x.question_id = NEW.question_id AND x.xp > 0
  ) INTO v_repeat;
  SELECT count(*)::integer INTO v_awarded
  FROM public.question_xp_awards x
  WHERE x.user_id = NEW.user_id AND x.day = v_day AND x.xp > 0;
  v_xp := CASE WHEN v_repeat OR v_awarded >= 5 THEN 0 ELSE 2 END;
  v_points := CASE WHEN v_xp = 2 THEN 1 ELSE 0 END;
  INSERT INTO public.question_xp_awards(user_id, request_id, question_id, day, xp)
  VALUES (NEW.user_id, NEW.request_id, NEW.question_id, v_day, v_xp)
  ON CONFLICT (user_id, request_id) DO NOTHING;
  INSERT INTO public.question_competitive_events(user_id, request_id, question_id, day, points)
  VALUES (NEW.user_id, NEW.request_id, NEW.question_id, v_day, v_points)
  ON CONFLICT (user_id, request_id) DO NOTHING;
  INSERT INTO public.mission_completions(user_id, mission_key, day, xp, created_at)
  VALUES (NEW.user_id, 'questao_dia', v_day, 10, NEW.answered_at)
  ON CONFLICT (user_id, mission_key, day) DO NOTHING;
  IF (
    SELECT count(DISTINCT a.question_id)
    FROM public.enem_attempts a
    WHERE a.user_id = NEW.user_id
      AND a.answered_at >= v_day_start
      AND a.answered_at < v_day_end
  ) >= 5 THEN
    INSERT INTO public.mission_completions(user_id, mission_key, day, xp, created_at)
    VALUES (NEW.user_id, 'cinco_questoes', v_day, 25, NEW.answered_at)
    ON CONFLICT (user_id, mission_key, day) DO NOTHING;
  END IF;
  RETURN NEW;
END;
`;

const claim = `
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_day date;
  v_day_start timestamptz;
  v_day_end timestamptz;
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501'; END IF;
  IF p_mission_key IS DISTINCT FROM 'ciclo' THEN
    RAISE EXCEPTION 'Invalid mission' USING ERRCODE = '22023';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 18074));
  v_day := (v_now AT TIME ZONE 'America/Sao_Paulo')::date;
  v_day_start := v_day::timestamp AT TIME ZONE 'America/Sao_Paulo';
  v_day_end := (v_day + 1)::timestamp AT TIME ZONE 'America/Sao_Paulo';
  IF NOT EXISTS (
    SELECT 1 FROM public.enem_attempts a
    WHERE a.user_id = v_uid AND a.answered_at >= v_day_start AND a.answered_at < v_day_end
  ) THEN
    RAISE EXCEPTION 'Verified question required today' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.mission_completions(user_id, mission_key, day, xp, created_at)
  VALUES (v_uid, 'ciclo_questoes', v_day, 15, v_now)
  ON CONFLICT (user_id, mission_key, day) DO NOTHING;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count = 1;
END;
`;

const derive = `
BEGIN
  NEW.xp := CASE NEW.mission_key
    WHEN 'comece' THEN 10
    WHEN 'foco' THEN 25
    WHEN 'ciclo' THEN 15
    WHEN 'questao_dia' THEN 10
    WHEN 'cinco_questoes' THEN 25
    WHEN 'ciclo_questoes' THEN 15
    ELSE NULL
  END;
  IF NEW.xp IS NULL THEN
    RAISE EXCEPTION 'Invalid mission' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
`;

const source = readFileSync("drizzle/migrations/0008_arena_backend.sql", "utf8");
let rankings = extract(source, "create function public.arena_rankings");
rankings.body = mustReplace(
  rankings.body,
  `  with scored as (
        select m.user_id,m.handle,m.league,
          coalesce(sum(e.eligible_minutes),0)::bigint as minutes,
          coalesce(sum(e.eligible_minutes),0)::bigint as points,
          max(e.created_at) filter (where e.eligible_minutes>0) as reached_at
        from public.arena_members m
        left join public.focus_competitive_events e on e.user_id=m.user_id
          and e.competitive_date>=monday and e.competitive_date<monday+7
          and e.created_at>=m.joined_at
        where m.ranked_visible and not public.arena_is_blocked(u,m.user_id)`,
  `  with scored as (
        select m.user_id,m.handle,m.league,
          coalesce(f.minutes,0)::bigint as minutes,
          (coalesce(f.minutes,0)+coalesce(q.points,0))::bigint as points,
          (select max(v) from (values (f.reached_at),(q.reached_at)) as t(v)) as reached_at
        from public.arena_members m
        left join lateral (
          select coalesce(sum(e.eligible_minutes),0)::bigint as minutes,
            max(e.created_at) filter (where e.eligible_minutes>0) as reached_at
          from public.focus_competitive_events e
          where e.user_id=m.user_id
            and e.competitive_date>=monday and e.competitive_date<monday+7
            and e.created_at>=m.joined_at
        ) f on true
        left join lateral (
          select coalesce(sum(e.points),0)::bigint as points,
            max(e.created_at) filter (where e.points>0) as reached_at
          from public.question_competitive_events e
          where e.user_id=m.user_id
            and e.day>=monday and e.day<monday+7
            and e.created_at>=m.joined_at
        ) q on true
        where m.ranked_visible and not public.arena_is_blocked(u,m.user_id)`,
  "rankings join",
);
rankings.body = mustReplace(
  rankings.body,
  `        group by m.user_id,m.handle,m.league
      ), ranked as (`,
  `      ), ranked as (`,
  "rankings group",
);

let duel = extract(source, "create function arena_internal.finish_due_duel");
const duelSelect = (
  who,
) => `  select coalesce(sum(e.eligible_minutes),0)::integer into ${who === "d.inviter" ? "a" : "b"}
    from public.focus_competitive_events e
    join public.validated_focus_attempts f on f.id=e.attempt_id
    where e.user_id=${who} and f.started_at>=d.accepted_at
      and f.completed_at<=d.ends_at and f.completed_at is not null;`;
for (const who of ["d.inviter", "d.opponent"]) {
  const target = who === "d.inviter" ? "a" : "b";
  duel.body = mustReplace(
    duel.body,
    duelSelect(who),
    `  select coalesce((
    select sum(e.eligible_minutes)::integer
    from public.focus_competitive_events e
    join public.validated_focus_attempts f on f.id=e.attempt_id
    where e.user_id=${who} and f.started_at>=d.accepted_at
      and f.completed_at<=d.ends_at and f.completed_at is not null
  ),0) + coalesce((
    select sum(q.points)::integer from public.question_competitive_events q
    where q.user_id=${who} and q.created_at>=d.accepted_at and q.created_at<=d.ends_at
  ),0) into ${target};`,
    `duel ${target}`,
  );
}

let season = extract(source, "create function arena_internal.season_scores");
season.body = mustReplace(
  season.body,
  `      coalesce(sum(e.eligible_minutes),0)::bigint as minutes,
      max(e.created_at) filter (where e.eligible_minutes>0) as reached_at,
      c.points_per_minute
    from public.arena_season_participants p
    join config c on c.id=p.season_id
    join public.arena_members m on m.user_id=p.user_id
    left join public.focus_competitive_events e on e.user_id=p.user_id
      and e.created_at>=greatest(p.enrolled_at,m.joined_at,c.starts_at)
      and e.created_at<least(c.ends_at,p_cutoff)
    group by p.user_id,p.league,c.version,c.allocation_policy,
      c.promote_top_count,c.relegate_bottom_count,c.points_per_minute`,
  `      coalesce(f.minutes,0)::bigint as minutes,
      coalesce(q.points,0)::bigint as question_points,
      (select max(v) from (values (f.reached_at),(q.reached_at)) as t(v)) as reached_at,
      c.points_per_minute
    from public.arena_season_participants p
    join config c on c.id=p.season_id
    join public.arena_members m on m.user_id=p.user_id
    left join lateral (
      select coalesce(sum(e.eligible_minutes),0)::bigint as minutes,
        max(e.created_at) filter (where e.eligible_minutes>0) as reached_at
      from public.focus_competitive_events e
      where e.user_id=p.user_id
        and e.created_at>=greatest(p.enrolled_at,m.joined_at,c.starts_at)
        and e.created_at<least(c.ends_at,p_cutoff)
    ) f on true
    left join lateral (
      select coalesce(sum(e.points),0)::bigint as points,
        max(e.created_at) filter (where e.points>0) as reached_at
      from public.question_competitive_events e
      where e.user_id=p.user_id
        and e.created_at>=greatest(p.enrolled_at,m.joined_at,c.starts_at)
        and e.created_at<least(c.ends_at,p_cutoff)
    ) q on true`,
  "season scores",
);
season.body = mustReplace(
  season.body,
  "select scores.*,minutes*points_per_minute as total_points,\n      row_number() over(partition by league\n        order by minutes*points_per_minute desc,reached_at asc nulls last,user_id asc) as place,",
  "select scores.*,minutes*points_per_minute+question_points as total_points,\n      row_number() over(partition by league\n        order by minutes*points_per_minute+question_points desc,reached_at asc nulls last,user_id asc) as place,",
  "season points",
);

let overview = extract(source, "create function public.arena_overview");
overview.body = mustReplace(
  overview.body,
  "  total bigint; pending integer;",
  "  total bigint; qpoints bigint; pending integer;",
  "overview declare",
);
overview.body = mustReplace(
  overview.body,
  `  select coalesce(sum(eligible_minutes),0) into total from public.focus_competitive_events
    where user_id=u and m.user_id is not null and created_at>=m.joined_at
      and competitive_date >= (date_trunc('week',clock_timestamp() at time zone 'UTC'))::date;`,
  `  select coalesce(sum(eligible_minutes),0) into total from public.focus_competitive_events
    where user_id=u and m.user_id is not null and created_at>=m.joined_at
      and competitive_date >= (date_trunc('week',clock_timestamp() at time zone 'UTC'))::date;
  select coalesce(sum(points),0) into qpoints from public.question_competitive_events
    where user_id=u and m.user_id is not null and created_at>=m.joined_at
      and day >= (date_trunc('week',clock_timestamp() at time zone 'UTC'))::date;`,
  "overview sum",
);
overview.body = mustReplace(
  overview.body,
  "'weeklyMinutes',total,'pendingRequests',pending,",
  "'weeklyMinutes',total,'weeklyQuestionPoints',coalesce(qpoints,0),'pendingRequests',pending,",
  "overview json",
);

const guard = (table, body) =>
  `DO ${quote(`
BEGIN
${body}
END;
`)};`;

const ddl = `-- 0017_missoes_por_questoes.sql
-- XP and missions come from answered questions. Arena points do too.
-- Safe to paste whole into a SQL editor that splits on semicolons but respects single quotes.
-- Function bodies are single-quoted for that reason. Dollar quotes in the draft were split apart.
-- Idempotent. No DROP of data tables and no DELETE.
-- Arena rule: 1 point per distinct question that earned 2 XP that Sao Paulo day, cap 5 points.
-- Historical focus_competitive_events stay in the score. Nothing is deleted.
-- Rankings: points = stored focus minutes + question points.
-- Duels: each question point adds 1 toward the existing minute goal.
-- Question day is America/Sao_Paulo. Legacy focus dates stay UTC.
-- Henrique applies this in Lovable after reading 0017_check.sql. Do not run it on production from CI.

CREATE TABLE IF NOT EXISTS public.question_xp_awards (
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  question_id text NOT NULL,
  day date NOT NULL,
  xp integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.question_xp_awards ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.question_xp_awards ADD COLUMN IF NOT EXISTS request_id uuid;
ALTER TABLE public.question_xp_awards ADD COLUMN IF NOT EXISTS question_id text;
ALTER TABLE public.question_xp_awards ADD COLUMN IF NOT EXISTS day date;
ALTER TABLE public.question_xp_awards ADD COLUMN IF NOT EXISTS xp integer DEFAULT 0;
ALTER TABLE public.question_xp_awards ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT clock_timestamp();
${guard(
  "question_xp_awards",
  `  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_xp_awards'::regclass AND contype = 'p'
  ) THEN
    ALTER TABLE public.question_xp_awards ADD PRIMARY KEY (user_id, request_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_xp_awards'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%xp%'
  ) THEN
    ALTER TABLE public.question_xp_awards ADD CONSTRAINT question_xp_awards_xp_check CHECK (xp BETWEEN 0 AND 10);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_xp_awards'::regclass AND contype = 'f'
      AND pg_get_constraintdef(oid) ILIKE '%enem_attempts%'
  ) THEN
    ALTER TABLE public.question_xp_awards
      ADD CONSTRAINT question_xp_awards_attempt_fkey
      FOREIGN KEY (user_id, request_id)
      REFERENCES public.enem_attempts(user_id, request_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_xp_awards'::regclass AND contype = 'f'
      AND pg_get_constraintdef(oid) ILIKE '%auth.users%'
  ) THEN
    ALTER TABLE public.question_xp_awards
      ADD CONSTRAINT question_xp_awards_user_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;`,
)}
CREATE INDEX IF NOT EXISTS question_xp_awards_user_day ON public.question_xp_awards(user_id, day);
ALTER TABLE public.question_xp_awards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.question_xp_awards FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.question_xp_awards TO authenticated;
DROP POLICY IF EXISTS question_xp_awards_owner_read ON public.question_xp_awards;
CREATE POLICY question_xp_awards_owner_read ON public.question_xp_awards
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.question_competitive_events (
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  question_id text NOT NULL,
  day date NOT NULL,
  points integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE public.question_competitive_events ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.question_competitive_events ADD COLUMN IF NOT EXISTS request_id uuid;
ALTER TABLE public.question_competitive_events ADD COLUMN IF NOT EXISTS question_id text;
ALTER TABLE public.question_competitive_events ADD COLUMN IF NOT EXISTS day date;
ALTER TABLE public.question_competitive_events ADD COLUMN IF NOT EXISTS points integer DEFAULT 0;
ALTER TABLE public.question_competitive_events ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT clock_timestamp();
${guard(
  "question_competitive_events",
  `  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_competitive_events'::regclass AND contype = 'p'
  ) THEN
    ALTER TABLE public.question_competitive_events ADD PRIMARY KEY (user_id, request_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_competitive_events'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%points%'
  ) THEN
    ALTER TABLE public.question_competitive_events
      ADD CONSTRAINT question_competitive_events_points_check CHECK (points BETWEEN 0 AND 1);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_competitive_events'::regclass AND contype = 'f'
      AND pg_get_constraintdef(oid) ILIKE '%enem_attempts%'
  ) THEN
    ALTER TABLE public.question_competitive_events
      ADD CONSTRAINT question_competitive_events_attempt_fkey
      FOREIGN KEY (user_id, request_id)
      REFERENCES public.enem_attempts(user_id, request_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.question_competitive_events'::regclass AND contype = 'f'
      AND pg_get_constraintdef(oid) ILIKE '%auth.users%'
  ) THEN
    ALTER TABLE public.question_competitive_events
      ADD CONSTRAINT question_competitive_events_user_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;`,
)}
CREATE INDEX IF NOT EXISTS question_competitive_events_user_day ON public.question_competitive_events(user_id, day);
ALTER TABLE public.question_competitive_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.question_competitive_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.question_competitive_events TO authenticated;
DROP POLICY IF EXISTS question_competitive_events_owner_read ON public.question_competitive_events;
CREATE POLICY question_competitive_events_owner_read ON public.question_competitive_events
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
`;

const functions = `
${fn(
  `CREATE OR REPLACE FUNCTION public.derive_mission_completion_xp()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog`,
  derive,
)}
REVOKE ALL ON FUNCTION public.derive_mission_completion_xp() FROM PUBLIC, anon, authenticated;

${fn(
  `CREATE OR REPLACE FUNCTION public.reward_question_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog`,
  reward,
)}
REVOKE ALL ON FUNCTION public.reward_question_attempt() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS reward_question_attempt ON public.enem_attempts;
CREATE TRIGGER reward_question_attempt
AFTER INSERT ON public.enem_attempts
FOR EACH ROW EXECUTE FUNCTION public.reward_question_attempt();

${fn(
  `CREATE OR REPLACE FUNCTION public.claim_question_mission(p_mission_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog`,
  claim,
)}
REVOKE ALL ON FUNCTION public.claim_question_mission(text) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.claim_question_mission(text) TO authenticated;

${fn(rankings.header.trimEnd(), rankings.body)}
${fn(duel.header.trimEnd(), duel.body)}
${fn(season.header.trimEnd(), season.body)}
${fn(overview.header.trimEnd(), overview.body)}
`;

writeFileSync("drizzle/migrations/0017_missoes_por_questoes.sql", `${ddl}\n${functions}`);
console.log("wrote 0017");

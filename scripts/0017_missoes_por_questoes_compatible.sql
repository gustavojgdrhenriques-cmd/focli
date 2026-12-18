-- 0017_missoes_por_questoes.sql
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
DO '
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_xp_awards''::regclass AND contype = ''p''
  ) THEN
    ALTER TABLE public.question_xp_awards ADD PRIMARY KEY (user_id, request_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_xp_awards''::regclass AND contype = ''c''
      AND pg_get_constraintdef(oid) ILIKE ''%xp%''
  ) THEN
    ALTER TABLE public.question_xp_awards ADD CONSTRAINT question_xp_awards_xp_check CHECK (xp BETWEEN 0 AND 10);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_xp_awards''::regclass AND contype = ''f''
      AND pg_get_constraintdef(oid) ILIKE ''%enem_attempts%''
  ) THEN
    ALTER TABLE public.question_xp_awards
      ADD CONSTRAINT question_xp_awards_attempt_fkey
      FOREIGN KEY (user_id, request_id)
      REFERENCES public.enem_attempts(user_id, request_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_xp_awards''::regclass AND contype = ''f''
      AND confrelid = ''public.profiles''::regclass
  ) THEN
    ALTER TABLE public.question_xp_awards
      ADD CONSTRAINT question_xp_awards_user_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END;
';
CREATE INDEX IF NOT EXISTS question_xp_awards_user_day ON public.question_xp_awards(user_id, day);
ALTER TABLE public.question_xp_awards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.question_xp_awards FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.question_xp_awards TO authenticated;
GRANT ALL ON TABLE public.question_xp_awards TO service_role;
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
DO '
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_competitive_events''::regclass AND contype = ''p''
  ) THEN
    ALTER TABLE public.question_competitive_events ADD PRIMARY KEY (user_id, request_id);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_competitive_events''::regclass AND contype = ''c''
      AND pg_get_constraintdef(oid) ILIKE ''%points%''
  ) THEN
    ALTER TABLE public.question_competitive_events
      ADD CONSTRAINT question_competitive_events_points_check CHECK (points BETWEEN 0 AND 1);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_competitive_events''::regclass AND contype = ''f''
      AND pg_get_constraintdef(oid) ILIKE ''%enem_attempts%''
  ) THEN
    ALTER TABLE public.question_competitive_events
      ADD CONSTRAINT question_competitive_events_attempt_fkey
      FOREIGN KEY (user_id, request_id)
      REFERENCES public.enem_attempts(user_id, request_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = ''public.question_competitive_events''::regclass AND contype = ''f''
      AND confrelid = ''public.profiles''::regclass
  ) THEN
    ALTER TABLE public.question_competitive_events
      ADD CONSTRAINT question_competitive_events_user_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END;
';
CREATE INDEX IF NOT EXISTS question_competitive_events_user_day ON public.question_competitive_events(user_id, day);
ALTER TABLE public.question_competitive_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.question_competitive_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.question_competitive_events TO authenticated;
GRANT ALL ON TABLE public.question_competitive_events TO service_role;
DROP POLICY IF EXISTS question_competitive_events_owner_read ON public.question_competitive_events;
CREATE POLICY question_competitive_events_owner_read ON public.question_competitive_events
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));


CREATE OR REPLACE FUNCTION public.derive_mission_completion_xp()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog
AS '
BEGIN
  NEW.xp := CASE NEW.mission_key
    WHEN ''comece'' THEN 10
    WHEN ''foco'' THEN 25
    WHEN ''ciclo'' THEN 15
    WHEN ''questao_dia'' THEN 10
    WHEN ''cinco_questoes'' THEN 25
    WHEN ''ciclo_questoes'' THEN 15
    ELSE NULL
  END;
  IF NEW.xp IS NULL THEN
    RAISE EXCEPTION ''Invalid mission'' USING ERRCODE = ''22023'';
  END IF;
  RETURN NEW;
END;
';
REVOKE ALL ON FUNCTION public.derive_mission_completion_xp() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reward_question_attempt()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS '
DECLARE
  v_day date := (NEW.answered_at AT TIME ZONE ''America/Sao_Paulo'')::date;
  v_day_start timestamptz;
  v_day_end timestamptz;
  v_repeat boolean;
  v_awarded integer;
  v_xp integer;
  v_points integer;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(NEW.user_id::text, 18075));
  v_day_start := v_day::timestamp AT TIME ZONE ''America/Sao_Paulo'';
  v_day_end := (v_day + 1)::timestamp AT TIME ZONE ''America/Sao_Paulo'';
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
  VALUES (NEW.user_id, ''questao_dia'', v_day, 10, NEW.answered_at)
  ON CONFLICT (user_id, mission_key, day) DO NOTHING;
  IF (
    SELECT count(DISTINCT a.question_id)
    FROM public.enem_attempts a
    WHERE a.user_id = NEW.user_id
      AND a.answered_at >= v_day_start
      AND a.answered_at < v_day_end
  ) >= 5 THEN
    INSERT INTO public.mission_completions(user_id, mission_key, day, xp, created_at)
    VALUES (NEW.user_id, ''cinco_questoes'', v_day, 25, NEW.answered_at)
    ON CONFLICT (user_id, mission_key, day) DO NOTHING;
  END IF;
  RETURN NEW;
END;
';
REVOKE ALL ON FUNCTION public.reward_question_attempt() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS reward_question_attempt ON public.enem_attempts;
CREATE TRIGGER reward_question_attempt
AFTER INSERT ON public.enem_attempts
FOR EACH ROW EXECUTE FUNCTION public.reward_question_attempt();

CREATE OR REPLACE FUNCTION public.claim_question_mission(p_mission_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS '
DECLARE
  v_uid uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_day date;
  v_day_start timestamptz;
  v_day_end timestamptz;
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION ''Authentication required'' USING ERRCODE = ''42501''; END IF;
  IF p_mission_key IS DISTINCT FROM ''ciclo'' THEN
    RAISE EXCEPTION ''Invalid mission'' USING ERRCODE = ''22023'';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text, 18074));
  v_day := (v_now AT TIME ZONE ''America/Sao_Paulo'')::date;
  v_day_start := v_day::timestamp AT TIME ZONE ''America/Sao_Paulo'';
  v_day_end := (v_day + 1)::timestamp AT TIME ZONE ''America/Sao_Paulo'';
  IF NOT EXISTS (
    SELECT 1 FROM public.enem_attempts a
    WHERE a.user_id = v_uid AND a.answered_at >= v_day_start AND a.answered_at < v_day_end
  ) THEN
    RAISE EXCEPTION ''Verified question required today'' USING ERRCODE = ''22023'';
  END IF;
  INSERT INTO public.mission_completions(user_id, mission_key, day, xp, created_at)
  VALUES (v_uid, ''ciclo_questoes'', v_day, 15, v_now)
  ON CONFLICT (user_id, mission_key, day) DO NOTHING;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count = 1;
END;
';
REVOKE ALL ON FUNCTION public.claim_question_mission(text) FROM PUBLIC, anon, service_role;
GRANT EXECUTE ON FUNCTION public.claim_question_mission(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.arena_rankings(p_scope text default 'global', p_week date default null,
  p_league text default null, p_limit integer default 20, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public
AS '
declare u uuid := auth.uid(); monday date; season public.arena_seasons%rowtype; result jsonb;
begin
  if u is null then raise exception ''Authentication required'' using errcode=''42501''; end if;
  if p_scope not in (''global'',''friends'',''league'') or p_limit not between 1 and 50 or
     p_offset not between 0 and 1000 then raise exception ''Invalid pagination or scope'' using errcode=''22023''; end if;
  monday := coalesce(p_week, (date_trunc(''week'',clock_timestamp() at time zone ''UTC''))::date);
  if extract(isodow from monday)<>1 or monday > (clock_timestamp() at time zone ''UTC'')::date or
    monday < (clock_timestamp() at time zone ''UTC'')::date-371 then
    raise exception ''Invalid week'' using errcode=''22023'';
  end if;
  select * into season from public.arena_seasons where status in (''active'',''closed'')
    and starts_at < (monday+7)::timestamptz
    and ends_at > monday::timestamptz order by starts_at desc limit 1;
  if p_scope=''league'' and (season.id is null or p_league is null or
     p_league not in (''bronze'',''prata'',''ouro'',''diamante'',''mestre'')) then
    raise exception ''League unavailable'' using errcode=''22023'';
  end if;
  with scored as (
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
        where m.ranked_visible and not public.arena_is_blocked(u,m.user_id)
          and (p_scope<>''friends'' or m.user_id=u or exists(
            select 1 from public.arena_friendships f where f.status=''accepted''
              and f.user_low=least(u,m.user_id) and f.user_high=greatest(u,m.user_id)))
          and (p_scope<>''league'' or exists(select 1 from public.arena_season_participants sp
            where sp.season_id=season.id and sp.user_id=m.user_id and sp.league=p_league))
      ), ranked as (
        select *,row_number() over(order by points desc,reached_at asc nulls last,user_id asc) as position
        from scored
      )
  select jsonb_build_object(''week'',monday,''scope'',p_scope,''limit'',p_limit,''offset'',p_offset,
    ''total'',(select count(*) from ranked),
    ''myRank'',(select position from ranked where user_id=u),
    ''rows'',coalesce((select jsonb_agg(jsonb_build_object(''userId'',user_id,''handle'',handle,
      ''league'',league,''minutes'',minutes,''points'',points,''rank'',position) order by position)
      from (select * from ranked order by position limit p_limit offset p_offset) page),''[]''::jsonb))
    into result;
  return result;
end ';
CREATE OR REPLACE FUNCTION arena_internal.finish_due_duel(p_duel_id uuid) returns jsonb
language plpgsql set search_path = pg_catalog, public
AS '
declare d public.arena_duels%rowtype; lo uuid; hi uuid; now_at timestamptz;
  a integer; b integer;
begin
  select * into d from public.arena_duels where id=p_duel_id;
  if d.id is null then raise exception ''Duel unavailable'' using errcode=''42501''; end if;
  lo := least(d.inviter,d.opponent); hi := greatest(d.inviter,d.opponent);
  perform pg_advisory_xact_lock(hashtextextended(lo::text || hi::text, 444));
  perform pg_advisory_xact_lock(hashtextextended(lo::text, 445));
  perform pg_advisory_xact_lock(hashtextextended(hi::text, 445));
  select * into d from public.arena_duels where id=p_duel_id for update;
  if d.status<>''active'' then return to_jsonb(d); end if;
  now_at := clock_timestamp();
  if now_at<d.ends_at then
    raise exception ''Duel still active'' using errcode=''22023''; end if;
  select coalesce((
    select sum(e.eligible_minutes)::integer
    from public.focus_competitive_events e
    join public.validated_focus_attempts f on f.id=e.attempt_id
    where e.user_id=d.inviter and f.started_at>=d.accepted_at
      and f.completed_at<=d.ends_at and f.completed_at is not null
  ),0) + coalesce((
    select sum(q.points)::integer from public.question_competitive_events q
    where q.user_id=d.inviter and q.created_at>=d.accepted_at and q.created_at<=d.ends_at
  ),0) into a;
  select coalesce((
    select sum(e.eligible_minutes)::integer
    from public.focus_competitive_events e
    join public.validated_focus_attempts f on f.id=e.attempt_id
    where e.user_id=d.opponent and f.started_at>=d.accepted_at
      and f.completed_at<=d.ends_at and f.completed_at is not null
  ),0) + coalesce((
    select sum(q.points)::integer from public.question_competitive_events q
    where q.user_id=d.opponent and q.created_at>=d.accepted_at and q.created_at<=d.ends_at
  ),0) into b;
  a:=least(a,d.goal_minutes); b:=least(b,d.goal_minutes);
  update public.arena_duels set status=''completed'',finalized_at=now_at,
    inviter_minutes=a,opponent_minutes=b,
    winner=case when a>b then d.inviter when b>a then d.opponent else null end
    where id=d.id returning * into d;
  return to_jsonb(d);
end ';
CREATE OR REPLACE FUNCTION arena_internal.season_scores(p_season_id uuid, p_cutoff timestamptz)
returns table(user_id uuid, league text, minutes bigint, points bigint,
  reached_at timestamptz, league_rank bigint, league_size bigint,
  promotion_slots integer, relegation_slots integer)
language sql stable set search_path = pg_catalog, public
AS '
  with config as (
    select s.id,s.starts_at,s.ends_at,r.version,r.points_per_minute,
      r.allocation_policy,r.promote_top_count,r.relegate_bottom_count
    from public.arena_seasons s join public.arena_rules r on r.version=s.rule_version
    where s.id=p_season_id
  ), scores as (
    select p.user_id,p.league,c.version,c.allocation_policy,
      c.promote_top_count,c.relegate_bottom_count,
      coalesce(f.minutes,0)::bigint as minutes,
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
    ) q on true
  ), ranked as (
    select scores.*,minutes*points_per_minute+question_points as total_points,
      row_number() over(partition by league
        order by minutes*points_per_minute+question_points desc,reached_at asc nulls last,user_id asc) as place,
      count(*) over(partition by league) as participants
    from scores
  )
  select r.user_id,r.league,r.minutes,r.total_points,r.reached_at,r.place,r.participants,
    case when r.league=''mestre'' then 0 else
      case when r.allocation_policy=''size_bands'' then b.promote_slots
        else r.promote_top_count end end,
    case when r.league=''bronze'' then 0 else
      case when r.allocation_policy=''size_bands'' then b.relegate_slots
        else r.relegate_bottom_count end end
  from ranked r left join public.arena_rule_bands b
    on r.allocation_policy=''size_bands'' and b.rule_version=r.version
      and r.participants>=b.min_participants
      and (b.max_participants is null or r.participants<=b.max_participants)
';
CREATE OR REPLACE FUNCTION public.arena_overview() returns jsonb
language plpgsql security definer set search_path = pg_catalog, public
AS '
declare u uuid := auth.uid(); m public.arena_members%rowtype; s public.arena_seasons%rowtype;
  total bigint; qpoints bigint; pending integer;
begin
  if u is null then raise exception ''Authentication required'' using errcode=''42501''; end if;
  select * into m from public.arena_members where user_id=u;
  select * into s from public.arena_seasons where status=''active'' and clock_timestamp()<ends_at;
  select coalesce(sum(eligible_minutes),0) into total from public.focus_competitive_events
    where user_id=u and m.user_id is not null and created_at>=m.joined_at
      and competitive_date >= (date_trunc(''week'',clock_timestamp() at time zone ''UTC''))::date;
  select coalesce(sum(points),0) into qpoints from public.question_competitive_events
    where user_id=u and m.user_id is not null and created_at>=m.joined_at
      and day >= (date_trunc(''week'',clock_timestamp() at time zone ''UTC''))::date;
  select count(*) into pending from public.arena_friendships
    where status=''pending'' and requested_by<>u and (user_low=u or user_high=u);
  return jsonb_build_object(''member'',case when m.user_id is null then null else
    jsonb_build_object(''handle'',m.handle,''league'',m.league,''discoverable'',m.discoverable,
      ''rankedVisible'',m.ranked_visible,''allowDuels'',m.allow_duels) end,
    ''weeklyMinutes'',total,''weeklyQuestionPoints'',coalesce(qpoints,0),''pendingRequests'',pending,
    ''season'',case when s.id is null then null else jsonb_build_object(''id'',s.id,
      ''name'',s.name,''endsAt'',s.ends_at,''ruleVersion'',s.rule_version) end);
end ';

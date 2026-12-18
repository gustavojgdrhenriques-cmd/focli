-- Arena is opt-in. Only server-validated focus_competitive_events can score.
-- This migration creates no active season and grants no client table writes.
create table public.arena_members (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9_]{3,20}$'),
  discoverable boolean not null default false,
  ranked_visible boolean not null default false,
  allow_duels boolean not null default false,
  league text not null default 'bronze' check (league in ('bronze','prata','ouro','diamante','mestre')),
  joined_at timestamptz not null default clock_timestamp()
);
create index arena_members_search on public.arena_members(handle) where discoverable;

create table public.arena_blocks (
  blocker uuid not null references public.profiles(id) on delete cascade,
  blocked uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create table public.arena_friendships (
  user_low uuid not null references public.profiles(id) on delete cascade,
  user_high uuid not null references public.profiles(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete cascade,
  status text not null check (status in ('pending','accepted')),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (user_low, user_high),
  check (user_low < user_high),
  check (requested_by in (user_low, user_high))
);
create index arena_friendships_high on public.arena_friendships(user_high, status);
create table public.arena_friend_request_log (
  id bigint generated always as identity primary key,
  sender uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp()
);
create index arena_friend_request_log_sender on public.arena_friend_request_log(sender, created_at desc);

create table public.arena_rules (
  version integer primary key check (version > 0),
  points_per_minute integer not null check (points_per_minute between 1 and 100),
  promote_top_count integer not null check (promote_top_count between 0 and 1000),
  relegate_bottom_count integer not null check (relegate_bottom_count between 0 and 1000),
  minimum_promotion_points integer not null check (minimum_promotion_points >= 0),
  allocation_policy text not null default 'fixed' check (allocation_policy in ('fixed','size_bands')),
  season_duration_days integer check (season_duration_days between 1 and 366),
  description text not null check (length(description) between 1 and 1000),
  created_at timestamptz not null default clock_timestamp()
);
create table public.arena_rule_bands (
  rule_version integer not null references public.arena_rules(version),
  min_participants integer not null check (min_participants > 0),
  max_participants integer check (max_participants >= min_participants),
  promote_slots integer not null check (promote_slots >= 0),
  relegate_slots integer not null check (relegate_slots >= 0),
  primary key (rule_version,min_participants),
  check (promote_slots + relegate_slots <= min_participants)
);
create table public.arena_seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  rule_version integer not null references public.arena_rules(version),
  status text not null default 'scheduled' check (status in ('scheduled','active','closed')),
  closed_at timestamptz,
  check (ends_at > starts_at)
);
alter table public.arena_seasons add constraint arena_seasons_no_overlap
  exclude using gist (tstzrange(starts_at,ends_at,'[)') with &&);
create unique index arena_one_active_season on public.arena_seasons(status) where status = 'active';
create table public.arena_season_participants (
  season_id uuid not null references public.arena_seasons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  league text not null check (league in ('bronze','prata','ouro','diamante','mestre')),
  enrolled_at timestamptz not null default clock_timestamp(),
  primary key (season_id, user_id)
);
create index arena_season_participants_league on public.arena_season_participants(season_id, league);
create table public.arena_season_results (
  season_id uuid not null references public.arena_seasons(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  league_before text not null,
  league_after text not null,
  points bigint not null,
  minutes bigint not null,
  league_rank bigint not null,
  movement text not null check (movement in ('promoted','retained','relegated')),
  league_size integer not null check (league_size > 0),
  promotion_slots integer not null check (promotion_slots >= 0),
  relegation_slots integer not null check (relegation_slots >= 0),
  tie_reached_at timestamptz,
  closed_at timestamptz not null,
  primary key (season_id, user_id)
);
create index arena_season_results_rank on public.arena_season_results(season_id, league_before, league_rank);
create index if not exists focus_competitive_created_user on public.focus_competitive_events(created_at,user_id);
create table public.arena_season_close_audit (
  season_id uuid primary key references public.arena_seasons(id) on delete cascade,
  rule_version integer not null,
  participants integer not null,
  closed_at timestamptz not null,
  result_digest text not null
);

create table public.arena_duels (
  id uuid primary key default gen_random_uuid(),
  inviter uuid not null references public.profiles(id) on delete cascade,
  opponent uuid not null references public.profiles(id) on delete cascade,
  goal_minutes integer not null check (goal_minutes between 5 and 240),
  duration_hours integer not null check (duration_hours between 1 and 168),
  status text not null default 'invited' check (status in ('invited','active','declined','expired','cancelled','completed')),
  invited_at timestamptz not null default clock_timestamp(),
  accepted_at timestamptz,
  ends_at timestamptz,
  finalized_at timestamptz,
  inviter_minutes integer,
  opponent_minutes integer,
  winner uuid references public.profiles(id),
  check (inviter <> opponent),
  check (winner is null or winner in (inviter, opponent))
);
create index arena_duels_inviter on public.arena_duels(inviter, invited_at desc);
create index arena_duels_opponent on public.arena_duels(opponent, invited_at desc);
create index arena_duels_due on public.arena_duels(ends_at, id) where status='active';

create table public.arena_rewards (
  code text primary key,
  kind text not null check (kind in ('medal','title','cosmetic')),
  label text not null,
  description text not null,
  unlock_rule text not null,
  rule_version integer not null default 1
);
insert into public.arena_rewards(code,kind,label,description,unlock_rule) values
  ('first_focus','medal','Primeiro foco validado','Primeira sessão competitiva com minutos elegíveis.','1 sessão competitiva validada'),
  ('seven_days','medal','Sete dias de constância','Foco elegível em sete dias UTC consecutivos.','7 dias consecutivos com foco competitivo validado'),
  ('duel_winner','title','Vencedor de duelo','Primeira vitória em um duelo concluído.','1 duelo concluído com vitória'),
  ('league_promotion','cosmetic','Insígnia de promoção','Primeira promoção registrada no encerramento de uma temporada.','1 promoção oficial de liga');
create table public.arena_reward_grants (
  user_id uuid not null references public.profiles(id) on delete cascade,
  reward_code text not null references public.arena_rewards(code),
  source_id uuid not null,
  granted_at timestamptz not null default clock_timestamp(),
  primary key (user_id, reward_code)
);

create function public.arena_immutable_rule() returns trigger
language plpgsql set search_path = pg_catalog, public as $$
begin
  raise exception 'Arena rule versions are immutable' using errcode='23514';
end $$;
create trigger arena_rule_no_change before update or delete on public.arena_rules
  for each row execute function public.arena_immutable_rule();
revoke all on function public.arena_immutable_rule() from public, anon, authenticated;

create function public.arena_guard_rule_band() returns trigger
language plpgsql set search_path = pg_catalog, public as $$
begin
  if tg_op<>'INSERT' then
    raise exception 'Arena rule bands are immutable' using errcode='23514'; end if;
  perform pg_advisory_xact_lock(hashtextextended('arena-rule:'||new.rule_version::text, 91234));
  if not exists(select 1 from public.arena_rules
    where version=new.rule_version and allocation_policy='size_bands') then
    raise exception 'Rule version does not use bands' using errcode='23514'; end if;
  if exists(select 1 from public.arena_seasons where rule_version=new.rule_version) then
    raise exception 'Rule version already assigned to a season' using errcode='23514'; end if;
  return new;
end $$;
create trigger arena_band_no_change before insert or update or delete on public.arena_rule_bands
  for each row execute function public.arena_guard_rule_band();
revoke all on function public.arena_guard_rule_band() from public, anon, authenticated;

create function public.arena_validate_rule_bands(p_version integer) returns void
language plpgsql set search_path = pg_catalog, public as $$
declare policy text; expected_min integer := 1; band public.arena_rule_bands%rowtype;
  found_band boolean := false;
begin
  select allocation_policy into policy from public.arena_rules where version=p_version;
  if policy is null then raise exception 'Rule version unavailable' using errcode='22023'; end if;
  if policy='fixed' then return; end if;
  for band in select * from public.arena_rule_bands
    where rule_version=p_version order by min_participants
  loop
    if expected_min is null or band.min_participants<>expected_min then
      raise exception 'Rule bands have a gap or overlap' using errcode='22023'; end if;
    found_band := true;
    expected_min := case when band.max_participants is null then null
      else band.max_participants+1 end;
  end loop;
  if not found_band or expected_min is not null then
    raise exception 'Rule bands must cover every positive league size' using errcode='22023'; end if;
end $$;
revoke all on function public.arena_validate_rule_bands(integer) from public, anon, authenticated;

create function public.arena_guard_season_config() returns trigger
language plpgsql set search_path = pg_catalog, public as $$
declare required_days integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('arena-rule:'||new.rule_version::text, 91234));
  if tg_op='UPDATE' and old.status<>'scheduled' and
    (new.starts_at,new.ends_at,new.rule_version) is distinct from
    (old.starts_at,old.ends_at,old.rule_version) then
    raise exception 'Active or closed season configuration is immutable' using errcode='23514'; end if;
  select season_duration_days into required_days from public.arena_rules
    where version=new.rule_version;
  if required_days is not null and new.ends_at-new.starts_at<>
    make_interval(days=>required_days) then
    raise exception 'Invalid season duration' using errcode='22023'; end if;
  perform public.arena_validate_rule_bands(new.rule_version);
  return new;
end $$;
create trigger arena_season_config_guard before insert or update of
  starts_at,ends_at,rule_version on public.arena_seasons
  for each row execute function public.arena_guard_season_config();
revoke all on function public.arena_guard_season_config() from public, anon, authenticated;

-- All Arena tables are server-owned. RPC responses are the only public interface.
do $$ declare t text; begin
  foreach t in array array[
    'arena_members','arena_blocks','arena_friendships','arena_friend_request_log',
    'arena_rules','arena_rule_bands','arena_seasons','arena_season_participants','arena_season_results',
    'arena_season_close_audit','arena_duels','arena_rewards','arena_reward_grants'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
revoke all on sequence public.arena_friend_request_log_id_seq from public, anon, authenticated;
grant all on sequence public.arena_friend_request_log_id_seq to service_role;

create function public.arena_is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, public as $$
  select exists(select 1 from public.arena_blocks where (blocker=a and blocked=b) or (blocker=b and blocked=a))
$$;
revoke all on function public.arena_is_blocked(uuid,uuid) from public, anon, authenticated;
grant execute on function public.arena_is_blocked(uuid,uuid) to service_role;

create function public.arena_member(p_handle text, p_discoverable boolean default false,
  p_ranked_visible boolean default false, p_allow_duels boolean default false) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); m public.arena_members%rowtype; s public.arena_seasons%rowtype;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_handle !~ '^[a-z0-9_]{3,20}$' then raise exception 'Invalid handle' using errcode='22023'; end if;
  select * into s from public.arena_seasons where status='active' and clock_timestamp() < ends_at
    for share;
  -- Serialize consent changes with duel creation/acceptance for this user.
  perform pg_advisory_xact_lock(hashtextextended(u::text, 445));
  insert into public.arena_members(user_id,handle,discoverable,ranked_visible,allow_duels)
    values(u,p_handle,p_discoverable,p_ranked_visible,p_allow_duels)
    on conflict(user_id) do update set handle=excluded.handle,
      discoverable=excluded.discoverable,ranked_visible=excluded.ranked_visible,
      allow_duels=excluded.allow_duels returning * into m;
  if not m.allow_duels then
    update public.arena_duels set status='cancelled',finalized_at=clock_timestamp()
      where status in ('invited','active') and (inviter=u or opponent=u);
  end if;
  if s.id is not null then
    insert into public.arena_season_participants(season_id,user_id,league)
      values(s.id,u,m.league) on conflict do nothing;
  end if;
  return jsonb_build_object('handle',m.handle,'discoverable',m.discoverable,
    'rankedVisible',m.ranked_visible,'allowDuels',m.allow_duels,'league',m.league);
end $$;
revoke all on function public.arena_member(text,boolean,boolean,boolean) from public, anon;
grant execute on function public.arena_member(text,boolean,boolean,boolean) to authenticated;

create function public.arena_social(p_action text, p_target uuid default null,
  p_query text default null) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); lo uuid; hi uuid; f public.arena_friendships%rowtype;
  target_member public.arena_members%rowtype; n integer;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_action='search' then
    if p_query is null or p_query !~ '^[a-z0-9_]{3,20}$' then
      raise exception 'Search requires a handle prefix of 3-20 characters' using errcode='22023';
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('userId',user_id,'handle',handle))
      from (select user_id,handle from public.arena_members
        where discoverable and user_id<>u and left(handle,length(p_query))=p_query
          and not public.arena_is_blocked(u,user_id)
        order by handle limit 10) q),'[]'::jsonb);
  end if;
  if p_action='list' then
    return coalesce((select jsonb_agg(jsonb_build_object('userId',other_id,'handle',handle,
      'status',status,'direction',case when requested_by=u then 'outgoing' else 'incoming' end))
      from (select case when user_low=u then user_high else user_low end other_id,
        status,requested_by from public.arena_friendships
        where user_low=u or user_high=u) friends
      join public.arena_members m on m.user_id=friends.other_id
      where not public.arena_is_blocked(u,friends.other_id)),'[]'::jsonb);
  end if;
  if p_action='blocked' then
    return coalesce((select jsonb_agg(jsonb_build_object('userId',b.blocked,
      'handle',case when m.discoverable then m.handle else null end) order by b.created_at desc)
      from public.arena_blocks b left join public.arena_members m on m.user_id=b.blocked
      where b.blocker=u),'[]'::jsonb);
  end if;
  if p_target is null or p_target=u then raise exception 'Invalid target' using errcode='22023'; end if;
  lo := least(u,p_target); hi := greatest(u,p_target);
  perform pg_advisory_xact_lock(hashtextextended(lo::text || hi::text, 31337));
  -- Serialize friendship and block changes with duel creation and acceptance.
  perform pg_advisory_xact_lock(hashtextextended(lo::text || hi::text, 444));
  if p_action='block' then
    insert into public.arena_blocks(blocker,blocked) values(u,p_target) on conflict do nothing;
    delete from public.arena_friendships where user_low=lo and user_high=hi;
    update public.arena_duels set status='cancelled',finalized_at=clock_timestamp()
      where status in ('invited','active') and
        ((inviter=u and opponent=p_target) or (inviter=p_target and opponent=u));
    return jsonb_build_object('status','blocked');
  elsif p_action='unblock' then
    delete from public.arena_blocks where blocker=u and blocked=p_target;
    return jsonb_build_object('status','unblocked');
  end if;
  if public.arena_is_blocked(u,p_target) then raise exception 'Unavailable' using errcode='42501'; end if;
  select * into f from public.arena_friendships where user_low=lo and user_high=hi for update;
  if p_action='request' then
    if not exists(select 1 from public.arena_members where user_id=u) then
      raise exception 'Arena membership required' using errcode='42501'; end if;
    perform pg_advisory_xact_lock(hashtextextended(u::text, 31338));
    select * into target_member from public.arena_members where user_id=p_target and discoverable;
    if target_member.user_id is null then raise exception 'Unavailable' using errcode='42501'; end if;
    if f.status is not null then return jsonb_build_object('status',f.status); end if;
    select count(*) into n from public.arena_friend_request_log
      where sender=u and created_at > clock_timestamp()-interval '24 hours';
    if n>=10 then raise exception 'Request limit reached' using errcode='42901'; end if;
    insert into public.arena_friendships(user_low,user_high,requested_by,status)
      values(lo,hi,u,'pending');
    insert into public.arena_friend_request_log(sender) values(u);
    return jsonb_build_object('status','pending');
  elsif p_action in ('accept','decline') then
    if f.status is distinct from 'pending' or f.requested_by=u then
      raise exception 'Request unavailable' using errcode='42501';
    end if;
    if p_action='accept' then
      update public.arena_friendships set status='accepted',updated_at=clock_timestamp()
        where user_low=lo and user_high=hi;
      return jsonb_build_object('status','accepted');
    end if;
    delete from public.arena_friendships where user_low=lo and user_high=hi;
    return jsonb_build_object('status','declined');
  elsif p_action='remove' then
    delete from public.arena_friendships where user_low=lo and user_high=hi;
    update public.arena_duels set status='cancelled',finalized_at=clock_timestamp()
      where status in ('invited','active') and
        ((inviter=u and opponent=p_target) or (inviter=p_target and opponent=u));
    return jsonb_build_object('status','removed');
  end if;
  raise exception 'Invalid social action' using errcode='22023';
end $$;
revoke all on function public.arena_social(text,uuid,text) from public, anon;
grant execute on function public.arena_social(text,uuid,text) to authenticated;

create function public.arena_rankings(p_scope text default 'global', p_week date default null,
  p_league text default null, p_limit integer default 20, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); monday date; season public.arena_seasons%rowtype; result jsonb;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_scope not in ('global','friends','league') or p_limit not between 1 and 50 or
     p_offset not between 0 and 1000 then raise exception 'Invalid pagination or scope' using errcode='22023'; end if;
  monday := coalesce(p_week, (date_trunc('week',clock_timestamp() at time zone 'UTC'))::date);
  if extract(isodow from monday)<>1 or monday > (clock_timestamp() at time zone 'UTC')::date or
    monday < (clock_timestamp() at time zone 'UTC')::date-371 then
    raise exception 'Invalid week' using errcode='22023';
  end if;
  select * into season from public.arena_seasons where status in ('active','closed')
    and starts_at < (monday+7)::timestamptz
    and ends_at > monday::timestamptz order by starts_at desc limit 1;
  if p_scope='league' and (season.id is null or p_league is null or
     p_league not in ('bronze','prata','ouro','diamante','mestre')) then
    raise exception 'League unavailable' using errcode='22023';
  end if;
  with scored as (
        select m.user_id,m.handle,m.league,
          coalesce(sum(e.eligible_minutes),0)::bigint as minutes,
          coalesce(sum(e.eligible_minutes),0)::bigint as points,
          max(e.created_at) filter (where e.eligible_minutes>0) as reached_at
        from public.arena_members m
        left join public.focus_competitive_events e on e.user_id=m.user_id
          and e.competitive_date>=monday and e.competitive_date<monday+7
          and e.created_at>=m.joined_at
        where m.ranked_visible and not public.arena_is_blocked(u,m.user_id)
          and (p_scope<>'friends' or m.user_id=u or exists(
            select 1 from public.arena_friendships f where f.status='accepted'
              and f.user_low=least(u,m.user_id) and f.user_high=greatest(u,m.user_id)))
          and (p_scope<>'league' or exists(select 1 from public.arena_season_participants sp
            where sp.season_id=season.id and sp.user_id=m.user_id and sp.league=p_league))
        group by m.user_id,m.handle,m.league
      ), ranked as (
        select *,row_number() over(order by points desc,reached_at asc nulls last,user_id asc) as position
        from scored
      )
  select jsonb_build_object('week',monday,'scope',p_scope,'limit',p_limit,'offset',p_offset,
    'total',(select count(*) from ranked),
    'myRank',(select position from ranked where user_id=u),
    'rows',coalesce((select jsonb_agg(jsonb_build_object('userId',user_id,'handle',handle,
      'league',league,'minutes',minutes,'points',points,'rank',position) order by position)
      from (select * from ranked order by position limit p_limit offset p_offset) page),'[]'::jsonb))
    into result;
  return result;
end $$;
revoke all on function public.arena_rankings(text,date,text,integer,integer) from public, anon;
grant execute on function public.arena_rankings(text,date,text,integer,integer) to authenticated;

create function public.arena_season_leaderboard(p_season_id uuid, p_league text,
  p_limit integer default 20, p_offset integer default 0) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_league not in ('bronze','prata','ouro','diamante','mestre') or
     p_limit not between 1 and 50 or p_offset not between 0 and 1000 then
    raise exception 'Invalid history request' using errcode='22023'; end if;
  if not exists(select 1 from public.arena_seasons where id=p_season_id and status='closed') then
    raise exception 'Season history unavailable' using errcode='22023'; end if;
  return jsonb_build_object('seasonId',p_season_id,'league',p_league,'limit',p_limit,
    'offset',p_offset,'rows',coalesce((select jsonb_agg(jsonb_build_object(
      'userId',r.user_id,'handle',m.handle,'league',r.league_before,
      'minutes',r.minutes,'points',r.points,'rank',r.league_rank,
      'movement',r.movement,'leagueSize',r.league_size,
      'promotionSlots',r.promotion_slots,'relegationSlots',r.relegation_slots,
      'reachedAt',r.tie_reached_at) order by r.league_rank)
      from (select result.* from public.arena_season_results result
        join public.arena_members member on member.user_id=result.user_id
        where result.season_id=p_season_id and result.league_before=p_league
          and (member.ranked_visible or member.user_id=u)
          and not public.arena_is_blocked(u,member.user_id)
        order by result.league_rank limit p_limit offset p_offset) r
      join public.arena_members m on m.user_id=r.user_id),
      '[]'::jsonb));
end $$;
revoke all on function public.arena_season_leaderboard(uuid,text,integer,integer) from public, anon;
grant execute on function public.arena_season_leaderboard(uuid,text,integer,integer) to authenticated;

-- Shared scorer for participant reads and a separately authorized batch runner.
-- The internal schema is not exposed through the Data API and has no client grants.
create schema arena_internal;
revoke all on schema arena_internal from public, anon, authenticated, service_role;
create function arena_internal.finish_due_duel(p_duel_id uuid) returns jsonb
language plpgsql set search_path = pg_catalog, public as $$
declare d public.arena_duels%rowtype; lo uuid; hi uuid; now_at timestamptz;
  a integer; b integer;
begin
  select * into d from public.arena_duels where id=p_duel_id;
  if d.id is null then raise exception 'Duel unavailable' using errcode='42501'; end if;
  lo := least(d.inviter,d.opponent); hi := greatest(d.inviter,d.opponent);
  perform pg_advisory_xact_lock(hashtextextended(lo::text || hi::text, 444));
  perform pg_advisory_xact_lock(hashtextextended(lo::text, 445));
  perform pg_advisory_xact_lock(hashtextextended(hi::text, 445));
  select * into d from public.arena_duels where id=p_duel_id for update;
  if d.status<>'active' then return to_jsonb(d); end if;
  now_at := clock_timestamp();
  if now_at<d.ends_at then
    raise exception 'Duel still active' using errcode='22023'; end if;
  select coalesce(sum(e.eligible_minutes),0)::integer into a
    from public.focus_competitive_events e
    join public.validated_focus_attempts f on f.id=e.attempt_id
    where e.user_id=d.inviter and f.started_at>=d.accepted_at
      and f.completed_at<=d.ends_at and f.completed_at is not null;
  select coalesce(sum(e.eligible_minutes),0)::integer into b
    from public.focus_competitive_events e
    join public.validated_focus_attempts f on f.id=e.attempt_id
    where e.user_id=d.opponent and f.started_at>=d.accepted_at
      and f.completed_at<=d.ends_at and f.completed_at is not null;
  a:=least(a,d.goal_minutes); b:=least(b,d.goal_minutes);
  update public.arena_duels set status='completed',finalized_at=now_at,
    inviter_minutes=a,opponent_minutes=b,
    winner=case when a>b then d.inviter when b>a then d.opponent else null end
    where id=d.id returning * into d;
  return to_jsonb(d);
end $$;
revoke all on function arena_internal.finish_due_duel(uuid) from public, anon, authenticated, service_role;

-- One scoring source for live standings and the immutable close snapshot.
create function arena_internal.season_scores(p_season_id uuid, p_cutoff timestamptz)
returns table(user_id uuid, league text, minutes bigint, points bigint,
  reached_at timestamptz, league_rank bigint, league_size bigint,
  promotion_slots integer, relegation_slots integer)
language sql stable set search_path = pg_catalog, public as $$
  with config as (
    select s.id,s.starts_at,s.ends_at,r.version,r.points_per_minute,
      r.allocation_policy,r.promote_top_count,r.relegate_bottom_count
    from public.arena_seasons s join public.arena_rules r on r.version=s.rule_version
    where s.id=p_season_id
  ), scores as (
    select p.user_id,p.league,c.version,c.allocation_policy,
      c.promote_top_count,c.relegate_bottom_count,
      coalesce(sum(e.eligible_minutes),0)::bigint as minutes,
      max(e.created_at) filter (where e.eligible_minutes>0) as reached_at,
      c.points_per_minute
    from public.arena_season_participants p
    join config c on c.id=p.season_id
    join public.arena_members m on m.user_id=p.user_id
    left join public.focus_competitive_events e on e.user_id=p.user_id
      and e.created_at>=greatest(p.enrolled_at,m.joined_at,c.starts_at)
      and e.created_at<least(c.ends_at,p_cutoff)
    group by p.user_id,p.league,c.version,c.allocation_policy,
      c.promote_top_count,c.relegate_bottom_count,c.points_per_minute
  ), ranked as (
    select scores.*,minutes*points_per_minute as total_points,
      row_number() over(partition by league
        order by minutes*points_per_minute desc,reached_at asc nulls last,user_id asc) as place,
      count(*) over(partition by league) as participants
    from scores
  )
  select r.user_id,r.league,r.minutes,r.total_points,r.reached_at,r.place,r.participants,
    case when r.league='mestre' then 0 else
      case when r.allocation_policy='size_bands' then b.promote_slots
        else r.promote_top_count end end,
    case when r.league='bronze' then 0 else
      case when r.allocation_policy='size_bands' then b.relegate_slots
        else r.relegate_bottom_count end end
  from ranked r left join public.arena_rule_bands b
    on r.allocation_policy='size_bands' and b.rule_version=r.version
      and r.participants>=b.min_participants
      and (b.max_participants is null or r.participants<=b.max_participants)
$$;
revoke all on function arena_internal.season_scores(uuid,timestamptz)
  from public, anon, authenticated, service_role;

create function public.arena_season_standings(p_season_id uuid default null,
  p_league text default null, p_limit integer default 20, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); s public.arena_seasons%rowtype; r public.arena_rules%rowtype;
  selected_league text; cutoff timestamptz := clock_timestamp(); result jsonb;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_limit not between 1 and 50 or p_offset not between 0 and 1000 then
    raise exception 'Invalid pagination' using errcode='22023'; end if;
  select * into s from public.arena_seasons
    where (p_season_id is null or id=p_season_id) and status='active'
      and starts_at<=cutoff and ends_at>cutoff
    order by starts_at desc limit 1;
  if s.id is null or not exists(select 1 from public.arena_season_participants
    where season_id=s.id and user_id=u) then
    raise exception 'Active season unavailable' using errcode='22023'; end if;
  select * into r from public.arena_rules where version=s.rule_version;
  select coalesce(p_league,league) into selected_league
    from public.arena_season_participants where season_id=s.id and user_id=u;
  if selected_league not in ('bronze','prata','ouro','diamante','mestre') then
    raise exception 'League unavailable' using errcode='22023'; end if;
  with standings as materialized (
    select * from arena_internal.season_scores(s.id,cutoff) where league=selected_league
  ), band as (
    select min_participants,max_participants from public.arena_rule_bands
      where rule_version=r.version and r.allocation_policy='size_bands'
        and min_participants<=(select coalesce(max(league_size),0) from standings)
        and (max_participants is null or
          max_participants>=(select coalesce(max(league_size),0) from standings))
      limit 1
  ), visible as (
    select x.*,m.handle from standings x
      join public.arena_members m on m.user_id=x.user_id
      where (m.ranked_visible or x.user_id=u)
        and not public.arena_is_blocked(u,x.user_id)
  )
  select jsonb_build_object('seasonId',s.id,'league',selected_league,
    'startsAt',s.starts_at,'endsAt',s.ends_at,'limit',p_limit,'offset',p_offset,
    'pointsPerMinute',r.points_per_minute,
    'minimumPromotionPoints',r.minimum_promotion_points,
    'leagueSize',(select coalesce(max(league_size),0) from standings),
    'promotionSlots',(select coalesce(max(promotion_slots),0) from standings),
    'relegationSlots',(select coalesce(max(relegation_slots),0) from standings),
    'bandMinParticipants',(select min_participants from band),
    'bandMaxParticipants',(select max_participants from band),
    'visibleTotal',(select count(*) from visible),
    'myRank',(select league_rank from standings where user_id=u),
    'myPoints',(select points from standings where user_id=u),
    'pointsToEligibility',case when
      (select coalesce(max(promotion_slots),0) from standings)=0 or
      not exists(select 1 from standings where user_id=u) then null
      else greatest(0,r.minimum_promotion_points-
        (select points from standings where user_id=u)) end,
    'rows',coalesce((select jsonb_agg(jsonb_build_object(
      'userId',user_id,'handle',handle,'league',league,'minutes',minutes,
      'points',points,'rank',league_rank,'reachedAt',reached_at)
      order by league_rank) from (select * from visible
        order by league_rank limit p_limit offset p_offset) page),'[]'::jsonb))
    into result;
  return result;
end $$;
revoke all on function public.arena_season_standings(uuid,text,integer,integer) from public, anon;
grant execute on function public.arena_season_standings(uuid,text,integer,integer) to authenticated;

create function public.arena_duel(p_action text, p_duel_id uuid default null,
  p_opponent uuid default null, p_goal_minutes integer default null,
  p_duration_hours integer default null) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); d public.arena_duels%rowtype; m public.arena_members%rowtype;
  lo uuid; hi uuid; due_id uuid; finalized jsonb; now_at timestamptz := clock_timestamp();
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  if p_action='list' then
    -- A participant read repairs their own overdue active duel without a scheduler.
    select id into due_id from public.arena_duels
      where status='active' and ends_at<=clock_timestamp() and (inviter=u or opponent=u)
      order by ends_at,id limit 1;
    if due_id is not null then perform arena_internal.finish_due_duel(due_id); end if;
    now_at := clock_timestamp();
    update public.arena_duels set status='expired',finalized_at=now_at
      where status='invited' and invited_at<now_at-interval '48 hours'
        and (inviter=u or opponent=u);
    return coalesce((select jsonb_agg(to_jsonb(x) order by x.invited_at desc)
      from (select * from public.arena_duels where inviter=u or opponent=u
        order by invited_at desc limit 50) x),'[]'::jsonb);
  end if;
  if p_action='create' then
    if p_opponent is null or p_opponent=u or p_goal_minutes not between 5 and 240 or
       p_duration_hours not between 1 and 168 or p_duel_id is not null then
      raise exception 'Invalid duel' using errcode='22023'; end if;
    lo := least(u,p_opponent); hi := greatest(u,p_opponent);
    perform pg_advisory_xact_lock(hashtextextended(lo::text || hi::text, 444));
    perform pg_advisory_xact_lock(hashtextextended(lo::text, 445));
    perform pg_advisory_xact_lock(hashtextextended(hi::text, 445));
    now_at := clock_timestamp();
    if public.arena_is_blocked(u,p_opponent) then raise exception 'Unavailable' using errcode='42501'; end if;
    select * into m from public.arena_members where user_id=p_opponent and allow_duels;
    if m.user_id is null or not exists(select 1 from public.arena_members
      where user_id=u and allow_duels) or not exists(select 1 from public.arena_friendships
      where user_low=lo and user_high=hi and status='accepted') then
      raise exception 'Unavailable' using errcode='42501'; end if;
    if exists(select 1 from public.arena_duels where status='invited' and
      inviter=u and opponent=p_opponent and invited_at > now_at-interval '24 hours') then
      raise exception 'Existing invitation' using errcode='23505'; end if;
    if (select count(*) from public.arena_duels where inviter=u and
      invited_at>now_at-interval '24 hours')>=10 then
      raise exception 'Invitation limit reached' using errcode='42901'; end if;
    insert into public.arena_duels(inviter,opponent,goal_minutes,duration_hours)
      values(u,p_opponent,p_goal_minutes,p_duration_hours) returning * into d;
    return to_jsonb(d);
  end if;
  if p_duel_id is null then raise exception 'Duel ID required' using errcode='22023'; end if;
  select * into d from public.arena_duels where id=p_duel_id and (inviter=u or opponent=u);
  if d.id is null then raise exception 'Duel unavailable' using errcode='42501'; end if;
  lo := least(d.inviter,d.opponent); hi := greatest(d.inviter,d.opponent);
  perform pg_advisory_xact_lock(hashtextextended(lo::text || hi::text, 444));
  perform pg_advisory_xact_lock(hashtextextended(lo::text, 445));
  perform pg_advisory_xact_lock(hashtextextended(hi::text, 445));
  select * into d from public.arena_duels where id=p_duel_id for update;
  now_at := clock_timestamp();
  if p_action in ('accept','decline') then
    if d.opponent<>u then raise exception 'Duel unavailable' using errcode='42501'; end if;
    if d.status<>'invited' or d.invited_at<now_at-interval '48 hours' then
      raise exception 'Invitation expired' using errcode='22023'; end if;
    if public.arena_is_blocked(d.inviter,d.opponent) then raise exception 'Unavailable' using errcode='42501'; end if;
    if p_action='decline' then
      update public.arena_duels set status='declined',finalized_at=now_at where id=d.id returning * into d;
    else
      -- Both users were locked in stable order before reading the duel row.
      if public.arena_is_blocked(lo,hi) or not exists(select 1 from public.arena_friendships
        where user_low=lo and user_high=hi and status='accepted') or
        (select count(*) from public.arena_members
          where user_id in (lo,hi) and allow_duels)<>2 then
        raise exception 'Duel consent unavailable' using errcode='42501'; end if;
      if exists(select 1 from public.arena_duels where status='active'
        and (inviter in (lo,hi) or opponent in (lo,hi))) then
        raise exception 'Active duel exists' using errcode='23505'; end if;
      update public.arena_duels set status='active',accepted_at=now_at,
        ends_at=now_at+make_interval(hours=>d.duration_hours) where id=d.id returning * into d;
    end if;
    return to_jsonb(d);
  elsif p_action='cancel' then
    if d.status<>'invited' or d.inviter<>u then raise exception 'Duel unavailable' using errcode='42501'; end if;
    update public.arena_duels set status='cancelled',finalized_at=now_at where id=d.id returning * into d;
    return to_jsonb(d);
  elsif p_action='finish' then
    finalized := arena_internal.finish_due_duel(d.id);
    if finalized->>'status'<>'completed' then
      raise exception 'Duel still active' using errcode='22023'; end if;
    return finalized;
  end if;
  raise exception 'Invalid duel action' using errcode='22023';
end $$;
revoke all on function public.arena_duel(text,uuid,uuid,integer,integer) from public, anon;
grant execute on function public.arena_duel(text,uuid,uuid,integer,integer) to authenticated;

-- Deliberately unscheduled. An owner-approved job may call this bounded,
-- service-only runner; repeated or overlapping calls are safe.
create function public.arena_finalize_due_duels(p_limit integer default 100) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare duel_id uuid; examined integer := 0; expired integer := 0;
begin
  if p_limit not between 1 and 100 then
    raise exception 'Invalid batch size' using errcode='22023'; end if;
  for duel_id in select id from public.arena_duels
    where status='active' and ends_at<=clock_timestamp()
    order by ends_at,id limit p_limit
  loop
    perform arena_internal.finish_due_duel(duel_id);
    examined := examined + 1;
  end loop;
  -- Expire untouched invitations after active scoring, preserving lock order.
  with due as (select id from public.arena_duels
      where status='invited' and invited_at<clock_timestamp()-interval '48 hours'
      order by invited_at,id limit p_limit for update skip locked)
  update public.arena_duels d set status='expired',finalized_at=clock_timestamp()
    from due where d.id=due.id;
  get diagnostics expired = row_count;
  return jsonb_build_object('examinedActive',examined,'expiredInvitations',expired);
end $$;
revoke all on function public.arena_finalize_due_duels(integer) from public, anon, authenticated;
grant execute on function public.arena_finalize_due_duels(integer) to service_role;

create function public.arena_activate_season(p_season_id uuid) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare s public.arena_seasons%rowtype; n integer;
begin
  select * into s from public.arena_seasons where id=p_season_id for update;
  if s.id is null then raise exception 'Season unavailable' using errcode='22023'; end if;
  if s.status='active' then return jsonb_build_object('seasonId',s.id,'status','active'); end if;
  if s.status<>'scheduled' or clock_timestamp()<s.starts_at or clock_timestamp()>=s.ends_at then
    raise exception 'Season outside activation window' using errcode='22023'; end if;
  perform public.arena_validate_rule_bands(s.rule_version);
  update public.arena_seasons set status='active' where id=s.id;
  insert into public.arena_season_participants(season_id,user_id,league,enrolled_at)
    select s.id,user_id,league,greatest(joined_at,s.starts_at) from public.arena_members
    where joined_at<s.ends_at on conflict do nothing;
  select count(*) into n from public.arena_season_participants where season_id=s.id;
  return jsonb_build_object('seasonId',s.id,'status','active','participants',n);
end $$;
revoke all on function public.arena_activate_season(uuid) from public, anon, authenticated;
grant execute on function public.arena_activate_season(uuid) to service_role;

create function public.arena_close_season(p_season_id uuid) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare s public.arena_seasons%rowtype; r public.arena_rules%rowtype; n integer;
  closed timestamptz := clock_timestamp(); digest text;
begin
  select * into s from public.arena_seasons where id=p_season_id for update;
  if s.id is null then raise exception 'Season unavailable' using errcode='22023'; end if;
  if s.status='closed' then
    select participants into n from public.arena_season_close_audit where season_id=s.id;
    return jsonb_build_object('seasonId',s.id,'status','closed','participants',n);
  end if;
  if s.status<>'active' or closed<s.ends_at then
    raise exception 'Season still active or not started' using errcode='22023'; end if;
  select * into r from public.arena_rules where version=s.rule_version;
  if r.version is null then raise exception 'Rules unavailable' using errcode='22023'; end if;
  insert into public.arena_season_results
    (season_id,user_id,league_before,league_after,points,minutes,league_rank,
      movement,league_size,promotion_slots,relegation_slots,tie_reached_at,closed_at)
    with moved as (
      select *,case
        when league_rank<=promotion_slots
          and points>=r.minimum_promotion_points then 'promoted'
        when league_rank>league_size-relegation_slots
          and league_rank>promotion_slots then 'relegated'
        else 'retained' end as movement
      from arena_internal.season_scores(s.id,s.ends_at)
    )
    select s.id,user_id,league,
      case when movement='promoted' then
        case league when 'bronze' then 'prata' when 'prata' then 'ouro'
          when 'ouro' then 'diamante' else 'mestre' end
      when movement='relegated' then
        case league when 'mestre' then 'diamante' when 'diamante' then 'ouro'
          when 'ouro' then 'prata' else 'bronze' end
      else league end,
      points,minutes,league_rank,movement,league_size,promotion_slots,
      relegation_slots,reached_at,closed from moved;
  update public.arena_members m set league=x.league_after
    from public.arena_season_results x where x.season_id=s.id and x.user_id=m.user_id;
  select count(*),md5(coalesce(string_agg(user_id::text || ':' || points::text || ':' || league_after ||
    ':' || league_size::text || ':' || promotion_slots::text || ':' || relegation_slots::text ||
    ':' || coalesce(tie_reached_at::text,'none'),
    ',' order by user_id),'empty')) into n,digest
    from public.arena_season_results where season_id=s.id;
  insert into public.arena_season_close_audit(season_id,rule_version,participants,closed_at,result_digest)
    values(s.id,r.version,n,closed,digest);
  update public.arena_seasons set status='closed',closed_at=closed where id=s.id;
  return jsonb_build_object('seasonId',s.id,'status','closed','participants',n,'digest',digest);
end $$;
revoke all on function public.arena_close_season(uuid) from public, anon, authenticated;
grant execute on function public.arena_close_season(uuid) to service_role;

create function public.arena_rewards_for_user() returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); source uuid; member_joined_at timestamptz;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select joined_at into member_joined_at from public.arena_members where user_id=u;
  if member_joined_at is not null then
  select id into source from public.focus_competitive_events
    where user_id=u and eligible_minutes>0 and created_at>=member_joined_at
    order by created_at,id limit 1;
  if source is not null then
    insert into public.arena_reward_grants(user_id,reward_code,source_id)
      values(u,'first_focus',source) on conflict do nothing;
  end if;
  select id into source from public.focus_competitive_events e
    where e.user_id=u and e.eligible_minutes>0 and e.created_at>=member_joined_at and
      (select count(distinct competitive_date) from public.focus_competitive_events x
        where x.user_id=u and x.eligible_minutes>0 and x.created_at>=member_joined_at
          and x.competitive_date between e.competitive_date-6 and e.competitive_date)=7
    order by e.created_at,e.id limit 1;
  if source is not null then
    insert into public.arena_reward_grants(user_id,reward_code,source_id)
      values(u,'seven_days',source) on conflict do nothing;
  end if;
  select id into source from public.arena_duels
    where status='completed' and winner=u order by finalized_at,id limit 1;
  if source is not null then
    insert into public.arena_reward_grants(user_id,reward_code,source_id)
      values(u,'duel_winner',source) on conflict do nothing;
  end if;
  select season_id into source from public.arena_season_results
    where user_id=u and movement='promoted' order by closed_at,season_id limit 1;
  if source is not null then
    insert into public.arena_reward_grants(user_id,reward_code,source_id)
      values(u,'league_promotion',source) on conflict do nothing;
  end if;
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('code',r.code,
    'kind',r.kind,'label',r.label,'description',r.description,
    'unlockRule',r.unlock_rule,'unlocked',g.user_id is not null,
    'grantedAt',g.granted_at) order by r.code)
    from public.arena_rewards r left join public.arena_reward_grants g
      on g.reward_code=r.code and g.user_id=u),'[]'::jsonb);
end $$;
revoke all on function public.arena_rewards_for_user() from public, anon;
grant execute on function public.arena_rewards_for_user() to authenticated;

create function public.arena_overview() returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); m public.arena_members%rowtype; s public.arena_seasons%rowtype;
  total bigint; pending integer;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into m from public.arena_members where user_id=u;
  select * into s from public.arena_seasons where status='active' and clock_timestamp()<ends_at;
  select coalesce(sum(eligible_minutes),0) into total from public.focus_competitive_events
    where user_id=u and m.user_id is not null and created_at>=m.joined_at
      and competitive_date >= (date_trunc('week',clock_timestamp() at time zone 'UTC'))::date;
  select count(*) into pending from public.arena_friendships
    where status='pending' and requested_by<>u and (user_low=u or user_high=u);
  return jsonb_build_object('member',case when m.user_id is null then null else
    jsonb_build_object('handle',m.handle,'league',m.league,'discoverable',m.discoverable,
      'rankedVisible',m.ranked_visible,'allowDuels',m.allow_duels) end,
    'weeklyMinutes',total,'pendingRequests',pending,
    'season',case when s.id is null then null else jsonb_build_object('id',s.id,
      'name',s.name,'endsAt',s.ends_at,'ruleVersion',s.rule_version) end);
end $$;
revoke all on function public.arena_overview() from public, anon;
grant execute on function public.arena_overview() to authenticated;

create function public.arena_season_info(p_season_id uuid default null) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare u uuid := auth.uid(); s public.arena_seasons%rowtype; r public.arena_rules%rowtype;
begin
  if u is null then raise exception 'Authentication required' using errcode='42501'; end if;
  select * into s from public.arena_seasons where (p_season_id is null or id=p_season_id)
    and status in ('active','closed') order by starts_at desc limit 1;
  if s.id is null then return jsonb_build_object('season',null,'myResult',null); end if;
  select * into r from public.arena_rules where version=s.rule_version;
  return jsonb_build_object('season',jsonb_build_object('id',s.id,'name',s.name,
    'startsAt',s.starts_at,'endsAt',s.ends_at,'status',s.status,'ruleVersion',r.version,
    'pointsPerMinute',r.points_per_minute,'promoteTopCount',r.promote_top_count,
    'relegateBottomCount',r.relegate_bottom_count,
    'minimumPromotionPoints',r.minimum_promotion_points,'description',r.description),
    'myResult',(select to_jsonb(x) from public.arena_season_results x
      where x.season_id=s.id and x.user_id=u));
end $$;
revoke all on function public.arena_season_info(uuid) from public, anon;
grant execute on function public.arena_season_info(uuid) to authenticated;

create function public.arena_leagues() returns jsonb
language sql security definer set search_path = pg_catalog, public as $$
  select case when auth.uid() is null then null else jsonb_build_array(
    'bronze','prata','ouro','diamante','mestre') end
$$;
revoke all on function public.arena_leagues() from public, anon;
grant execute on function public.arena_leagues() to authenticated;

-- Index foreign keys used by ownership, social and season operations.
create index if not exists arena_compat_blocks_blocked_idx on public.arena_blocks(blocked);
create index if not exists arena_compat_friendships_requested_by_idx on public.arena_friendships(requested_by);
create index if not exists arena_compat_season_participants_user_id_idx on public.arena_season_participants(user_id);
create index if not exists arena_compat_season_results_user_id_idx on public.arena_season_results(user_id);
create index if not exists arena_compat_seasons_rule_version_idx on public.arena_seasons(rule_version);
create index if not exists arena_compat_duels_winner_idx on public.arena_duels(winner);
create index if not exists arena_compat_reward_grants_reward_code_idx on public.arena_reward_grants(reward_code);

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

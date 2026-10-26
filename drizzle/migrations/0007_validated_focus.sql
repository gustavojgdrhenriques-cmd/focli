-- Additive competitive focus ledger. Idempotent: safe to run when some objects already exist.
create table if not exists public.validated_focus_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  selected_duration_seconds integer not null check (selected_duration_seconds in (300, 900, 1500, 2700)),
  status text not null check (status in ('running', 'paused', 'completed', 'expired', 'cancelled')),
  started_at timestamptz not null,
  running_since timestamptz,
  accumulated_seconds numeric(12,3) not null default 0 check (accumulated_seconds >= 0),
  completed_at timestamptz,
  expires_at timestamptz not null,
  revision integer not null default 0 check (revision >= 0),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);
create unique index if not exists validated_focus_one_active_per_user
  on public.validated_focus_attempts(user_id) where status in ('running', 'paused');
create index if not exists validated_focus_user_created on public.validated_focus_attempts(user_id, created_at desc);
alter table public.validated_focus_attempts enable row level security;
drop policy if exists validated_focus_own_read on public.validated_focus_attempts;
create policy validated_focus_own_read on public.validated_focus_attempts
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.validated_focus_attempts from public, anon, authenticated;
grant select on public.validated_focus_attempts to authenticated;
grant all on public.validated_focus_attempts to service_role;

create table if not exists public.focus_competitive_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references public.validated_focus_attempts(id) on delete cascade,
  event_type text not null default 'completed' check (event_type = 'completed'),
  eligible_minutes integer not null check (eligible_minutes between 0 and 45),
  competitive_xp integer generated always as (eligible_minutes) stored,
  competitive_date date not null,
  created_at timestamptz not null default clock_timestamp(),
  unique (attempt_id, event_type)
);
create index if not exists focus_competitive_user_day on public.focus_competitive_events(user_id, competitive_date);
alter table public.focus_competitive_events enable row level security;
drop policy if exists focus_competitive_own_read on public.focus_competitive_events;
create policy focus_competitive_own_read on public.focus_competitive_events
  for select to authenticated using (auth.uid() = user_id);
revoke all on public.focus_competitive_events from public, anon, authenticated;
grant select on public.focus_competitive_events to authenticated;
grant all on public.focus_competitive_events to service_role;

create table if not exists public.validated_focus_config (
  id boolean primary key default true check (id),
  daily_limit_minutes integer not null check (daily_limit_minutes between 1 and 1440)
);
insert into public.validated_focus_config(id, daily_limit_minutes) values (true, 240)
  on conflict (id) do nothing;
revoke all on public.validated_focus_config from public, anon, authenticated;
grant all on public.validated_focus_config to service_role;

create or replace function public.focus_competitive_day(p_completed_at timestamptz) returns date
language sql immutable set search_path = pg_catalog, public as $$
  select (p_completed_at at time zone 'UTC')::date
$$;
revoke all on function public.focus_competitive_day(timestamptz) from public, anon;
grant execute on function public.focus_competitive_day(timestamptz) to authenticated, service_role;

create or replace function public.manage_validated_focus(
  p_action text,
  p_attempt_id uuid default null,
  p_duration_seconds integer default null,
  p_revision integer default null
) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz;
  v_attempt public.validated_focus_attempts%rowtype;
  v_event public.focus_competitive_events%rowtype;
  v_elapsed numeric;
  v_total numeric;
  v_minutes integer;
  v_used integer;
  v_limit integer;
  v_day date;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_action not in ('start', 'get', 'pause', 'resume', 'complete', 'cancel') then
    raise exception 'Invalid focus action' using errcode = '22023';
  end if;
  -- Serialize all transitions and daily credits for this authenticated user.
  perform pg_advisory_xact_lock(hashtextextended(v_uid::text, 18074));
  v_now := clock_timestamp();

  if p_action = 'start' then
    if p_attempt_id is not null or p_revision is not null or
       p_duration_seconds is null or p_duration_seconds not in (300, 900, 1500, 2700) then
      raise exception 'Invalid focus duration' using errcode = '22023';
    end if;
    select * into v_attempt from public.validated_focus_attempts
      where user_id = v_uid and status in ('running', 'paused') for update;
    if v_attempt.id is not null and v_now >= v_attempt.expires_at then
      update public.validated_focus_attempts set status = 'expired', running_since = null,
        revision = revision + 1, updated_at = v_now where id = v_attempt.id;
      select * into v_attempt from public.validated_focus_attempts
        where user_id = v_uid and status in ('running', 'paused') for update;
    end if;
    if v_attempt.id is not null then
      if v_attempt.selected_duration_seconds <> p_duration_seconds then
        raise exception 'Another focus attempt is active' using errcode = '23505';
      end if;
      return jsonb_build_object('attempt', to_jsonb(v_attempt), 'event', null, 'created', false);
    end if;
    insert into public.validated_focus_attempts
      (user_id, selected_duration_seconds, status, started_at, running_since, expires_at)
      values (v_uid, p_duration_seconds, 'running', v_now, v_now, v_now + interval '3 hours')
      returning * into v_attempt;
    return jsonb_build_object('attempt', to_jsonb(v_attempt), 'event', null, 'created', true);
  end if;

  if p_action = 'get' then
    if p_duration_seconds is not null or p_revision is not null then
      raise exception 'Invalid focus lookup' using errcode = '22023';
    end if;
    select * into v_attempt from public.validated_focus_attempts
      where user_id = v_uid and (p_attempt_id is null or id = p_attempt_id)
      order by created_at desc limit 1 for update;
    if v_attempt.id is null then
      return jsonb_build_object('attempt', null, 'event', null);
    end if;
  else
    if p_attempt_id is null or p_revision is null or p_duration_seconds is not null then
      raise exception 'Invalid focus transition' using errcode = '22023';
    end if;
    select * into v_attempt from public.validated_focus_attempts
      where id = p_attempt_id and user_id = v_uid for update;
    if v_attempt.id is null then
      raise exception 'Focus attempt unavailable' using errcode = '42501';
    end if;
  end if;

  if v_attempt.status in ('running', 'paused') and v_now >= v_attempt.expires_at then
    update public.validated_focus_attempts set status = 'expired', running_since = null,
      revision = revision + 1, updated_at = v_now where id = v_attempt.id returning * into v_attempt;
  end if;
  if v_attempt.status = 'completed' then
    select * into v_event from public.focus_competitive_events where attempt_id = v_attempt.id;
    return jsonb_build_object('attempt', to_jsonb(v_attempt), 'event', to_jsonb(v_event));
  end if;
  if p_action = 'get' or v_attempt.status in ('expired', 'cancelled') then
    return jsonb_build_object('attempt', to_jsonb(v_attempt), 'event', null);
  end if;
  if (p_action = 'pause' and v_attempt.status = 'paused') or
     (p_action = 'resume' and v_attempt.status = 'running') then
    return jsonb_build_object('attempt', to_jsonb(v_attempt), 'event', null);
  end if;
  if v_attempt.revision <> p_revision then
    raise exception 'Stale focus revision' using errcode = '40001';
  end if;

  if p_action = 'pause' then
    if v_attempt.status = 'running' then
      v_elapsed := greatest(0, extract(epoch from v_now - v_attempt.running_since));
      v_total := least(v_attempt.selected_duration_seconds, v_attempt.accumulated_seconds + v_elapsed);
      update public.validated_focus_attempts set status = 'paused', running_since = null,
        accumulated_seconds = v_total, revision = revision + 1, updated_at = v_now
        where id = v_attempt.id returning * into v_attempt;
    end if;
  elsif p_action = 'resume' then
    if v_attempt.status = 'paused' then
      update public.validated_focus_attempts set status = 'running', running_since = v_now,
        revision = revision + 1, updated_at = v_now
        where id = v_attempt.id returning * into v_attempt;
    end if;
  elsif p_action = 'cancel' then
    update public.validated_focus_attempts set status = 'cancelled', running_since = null,
      revision = revision + 1, updated_at = v_now
      where id = v_attempt.id returning * into v_attempt;
  elsif p_action = 'complete' then
    v_elapsed := case when v_attempt.status = 'running'
      then greatest(0, extract(epoch from v_now - v_attempt.running_since)) else 0 end;
    v_total := least(v_attempt.selected_duration_seconds, v_attempt.accumulated_seconds + v_elapsed);
    v_day := public.focus_competitive_day(v_now);
    select daily_limit_minutes into v_limit from public.validated_focus_config where id = true;
    select coalesce(sum(eligible_minutes), 0)::integer into v_used
      from public.focus_competitive_events where user_id = v_uid and competitive_date = v_day;
    v_minutes := least(floor(v_total / 60)::integer, greatest(0, v_limit - v_used));
    insert into public.focus_competitive_events(user_id, attempt_id, eligible_minutes, competitive_date)
      values (v_uid, v_attempt.id, v_minutes, v_day) returning * into v_event;
    update public.validated_focus_attempts set status = 'completed', running_since = null,
      accumulated_seconds = v_total, completed_at = v_now, revision = revision + 1,
      updated_at = v_now where id = v_attempt.id returning * into v_attempt;
    return jsonb_build_object('attempt', to_jsonb(v_attempt), 'event', to_jsonb(v_event));
  else
    raise exception 'Invalid focus transition' using errcode = '22023';
  end if;
  return jsonb_build_object('attempt', to_jsonb(v_attempt), 'event', null);
end;
$$;
revoke all on function public.manage_validated_focus(text, uuid, integer, integer) from public, anon, service_role;
grant execute on function public.manage_validated_focus(text, uuid, integer, integer) to authenticated;

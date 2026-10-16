create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Você',
  mascot_name text not null default 'Volti',
  mascot_color text not null default 'lavanda',
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile select" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email,'@',1), 'Você'))
  on conflict (id) do nothing;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  minutes integer not null check (minutes > 0 and minutes <= 180),
  xp integer not null default 20,
  created_at timestamptz not null default now()
);
grant select, insert on public.focus_sessions to authenticated;
grant all on public.focus_sessions to service_role;
alter table public.focus_sessions enable row level security;
create policy "own sessions select" on public.focus_sessions for select to authenticated using (auth.uid() = user_id);
create policy "own sessions insert" on public.focus_sessions for insert to authenticated with check (auth.uid() = user_id);

create table public.mission_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  mission_key text not null,
  day date not null default current_date,
  xp integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, mission_key, day)
);
grant select, insert on public.mission_completions to authenticated;
grant all on public.mission_completions to service_role;
alter table public.mission_completions enable row level security;
create policy "own missions select" on public.mission_completions for select to authenticated using (auth.uid() = user_id);
create policy "own missions insert" on public.mission_completions for insert to authenticated with check (auth.uid() = user_id);

create table public.journey_progress (
  user_id uuid not null,
  journey_key text not null,
  steps_done integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, journey_key)
);
grant select, insert, update on public.journey_progress to authenticated;
grant all on public.journey_progress to service_role;
alter table public.journey_progress enable row level security;
create policy "own journeys select" on public.journey_progress for select to authenticated using (auth.uid() = user_id);
create policy "own journeys insert" on public.journey_progress for insert to authenticated with check (auth.uid() = user_id);
create policy "own journeys update" on public.journey_progress for update to authenticated using (auth.uid() = user_id);
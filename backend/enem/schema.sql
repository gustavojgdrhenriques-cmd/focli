-- Independent database. Apply as its owner, never in the legacy Focli database.
create schema enem;
revoke all on schema enem from public;
create role focli_enem_api nologin nosuperuser nocreatedb nocreaterole nobypassrls;
grant usage on schema enem to focli_enem_api;

create table enem.accounts (
  id uuid primary key,
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  plus_until timestamptz,
  created_at timestamptz not null default now()
);
create table enem.sessions (
  token_hash text primary key,
  account_id uuid not null references enem.accounts(id) on delete cascade,
  expires_at timestamptz not null
);
create index sessions_account on enem.sessions(account_id);
create table enem.questions (
  id text primary key,
  content jsonb not null,
  answer smallint not null check (answer between 0 and 4)
);
create table enem.attempts (
  sequence bigint generated always as identity primary key,
  account_id uuid not null references enem.accounts(id),
  request_id uuid not null,
  question_id text not null references enem.questions(id),
  selected smallint not null check (selected between 0 and 4),
  correct boolean not null,
  at timestamptz not null default clock_timestamp(),
  unique(account_id, request_id)
);
create index attempts_owner_time on enem.attempts(account_id, at, sequence);

alter table enem.attempts enable row level security;
alter table enem.attempts force row level security;
create policy own_attempts on enem.attempts to focli_enem_api
  using (account_id = nullif(current_setting('enem.account_id', true), '')::uuid)
  with check (account_id = nullif(current_setting('enem.account_id', true), '')::uuid);

grant select, insert on enem.accounts, enem.sessions to focli_enem_api;
-- Allows SELECT FOR UPDATE to serialize submissions for an account.
grant update(password_hash) on enem.accounts to focli_enem_api;
grant delete on enem.sessions to focli_enem_api;
grant select on enem.questions to focli_enem_api;
grant select, insert on enem.attempts to focli_enem_api;
grant usage on sequence enem.attempts_sequence_seq to focli_enem_api;

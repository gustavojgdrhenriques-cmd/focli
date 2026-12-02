-- Run transactionally against the independent ENEM database.
create table if not exists enem.schema_migrations (
  version integer primary key,
  applied_at timestamptz not null default now()
);
alter table enem.accounts add column if not exists email_verified_at timestamptz;
create table if not exists enem.account_tokens (
  token_hash text primary key,
  account_id uuid not null references enem.accounts(id) on delete cascade,
  purpose text not null check (purpose in ('verify', 'reset')),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists account_tokens_owner on enem.account_tokens(account_id, purpose);
grant select, insert, update, delete on enem.account_tokens to focli_enem_api;
grant update(email_verified_at) on enem.accounts to focli_enem_api;
insert into enem.schema_migrations(version) values (1) on conflict do nothing;

#!/usr/bin/env bash
set -euo pipefail
# No hosted database address is read: all connections use a temporary Unix socket.
ROOT="$(pwd)"
WORK="$(mktemp -d /tmp/focli-premium-tests.XXXXXX)"
if [ "$(id -u)" = 0 ]; then
  chown lovable:lovable "$WORK"
  RUN=(setpriv --reuid=1000 --regid=1000 --clear-groups)
else
  RUN=()
fi
cleanup() {
  "${RUN[@]}" pg_ctl -D "$WORK/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT
"${RUN[@]}" initdb -D "$WORK/data" --auth=trust --no-locale -U postgres >/dev/null
"${RUN[@]}" pg_ctl -D "$WORK/data" -l "$WORK/postgres.log" -o "-k $WORK -h '' -p 55439" -w start >/dev/null
psql -X -v ON_ERROR_STOP=1 -h "$WORK" -p 55439 -U postgres -d postgres <<'SQL' >/dev/null
CREATE DATABASE focli_premium_test;
SQL
psql -X -v ON_ERROR_STOP=1 -h "$WORK" -p 55439 -U postgres -d focli_premium_test <<'SQL' >/dev/null
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb DEFAULT '{}'::jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth, public TO authenticated, service_role, anon;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, service_role;
SQL
for migration in "$ROOT"/drizzle/migrations/*.sql; do
  psql -X -v ON_ERROR_STOP=1 -h "$WORK" -p 55439 -U postgres -d focli_premium_test -f "$migration" >/dev/null
done
export FOCLI_ISOLATED_PG_SOCKET="$WORK"
bunx vitest run
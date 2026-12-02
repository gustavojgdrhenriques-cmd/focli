#!/usr/bin/env bash
set -euo pipefail
# Dedicated cluster, unrelated to the legacy database test cluster.
pg_bin=${POSTGRES_BIN:-$(find /usr/lib/postgresql -mindepth 2 -maxdepth 2 -type d -name bin | sort -V | tail -n 1)}
for executable in initdb pg_ctl pg_dump pg_restore createdb psql; do
  test -x "$pg_bin/$executable" || { echo "PostgreSQL unavailable" >&2; exit 1; }
done
cluster_root=$(mktemp -d /tmp/focli-enem-tests.XXXXXXXXXX)
cleanup() {
  status=$?
  set +e
  if [[ $(realpath -m "$cluster_root") == /tmp/focli-enem-tests.* && -d $cluster_root && ! -L $cluster_root ]]; then
    "$pg_bin/pg_ctl" -D "$cluster_root/data" -m immediate -w stop >/dev/null 2>&1
    rm -rf -- "$cluster_root"
  fi
  exit "$status"
}
trap cleanup EXIT
export PGHOST=127.0.0.1 PGPORT=55441 PGUSER=postgres
PGPASSWORD=$(node -e 'process.stdout.write(require("node:crypto").randomBytes(24).toString("hex"))')
export PGPASSWORD
printf '%s\n' "$PGPASSWORD" > "$cluster_root/password"
chmod 600 "$cluster_root/password"
"$pg_bin/initdb" -D "$cluster_root/data" -U postgres --auth=scram-sha-256 --pwfile="$cluster_root/password" --encoding=UTF8 --no-locale > "$cluster_root/init.log"
"$pg_bin/pg_ctl" -D "$cluster_root/data" -l "$cluster_root/postgres.log" -o "-h 127.0.0.1 -p $PGPORT -k $cluster_root" -w start
"$pg_bin/createdb" focli_enem_test
export FOCLI_ENEM_DATABASE_URL="postgres://postgres:$PGPASSWORD@127.0.0.1:$PGPORT/focli_enem_test"
if [[ ${1:-} == --serve ]]; then
  node .output/enem-postgres/api.mjs init
  export FOCLI_ENEM_ORIGIN=${FOCLI_ENEM_ORIGIN:-http://127.0.0.1:5173}
  export FOCLI_ENEM_MAIL_DIR="$cluster_root/mail"
  echo "Caixa local sintética em $FOCLI_ENEM_MAIL_DIR"
  node .output/enem-postgres/api.mjs serve
  exit 0
fi
node scripts/test-enem-postgres.mjs
"$pg_bin/pg_dump" -Fc -d focli_enem_test -f "$cluster_root/enem.dump"
"$pg_bin/createdb" -T template0 focli_enem_restore
"$pg_bin/pg_restore" --exit-on-error --no-owner -d focli_enem_restore "$cluster_root/enem.dump"
counts="select (select count(*) from enem.questions),(select count(*) from enem.accounts),(select count(*) from enem.sessions),(select count(*) from enem.attempts)"
original=$("$pg_bin/psql" -XAt -d focli_enem_test -c "$counts")
restored=$("$pg_bin/psql" -XAt -d focli_enem_restore -c "$counts")
test "$original" = "$restored"
for table in questions accounts sessions attempts account_tokens schema_migrations; do
  original=$("$pg_bin/psql" -XAt -d focli_enem_test -c "select md5(string_agg(t::text, '' order by t::text)) from enem.$table t")
  restored=$("$pg_bin/psql" -XAt -d focli_enem_restore -c "select md5(string_agg(t::text, '' order by t::text)) from enem.$table t")
  test "$original" = "$restored"
done
restored=$("$pg_bin/psql" -XAt -d focli_enem_restore -c "select relrowsecurity and relforcerowsecurity from pg_class where oid='enem.attempts'::regclass")
test "$restored" = t
echo "BACKUP_RESTORE_OK — catalog, accounts, sessions, attempts and RLS"
if [[ -n ${FOCLI_ENEM_TEST_BACKUP_DIR:-} ]]; then
  test -d "$FOCLI_ENEM_TEST_BACKUP_DIR"
  cp "$cluster_root/enem.dump" "$FOCLI_ENEM_TEST_BACKUP_DIR/enem-synthetic.dump"
  chmod 600 "$FOCLI_ENEM_TEST_BACKUP_DIR/enem-synthetic.dump"
fi

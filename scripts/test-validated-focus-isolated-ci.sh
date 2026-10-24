#!/usr/bin/env bash
set -euo pipefail

pg_bin=${POSTGRES_BIN:-/usr/lib/postgresql/16/bin}
for executable in initdb pg_ctl; do
  test -x "$pg_bin/$executable" || { echo "PostgreSQL binary unavailable: $executable" >&2; exit 1; }
done

export TMPDIR=${TMPDIR:-/tmp}
test -d "$TMPDIR" || { echo "Temporary directory unavailable" >&2; exit 1; }
cluster_root=$(mktemp -d "$TMPDIR/focli-premium-tests.XXXXXXXXXX")
data="$cluster_root/data"
port=55441

cleanup() {
  status=$?
  set +e
  if [[ -n ${cluster_root:-} && -d $cluster_root ]]; then
    resolved=$(realpath -m "$cluster_root")
    parent=$(realpath -m "$TMPDIR")
    if [[ $(dirname "$resolved") == "$parent" && $(basename "$resolved") =~ ^focli-premium-tests\.[a-zA-Z0-9-]{10}$ && ! -L $cluster_root ]]; then
      if [[ -d $data ]]; then "$pg_bin/pg_ctl" -D "$data" -m immediate -w stop >/dev/null 2>&1; fi
      rm -rf -- "$resolved"
    else
      echo "Refusing cleanup outside the isolated temporary directory" >&2
    fi
  fi
  exit "$status"
}
trap cleanup EXIT

"$pg_bin/initdb" -D "$data" -U postgres -A trust --no-locale >"$cluster_root/initdb.log"
"$pg_bin/pg_ctl" -D "$data" -l "$cluster_root/postgres.log" -o "-h 127.0.0.1 -p $port" -w start
export FOCLI_ISOLATED_PG_DIR="$cluster_root"
export FOCLI_ISOLATED_PG_PORT="$port"

node scripts/bootstrap-isolated-postgres.mjs
node scripts/test-validated-focus-upgrade.mjs
node node_modules/vitest/vitest.mjs run src/test/validated-focus-database.test.ts
node node_modules/vitest/vitest.mjs run

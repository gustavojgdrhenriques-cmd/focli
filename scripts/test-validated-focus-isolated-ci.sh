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
port=55439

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
if ! "$pg_bin/pg_ctl" -D "$data" -l "$cluster_root/postgres.log" -o "-h 127.0.0.1 -p $port -k $cluster_root" -w start; then
  # This fresh cluster has no user data; retain its startup diagnostics in CI.
  tail -n 40 "$cluster_root/postgres.log" >&2
  exit 1
fi
export FOCLI_ISOLATED_PG_DIR="$cluster_root"
export FOCLI_ISOLATED_PG_PORT="$port"
export FOCLI_ISOLATED_PG_SOCKET="$cluster_root"

# The repository's Linux test guard only enables database tests for a socket
# rooted at /tmp/focli-premium-tests.* on port 55439.
[[ $cluster_root == /tmp/focli-premium-tests.* ]] || { echo "Isolated test guard would skip PostgreSQL tests" >&2; exit 1; }

node scripts/bootstrap-isolated-postgres.mjs
"$pg_bin/psql" -X -v ON_ERROR_STOP=1 -h "$cluster_root" -p "$port" -U postgres -d focli_premium_test -f scripts/check-cakto-memberships.sql
node scripts/test-validated-focus-upgrade.mjs
# Run once so database suites cannot interfere with a second invocation on the
# same cluster. Count those suites separately from this one full-suite report.
set +e
node node_modules/vitest/vitest.mjs run --reporter=json --outputFile="$cluster_root/full-results.json"
vitest_status=$?
set -e
node -e '
const r=require(process.argv[1]);
const db=r.testResults.filter(t=>/-database\.test\.ts$/.test(t.name)).flatMap(t=>t.assertionResults);
const dbPassed=db.filter(t=>t.status==="passed").length;
console.log(`PostgreSQL tests: ${dbPassed} passed, ${db.length-dbPassed} not passed`);
console.log(`Full suite: ${r.numPassedTests} passed, ${r.numPendingTests} skipped, ${r.numFailedTests} failed`);
for(const suite of r.testResults.filter(t=>t.status==="failed"))
  for(const t of suite.assertionResults.filter(t=>t.status==="failed"))
    console.error(`Failed: ${suite.name}: ${t.fullName}: ${(t.failureMessages[0]??"").slice(0,3000)}`);
if(dbPassed!==110||db.length!==110||r.numPassedTests!==r.numTotalTests||r.numPendingTests!==0||r.numFailedTests!==0)
  process.exitCode=1;
' "$cluster_root/full-results.json"
test "$vitest_status" -eq 0

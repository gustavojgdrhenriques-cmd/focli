#!/usr/bin/env python3
"""Isolated PostgreSQL checks for drizzle/migrations/0017_missoes_por_questoes.sql.

Scenarios: fresh, partial (DDL before the first function, then the whole file),
applied twice, quote-aware semicolon split, and a blind semicolon split.
Never connects to a hosted database.
"""

import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "drizzle" / "migrations"
SQL_0017 = (ROOT / "scripts" / "0017_missoes_por_questoes_compatible.sql").read_text()
CHECK = (MIGRATIONS / "0017_check.sql").read_text()
PG_BIN = Path("/usr/lib/postgresql/16/bin")
ALICE = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
BOB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
OLD_REQUEST = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"

STUBS = """
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb DEFAULT '{}'::jsonb);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
GRANT USAGE ON SCHEMA auth, public TO authenticated, service_role, anon;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated, service_role;
"""


def split_sql(sql, respect_quotes):
    parts = []
    buf = []
    in_quote = False
    i = 0
    while i < len(sql):
        char = sql[i]
        if respect_quotes and char == "'":
            if in_quote and i + 1 < len(sql) and sql[i + 1] == "'":
                buf.append("''")
                i += 2
                continue
            in_quote = not in_quote
            buf.append(char)
        elif char == ";" and not in_quote:
            statement = "".join(buf).strip()
            if statement and not comment_only(statement):
                parts.append(statement)
            buf = []
        else:
            buf.append(char)
        i += 1
    tail = "".join(buf).strip()
    if tail and not comment_only(tail):
        parts.append(tail)
    return parts


def comment_only(statement):
    kept = []
    for line in statement.splitlines():
        stripped = line.strip()
        if stripped.startswith("--"):
            continue
        kept.append(line)
    return not "".join(kept).strip()


def psql(socket, database, sql, expect_error=False, tuples=False):
    command = [
            str(PG_BIN / "psql"),
            "-X",
            "-v",
            "ON_ERROR_STOP=1",
            "-h",
            socket,
            "-p",
            "55439",
            "-U",
            "postgres",
            "-d",
            database,
            "-v",
            "VERBOSITY=terse",
        ]
    if tuples:
        command[1:1] = ["-t", "-A"]
    result = subprocess.run(
        command,
        input=sql,
        text=True,
        capture_output=True,
    )
    if expect_error:
        if result.returncode == 0:
            raise SystemExit(f"expected SQL failure in {database}:\n{sql[:240]}")
        return result.stderr.strip()
    if result.returncode != 0:
        raise SystemExit(f"psql {database} failed:\n{result.stderr}\nSQL:\n{sql[:800]}")
    return result.stdout


def createdb(socket, name, template=None):
    sql = f'CREATE DATABASE "{name}"'
    if template:
        sql += f' TEMPLATE "{template}"'
    psql(socket, "postgres", sql + ";")


def apply_files(socket, database, files):
    for path in files:
        psql(socket, database, path.read_text())


def base_migrations():
    return sorted(
        path
        for path in MIGRATIONS.glob("*.sql")
        if path.name[:4] < "0017" or path.name.startswith("0016")
    )


ASSERTIONS = f"""
INSERT INTO auth.users(id, email) VALUES
  ('{ALICE}', 'alice@example.invalid'),
  ('{BOB}', 'bob@example.invalid')
ON CONFLICT DO NOTHING;
INSERT INTO enem_internal.question_catalog(id, answer_index, explanation)
SELECT 'q' || n, 0, '[]'::jsonb FROM generate_series(1, 8) AS n;
INSERT INTO public.focus_sessions(user_id, minutes) VALUES ('{ALICE}', 5);
INSERT INTO public.mission_completions(user_id, mission_key, day)
VALUES ('{ALICE}', 'comece', DATE '2020-01-01');

INSERT INTO public.enem_attempts(user_id, request_id, question_id, selected, answer_index, answered_at)
SELECT '{ALICE}', ('10000000-0000-4000-8000-00000000000' || n::text)::uuid, 'q' || n::text, 0, 1, clock_timestamp()
FROM generate_series(1, 6) AS n;

DO $$
DECLARE v_xp integer; v_points integer; v_sixth integer;
BEGIN
  SELECT coalesce(sum(xp), 0) INTO v_xp FROM public.question_xp_awards
    WHERE user_id = '{ALICE}' AND day = (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
  SELECT coalesce(sum(points), 0) INTO v_points FROM public.question_competitive_events
    WHERE user_id = '{ALICE}' AND day = (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::date;
  SELECT xp INTO v_sixth FROM public.question_xp_awards
    WHERE user_id = '{ALICE}' AND question_id = 'q6';
  IF v_xp <> 10 THEN RAISE EXCEPTION 'daily cap is not 10 XP, got %', v_xp; END IF;
  IF v_points <> 5 THEN RAISE EXCEPTION 'arena cap is not 5 points, got %', v_points; END IF;
  IF v_sixth <> 0 THEN RAISE EXCEPTION 'sixth question scored %', v_sixth; END IF;
  IF (SELECT xp FROM public.focus_sessions WHERE user_id = '{ALICE}') <> 20 THEN
    RAISE EXCEPTION 'old focus XP changed';
  END IF;
  IF (SELECT xp FROM public.mission_completions WHERE user_id = '{ALICE}' AND mission_key = 'comece') <> 10 THEN
    RAISE EXCEPTION 'old mission XP changed';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.mission_completions WHERE user_id = '{ALICE}' AND mission_key = 'questao_dia') THEN
    RAISE EXCEPTION 'questao_dia missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.mission_completions WHERE user_id = '{ALICE}' AND mission_key = 'cinco_questoes' AND xp = 25) THEN
    RAISE EXCEPTION 'cinco_questoes missing';
  END IF;
END $$;

INSERT INTO public.enem_attempts(user_id, request_id, question_id, selected, answer_index, answered_at)
VALUES ('{ALICE}', '10000000-0000-4000-8000-000000000099', 'q1', 1, 0, clock_timestamp());
DO $$
BEGIN
  IF (SELECT xp FROM public.question_xp_awards WHERE request_id = '10000000-0000-4000-8000-000000000099') <> 0 THEN
    RAISE EXCEPTION 'repeat question earned XP';
  END IF;
  IF (SELECT count(*) FROM public.question_xp_awards WHERE user_id = '{ALICE}' AND question_id = 'q1') <> 2 THEN
    RAISE EXCEPTION 'repeat attempt was not stored';
  END IF;
END $$;

INSERT INTO public.enem_attempts(user_id, request_id, question_id, selected, answer_index, answered_at)
VALUES ('{ALICE}', '10000000-0000-4000-8000-000000000007', 'q7', 0, 1, timestamptz '2026-12-12 22:00:00-03');
INSERT INTO public.enem_attempts(user_id, request_id, question_id, selected, answer_index, answered_at)
VALUES ('{ALICE}', '10000000-0000-4000-8000-000000000008', 'q8', 0, 1, timestamptz '2026-12-13 00:30:00-03');
DO $$
BEGIN
  IF (SELECT day FROM public.question_xp_awards WHERE request_id = '10000000-0000-4000-8000-000000000007')
       <> DATE '2026-12-12' THEN RAISE EXCEPTION 'Sao Paulo day missed for 22:00'; END IF;
  IF (SELECT day FROM public.question_xp_awards WHERE request_id = '10000000-0000-4000-8000-000000000008')
       <> DATE '2026-12-13' OR
     (SELECT xp FROM public.question_xp_awards WHERE request_id = '10000000-0000-4000-8000-000000000008') <> 2 THEN
    RAISE EXCEPTION 'next Sao Paulo day did not reset the cap';
  END IF;
END $$;
"""

RLS = f"""
BEGIN;
SELECT set_config('request.jwt.claim.sub', '{BOB}', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.question_xp_awards;
  IF n <> 0 THEN RAISE EXCEPTION 'bob can read alice XP'; END IF;
  SELECT count(*) INTO n FROM public.question_competitive_events;
  IF n <> 0 THEN RAISE EXCEPTION 'bob can read alice arena rows'; END IF;
END $$;
COMMIT;

BEGIN;
SELECT set_config('request.jwt.claim.sub', '{ALICE}', true);
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.question_xp_awards) < 1 THEN
    RAISE EXCEPTION 'alice cannot read her XP';
  END IF;
  IF NOT public.claim_question_mission('ciclo') THEN
    RAISE EXCEPTION 'claim did not create ciclo_questoes';
  END IF;
  IF public.claim_question_mission('ciclo') THEN
    RAISE EXCEPTION 'claim was not idempotent';
  END IF;
END $$;
COMMIT;

DO $$
BEGIN
  IF (SELECT xp FROM public.mission_completions
      WHERE user_id = '{ALICE}' AND mission_key = 'ciclo_questoes') <> 15 THEN
    RAISE EXCEPTION 'ciclo_questoes XP is not 15';
  END IF;
END $$;
"""

BOB_CLAIM = f"""
BEGIN;
SELECT set_config('request.jwt.claim.sub', '{BOB}', true);
SET LOCAL ROLE authenticated;
SELECT public.claim_question_mission('ciclo');
COMMIT;
"""

BOB_INSERT = f"""
BEGIN;
SELECT set_config('request.jwt.claim.sub', '{BOB}', true);
SET LOCAL ROLE authenticated;
INSERT INTO public.question_xp_awards(user_id, request_id, question_id, day, xp)
VALUES ('{BOB}', '10000000-0000-4000-8000-0000000000bb', 'q1', CURRENT_DATE, 2);
COMMIT;
"""

DUP = f"""
INSERT INTO public.enem_attempts(user_id, request_id, question_id, selected, answer_index, answered_at)
VALUES ('{ALICE}', '10000000-0000-4000-8000-000000000001', 'q1', 0, 1, clock_timestamp());
"""


def run_behavior(socket, database):
    psql(socket, database, ASSERTIONS)
    error = psql(socket, database, DUP, expect_error=True)
    if "23505" not in error and "duplicate key" not in error.lower():
        raise SystemExit(f"duplicate request was not rejected: {error}")
    psql(socket, database, RLS)
    claim_error = psql(socket, database, BOB_CLAIM, expect_error=True)
    if "22023" not in claim_error and "Verified question required today" not in claim_error:
        raise SystemExit(f"bob claim was not rejected: {claim_error}")
    insert_error = psql(socket, database, BOB_INSERT, expect_error=True)
    if "42501" not in insert_error and "permission denied" not in insert_error.lower():
        raise SystemExit(f"bob insert was not rejected: {insert_error}")
    check = psql(socket, database, CHECK)
    if "f" in check.splitlines()[-1].split("|"):
        # header plus row. Fail if any column is false. psql aligned output uses f/t.
        row = [line for line in check.splitlines() if line.strip() and not line.startswith("-") and "question_xp" not in line]
        # unaligned is safer
    unaligned = psql(socket, database, "\\pset format unaligned\n" + CHECK)
    data_line = [line for line in unaligned.splitlines() if line.startswith("t|") or line.startswith("f|")]
    if not data_line or not data_line[-1].startswith("t|") or "|f" in data_line[-1] or data_line[-1].endswith("|f"):
        raise SystemExit(f"check query is not all true:\n{unaligned}")
    print(f"  check: {data_line[-1]}")


def main():
    work = Path(tempfile.mkdtemp(prefix="focli-premium-tests."))
    socket = str(work)
    env = os.environ.copy()
    env["PATH"] = f"{PG_BIN}:{env.get('PATH', '')}"
    subprocess.run([str(PG_BIN / "initdb"), "-D", str(work / "data"), "--auth=trust", "--no-locale", "-U", "postgres"], check=True, stdout=subprocess.DEVNULL)
    subprocess.run(
        [str(PG_BIN / "pg_ctl"), "-D", str(work / "data"), "-l", str(work / "postgres.log"), "-o", f"-k {socket} -h '' -p 55439", "-w", "start"],
        check=True,
        stdout=subprocess.DEVNULL,
    )
    try:
        createdb(socket, "base")
        psql(socket, "base", STUBS)
        apply_files(socket, "base", base_migrations())
        print("base migrations applied")

        createdb(socket, "fresh", "base")
        psql(socket, "fresh", SQL_0017)
        print("fresh: applied once")
        run_behavior(socket, "fresh")
        before = psql(socket, "fresh", "SELECT coalesce(sum(xp),0) FROM public.question_xp_awards;", tuples=True).strip()
        psql(socket, "fresh", SQL_0017)
        after = psql(socket, "fresh", "SELECT coalesce(sum(xp),0) FROM public.question_xp_awards;", tuples=True).strip()
        triggers = psql(socket, "fresh", "SELECT count(*) FROM pg_trigger WHERE tgname = 'reward_question_attempt' AND NOT tgisinternal;", tuples=True).strip()
        if before != after:
            raise SystemExit(f"second apply changed XP\n{before}\n{after}")
        if triggers != "1":
            raise SystemExit(f"trigger count after second apply: {triggers}")
        print("twice: second apply kept XP and one trigger")

        createdb(socket, "partial", "base")
        statements = split_sql(SQL_0017, True)
        first_fn = next(i for i, statement in enumerate(statements) if statement.lstrip().upper().startswith("CREATE OR REPLACE FUNCTION") or statement.lstrip().upper().startswith("CREATE FUNCTION"))
        for statement in statements[:first_fn]:
            psql(socket, "partial", statement + ";")
        psql(
            socket,
            "partial",
            f"""
            INSERT INTO auth.users(id, email) VALUES ('{ALICE}', 'alice@example.invalid');
            INSERT INTO enem_internal.question_catalog(id, answer_index, explanation) VALUES ('q-old', 0, '[]'::jsonb);
            INSERT INTO public.enem_attempts(user_id, request_id, question_id, selected, answer_index, answered_at)
            VALUES ('{ALICE}', '{OLD_REQUEST}', 'q-old', 0, 1, clock_timestamp());
            """,
        )
        psql(socket, "partial", SQL_0017)
        leftover = psql(socket, "partial", f"SELECT count(*) FROM public.question_xp_awards WHERE request_id = '{OLD_REQUEST}';", tuples=True).strip()
        if leftover != "0":
            raise SystemExit(f"old attempt was backfilled: {leftover}")
        print("partial: pre-trigger attempt was not backfilled")
        run_behavior(socket, "partial")

        createdb(socket, "draft", "base")
        psql(
            socket,
            "draft",
            f"""
            INSERT INTO auth.users(id, email) VALUES ('{ALICE}', 'alice@example.invalid');
            CREATE TABLE public.question_xp_awards (
              user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
              request_id uuid NOT NULL,
              question_id text NOT NULL,
              day date NOT NULL,
              xp integer NOT NULL CHECK (xp BETWEEN 0 AND 10),
              created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
              PRIMARY KEY (user_id, request_id),
              FOREIGN KEY (user_id, request_id) REFERENCES public.enem_attempts(user_id, request_id) ON DELETE CASCADE
            );
            ALTER TABLE public.question_xp_awards ENABLE ROW LEVEL SECURITY;
            CREATE POLICY question_xp_awards_owner_read ON public.question_xp_awards
              FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
            """,
        )
        psql(socket, "draft", SQL_0017)
        print("draft-shaped table: full file applied on top")
        run_behavior(socket, "draft")

        createdb(socket, "split", "base")
        for index, statement in enumerate(statements, start=1):
            psql(socket, "split", statement + ";")
        print(f"quote-aware split: {len(statements)} statements")
        run_behavior(socket, "split")

        createdb(socket, "blind", "base")
        blind = split_sql(SQL_0017, False)
        blind_error = None
        for statement in blind:
            result = subprocess.run(
                [str(PG_BIN / "psql"), "-X", "-v", "ON_ERROR_STOP=1", "-h", socket, "-p", "55439", "-U", "postgres", "-d", "blind"],
                input=statement + ";",
                text=True,
                capture_output=True,
            )
            if result.returncode != 0:
                blind_error = result.stderr.strip().splitlines()[0]
                break
        if blind_error is None:
            raise SystemExit("blind semicolon split unexpectedly succeeded")
        print(f"blind split: failed as expected: {blind_error}")
        print("ALL 0017 ISOLATED SCENARIOS PASSED")
    finally:
        subprocess.run([str(PG_BIN / "pg_ctl"), "-D", str(work / "data"), "-m", "immediate", "stop"], stdout=subprocess.DEVNULL)
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(error, file=sys.stderr)
        raise

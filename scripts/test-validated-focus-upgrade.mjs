import postgres from "postgres";
import path from "node:path";
import os from "node:os";
import { readFile, readdir } from "node:fs/promises";

const directory = process.env.FOCLI_ISOLATED_PG_DIR;
const port = Number(process.env.FOCLI_ISOLATED_PG_PORT);
if (!directory || path.dirname(path.resolve(directory)) !== path.resolve(os.tmpdir()) ||
    !/^focli-premium-tests\.[a-z0-9-]+$/i.test(path.basename(directory)) ||
    !Number.isInteger(port) || port <= 1024 || port >= 65536) {
  throw new Error("Refusing non-isolated upgrade test");
}
const options = { host: "127.0.0.1", port, username: "postgres", prepare: false };
const admin = postgres({ ...options, database: "postgres" });
try {
  const [identity] = await admin`select current_setting('data_directory') as directory, host(inet_server_addr()) as address`;
  if (identity?.address !== "127.0.0.1" || path.resolve(identity.directory) !== path.resolve(directory, "data"))
    throw new Error("Unexpected PostgreSQL server");
  await admin.unsafe("CREATE DATABASE focli_focus_upgrade_test");
} finally { await admin.end(); }

const db = postgres({ ...options, database: "focli_focus_upgrade_test" });
try {
  await db.unsafe(`CREATE SCHEMA auth;
    CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}'::jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth,public TO authenticated,service_role,anon;
    GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated,service_role;`);
  for (const file of (await readdir("drizzle/migrations")).filter((f) => /^000[0-5]_.*\.sql$/.test(f)).sort())
    await db.unsafe(await readFile(path.join("drizzle/migrations", file), "utf8"));
  const legacyUser = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  await db`insert into auth.users(id,email) values (${legacyUser}, 'legacy@example.invalid')`;
  await db`insert into public.focus_sessions(user_id,minutes,xp) values (${legacyUser},25,20)`;
  await db`insert into public.mission_completions(user_id,mission_key,day,xp)
    values (${legacyUser},'comece',current_date,10)`;
  await db.unsafe(await readFile("drizzle/migrations/0007_validated_focus.sql", "utf8"));
  const [result] = await db`select
    (select count(*) from public.focus_sessions where user_id=${legacyUser}) as sessions,
    (select count(*) from public.mission_completions where user_id=${legacyUser}) as missions,
    (select count(*) from public.focus_competitive_events where user_id=${legacyUser}) as competitive_events,
    (select daily_limit_minutes from public.validated_focus_config where id=true) as cap`;
  if (Number(result.sessions) !== 1 || Number(result.missions) !== 1 ||
      Number(result.competitive_events) !== 0 || result.cap !== 240)
    throw new Error("Legacy upgrade did not preserve expected data and competitive isolation");
  console.log("Legacy upgrade passed: 1 session, 1 mission, 0 imported events, 240-minute cap");
} finally { await db.end(); }

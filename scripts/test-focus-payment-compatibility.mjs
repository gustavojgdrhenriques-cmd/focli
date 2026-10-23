import postgres from "postgres";
import path from "node:path";
import os from "node:os";
import { readFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const directory = process.env.FOCLI_ISOLATED_PG_DIR;
const port = Number(process.env.FOCLI_ISOLATED_PG_PORT);
const paymentRef = process.env.FOCLI_PAYMENT_MIGRATION_REF;
if (!directory || path.dirname(path.resolve(directory)) !== path.resolve(os.tmpdir()) ||
    !/^focli-premium-tests\.[a-z0-9-]+$/i.test(path.basename(directory)) ||
    !Number.isInteger(port) || port <= 1024 || port >= 65536 ||
    !/^[a-f0-9]{40}$/.test(paymentRef ?? ""))
  throw new Error("Refusing non-isolated compatibility test or unpinned payment ref");

const paymentSql = execFileSync("git", ["show", `${paymentRef}:drizzle/migrations/0006_checkout_provider_intent.sql`], { encoding: "utf8" });
const paymentJournal = JSON.parse(execFileSync("git", ["show", `${paymentRef}:drizzle/migrations/meta/_journal.json`], { encoding: "utf8" }));
const arenaJournal = JSON.parse(await readFile("drizzle/migrations/meta/_journal.json", "utf8"));
const combined = [...paymentJournal.entries, arenaJournal.entries.at(-1)];
if (combined.length !== 8 || combined.some((entry, index) => entry.idx !== (index === 7 ? 6 : index)) ||
    combined[6].tag !== "0006_checkout_provider_intent" || combined[7].tag !== "0007_validated_focus")
  throw new Error("Unexpected migration journal sources");
combined[7] = { ...combined[7], idx: 7 };
if (new Set(combined.map((entry) => entry.tag)).size !== combined.length ||
    combined.some((entry, index) => entry.idx !== index))
  throw new Error("Combined migration journal is not sequential and unique");

const options = { host: "127.0.0.1", port, username: "postgres", prepare: false };
const admin = postgres({ ...options, database: "postgres" });
try {
  const [identity] = await admin`select current_setting('data_directory') as directory, host(inet_server_addr()) as address`;
  if (identity?.address !== "127.0.0.1" || path.resolve(identity.directory) !== path.resolve(directory, "data"))
    throw new Error("Unexpected PostgreSQL server");
} finally { await admin.end(); }

const base = (await readdir("drizzle/migrations")).filter((file) => /^000[0-5]_.*\.sql$/.test(file)).sort();
const focusSql = await readFile("drizzle/migrations/0007_validated_focus.sql", "utf8");
const legacyUser = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
for (const scenario of ["a", "b", "c", "d"]) {
  const name = `focli_focus_scenario_${scenario}`;
  const adminDb = postgres({ ...options, database: "postgres" });
  try { await adminDb.unsafe(`CREATE DATABASE ${name}`); } finally { await adminDb.end(); }
  const db = postgres({ ...options, database: name });
  try {
    await db.unsafe(`CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}'::jsonb);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth,public TO authenticated,service_role,anon;
      GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated,service_role;`);
    for (const file of base)
      await db.unsafe(await readFile(path.join("drizzle/migrations", file), "utf8"));
    if (scenario === "d") {
      await db`insert into auth.users(id,email) values (${legacyUser}, 'compat@example.invalid')`;
      await db`insert into public.focus_sessions(user_id,minutes,xp) values (${legacyUser},25,20)`;
      await db`insert into public.mission_completions(user_id,mission_key,day,xp)
        values (${legacyUser},'comece',current_date,10)`;
      await db`insert into public.checkout_attempts(user_id,environment,price_id,return_url,stripe_customer_id,stripe_price_id,stripe_session_id)
        values (${legacyUser},'sandbox','premium_monthly','https://example.invalid/return','cus_synthetic','price_synthetic','cs_synthetic')`;
    }
    if (scenario !== "a") await db.unsafe(paymentSql);
    await db.unsafe(focusSql);
    const [state] = await db`select
      to_regclass('public.validated_focus_attempts') is not null as focus_table,
      to_regclass('public.focus_competitive_events') is not null as focus_events,
      to_regprocedure('public.manage_validated_focus(text,uuid,integer,integer)') is not null as focus_rpc,
      to_regprocedure('public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text)') is not null as checkout_rpc,
      (select count(*) from public.focus_sessions where user_id=${legacyUser}) as sessions,
      (select count(*) from public.mission_completions where user_id=${legacyUser}) as missions,
      (select count(*) from public.checkout_attempts where user_id=${legacyUser} and stripe_session_id='cs_synthetic') as checkout,
      (select count(*) from public.focus_competitive_events where user_id=${legacyUser}) as imported_events`;
    if (!state.focus_table || !state.focus_events || !state.focus_rpc || !state.checkout_rpc ||
        Number(state.imported_events) !== 0 ||
        (scenario === "d" &&
          (Number(state.sessions) !== 1 || Number(state.missions) !== 1 || Number(state.checkout) !== 1)))
      throw new Error(`Migration scenario ${scenario} failed integrity checks`);
    if (scenario !== "a") {
      const [columns] = await db`select count(*) as count from information_schema.columns
        where table_schema='public' and table_name='checkout_attempts'
          and column_name in ('provider_operation','provider_state','provider_target')`;
      if (Number(columns.count) !== 3) throw new Error(`Payment columns missing in ${scenario}`);
    }
    console.log(`Migration scenario ${scenario.toUpperCase()} passed`);
  } finally { await db.end(); }
}
console.log("Combined journal proposal passed: 0006 idx 6, 0007 idx 7, no duplicate tags");

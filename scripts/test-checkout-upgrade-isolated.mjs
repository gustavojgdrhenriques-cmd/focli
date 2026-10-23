// Synthetic upgrade probe: NEW guarded local database, never hosted credentials.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import postgres from "postgres";
import { readMigrationFiles } from "drizzle-orm/migrator";

const directory = process.env.FOCLI_ISOLATED_PG_DIR;
const port = Number(process.env.FOCLI_ISOLATED_PG_PORT);
if (
  !directory ||
  path.dirname(path.resolve(directory)) !== path.resolve(os.tmpdir()) ||
  !/^focli-premium-tests\.[a-z0-9-]+$/i.test(path.basename(directory)) ||
  !Number.isInteger(port) ||
  port <= 1024 ||
  port >= 65536
)
  throw new Error("Refusing non-isolated upgrade probe");
const options = {
  host: "127.0.0.1",
  port,
  username: "postgres",
  prepare: false,
  max: 8,
  connect_timeout: 10,
};
const admin = postgres({ ...options, database: "postgres" });
try {
  const [identity] =
    await admin`select current_setting('data_directory') as directory,host(inet_server_addr()) as address`;
  assert.equal(identity?.address, "127.0.0.1");
  assert.equal(path.resolve(identity.directory), path.resolve(directory, "data"));
  // Never adopt or reset an existing database.
  await admin.unsafe("CREATE DATABASE focli_premium_test");
} finally {
  await admin.end();
}
const db = postgres({ ...options, database: "focli_premium_test" });
const cases = [];
try {
  await db.unsafe(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
    CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}'::jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth,public TO authenticated,service_role,anon;
    GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated,service_role;`);
  const files = (await readdir("drizzle/migrations"))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const discovered = readMigrationFiles({ migrationsFolder: "drizzle/migrations" });
  const sources = await Promise.all(
    files.map((name) => readFile(path.join("drizzle/migrations", name))),
  );
  assert.equal(files.at(-1), "0006_checkout_provider_intent.sql");
  assert.equal(files.length, 7);
  assert.deepEqual(
    discovered.map((m) => m.hash),
    sources.map((s) => createHash("sha256").update(s).digest("hex")),
  );
  cases.push("Drizzle discovers the same ordered seven migrations as the SQL bootstrap");
  for (let i = 0; i < sources.length - 1; i += 1) {
    await db.unsafe(sources[i].toString("utf8"));
    console.log("Applied isolated migration: " + files[i]);
  }
  const users = [randomUUID(), randomUUID(), randomUUID()];
  for (const [index, user] of users.entries()) {
    const email = "legacy-" + index + "@example.invalid";
    await db`insert into auth.users(id,email) values (${user},${email})`;
    await db`insert into public.checkout_attempts
      (user_id,environment,price_id,return_url,customer_email,stripe_customer_id,stripe_price_id,stripe_session_id,started_at)
      values (${user},${index === 2 ? "live" : "sandbox"},'premium_monthly','https://app.example.invalid/premium',
      ${index === 2 ? null : "original@example.invalid"},${index === 0 ? null : "synthetic_legacy_customer"},
      ${index === 0 ? null : "synthetic_legacy_price"},${index === 1 ? "synthetic_legacy_session" : null},
      now()-interval '1 hour')`;
  }
  const before = await db`select * from public.checkout_attempts order by user_id`;
  const originalColumns = Object.keys(before[0]);
  await db.begin(async (sql) => {
    await sql.unsafe(sources.at(-1).toString("utf8"));
  });
  console.log("Applied isolated migration: " + files.at(-1));
  const after = await db`select * from public.checkout_attempts order by user_id`;
  assert.deepEqual(
    after.map((row) => Object.fromEntries(originalColumns.map((key) => [key, row[key]]))),
    before.map((row) => Object.fromEntries(Object.entries(row))),
  );
  assert.ok(
    after.every(
      (row) =>
        row.provider_operation === null &&
        row.provider_state === null &&
        row.provider_target === null,
    ),
  );
  cases.push(
    "Upgrade preserves every original column in three synthetic legacy rows and initializes only intent fields",
  );

  const [security] = await db`select
    (select relrowsecurity from pg_class where oid='public.checkout_attempts'::regclass) as rls,
    has_function_privilege('anon','public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text)','EXECUTE') as anonymous,
    has_function_privilege('authenticated','public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text)','EXECUTE') as authenticated,
    has_function_privilege('service_role','public.manage_checkout_attempt(uuid,text,text,text,text,uuid,uuid,text,text,text)','EXECUTE') as service`;
  assert.deepEqual(security, { rls: true, anonymous: false, authenticated: false, service: true });
  cases.push("Upgrade retains RLS and privileged-only RPC execution");

  await db`insert into public.premium_access_config(environment) values ('sandbox') on conflict(id) do update set environment='sandbox'`;
  const service = (action) =>
    db.begin(async (sql) => {
      await sql`set local role service_role`;
      return action(sql);
    });
  const claim = () =>
    service(
      async (sql) =>
        (
          await sql`select public.manage_checkout_attempt(${users[0]},'claim','premium_monthly','https://app.example.invalid/premium') as result`
        )[0].result,
    );
  const a = await claim();
  await service(
    (sql) =>
      sql`select public.manage_checkout_attempt(${users[0]},'begin_customer',NULL,NULL,NULL,${a.attempt_id},${a.lease_token})`,
  );
  await db`update public.checkout_attempts set lease_until=now()-interval '1 second' where user_id=${users[0]}`;
  assert.deepEqual(
    await Promise.all([claim(), claim(), claim(), claim()]),
    Array(4).fill({ busy: true, reconciliation_required: true }),
  );
  const untouched =
    await db`select * from public.checkout_attempts where user_id <> ${users[0]} order by user_id`;
  assert.deepEqual(
    untouched.map((r) => Object.fromEntries(Object.entries(r))),
    after.filter((r) => r.user_id !== users[0]).map((r) => Object.fromEntries(Object.entries(r))),
  );
  cases.push(
    "Upgraded RPC pins a legacy attempt after TTL and leaves other user/environment rows intact",
  );

  const result = await service(
    async (sql) =>
      (
        await sql`select public.manage_checkout_attempt(${users[0]},'save',NULL,NULL,NULL,${a.attempt_id},${a.lease_token},'synthetic_confirmed_customer') as result`
      )[0].result,
  );
  assert.equal(result.stripe_customer_id, "synthetic_confirmed_customer");
  assert.equal(result.customer_email, "original@example.invalid");
  assert.equal(result.provider_operation, null);
  assert.equal(result.provider_state, null);
  assert.equal(result.provider_target, null);
  cases.push(
    "Confirmed owner saves the ID and clears intent atomically after TTL without changing original email",
  );
  console.log(
    "UPGRADE_PROBE " +
      JSON.stringify({
        passed: cases.length,
        failed: 0,
        skipped: 0,
        syntheticRows: 3,
        cases,
        migrationSHA256: discovered.at(-1).hash,
      }),
  );
} finally {
  await db.end();
}

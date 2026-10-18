import postgres from "postgres";
import path from "node:path";
import os from "node:os";
import { readFile, readdir } from "node:fs/promises";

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
  throw new Error("Refusing non-isolated bootstrap");
const options = {
  host: "127.0.0.1",
  port,
  username: "postgres",
  max: 1,
  prepare: false,
  connect_timeout: 10,
};
const admin = postgres({ ...options, database: "postgres" });
try {
  const [identity] =
    await admin`select current_setting('data_directory') as directory, host(inet_server_addr()) as address`;
  if (
    identity?.address !== "127.0.0.1" ||
    path.resolve(identity.directory) !== path.resolve(directory, "data")
  )
    throw new Error("Unexpected PostgreSQL server");
  await admin.unsafe("CREATE DATABASE focli_premium_test");
} finally {
  await admin.end();
}
const db = postgres({ ...options, database: "focli_premium_test" });
try {
  await db.unsafe(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
    CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,raw_user_meta_data jsonb DEFAULT '{}'::jsonb);
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    GRANT USAGE ON SCHEMA auth,public TO authenticated,service_role,anon;
    GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated,service_role;`);
  for (const file of (await readdir("drizzle/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await db.unsafe(await readFile(path.join("drizzle/migrations", file), "utf8"));
    console.log(`Applied isolated migration: ${file}`);
  }
} finally {
  await db.end();
}

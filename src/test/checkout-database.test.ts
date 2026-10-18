// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { isolatedPgEnabled, isolatedPgOptions, assertIsolatedPostgres } from "./isolated-postgres";
const user = "77777777-7777-4777-8777-777777777777";
describe.skipIf(!isolatedPgEnabled)(
  "checkout reservations on an ephemeral PostgreSQL database",
  () => {
    const db = postgres({ ...isolatedPgOptions, max: 4 });
    beforeAll(async () => {
      await assertIsolatedPostgres(db);
      await db`insert into auth.users(id,email) values (${user},'checkout@example.invalid')`;
      await db`insert into public.premium_access_config(environment) values ('sandbox') on conflict (id) do update set environment='sandbox'`;
    });
    afterAll(async () => {
      await db.end();
    });
    const service = async <T>(action: (sql: postgres.TransactionSql) => Promise<T>) =>
      db.begin(async (sql) => {
        await sql`set local role service_role`;
        return action(sql);
      }) as Promise<T>;
    const claim = () =>
      service(
        async (sql) =>
          (
            await sql`select public.manage_checkout_attempt(${user},'claim','premium_monthly','https://focli.com.br/premium?checkout=ok') as result`
          )[0]?.["result"],
      );
    it("denies direct table reads and RPC execution to anon and authenticated", async () => {
      for (const role of ["anon", "authenticated"]) {
        await expect(
          db.begin(async (sql) => {
            await sql.unsafe(`set local role ${role}`);
            await sql`select * from public.checkout_attempts`;
          }),
        ).rejects.toMatchObject({ code: "42501" });
        await expect(
          db.begin(async (sql) => {
            await sql.unsafe(`set local role ${role}`);
            await sql`select public.manage_checkout_attempt(${user},'claim','premium_monthly','https://focli.com.br/premium')`;
          }),
        ).rejects.toMatchObject({ code: "42501" });
      }
    });
    it("grants only one lease across concurrent independent connections", async () => {
      const results = await Promise.all([claim(), claim(), claim(), claim()]);
      expect(results.filter((r) => r.busy)).toHaveLength(3);
      expect(results.filter((r) => r.attempt_id)).toHaveLength(1);
      expect(results.find((r) => r.attempt_id)).toMatchObject({
        environment: "sandbox",
        user_id: user,
      });
    });
    it("retains the attempt and fences stale workers after lease expiry", async () => {
      const previous = (await db`select * from public.checkout_attempts where user_id=${user}`)[0]!;
      await db`update public.checkout_attempts set lease_until=now()-interval '1 second' where user_id=${user}`;
      const next = await claim();
      expect(next.attempt_id).toBe(previous["attempt_id"]);
      expect(next.lease_token).not.toBe(previous["lease_token"]);
      for (const action of ["save", "release", "rotate"]) {
        await expect(
          service(
            async (sql) =>
              sql`select public.manage_checkout_attempt(${user},${action},'premium_yearly','https://focli.com.br/premium',NULL,${previous["attempt_id"]},${previous["lease_token"]})`,
          ),
        ).rejects.toMatchObject({ code: "40001" });
      }
      await service(
        async (sql) =>
          sql`select public.manage_checkout_attempt(${user},'release',NULL,NULL,NULL,${next.attempt_id},${next.lease_token})`,
      );
    });
    it("does not allow rotating an unresolved attempt and preserves provider IDs across restart", async () => {
      const attempt = await claim();
      await expect(
        service(
          async (sql) =>
            sql`select public.manage_checkout_attempt(${user},'rotate','premium_yearly','https://focli.com.br/premium',NULL,${attempt.attempt_id},${attempt.lease_token})`,
        ),
      ).rejects.toThrow("Unresolved");
      await service(
        async (sql) =>
          sql`select public.manage_checkout_attempt(${user},'save',NULL,NULL,NULL,${attempt.attempt_id},${attempt.lease_token},'synthetic_customer','synthetic_price','synthetic_session')`,
      );
      await service(
        async (sql) =>
          sql`select public.manage_checkout_attempt(${user},'release',NULL,NULL,NULL,${attempt.attempt_id},${attempt.lease_token})`,
      );
      const recovered = await claim();
      expect(recovered).toMatchObject({
        attempt_id: attempt.attempt_id,
        stripe_customer_id: "synthetic_customer",
        stripe_session_id: "synthetic_session",
      });
      const rotated = await service(
        async (sql) =>
          (
            await sql`select public.manage_checkout_attempt(${user},'rotate','premium_yearly','https://focli.com.br/premium?checkout=ok',NULL,${recovered.attempt_id},${recovered.lease_token}) as result`
          )[0]?.["result"],
      );
      expect(rotated.attempt_id).not.toBe(recovered.attempt_id);
      expect(rotated).toMatchObject({
        price_id: "premium_yearly",
        stripe_customer_id: "synthetic_customer",
        stripe_session_id: null,
        stripe_price_id: null,
      });
    });
  },
);

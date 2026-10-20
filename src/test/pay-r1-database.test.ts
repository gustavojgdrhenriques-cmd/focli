// @vitest-environment node
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { assertIsolatedPostgres, isolatedPgEnabled, isolatedPgOptions } from "./isolated-postgres";
import {
  checkoutReservations,
  type AttemptInput,
  type CheckoutAttempt,
} from "@/lib/checkout-reservation.server";
import { prepareCheckout } from "@/lib/checkout.server";
import { outcome, payHarness } from "./helpers/pay-r1-harness";

const mock = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { rpc: (...args: unknown[]) => mock.rpc(...args) },
}));

describe.skipIf(!isolatedPgEnabled)(
  "PAY-R1 real PostgreSQL coordination with a synthetic provider",
  () => {
    const db = postgres({ ...isolatedPgOptions, max: 8 });
    let input: AttemptInput;
    let dropCommittedSave: "customer" | "checkout" | null;
    const service = <T>(action: (sql: postgres.TransactionSql) => Promise<T>) =>
      db.begin(async (sql) => {
        await sql`set local role service_role`;
        return action(sql);
      });
    const rpc = async (args: Record<string, string | null | undefined>) =>
      service(
        async (sql) =>
          (
            await sql`select public.manage_checkout_attempt(
      ${args["p_user_id"] ?? null}::uuid,${args["p_action"] ?? null}::text,${args["p_price_id"] ?? null}::text,
      ${args["p_return_url"] ?? null}::text,${args["p_email"] ?? null}::text,${args["p_attempt_id"] ?? null}::uuid,
      ${args["p_lease_token"] ?? null}::uuid,${args["p_customer_id"] ?? null}::text,${args["p_stripe_price_id"] ?? null}::text,
      ${args["p_session_id"] ?? null}::text) as result`
          )[0]?.["result"],
      );
    const identity = (a: CheckoutAttempt, action: string) => ({
      p_action: action,
      p_user_id: a.user_id,
      p_attempt_id: a.attempt_id,
      p_lease_token: a.lease_token,
    });
    const current = async () =>
      (
        await db`select * from public.checkout_attempts where user_id=${input.userId} and environment='sandbox'`
      )[0]!;
    const expireLease = async () => {
      await db`update public.checkout_attempts set lease_until=now()-interval '1 second' where user_id=${input.userId} and environment='sandbox'`;
    };
    const ready = async () => {
      const a = (await checkoutReservations.claim(input))!;
      return checkoutReservations.save(a, {
        customerId: "synthetic_customer",
        priceId: "synthetic_price",
      });
    };
    beforeAll(async () => {
      await assertIsolatedPostgres(db);
    });
    beforeEach(async () => {
      dropCommittedSave = null;
      input = {
        userId: crypto.randomUUID(),
        priceId: "premium_monthly",
        returnUrl: "https://app.example.invalid/premium?checkout=ok",
        email: "original@example.invalid",
      };
      await db`insert into auth.users(id,email) values (${input.userId},'pay-r1@example.invalid')`;
      await db`insert into public.premium_access_config(environment) values ('sandbox') on conflict(id) do update set environment='sandbox'`;
      // Only the PostgREST transport is replaced. Every wrapper call executes the
      // versioned function on real PG under service_role, never the superuser role.
      mock.rpc
        .mockReset()
        .mockImplementation(async (_name: string, args: Record<string, string | null>) => {
          try {
            const data = await rpc(args);
            if (
              args["p_action"] === "save" &&
              ((dropCommittedSave === "customer" && args["p_customer_id"]) ||
                (dropCommittedSave === "checkout" && args["p_session_id"]))
            ) {
              dropCommittedSave = null;
              return { data: null, error: new Error("synthetic response lost after SQL commit") };
            }
            return { data, error: null };
          } catch (error) {
            return { data: null, error };
          }
        });
    });
    afterAll(async () => {
      await db.end();
    });

    it("C1/C3/C12: an inflight pin survives TTL and only its result atomically unlocks it", async () => {
      const a = await ready();
      const armed = await checkoutReservations.begin(a, "checkout");
      await expireLease();
      const claims = await Promise.all(
        Array.from({ length: 4 }, () =>
          rpc({
            p_action: "claim",
            p_user_id: input.userId,
            p_price_id: input.priceId,
            p_return_url: input.returnUrl,
          }),
        ),
      );
      expect(claims).toEqual(Array(4).fill({ busy: true, reconciliation_required: true }));
      await expect(checkoutReservations.release(armed)).rejects.toThrow();
      expect(await current()).toMatchObject({
        provider_state: "inflight",
        lease_token: a.lease_token,
        stripe_session_id: null,
      });
      const saved = await checkoutReservations.save(armed, { sessionId: "synthetic_session" });
      expect(saved).toMatchObject({
        stripe_session_id: "synthetic_session",
        provider_operation: null,
        provider_state: null,
      });
      expect(await checkoutReservations.claim(input)).toBeNull();
      await checkoutReservations.release(saved);
      expect((await checkoutReservations.claim(input))?.stripe_session_id).toBe(
        "synthetic_session",
      );
    });
    it("C7: all obsolete actions including reset_stale and intent transitions are fenced", async () => {
      const a = await ready();
      await expireLease();
      const b = (await checkoutReservations.claim(input))!;
      const before = await current();
      for (const action of [
        "save",
        "rotate",
        "release",
        "reset_stale",
        "begin_customer",
        "begin_checkout",
        "begin_expire",
        "uncertain",
        "finish_expire",
      ]) {
        await expect(
          rpc({
            ...identity(a, action),
            p_price_id: "premium_yearly",
            p_return_url: input.returnUrl,
            p_session_id: "stale",
          }),
        ).rejects.toMatchObject({ code: "40001" });
      }
      expect(await current()).toEqual(before);
      expect((await current())["lease_token"]).toBe(b.lease_token);
      const saved = await checkoutReservations.save(b, { sessionId: "synthetic_session" });
      const rotated = await checkoutReservations.rotate(saved, {
        ...input,
        priceId: "premium_yearly",
      });
      expect(rotated.lease_token).toBe(saved.lease_token);
      expect(rotated.attempt_id).not.toBe(saved.attempt_id);
      const successor = await current();
      for (const action of [
        "save",
        "rotate",
        "release",
        "reset_stale",
        "begin_checkout",
        "uncertain",
        "finish_expire",
      ]) {
        await expect(
          rpc({
            ...identity(saved, action),
            p_price_id: input.priceId,
            p_return_url: input.returnUrl,
            p_session_id: "synthetic_session",
          }),
        ).rejects.toMatchObject({ code: "40001" });
      }
      expect(await current()).toEqual(successor);
    });
    it("C3: actual SQL blocks takeover while a provider expiry is paused", async () => {
      const h = payHarness();
      const run = (worker: string, i = input) =>
        prepareCheckout(i, "sandbox", checkoutReservations, h.transport(worker, "sandbox"));
      await run("setup");
      const gate = h.block("expire:before");
      const a = outcome(run("A", { ...input, priceId: "premium_yearly" }));
      await gate.entered;
      await expireLease();
      const b = await outcome(run("B"));
      gate.resume();
      expect(b.error?.message).toContain("reconciliação");
      expect((await a).error).toBeNull();
      expect([...h.sessions.values()].filter((s) => s.status === "open")).toHaveLength(1);
      expect(
        h.events.filter((e) => e.worker === "B" && ["create", "expire"].includes(e.call)),
      ).toHaveLength(0);
    });
    it("C5: SQL persists ambiguous creation and replays the same key with frozen parameters", async () => {
      const h = payHarness();
      h.configs.hideSessions = true;
      h.fail("create:after");
      const run = (worker: string, i = input) =>
        prepareCheckout(i, "sandbox", checkoutReservations, h.transport(worker, "sandbox"));
      expect((await outcome(run("A"))).error).not.toBeNull();
      expect(await current()).toMatchObject({
        provider_operation: "checkout",
        provider_state: "uncertain",
        stripe_session_id: null,
      });
      await run("B", { ...input, email: "changed@example.invalid" });
      expect(await current()).toMatchObject({ customer_email: input.email, provider_state: null });
      expect(h.keys.size).toBe(1);
      const creates = h.events.filter((e) => e.call === "create");
      expect(creates).toHaveLength(2);
      expect(creates[0]?.key).toBe(creates[1]?.key);
    });
    it("C4: lost expiry result reconciles the pinned target before a new generation", async () => {
      const h = payHarness();
      const run = (worker: string, i = input) =>
        prepareCheckout(i, "sandbox", checkoutReservations, h.transport(worker, "sandbox"));
      await run("setup");
      const target = (await current())["stripe_session_id"];
      h.fail("expire:after");
      expect(
        (await outcome(run("A", { ...input, priceId: "premium_yearly" }))).error,
      ).not.toBeNull();
      expect(await current()).toMatchObject({
        provider_operation: "expire",
        provider_state: "uncertain",
        provider_target: target,
      });
      await run("B", { ...input, priceId: "premium_yearly" });
      expect(await current()).toMatchObject({
        provider_operation: null,
        price_id: "premium_yearly",
      });
      expect(h.events.filter((e) => e.call === "expire")).toHaveLength(1);
      expect([...h.sessions.values()].filter((s) => s.status === "open")).toHaveLength(1);
    });
    it("C6: customer completion and ID consistency cannot bypass the pending operation", async () => {
      const a = (await checkoutReservations.claim(input))!;
      const pending = await checkoutReservations.begin(a, "customer");
      await expect(checkoutReservations.save(pending, { sessionId: "wrong" })).rejects.toThrow();
      await expect(checkoutReservations.rotate(pending, input)).rejects.toThrow();
      await checkoutReservations.uncertain(pending);
      await checkoutReservations.release(pending);
      const b = (await checkoutReservations.claim({
        ...input,
        email: "different@example.invalid",
      }))!;
      expect(b.customer_email).toBe(input.email);
      const replay = await checkoutReservations.begin(b, "customer");
      await expireLease();
      const saved = await checkoutReservations.save(replay, { customerId: "synthetic_customer" });
      expect(saved).toMatchObject({
        provider_state: null,
        stripe_customer_id: "synthetic_customer",
      });
      await expect(
        checkoutReservations.save(saved, { customerId: "foreign_customer" }),
      ).rejects.toThrow();
      // Lost confirmation responses must not resurrect a completed intent.
      await checkoutReservations.uncertain(replay);
      expect(await current()).toMatchObject({
        provider_state: null,
        stripe_customer_id: "synthetic_customer",
      });
    });
    it("C9: users and selected environments cannot share tokens or mutate each other's rows", async () => {
      const second = crypto.randomUUID();
      await db`insert into auth.users(id,email) values (${second},'second@example.invalid')`;
      const [a, b] = await Promise.all([
        checkoutReservations.claim(input),
        checkoutReservations.claim({ ...input, userId: second }),
      ]);
      expect(a?.attempt_id).not.toBe(b?.attempt_id);
      await expect(
        rpc({ ...identity(a!, "begin_customer"), p_user_id: second }),
      ).rejects.toMatchObject({ code: "40001" });
      await db`insert into public.checkout_attempts(user_id,environment,price_id,return_url,lease_token,lease_until) values (${input.userId},'live','premium_yearly',${input.returnUrl},gen_random_uuid(),now()+interval '2 minutes')`;
      const live = (
        await db`select * from public.checkout_attempts where user_id=${input.userId} and environment='live'`
      )[0];
      await expect(
        rpc({
          p_action: "begin_customer",
          p_user_id: input.userId,
          p_attempt_id: live?.["attempt_id"],
          p_lease_token: live?.["lease_token"],
        }),
      ).rejects.toMatchObject({ code: "40001" });
      await checkoutReservations.begin(a!, "customer");
      expect(
        (
          await db`select * from public.checkout_attempts where user_id=${input.userId} and environment='live'`
        )[0],
      ).toEqual(live);
      expect(
        (
          await db`select provider_operation from public.checkout_attempts where user_id=${second}`
        )[0]?.["provider_operation"],
      ).toBeNull();
      for (const role of ["anon", "authenticated"]) {
        await expect(
          db.begin(async (sql) => {
            await sql.unsafe(`set local role ${role}`);
            await sql`select provider_operation from public.checkout_attempts`;
          }),
        ).rejects.toMatchObject({ code: "42501" });
        await expect(
          db.begin(async (sql) => {
            await sql.unsafe(`set local role ${role}`);
            await sql`select public.manage_checkout_attempt(${input.userId},'begin_customer')`;
          }),
        ).rejects.toMatchObject({ code: "42501" });
      }
    });
    it("C12: reset_stale cannot erase uncertain effects; an idle stale attempt still resets", async () => {
      const a = await ready();
      const pending = await checkoutReservations.begin(a, "checkout");
      await checkoutReservations.uncertain(pending);
      await checkoutReservations.release(pending);
      await db`update public.checkout_attempts set started_at=now()-interval '26 hours' where user_id=${input.userId}`;
      const b = (await checkoutReservations.claim(input))!;
      await expect(
        rpc({
          ...identity(b, "reset_stale"),
          p_price_id: input.priceId,
          p_return_url: input.returnUrl,
        }),
      ).rejects.toMatchObject({ code: "40001" });
      await expect(checkoutReservations.begin(b, "checkout")).rejects.toThrow();
      const idle = crypto.randomUUID();
      await db`insert into auth.users(id,email) values (${idle},'idle@example.invalid')`;
      const c = (await checkoutReservations.claim({ ...input, userId: idle }))!;
      await db`update public.checkout_attempts set started_at=now()-interval '26 hours' where user_id=${idle}`;
      const reset = await rpc({
        ...identity(c, "reset_stale"),
        p_price_id: input.priceId,
        p_return_url: input.returnUrl,
      });
      expect(reset.attempt_id).not.toBe(c.attempt_id);
    });
    it("rejects expired leases, invalid targets and future/infinite create timestamps in SQL", async () => {
      const a = await ready();
      await expireLease();
      await expect(rpc(identity(a, "begin_checkout"))).rejects.toMatchObject({ code: "40001" });
      const b = (await checkoutReservations.claim(input))!;
      await expect(
        rpc({ ...identity(b, "begin_expire"), p_session_id: "not_persisted" }),
      ).rejects.toThrow("target");
      for (const timestamp of [
        "infinity",
        "2099-01-01T00:00:00Z",
        new Date(Date.now() + 3_000).toISOString(),
      ]) {
        await db`update public.checkout_attempts set started_at=${timestamp}::text::timestamptz where user_id=${input.userId}`;
        await expect(rpc(identity(b, "begin_checkout"))).rejects.toThrow("reconciliation");
      }
    });
    it("C6: committed checkout save plus lost RPC response recovers its ID without another create", async () => {
      const h = payHarness();
      const run = (worker: string) =>
        prepareCheckout(input, "sandbox", checkoutReservations, h.transport(worker, "sandbox"));
      dropCommittedSave = "checkout";
      expect((await outcome(run("A"))).error).not.toBeNull();
      const saved = await current();
      expect(saved["stripe_session_id"]).toBeTruthy();
      expect(saved["provider_operation"]).toBeNull();
      await run("B");
      expect((await current())["stripe_session_id"]).toBe(saved["stripe_session_id"]);
      expect(h.events.filter((e) => e.call === "create")).toHaveLength(1);
    });

    it("RSQL1: seven-day inflight cannot be released or reset by elapsed time or concurrent claims", async () => {
      const a = await ready();
      const pending = await checkoutReservations.begin(a, "checkout");
      await db`update public.checkout_attempts set started_at=now()-interval '7 days', lease_until=now()-interval '7 days' where user_id=${input.userId}`;
      const before = await current();
      expect(
        await Promise.all(
          Array.from({ length: 4 }, () =>
            rpc({
              p_action: "claim",
              p_user_id: input.userId,
              p_price_id: input.priceId,
              p_return_url: input.returnUrl,
            }),
          ),
        ),
      ).toEqual(Array(4).fill({ busy: true, reconciliation_required: true }));
      await expect(checkoutReservations.release(pending)).rejects.toThrow();
      await expect(
        rpc({
          ...identity(pending, "reset_stale"),
          p_price_id: input.priceId,
          p_return_url: input.returnUrl,
        }),
      ).rejects.toThrow();
      expect(await current()).toEqual(before);
    });

    it("RSQL2: concurrent reconcilers share only one SQL-fenced idempotent replay", async () => {
      const h = payHarness();
      h.configs.hideSessions = true;
      h.fail("create:after");
      const run = (worker: string, i = input) =>
        prepareCheckout(i, "sandbox", checkoutReservations, h.transport(worker, "sandbox"));
      await expect(run("A")).rejects.toThrow("create:after");
      const before = await current();
      const gate = h.block("create:before");
      const recovering = outcome(run("B", { ...input, email: "changed@example.invalid" }));
      await gate.entered;
      await expireLease();
      let others;
      try {
        others = await Promise.all(
          Array.from({ length: 4 }, (_, i) =>
            outcome(run(`C${i}`, { ...input, priceId: "premium_yearly" })),
          ),
        );
      } finally {
        gate.resume();
      }
      expect((await recovering).error).toBeNull();
      expect(others.every((result) => result.error?.message.includes("reconciliação"))).toBe(true);
      expect(await current()).toMatchObject({
        attempt_id: before["attempt_id"],
        customer_email: input.email,
        price_id: "premium_monthly",
        provider_state: null,
      });
      expect(h.keys.size).toBe(1);
      expect(h.sessions.size).toBe(1);
      expect(h.events.filter((e) => e.call === "create")).toHaveLength(2);
      expect(
        h.events.filter((e) => e.worker.startsWith("C") && ["create", "expire"].includes(e.call)),
      ).toHaveLength(0);
    });

    it("RSQL3: sessionless legacy data without proof remains blocked in the application after seven days", async () => {
      const a = await ready();
      await checkoutReservations.release(a);
      await db`update public.checkout_attempts set started_at=now()-interval '7 days', customer_email=NULL, stripe_price_id=NULL where user_id=${input.userId}`;
      const before = await current();
      const h = payHarness();
      await expect(
        prepareCheckout(input, "sandbox", checkoutReservations, h.transport("legacy", "sandbox")),
      ).rejects.toThrow("verificado");
      const after = await current();
      expect(after).toMatchObject({
        attempt_id: before["attempt_id"],
        stripe_customer_id: before["stripe_customer_id"],
        stripe_session_id: null,
        provider_operation: null,
        started_at: before["started_at"],
      });
      expect(
        h.events.filter((e) => ["create", "expire", "customer.create"].includes(e.call)),
      ).toHaveLength(0);
      // The privileged reset_stale RPC is intentionally not a reconciliation
      // tool: its legacy idle-row behavior still requires operational controls.
    });

    it("C5/C6 customer: real SQL preserves email, key and confirmed ID after a lost save reply", async () => {
      const h = payHarness();
      h.configs.emptyCustomerSearch = true;
      const run = (worker: string, i = input) =>
        prepareCheckout(i, "sandbox", checkoutReservations, h.transport(worker, "sandbox"));
      dropCommittedSave = "customer";
      expect((await outcome(run("A"))).error).not.toBeNull();
      expect(await current()).toMatchObject({
        provider_operation: null,
        customer_email: input.email,
      });
      await run("B", { ...input, email: "changed@example.invalid" });
      expect(h.events.filter((e) => e.call === "customer.create")).toHaveLength(1);
      expect(h.customerKeys.size).toBe(1);
      expect(h.keys.size).toBe(1);
    });
  },
);

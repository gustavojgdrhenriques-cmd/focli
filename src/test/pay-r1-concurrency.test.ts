// @vitest-environment node
import { describe, expect, it } from "vitest";
import { LEASE, OTHER, USER, outcome, payHarness } from "./helpers/pay-r1-harness";

describe("PAY-R1: deterministic provider interleavings", () => {
  it("C1: independent instances cannot create concurrently, even after the ordinary lease expires", async () => {
    const h = payHarness();
    const gate = h.block("create:before");
    const a = outcome(h.run("A"));
    await gate.entered;
    h.advance(LEASE + 1);
    const b = await outcome(h.run("B"));
    gate.resume();
    expect((await a).error).toBeNull();
    expect(b.error).not.toBeNull();
    expect(h.keys.size).toBe(1);
    expect(h.events.filter((e) => e.call === "create")).toHaveLength(1);
  });
  it("C2: a stale listing never expires B's successor", async () => {
    const h = payHarness();
    const gate = h.block("list:before");
    const a = outcome(h.run("A"));
    await gate.entered;
    h.advance(LEASE + 1);
    await h.run("B");
    h.session().status = "expired";
    const successor = await h.run("B");
    const id = h.row().stripe_session_id!;
    gate.resume();
    expect((await a).error).not.toBeNull();
    expect(h.sessions.get(id)?.status).toBe("open");
    expect(successor.clientSecret).toBe(h.sessions.get(id)?.client_secret);
    expect(h.events.filter((e) => e.worker === "A" && e.call === "expire")).toHaveLength(0);
  });
  it("C3: takeover is blocked between durable begin and the expiry effect", async () => {
    const h = payHarness();
    await h.run();
    const gate = h.block("expire:before");
    const a = outcome(h.run("A", h.input(undefined, "premium_yearly")));
    await gate.entered;
    h.advance(LEASE + 1);
    const b = await outcome(h.run("B"));
    gate.resume();
    await a;
    expect(b.error).not.toBeNull();
    expect(h.events.filter((e) => e.worker === "B" && e.call === "create")).toHaveLength(0);
  });
  it("C4: lost expiry response is reconciled before publishing a successor", async () => {
    const h = payHarness();
    await h.run();
    const target = h.row().stripe_session_id!;
    h.fail("expire:after");
    expect((await outcome(h.run("A", h.input(USER, "premium_yearly")))).error).not.toBeNull();
    expect(h.row()).toMatchObject({
      provider_operation: "expire",
      provider_state: "uncertain",
      provider_target: target,
    });
    await h.run("B", h.input(USER, "premium_yearly"));
    expect(h.row()).toMatchObject({ provider_operation: null, price_id: "premium_yearly" });
    expect(h.session().status).toBe("open");
    expect(h.events.filter((e) => e.call === "expire")).toHaveLength(1);
    const calls = h.events.filter((e) => e.worker === "B");
    expect(calls.findIndex((e) => e.call === "retrieve" && e.id === target)).toBeLessThan(
      calls.findIndex((e) => e.call === "create"),
    );
  });
  it("C5: ambiguous create replays the same key and persisted parameters across takeover", async () => {
    const h = payHarness();
    h.configs.hideSessions = true;
    h.fail("create:after");
    expect((await outcome(h.run("A"))).error).not.toBeNull();
    expect(h.row()).toMatchObject({ provider_operation: "checkout", provider_state: "uncertain" });
    const original = [...h.keys.entries()];
    await h.run("B", { ...h.input(), email: "changed@example.invalid" });
    expect([...h.keys.entries()]).toEqual(original);
    const creates = h.events.filter((e) => e.call === "create");
    expect(creates).toHaveLength(2);
    expect(creates[0]?.key).toBe(creates[1]?.key);
    expect(h.sessions.size).toBe(1);
  });
  it("C6: a committed provider result survives save failure and a new worker", async () => {
    const h = payHarness();
    h.fail("save:before");
    expect((await outcome(h.run("A"))).error).not.toBeNull();
    const id = [...h.sessions.keys()][0];
    expect(h.row().stripe_session_id).toBeNull();
    await h.run("B");
    expect(h.row().stripe_session_id).toBe(id);
    expect(h.events.filter((e) => e.call === "create")).toHaveLength(1);
    expect(h.keys.size).toBe(1);
  });
  it("C7: obsolete save, rotate, release, begin, completion and uncertain cannot alter B", async () => {
    const h = payHarness();
    const backend = h.backend();
    const a = (await backend.claim(h.input()))!;
    h.advance(LEASE + 1);
    const b = (await backend.claim(h.input()))!;
    const before = structuredClone(h.row());
    const operations = [
      () => backend.save(a, { sessionId: "stale" }),
      () => backend.rotate(a, h.input()),
      () => backend.release(a),
      () => backend.begin(a, "checkout"),
      () => backend.begin(a, "expire", "stale"),
      () => backend.uncertain(a),
      () => backend.finishExpiry(a),
    ];
    for (const operation of operations) await expect(operation()).rejects.toThrow("stale lease");
    expect(h.row()).toEqual(before);
    expect(h.row().lease_token).toBe(b.lease_token);
  });
  it("C8: only the current generation chooses the successor plan", async () => {
    const h = payHarness();
    await h.run();
    const gate = h.block("retrieve:before");
    const a = outcome(h.run("A"));
    await gate.entered;
    h.advance(LEASE + 1);
    const b = await h.run("B", h.input(USER, "premium_yearly"));
    const id = h.row().stripe_session_id!;
    gate.resume();
    expect((await a).error).not.toBeNull();
    expect(h.row()).toMatchObject({ price_id: "premium_yearly", stripe_session_id: id });
    expect(b.clientSecret).toBe(h.sessions.get(id)?.client_secret);
    expect(h.sessions.get(id)?.status).toBe("open");
    expect(h.events.filter((e) => e.worker === "A" && e.call === "expire")).toHaveLength(0);
  });
  it("C9: users and logical environments proceed without global locks or mixed IDs", async () => {
    const h = payHarness();
    const gate = h.block("create:before");
    const a = outcome(h.run("A"));
    await gate.entered;
    const other = await h.run("B", h.input(OTHER));
    const live = await h.run("C", h.input(USER), "live");
    gate.resume();
    const sandbox = (await a).value!;
    expect(new Set([sandbox.clientSecret, other.clientSecret, live.clientSecret]).size).toBe(3);
    expect(h.row(OTHER).user_id).toBe(OTHER);
    expect(h.row(USER, "live").stripe_customer_id).not.toBe(h.row(USER).stripe_customer_id);
    expect(h.sessions.size).toBe(3);
  });
  it("C10: complete, pending, paginated and unknown sessions fail closed without extra POSTs", async () => {
    for (const kind of [
      "complete",
      "subscription",
      "session-pages",
      "subscription-pages",
      "unknown",
    ] as const) {
      const h = payHarness();
      if (kind === "complete" || kind === "unknown") {
        await h.run();
        if (kind === "complete") h.session().status = "complete";
        else h.row().stripe_session_id = null;
        if (kind === "unknown")
          [...h.sessions.values()][0]!.metadata!["checkout_attempt_id"] = OTHER;
      }
      if (kind === "subscription") h.configs.subscriptionStatus = "incomplete";
      if (kind === "session-pages") h.configs.sessionPages = true;
      if (kind === "subscription-pages") h.configs.subscriptionPages = true;
      const before = h.events.filter((e) => ["create", "expire"].includes(e.call)).length;
      expect((await outcome(h.run())).error).not.toBeNull();
      expect(h.events.filter((e) => ["create", "expire"].includes(e.call))).toHaveLength(before);
    }
  });
  it("C11: three workers preserve the successor for both recorded resume orders", async () => {
    for (const seed of [0, 1]) {
      const h = payHarness();
      const ga = h.block("list:before");
      const a = outcome(h.run("A"));
      await ga.entered;
      h.advance(LEASE + 1);
      const gb = h.block("list:before");
      const b = outcome(h.run("B"));
      await gb.entered;
      h.advance(LEASE + 1);
      await h.run("C");
      h.session().status = "expired";
      await h.run("C", h.input(USER, "premium_yearly"));
      const id = h.row().stripe_session_id;
      const order =
        seed === 0
          ? ([
              [ga, a],
              [gb, b],
            ] as const)
          : ([
              [gb, b],
              [ga, a],
            ] as const);
      for (const [gate, result] of order) {
        gate.resume();
        expect((await result).error).not.toBeNull();
      }
      expect(h.row().stripe_session_id).toBe(id);
      expect([...h.sessions.values()].filter((s) => s.status === "open")).toHaveLength(1);
      expect(
        h.events.filter(
          (e) => ["A", "B"].includes(e.worker) && ["create", "expire"].includes(e.call),
        ),
      ).toHaveLength(0);
    }
  });
  it("C12: a crashed or unrecordable inflight operation remains explicitly blocked beyond TTL", async () => {
    const h = payHarness();
    const backend = h.backend();
    const a = (await backend.claim(h.input()))!;
    await backend.begin(a, "checkout"); // Simulated death before a POST: no finally executes.
    h.advance(26 * 3600_000);
    await expect(h.run("B")).rejects.toThrow("reconciliation");
    expect(h.row()).toMatchObject({ provider_operation: "checkout", provider_state: "inflight" });
    expect(h.events.filter((e) => e.call === "create")).toHaveLength(0);
    const lost = payHarness();
    lost.configs.failUncertain = true;
    lost.fail("create:after");
    expect((await outcome(lost.run())).error).not.toBeNull();
    lost.advance(26 * 3600_000);
    await expect(lost.run("B")).rejects.toThrow("reconciliation");
    expect(lost.events.filter((e) => e.call === "create")).toHaveLength(1);
  });
  it("rejects future, invalid and old timestamps before provider mutations", async () => {
    for (const value of [
      "invalid",
      new Date(Date.parse("2026-10-20T12:00:00Z") + 3600_000).toISOString(),
      "2026-10-18T12:00:00Z",
    ]) {
      const h = payHarness();
      h.row().started_at = value;
      await expect(h.run()).rejects.toThrow("verificado");
      expect(
        h.events.filter((e) => ["create", "expire", "customer.create"].includes(e.call)),
      ).toHaveLength(0);
    }
  });
  it("C5 customer: a lost create response replays the original email and key", async () => {
    const h = payHarness();
    h.row().stripe_customer_id = null;
    h.configs.emptyCustomerSearch = true;
    h.fail("customer:after");
    expect((await outcome(h.run("A"))).error).not.toBeNull();
    expect(h.row()).toMatchObject({ provider_operation: "customer", provider_state: "uncertain" });
    const original = [...h.customerKeys.entries()];
    await h.run("B", { ...h.input(), email: "changed@example.invalid" });
    expect([...h.customerKeys.entries()]).toEqual(original);
    expect(h.customerKeys.size).toBe(1);
    expect(h.events.filter((e) => e.call === "customer.create")).toHaveLength(2);
    expect(h.keys.size).toBe(1);
  });
  it("C10 ownership: mismatched user, attempt, customer, return, mode and environment never mutate", async () => {
    for (const field of ["user", "attempt", "customer", "return", "mode", "environment"]) {
      const h = payHarness();
      await h.run();
      const s = h.session();
      if (field === "user") s.metadata!["userId"] = OTHER;
      if (field === "attempt") s.metadata!["checkout_attempt_id"] = OTHER;
      if (field === "customer") s.customer = "foreign_customer";
      if (field === "return") s.return_url = "https://foreign.example.invalid/";
      if (field === "mode") s.mode = "payment";
      if (field === "environment") s.livemode = true;
      const before = h.events.filter((e) => ["create", "expire"].includes(e.call)).length;
      await expect(h.run("B")).rejects.toThrow("ownership");
      expect(h.events.filter((e) => ["create", "expire"].includes(e.call))).toHaveLength(before);
    }
    for (const duplicate of [false, true]) {
      const h = payHarness();
      h.row().stripe_customer_id = null;
      h.configs.badCustomer = !duplicate;
      h.configs.duplicateCustomers = duplicate;
      expect((await outcome(h.run())).error).not.toBeNull();
      expect(
        h.events.filter((e) => ["create", "expire", "customer.create"].includes(e.call)),
      ).toHaveLength(0);
    }
  });
});

describe("PAY-R1 final audit: interrupted operations and recovery", () => {
  it("R1: lost begin reply before POST stays pinned for seven days without an effect", async () => {
    const h = payHarness();
    h.fail("begin:after");
    await expect(h.run("A")).rejects.toThrow("begin:after");
    const before = structuredClone(h.row());
    expect(before).toMatchObject({ provider_operation: "checkout", provider_state: "inflight" });
    h.advance(7 * 24 * 3600_000);
    for (let retry = 0; retry < 3; retry += 1)
      await expect(h.run("successor")).rejects.toThrow("reconciliation");
    expect(h.row()).toEqual(before);
    expect(h.sessions.size).toBe(0);
    expect(
      h.events.filter((e) => ["create", "expire", "customer.create"].includes(e.call)),
    ).toHaveLength(0);
  });
  it("R2: lost customer reply plus failed uncertainty pins the committed effect for seven days", async () => {
    const h = payHarness();
    h.row().stripe_customer_id = null;
    h.configs.emptyCustomerSearch = true;
    h.configs.failUncertain = true;
    h.fail("customer:after");
    await expect(h.run("A")).rejects.toThrow("customer:after");
    expect(h.customerKeys.size).toBe(1);
    expect(h.row()).toMatchObject({
      provider_operation: "customer",
      provider_state: "inflight",
      stripe_customer_id: null,
    });
    h.advance(7 * 24 * 3600_000);
    await expect(h.run("B")).rejects.toThrow("reconciliation");
    expect(h.events.filter((e) => e.call === "customer.create")).toHaveLength(1);
    expect(h.events.filter((e) => e.call === "create")).toHaveLength(0);
  });
  it("R3: eight competing recoveries cannot overtake replay, including requests for another plan", async () => {
    const h = payHarness();
    h.configs.hideSessions = true;
    h.fail("create:after");
    await expect(h.run("A")).rejects.toThrow("create:after");
    const originalAttempt = h.row().attempt_id;
    const originalKeys = structuredClone([...h.keys.entries()]);
    const gate = h.block("create:before");
    const recovering = outcome(h.run("B", { ...h.input(), email: "changed@example.invalid" }));
    await gate.entered;
    h.advance(LEASE + 1);
    let competitors;
    try {
      competitors = await Promise.all(
        Array.from({ length: 8 }, (_, i) =>
          outcome(h.run(`C${i}`, h.input(USER, "premium_yearly"))),
        ),
      );
    } finally {
      gate.resume();
    }
    expect((await recovering).error).toBeNull();
    expect(competitors.every((result) => result.error !== null)).toBe(true);
    expect(h.row()).toMatchObject({
      attempt_id: originalAttempt,
      price_id: "premium_monthly",
      provider_operation: null,
    });
    expect([...h.keys.entries()]).toEqual(originalKeys);
    expect(h.sessions.size).toBe(1);
    expect(h.events.filter((e) => e.call === "create")).toHaveLength(2);
    expect(
      h.events.filter((e) => e.worker.startsWith("C") && ["create", "expire"].includes(e.call)),
    ).toHaveLength(0);
  });
  it.each(["customer", "checkout"] as const)(
    "R4: seven-day uncertain %s cannot replay even after synthetic key pruning",
    async (kind) => {
      const h = payHarness();
      h.configs.hideSessions = true;
      if (kind === "customer") {
        h.row().stripe_customer_id = null;
        h.configs.emptyCustomerSearch = true;
      }
      h.fail(kind === "customer" ? "customer:after" : "create:after");
      await expect(h.run("A")).rejects.toThrow();
      const attempt = h.row().attempt_id;
      const mutationCount = h.events.filter((e) =>
        ["create", "expire", "customer.create"].includes(e.call),
      ).length;
      h.advance(7 * 24 * 3600_000);
      h.keys.clear();
      h.customerKeys.clear();
      await expect(h.run("B")).rejects.toThrow("verificado");
      expect(h.row()).toMatchObject({
        attempt_id: attempt,
        provider_operation: kind,
        provider_state: "uncertain",
      });
      expect(
        h.events.filter((e) => ["create", "expire", "customer.create"].includes(e.call)),
      ).toHaveLength(mutationCount);
    },
  );
});

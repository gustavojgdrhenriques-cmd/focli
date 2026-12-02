import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { connect, initialize, makeServer, upgradeAccounts } from "../.output/enem-postgres/api.mjs";

await test("Focli ENEM on independent PostgreSQL", async (suite) => {
  const url = process.env.FOCLI_ENEM_DATABASE_URL;
  if (!url?.endsWith("/focli_enem_test")) throw new Error("Use o executor isolado.");
  const db = connect(url);
  await initialize(db);
  const origin = "http://127.0.0.1:55442";
  const inbox = [];
  let failDelivery = false;
  let holdDelivery = false;
  let releaseDelivery;
  const server = makeServer(db, origin, async (message) => {
    if (failDelivery) throw new Error("Synthetic mail failure");
    if (holdDelivery)
      await new Promise((resolve) => {
        releaseDelivery = resolve;
      });
    inbox.push(message);
  });
  function latestToken(email) {
    const mail = inbox.filter((item) => item.to === email).at(-1);
    assert.ok(mail);
    const link = new URL(mail.text.match(/http[^\s]+/)[0]);
    return new URLSearchParams(link.hash.slice(1)).get("token");
  }
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(55442, "127.0.0.1", resolve);
  });
  suite.after(async () => {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await db.end();
  });
  async function call(path, cookie = "", data, extra = {}) {
    const response = await fetch(origin + path, {
      method: data === undefined ? "GET" : "POST",
      signal: AbortSignal.timeout(5000),
      headers: { origin, cookie, "content-type": "application/json", ...extra },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
    });
    return {
      status: response.status,
      data: await response.json(),
      cookie: response.headers.get("set-cookie")?.split(";")[0],
    };
  }
  const alice = { email: "alice@example.invalid", password: "Synthetic-only-Password-1" };
  const bob = { email: "bob@example.invalid", password: "Synthetic-only-Password-2" };
  let cookieA, cookieB, questions, first;
  await suite.test(
    "API requires an authenticated session and rejects external origins",
    async () => {
      assert.equal((await call("/attempts")).status, 401);
      assert.equal(
        (await call("/register", "", alice, { origin: "https://other.invalid" })).status,
        403,
      );
      assert.equal((await call("/register", "", { ...alice, password: "short" })).status, 400);
    },
  );
  await suite.test(
    "own accounts and login work without a managed authentication service",
    async () => {
      const a = await call("/register", "", alice);
      const b = await call("/register", "", bob);
      assert.equal(a.status, 202);
      assert.equal(b.status, 202);
      assert.equal(a.cookie, undefined);
      assert.equal((await call("/login", "", alice)).status, 403);
      const tokenA = latestToken(alice.email);
      const [stored] =
        await db`select token_hash from enem.account_tokens where account_id=(select id from enem.accounts where email=${alice.email})`;
      assert.notEqual(stored.token_hash, tokenA);
      const confirmations = await Promise.all([
        call("/verify-email", "", { token: tokenA }),
        call("/verify-email", "", { token: tokenA }),
      ]);
      assert.deepEqual(confirmations.map((r) => r.status).sort(), [200, 400]);
      assert.equal(
        (await call("/reset-password", "", { token: tokenA, password: alice.password })).status,
        400,
      );
      const expired = latestToken(bob.email);
      await db`update enem.account_tokens set expires_at=now()-interval '1 second' where account_id=(select id from enem.accounts where email=${bob.email})`;
      assert.equal((await call("/verify-email", "", { token: expired })).status, 400);
      assert.equal((await call("/resend-verification", "", { email: bob.email })).status, 202);
      assert.equal(
        (await call("/verify-email", "", { token: latestToken(bob.email) })).status,
        200,
      );
      cookieB = (await call("/login", "", bob)).cookie;
      assert.equal(
        (await call("/login", "", { ...alice, password: "Wrong-password-12" })).status,
        401,
      );
      const login = await call("/login", "", alice);
      assert.equal(login.status, 200);
      cookieA = login.cookie;
      const [row] = await db`select password_hash from enem.accounts where email=${alice.email}`;
      assert.ok(!row.password_hash.includes(alice.password));
      const sessions = await db`select token_hash from enem.sessions`;
      assert.ok(sessions.every((row) => !cookieA.includes(row.token_hash)));
    },
  );
  await suite.test(
    "catalog imports all 642 official questions and preserves language IDs",
    async () => {
      const result = await call("/questions", cookieA);
      assert.equal(result.status, 200);
      questions = result.data;
      assert.equal(questions.length, 642);
      assert.ok(questions.some((q) => q.id.endsWith("-en")));
      assert.ok(questions.some((q) => q.id.endsWith("-es")));
      assert.ok(questions.every((q) => q.answer === undefined && q.explanation === undefined));
    },
  );
  await suite.test("server computes the correction and owns identity and timestamp", async () => {
    const questionId = questions[0].id;
    const [key] = await db`select answer from enem.questions where id=${questionId}`;
    first = { requestId: randomUUID(), questionId, selected: (key.answer + 1) % 5 };
    assert.equal((await call("/attempts", cookieA, { ...first, correct: true })).status, 400);
    assert.equal((await call("/attempts", cookieA, { ...first, owner: "bob" })).status, 400);
    const result = await call("/attempts", cookieA, first);
    assert.equal(result.status, 200);
    assert.equal(result.data.correct, false);
    assert.equal(result.data.answer, key.answer);
    assert.ok(Math.abs(Date.now() - Date.parse(result.data.at)) < 10000);
    assert.equal((await call("/attempts", cookieB)).data.length, 0);
  });
  await suite.test(
    "concurrent retries are idempotent and mismatching reuses conflict",
    async () => {
      const results = await Promise.all(
        Array.from({ length: 6 }, () => call("/attempts", cookieA, first)),
      );
      assert.ok(results.every((r) => r.status === 200));
      assert.equal((await call("/attempts", cookieA)).data.length, 1);
      assert.equal(
        (await call("/attempts", cookieA, { ...first, selected: (first.selected + 1) % 5 })).status,
        409,
      );
    },
  );
  await suite.test("RLS isolates accounts even without an application WHERE filter", async () => {
    const b = (await call("/me", cookieB)).data.id;
    const state = await call("/state", cookieA);
    assert.equal(state.status, 200);
    assert.equal(state.data.attempts.length, 1);
    assert.equal(
      (
        await call(
          "/attempts",
          cookieA,
          { ...first, requestId: randomUUID() },
          { "X-Focli-Account": b },
        )
      ).status,
      409,
    );
    assert.equal((await call("/attempts", cookieA)).data.length, 1);
    const rows = await db.begin(async (sql) => {
      await sql`set local role focli_enem_api`;
      await sql`select set_config('enem.account_id',${b},true)`;
      return sql`select * from enem.attempts`;
    });
    assert.equal(rows.length, 0);
    const a = (await call("/me", cookieA)).data.id;
    await assert.rejects(
      db.begin(async (sql) => {
        await sql`set local role focli_enem_api`;
        await sql`select set_config('enem.account_id',${b},true)`;
        await sql`insert into enem.attempts
        (account_id,request_id,question_id,selected,correct)
        values (${a},${randomUUID()},${first.questionId},0,false)`;
      }),
      (error) => error.code === "42501",
    );
    await assert.rejects(
      db.begin(async (sql) => {
        await sql`set local role focli_enem_api`;
        await sql`update enem.accounts set plus_until=now() + interval '1 day' where id=${b}`;
      }),
      (error) => error.code === "42501",
    );
  });
  await suite.test("Free has five daily questions under concurrent submissions", async () => {
    const results = await Promise.all(
      questions
        .slice(1, 9)
        .map((q) =>
          call("/attempts", cookieA, { requestId: randomUUID(), questionId: q.id, selected: 0 }),
        ),
    );
    assert.equal(results.filter((r) => r.status === 200).length, 4);
    assert.equal(results.filter((r) => r.status === 403).length, 4);
    assert.equal((await call("/attempts", cookieA)).data.length, 5);
    assert.equal((await call("/errors", cookieA)).status, 403);
    assert.equal(
      (await call("/attempts", cookieA, { ...first, requestId: randomUUID() })).status,
      403,
    );
  });
  await suite.test("Plus can retry and the error notebook retains earlier mistakes", async () => {
    const a = (await call("/me", cookieA)).data.id;
    await db`update enem.accounts set plus_until=now() + interval '1 day' where id=${a}`;
    const [key] = await db`select answer from enem.questions where id=${first.questionId}`;
    const result = await call("/attempts", cookieA, {
      ...first,
      requestId: randomUUID(),
      selected: key.answer,
    });
    assert.equal(result.status, 200);
    assert.equal(result.data.correct, true);
    const errors = await call("/errors", cookieA);
    assert.equal(errors.status, 200);
    assert.equal(errors.data.filter((row) => row.questionId === first.questionId).length, 2);
  });
  await suite.test("the same user recovers history through a separate login session", async () => {
    const second = await call("/login", "", alice);
    assert.deepEqual(
      (await call("/attempts", second.cookie)).data,
      (await call("/attempts", cookieA)).data,
    );
  });
  await suite.test(
    "reset is single-use, preserves progress and revokes all previous sessions",
    async () => {
      const before = (await call("/attempts", cookieA)).data;
      const absent = await call("/forgot-password", "", { email: "absent@example.invalid" });
      const known = await call("/forgot-password", "", { email: alice.email });
      assert.deepEqual(absent.data, known.data);
      const expired = latestToken(alice.email);
      await db`update enem.account_tokens set expires_at=now()-interval '1 second'
      where purpose='reset' and account_id=(select id from enem.accounts where email=${alice.email})`;
      assert.equal(
        (
          await call("/reset-password", "", {
            token: expired,
            password: "Synthetic-new-password-2",
          })
        ).status,
        400,
      );
      await call("/forgot-password", "", { email: alice.email });
      const token = latestToken(alice.email);
      const password = "Synthetic-new-password-3";
      const results = await Promise.all([
        call("/reset-password", "", { token, password }),
        call("/reset-password", "", { token, password }),
        call("/login", "", alice),
      ]);
      assert.deepEqual(
        results
          .slice(0, 2)
          .map((r) => r.status)
          .sort(),
        [200, 400],
      );
      assert.equal((await call("/state", cookieA)).status, 401);
      if (results[2].status === 200)
        assert.equal((await call("/state", results[2].cookie)).status, 401);
      assert.equal((await call("/login", "", alice)).status, 401);
      alice.password = password;
      const login = await call("/login", "", alice);
      assert.equal(login.status, 200);
      cookieA = login.cookie;
      assert.deepEqual((await call("/attempts", cookieA)).data, before);
      assert.equal((await call("/state", cookieA)).data.hasPlus, true);
    },
  );
  await suite.test(
    "failed mail delivery permits resending without changing the password",
    async () => {
      const charlie = {
        email: "charlie@example.invalid",
        password: "Synthetic-charlie-password-1",
      };
      failDelivery = true;
      assert.equal((await call("/register", "", charlie)).status, 202);
      failDelivery = false;
      assert.equal((await call("/resend-verification", "", { email: charlie.email })).status, 202);
      assert.equal(
        (await call("/verify-email", "", { token: latestToken(charlie.email) })).status,
        200,
      );
      assert.equal((await call("/login", "", charlie)).status, 200);
      holdDelivery = true;
      try {
        assert.equal((await call("/forgot-password", "", { email: charlie.email })).status, 202);
      } finally {
        holdDelivery = false;
        releaseDelivery?.();
      }
    },
  );
  await suite.test("expired and revoked sessions cannot read the stored history", async () => {
    await db`update enem.sessions set expires_at=now() - interval '1 second'
    where account_id=(select id from enem.accounts where email=${bob.email})`;
    assert.equal((await call("/attempts", cookieB)).status, 401);
    assert.equal((await call("/logout", cookieA, {})).status, 200);
    assert.equal((await call("/attempts", cookieA)).status, 401);
  });
  await suite.test(
    "upgrade keeps existing accounts and history and requires confirmation",
    async () => {
      const login = await call("/login", "", alice);
      const before = (await call("/state", login.cookie)).data;
      await db`drop table enem.account_tokens`;
      await db`drop table enem.schema_migrations`;
      await db`alter table enem.accounts drop column email_verified_at`;
      await upgradeAccounts(db);
      await upgradeAccounts(db);
      assert.equal((await call("/state", login.cookie)).status, 401);
      await call("/resend-verification", "", { email: alice.email });
      await call("/verify-email", "", { token: latestToken(alice.email) });
      const next = await call("/login", "", alice);
      assert.deepEqual((await call("/state", next.cookie)).data, before);
    },
  );
});

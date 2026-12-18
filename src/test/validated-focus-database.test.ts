// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import postgres from "postgres";
import { assertIsolatedPostgres, isolatedPgEnabled, isolatedPgOptions } from "./isolated-postgres";

const alice = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const bob = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe.skipIf(!isolatedPgEnabled)("validated focus on isolated PostgreSQL", () => {
  const db = postgres({ ...isolatedPgOptions, max: 8 });
  const asUser = (
    user: string,
    action: string,
    attemptId: string | null = null,
    duration: number | null = null,
    revision: number | null = null,
  ) =>
    db.begin(async (sql) => {
      await sql`select set_config('request.jwt.claim.sub', ${user}, true)`;
      await sql`set local role authenticated`;
      const [row] =
        await sql`select public.manage_validated_focus(${action}, ${attemptId}, ${duration}, ${revision}) as result`;
      return row?.["result"] as {
        attempt: Record<string, unknown> | null;
        event: Record<string, unknown> | null;
        created?: boolean;
      };
    });
  const start = (user = alice, duration = 300) => asUser(user, "start", null, duration);
  const transition = (user: string, action: string, attempt: Record<string, unknown>) =>
    asUser(user, action, attempt["id"] as string, null, attempt["revision"] as number);
  const advanceRunning = async (id: string, minutes: number) => {
    await db`update public.validated_focus_attempts
      set running_since = clock_timestamp() - ${`${minutes} minutes`}::interval where id = ${id}`;
  };

  beforeAll(async () => {
    await assertIsolatedPostgres(db);
    await db`insert into auth.users(id, email) values
      (${alice}, 'alice@example.invalid'), (${bob}, 'bob@example.invalid') on conflict do nothing`;
  });
  beforeEach(async () => {
    await db`truncate public.focus_competitive_events, public.validated_focus_attempts cascade`;
    await db`update public.validated_focus_config set daily_limit_minutes = 240 where id = true`;
    await db`delete from public.focus_sessions where user_id in (${alice}, ${bob})`;
    await db`delete from public.mission_completions where user_id in (${alice}, ${bob})`;
  });
  afterAll(async () => {
    await db.end();
  });

  it("starts a valid attempt and reuses it instead of creating a concurrent active attempt", async () => {
    const first = await start();
    const second = await start();
    expect(second.attempt?.["id"]).toBe(first.attempt?.["id"]);
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(first.attempt?.["status"]).toBe("running");
    expect(
      await db`select id from public.validated_focus_attempts where user_id = ${alice}`,
    ).toHaveLength(1);
    await expect(start(alice, 900)).rejects.toMatchObject({ code: "23505" });
  });

  it("rejects invalid duration and unauthenticated calls", async () => {
    await expect(start(alice, 60)).rejects.toMatchObject({ code: "22023" });
    await expect(
      db.begin(async (sql) => {
        await sql`set local role anon`;
        await sql`select public.manage_validated_focus('start', null, 300, null)`;
      }),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("rejects another user's attempt and direct inserts or edits", async () => {
    const attempt = (await start()).attempt!;
    await expect(transition(bob, "complete", attempt)).rejects.toMatchObject({ code: "42501" });
    for (const statement of [
      "insert into public.focus_competitive_events(user_id,attempt_id,eligible_minutes,competitive_date) values (auth.uid(),gen_random_uuid(),45,current_date)",
      "update public.focus_competitive_events set eligible_minutes=45",
    ]) {
      await expect(
        db.begin(async (sql) => {
          await sql`select set_config('request.jwt.claim.sub', ${alice}, true)`;
          await sql`set local role authenticated`;
          await sql.unsafe(statement);
        }),
      ).rejects.toMatchObject({ code: "42501" });
    }
  });

  it("rejects immediate completion without recording or awarding a session", async () => {
    const attempt = (await start(alice, 1500)).attempt!;
    await expect(transition(alice, "complete", attempt)).rejects.toMatchObject({ code: "22023" });
    expect(await db`select id from public.focus_sessions where user_id=${alice}`).toHaveLength(0);
    expect(
      await db`select id from public.focus_competitive_events where user_id=${alice}`,
    ).toHaveLength(0);
  });

  it("credits elapsed full minutes, bounded by the selected duration", async () => {
    const attempt = (await start()).attempt!;
    await advanceRunning(attempt["id"] as string, 12);
    const result = await transition(alice, "complete", attempt);
    expect(result.event?.["competitive_xp"]).toBe(5);
    expect(result.event?.["eligible_minutes"]).toBe(5);
  });

  it("excludes a paused interval and handles idempotent pause/resume retries", async () => {
    const attempt = (await start(alice, 900)).attempt!;
    await advanceRunning(attempt["id"] as string, 2);
    const paused = await transition(alice, "pause", attempt);
    const again = await transition(alice, "pause", attempt);
    expect(again.attempt?.["revision"]).toBe(paused.attempt?.["revision"]);
    await db`update public.validated_focus_attempts set updated_at = updated_at - interval '1 hour'
      where id = ${attempt["id"] as string}`;
    const resumed = await transition(alice, "resume", paused.attempt!);
    expect((await transition(alice, "resume", paused.attempt!)).attempt?.["revision"]).toBe(
      resumed.attempt?.["revision"],
    );
    await advanceRunning(attempt["id"] as string, 13);
    const result = await transition(alice, "complete", resumed.attempt!);
    expect(result.event?.["competitive_xp"]).toBe(15);
    const stale = await transition(alice, "pause", attempt);
    expect(stale.event?.["id"]).toBe(result.event?.["id"]);
    expect(
      await db`select id from public.focus_competitive_events where attempt_id = ${attempt["id"] as string}`,
    ).toHaveLength(1);
  });

  it("returns the committed result for double click, concurrent requests and timeout retry", async () => {
    const attempt = (await start()).attempt!;
    await advanceRunning(attempt["id"] as string, 5);
    const [first, second] = await Promise.all([
      transition(alice, "complete", attempt),
      transition(alice, "complete", attempt),
    ]);
    const retry = await transition(alice, "complete", attempt);
    expect(first.event?.["id"]).toBe(second.event?.["id"]);
    expect(retry.event?.["id"]).toBe(first.event?.["id"]);
    expect(
      await db`select id from public.focus_competitive_events where attempt_id = ${attempt["id"] as string}`,
    ).toHaveLength(1);
  });

  it("enforces the server-configured daily cap across separate attempts", async () => {
    await db`update public.validated_focus_config set daily_limit_minutes = 7 where id = true`;
    const first = (await start()).attempt!;
    await advanceRunning(first["id"] as string, 5);
    expect((await transition(alice, "complete", first)).event?.["competitive_xp"]).toBe(5);
    const second = (await start()).attempt!;
    await advanceRunning(second["id"] as string, 5);
    expect((await transition(alice, "complete", second)).event?.["competitive_xp"]).toBe(2);
    const third = (await start()).attempt!;
    await advanceRunning(third["id"] as string, 5);
    expect((await transition(alice, "complete", third)).event?.["competitive_xp"]).toBe(0);
  });

  it("uses the completion date in UTC even across day and week boundaries", async () => {
    const rows = await db`select
      public.focus_competitive_day('2026-10-25 23:59:59+00'::timestamptz) as sunday,
      public.focus_competitive_day('2026-10-26 00:00:00+00'::timestamptz) as monday`;
    expect(rows[0]?.["sunday"].toISOString().slice(0, 10)).toBe("2026-10-25");
    expect(rows[0]?.["monday"].toISOString().slice(0, 10)).toBe("2026-10-26");
    const attempt = (await start()).attempt!;
    await advanceRunning(attempt["id"] as string, 5);
    const event = (await transition(alice, "complete", attempt)).event!;
    expect(event["competitive_date"]).toBe(new Date().toISOString().slice(0, 10));
  });

  it("expires an attempt, does not award it and permits a fresh start", async () => {
    const attempt = (await start()).attempt!;
    await db`update public.validated_focus_attempts set expires_at = clock_timestamp() - interval '1 second'
      where id = ${attempt["id"] as string}`;
    const expired = await transition(alice, "complete", attempt);
    expect(expired.attempt?.["status"]).toBe("expired");
    expect(expired.event).toBeNull();
    expect((await start()).attempt?.["id"]).not.toBe(attempt["id"]);
  });

  it("preserves legacy focus XP and mission data without importing either into competition", async () => {
    await db`insert into public.focus_sessions(user_id, minutes, xp) values (${alice}, 45, 20)`;
    await db`insert into public.mission_completions(user_id, mission_key, day, xp)
      values (${alice}, 'comece', (clock_timestamp() at time zone 'America/Sao_Paulo')::date, 10)`;
    const attempt = (await start()).attempt!;
    await advanceRunning(attempt["id"] as string, 5);
    expect((await transition(alice, "complete", attempt)).event?.["competitive_xp"]).toBe(5);
    const [legacy] =
      await db`select (select sum(xp) from public.focus_sessions where user_id=${alice}) as focus_xp,
      (select sum(xp) from public.mission_completions where user_id=${alice}) as mission_xp`;
    expect(Number(legacy?.["focus_xp"])).toBe(40);
    expect(Number(legacy?.["mission_xp"])).toBe(10);
    expect(
      await db`select id from public.focus_competitive_events where user_id=${alice}`,
    ).toHaveLength(1);
  });

  it.each([300, 900, 1500, 2700])(
    "accepts the real timer duration %i seconds",
    async (duration) => {
      const result = await start(alice, duration);
      expect(result.attempt?.["selected_duration_seconds"]).toBe(duration);
    },
  );

  it("serializes simultaneous starts for one user", async () => {
    const [a, b] = await Promise.all([start(), start()]);
    expect(a.attempt?.["id"]).toBe(b.attempt?.["id"]);
    expect(
      await db`select id from public.validated_focus_attempts where user_id=${alice}`,
    ).toHaveLength(1);
  });

  it("isolates simultaneous starts for two users", async () => {
    const [a, b] = await Promise.all([start(alice), start(bob)]);
    expect(a.attempt?.["id"]).not.toBe(b.attempt?.["id"]);
    expect(a.attempt?.["user_id"]).toBe(alice);
    expect(b.attempt?.["user_id"]).toBe(bob);
  });

  it("blocks direct edits to server-clock attempts", async () => {
    const attempt = (await start()).attempt!;
    await expect(
      db.begin(async (sql) => {
        await sql`select set_config('request.jwt.claim.sub', ${alice}, true)`;
        await sql`set local role authenticated`;
        await sql`update public.validated_focus_attempts set accumulated_seconds=2700 where id=${attempt["id"] as string}`;
      }),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("blocks direct deletion of competitive events", async () => {
    const attempt = (await start()).attempt!;
    await advanceRunning(attempt["id"] as string, 5);
    await transition(alice, "complete", attempt);
    await expect(
      db.begin(async (sql) => {
        await sql`select set_config('request.jwt.claim.sub', ${alice}, true)`;
        await sql`set local role authenticated`;
        await sql`delete from public.focus_competitive_events where attempt_id=${attempt["id"] as string}`;
      }),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("rejects a stale revision after a new pause", async () => {
    const attempt = (await start()).attempt!;
    const paused = (await transition(alice, "pause", attempt)).attempt!;
    const resumed = (await transition(alice, "resume", paused)).attempt!;
    await expect(transition(alice, "pause", attempt)).rejects.toMatchObject({ code: "40001" });
    expect((await transition(alice, "pause", resumed)).attempt?.["status"]).toBe("paused");
  });

  it("cancel produces no credit and permits a fresh attempt", async () => {
    const attempt = (await start()).attempt!;
    await advanceRunning(attempt["id"] as string, 5);
    const cancelled = await transition(alice, "cancel", attempt);
    expect(cancelled.attempt?.["status"]).toBe("cancelled");
    expect(cancelled.event).toBeNull();
    expect((await start()).attempt?.["id"]).not.toBe(attempt["id"]);
  });

  it("returns null when no session exists", async () => {
    expect((await asUser(alice, "get")).attempt).toBeNull();
  });

  it("does not disclose another account's session on lookup", async () => {
    const attempt = (await start()).attempt!;
    expect((await asUser(bob, "get", attempt["id"] as string)).attempt).toBeNull();
  });

  it("paused completion cannot count time spent paused", async () => {
    const attempt = (await start(alice, 900)).attempt!;
    await advanceRunning(attempt["id"] as string, 2);
    const paused = (await transition(alice, "pause", attempt)).attempt!;
    await expect(transition(alice, "complete", paused)).rejects.toMatchObject({ code: "22023" });
    expect(await db`select id from public.focus_sessions where user_id=${alice}`).toHaveLength(0);
  });

  it("expires a session during recovery without credit", async () => {
    const attempt = (await start()).attempt!;
    await db`update public.validated_focus_attempts set expires_at=clock_timestamp()-interval '1 second' where id=${attempt["id"] as string}`;
    const recovered = await asUser(alice, "get", attempt["id"] as string);
    expect(recovered.attempt?.["status"]).toBe("expired");
    expect(recovered.event).toBeNull();
  });

  it("applies the daily cap per user rather than globally", async () => {
    await db`update public.validated_focus_config set daily_limit_minutes=1 where id=true`;
    for (const user of [alice, bob]) {
      const attempt = (await start(user)).attempt!;
      await advanceRunning(attempt["id"] as string, 5);
      expect((await transition(user, "complete", attempt)).event?.["competitive_xp"]).toBe(1);
    }
  });

  it("recovers the completed event after a lost response", async () => {
    const attempt = (await start()).attempt!;
    await advanceRunning(attempt["id"] as string, 5);
    const completed = await transition(alice, "complete", attempt);
    const recovered = await asUser(alice, "get", attempt["id"] as string);
    expect(recovered.event?.["id"]).toBe(completed.event?.["id"]);
  });

  it("enforces the actual 240-minute UTC cap", async () => {
    const credits: number[] = [];
    for (let i = 0; i < 6; i++) {
      const attempt = (await start(alice, 2700)).attempt!;
      await advanceRunning(attempt["id"] as string, 45);
      const completed = await transition(alice, "complete", attempt);
      credits.push(completed.event?.["competitive_xp"] as number);
    }
    expect(credits).toEqual([45, 45, 45, 45, 45, 15]);
    expect(credits.reduce((sum, value) => sum + value, 0)).toBe(240);
  });

  it("applies RLS to direct reads under ordinary authenticated roles", async () => {
    const own = (await start(alice)).attempt!;
    const other = (await start(bob)).attempt!;
    const visible = await db.begin(async (sql) => {
      await sql`select set_config('request.jwt.claim.sub', ${alice}, true)`;
      await sql`set local role authenticated`;
      return sql`select id from public.validated_focus_attempts order by id`;
    });
    expect(visible.map((row) => row["id"])).toEqual([own["id"]]);
    expect(visible.some((row) => row["id"] === other["id"])).toBe(false);
  });

  it("applies RLS to competitive event reads across two identities", async () => {
    const own = (await start(alice)).attempt!;
    const other = (await start(bob)).attempt!;
    await advanceRunning(own["id"] as string, 5);
    await advanceRunning(other["id"] as string, 5);
    const ownEvent = (await transition(alice, "complete", own)).event!;
    const otherEvent = (await transition(bob, "complete", other)).event!;
    const visible = await db.begin(async (sql) => {
      await sql`select set_config('request.jwt.claim.sub', ${alice}, true)`;
      await sql`set local role authenticated`;
      return sql`select id from public.focus_competitive_events order by id`;
    });
    expect(visible.map((row) => row["id"])).toEqual([ownEvent["id"]]);
    expect(visible.some((row) => row["id"] === otherEvent["id"])).toBe(false);
  });

  it("keeps RPC and table privileges least-privilege for anon and authenticated", async () => {
    const [row] = await db`select
      has_function_privilege('anon', 'public.manage_validated_focus(text,uuid,integer,integer)', 'EXECUTE') as anon_rpc,
      has_function_privilege('service_role', 'public.manage_validated_focus(text,uuid,integer,integer)', 'EXECUTE') as service_rpc,
      has_function_privilege('authenticated', 'public.manage_validated_focus(text,uuid,integer,integer)', 'EXECUTE') as user_rpc,
      has_table_privilege('anon', 'public.focus_competitive_events', 'SELECT') as anon_select,
      has_table_privilege('authenticated', 'public.focus_competitive_events', 'INSERT') as user_insert,
      has_table_privilege('authenticated', 'public.focus_competitive_events', 'UPDATE') as user_update,
      has_table_privilege('authenticated', 'public.focus_competitive_events', 'DELETE') as user_delete`;
    expect(row).toMatchObject({
      anon_rpc: false,
      service_rpc: false,
      user_rpc: true,
      anon_select: false,
      user_insert: false,
      user_update: false,
      user_delete: false,
    });
  });
});

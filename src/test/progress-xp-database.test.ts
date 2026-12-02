// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import postgres from "postgres";
import { assertIsolatedPostgres, isolatedPgEnabled, isolatedPgOptions } from "./isolated-postgres";
import { MISSIONS, SESSION_XP } from "../lib/volta-data";

const alice = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const bob = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe.skipIf(!isolatedPgEnabled)("server-derived progress XP", () => {
  const db = postgres(isolatedPgOptions);
  const insertAsUser = (statement: string) =>
    db.begin(async (sql) => {
      await sql`select set_config('request.jwt.claim.sub', ${alice}, true)`;
      await sql`set local role authenticated`;
      return sql.unsafe(statement);
    });

  beforeAll(async () => {
    await assertIsolatedPostgres(db);
    await db`insert into auth.users(id,email) values
      (${alice},'alice@example.invalid'),(${bob},'bob@example.invalid') on conflict do nothing`;
  });
  beforeEach(async () => {
    await db`delete from public.focus_sessions where user_id in (${alice},${bob})`;
    await db`delete from public.mission_completions where user_id in (${alice},${bob})`;
  });
  afterAll(async () => {
    await db.end();
  });

  it.each([
    ["comece", 10],
    ["foco", 25],
    ["ciclo", 15],
  ] as const)("derives %s mission XP instead of accepting forged XP", async (key, reward) => {
    expect(MISSIONS.find((mission) => mission.key === key)?.xp).toBe(reward);
    const rows = await insertAsUser(`insert into public.mission_completions
      (user_id,mission_key,day,xp) values (auth.uid(),'${key}',current_date,2147483647)
      returning xp`);
    expect(rows[0]?.["xp"]).toBe(reward);
    expect(
      (await db`select xp from public.mission_completions where user_id=${alice}`)[0]?.["xp"],
    ).toBe(reward);
  });

  it("rejects unknown missions instead of allowing invented rewards", async () => {
    await expect(
      insertAsUser(`insert into public.mission_completions
      (user_id,mission_key,xp) values (auth.uid(),'invented',999999)`),
    ).rejects.toMatchObject({ code: "22023" });
    expect(await db`select id from public.mission_completions where user_id=${alice}`).toHaveLength(
      0,
    );
  });

  it("preserves the one-reward-per-mission-per-day rule", async () => {
    const statement = `insert into public.mission_completions
      (user_id,mission_key,day,xp) values (auth.uid(),'comece',current_date,999999)`;
    await insertAsUser(statement);
    await expect(insertAsUser(statement)).rejects.toMatchObject({ code: "23505" });
    expect(
      (
        await db`select sum(xp)::integer as xp from public.mission_completions where user_id=${alice}`
      )[0]?.["xp"],
    ).toBe(10);
  });

  it.each([2147483647, -100, 0, 20])(
    "derives 20 focus XP when the caller supplies %s",
    async (xp) => {
      expect(SESSION_XP).toBe(20);
      const rows = await insertAsUser(`insert into public.focus_sessions
      (user_id,minutes,xp) values (auth.uid(),5,${xp}) returning xp`);
      expect(rows[0]?.["xp"]).toBe(20);
      expect(
        (await db`select xp from public.focus_sessions where user_id=${alice}`)[0]?.["xp"],
      ).toBe(20);
    },
  );

  it.each(["focus_sessions", "mission_completions"])(
    "preserves owner isolation for %s",
    async (table) => {
      const columns = table === "focus_sessions" ? "minutes" : "mission_key";
      const value = table === "focus_sessions" ? "5" : "'comece'";
      await expect(
        insertAsUser(`insert into public.${table}(user_id,${columns},xp)
      values ('${bob}',${value},999999)`),
      ).rejects.toMatchObject({ code: "42501" });
    },
  );
});

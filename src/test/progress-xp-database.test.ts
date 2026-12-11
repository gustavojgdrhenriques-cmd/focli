// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import postgres from "postgres";
import { assertIsolatedPostgres, isolatedPgEnabled, isolatedPgOptions } from "./isolated-postgres";

const alice = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const bob = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe.skipIf(!isolatedPgEnabled)("verified progress rewards", () => {
  const db = postgres(isolatedPgOptions);
  const asUser = (statement: string, user = alice) => db.begin(async (sql) => {
    await sql`select set_config('request.jwt.claim.sub', ${user}, true)`;
    await sql`set local role authenticated`;
    return sql.unsafe(statement);
  });
  const complete = async (seconds = 300) => {
    const rows = await asUser(`select public.manage_validated_focus('start',null,${seconds},null) as result`);
    const attempt = rows[0]?.["result"].attempt as { id: string; revision: number };
    await db`update public.validated_focus_attempts set running_since=clock_timestamp() - ${`${seconds} seconds`}::interval where id=${attempt.id}`;
    return asUser(`select public.manage_validated_focus('complete','${attempt.id}',null,${attempt.revision}) as result`);
  };
  beforeAll(async () => {
    await assertIsolatedPostgres(db);
    await db`insert into auth.users(id,email) values (${alice},'alice@example.invalid'),(${bob},'bob@example.invalid') on conflict do nothing`;
  });
  beforeEach(async () => {
    await db`truncate public.focus_competitive_events,public.validated_focus_attempts cascade`;
    await db`delete from public.focus_sessions where user_id in (${alice},${bob})`;
    await db`delete from public.mission_completions where user_id in (${alice},${bob})`;
  });
  afterAll(async () => { await db.end(); });

  it.each(["comece","foco","ciclo"])("blocks forged %s claims and arbitrary dates", async (key) => {
    await expect(asUser(`insert into public.mission_completions(user_id,mission_key,day,xp) values (auth.uid(),'${key}','2099-01-01',999999)`)).rejects.toMatchObject({code:"42501"});
    await expect(asUser(`select public.claim_verified_mission('${key}')`)).rejects.toMatchObject({code:"22023"});
  });
  it("blocks forged focus sessions and edits of settled history", async () => {
    await expect(asUser("insert into public.focus_sessions(user_id,minutes,xp) values(auth.uid(),180,999999)")).rejects.toMatchObject({code:"42501"});
    await complete();
    await expect(asUser("update public.focus_sessions set minutes=180,xp=999999")).rejects.toMatchObject({code:"42501"});
    await expect(asUser("update public.mission_completions set day='2099-01-01',xp=999999")).rejects.toMatchObject({code:"42501"});
  });
  it.each([[300,20,10],[900,20,35]] as const)("awards official rewards for %i completed seconds", async (seconds,sessionXp,missionXp) => {
    await complete(seconds);
    expect((await db`select sum(xp)::integer as xp from public.focus_sessions where user_id=${alice}`)[0]?.["xp"]).toBe(sessionXp);
    expect((await db`select sum(xp)::integer as xp from public.mission_completions where user_id=${alice}`)[0]?.["xp"]).toBe(missionXp);
  });
  it("awards cycle 15 only once after a verified session today", async () => {
    await complete();
    expect((await asUser("select public.claim_verified_mission('ciclo') as created"))[0]?.["created"]).toBe(true);
    expect((await asUser("select public.claim_verified_mission('ciclo') as created"))[0]?.["created"]).toBe(false);
    expect((await db`select xp from public.mission_completions where user_id=${alice} and mission_key='ciclo'`)[0]?.["xp"]).toBe(15);
  });
  it("does not accept legacy claims or yesterday's session as today's evidence", async () => {
    await db`insert into public.focus_sessions(user_id,minutes,xp) values(${alice},5,20)`;
    await expect(asUser("select public.claim_verified_mission('ciclo')")).rejects.toMatchObject({code:"22023"});
    await complete();
    await db`update public.validated_focus_attempts set completed_at=clock_timestamp()-interval '1 day' where user_id=${alice}`;
    await expect(asUser("select public.claim_verified_mission('ciclo')")).rejects.toMatchObject({code:"22023"});
  });
  it("another user's completed session cannot unlock rewards or expose records", async () => {
    await complete();
    await expect(asUser("select public.claim_verified_mission('ciclo')",bob)).rejects.toMatchObject({code:"22023"});
    expect(await asUser("select * from public.focus_sessions",bob)).toHaveLength(0);
    expect(await asUser("select * from public.mission_completions",bob)).toHaveLength(0);
  });
  it("retries cannot duplicate sessions or mission rewards", async () => {
    const rows = await complete(900);
    const attempt = rows[0]?.["result"].attempt as {id:string;revision:number};
    await asUser(`select public.manage_validated_focus('complete','${attempt.id}',null,${attempt.revision})`);
    expect(await db`select id from public.focus_sessions where user_id=${alice}`).toHaveLength(1);
    expect(await db`select id from public.mission_completions where user_id=${alice}`).toHaveLength(2);
  });
});

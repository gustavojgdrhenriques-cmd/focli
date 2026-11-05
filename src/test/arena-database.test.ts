// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import postgres from "postgres";
import type {
  ArenaDuel,
  ArenaLeaderboard,
  ArenaReward,
  ArenaSeasonLeaderboard,
} from "@/lib/arena-contracts";
import { assertIsolatedPostgres, isolatedPgEnabled, isolatedPgOptions } from "./isolated-postgres";

const alice = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const bob = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const carol = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
const dave = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const bandUsers = Array.from(
  { length: 15 },
  (_, index) => `11111111-1111-4111-8111-${String(index + 1).padStart(12, "0")}`,
);

describe.skipIf(!isolatedPgEnabled)("Arena on isolated PostgreSQL", () => {
  const db = postgres({ ...isolatedPgOptions, max: 8 });
  const asUser = <T>(user: string, callback: (sql: postgres.TransactionSql) => Promise<T>) =>
    db.begin(async (sql) => {
      await sql`select set_config('request.jwt.claim.sub',${user},true)`;
      await sql`set local role authenticated`;
      return callback(sql);
    });
  const member = (user: string, handle: string, discoverable = true, ranked = true, duels = true) =>
    asUser(user, async (sql) => {
      const [row] =
        await sql`select public.arena_member(${handle},${discoverable},${ranked},${duels}) as value`;
      return row?.["value"];
    });
  const social = (
    user: string,
    action: string,
    target: string | null = null,
    query: string | null = null,
  ) =>
    asUser(user, async (sql) => {
      const [row] = await sql`select public.arena_social(${action},${target},${query}) as value`;
      return row?.["value"] as unknown;
    });
  const duel = <T = ArenaDuel>(
    user: string,
    action: string,
    id: string | null = null,
    opponent: string | null = null,
    goal: number | null = null,
    hours: number | null = null,
  ) =>
    asUser(user, async (sql) => {
      const [row] =
        await sql`select public.arena_duel(${action},${id},${opponent},${goal},${hours}) as value`;
      return row?.["value"] as T;
    });
  const friend = async (sender: string, recipient: string) => {
    await social(sender, "request", recipient);
    await social(recipient, "accept", sender);
  };
  const databaseNow = async (): Promise<Date> => {
    const [row] = await db`select clock_timestamp() as current_time`;
    const value = row?.["current_time"];
    if (!(value instanceof Date)) throw new Error("PostgreSQL clock unavailable");
    return value;
  };
  const currentWeekFixture = async (users: string[]): Promise<Date> => {
    const [row] = await db`select to_char(
      date_trunc('week',clock_timestamp() at time zone 'UTC'),'YYYY-MM-DD') as monday`;
    const eventAt = new Date(`${row?.["monday"]}T12:00:00.000Z`);
    const joinedAt = new Date(eventAt.getTime() - 24 * 60 * 60_000);
    for (const user of users) {
      await db`update public.arena_members set joined_at=${joinedAt} where user_id=${user}`;
    }
    return eventAt;
  };
  const credit = async (user: string, minutes: number, completedAt: Date) => {
    const started = new Date(completedAt.getTime() - minutes * 60_000);
    const [attempt] = await db`insert into public.validated_focus_attempts
      (user_id,selected_duration_seconds,status,started_at,completed_at,expires_at)
      values (${user},2700,'completed',${started},${completedAt},${new Date(completedAt.getTime() + 3600000)})
      returning id`;
    await db`insert into public.focus_competitive_events
      (user_id,attempt_id,eligible_minutes,competitive_date,created_at)
      values (${user},${attempt?.["id"]},${minutes},${completedAt.toISOString().slice(0, 10)},${completedAt})`;
  };
  const ascensionRule = async (version = 100) => {
    await db`insert into public.arena_rules(version,points_per_minute,promote_top_count,
      relegate_bottom_count,minimum_promotion_points,allocation_policy,season_duration_days,description)
      values (${version},1,0,0,300,'size_bands',14,'Ascensão: 1 ponto por minuto, mínimo 300')`;
    for (const [minimum, maximum, promotion, relegation] of [
      [1, 3, 0, 0],
      [4, 6, 1, 0],
      [7, 11, 2, 1],
      [12, 14, 2, 2],
      [15, null, 3, 3],
    ] as Array<[number, number | null, number, number]>) {
      await db`insert into public.arena_rule_bands
        (rule_version,min_participants,max_participants,promote_slots,relegate_slots)
        values (${version},${minimum},${maximum},${promotion},${relegation})`;
    }
  };
  const creditDays = async (user: string, total: number, lastDay: Date) => {
    let remaining = total;
    let day = 0;
    while (remaining > 0) {
      const minutes = Math.min(45, remaining);
      await credit(user, minutes, new Date(lastDay.getTime() - day * 86400000));
      remaining -= minutes;
      day += 1;
    }
  };
  const seedBandMembers = async () => {
    for (const [index, user] of bandUsers.entries()) {
      await db`insert into auth.users(id,email)
        values (${user},${`arena-band-${index}@example.invalid`}) on conflict do nothing`;
      await db`insert into public.arena_members(user_id,handle,league,ranked_visible)
        values (${user},${`band_${String(index).padStart(2, "0")}`},'prata',true)`;
    }
  };

  beforeAll(async () => {
    await assertIsolatedPostgres(db);
    await db`insert into auth.users(id,email) values
      (${alice},'arena-alice@example.invalid'),(${bob},'arena-bob@example.invalid'),
      (${carol},'arena-carol@example.invalid'),(${dave},'arena-dave@example.invalid')
      on conflict do nothing`;
  });
  beforeEach(async () => {
    await db`truncate public.arena_reward_grants,public.arena_season_close_audit,
      public.arena_season_results,public.arena_season_participants,public.arena_seasons,
      public.arena_rules,public.arena_duels,public.arena_friend_request_log,
      public.arena_friendships,public.arena_blocks,public.arena_members cascade`;
    await db`delete from public.focus_competitive_events where user_id in (${alice},${bob},${carol},${dave})`;
    await db`delete from public.validated_focus_attempts where user_id in (${alice},${bob},${carol},${dave})`;
    await db`delete from public.focus_competitive_events
      where user_id::text like '11111111-1111-4111-8111-%'`;
    await db`delete from public.validated_focus_attempts
      where user_id::text like '11111111-1111-4111-8111-%'`;
  });
  afterAll(async () => {
    await db.end();
  });

  it("denies direct table writes, reads and administrative functions", async () => {
    const [grants] = await db`select
      has_table_privilege('authenticated','public.arena_members','INSERT') as member_insert,
      has_table_privilege('authenticated','public.arena_reward_grants','SELECT') as reward_read,
      has_function_privilege('authenticated','public.arena_close_season(uuid)','EXECUTE') as close_season,
      has_function_privilege('authenticated','public.arena_finalize_due_duels(integer)','EXECUTE') as finalize_duels,
      has_function_privilege('service_role','public.arena_finalize_due_duels(integer)','EXECUTE') as service_finalize,
      has_schema_privilege('authenticated','arena_internal','USAGE') as internal_usage,
      has_function_privilege('anon','public.arena_rankings(text,date,text,integer,integer)','EXECUTE') as anon_rank`;
    expect(grants).toEqual({
      member_insert: false,
      reward_read: false,
      close_season: false,
      finalize_duels: false,
      service_finalize: true,
      internal_usage: false,
      anon_rank: false,
    });
    await expect(
      asUser(
        alice,
        (sql) => sql`insert into public.arena_members(user_id,handle)
      values (${alice},'fake')`,
      ),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("enables RLS on every new public Arena table", async () => {
    const tables = await db`select relname,relrowsecurity from pg_class
      where relnamespace='public'::regnamespace and relkind='r' and relname like 'arena_%'
      order by relname`;
    expect(tables).toHaveLength(13);
    expect(tables.every((table) => table["relrowsecurity"] === true)).toBe(true);
    await expect(
      asUser(alice, (sql) => sql`select * from public.arena_rules`),
    ).rejects.toMatchObject({ code: "42501" });
  });

  it("requires opt-in and keeps non-discoverable users out of search", async () => {
    await member(alice, "alice_arena", false, false, false);
    await member(bob, "bob_arena");
    expect(await social(bob, "search", null, "ali")).toEqual([]);
    await member(alice, "alice_arena", true, false, false);
    expect(await social(bob, "search", null, "ali")).toEqual([
      { userId: alice, handle: "alice_arena" },
    ]);
    await expect(member(carol, "Alice Mixed")).rejects.toMatchObject({ code: "22023" });
  });

  it("paginates weekly ranking from trusted events, excluding legacy XP and hidden members", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await member(carol, "carol_arena", true, false);
    const eventAt = await currentWeekFixture([alice, bob, carol]);
    await credit(alice, 5, eventAt);
    await credit(bob, 15, eventAt);
    await credit(carol, 45, eventAt);
    await db`insert into public.focus_sessions(user_id,minutes,xp) values (${alice},45,999999)`;
    const result = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rankings('global',null,null,1,0) as value`)[0]?.[
          "value"
        ] as ArenaLeaderboard,
    );
    expect(result.rows).toHaveLength(1);
    expect(result.total).toBe(2);
    expect(result.myRank).toBe(2);
    expect(result.rows[0]).toMatchObject({ userId: bob, minutes: 15, points: 15, rank: 1 });
    const next = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rankings('global',null,null,1,1) as value`)[0]?.[
          "value"
        ] as ArenaLeaderboard,
    );
    expect(next.rows[0]).toMatchObject({ userId: alice, minutes: 5, rank: 2 });
    const hidden = await asUser(
      carol,
      async (sql) =>
        (await sql`select public.arena_rankings() as value`)[0]?.["value"] as ArenaLeaderboard,
    );
    expect(hidden.myRank).toBeNull();
    expect(hidden.total).toBe(2);
  });

  it("applies stable UUID tie break and rejects invalid pagination", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    const eventAt = await currentWeekFixture([alice, bob]);
    await credit(alice, 5, eventAt);
    await credit(bob, 5, eventAt);
    const result = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rankings() as value`)[0]?.["value"] as ArenaLeaderboard,
    );
    expect(result.rows.map((x) => x.userId)).toEqual([alice, bob]);
    await expect(
      asUser(alice, (sql) => sql`select public.arena_rankings('global',null,null,100,0)`),
    ).rejects.toMatchObject({ code: "22023" });
  });

  it("prevents duplicate requests and allows only the recipient to accept", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    const [first, second] = await Promise.all([
      social(alice, "request", bob),
      social(alice, "request", bob),
    ]);
    expect(first).toMatchObject({ status: "pending" });
    expect(second).toMatchObject({ status: "pending" });
    await expect(social(alice, "accept", bob)).rejects.toMatchObject({ code: "42501" });
    expect(await social(bob, "accept", alice)).toMatchObject({ status: "accepted" });
    expect(await social(alice, "list")).toEqual(
      expect.arrayContaining([expect.objectContaining({ userId: bob, status: "accepted" })]),
    );
    expect(await db`select id from public.arena_friend_request_log`).toHaveLength(1);
  });

  it("blocking removes friendship and hides users and challenges", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await social(alice, "request", bob);
    await social(bob, "accept", alice);
    await social(bob, "block", alice);
    expect(await social(alice, "search", null, "bob")).toEqual([]);
    expect(await social(alice, "list")).toEqual([]);
    await expect(social(alice, "request", bob)).rejects.toMatchObject({ code: "42501" });
    await expect(duel(alice, "create", null, bob, 5, 1)).rejects.toMatchObject({ code: "42501" });
  });

  it("scores a duel only from validated attempts wholly inside its window, once", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await friend(alice, bob);
    const invited = await duel(alice, "create", null, bob, 20, 1);
    const clock = await databaseNow();
    await credit(alice, 20, new Date(clock.getTime() - 40 * 60_000));
    await expect(duel(alice, "accept", invited.id)).rejects.toMatchObject({ code: "42501" });
    await duel(bob, "accept", invited.id);
    await db`update public.arena_duels set accepted_at=clock_timestamp()-interval '30 minutes'
      where id=${invited.id}`;
    await credit(alice, 5, new Date(clock.getTime() - 10 * 60_000));
    await credit(bob, 10, new Date(clock.getTime() - 5 * 60_000));
    await db`update public.arena_duels set ends_at=clock_timestamp()-interval '1 second' where id=${invited.id}`;
    const [first, retry] = await Promise.all([
      duel(alice, "finish", invited.id),
      duel(bob, "finish", invited.id),
    ]);
    expect(first).toMatchObject({
      status: "completed",
      inviter_minutes: 5,
      opponent_minutes: 10,
      winner: bob,
    });
    expect(retry.winner).toBe(bob);
  });

  it("rejects a second simultaneous duel for either participant", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await member(carol, "carol_arena");
    await friend(alice, bob);
    await friend(carol, bob);
    const a = await duel(alice, "create", null, bob, 5, 1);
    const b = await duel(carol, "create", null, bob, 5, 1);
    await duel(bob, "accept", a.id);
    await expect(duel(bob, "accept", b.id)).rejects.toMatchObject({ code: "23505" });
  });

  it("requires accepted friendship and opt-in from both sides before invitation", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await expect(duel(alice, "create", null, bob, 5, 1)).rejects.toMatchObject({ code: "42501" });
    await social(alice, "request", bob);
    await expect(duel(alice, "create", null, bob, 5, 1)).rejects.toMatchObject({ code: "42501" });
    await social(bob, "accept", alice);
    await member(alice, "alice_arena", true, true, false);
    await expect(duel(alice, "create", null, bob, 5, 1)).rejects.toMatchObject({ code: "42501" });
    await member(alice, "alice_arena");
    expect((await duel(alice, "create", null, bob, 5, 1)).status).toBe("invited");
  });

  it("does not create a duel after a concurrent friendship removal", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await friend(alice, bob);
    const [removal, invitation] = await Promise.allSettled([
      social(bob, "remove", alice),
      duel(alice, "create", null, bob, 5, 1),
    ]);
    expect(removal.status).toBe("fulfilled");
    if (invitation.status === "fulfilled") {
      expect(invitation.value.status).toBe("invited");
      const [saved] =
        await db`select status from public.arena_duels where id=${invitation.value.id}`;
      expect(saved?.["status"]).toBe("cancelled");
    } else {
      expect(invitation.reason).toMatchObject({ code: "42501" });
    }
    await expect(duel(alice, "create", null, bob, 5, 1)).rejects.toMatchObject({ code: "42501" });
    expect(
      await db`select id from public.arena_duels where status in ('invited','active')`,
    ).toHaveLength(0);
  });

  it("cancels active duels when either participant blocks the other", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await friend(alice, bob);
    const challenge = await duel(alice, "create", null, bob, 5, 1);
    await duel(bob, "accept", challenge.id);
    await social(alice, "block", bob);
    expect((await duel<ArenaDuel[]>(bob, "list")).find((d) => d.id === challenge.id)?.status).toBe(
      "cancelled",
    );
    await expect(duel(bob, "create", null, alice, 5, 1)).rejects.toMatchObject({ code: "42501" });
  });

  it("revokes duel consent when friendship or duel opt-in is withdrawn", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await friend(alice, bob);
    const pending = await duel(alice, "create", null, bob, 5, 1);
    await social(bob, "remove", alice);
    expect((await duel<ArenaDuel[]>(alice, "list")).find((d) => d.id === pending.id)?.status).toBe(
      "cancelled",
    );
    await expect(duel(bob, "accept", pending.id)).rejects.toMatchObject({ code: "22023" });
    await friend(alice, bob);
    const active = await duel(alice, "create", null, bob, 5, 1);
    await duel(bob, "accept", active.id);
    await member(bob, "bob_arena", true, true, false);
    expect((await duel<ArenaDuel[]>(alice, "list")).find((d) => d.id === active.id)?.status).toBe(
      "cancelled",
    );
  });

  it("marks stale invitations expired without inventing an accepted state", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await friend(alice, bob);
    const invitation = await duel(alice, "create", null, bob, 5, 1);
    await db`update public.arena_duels set invited_at=clock_timestamp()-interval '49 hours'
      where id=${invitation.id}`;
    expect((await duel<ArenaDuel[]>(bob, "list")).find((d) => d.id === invitation.id)?.status).toBe(
      "expired",
    );
    await expect(duel(bob, "accept", invitation.id)).rejects.toMatchObject({ code: "22023" });
  });

  it("serializes an invitation cancellation against recipient acceptance", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await friend(alice, bob);
    const invitation = await duel(alice, "create", null, bob, 5, 1);
    const [cancellation, acceptance] = await Promise.allSettled([
      duel(alice, "cancel", invitation.id),
      duel(bob, "accept", invitation.id),
    ]);
    const [saved] = await db`select status from public.arena_duels where id=${invitation.id}`;
    expect(["cancelled", "active"]).toContain(saved?.["status"]);
    expect([cancellation.status, acceptance.status].sort()).toEqual(["fulfilled", "rejected"]);
    if (saved?.["status"] === "cancelled") {
      expect(cancellation.status).toBe("fulfilled");
      await expect(duel(bob, "accept", invitation.id)).rejects.toMatchObject({ code: "22023" });
    } else {
      expect(acceptance.status).toBe("fulfilled");
      await expect(duel(alice, "cancel", invitation.id)).rejects.toMatchObject({ code: "42501" });
    }
  });

  it("finalizes an overdue duel on participant read and keeps the result immutable", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await friend(alice, bob);
    const invitation = await duel(alice, "create", null, bob, 5, 1);
    await duel(bob, "accept", invitation.id);
    await db`update public.arena_duels set ends_at=clock_timestamp()-interval '1 second'
      where id=${invitation.id}`;
    const [aliceList, bobList] = await Promise.all([
      duel<ArenaDuel[]>(alice, "list"),
      duel<ArenaDuel[]>(bob, "list"),
    ]);
    const first = aliceList.find((d) => d.id === invitation.id);
    const second = bobList.find((d) => d.id === invitation.id);
    expect(first).toMatchObject({ status: "completed", inviter_minutes: 0, opponent_minutes: 0 });
    expect(second?.finalized_at).toEqual(first?.finalized_at);
    expect((await duel(alice, "finish", invitation.id)).finalized_at).toEqual(first?.finalized_at);
  });

  it("runs bounded service-only finalization repeatedly without duplicate rewards", async () => {
    const runBatch = () =>
      db.begin(async (sql) => {
        await sql`set local role service_role`;
        return sql`select public.arena_finalize_due_duels(10) as result`;
      });
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await member(carol, "carol_arena");
    await friend(alice, bob);
    await friend(carol, bob);
    const active = await duel(alice, "create", null, bob, 5, 1);
    await duel(bob, "accept", active.id);
    const waiting = await duel(carol, "create", null, bob, 5, 1);
    const clock = await databaseNow();
    await db`update public.arena_members set joined_at=${new Date(clock.getTime() - 3600000)}
      where user_id=${alice}`;
    await db`update public.arena_duels set accepted_at=${new Date(clock.getTime() - 1800000)},
      ends_at=${new Date(clock.getTime() - 1000)} where id=${active.id}`;
    await db`update public.arena_duels set invited_at=clock_timestamp()-interval '49 hours'
      where id=${waiting.id}`;
    await credit(alice, 5, new Date(clock.getTime() - 300000));
    await expect(
      asUser(alice, (sql) => sql`select public.arena_finalize_due_duels(10)`),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(db`select public.arena_finalize_due_duels(101)`).rejects.toMatchObject({
      code: "22023",
    });
    await Promise.all([runBatch(), runBatch()]);
    expect(
      await db`select id,status,winner from public.arena_duels where id in (${active.id},${waiting.id}) order by id`,
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: active.id, status: "completed", winner: alice }),
        expect.objectContaining({ id: waiting.id, status: "expired", winner: null }),
      ]),
    );
    const completed = await duel(alice, "finish", active.id);
    expect((await runBatch())[0]?.["result"]).toEqual({
      examinedActive: 0,
      expiredInvitations: 0,
    });
    expect((await duel(alice, "finish", active.id)).finalized_at).toEqual(completed.finalized_at);
    await asUser(alice, (sql) => sql`select public.arena_rewards_for_user()`);
    await asUser(alice, (sql) => sql`select public.arena_rewards_for_user()`);
    expect(
      await db`select reward_code from public.arena_reward_grants where user_id=${alice} order by reward_code`,
    ).toEqual([{ reward_code: "duel_winner" }, { reward_code: "first_focus" }]);
  });

  it("requires complete immutable bands and exactly 14 UTC days for Ascensão", async () => {
    await ascensionRule();
    await expect(db`insert into public.arena_seasons(name,starts_at,ends_at,rule_version)
      values ('Short','2026-11-09T00:00:00Z','2026-11-22T00:00:00Z',100)`).rejects.toMatchObject({
      code: "22023",
    });
    const [season] = await db`insert into public.arena_seasons(name,starts_at,ends_at,rule_version)
      values ('Ascensão','2026-11-09T00:00:00Z','2026-11-23T00:00:00Z',100)
      returning starts_at,ends_at`;
    expect(
      new Date(season?.["ends_at"] as Date).getTime() -
        new Date(season?.["starts_at"] as Date).getTime(),
    ).toBe(14 * 86400000);
    await expect(db`update public.arena_rule_bands set promote_slots=2
      where rule_version=100 and min_participants=4`).rejects.toMatchObject({ code: "23514" });
    await expect(db`insert into public.arena_rule_bands
      (rule_version,min_participants,max_participants,promote_slots,relegate_slots)
      values (100,20,null,3,3)`).rejects.toMatchObject({ code: "23514" });
    for (const version of [101, 102]) {
      await db`insert into public.arena_rules(version,points_per_minute,promote_top_count,
        relegate_bottom_count,minimum_promotion_points,allocation_policy,season_duration_days,description)
        values (${version},1,0,0,300,'size_bands',14,'Incomplete test rule')`;
    }
    await db`insert into public.arena_rule_bands
      (rule_version,min_participants,max_participants,promote_slots,relegate_slots)
      values (101,1,3,0,0),(101,5,null,1,0),(102,1,4,0,0),(102,4,null,1,0)`;
    for (const version of [101, 102]) {
      await expect(db`insert into public.arena_seasons(name,starts_at,ends_at,rule_version)
        values ('Invalid bands','2027-01-01T00:00:00Z','2027-01-15T00:00:00Z',${version})`).rejects.toMatchObject(
        { code: "22023" },
      );
    }
  });

  it("selects versioned slots at every league-size boundary and applies Bronze/Mestre caps", async () => {
    await ascensionRule();
    await seedBandMembers();
    const cases = [
      [3, 0, 0],
      [4, 1, 0],
      [6, 1, 0],
      [7, 2, 1],
      [11, 2, 1],
      [12, 2, 2],
      [14, 2, 2],
      [15, 3, 3],
    ];
    for (const [index, [size, promotion, relegation]] of cases.entries()) {
      const startsAt = new Date(Date.UTC(2026, 0, 1 + index * 15));
      const endsAt = new Date(startsAt.getTime() + 14 * 86400000);
      const [season] = await db`insert into public.arena_seasons
        (name,starts_at,ends_at,rule_version)
        values (${`Band ${size}`},${startsAt},${endsAt},100) returning id`;
      for (const user of bandUsers.slice(0, size)) {
        await db`insert into public.arena_season_participants(season_id,user_id,league,enrolled_at)
          values (${season?.["id"]},${user},'prata',${startsAt})`;
      }
      const [row] = await db`select league_size,promotion_slots,relegation_slots
        from arena_internal.season_scores(${season?.["id"]},${endsAt}) limit 1`;
      expect([
        Number(row?.["league_size"]),
        row?.["promotion_slots"],
        row?.["relegation_slots"],
      ]).toEqual([size, promotion, relegation]);
    }
    for (const [index, leagueName] of ["bronze", "mestre"].entries()) {
      const startsAt = new Date(Date.UTC(2026, 4, 1 + index * 15));
      const endsAt = new Date(startsAt.getTime() + 14 * 86400000);
      const [season] = await db`insert into public.arena_seasons
        (name,starts_at,ends_at,rule_version)
        values (${leagueName},${startsAt},${endsAt},100) returning id`;
      for (const user of bandUsers) {
        await db`insert into public.arena_season_participants(season_id,user_id,league,enrolled_at)
          values (${season?.["id"]},${user},${leagueName},${startsAt})`;
      }
      const [row] = await db`select promotion_slots,relegation_slots
        from arena_internal.season_scores(${season?.["id"]},${endsAt}) limit 1`;
      expect([row?.["promotion_slots"], row?.["relegation_slots"]]).toEqual(
        leagueName === "bronze" ? [3, 0] : [0, 3],
      );
    }
  });

  it("matches live and closed Ascensão ranking after delayed activation and preserves privacy", async () => {
    await ascensionRule();
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await member(carol, "carol_arena", true, false, true);
    await member(dave, "dave_arena");
    const clock = await databaseNow();
    await db`update public.arena_members set joined_at=${new Date(clock.getTime() - 10 * 86400000)}
      where user_id in (${alice},${bob},${carol},${dave})`;
    const startsAt = new Date(clock.getTime() - 14 * 86400000 + 6000);
    const endsAt = new Date(startsAt.getTime() + 14 * 86400000);
    const [season] = await db`insert into public.arena_seasons(name,starts_at,ends_at,rule_version)
      values ('Ascensão',${startsAt},${endsAt},100) returning id`;
    await creditDays(bob, 300, new Date(clock.getTime() - 3 * 86400000));
    await creditDays(alice, 300, new Date(clock.getTime() - 2 * 86400000));
    await creditDays(carol, 299, new Date(clock.getTime() - 86400000));
    await db`select public.arena_activate_season(${season?.["id"]})`;
    const [enrollment] = await db`select enrolled_at from public.arena_season_participants
      where season_id=${season?.["id"]} and user_id=${bob}`;
    expect(new Date(enrollment?.["enrolled_at"] as Date).getTime()).toBe(
      clock.getTime() - 10 * 86400000,
    );
    const live = await asUser(
      bob,
      async (sql) =>
        (
          await sql`select public.arena_season_standings(${season?.["id"]},'bronze',20,0) as value`
        )[0]?.["value"] as {
          leagueSize: number;
          promotionSlots: number;
          relegationSlots: number;
          visibleTotal: number;
          myRank: number;
          myPoints: number;
          pointsToEligibility: number;
          rows: Array<{ userId: string; points: number; rank: number; reachedAt: string | null }>;
        },
    );
    expect(live).toMatchObject({
      leagueSize: 4,
      promotionSlots: 1,
      relegationSlots: 0,
      visibleTotal: 3,
      myRank: 1,
      myPoints: 300,
      pointsToEligibility: 0,
    });
    expect(live.rows.map((row) => [row.userId, row.points, row.rank])).toEqual([
      [bob, 300, 1],
      [alice, 300, 2],
      [dave, 0, 4],
    ]);
    const privateView = await asUser(
      carol,
      async (sql) =>
        (
          await sql`select public.arena_season_standings(${season?.["id"]},'bronze',20,0) as value`
        )[0]?.["value"] as {
          myRank: number;
          myPoints: number;
          pointsToEligibility: number;
          rows: Array<{ userId: string }>;
        },
    );
    expect(privateView).toMatchObject({ myRank: 3, myPoints: 299, pointsToEligibility: 1 });
    expect(privateView.rows.map((row) => row.userId)).toContain(carol);
    await expect(
      asUser(
        carol,
        (sql) =>
          sql`select * from arena_internal.season_scores(${season?.["id"]},clock_timestamp())`,
      ),
    ).rejects.toMatchObject({ code: "42501" });
    await db`select pg_sleep(greatest(0,(select extract(epoch from ends_at-clock_timestamp())+0.1
      from public.arena_seasons where id=${season?.["id"]})))`;
    const [first, retry] = await Promise.all([
      db`select public.arena_close_season(${season?.["id"]}) as value`,
      db`select public.arena_close_season(${season?.["id"]}) as value`,
    ]);
    expect(first?.[0]?.["value"]).toMatchObject({ status: "closed", participants: 4 });
    expect(retry?.[0]?.["value"]).toMatchObject({ status: "closed", participants: 4 });
    const final = await db`select user_id,points,league_rank,league_after,league_size,
      promotion_slots,relegation_slots,tie_reached_at
      from public.arena_season_results where season_id=${season?.["id"]} order by league_rank`;
    expect(
      final.map((row) => [row["user_id"], Number(row["points"]), Number(row["league_rank"])]),
    ).toEqual([
      [bob, 300, 1],
      [alice, 300, 2],
      [carol, 299, 3],
      [dave, 0, 4],
    ]);
    expect(final[0]?.["league_after"]).toBe("prata");
    expect(final[1]?.["league_after"]).toBe("bronze");
    expect(final[0]?.["tie_reached_at"]).toEqual(new Date(live.rows[0]?.reachedAt ?? ""));
    expect(final.every((row) => row["league_size"] === 4 && row["promotion_slots"] === 1)).toBe(
      true,
    );
    expect(await db`select season_id from public.arena_season_close_audit`).toHaveLength(1);
    const rewards = await asUser(
      bob,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    expect(rewards.find((reward) => reward.code === "league_promotion")).toMatchObject({
      kind: "cosmetic",
      unlocked: true,
    });
    expect(rewards.every((reward) => ["medal", "title", "cosmetic"].includes(reward.kind))).toBe(
      true,
    );
  }, 15000);

  it("leaves a promotion vacancy at 299 points and relegates only the eligible bottom slot", async () => {
    await ascensionRule();
    await seedBandMembers();
    const clock = await databaseNow();
    const startsAt = new Date(clock.getTime() - 14 * 86400000 - 1000);
    const endsAt = new Date(startsAt.getTime() + 14 * 86400000);
    const [season] = await db`insert into public.arena_seasons
      (name,starts_at,ends_at,rule_version)
      values ('Seven players',${startsAt},${endsAt},100) returning id`;
    for (const user of bandUsers.slice(0, 7)) {
      await db`update public.arena_members set joined_at=${startsAt} where user_id=${user}`;
      await db`insert into public.arena_season_participants(season_id,user_id,league,enrolled_at)
        values (${season?.["id"]},${user},'prata',${startsAt})`;
    }
    await creditDays(bandUsers[0]!, 300, new Date(clock.getTime() - 3 * 86400000));
    await creditDays(bandUsers[1]!, 299, new Date(clock.getTime() - 2 * 86400000));
    await db`update public.arena_seasons set status='active' where id=${season?.["id"]}`;
    await db`select public.arena_close_season(${season?.["id"]})`;
    const results = await db`select user_id,points,league_rank,movement,league_after,
      promotion_slots,relegation_slots from public.arena_season_results
      where season_id=${season?.["id"]} order by league_rank`;
    expect(results[0]).toMatchObject({
      user_id: bandUsers[0],
      movement: "promoted",
      league_after: "ouro",
      promotion_slots: 2,
      relegation_slots: 1,
    });
    expect(results[1]).toMatchObject({ user_id: bandUsers[1], movement: "retained" });
    expect(Number(results[1]?.["points"])).toBe(299);
    expect(results.filter((row) => row["movement"] === "promoted")).toHaveLength(1);
    expect(results.filter((row) => row["movement"] === "relegated")).toHaveLength(1);
    expect(results[6]).toMatchObject({ movement: "relegated", league_after: "bronze" });
  });

  it("does not include pre-enrollment focus in the weekly overview", async () => {
    const before = await databaseNow();
    await credit(alice, 5, before);
    await member(alice, "alice_arena");
    const first = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_overview() as value`)[0]?.["value"] as {
          weeklyMinutes: number;
        },
    );
    expect(first.weeklyMinutes).toBe(0);
    await credit(alice, 5, await databaseNow());
    const after = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_overview() as value`)[0]?.["value"] as {
          weeklyMinutes: number;
        },
    );
    expect(after.weeklyMinutes).toBe(5);
  });

  it("creates an immutable season snapshot and closes idempotently", async () => {
    await member(alice, "alice_arena");
    await member(bob, "bob_arena");
    await db`update public.arena_members set joined_at=clock_timestamp()-interval '1 day'
      where user_id in (${alice},${bob})`;
    await db`insert into public.arena_rules(version,points_per_minute,promote_top_count,
      relegate_bottom_count,minimum_promotion_points,description)
      values (1,2,1,0,5,'Synthetic test rule')`;
    const [season] = await db`insert into public.arena_seasons(name,starts_at,ends_at,rule_version)
      values ('Synthetic',clock_timestamp()-interval '1 day',clock_timestamp()+interval '5 seconds',1)
      returning id`;
    await expect(db`insert into public.arena_seasons(name,starts_at,ends_at,rule_version)
      values ('Overlapping',clock_timestamp(),clock_timestamp()+interval '2 hours',1)`).rejects.toMatchObject(
      { code: "23P01" },
    );
    await db`select public.arena_activate_season(${season?.["id"]})`;
    await db`update public.arena_season_participants
      set enrolled_at=clock_timestamp()-interval '1 day' where season_id=${season?.["id"]}`;
    const clock = await databaseNow();
    await credit(alice, 5, new Date(clock.getTime() - 30 * 60_000));
    await credit(bob, 10, new Date(clock.getTime() - 15 * 60_000));
    await db`select pg_sleep(greatest(0,(select extract(epoch from ends_at-clock_timestamp())+0.1
      from public.arena_seasons where id=${season?.["id"]})))`;
    const [[first], [second]] = await Promise.all([
      db`select public.arena_close_season(${season?.["id"]}) as value`,
      db`select public.arena_close_season(${season?.["id"]}) as value`,
    ]);
    expect(first?.["value"]).toMatchObject({ status: "closed", participants: 2 });
    expect(second?.["value"]).toMatchObject({ status: "closed", participants: 2 });
    const results = await db`select user_id,points,league_after from public.arena_season_results
      where season_id=${season?.["id"]} order by points desc`;
    expect(results.map((x) => [x["user_id"], Number(x["points"]), x["league_after"]])).toEqual([
      [bob, 20, "prata"],
      [alice, 10, "bronze"],
    ]);
    expect(await db`select season_id from public.arena_season_close_audit`).toHaveLength(1);
    const history = await asUser(
      alice,
      async (sql) =>
        (
          await sql`select public.arena_season_leaderboard(${season?.["id"]},'bronze',20,0) as value`
        )[0]?.["value"] as ArenaSeasonLeaderboard,
    );
    expect(history.rows.map((x) => x.userId)).toEqual([bob, alice]);
    await expect(
      db`update public.arena_rules set points_per_minute=99 where version=1`,
    ).rejects.toMatchObject({ code: "23514" });
  }, 15000);

  it("enrolls members joining an already active season", async () => {
    await member(alice, "alice_arena");
    await db`insert into public.arena_rules(version,points_per_minute,promote_top_count,
      relegate_bottom_count,minimum_promotion_points,description)
      values (2,1,1,0,5,'Synthetic active season')`;
    const [season] = await db`insert into public.arena_seasons(name,starts_at,ends_at,rule_version)
      values ('Active',clock_timestamp()-interval '1 hour',clock_timestamp()+interval '1 day',2)
      returning id`;
    await db`select public.arena_activate_season(${season?.["id"]})`;
    await member(bob, "bob_arena");
    const participants = await db`select user_id from public.arena_season_participants
      where season_id=${season?.["id"]} order by user_id`;
    expect(participants.map((x) => x["user_id"])).toEqual([alice, bob]);
    const info = await asUser(
      bob,
      async (sql) =>
        (await sql`select public.arena_season_info() as value`)[0]?.["value"] as {
          season: { id: string; ruleVersion: number };
          myResult: null;
        },
    );
    expect(info.season).toMatchObject({ id: season?.["id"], ruleVersion: 2 });
    expect(info.myResult).toBeNull();
  });

  it("uses exact prefix matching for private handles and enforces weekly league input", async () => {
    await member(alice, "abc_one");
    await member(bob, "abcxone");
    expect(await social(carol, "search", null, "abc_")).toEqual([
      { userId: alice, handle: "abc_one" },
    ]);
    await expect(
      asUser(alice, (sql) => sql`select public.arena_rankings('league',null,null,20,0)`),
    ).rejects.toMatchObject({ code: "22023" });
  });

  it("grants the seven-day reward only for distinct validated UTC days", async () => {
    await member(alice, "alice_arena");
    await db`update public.arena_members set joined_at='2026-09-30T00:00:00Z'
      where user_id=${alice}`;
    for (let day = 1; day <= 7; day++) {
      await credit(alice, 5, new Date(`2026-10-0${day}T12:00:00.000Z`));
    }
    const rewards = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    expect(
      rewards
        .filter((x) => x.unlocked)
        .map((x) => x.code)
        .sort(),
    ).toEqual(["first_focus", "seven_days"]);
  });

  it("grants rewards from server evidence and retries without duplicates", async () => {
    await member(alice, "alice_arena");
    await db`update public.arena_members set joined_at='2026-10-01T00:00:00Z'
      where user_id=${alice}`;
    await credit(alice, 5, new Date("2026-10-02T12:00:00.000Z"));
    const [ordering] = await db`select m.joined_at < e.created_at as after_opt_in
      from public.arena_members m join public.focus_competitive_events e on e.user_id=m.user_id
      where m.user_id=${alice}`;
    expect(ordering?.["after_opt_in"]).toBe(true);
    const first = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    const second = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    expect(first).toHaveLength(4);
    expect(first.filter((x) => x.unlocked).map((x) => x.code)).toEqual(["first_focus"]);
    expect(first.find((x) => x.code === "duel_winner")).toMatchObject({
      unlocked: false,
      grantedAt: null,
    });
    expect(second).toEqual(first);
    expect(
      await db`select reward_code from public.arena_reward_grants where user_id=${alice}`,
    ).toHaveLength(1);
  });

  it("does not grant Arena rewards for focus before opt-in", async () => {
    // JS dates have millisecond precision; PostgreSQL stores the join instant in microseconds.
    await credit(alice, 5, new Date("2026-10-02T00:00:00.000Z"));
    const before = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    expect(before).toHaveLength(4);
    expect(before.every((reward) => !reward.unlocked)).toBe(true);
    await member(alice, "alice_arena");
    await db`update public.arena_members set joined_at='2026-10-02T00:00:00.000500Z'
      where user_id=${alice}`;
    const [ordering] = await db`select e.created_at < m.joined_at as before_opt_in
      from public.arena_members m join public.focus_competitive_events e on e.user_id=m.user_id
      where m.user_id=${alice}`;
    expect(ordering?.["before_opt_in"]).toBe(true);
    const after = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    expect(after.every((reward) => !reward.unlocked)).toBe(true);
    await credit(alice, 5, new Date("2026-10-03T12:00:00.000Z"));
    const earned = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    expect(earned.filter((reward) => reward.unlocked).map((reward) => reward.code)).toEqual([
      "first_focus",
    ]);
  });

  it("integrates two opted-in accounts through friendship, trusted focus, duel and privacy", async () => {
    const initial = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_overview() as value`)[0]?.["value"] as {
          member: unknown;
        },
    );
    expect(initial.member).toBeNull();
    await member(bob, "bob_arena", true, true, true);
    await expect(social(alice, "request", bob)).rejects.toMatchObject({ code: "42501" });
    expect(await db`select id from public.arena_friend_request_log`).toHaveLength(0);
    await member(alice, "alice_arena", false, false, false);
    expect(await social(bob, "search", null, "ali")).toEqual([]);
    expect(await social(alice, "search", null, "bob")).toEqual([
      { userId: bob, handle: "bob_arena" },
    ]);
    await friend(alice, bob);
    await expect(duel(alice, "create", null, bob, 5, 1)).rejects.toMatchObject({ code: "42501" });

    await member(alice, "alice_arena", true, true, true);
    const invitation = await duel(alice, "create", null, bob, 5, 1);
    await expect(duel(alice, "accept", invitation.id)).rejects.toMatchObject({ code: "42501" });
    expect((await duel(bob, "accept", invitation.id)).status).toBe("active");

    const attempt = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.manage_validated_focus('start',null,300,null) as value`)[0]?.[
          "value"
        ] as { attempt: { id: string; revision: number } },
    );
    await db`update public.validated_focus_attempts
      set running_since=clock_timestamp()-interval '5 minutes'
      where id=${attempt.attempt.id}`;
    const completion = await asUser(
      alice,
      async (sql) =>
        (
          await sql`select public.manage_validated_focus('complete',${attempt.attempt.id},null,${attempt.attempt.revision}) as value`
        )[0]?.["value"] as { event: { eligible_minutes: number; id: string } },
    );
    expect(completion.event.eligible_minutes).toBe(5);
    expect(
      await db`select id from public.focus_competitive_events where user_id=${alice}`,
    ).toHaveLength(1);

    const board = await asUser(
      bob,
      async (sql) =>
        (await sql`select public.arena_rankings('global',null,null,1,0) as value`)[0]?.[
          "value"
        ] as ArenaLeaderboard,
    );
    expect(board.total).toBe(2);
    expect(board.myRank).toBe(2);
    expect(board.rows[0]).toMatchObject({ userId: alice, minutes: 5, points: 5, rank: 1 });

    await db`update public.arena_duels set ends_at=(
      select completed_at + interval '100 milliseconds' from public.validated_focus_attempts
      where id=${attempt.attempt.id}) where id=${invitation.id}`;
    await db`select pg_sleep(0.2)`;
    const [first, second] = await Promise.all([
      duel(alice, "finish", invitation.id),
      duel(bob, "finish", invitation.id),
    ]);
    expect(first).toMatchObject({ status: "completed", winner: alice, inviter_minutes: 5 });
    expect(second).toMatchObject({ status: "completed", winner: alice, inviter_minutes: 5 });
    const rewards = await asUser(
      alice,
      async (sql) =>
        (await sql`select public.arena_rewards_for_user() as value`)[0]?.["value"] as ArenaReward[],
    );
    expect(
      rewards
        .filter((reward) => reward.unlocked)
        .map((reward) => reward.code)
        .sort(),
    ).toEqual(["duel_winner", "first_focus"]);

    await member(alice, "alice_arena", false, false, false);
    const privateBoard = await asUser(
      bob,
      async (sql) =>
        (await sql`select public.arena_rankings() as value`)[0]?.["value"] as ArenaLeaderboard,
    );
    expect(privateBoard.rows.map((row) => row.userId)).toEqual([bob]);
    await social(bob, "block", alice);
    expect(await social(alice, "list")).toEqual([]);
    expect(await social(alice, "search", null, "bob")).toEqual([]);
    expect(await social(bob, "blocked")).toEqual([{ userId: alice, handle: null }]);
    expect(await social(alice, "blocked")).toEqual([]);
    await social(bob, "unblock", alice);
    expect(await social(bob, "blocked")).toEqual([]);
  });
});

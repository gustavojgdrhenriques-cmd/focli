// @vitest-environment node
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { aggregateFocus } from "@/lib/premium-policy";
import { isolatedPgEnabled, isolatedPgOptions, assertIsolatedPostgres } from "./isolated-postgres";
const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const J = "33333333-3333-4333-8333-333333333333";
const P = "44444444-4444-4444-8444-444444444444";
const steps = [
  { id: J, title: "Ler capítulo", done: false },
  { id: P, title: "Resolver exercícios", done: false },
];
describe.skipIf(!isolatedPgEnabled)(
  "isolated PostgreSQL: real migrations, simulated trusted identities",
  () => {
    const db = postgres(isolatedPgOptions);
    const asUser = async (id: string, action: (sql: postgres.TransactionSql) => Promise<void>) => {
      await db.begin(async (sql) => {
        await sql`select set_config('request.jwt.claim.sub',${id},true)`;
        await sql`set local role authenticated`;
        await action(sql);
      });
    };
    beforeAll(async () => {
      await assertIsolatedPostgres(db);
      await db`insert into auth.users(id,email) values (${A},'free@example.invalid'),(${B},'premium@example.invalid')`;
      await db`insert into public.premium_access_config(environment) values ('sandbox') on conflict (id) do update set environment='sandbox'`;
      await db`insert into public.subscriptions(user_id,stripe_subscription_id,stripe_customer_id,product_id,price_id,status,current_period_end,environment) values (${B},'isolated_simulated_subscription','isolated_customer','isolated_product','premium_monthly','active',now()+interval '1 day','sandbox')`;
    });
    afterAll(async () => {
      await db.end();
    });
    it("A is free, B is Premium from privileged sandbox fixture; users cannot alter grants", async () => {
      await asUser(A, async (sql) => {
        expect((await sql`select public.has_premium_access() as active`)[0]?.["active"]).toBe(
          false,
        );
      });
      await asUser(B, async (sql) => {
        expect((await sql`select public.has_premium_access() as active`)[0]?.["active"]).toBe(true);
      });
      await expect(
        asUser(A, async (sql) => {
          await sql`insert into public.subscriptions(user_id,stripe_subscription_id,stripe_customer_id,product_id,price_id,status) values (${A},'forged','forged','forged','premium_monthly','active')`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
      await expect(
        asUser(A, async (sql) => {
          await sql`update public.premium_access_config set environment='live'`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
    });
    it("B creates, orders, edits and completes a persisted journey across connections", async () => {
      await asUser(B, async (sql) => {
        await sql`insert into public.custom_journeys(id,user_id,title,steps) values (${J},${B},'Estudo',${sql.json(steps)})`;
      });
      await asUser(B, async (sql) => {
        await sql`update public.custom_journeys set title='Estudo editado',steps=${sql.json([...steps].reverse())},status='active',revision=1 where id=${J}`;
      });
      await asUser(B, async (sql) => {
        expect(
          (await sql`select title,steps,revision from public.custom_journeys where id=${J}`)[0],
        ).toMatchObject({ title: "Estudo editado", steps: [...steps].reverse(), revision: 1 });
      });
      await asUser(B, async (sql) => {
        await sql`update public.custom_journeys set steps=${sql.json([...steps].reverse().map((s) => ({ ...s, done: true })))},status='completed',revision=2 where id=${J}`;
      });
      const fresh = postgres(isolatedPgOptions);
      try {
        await fresh.begin(async (sql) => {
          await sql`select set_config('request.jwt.claim.sub',${B},true)`;
          await sql`set local role authenticated`;
          expect(
            (await sql`select status,revision from public.custom_journeys where id=${J}`)[0],
          ).toMatchObject({ status: "completed", revision: 2 });
        });
      } finally {
        await fresh.end();
      }
    });
    it("stale revisions fail rather than overwriting the journey", async () => {
      await expect(
        asUser(B, async (sql) => {
          await sql`update public.custom_journeys set title='Stale overwrite',revision=2 where id=${J}`;
        }),
      ).rejects.toMatchObject({ code: "40001" });
    });
    it("B creates, edits and completes a persisted weekly plan", async () => {
      const task = {
        id: J,
        title: "Matemática",
        day: "2026-10-17",
        done: false,
        priority_id: null,
        minutes: 25,
        steps: [],
      };
      await asUser(B, async (sql) => {
        await sql`insert into public.weekly_plans(id,user_id,week_start,tasks) values (${P},${B},'2026-10-12',${sql.json([task])})`;
      });
      await asUser(B, async (sql) => {
        await sql`update public.weekly_plans set tasks=${sql.json([{ ...task, title: "Matemática editada", done: true }])},revision=1 where id=${P}`;
      });
      await asUser(B, async (sql) => {
        expect(
          (await sql`select tasks,revision from public.weekly_plans where id=${P}`)[0],
        ).toMatchObject({
          tasks: [{ ...task, title: "Matemática editada", done: true }],
          revision: 1,
        });
      });
    });
    it("A cannot read/update/delete B documents or read private history/profile", async () => {
      await asUser(B, async (sql) => {
        await sql`insert into public.focus_sessions(user_id,minutes) values (${B},25)`;
      });
      await asUser(A, async (sql) => {
        expect(await sql`select * from public.custom_journeys where id=${J}`).toHaveLength(0);
        expect(
          await sql`update public.custom_journeys set title='attack',revision=3 where id=${J} returning id`,
        ).toHaveLength(0);
        expect(
          await sql`delete from public.custom_journeys where id=${J} returning id`,
        ).toHaveLength(0);
        expect(await sql`select * from public.weekly_plans where user_id=${B}`).toHaveLength(0);
        expect(
          await sql`update public.weekly_plans set revision=2 where id=${P} returning id`,
        ).toHaveLength(0);
        expect(await sql`select * from public.focus_sessions where user_id=${B}`).toHaveLength(0);
        expect(await sql`select * from public.profiles where id=${B}`).toHaveLength(0);
        expect(
          await sql`update public.profiles set mascot_color='rosa' where id=${B} returning id`,
        ).toHaveLength(0);
      });
      await expect(
        asUser(A, async (sql) => {
          await sql`insert into public.custom_journeys(user_id,title) values (${B},'forged')`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
    });
    it("palette guard blocks free Premium writes, supports B persistence and free basic colors", async () => {
      await expect(
        asUser(A, async (sql) => {
          await sql`update public.profiles set mascot_color='rosa' where id=${A}`;
        }),
      ).rejects.toMatchObject({ code: "42501" });
      for (const color of ["dourado", "rosa", "oceano"]) {
        await asUser(B, async (sql) => {
          await sql`update public.profiles set mascot_color=${color} where id=${B}`;
        });
        await asUser(B, async (sql) => {
          expect(
            (await sql`select mascot_color from public.profiles where id=${B}`)[0]?.[
              "mascot_color"
            ],
          ).toBe(color);
        });
      }
      await asUser(A, async (sql) => {
        await sql`update public.profiles set mascot_color='menta' where id=${A}`;
        await sql`insert into public.focus_sessions(user_id,minutes) values (${A},5)`;
        expect(
          (await sql`select minutes from public.focus_sessions where user_id=${A}`)[0]?.["minutes"],
        ).toBe(5);
      });
    });
    it("owner isolation still holds when A also has a trusted temporary Premium fixture", async () => {
      await db`insert into public.subscriptions(user_id,stripe_subscription_id,stripe_customer_id,product_id,price_id,status,current_period_end,environment) values (${A},'isolated_A_temporarily_premium','isolated_A','isolated_product','premium_monthly','active',now()+interval '1 day','sandbox')`;
      try {
        await asUser(A, async (sql) => {
          expect((await sql`select public.has_premium_access() as active`)[0]?.["active"]).toBe(
            true,
          );
          expect(await sql`select id from public.custom_journeys where id=${J}`).toHaveLength(0);
          expect(
            await sql`update public.custom_journeys set title='attack',revision=3 where id=${J} returning id`,
          ).toHaveLength(0);
          expect(
            await sql`delete from public.custom_journeys where id=${J} returning id`,
          ).toHaveLength(0);
          expect(await sql`select id from public.weekly_plans where id=${P}`).toHaveLength(0);
        });
      } finally {
        await db`delete from public.subscriptions where stripe_subscription_id='isolated_A_temporarily_premium'`;
      }
    });
    it("statistics aggregate actual isolated B records without including A sessions", async () => {
      await asUser(B, async (sql) => {
        const sessions = await sql<
          { minutes: number; created_at: Date }[]
        >`select minutes,created_at from public.focus_sessions where user_id=${B}`;
        const day = new Date().toISOString().slice(0, 10);
        const stats = aggregateFocus(
          sessions.map((s) => ({ ...s, created_at: s.created_at.toISOString() })),
          [],
          [],
          day,
          1,
          "UTC",
        );
        expect(stats.minutes).toBe(25);
        expect(stats.sessions).toBe(1);
      });
    });
    it("direct data calls reject malformed nested content and out-of-week tasks", async () => {
      const duplicated = { id: J, title: "Step", done: false };
      for (const invalidSteps of [
        [{ id: J, title: "Step", done: "yes" }],
        [duplicated, duplicated],
      ]) {
        await expect(
          asUser(B, async (sql) => {
            await sql`insert into public.custom_journeys(user_id,title,steps) values (${B},'Invalid',${sql.json(invalidSteps)})`;
          }),
        ).rejects.toMatchObject({ code: "P0001" });
      }
      await expect(
        asUser(B, async (sql) => {
          await sql`insert into public.custom_journeys(user_id,title,status,steps) values (${B},'Invalid completed','completed',${sql.json(steps)})`;
        }),
      ).rejects.toMatchObject({ code: "P0001" });
      await expect(
        asUser(B, async (sql) => {
          await sql`update public.weekly_plans set tasks=${sql.json([{ id: J, title: "Outside week", day: "2026-10-20", done: false, priority_id: null, minutes: 5, steps: [] }])},revision=2 where id=${P}`;
        }),
      ).rejects.toMatchObject({ code: "P0001" });
    });
    it("payment lifecycle and environment segregation fail closed", async () => {
      for (const [status, end, price, environment, expected] of [
        ["active", 1, "premium_monthly", "sandbox", true],
        ["incomplete", 1, "premium_monthly", "sandbox", false],
        ["canceled", 1, "premium_monthly", "sandbox", true],
        ["canceled", -1, "premium_monthly", "sandbox", false],
        ["active", -1, "premium_monthly", "sandbox", false],
        ["active", 1, "invalid", "sandbox", false],
        ["active", 1, "premium_monthly", "live", false],
        ["unpaid", 1, "premium_monthly", "sandbox", false],
        ["paused", 1, "premium_monthly", "sandbox", false],
      ] as const) {
        await db`update public.subscriptions set status=${status},current_period_end=now()+(${end} * interval '1 day'),price_id=${price},environment=${environment} where user_id=${B}`;
        await asUser(B, async (sql) => {
          expect((await sql`select public.has_premium_access() as active`)[0]?.["active"]).toBe(
            expected,
          );
          if (!expected) expect(await sql`select * from public.custom_journeys`).toHaveLength(0);
        });
      }
      await db`update public.subscriptions set status='active',current_period_end=now()+interval '1 day',price_id='premium_monthly',environment='sandbox' where user_id=${B}`;
    });
    it("B deletes the journey without affecting other documents", async () => {
      await asUser(B, async (sql) => {
        expect(
          await sql`delete from public.custom_journeys where id=${J} returning id`,
        ).toHaveLength(1);
        expect(await sql`select id from public.custom_journeys where id=${J}`).toHaveLength(0);
        expect(await sql`select id from public.weekly_plans where id=${P}`).toHaveLength(1);
      });
    });
  },
);

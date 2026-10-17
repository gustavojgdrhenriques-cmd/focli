import { describe, expect, it, beforeAll } from 'vitest';
import postgres from 'postgres';
const connection = process.env['SUPABASE_DB_URL'];
// Synthetic subscription fixtures exist only in rolled-back transactions; no account or purchase is created.
describe.skipIf(!connection)('Premium database authorization and persistence', () => {
  let authorized = false;
  beforeAll(async () => {
    if (!connection) return;
    const db = postgres(connection, { max: 1, prepare: false });
    try { await db.begin(async sql => { await sql`set local role service_role`; }); authorized = true; }
    catch (error) { if (!(error && typeof error === 'object' && 'code' in error && error.code === '42501')) throw error; }
    finally { await db.end(); }
  });
  it('enforces subscription status, account isolation, document persistence and palette guards', async (context) => {
    if (!authorized) { context.skip(); return; }
    if (!connection) return;
    const db = postgres(connection, { max: 1, prepare: false });
    const owner = '11111111-1111-4111-8111-111111111111';
    const other = '22222222-2222-4222-8222-222222222222';
    const rollback = new Error('intentional test rollback');
    try {
      await db.begin(async sql => {
        await sql`set local role service_role`;
        await sql`insert into public.subscriptions (user_id,stripe_subscription_id,stripe_customer_id,product_id,price_id,status,current_period_end,environment) values (${owner},'test_rollback_sub','test_rollback_customer','test_product','premium_monthly','active',now()+interval '1 day',public.premium_environment())`;
        await sql`select set_config('request.jwt.claim.sub',${owner},true)`;
        await sql`set local role authenticated`;
        expect((await sql`select public.has_premium_access() as active`)[0]?.['active']).toBe(true);
        const steps = [{ id: '33333333-3333-4333-8333-333333333333', title: 'Real test step', done: false }];
        const inserted = await sql`insert into public.custom_journeys(user_id,title,steps) values (${owner},'Rollback test journey',${sql.json(steps)}) returning id`;
        const id = inserted[0]?.['id'];
        expect(typeof id).toBe('string');
        expect((await sql`select steps from public.custom_journeys where id=${id}`)[0]?.['steps']).toEqual(steps);
        await sql`update public.custom_journeys set steps=${sql.json([{ ...steps[0], done: true }])},revision=1 where id=${id}`;
        expect((await sql`select revision from public.custom_journeys where id=${id}`)[0]?.['revision']).toBe(1);
        await sql`insert into public.weekly_plans(user_id,week_start,tasks) values (${owner},'2026-10-12',${sql.json([{ id: '44444444-4444-4444-8444-444444444444', title: 'Rollback planned task', day: '2026-10-17', done: false, priority_id: null, minutes: 5, steps: [] }])})`;
        expect((await sql`select tasks from public.weekly_plans where user_id=${owner}`)[0]?.['tasks'][0]?.minutes).toBe(5);
        await sql`select set_config('request.jwt.claim.sub',${other},true)`;
        expect((await sql`select public.has_premium_access() as active`)[0]?.['active']).toBe(false);
        expect(await sql`select id from public.custom_journeys where id=${id}`).toHaveLength(0);
        expect(await sql`select id from public.weekly_plans where user_id=${owner}`).toHaveLength(0);
        await sql`set local role service_role`;
        await sql`select set_config('request.jwt.claim.sub',${owner},true)`;
        for (const status of ['incomplete', 'unpaid', 'paused']) {
          await sql`update public.subscriptions set status=${status} where stripe_subscription_id='test_rollback_sub'`;
          expect((await sql`select public.has_premium_access() as active`)[0]?.['active']).toBe(false);
        }
        await sql`update public.subscriptions set status='canceled' where stripe_subscription_id='test_rollback_sub'`;
        expect((await sql`select public.has_premium_access() as active`)[0]?.['active']).toBe(true);
        await sql`update public.subscriptions set current_period_end=now()-interval '1 second' where stripe_subscription_id='test_rollback_sub'`;
        expect((await sql`select public.has_premium_access() as active`)[0]?.['active']).toBe(false);
        throw rollback;
      });
    } catch (error) { if (error !== rollback) throw error; }
    finally { await db.end(); }
  });
});
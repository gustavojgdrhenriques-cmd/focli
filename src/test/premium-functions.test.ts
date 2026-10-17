import { beforeEach, describe, expect, it, vi } from 'vitest';
const rpc = vi.hoisted(() => ({ active: true }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
 let validate = (input: unknown) => input;
 const chain = { middleware: () => chain, inputValidator: (fn: typeof validate) => { validate = fn; return chain; }, handler: (fn: (args: unknown) => unknown) => (args: { data?: unknown; context: unknown }) => fn({ ...args, data: validate(args.data) }) };
 return chain;
} }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
import { advancedStatistics, deletePremiumJourney, listPremiumDocuments, savePremiumDocument } from '@/lib/premium.functions';
const userId = '22222222-2222-4222-8222-222222222222';
const id = '33333333-3333-4333-8333-333333333333';
const calls: { table: string; operation: string; values?: unknown; column?: string; value?: unknown }[] = [];
let found = true;
const context = { userId, supabase: {
 rpc: async () => ({ data: rpc.active, error: null }),
 from: (table: string) => {
  const result = () => ({ data: found ? table === 'focus_sessions' ? [{ minutes: 25, created_at: '2026-10-17T12:00:00Z' }] : table === 'mission_completions' ? [{ day: '2026-10-17' }] : table === 'weekly_plans' ? [{ tasks: [] }] : [{ id }] : null, error: null });
  const builder = {
   select: () => builder, order: () => builder,
   eq: (column: string, value: unknown) => { calls.push({ table, operation: 'eq', column, value }); return builder; },
   insert: (values: unknown) => { calls.push({ table, operation: 'insert', values }); return builder; },
   update: (values: unknown) => { calls.push({ table, operation: 'update', values }); return builder; },
   delete: () => { calls.push({ table, operation: 'delete' }); return builder; },
   single: async () => ({ data: found ? { id } : null, error: null }),
   maybeSingle: async () => ({ data: found ? { id } : null, error: null }),
   then: (resolve: (value: ReturnType<typeof result>) => unknown) => Promise.resolve(result()).then(resolve),
  };
  calls.push({ table, operation: 'from' }); return builder;
 },
} };
// Invokes actual validators/handlers, but not transport or auth middleware: explicit server simulation.
const invoke = async (fn: unknown, data?: unknown) => (fn as (args: unknown) => Promise<Record<string, unknown>>)({ context, data });
beforeEach(() => { rpc.active = true; calls.length = 0; found = true; });
describe('actual server handlers with mocked authenticated context/database transport', () => {
 it('free authorization blocks all exclusive handler reads and writes before touching tables', async () => {
  rpc.active = false;
  const doc = { id, title: 'Test', description: '', status: 'draft', revision: 0, steps: [] };
  for (const [fn, data] of [[listPremiumDocuments, undefined], [savePremiumDocument, { kind: 'journey', document: doc, isNew: true }], [deletePremiumJourney, { id, revision: 0 }], [advancedStatistics, { start: '2026-10-17', days: 1, timeZone: 'America/Fortaleza' }]] as const) expect(await invoke(fn, data)).toHaveProperty('error');
  expect(calls).toHaveLength(0);
 });
 it('creation derives ownership from authenticated context, discarding supplied owner', async () => {
  expect(await invoke(savePremiumDocument, { kind: 'journey', isNew: true, document: { id, user_id: 'attacker', title: 'Test', description: '', status: 'draft', revision: 99, steps: [] } })).toEqual({ ok: true });
  expect(calls.find(c => c.operation === 'insert')?.values).toMatchObject({ user_id: userId, revision: 0 });
 });
 it('updates and deletion constrain owner and revision and reject missing targets', async () => {
  found = false;
  expect(await invoke(savePremiumDocument, { kind: 'journey', isNew: false, document: { id, title: 'Test', description: '', status: 'draft', revision: 4, steps: [] } })).toHaveProperty('error');
  expect(calls).toContainEqual({ table: 'custom_journeys', operation: 'eq', column: 'user_id', value: userId });
  expect(calls).toContainEqual({ table: 'custom_journeys', operation: 'eq', column: 'revision', value: 4 });
  expect(await invoke(deletePremiumJourney, { id, revision: 4 })).toHaveProperty('error');
 });
 it('private statistics always scope every source to the authenticated owner and ignore foreign owner input', async () => {
  const result = await invoke(advancedStatistics, { start: '2026-10-17', days: 1, timeZone: 'America/Fortaleza', userId: 'attacker' });
  expect(result['statistics']).toMatchObject({ minutes: 25, sessions: 1, missions: 1 });
  for (const table of ['focus_sessions', 'mission_completions', 'weekly_plans']) expect(calls).toContainEqual({ table, operation: 'eq', column: 'user_id', value: userId });
 });
 it('incomplete journey cannot be saved as completed', async () => {
  expect(await invoke(savePremiumDocument, { kind: 'journey', isNew: true, document: { id, title: 'Test', description: '', status: 'completed', revision: 0, steps: [{ id, title: 'Step', done: false }] } })).toHaveProperty('error');
  expect(calls).toHaveLength(0);
 });
 it('duplicate priorities and task substeps are rejected', async () => {
  const priority = { id, title: 'Study' };
  const base = { id, week_start: '2026-10-12', priorities: [priority, priority], tasks: [], revision: 0 };
  expect(await invoke(savePremiumDocument, { kind: 'plan', document: base, isNew: true })).toHaveProperty('error');
  const step = { id, title: 'Step', done: false };
  expect(await invoke(savePremiumDocument, { kind: 'plan', document: { ...base, priorities: [], tasks: [{ id, title: 'Task', day: '2026-10-17', priority_id: null, minutes: 5, done: false, steps: [step, step] }] }, isNew: true })).toHaveProperty('error');
 });
});
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { aggregateFocus, type CustomJourney, type WeeklyPlan } from './premium-policy';

const step = z.object({ id: z.string().uuid(), title: z.string().trim().min(1).max(200), done: z.boolean() });
const journey = z.object({ id: z.string().uuid(), title: z.string().trim().min(1).max(120), description: z.string().max(2000), status: z.enum(['draft', 'active', 'paused', 'completed']), steps: z.array(step).max(200), revision: z.number().int().nonnegative() });
const plan = z.object({ id: z.string().uuid(), week_start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), priorities: z.array(z.object({ id: z.string().uuid(), title: z.string().trim().min(1).max(120) })).max(50), tasks: z.array(z.object({ id: z.string().uuid(), title: z.string().trim().min(1).max(200), priority_id: z.string().uuid().nullable(), day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), minutes: z.number().int().min(1).max(600).nullable(), done: z.boolean(), steps: z.array(step).max(100) })).max(500), revision: z.number().int().nonnegative() });

export const premiumStatus = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data, error } = await context.supabase.rpc('has_premium_access');
  if (error) return { active: false, error: 'Não foi possível verificar sua assinatura.' };
  return { active: data === true };
});

export const listPremiumDocuments = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const access = await context.supabase.rpc('has_premium_access');
  if (access.error || !access.data) return { error: 'Uma assinatura Premium ativa é necessária.' };
  const [journeys, plans] = await Promise.all([
    context.supabase.from('custom_journeys').select('id,title,description,status,steps,revision').eq('user_id', context.userId).order('created_at'),
    context.supabase.from('weekly_plans').select('id,week_start,priorities,tasks,revision').eq('user_id', context.userId).order('week_start'),
  ]);
  if (journeys.error || plans.error) return { error: 'Não foi possível recuperar seus dados. Tente novamente.' };
  return { journeys: (journeys.data ?? []) as unknown as CustomJourney[], plans: (plans.data ?? []) as unknown as WeeklyPlan[] };
});

export const savePremiumDocument = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.discriminatedUnion('kind', [z.object({ kind: z.literal('journey'), document: journey, isNew: z.boolean() }), z.object({ kind: z.literal('plan'), document: plan, isNew: z.boolean() })]).parse(input))
  .handler(async ({ context, data }) => {
    const access = await context.supabase.rpc('has_premium_access');
    if (access.error || !access.data) return { error: 'Uma assinatura Premium ativa é necessária.' };
    const doc = data.document;
    if (data.kind === 'journey') {
      if (new Set(data.document.steps.map(s => s.id)).size !== data.document.steps.length) return { error: 'Etapas repetidas.' };
      const complete = data.document.steps.length > 0 && data.document.steps.every(s => s.done);
      if (data.document.status === 'completed' && !complete) return { error: 'Conclua todas as etapas primeiro.' };
    } else {
      const keys = new Set(data.document.priorities.map(p => p.id));
      if (keys.size !== data.document.priorities.length || data.document.tasks.some(task => new Set(task.steps.map(s => s.id)).size !== task.steps.length)) return { error: 'Prioridades ou etapas repetidas.' };
      const end = new Date(`${data.document.week_start}T12:00:00Z`); end.setUTCDate(end.getUTCDate() + 7);
      if (new Date(`${data.document.week_start}T12:00:00Z`).getUTCDay() !== 1 || data.document.tasks.some(t => t.day < data.document.week_start || t.day >= end.toISOString().slice(0, 10) || (t.priority_id && !keys.has(t.priority_id))) || new Set(data.document.tasks.map(t => t.id)).size !== data.document.tasks.length) return { error: 'Confira os dias e as prioridades das tarefas.' };
    }
    let result;
    if (data.kind === 'journey') {
      const values = { ...data.document, revision: data.isNew ? 0 : doc.revision + 1, user_id: context.userId };
      result = data.isNew ? await context.supabase.from('custom_journeys').insert(values).select('id').single() : await context.supabase.from('custom_journeys').update(values).eq('id', doc.id).eq('user_id', context.userId).eq('revision', doc.revision).select('id').maybeSingle();
    } else {
      const values = { ...data.document, revision: data.isNew ? 0 : doc.revision + 1, user_id: context.userId };
      result = data.isNew ? await context.supabase.from('weekly_plans').insert(values).select('id').single() : await context.supabase.from('weekly_plans').update(values).eq('id', doc.id).eq('user_id', context.userId).eq('revision', doc.revision).select('id').maybeSingle();
    }
    if (result.error || !result.data) return { error: 'Não foi possível salvar. Recarregue os dados para evitar substituir outra alteração.' };
    return { ok: true };
  });

export const deletePremiumJourney = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), revision: z.number().int() }).parse(input))
  .handler(async ({ context, data }) => {
    const access = await context.supabase.rpc('has_premium_access');
    if (access.error || !access.data) return { error: 'Uma assinatura Premium ativa é necessária.' };
    const result = await context.supabase.from('custom_journeys').delete().eq('user_id', context.userId).eq('id', data.id).eq('revision', data.revision).select('id').maybeSingle();
    return result.error || !result.data ? { error: 'Não foi possível excluir. Recarregue e tente novamente.' } : { ok: true };
  });

export const advancedStatistics = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), days: z.number().int().min(1).max(90), timeZone: z.string().max(100) }).parse(input))
  .handler(async ({ context, data }) => {
    const access = await context.supabase.rpc('has_premium_access');
    if (access.error || !access.data) return { error: 'Uma assinatura Premium ativa é necessária.' };
    const [sessions, missions, plans] = await Promise.all([
      context.supabase.from('focus_sessions').select('minutes,created_at').eq('user_id', context.userId).order('created_at'),
      context.supabase.from('mission_completions').select('day').eq('user_id', context.userId),
      context.supabase.from('weekly_plans').select('tasks').eq('user_id', context.userId),
    ]);
    if (sessions.error || missions.error || plans.error) return { error: 'Não foi possível calcular as estatísticas.' };
    return { statistics: aggregateFocus(sessions.data ?? [], missions.data ?? [], (plans.data ?? []).flatMap(p => p.tasks as unknown as WeeklyPlan['tasks']), data.start, data.days, data.timeZone) };
  });
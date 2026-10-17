export type SubscriptionState = { status: string; current_period_end: string | null; price_id: string };
export const PREMIUM_FEATURES = ['journeys', 'statistics', 'palettes', 'planning'] as const;
export function hasPremiumSubscription(rows: SubscriptionState[], now = new Date()) {
  return rows.some(row => ['premium_monthly', 'premium_yearly'].includes(row.price_id) &&
    ((['active', 'trialing', 'past_due'].includes(row.status) && (!row.current_period_end || new Date(row.current_period_end) > now)) ||
    (row.status === 'canceled' && !!row.current_period_end && new Date(row.current_period_end) > now)));
}
export function canUsePremiumFeature(active: boolean, feature: string) {
  return active && PREMIUM_FEATURES.some(key => key === feature);
}
// No current route is substantial editorial content. Opt in only after policy review and valid consent integration.
export const AD_ELIGIBLE_PATHS: readonly string[] = [];
export function canRequestAds(path: string, plan: 'unknown' | 'free' | 'premium', consent: boolean) {
  return plan === 'free' && consent && AD_ELIGIBLE_PATHS.includes(path);
}
export type JourneyStep = { id: string; title: string; done: boolean };
export type CustomJourney = { id: string; title: string; description: string; status: 'draft' | 'active' | 'paused' | 'completed'; steps: JourneyStep[]; revision: number };
export type Priority = { id: string; title: string };
export type PlanTask = { id: string; title: string; priority_id: string | null; day: string; minutes: number | null; done: boolean; steps: JourneyStep[] };
export type WeeklyPlan = { id: string; week_start: string; priorities: Priority[]; tasks: PlanTask[]; revision: number };
export function journeyProgress(steps: JourneyStep[]) {
  const done = steps.filter(step => step.done).length;
  return { done, total: steps.length, percent: steps.length ? Math.round(done / steps.length * 100) : 0 };
}
export function localDay(timestamp: string, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(timestamp));
}
export function dayOffset(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
export function mondayOf(day: string) {
  return dayOffset(day, -((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7));
}
export function aggregateFocus(sessions: { minutes: number; created_at: string }[], missions: { day: string }[], tasks: { done: boolean; day: string }[], start: string, days: number, timeZone: string) {
  const daily = Array.from({ length: days }, (_, index) => ({ day: dayOffset(start, index), minutes: 0, sessions: 0 }));
  const previousStart = dayOffset(start, -days);
  let previousMinutes = 0;
  for (const session of sessions) {
    const day = localDay(session.created_at, timeZone);
    const entry = daily.find(item => item.day === day);
    if (entry) { entry.minutes += session.minutes; entry.sessions += 1; }
    if (day >= previousStart && day < start) previousMinutes += session.minutes;
  }
  const end = dayOffset(start, days);
  const weekdays = Array.from({ length: 7 }, () => 0);
  daily.forEach(item => { const index = (new Date(`${item.day}T12:00:00Z`).getUTCDay() + 6) % 7; weekdays[index] = (weekdays[index] ?? 0) + item.minutes; });
  const active = new Set(sessions.map(s => localDay(s.created_at, timeZone)));
  let streak = 0;
  let cursor = dayOffset(end, -1);
  if (!active.has(cursor)) cursor = dayOffset(cursor, -1);
  while (active.has(cursor)) { streak += 1; cursor = dayOffset(cursor, -1); }
  return { daily, weekdays, minutes: daily.reduce((a, d) => a + d.minutes, 0), sessions: daily.reduce((a, d) => a + d.sessions, 0), missions: missions.filter(m => m.day >= start && m.day < end).length, tasks: tasks.filter(t => t.done && t.day >= start && t.day < end).length, previousMinutes, activeDays: daily.filter(d => d.sessions > 0).length, streak };
}
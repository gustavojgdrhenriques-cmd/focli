import { describe, expect, it } from 'vitest';
import { aggregateFocus, canRequestAds, canUsePremiumFeature, hasPremiumSubscription, journeyProgress, PREMIUM_FEATURES } from '@/lib/premium-policy';
const now = new Date('2026-10-17T12:00:00Z');
const row = (status: string, end: string | null = '2026-11-17T12:00:00Z') => ({ status, current_period_end: end, price_id: 'premium_monthly' });
describe('Premium access rules', () => {
  it('free users cannot use any of the four exclusive features', () => { for (const feature of PREMIUM_FEATURES) expect(canUsePremiumFeature(false, feature)).toBe(false); });
  it('eligible Premium unlocks all four features', () => { for (const feature of PREMIUM_FEATURES) expect(canUsePremiumFeature(hasPremiumSubscription([row('active')], now), feature)).toBe(true); });
  it('cancellation keeps access until the paid period ends', () => { expect(hasPremiumSubscription([row('canceled')], now)).toBe(true); expect(hasPremiumSubscription([row('canceled', now.toISOString())], now)).toBe(false); });
  it('pending and unpaid subscriptions never grant access', () => { for (const status of ['incomplete', 'incomplete_expired', 'unpaid', 'paused']) expect(hasPremiumSubscription([row(status)], now)).toBe(false); });
  it('expired active and canceled subscriptions never grant access', () => { for (const status of ['active', 'canceled']) expect(hasPremiumSubscription([row(status, '2026-10-16T12:00:00Z')], now)).toBe(false); });
  it('only recognized paid plan prices unlock features', () => { expect(hasPremiumSubscription([{ ...row('active'), price_id: 'unknown' }], now)).toBe(false); });
  it('checks every subscription rather than losing access to a later incomplete row', () => { expect(hasPremiumSubscription([row('incomplete'), row('active')], now)).toBe(true); });
});
describe('journey and history integrity', () => {
  it('progress is based on completed steps and zero for an empty journey', () => { expect(journeyProgress([])).toEqual({ done: 0, total: 0, percent: 0 }); expect(journeyProgress([{ id: 'a', title: 'A', done: true }, { id: 'b', title: 'B', done: false }])).toEqual({ done: 1, total: 2, percent: 50 }); });
  it('aggregates recorded sessions, missions and planned completions in the chosen timezone', () => {
    const result = aggregateFocus([{ minutes: 5, created_at: '2026-10-17T02:00:00Z' }, { minutes: 25, created_at: '2026-10-17T12:00:00Z' }], [{ day: '2026-10-17' }], [{ day: '2026-10-17', done: true }, { day: '2026-10-17', done: false }], '2026-10-17', 1, 'America/Fortaleza');
    expect(result.minutes).toBe(25); expect(result.sessions).toBe(1); expect(result.previousMinutes).toBe(5); expect(result.missions).toBe(1); expect(result.tasks).toBe(1); expect(result.streak).toBe(2); expect(result.weekdays[5]).toBe(25);
  });
  it('does not invent historical data', () => { const result = aggregateFocus([], [], [], '2026-10-17', 7, 'America/Fortaleza'); expect(result.minutes).toBe(0); expect(result.sessions).toBe(0); expect(result.daily.every(d => d.minutes === 0)).toBe(true); });
});
describe('AdSense policy', () => {
  it('Premium never requests ads', () => { expect(canRequestAds('/', 'premium', true)).toBe(false); });
  it('private, software and auth routes never request ads', () => { for (const path of ['/hoje', '/foco', '/jornadas', '/progresso', '/mascote', '/entrar', '/cadastro', '/redefinir-senha', '/premium', '/']) expect(canRequestAds(path, 'free', true)).toBe(false); });
  it('unknown subscription or absent consent fails closed', () => { expect(canRequestAds('/', 'unknown', true)).toBe(false); expect(canRequestAds('/', 'free', false)).toBe(false); });
  it('plan transitions never request ads on non-eligible pages', () => { for (const plan of ['free', 'premium', 'unknown', 'free'] as const) for (const path of ['/', '/premium', '/foco', '/jornadas', '/progresso', '/mascote']) expect(canRequestAds(path, plan, true)).toBe(false); });
});
// @vitest-environment node
import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyWebhook } from '@/lib/stripe.server';
const secret = 'test-only-not-a-real-provider-secret';
afterEach(() => vi.unstubAllEnvs());
const request = (body: string, timestamp: string, signedWith: string) => new Request('http://localhost/webhook', { method: 'POST', body, headers: { 'stripe-signature': `t=${timestamp},v1=${createHmac('sha256', signedWith).update(`${timestamp}.${body}`).digest('hex')}` } });
describe('actual signature verification using local synthetic signatures', () => {
 it('accepts a recent correctly signed test event without writing data', async () => {
  vi.stubEnv('PAYMENTS_SANDBOX_WEBHOOK_SECRET', secret);
  const body = JSON.stringify({ type: 'customer.subscription.updated', data: { object: { id: 'synthetic' } } });
  expect(await verifyWebhook(request(body, String(Math.floor(Date.now()/1000)), secret), 'sandbox')).toMatchObject({ type: 'customer.subscription.updated' });
 });
 it('rejects unsigned, forged and old events', async () => {
  vi.stubEnv('PAYMENTS_SANDBOX_WEBHOOK_SECRET', secret);
  await expect(verifyWebhook(new Request('http://localhost/webhook', {method:'POST',body:'{}'}),'sandbox')).rejects.toThrow('Missing signature');
  await expect(verifyWebhook(request('{}',String(Math.floor(Date.now()/1000)),'forged'),'sandbox')).rejects.toThrow('Invalid webhook signature');
  await expect(verifyWebhook(request('{}',String(Math.floor(Date.now()/1000)-600),secret),'sandbox')).rejects.toThrow('too old');
 });
});
import { createStripeClient } from '../src/lib/stripe.server';
// Read-only sandbox probe: never creates a customer, payment or subscription.
try {
  const result = await createStripeClient('sandbox').prices.list({ limit: 1 });
  if (result.data.some(price => price.livemode)) throw new Error('Expected sandbox objects');
  console.log(JSON.stringify({ sandboxReachable: true, liveObjects: false, sampleCount: result.data.length }));
} catch {
  console.error('Sandbox read probe failed; no payment was attempted.');
  process.exitCode = 1;
}
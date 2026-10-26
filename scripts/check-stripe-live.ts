import { createStripeClient } from '../src/lib/stripe.server';

// Read-only live probe: lists the catalog prices by lookup key. Never creates
// a customer, payment, subscription or price.
const LOOKUP_KEYS = ['premium_monthly', 'premium_yearly'];

try {
  const stripe = createStripeClient('live');
  const result = await stripe.prices.list({ lookup_keys: LOOKUP_KEYS, limit: 10 });
  const found = result.data.map((price) => ({
    lookupKey: price.lookup_key,
    currency: price.currency,
    unitAmount: price.unit_amount,
    recurring: price.recurring ? price.recurring.interval : null,
    livemode: price.livemode,
    active: price.active,
  }));
  const missing = LOOKUP_KEYS.filter((key) => !result.data.some((price) => price.lookup_key === key));
  console.log(JSON.stringify({ liveReachable: true, found, missing }, null, 2));
} catch {
  console.error('Live read probe failed; no payment was attempted.');
  process.exitCode = 1;
}

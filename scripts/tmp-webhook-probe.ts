import { createStripeClient } from '../src/lib/stripe.server';

// Read-only live probe: lists webhook endpoints. Creates nothing.
try {
  const stripe = createStripeClient('live');
  const endpoints = await stripe.webhookEndpoints.list({ limit: 10 });
  console.log(
    JSON.stringify(
      endpoints.data.map((e) => ({
        url: e.url,
        status: e.status,
        events: e.enabled_events.slice(0, 6),
      })),
      null,
      2,
    ),
  );
} catch {
  console.error('Live webhook read probe failed; nothing was created or changed.');
  process.exitCode = 1;
}

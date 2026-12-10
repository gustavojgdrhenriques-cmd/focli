// Synthetic checkout_completed for GA4. Does not call the webhook or the database.
// bun scripts/ga4-test-event.ts
//   posts the production payload to /debug/mp/collect (validation only; records nothing)
// bun scripts/ga4-test-event.ts --debug-view
//   also posts to /mp/collect with debug_mode so it can show in GA4 DebugView
import { buildCheckoutCompletedEvent } from "../src/lib/ga4-measurement.server";

const measurementId = process.env["GA4_MEASUREMENT_ID"] ?? "";
const apiSecret = process.env["GA4_API_SECRET"] ?? "";
if (!measurementId || !apiSecret) {
  console.error("Missing GA4_MEASUREMENT_ID or GA4_API_SECRET");
  process.exit(1);
}

const debugView = process.argv.includes("--debug-view");
const body = JSON.stringify(
  buildCheckoutCompletedEvent({
    clientId: "1234567890.9876543210",
    userId: "00000000-0000-4000-8000-000000000001",
    plan: "premium_monthly",
    orderId: "ga4-debug-synthetic",
    eventAt: new Date().toISOString(),
    debug: true,
  }),
);

function redact(text: string) {
  return text.split(apiSecret).join("[redacted]");
}

async function post(pathname: string) {
  const url = new URL(`https://www.google-analytics.com${pathname}`);
  url.searchParams.set("measurement_id", measurementId);
  url.searchParams.set("api_secret", apiSecret);
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    redirect: "manual",
    signal: AbortSignal.timeout(3000),
  });
  const text = await response.text();
  console.log(`${pathname} ${response.status}`);
  if (text) console.log(redact(text));
  return response.status;
}

const validation = await post("/debug/mp/collect");
if (debugView) await post("/mp/collect");
if (validation >= 400) process.exit(1);

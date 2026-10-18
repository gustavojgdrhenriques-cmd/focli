// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { createStripeClient } from "@/lib/stripe.server";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("forwards the stable Stripe idempotency header through the gateway without real network calls", async () => {
  vi.stubEnv("STRIPE_SANDBOX_API_KEY", "synthetic-connection-only");
  vi.stubEnv("LOVABLE_API_KEY", "synthetic-lovable-only");
  const transport = vi.fn(
    async () =>
      new Response(JSON.stringify({ id: "synthetic_customer", object: "customer" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
  );
  vi.stubGlobal("fetch", transport);
  await createStripeClient("sandbox").customers.create(
    { metadata: { userId: "synthetic" } },
    { idempotencyKey: "focli:customer:synthetic-attempt" },
  );
  const [url, init] = transport.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://connector-gateway.lovable.dev/stripe/v1/customers");
  expect(new Headers(init.headers).get("Idempotency-Key")).toBe("focli:customer:synthetic-attempt");
});

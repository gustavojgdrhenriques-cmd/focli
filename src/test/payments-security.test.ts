// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({
  environment: "sandbox" as unknown,
  configError: false,
  active: false,
  accessError: false,
  portalError: false,
  prepare: vi.fn(),
  stripe: vi.fn(),
  portal: vi.fn(),
  filters: [] as unknown[][],
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (input: unknown) => input;
    const chain = {
      middleware: () => chain,
      inputValidator: (fn: typeof validate) => {
        validate = fn;
        return chain;
      },
      handler: (fn: (args: unknown) => unknown) => (args: { data?: unknown; context: unknown }) =>
        fn({ ...args, data: validate(args.data) }),
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/stripe.server", () => ({
  createStripeClient: (...args: unknown[]) => {
    mock.stripe(...args);
    return { billingPortal: { sessions: { create: mock.portal } } };
  },
}));
vi.mock("@/lib/checkout.server", () => ({
  prepareCheckout: (...args: unknown[]) => mock.prepare(...args),
  CheckoutUnavailable: class extends Error {},
}));
vi.mock("@/lib/checkout-reservation.server", () => ({ checkoutReservations: {} }));
import { createCheckoutSession, createPortalSession } from "@/lib/payments.functions";
import { paymentEnvironment, paymentReturnUrl } from "@/lib/payments-policy.server";
const context = {
  userId: "11111111-1111-4111-8111-111111111111",
  supabase: {
    auth: {
      getUser: async () => ({
        data: {
          user: { id: "11111111-1111-4111-8111-111111111111", email: "synthetic@example.invalid" },
        },
        error: null,
      }),
    },
    rpc: async (name: string) =>
      name === "premium_environment"
        ? { data: mock.environment, error: mock.configError }
        : { data: mock.active, error: mock.accessError },
    from: () => {
      const builder = {
        select: () => builder,
        order: () => builder,
        limit: () => builder,
        eq: (...args: unknown[]) => {
          mock.filters.push(args);
          return builder;
        },
        maybeSingle: async () => ({
          data: { stripe_customer_id: "synthetic_customer" },
          error: mock.portalError,
        }),
      };
      return builder;
    },
  },
};
const invoke = async (fn: unknown, data: unknown) =>
  (fn as (args: unknown) => Promise<Record<string, unknown>>)({ context, data });
beforeEach(() => {
  vi.clearAllMocks();
  mock.environment = "sandbox";
  mock.configError = false;
  mock.active = false;
  mock.accessError = false;
  mock.portalError = false;
  mock.filters.length = 0;
  mock.prepare.mockResolvedValue({ clientSecret: "synthetic" });
  mock.portal.mockResolvedValue({ url: "https://billing.stripe.com/synthetic" });
});
afterEach(() => vi.unstubAllEnvs());
describe("server-owned payment policy", () => {
  it("derives checkout and portal environment from the database only", async () => {
    mock.environment = "live";
    expect(await invoke(createCheckoutSession, { priceId: "premium_monthly" })).toEqual({
      clientSecret: "synthetic",
    });
    expect(mock.stripe).toHaveBeenCalledWith("live");
    expect(mock.prepare.mock.calls[0]?.[0]).toMatchObject({
      returnUrl: "https://focli.com.br/premium?checkout=ok",
      userId: context.userId,
    });
    await invoke(createPortalSession, {});
    expect(mock.filters).toContainEqual(["environment", "live"]);
    expect(mock.filters).toContainEqual(["user_id", context.userId]);
    expect(mock.portal).toHaveBeenCalledWith({
      customer: "synthetic_customer",
      return_url: "https://focli.com.br/premium",
    });
  });
  it("rejects new live Stripe checkout after Cakto cutover and keeps management open", async () => {
    vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "true");
    mock.environment = "live";
    expect(await invoke(createCheckoutSession, { priceId: "premium_monthly" })).toHaveProperty(
      "error",
    );
    expect(mock.prepare).not.toHaveBeenCalled();
    expect(await invoke(createPortalSession, {})).toHaveProperty("url");
    expect(mock.portal).toHaveBeenCalledOnce();
    mock.environment = "sandbox";
    expect(await invoke(createCheckoutSession, { priceId: "premium_monthly" })).toHaveProperty(
      "clientSecret",
    );
    expect(mock.prepare).toHaveBeenCalledOnce();
  });
  it.each([
    { environment: "live" },
    { returnUrl: "https://attacker.invalid" },
    { priceId: "unknown" },
  ])("rejects browser-controlled configuration %j before provider calls", async (extra) => {
    await expect(
      invoke(createCheckoutSession, { priceId: "premium_monthly", ...extra }),
    ).rejects.toThrow();
    if (!("priceId" in extra)) await expect(invoke(createPortalSession, extra)).rejects.toThrow();
    expect(mock.stripe).not.toHaveBeenCalled();
    expect(mock.prepare).not.toHaveBeenCalled();
  });
  it.each(["unknown", null, undefined])(
    "fails closed for an invalid database environment %s",
    async (environment) => {
      mock.environment = environment;
      expect(await invoke(createCheckoutSession, { priceId: "premium_yearly" })).toHaveProperty(
        "error",
      );
      expect(mock.stripe).not.toHaveBeenCalled();
    },
  );
  it("fails closed on configuration, entitlement or subscription read errors", async () => {
    mock.configError = true;
    expect(await invoke(createCheckoutSession, { priceId: "premium_monthly" })).toHaveProperty(
      "error",
    );
    mock.configError = false;
    mock.accessError = true;
    expect(await invoke(createCheckoutSession, { priceId: "premium_monthly" })).toHaveProperty(
      "error",
    );
    expect(mock.prepare).not.toHaveBeenCalled();
    mock.portalError = true;
    expect(await invoke(createPortalSession, {})).toHaveProperty("error");
    expect(mock.portal).not.toHaveBeenCalled();
  });
  it("blocks an existing Premium subscription before reserving or creating checkout", async () => {
    mock.active = true;
    expect(await invoke(createCheckoutSession, { priceId: "premium_monthly" })).toHaveProperty(
      "error",
    );
    expect(mock.prepare).not.toHaveBeenCalled();
  });
  it.each([
    "https://user:password@example.invalid",
    "https://example.invalid/path",
    "https://example.invalid/?x=1",
    "https://example.invalid/#x",
    "//attacker.invalid",
    "javascript:alert(1)",
    "http://attacker.invalid",
    "http://localhost.attacker.invalid",
  ])("rejects invalid return origin %s", (origin) => {
    vi.stubEnv("PAYMENTS_RETURN_ORIGIN", origin);
    expect(() => paymentReturnUrl("checkout", "sandbox")).toThrow();
  });
  it("supports an explicitly configured preview origin and local sandbox only", () => {
    vi.stubEnv("PAYMENTS_RETURN_ORIGIN", "https://preview.example.invalid");
    expect(paymentReturnUrl("portal", "sandbox")).toBe("https://preview.example.invalid/premium");
    vi.stubEnv("PAYMENTS_RETURN_ORIGIN", "http://127.0.0.1:4173");
    expect(paymentReturnUrl("checkout", "sandbox")).toBe(
      "http://127.0.0.1:4173/premium?checkout=ok",
    );
    expect(() => paymentReturnUrl("checkout", "live")).toThrow();
    expect(() => paymentEnvironment("anything")).toThrow();
  });
});

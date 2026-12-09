// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const reserve = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validate = (data: unknown) => data;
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
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: reserve } }));

import {
  createCaktoCheckout,
  getCaktoMembership,
  getPremiumCheckoutOptions,
} from "@/lib/cakto-checkout.functions";

const userId = "11111111-1111-4111-8111-111111111111";
const otherId = "22222222-2222-4222-8222-222222222222";
const token = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const productId = "167fe10c-853d-45c9-8542-72b83e357e9c";
const getUser = vi.fn();
const rpc = vi.fn();
const context = { userId, supabase: { auth: { getUser }, rpc } };
const invoke = async (fn: unknown, data?: unknown) =>
  (fn as (args: unknown) => Promise<unknown>)({ context, data });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "true");
  vi.stubEnv("CAKTO_WEBHOOK_SECRET", "synthetic-webhook-secret-fixture");
  getUser.mockResolvedValue({ data: { user: { id: userId } }, error: null });
  rpc.mockImplementation(async (name: string) => ({
    data: name === "premium_environment" ? "live" : name === "has_premium_access" ? false : null,
    error: null,
  }));
  reserve.mockResolvedValue({ data: token, error: null });
});
afterEach(() => vi.unstubAllEnvs());

describe("Cakto account-bound checkout", () => {
  it("publishes only verified public prices and keeps the legacy checkout when disabled", async () => {
    expect(await invoke(getPremiumCheckoutOptions)).toEqual({
      provider: "cakto",
      offers: [
        { plan: "premium_monthly", priceCents: 1990, days: 30 },
        { plan: "premium_quarterly", priceCents: 4990, days: 90 },
        { plan: "premium_yearly", priceCents: 14990, days: 365 },
      ],
    });
    vi.stubEnv("CAKTO_WEBHOOK_SECRET", "");
    expect(await invoke(getPremiumCheckoutOptions)).toEqual({ provider: "unavailable" });
    vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "false");
    expect(await invoke(getPremiumCheckoutOptions)).toEqual({ provider: "stripe" });
  });

  it.each([
    ["premium_monthly", "abo6oay"],
    ["premium_quarterly", "di9bggj"],
    ["premium_yearly", "6teukap"],
  ])("binds %s to the signed-in user and exact Cakto offer", async (plan, offer) => {
    expect(await invoke(createCaktoCheckout, { userId, plan })).toEqual({
      url: `https://pay.cakto.com.br/${offer}?callback=${token}`,
    });
    expect(reserve).toHaveBeenCalledExactlyOnceWith("reserve_cakto_checkout", {
      p_user_id: userId,
      p_product_id: productId,
      p_offer_id: offer,
      p_plan: plan,
    });
  });

  it("stores a valid GA client id and still opens checkout when that store fails", async () => {
    const clientId = "1234567890.9876543210";
    expect(
      await invoke(createCaktoCheckout, { userId, plan: "premium_monthly", gaClientId: clientId }),
    ).toEqual({ url: `https://pay.cakto.com.br/abo6oay?callback=${token}` });
    expect(reserve).toHaveBeenNthCalledWith(1, "reserve_cakto_checkout", {
      p_user_id: userId,
      p_product_id: productId,
      p_offer_id: "abo6oay",
      p_plan: "premium_monthly",
    });
    expect(reserve).toHaveBeenNthCalledWith(2, "attach_ga_client", {
      p_user_id: userId,
      p_token: token,
      p_client_id: clientId,
    });

    reserve.mockReset();
    reserve.mockResolvedValue({ data: token, error: null });
    expect(
      await invoke(createCaktoCheckout, { userId, plan: "premium_yearly", gaClientId: "nope" }),
    ).toEqual({ url: `https://pay.cakto.com.br/6teukap?callback=${token}` });
    expect(reserve).toHaveBeenCalledExactlyOnceWith("reserve_cakto_checkout", {
      p_user_id: userId,
      p_product_id: productId,
      p_offer_id: "6teukap",
      p_plan: "premium_yearly",
    });

    reserve.mockReset();
    reserve.mockImplementation(async (name: string) => {
      if (name === "attach_ga_client") throw new Error("synthetic analytics failure");
      return { data: token, error: null };
    });
    expect(
      await invoke(createCaktoCheckout, { userId, plan: "premium_yearly", gaClientId: clientId }),
    ).toEqual({ url: `https://pay.cakto.com.br/6teukap?callback=${token}` });
  });

  it("rejects mismatched accounts, unknown plans, and browser-supplied checkout details", async () => {
    await expect(
      invoke(createCaktoCheckout, { userId, plan: "premium_unknown" }),
    ).rejects.toThrow();
    await expect(
      invoke(createCaktoCheckout, { userId, plan: "premium_quarterly", environment: "live" }),
    ).rejects.toThrow();
    expect(
      await invoke(createCaktoCheckout, { userId: otherId, plan: "premium_quarterly" }),
    ).toHaveProperty("error");
    getUser.mockResolvedValue({ data: { user: { id: userId, is_anonymous: true } }, error: null });
    expect(await invoke(createCaktoCheckout, { userId, plan: "premium_quarterly" })).toHaveProperty(
      "error",
    );
    expect(reserve).not.toHaveBeenCalled();
  });

  it("fails closed on existing Premium, non-live database mode, and missing config", async () => {
    rpc.mockResolvedValueOnce({ data: true, error: null });
    expect(await invoke(createCaktoCheckout, { userId, plan: "premium_monthly" })).toHaveProperty(
      "error",
    );
    rpc
      .mockResolvedValueOnce({ data: false, error: null })
      .mockResolvedValueOnce({ data: "sandbox", error: null });
    expect(await invoke(createCaktoCheckout, { userId, plan: "premium_monthly" })).toHaveProperty(
      "error",
    );
    vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "false");
    expect(await invoke(createCaktoCheckout, { userId, plan: "premium_monthly" })).toHaveProperty(
      "error",
    );
    expect(reserve).not.toHaveBeenCalled();
  });

  it("exposes only an owner's plan and paid-through date", async () => {
    const membership = { plan: "premium_quarterly", paidUntil: "2027-02-13T00:00:00Z" };
    rpc.mockResolvedValue({ data: { ...membership, orderId: "synthetic-order" }, error: null });
    expect(await invoke(getCaktoMembership, { userId: otherId })).toHaveProperty("error");
    expect(rpc).not.toHaveBeenCalled();
    expect(await invoke(getCaktoMembership, { userId })).toEqual({ membership });
    rpc.mockResolvedValue({ data: null, error: { code: "PGRST202" } });
    expect(await invoke(getCaktoMembership, { userId })).toHaveProperty("error");
    vi.stubEnv("CAKTO_CHECKOUT_ENABLED", "false");
    expect(await invoke(getCaktoMembership, { userId })).toEqual({ membership: null });
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PremiumCheckoutOptions } from "@/lib/cakto-checkout.functions";

const fixture = vi.hoisted(() => ({
  options: {
    provider: "cakto",
    offers: [
      { plan: "premium_monthly", priceCents: 1990, days: 30 },
      { plan: "premium_quarterly", priceCents: 4990, days: 90 },
      { plan: "premium_yearly", priceCents: 14990, days: 365 },
    ],
  } as PremiumCheckoutOptions,
  mode: "user",
  isPremium: false,
  userId: "11111111-1111-4111-8111-111111111111",
  navigate: vi.fn(),
  search: {} as { origem?: "daily_limit" | "explicacao" | "caderno_erros" | "plano_estudos" },
  checkout: vi.fn(),
  portal: vi.fn(),
  readMembership: vi.fn(),
  refreshPremium: vi.fn(),
  reload: vi.fn(),
}));

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  createFileRoute: () => (options: { component: ComponentType }) => ({
    options,
    useLoaderData: () => fixture.options,
    useSearch: () => fixture.search,
  }),
  useNavigate: () => fixture.navigate,
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/cakto-checkout.functions", () => ({
  createCaktoCheckout: fixture.checkout,
  getCaktoMembership: fixture.readMembership,
  getPremiumCheckoutOptions: vi.fn(),
}));
vi.mock("@/lib/payments.functions", () => ({ createPortalSession: fixture.portal }));
vi.mock("@/lib/volta-store", () => ({
  useVolta: () => ({
    mode: fixture.mode,
    isPremium: fixture.isPremium,
    session: fixture.mode === "user" ? { user: { id: fixture.userId } } : null,
    refreshPremium: fixture.refreshPremium,
    enemPractice: { reload: fixture.reload },
  }),
}));
vi.mock("@/components/volta/Checkout", () => ({
  CheckoutModal: () => <p>Checkout Stripe</p>,
  PaymentTestModeBanner: () => null,
}));

import { Route } from "@/routes/_volta.premium";

function showPremium() {
  const Page = Route.options.component as ComponentType;
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <Page />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  document.cookie = "_ga=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
  fixture.mode = "user";
  fixture.isPremium = false;
  fixture.checkout.mockResolvedValue({ error: "Falha simulada" });
  fixture.readMembership.mockResolvedValue({ membership: null });
  fixture.portal.mockResolvedValue({ error: "Falha simulada" });
});
afterEach(cleanup);

describe("Premium plan selection", () => {
  it("shows all Cakto prices and submits the selected quarterly plan", async () => {
    showPremium();
    expect(screen.getByText(/R\$\s*19,90/)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*49,90/)).toBeInTheDocument();
    expect(screen.getByText(/R\$\s*149,90/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Assinar trimestral/ }));
    await waitFor(() =>
      expect(fixture.checkout).toHaveBeenCalledExactlyOnceWith({
        data: { userId: fixture.userId, plan: "premium_quarterly" },
      }),
    );
    expect(screen.queryByText("Checkout Stripe")).not.toBeInTheDocument();
  });

  it("sends the GA client id with the Cakto checkout", async () => {
    document.cookie = "_ga=GA1.1.1234567890.9876543210";
    showPremium();
    fireEvent.click(screen.getByRole("button", { name: /Assinar mensal/ }));
    await waitFor(() =>
      expect(fixture.checkout).toHaveBeenCalledExactlyOnceWith({
        data: {
          userId: fixture.userId,
          plan: "premium_monthly",
          gaClientId: "1234567890.9876543210",
        },
      }),
    );
  });

  it("sends a guest to sign in before starting checkout", async () => {
    fixture.mode = "guest";
    showPremium();
    fireEvent.click(screen.getByRole("button", { name: /Assinar anual/ }));
    await waitFor(() =>
      expect(fixture.navigate).toHaveBeenCalledWith({
        to: "/entrar",
        search: { next: "/premium" },
      }),
    );
    expect(fixture.checkout).not.toHaveBeenCalled();
  });

  it("routes an active Cakto subscriber to Cakto and a Stripe subscriber to Stripe", async () => {
    fixture.isPremium = true;
    fixture.readMembership.mockResolvedValue({
      membership: { plan: "premium_quarterly", paidUntil: "2027-02-13T00:00:00Z" },
    });
    showPremium();
    expect(
      await screen.findByRole("link", { name: "Gerenciar assinatura na Cakto" }),
    ).toHaveAttribute("href", "https://assinatura.cakto.com.br");
    expect(fixture.portal).not.toHaveBeenCalled();
    cleanup();
    fixture.readMembership.mockResolvedValue({ membership: null });
    showPremium();
    fireEvent.click(await screen.findByRole("button", { name: /^Gerenciar assinatura$/ }));
    await waitFor(() => expect(fixture.portal).toHaveBeenCalledExactlyOnceWith({ data: {} }));
  });
});

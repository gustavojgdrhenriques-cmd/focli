vi.mock("@/lib/enem.functions", () => ({
  enemStudySnapshot: "enemSnapshot",
  enemSubmitAttempt: "enemSubmit",
  enemStudySolution: "enemSolution",
}));
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoltaProvider, useVolta } from "@/lib/volta-store";
const mock = vi.hoisted(() => ({
  auth: null as null | ((event: string, session: unknown) => void),
  status: vi.fn(),
  docs: vi.fn(),
}));
vi.mock("@/lib/premium.functions", () => ({
  premiumStatus: "status",
  listPremiumDocuments: "docs",
  savePremiumDocument: "save",
  deletePremiumJourney: "delete",
  advancedStatistics: "stats",
}));
vi.mock("@tanstack/react-start", () => ({
  useServerFn: (key: string) =>
    key === "status" ? mock.status : key === "docs" ? mock.docs : async () => ({ ok: true }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null } }),
      onAuthStateChange: (fn: typeof mock.auth) => {
        mock.auth = fn;
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
    },
    from: () => {
      const builder = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        maybeSingle: async () => ({ data: null }),
        then: (fn: (arg: unknown) => unknown) => Promise.resolve({ data: [] }).then(fn),
      };
      return builder;
    },
    channel: () => {
      const channel = { on: () => channel, subscribe: () => channel };
      return channel;
    },
    removeChannel: async () => {},
  },
}));
function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
let observed: ReturnType<typeof useVolta>;
function Observe() {
  observed = useVolta();
  return null;
}
const signIn = async (id: string) => {
  await act(async () => {
    mock.auth?.("SIGNED_IN", { user: { id } });
    await new Promise((r) => setTimeout(r, 10));
  });
};
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});
describe("actual store with mocked auth and server transport", () => {
  it("late Premium result for B cannot grant A access after account switch", async () => {
    const old = deferred<{ active: boolean }>();
    mock.status.mockImplementationOnce(() => old.promise).mockResolvedValue({ active: false });
    mock.docs.mockResolvedValue({ journeys: [], plans: [] });
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await waitFor(() => expect(observed.mode).toBe("none"));
    await signIn("B");
    await waitFor(() => expect(mock.status).toHaveBeenCalledTimes(1));
    await signIn("A");
    await waitFor(() => expect(mock.status).toHaveBeenCalledTimes(2));
    await act(async () => {
      old.resolve({ active: true });
    });
    expect(observed.session?.user.id).toBe("A");
    expect(observed.isPremium).toBe(false);
    expect(observed.customJourneys).toEqual([]);
  });
  it("late private document response cannot populate A after B signs out", async () => {
    const old = deferred<{ journeys: { id: string }[]; plans: never[] }>();
    mock.status.mockResolvedValueOnce({ active: true }).mockResolvedValue({ active: false });
    mock.docs.mockReturnValueOnce(old.promise);
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await waitFor(() => expect(observed.mode).toBe("none"));
    await signIn("B");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    await signIn("A");
    await act(async () => {
      old.resolve({ journeys: [{ id: "private-B" }], plans: [] });
    });
    expect(observed.session?.user.id).toBe("A");
    expect(observed.customJourneys).toEqual([]);
    expect(observed.weeklyPlans).toEqual([]);
  });
  it("plan refresh invalidates pending documents and removes Premium on revocation", async () => {
    const old = deferred<{ journeys: { id: string }[]; plans: never[] }>();
    mock.status.mockResolvedValueOnce({ active: true }).mockResolvedValue({ active: false });
    mock.docs.mockReturnValueOnce(old.promise);
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await waitFor(() => expect(observed.mode).toBe("none"));
    await signIn("B");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    await act(async () => {
      await observed.refreshPremium();
    });
    await act(async () => {
      old.resolve({ journeys: [{ id: "revoked-B" }], plans: [] });
    });
    expect(observed.isPremium).toBe(false);
    expect(observed.customJourneys).toEqual([]);
  });
});

vi.mock("@/lib/enem.functions", () => ({
  enemStudySnapshot: "enemSnapshot",
  enemSubmitAttempt: "enemSubmit",
  enemStudySolution: "enemSolution",
}));
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoltaProvider, useVolta } from "@/lib/volta-store";
import type { CustomJourney, WeeklyPlan } from "@/lib/premium-policy";

const mock = vi.hoisted(() => ({
  auth: null as null | ((event: string, session: unknown) => void),
  status: vi.fn(),
  docs: vi.fn(),
  save: vi.fn(),
}));
vi.mock("@/lib/premium.functions", () => ({
  premiumStatus: "status",
  listPremiumDocuments: "docs",
  savePremiumDocument: "save",
  deletePremiumJourney: "save",
  advancedStatistics: "save",
}));
vi.mock("@tanstack/react-start", () => ({
  useServerFn: (key: string) =>
    key === "status" ? mock.status : key === "docs" ? mock.docs : mock.save,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: (fn: typeof mock.auth) => {
        mock.auth = fn;
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
    from: () => {
      const builder = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        maybeSingle: async () => ({ data: null, error: null }),
        then: (resolve: (value: unknown) => unknown) =>
          Promise.resolve({ data: [], error: null }).then(resolve),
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

type Documents = { journeys: CustomJourney[]; plans: WeeklyPlan[] };
function documents(id: string): Documents {
  return {
    journeys: [{ id, title: id, description: "", status: "draft", steps: [], revision: 0 }],
    plans: [{ id, week_start: "2026-10-19", priorities: [], tasks: [], revision: 0 }],
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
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
async function signIn(id: string) {
  await act(async () => {
    mock.auth?.("SIGNED_IN", { user: { id } });
    await new Promise((resolve) => setTimeout(resolve, 10));
  });
}
async function mount() {
  render(
    <VoltaProvider>
      <Observe />
    </VoltaProvider>,
  );
  await waitFor(() => expect(observed.mode).toBe("none"));
}

beforeEach(() => {
  mock.auth = null;
  mock.status.mockReset().mockResolvedValue({ active: true });
  mock.docs.mockReset().mockResolvedValue(documents("confirmed"));
  mock.save.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("Premium documents across entitlement revalidation", () => {
  it("replaces a pending initial read when focus confirms Premium remains active", async () => {
    const initial = deferred<Documents>();
    mock.docs.mockReturnValueOnce(initial.promise).mockResolvedValue(documents("replacement"));
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    act(() => window.dispatchEvent(new Event("focus")));
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(observed.customJourneys).toEqual(documents("replacement").journeys));
    await act(async () => initial.resolve(documents("obsolete")));
    expect(observed.weeklyPlans).toEqual(documents("replacement").plans);
    expect(observed.customJourneys).toEqual(documents("replacement").journeys);
    expect(observed.isPremium).toBe(true);
    expect(observed.premiumError).toBeNull();
  });

  it("replaces a post-save document read interrupted by an active status refresh", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(observed.customJourneys).toEqual(documents("confirmed").journeys));
    const afterSave = deferred<Documents>();
    mock.docs.mockReturnValueOnce(afterSave.promise).mockResolvedValue(documents("saved"));
    let saving!: Promise<void>;
    act(() => {
      saving = observed.saveJourney(documents("saved").journeys[0]!, true);
    });
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(2));
    await act(async () => observed.refreshPremium());
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(observed.customJourneys).toEqual(documents("saved").journeys));
    await act(async () => {
      afterSave.resolve(documents("obsolete"));
      await saving;
    });
    expect(observed.weeklyPlans).toEqual(documents("saved").plans);
  });

  it("does not read through an unconfirmed status or a stale callback after revocation", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const staleRefresh = observed.refreshDocuments;
    const status = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(status.promise);
    let refreshing!: Promise<void>;
    act(() => {
      refreshing = observed.refreshPremium();
    });
    await act(async () => staleRefresh());
    expect(mock.docs).toHaveBeenCalledTimes(1);
    await act(async () => {
      status.resolve({ active: false });
      await refreshing;
    });
    await act(async () => staleRefresh());
    expect(mock.docs).toHaveBeenCalledTimes(1);
    expect(observed.isPremium).toBe(false);
    expect(observed.customJourneys).toEqual([]);
    expect(observed.weeklyPlans).toEqual([]);
  });

  it("ignores replacement documents from A after B has loaded", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const replacementA = deferred<Documents>();
    mock.docs.mockReturnValueOnce(replacementA.promise).mockResolvedValue(documents("B"));
    await act(async () => observed.refreshPremium());
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(2));
    await signIn("B");
    await waitFor(() => expect(observed.customJourneys).toEqual(documents("B").journeys));
    await act(async () => replacementA.resolve(documents("private-A")));
    expect(observed.session?.user.id).toBe("B");
    expect(observed.customJourneys).toEqual(documents("B").journeys);
    expect(observed.weeklyPlans).toEqual(documents("B").plans);
  });

  it("does not restore documents when an older active status resolves after revocation", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const older = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(older.promise).mockResolvedValue({ active: false });
    let oldRefresh!: Promise<void>;
    act(() => {
      oldRefresh = observed.refreshPremium();
    });
    await act(async () => observed.refreshPremium());
    await act(async () => {
      older.resolve({ active: true });
      await oldRefresh;
    });
    expect(observed.isPremium).toBe(false);
    expect(observed.customJourneys).toEqual([]);
    expect(mock.docs).toHaveBeenCalledTimes(1);
  });

  it("keeps confirmed documents on a replacement failure and allows retry", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(observed.customJourneys).toEqual(documents("confirmed").journeys));
    mock.docs.mockRejectedValueOnce(new Error("synthetic read failure"));
    await act(async () => observed.refreshPremium());
    await waitFor(() => expect(observed.premiumError).toContain("recuperar seus dados Premium"));
    expect(observed.customJourneys).toEqual(documents("confirmed").journeys);
    expect(observed.weeklyPlans).toEqual(documents("confirmed").plans);
    mock.docs.mockResolvedValue(documents("retried"));
    await act(async () => observed.refreshDocuments());
    expect(observed.customJourneys).toEqual(documents("retried").journeys);
    expect(observed.premiumError).toBeNull();
  });
});

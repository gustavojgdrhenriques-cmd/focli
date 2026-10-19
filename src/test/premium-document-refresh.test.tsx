import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoltaProvider, useVolta } from "@/lib/volta-store";
import type { CustomJourney, WeeklyPlan } from "@/lib/premium-policy";

const mock = vi.hoisted(() => ({
  auth: null as null | ((event: string, session: unknown) => void),
  status: vi.fn(),
  docs: vi.fn(),
  save: vi.fn(),
  realtime: null as null | (() => void),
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
      const channel = {
        on: (_event: string, _filter: unknown, callback: () => void) => {
          mock.realtime = callback;
          return channel;
        },
        subscribe: () => channel,
      };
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
    if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(10);
    else await new Promise((resolve) => setTimeout(resolve, 10));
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
  mock.realtime = null;
  mock.status.mockReset().mockResolvedValue({ active: true });
  mock.docs.mockReset().mockResolvedValue(documents("confirmed"));
  mock.save.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

describe("Premium documents across entitlement revalidation", () => {
  it("recovers automatically from a status transport that never settles and ignores its late reply", async () => {
    await mount();
    vi.useFakeTimers();
    await signIn("A");
    expect(mock.docs).toHaveBeenCalledTimes(1);
    const hung = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(hung.promise);
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      await vi.advanceTimersByTimeAsync(1);
    });
    const signal = mock.status.mock.lastCall?.[0].signal as AbortSignal;
    await act(async () => {
      mock.realtime?.();
      await vi.advanceTimersByTimeAsync(6 * 60000);
    });
    expect(signal.aborted).toBe(true);
    expect(mock.status.mock.calls.length).toBeGreaterThanOrEqual(3);
    expect(observed.isPremium).toBe(true);
    await act(async () => hung.resolve({ active: false }));
    expect(observed.isPremium).toBe(true);
    expect(observed.customJourneys).toEqual(documents("confirmed").journeys);
  });

  it("bounds a hanging document read, retries on automatic revalidation and ignores its late reply", async () => {
    await mount();
    vi.useFakeTimers();
    await signIn("A");
    expect(mock.docs).toHaveBeenCalledTimes(1);
    const hung = deferred<Documents>();
    mock.docs.mockReturnValueOnce(hung.promise).mockResolvedValue(documents("recovered"));
    let reading!: Promise<unknown>;
    act(() => {
      reading = observed.refreshDocuments().catch((error: unknown) => error);
    });
    const signal = mock.docs.mock.lastCall?.[0].signal as AbortSignal;
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      mock.realtime?.();
      await vi.advanceTimersByTimeAsync(6 * 60000);
    });
    expect(await reading).toBeInstanceOf(Error);
    expect(signal.aborted).toBe(true);
    expect(observed.customJourneys).toEqual(documents("recovered").journeys);
    await act(async () => hung.resolve(documents("late-obsolete")));
    expect(observed.weeklyPlans).toEqual(documents("recovered").plans);
  });

  it("aborts pending read transports immediately on identity switch without affecting B", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const oldDocs = deferred<Documents>();
    const oldStatus = deferred<{ active: boolean }>();
    mock.docs.mockReturnValueOnce(oldDocs.promise).mockResolvedValue(documents("B"));
    mock.status.mockReturnValueOnce(oldStatus.promise);
    let reading!: Promise<void>;
    let refreshing!: Promise<void>;
    act(() => {
      reading = observed.refreshDocuments();
      refreshing = observed.refreshPremium();
    });
    const docSignal = mock.docs.mock.lastCall?.[0].signal as AbortSignal;
    const statusSignal = mock.status.mock.lastCall?.[0].signal as AbortSignal;
    act(() => mock.auth?.("SIGNED_IN", { user: { id: "B" } }));
    expect(docSignal.aborted).toBe(true);
    expect(statusSignal.aborted).toBe(true);
    await waitFor(() => expect(observed.customJourneys).toEqual(documents("B").journeys));
    await act(async () => {
      await Promise.all([reading, refreshing]);
      oldDocs.resolve(documents("private-A"));
      oldStatus.resolve({ active: false });
    });
    expect(observed.session?.user.id).toBe("B");
    expect(observed.isPremium).toBe(true);
    expect(observed.weeklyPlans).toEqual(documents("B").plans);
    expect(observed.premiumError).toBeNull();
  });

  it("aborts pending reads and removes their deadline timers on unmount", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    mock.docs.mockReturnValueOnce(new Promise<Documents>(() => {}));
    mock.status.mockReturnValueOnce(new Promise<{ active: boolean }>(() => {}));
    vi.useFakeTimers();
    let reading!: Promise<void>;
    let refreshing!: Promise<void>;
    act(() => {
      reading = observed.refreshDocuments();
      refreshing = observed.refreshPremium();
    });
    const docSignal = mock.docs.mock.lastCall?.[0].signal as AbortSignal;
    const statusSignal = mock.status.mock.lastCall?.[0].signal as AbortSignal;
    cleanup();
    await Promise.all([reading, refreshing]);
    expect(docSignal.aborted).toBe(true);
    expect(statusSignal.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("finishes a slow read across repeated focus, realtime and interval events", async () => {
    const slow = deferred<Documents>();
    mock.docs.mockReturnValue(new Promise<Documents>(() => {})).mockReturnValueOnce(slow.promise);
    await mount();
    vi.useFakeTimers();
    await signIn("A");
    expect(mock.docs).toHaveBeenCalledTimes(1);
    for (let round = 0; round < 3; round += 1) {
      await act(async () => {
        window.dispatchEvent(new Event("focus"));
        mock.realtime?.();
        await vi.advanceTimersByTimeAsync(60000);
      });
    }
    await act(async () => slow.resolve(documents("slow-confirmed")));
    expect(observed.customJourneys).toEqual(documents("slow-confirmed").journeys);
    expect(observed.weeklyPlans).toEqual(documents("slow-confirmed").plans);
    expect(mock.docs).toHaveBeenCalledTimes(1);
  });

  it("coalesces an event burst into one pending status and one trailing revalidation", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const pending = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(pending.promise);
    vi.useFakeTimers();
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      await vi.advanceTimersByTimeAsync(1);
      for (let i = 0; i < 30; i += 1) {
        window.dispatchEvent(new Event("focus"));
        mock.realtime?.();
      }
      await vi.advanceTimersByTimeAsync(60000);
    });
    expect(mock.status).toHaveBeenCalledTimes(2);
    await act(async () => {
      pending.resolve({ active: true });
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(mock.status).toHaveBeenCalledTimes(3);
  });

  it("holds completed documents until the pending entitlement is confirmed", async () => {
    const slow = deferred<Documents>();
    mock.docs.mockReturnValueOnce(slow.promise);
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const status = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(status.promise);
    let refreshing!: Promise<void>;
    act(() => {
      refreshing = observed.refreshPremium();
    });
    await act(async () => slow.resolve(documents("held")));
    expect(observed.customJourneys).toEqual([]);
    await act(async () => {
      status.resolve({ active: true });
      await refreshing;
    });
    expect(observed.customJourneys).toEqual(documents("held").journeys);
    expect(mock.docs).toHaveBeenCalledTimes(1);
  });

  it("discards held documents if pending entitlement is revoked", async () => {
    const slow = deferred<Documents>();
    mock.docs.mockReturnValueOnce(slow.promise);
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const status = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(status.promise);
    let refreshing!: Promise<void>;
    act(() => {
      refreshing = observed.refreshPremium();
    });
    await act(async () => slow.resolve(documents("revoked")));
    await act(async () => {
      status.resolve({ active: false });
      await refreshing;
    });
    expect(observed.isPremium).toBe(false);
    expect(observed.customJourneys).toEqual([]);
    expect(observed.weeklyPlans).toEqual([]);
  });

  it("does not wait for an obsolete slow status after the newest status confirms access", async () => {
    const slow = deferred<Documents>();
    mock.docs.mockReturnValueOnce(slow.promise);
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const oldStatus = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(oldStatus.promise);
    let oldRefresh!: Promise<void>;
    act(() => {
      oldRefresh = observed.refreshPremium();
    });
    await act(async () => slow.resolve(documents("held")));
    await act(async () => observed.refreshPremium());
    expect(observed.customJourneys).toEqual(documents("held").journeys);
    expect(mock.docs).toHaveBeenCalledTimes(1);
    await act(async () => {
      oldStatus.resolve({ active: false });
      await oldRefresh;
    });
    expect(observed.isPremium).toBe(true);
    expect(observed.customJourneys).toEqual(documents("held").journeys);
  });

  it.each(["saveJourney", "deleteJourney", "savePlan"] as const)(
    "%s during a pending status invalidates a completed pre-write snapshot",
    async (operation) => {
      const preWrite = deferred<Documents>();
      mock.docs.mockReturnValueOnce(preWrite.promise).mockResolvedValue(documents("post-write"));
      await mount();
      await signIn("A");
      await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
      const status = deferred<{ active: boolean }>();
      mock.status.mockReturnValueOnce(status.promise);
      let refreshing!: Promise<void>;
      act(() => {
        refreshing = observed.refreshPremium();
      });
      await act(async () => preWrite.resolve(documents("pre-write")));
      await act(async () => {
        if (operation === "savePlan")
          await observed.savePlan(documents("post-write").plans[0]!, false);
        else if (operation === "saveJourney")
          await observed.saveJourney(documents("post-write").journeys[0]!, false);
        else await observed.deleteJourney(documents("post-write").journeys[0]!);
      });
      await act(async () => {
        status.resolve({ active: true });
        await refreshing;
      });
      await waitFor(() =>
        expect(observed.customJourneys).toEqual(documents("post-write").journeys),
      );
      expect(mock.docs).toHaveBeenCalledTimes(2);
    },
  );

  it.each(["response", "exception"])(
    "fails closed after a status %s error and can recover",
    async (kind) => {
      const slow = deferred<Documents>();
      mock.docs.mockReturnValueOnce(slow.promise);
      await mount();
      await signIn("A");
      await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
      const staleRefresh = observed.refreshDocuments;
      if (kind === "response")
        mock.status.mockResolvedValueOnce({ error: "synthetic status failure" });
      else mock.status.mockRejectedValueOnce(new Error("synthetic status failure"));
      await act(async () => observed.refreshPremium());
      await act(async () => {
        slow.resolve(documents("must-not-apply"));
        await staleRefresh();
      });
      expect(observed.isPremium).toBe(false);
      expect(observed.customJourneys).toEqual([]);
      expect(observed.premiumError).toBeTruthy();
      expect(mock.docs).toHaveBeenCalledTimes(1);
      await act(async () => observed.refreshPremium());
      await waitFor(() => expect(observed.customJourneys).toEqual(documents("confirmed").journeys));
    },
  );

  it("observes a trailing realtime revocation after a pending active status", async () => {
    const slow = deferred<Documents>();
    mock.docs.mockReturnValueOnce(slow.promise);
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const pending = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(pending.promise).mockResolvedValue({ active: false });
    vi.useFakeTimers();
    await act(async () => {
      mock.realtime?.();
      await vi.advanceTimersByTimeAsync(1);
      mock.realtime?.();
      pending.resolve({ active: true });
      await vi.advanceTimersByTimeAsync(1);
    });
    await act(async () => slow.resolve(documents("revoked")));
    expect(mock.status).toHaveBeenCalledTimes(3);
    expect(mock.docs).toHaveBeenCalledTimes(1);
    expect(observed.isPremium).toBe(false);
    expect(observed.weeklyPlans).toEqual([]);
  });

  it("does not reuse a pre-save read when a write completes during status revalidation", async () => {
    const beforeSave = deferred<Documents>();
    mock.docs.mockReturnValueOnce(beforeSave.promise).mockResolvedValue(documents("after-save"));
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const status = deferred<{ active: boolean }>();
    mock.status.mockReturnValueOnce(status.promise);
    let refreshing!: Promise<void>;
    act(() => {
      refreshing = observed.refreshPremium();
    });
    await act(async () => observed.savePlan(documents("after-save").plans[0]!, true));
    await act(async () => {
      status.resolve({ active: true });
      await refreshing;
    });
    await waitFor(() => expect(observed.weeklyPlans).toEqual(documents("after-save").plans));
    await act(async () => beforeSave.resolve(documents("pre-save")));
    expect(observed.customJourneys).toEqual(documents("after-save").journeys);
    expect(mock.docs).toHaveBeenCalledTimes(2);
  });

  it("keeps the newest explicit document response when reads resolve out of order", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const older = deferred<Documents>();
    mock.docs.mockReturnValueOnce(older.promise).mockResolvedValue(documents("newest"));
    let oldRead!: Promise<void>;
    act(() => {
      oldRead = observed.refreshDocuments();
    });
    await act(async () => observed.refreshDocuments());
    await act(async () => {
      older.resolve(documents("old"));
      await oldRead;
    });
    expect(observed.customJourneys).toEqual(documents("newest").journeys);
  });

  it("fences the original A read even after switching A to B to A", async () => {
    const originalA = deferred<Documents>();
    mock.docs.mockReturnValueOnce(originalA.promise).mockResolvedValue(documents("current"));
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    const staleRefresh = observed.refreshDocuments;
    const staleRealtime = mock.realtime;
    await signIn("B");
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(3));
    const statusCalls = mock.status.mock.calls.length;
    await act(async () => {
      originalA.resolve(documents("original-private-A"));
      await staleRefresh();
      staleRealtime?.();
    });
    expect(observed.customJourneys).toEqual(documents("current").journeys);
    expect(mock.docs).toHaveBeenCalledTimes(3);
    expect(mock.status).toHaveBeenCalledTimes(statusCalls);
  });

  it("clears a queued automatic refresh on unmount", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    vi.useFakeTimers();
    act(() => window.dispatchEvent(new Event("focus")));
    cleanup();
    await vi.advanceTimersByTimeAsync(60001);
    expect(mock.status).toHaveBeenCalledTimes(1);
  });

  it("preserves a pending initial read when focus confirms Premium remains active", async () => {
    const initial = deferred<Documents>();
    mock.docs.mockReturnValueOnce(initial.promise).mockResolvedValue(documents("replacement"));
    await mount();
    await signIn("A");
    await waitFor(() => expect(mock.docs).toHaveBeenCalledTimes(1));
    act(() => window.dispatchEvent(new Event("focus")));
    await waitFor(() => expect(mock.status).toHaveBeenCalledTimes(2));
    expect(mock.docs).toHaveBeenCalledTimes(1);
    await act(async () => initial.resolve(documents("initial-confirmed")));
    expect(observed.weeklyPlans).toEqual(documents("initial-confirmed").plans);
    expect(observed.customJourneys).toEqual(documents("initial-confirmed").journeys);
    expect(observed.isPremium).toBe(true);
    expect(observed.premiumError).toBeNull();
  });

  it("preserves a post-save document read across an active status refresh", async () => {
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
    expect(mock.docs).toHaveBeenCalledTimes(2);
    await act(async () => {
      afterSave.resolve(documents("saved"));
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

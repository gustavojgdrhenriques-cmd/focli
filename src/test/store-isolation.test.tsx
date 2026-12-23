vi.mock("@/lib/enem.functions", () => ({
  enemStudySnapshot: "enemSnapshot",
  enemSubmitAttempt: "enemSubmit",
  enemStudySolution: "enemSolution",
}));
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { todayKey } from "@/lib/volta-data";
import { VoltaProvider, useVolta } from "@/lib/volta-store";
const mock = vi.hoisted(() => ({
  auth: null as null | ((event: string, session: unknown) => void),
  status: vi.fn(),
  docs: vi.fn(),
  save: vi.fn(),
  write: vi.fn(),
  read: vi.fn(),
  getSession: vi.fn(),
  signOut: vi.fn(),
  calls: [] as { table: string; operation: string; values: unknown }[],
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
      getSession: () => mock.getSession(),
      signOut: () => mock.signOut(),
      onAuthStateChange: (fn: typeof mock.auth) => {
        mock.auth = fn;
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
    rpc: (name: string, values: unknown) => {
      mock.calls.push({ table: name, operation: "rpc", values });
      return mock.write();
    },
    from: (table: string) => {
      let mutation = false;
      const builder = {
        select: () => builder,
        eq: () => builder,
        order: () => builder,
        maybeSingle: () => mock.read(table),
        insert: (values: unknown) => {
          mock.calls.push({ table, operation: "insert", values });
          return mock.write();
        },
        update: (values: unknown) => {
          mock.calls.push({ table, operation: "update", values });
          mutation = true;
          return builder;
        },
        upsert: (values: unknown) => {
          mock.calls.push({ table, operation: "upsert", values });
          return mock.write();
        },
        then: (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) =>
          Promise.resolve(mutation ? mock.write() : mock.read(table)).then(resolve, reject),
      };
      return builder;
    },
    channel: () => {
      const c = { on: () => c, subscribe: () => c };
      return c;
    },
    removeChannel: async () => {},
  },
}));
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
const emptyRead = (table: string) => ({
  data:
    table === "profiles"
      ? { display_name: "Você", mascot_name: "Volti", mascot_color: "lavanda" }
      : [],
  error: null,
});
const mount = async () => {
  render(
    <VoltaProvider>
      <Observe />
    </VoltaProvider>,
  );
  await waitFor(() => expect(observed.mode).toBe("none"));
};
const signIn = async (id: string, event = "SIGNED_IN") => {
  await act(async () => {
    mock.auth?.(event, { user: { id } });
    await new Promise((r) => setTimeout(r, 10));
  });
};
beforeEach(() => {
  mock.calls.length = 0;
  mock.read.mockReset().mockImplementation(emptyRead);
  mock.write.mockReset().mockResolvedValue({ error: null });
  mock.status.mockReset().mockResolvedValue({ active: false });
  mock.docs.mockReset().mockResolvedValue({ journeys: [], plans: [] });
  mock.save.mockReset().mockResolvedValue({ ok: true });
  mock.getSession.mockReset().mockResolvedValue({ data: { session: null }, error: null });
  mock.signOut.mockReset().mockResolvedValue({ error: null });
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("identity fencing for asynchronous user operations", () => {
  const mutations = [
    (s: typeof observed) => s.addSession(25),
    (s: typeof observed) => s.completeMission("ciclo_questoes"),
    (s: typeof observed) => s.updateProfile({ mascot_name: "Private A" }),
    (s: typeof observed) => s.advanceJourney("primeiros-passos", 7),
  ];
  it.each(mutations)("rejects a late basic mutation after A changes to B", async (mutate) => {
    await mount();
    await signIn("A");
    const old = observed;
    const write = deferred<{ error: null }>();
    mock.write.mockReturnValue(write.promise);
    let pending!: Promise<unknown>;
    act(() => {
      pending = mutate(old).catch((error) => error);
    });
    await signIn("B");
    const before = structuredClone(observed.state);
    await act(async () => {
      write.resolve({ error: null });
      expect(await pending).toBeInstanceOf(Error);
    });
    expect(observed.session?.user.id).toBe("B");
    expect(observed.state).toEqual(before);
    const count = mock.calls.length;
    await expect(mutate(old)).rejects.toThrow("sessão mudou");
    expect(mock.calls).toHaveLength(count);
  });
  it("invalidates before the deferred SIGNED_OUT callback runs", async () => {
    await mount();
    await signIn("A");
    const write = deferred<{ error: null }>();
    mock.write.mockReturnValue(write.promise);
    const pending = observed.addSession(25).catch((error) => error);
    await act(async () => {
      mock.auth?.("SIGNED_OUT", null);
      write.resolve({ error: null });
      expect(await pending).toBeInstanceOf(Error);
    });
    expect(observed.state.sessions).toEqual([]);
  });
  it("logout invalidates immediately and its late completion cannot reset a new login", async () => {
    await mount();
    await signIn("A");
    const logout = deferred<{ error: null }>();
    mock.signOut.mockReturnValue(logout.promise);
    let pending!: Promise<void>;
    act(() => {
      pending = observed.signOut();
    });
    expect(observed.mode).toBe("none");
    expect(observed.session).toBeNull();
    await signIn("B");
    await act(async () => {
      logout.resolve({ error: null });
      await pending;
    });
    expect(observed.session?.user.id).toBe("B");
    expect(observed.mode).toBe("user");
  });
  it("ignores bootstrap getSession after a newer auth event", async () => {
    const bootstrap = deferred<{ data: { session: null }; error: null }>();
    mock.getSession.mockReturnValue(bootstrap.promise);
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await signIn("B");
    await act(async () => {
      bootstrap.resolve({ data: { session: null }, error: null });
    });
    expect(observed.session?.user.id).toBe("B");
    expect(observed.mode).toBe("user");
  });
  it("ignores a late base-data read from A after B has loaded", async () => {
    await mount();
    const old = deferred<{
      data: { display_name: string; mascot_name: string; mascot_color: string };
      error: null;
    }>();
    mock.read.mockImplementationOnce(() => old.promise);
    await signIn("A");
    await signIn("B");
    expect(observed.mode).toBe("user");
    await act(async () => {
      old.resolve({
        data: { display_name: "Private A", mascot_name: "Private A", mascot_color: "lavanda" },
        error: null,
      });
    });
    expect(observed.session?.user.id).toBe("B");
    expect(observed.state.profile.display_name).toBe("Você");
  });
  it("rejects late Premium saves without starting a document refresh for B", async () => {
    mock.status.mockResolvedValue({ active: true });
    await mount();
    await signIn("A");
    await waitFor(() => expect(observed.isPremium).toBe(true));
    const saved = deferred<{ ok: true }>();
    mock.save.mockReturnValue(saved.promise);
    const pending = observed
      .saveJourney(
        { id: "j", title: "Private A", description: "", status: "draft", steps: [], revision: 0 },
        true,
      )
      .catch((error) => error);
    await signIn("B");
    const reads = mock.docs.mock.calls.length;
    await act(async () => {
      saved.resolve({ ok: true });
      expect(await pending).toBeInstanceOf(Error);
    });
    expect(mock.docs).toHaveBeenCalledTimes(reads);
    expect(observed.customJourneys).toEqual([]);
  });
});

describe("read failures preserve confirmed and local data", () => {
  it("does not restore a stale session when an auth retry finishes after logout", async () => {
    mock.getSession.mockRejectedValueOnce(new Error("offline"));
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await waitFor(() => expect(observed.dataError).not.toBeNull());
    const retry = deferred<{ data: { session: { user: { id: string } } }; error: null }>();
    mock.getSession.mockReturnValue(retry.promise);
    let pending!: Promise<void>;
    act(() => {
      pending = observed.refreshData();
    });
    await act(async () => {
      mock.auth?.("SIGNED_OUT", null);
      retry.resolve({ data: { session: { user: { id: "A" } } }, error: null });
      await pending;
    });
    expect(observed.session).toBeNull();
    await waitFor(() => expect(observed.mode).toBe("none"));
  });
  it.each(["profiles", "focus_sessions", "mission_completions", "journey_progress"])(
    "reports a %s failure on first load without claiming empty history",
    async (table) => {
      mock.read.mockImplementation((t: string) =>
        t === table ? { data: null, error: { message: "synthetic failure" } } : emptyRead(t),
      );
      await mount();
      await signIn("A");
      expect(observed.mode).toBe("loading");
      expect(observed.dataError).toContain("não foram apagados");
      mock.read.mockImplementation(emptyRead);
      await act(async () => {
        await observed.refreshData();
      });
      expect(observed.mode).toBe("user");
      expect(observed.dataError).toBeNull();
    },
  );
  it("account addSession only refreshes server history and cannot invent rewards", async () => {
    await mount();
    await signIn("A");
    await act(async () => { await observed.addSession(180); });
    expect(observed.state.sessions).toHaveLength(0);
    expect(mock.calls.some((call) => call.table === "focus_sessions" && call.operation === "insert")).toBe(false);
  });

  it("preserves loaded data and local writes on failed same-user token refresh and retry", async () => {
    await mount();
    await signIn("A");
    await act(async () => {
      await observed.addSession(25);
    });
    const before = structuredClone(observed.state);
    mock.read.mockImplementation(() => Promise.reject(new Error("transport offline")));
    await signIn("A", "TOKEN_REFRESHED");
    expect(observed.mode).toBe("user");
    expect(observed.state).toEqual(before);
    expect(observed.dataError).not.toBeNull();
    await act(async () => {
      await observed.refreshData();
    });
    expect(observed.state).toEqual(before);
  });
  it("does not apply a read started before a successful write", async () => {
    await mount();
    await signIn("A");
    const old = deferred<{ data: never[]; error: null }>();
    mock.read.mockImplementation((table: string) =>
      table === "focus_sessions" ? old.promise : emptyRead(table),
    );
    let refresh!: Promise<void>;
    act(() => {
      refresh = observed.refreshData();
    });
    await act(async () => {
      await observed.updateProfile({ mascot_name: "Confirmed" });
    });
    await act(async () => {
      old.resolve({ data: [], error: null });
      await refresh;
    });
    expect(observed.state.profile.mascot_name).toBe("Confirmed");
  });
  it("preserves corrupt guest storage instead of overwriting it with defaults", async () => {
    localStorage.setItem("volta-guest", "1");
    localStorage.setItem("volta-guest-state", "{invalid");
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await waitFor(() => expect(observed.dataError).toContain("preservados"));
    expect(observed.mode).toBe("loading");
    expect(localStorage.getItem("volta-guest-state")).toBe("{invalid");
  });
  it("keeps guest history intact on login failure and supports the Free guest flow", async () => {
    await mount();
    act(() => observed.startGuest());
    await act(async () => {
      await observed.addSession(5);
    });
    const local = localStorage.getItem("volta-guest-state");
    expect(JSON.parse(local!).sessions).toHaveLength(1);
    mock.read.mockImplementation(() => ({ data: null, error: { message: "offline" } }));
    await signIn("A");
    expect(localStorage.getItem("volta-guest-state")).toBe(local);
    expect(observed.dataError).not.toBeNull();
  });
  it("reloads a guest journey with its saved step count under Zod 4", async () => {
    await mount();
    act(() => observed.startGuest());
    await act(async () => {
      await observed.advanceJourney("primeiros-passos", 7);
    });
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem("volta-guest-state")!).journeys).toEqual({
        "primeiros-passos": 1,
      }),
    );

    cleanup();
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await waitFor(() => expect(observed.mode).toBe("guest"));
    expect(observed.state.journeys).toEqual({ "primeiros-passos": 1 });
    expect(observed.dataError).toBeNull();
  });
  it("retains confirmed Premium documents on transient read failures", async () => {
    mock.status.mockResolvedValue({ active: true });
    mock.docs.mockResolvedValue({ journeys: [{ id: "private-A" }], plans: [] });
    await mount();
    await signIn("A");
    await waitFor(() => expect(observed.customJourneys).toHaveLength(1));
    mock.docs.mockResolvedValue({ error: "offline" });
    await act(async () => {
      await expect(observed.refreshDocuments()).rejects.toThrow();
    });
    expect(observed.customJourneys).toEqual([{ id: "private-A" }]);
    expect(observed.premiumError).not.toBeNull();
    mock.status.mockResolvedValue({ active: false });
    await act(async () => {
      await observed.refreshPremium();
    });
    expect(observed.isPremium).toBe(false);
    expect(observed.customJourneys).toEqual([]);
  });
});

describe("logged-in mission day", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("uses the São Paulo date after UTC has already changed", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-16T00:30:00Z"));
    mock.read.mockImplementation((table: string) =>
      table === "mission_completions"
        ? { data: [{ mission_key: "comece", day: "2026-06-15", xp: 10 }], error: null }
        : emptyRead(table),
    );
    await mount();
    await signIn("A");
    await waitFor(() => expect(observed.mode).toBe("user"));
    expect(observed.todayMissions.has("comece")).toBe(true);
  });

  it("keeps the visitor day on the browser calendar", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-06-16T00:30:00Z"));
    localStorage.setItem(
      "volta-guest-state",
      JSON.stringify({
        profile: { display_name: "Visitante", mascot_name: "Volti", mascot_color: "lavanda" },
        sessions: [],
        missions: [{ mission_key: "questao_dia", day: todayKey(), xp: 10 }],
        journeys: {},
      }),
    );
    await mount();
    act(() => observed.startGuest());
    expect(observed.todayMissions.has("questao_dia")).toBe(true);
    await expect(observed.completeMission("ciclo_questoes")).rejects.toThrow(
      "Responda uma questão hoje antes de registrar sua vitória.",
    );
    expect(observed.state.missions).toHaveLength(1);
  });
});

describe("legacy mascot name fallback", () => {
  const guestState = (mascot_name: string) =>
    JSON.stringify({
      profile: { display_name: "Visitante", mascot_name, mascot_color: "lavanda" },
      sessions: [],
      missions: [],
      journeys: {},
    });

  it.each(["Volti", "volti", "  VOLTI  "])(
    "maps legacy guest mascot_name %j to Mascote without touching the account database",
    async (legacyName) => {
      localStorage.setItem("volta-guest", "1");
      localStorage.setItem("volta-guest-state", guestState(legacyName));
      render(
        <VoltaProvider>
          <Observe />
        </VoltaProvider>,
      );
      await waitFor(() => expect(observed.mode).toBe("guest"));
      expect(observed.state.profile.mascot_name).toBe("Mascote");
      expect(
        mock.calls.some((call) => call.table === "profiles" && call.operation === "update"),
      ).toBe(false);
    },
  );

  it("preserves a custom guest mascot name", async () => {
    localStorage.setItem("volta-guest", "1");
    localStorage.setItem("volta-guest-state", guestState("Capivara"));
    render(
      <VoltaProvider>
        <Observe />
      </VoltaProvider>,
    );
    await waitFor(() => expect(observed.mode).toBe("guest"));
    expect(observed.state.profile.mascot_name).toBe("Capivara");
  });

  it("maps a legacy account mascot_name to Mascote in memory only", async () => {
    await mount();
    await signIn("A");
    await waitFor(() => expect(observed.mode).toBe("user"));
    expect(observed.state.profile.mascot_name).toBe("Mascote");
    expect(
      mock.calls.some((call) => call.table === "profiles" && call.operation === "update"),
    ).toBe(false);
  });

  it("preserves a custom account mascot name", async () => {
    mock.read.mockImplementation((table: string) =>
      table === "profiles"
        ? {
            data: { display_name: "Você", mascot_name: "Capivara", mascot_color: "lavanda" },
            error: null,
          }
        : emptyRead(table),
    );
    await mount();
    await signIn("A");
    await waitFor(() => expect(observed.mode).toBe("user"));
    expect(observed.state.profile.mascot_name).toBe("Capivara");
  });
});

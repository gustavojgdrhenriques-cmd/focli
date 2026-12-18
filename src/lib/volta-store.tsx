import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useEnemAccount } from "./enem-account";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { MISSIONS, SESSION_XP, saoPauloDay, todayKey, type MissionKey } from "./volta-data";
import type { MascotColor } from "@/components/volta/Mascot";
import { useServerFn } from "@tanstack/react-start";
import { trackEvent } from "./analytics";
import {
  premiumStatus,
  listPremiumDocuments,
  savePremiumDocument,
  deletePremiumJourney,
  advancedStatistics,
} from "./premium.functions";
import { type CustomJourney, type WeeklyPlan, type aggregateFocus } from "./premium-policy";

export type FocusSession = { minutes: number; xp: number; created_at: string };
export type MissionDone = { mission_key: string; day: string; xp: number };
export type Profile = { display_name: string; mascot_name: string; mascot_color: MascotColor };
type VoltaState = {
  profile: Profile;
  sessions: FocusSession[];
  missions: MissionDone[];
  journeys: Record<string, number>;
};
const GUEST_FLAG = "volta-guest";
const GUEST_STATE = "volta-guest-state";
const emptyState = (name = "Visitante"): VoltaState => ({
  profile: { display_name: name, mascot_name: "Volti", mascot_color: "lavanda" },
  sessions: [],
  missions: [],
  journeys: {},
});
const guestSchema = z.object({
  profile: z.object({
    display_name: z.string(),
    mascot_name: z.string(),
    mascot_color: z.enum(["lavanda", "menta", "dourado", "rosa", "oceano"]),
  }),
  sessions: z.array(
    z.object({ minutes: z.number().finite(), xp: z.number().finite(), created_at: z.string() }),
  ),
  missions: z.array(
    z.object({ mission_key: z.string(), day: z.string(), xp: z.number().finite() }),
  ),
  journeys: z.record(z.string(), z.number().finite()),
});
function readGuest() {
  const raw = localStorage.getItem(GUEST_STATE);
  return raw ? guestSchema.parse(JSON.parse(raw)) : emptyState();
}
type Mode = "loading" | "none" | "guest" | "user";
type Ctx = {
  enemPractice: ReturnType<typeof useEnemAccount>;
  mode: Mode;
  session: Session | null;
  state: VoltaState;
  xp: number;
  isPremium: boolean;
  dataError: string | null;
  refreshData: () => Promise<void>;
  premiumError: string | null;
  customJourneys: CustomJourney[];
  weeklyPlans: WeeklyPlan[];
  refreshDocuments: () => Promise<void>;
  saveJourney: (document: CustomJourney, isNew: boolean) => Promise<void>;
  deleteJourney: (document: CustomJourney) => Promise<void>;
  savePlan: (document: WeeklyPlan, isNew: boolean) => Promise<void>;
  getStatistics: (
    start: string,
    days: number,
    timeZone: string,
  ) => Promise<ReturnType<typeof aggregateFocus>>;
  refreshPremium: () => Promise<void>;
  todayMissions: Set<string>;
  questionXp: number;
  startGuest: (options?: { name?: string; origin?: string }) => void;
  signOut: () => Promise<void>;
  addSession: (minutes: number) => Promise<void>;
  completeMission: (key: MissionKey) => Promise<boolean>;
  updateProfile: (p: Partial<Profile>) => Promise<void>;
  advanceJourney: (key: string, total: number) => Promise<void>;
};
const VoltaContext = createContext<Ctx | null>(null);
const changedSession = () => new Error("Sua sessão mudou. Reabra a página e tente novamente.");

// Narrow compatibility types for committed 0017, pending hosted application.
// This is the same authenticated client: it does not bypass RLS or create schema.
type QuestionRewardsDatabase = Database & {
  public: {
    Tables: {
      question_xp_awards: {
        Row: { user_id: string; xp: number };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Functions: {
      claim_question_mission: {
        Args: { p_mission_key: string };
        Returns: boolean;
      };
    };
  };
};
const questionRewardsClient = supabase as unknown as SupabaseClient<QuestionRewardsDatabase>;

export function VoltaProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<VoltaState>(emptyState());
  const [questionXp, setQuestionXp] = useState(0);
  const [dataError, setDataError] = useState<string | null>(null);
  const [isPremium, setIsPremium] = useState(false);
  const [premiumDocumentRevision, setPremiumDocumentRevision] = useState(0);
  const [customJourneys, setCustomJourneys] = useState<CustomJourney[]>([]);
  const [weeklyPlans, setWeeklyPlans] = useState<WeeklyPlan[]>([]);
  const [premiumError, setPremiumError] = useState<string | null>(null);
  const readStatus = useServerFn(premiumStatus);
  const readDocuments = useServerFn(listPremiumDocuments);
  const saveDocument = useServerFn(savePremiumDocument);
  const removeJourney = useServerFn(deletePremiumJourney);
  const readStatistics = useServerFn(advancedStatistics);
  const mounted = useRef(true);
  const identity = useRef("none");
  const identityEpoch = useRef(0);
  const dataRequest = useRef(0);
  const mutationVersion = useRef(0);
  const statusRequest = useRef(0);
  const documentRequest = useRef(0);
  const premiumDocumentsAllowed = useRef(false);
  const authVersion = useRef(0);

  // Invalidate before deferred auth callbacks or logout I/O can complete.
  const switchIdentity = useCallback((key: string) => {
    if (identity.current === key) return;
    identity.current = key;
    identityEpoch.current += 1;
    dataRequest.current += 1;
    statusRequest.current += 1;
    documentRequest.current += 1;
    premiumDocumentsAllowed.current = false;
    mutationVersion.current += 1;
    setState(emptyState(key.startsWith("user:") ? "Você" : "Visitante"));
    setQuestionXp(0);
    setDataError(null);
    setPremiumError(null);
    setIsPremium(false);
    setCustomJourneys([]);
    setWeeklyPlans([]);
    setMode(key === "none" ? "none" : "loading");
  }, []);
  const current = useCallback(
    (epoch: number) => mounted.current && epoch === identityEpoch.current,
    [],
  );
  const loadUser = useCallback(
    async (userId: string) => {
      const epoch = identityEpoch.current;
      if (identity.current !== `user:${userId}`) return;
      const request = ++dataRequest.current;
      const version = mutationVersion.current;
      try {
        const [p, s, m, j, awards] = await Promise.all([
          supabase
            .from("profiles")
            .select("display_name,mascot_name,mascot_color")
            .eq("id", userId)
            .maybeSingle(),
          supabase
            .from("focus_sessions")
            .select("minutes,xp,created_at")
            .eq("user_id", userId)
            .order("created_at"),
          supabase.from("mission_completions").select("mission_key,day,xp").eq("user_id", userId),
          supabase.from("journey_progress").select("journey_key,steps_done").eq("user_id", userId),
          // Missing until 0017 is applied. Progress, the mascot and the Arena still load.
          questionRewardsClient.from("question_xp_awards").select("xp").eq("user_id", userId),
        ]);
        if (!current(epoch) || request !== dataRequest.current) return;
        if (p.error || s.error || m.error || j.error || !s.data || !m.data || !j.data)
          throw new Error("Read failed");
        const questionTotal =
          awards.error || !awards.data ? 0 : awards.data.reduce((sum, row) => sum + row.xp, 0);
        // A read started before a successful local write must not erase that write.
        if (version === mutationVersion.current) {
          setQuestionXp(questionTotal);
          setState((previous) =>
            current(epoch)
              ? {
                  profile: (p.data as Profile | null) ?? previous.profile,
                  sessions: s.data,
                  missions: m.data,
                  journeys: Object.fromEntries(
                    j.data.map((row) => [row.journey_key, row.steps_done]),
                  ),
                }
              : previous,
          );
        }
        setDataError(null);
        setMode("user");
      } catch {
        if (current(epoch) && request === dataRequest.current)
          setDataError("Não foi possível carregar seu progresso. Seus dados não foram apagados.");
      }
    },
    [current],
  );
  const loadGuest = useCallback(() => {
    try {
      const saved = readGuest();
      setState(saved);
      setDataError(null);
      setMode("guest");
    } catch {
      setDataError(
        "Não foi possível ler o progresso deste navegador. Os dados locais foram preservados.",
      );
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    const apply = (next: Session | null) => {
      if (!mounted.current) return;
      setSession(next);
      if (next) void loadUser(next.user.id);
      else if (identity.current === "guest") loadGuest();
      else {
        setDataError(null);
        setMode("none");
      }
    };
    const prepare = (next: Session | null) => {
      let key = next ? `user:${next.user.id}` : "none";
      if (!next) {
        try {
          if (localStorage.getItem(GUEST_FLAG)) key = "guest";
        } catch {
          /* unavailable storage does not grant a guest session */
        }
      }
      switchIdentity(key);
    };
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, next) => {
      const version = ++authVersion.current;
      prepare(next);
      setTimeout(() => {
        if (version === authVersion.current) apply(next);
      }, 0);
    });
    const bootstrap = authVersion.current;
    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted.current || bootstrap !== authVersion.current) return;
        if (error) {
          setDataError("Não foi possível verificar sua sessão. Tente novamente.");
          return;
        }
        prepare(data.session);
        apply(data.session);
      })
      .catch(() => {
        if (mounted.current && bootstrap === authVersion.current)
          setDataError("Não foi possível verificar sua sessão. Tente novamente.");
      });
    return () => {
      mounted.current = false;
      identityEpoch.current += 1;
      authVersion.current += 1;
      subscription.subscription.unsubscribe();
    };
  }, [loadUser, loadGuest, switchIdentity]);
  useEffect(() => {
    if (mode !== "guest" || identity.current !== "guest") return;
    try {
      localStorage.setItem(GUEST_STATE, JSON.stringify(state));
    } catch {
      setDataError("Não foi possível salvar o progresso neste navegador.");
    }
  }, [mode, state]);

  const uid = session?.user.id;
  const epoch = identityEpoch.current;
  const getIdentity = useCallback(() => identity.current, []);
  const enemPractice = useEnemAccount({
    userId: mode === "user" ? uid : undefined,
    epoch,
    current,
    getIdentity,
  });
  const assertIdentity = () => {
    if (
      !current(epoch) ||
      identity.current !== (uid ? `user:${uid}` : "guest") ||
      (!uid && mode !== "guest")
    )
      throw changedSession();
  };
  const refreshData = useCallback(async () => {
    if (!current(epoch)) return;
    if (uid && identity.current === `user:${uid}`) await loadUser(uid);
    else if (identity.current === "guest") loadGuest();
    else {
      try {
        const version = authVersion.current;
        const result = await supabase.auth.getSession();
        if (!current(epoch) || version !== authVersion.current) return;
        if (result.error) throw result.error;
        const next = result.data.session;
        switchIdentity(next ? `user:${next.user.id}` : "none");
        setSession(next);
        if (next) await loadUser(next.user.id);
        else {
          setMode("none");
          setDataError(null);
        }
      } catch {
        if (current(epoch)) setDataError("Não foi possível verificar sua sessão. Tente novamente.");
      }
    }
  }, [uid, epoch, current, loadUser, loadGuest, switchIdentity]);
  const refreshPremium = useCallback(async () => {
    if (!current(epoch) || identity.current !== `user:${uid}`) return;
    const request = ++statusRequest.current;
    documentRequest.current += 1;
    premiumDocumentsAllowed.current = false;
    try {
      const result = await readStatus();
      if (!current(epoch) || request !== statusRequest.current) return;
      if ("error" in result) {
        setIsPremium(false);
        setPremiumError(result.error ?? "Não foi possível verificar sua assinatura.");
        return;
      }
      premiumDocumentsAllowed.current = result.active;
      setIsPremium(result.active);
      setPremiumError(null);
      if (result.active) {
        // A true -> true refresh also invalidated any pending document read.
        setPremiumDocumentRevision((revision) => revision + 1);
      } else {
        setCustomJourneys([]);
        setWeeklyPlans([]);
      }
    } catch {
      if (current(epoch) && request === statusRequest.current) {
        setIsPremium(false);
        setPremiumError("Não foi possível verificar sua assinatura.");
      }
    }
  }, [uid, epoch, current, readStatus]);
  useEffect(() => {
    void refreshPremium();
  }, [refreshPremium]);
  const { ready: studyReady, hasPlus: studyHasPlus, reload: reloadStudyAccess } = enemPractice;
  const previousPremium = useRef({ epoch, isPremium });
  useEffect(() => {
    const previous = previousPremium.current;
    previousPremium.current = { epoch, isPremium };
    if (
      uid &&
      previous.epoch === epoch &&
      previous.isPremium !== isPremium &&
      studyReady &&
      studyHasPlus !== isPremium
    ) {
      void reloadStudyAccess();
    }
  }, [uid, epoch, isPremium, studyReady, studyHasPlus, reloadStudyAccess]);
  const refreshDocuments = useCallback(async () => {
    if (
      !uid ||
      !isPremium ||
      !premiumDocumentsAllowed.current ||
      !current(epoch) ||
      identity.current !== `user:${uid}`
    )
      return;
    const request = ++documentRequest.current;
    try {
      const result = await readDocuments();
      if (
        !current(epoch) ||
        request !== documentRequest.current ||
        !premiumDocumentsAllowed.current
      )
        return;
      if ("error" in result) throw new Error(result.error);
      setCustomJourneys(result.journeys);
      setWeeklyPlans(result.plans);
      setPremiumError(null);
    } catch {
      if (
        current(epoch) &&
        request === documentRequest.current &&
        premiumDocumentsAllowed.current
      ) {
        setPremiumError("Não foi possível recuperar seus dados do Plus. Tente novamente.");
        throw new Error("Não foi possível recuperar seus dados do Plus.");
      }
    }
  }, [uid, epoch, isPremium, current, readDocuments]);
  useEffect(() => {
    void refreshDocuments().catch(() => {});
  }, [refreshDocuments, premiumDocumentRevision]);
  useEffect(() => {
    if (!uid) return;
    const channel = supabase
      .channel(`subscription-${uid}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "subscriptions", filter: `user_id=eq.${uid}` },
        () => {
          void refreshPremium();
        },
      )
      .subscribe();
    const refresh = () => {
      void refreshPremium();
    };
    window.addEventListener("focus", refresh);
    const interval = window.setInterval(refresh, 60000);
    return () => {
      void supabase.removeChannel(channel);
      window.removeEventListener("focus", refresh);
      window.clearInterval(interval);
    };
  }, [uid, refreshPremium]);

  const saveJourney = async (document: CustomJourney, isNew: boolean) => {
    assertIdentity();
    const result = await saveDocument({ data: { kind: "journey", document, isNew } });
    assertIdentity();
    if ("error" in result) throw new Error(result.error);
    await refreshDocuments();
  };
  const deleteJourney = async (document: CustomJourney) => {
    assertIdentity();
    const result = await removeJourney({ data: { id: document.id, revision: document.revision } });
    assertIdentity();
    if ("error" in result) throw new Error(result.error);
    await refreshDocuments();
  };
  const savePlan = async (document: WeeklyPlan, isNew: boolean) => {
    assertIdentity();
    const result = await saveDocument({ data: { kind: "plan", document, isNew } });
    assertIdentity();
    if ("error" in result) throw new Error(result.error);
    await refreshDocuments();
  };
  const getStatistics = async (start: string, days: number, timeZone: string) => {
    assertIdentity();
    const result = await readStatistics({ data: { start, days, timeZone } });
    assertIdentity();
    if ("error" in result) throw new Error(result.error);
    return result.statistics;
  };
  const today = session?.user.id ? saoPauloDay() : todayKey();
  const todayMissions = useMemo(
    () => new Set(state.missions.filter((m) => m.day === today).map((m) => m.mission_key)),
    [state.missions, today],
  );
  const xp = useMemo(
    () =>
      state.sessions.reduce((a, s) => a + s.xp, 0) +
      state.missions.reduce((a, m) => a + m.xp, 0) +
      questionXp,
    [state, questionXp],
  );
  const completeMission = async (key: MissionKey) => {
    assertIdentity();
    if (todayMissions.has(key)) return false;
    const mission = MISSIONS.find((m) => m.key === key);
    if (!mission || key !== "ciclo_questoes") return false;
    if (!uid) throw new Error("Responda uma questão hoje antes de registrar sua vitória.");
    const { data, error } = await questionRewardsClient.rpc("claim_question_mission", { p_mission_key: "ciclo" });
    assertIdentity();
    if (error) throw error;
    await loadUser(uid);
    assertIdentity();
    return data === true;
  };
  const addSession = async (minutes: number) => {
    assertIdentity();
    const row = { minutes, xp: SESSION_XP, created_at: new Date().toISOString() };
    if (uid) {
      // Verified completion already writes the reward atomically in the database.
      // This method only refreshes account history; callers cannot mint a session.
      await loadUser(uid);
      assertIdentity();
      return;
    }
    mutationVersion.current += 1;
    setState((s) => (current(epoch) ? { ...s, sessions: [...s.sessions, row] } : s));
  };
  const updateProfile = async (p: Partial<Profile>) => {
    assertIdentity();
    if (p.mascot_color && !["lavanda", "menta"].includes(p.mascot_color) && (!uid || !isPremium))
      throw new Error("Uma assinatura Plus ativa é necessária.");
    if (uid) {
      const { error } = await supabase.from("profiles").update(p).eq("id", uid);
      assertIdentity();
      if (error) throw error;
    }
    mutationVersion.current += 1;
    setState((s) => (current(epoch) ? { ...s, profile: { ...s.profile, ...p } } : s));
  };
  const advanceJourney = async (key: string, total: number) => {
    assertIdentity();
    const next = Math.min(total, (state.journeys[key] ?? 0) + 1);
    if (uid) {
      const { error } = await supabase.from("journey_progress").upsert({
        user_id: uid,
        journey_key: key,
        steps_done: next,
        updated_at: new Date().toISOString(),
      });
      assertIdentity();
      if (error) throw error;
    }
    mutationVersion.current += 1;
    setState((s) => (current(epoch) ? { ...s, journeys: { ...s.journeys, [key]: next } } : s));
  };
  const startGuest = (options?: { name?: string; origin?: string }) => {
    if (session || identity.current.startsWith("user:")) throw changedSession();
    try {
      const saved = readGuest();
      if (options?.name) saved.profile.display_name = options.name;
      localStorage.setItem(GUEST_FLAG, "1");
      authVersion.current += 1;
      switchIdentity("guest");
      setSession(null);
      setState(saved);
      setDataError(null);
      setMode("guest");
      trackEvent("guest_started", { origin: options?.origin ?? "unknown" });
    } catch {
      setDataError(
        "Não foi possível ler o progresso deste navegador. Os dados locais foram preservados.",
      );
    }
  };
  const signOut = async () => {
    authVersion.current += 1;
    switchIdentity("none");
    setSession(null);
    setMode("none");
    try {
      localStorage.removeItem(GUEST_FLAG);
    } catch {
      /* keep logout fail closed */
    }
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };
  const value: Ctx = {
    enemPractice,
    mode,
    session,
    state,
    xp,
    isPremium,
    dataError,
    refreshData,
    premiumError,
    customJourneys,
    weeklyPlans,
    refreshDocuments,
    saveJourney,
    deleteJourney,
    savePlan,
    getStatistics,
    refreshPremium,
    todayMissions,
    questionXp,
    startGuest,
    signOut,
    addSession,
    completeMission,
    updateProfile,
    advanceJourney,
  };
  return <VoltaContext.Provider value={value}>{children}</VoltaContext.Provider>;
}
export function useVolta() {
  const context = useContext(VoltaContext);
  if (!context) throw new Error("useVolta fora do VoltaProvider");
  return context;
}

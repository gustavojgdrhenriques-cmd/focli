import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { MISSIONS, SESSION_XP, todayKey, type MissionKey } from "./volta-data";
import type { MascotColor } from "@/components/volta/Mascot";

export type FocusSession = { minutes: number; xp: number; created_at: string };
export type MissionDone = { mission_key: string; day: string; xp: number };
export type Profile = { display_name: string; mascot_name: string; mascot_color: MascotColor };
type VoltaState = { profile: Profile; sessions: FocusSession[]; missions: MissionDone[]; journeys: Record<string, number> };

const GUEST_FLAG = "volta-guest";
const GUEST_STATE = "volta-guest-state";
const emptyState = (name = "Visitante"): VoltaState => ({
  profile: { display_name: name, mascot_name: "Volti", mascot_color: "lavanda" },
  sessions: [],
  missions: [],
  journeys: {},
});

type Mode = "loading" | "none" | "guest" | "user";

type Ctx = {
  mode: Mode;
  session: Session | null;
  state: VoltaState;
  xp: number;
  isPremium: boolean;
  refreshPremium: () => Promise<void>;
  todayMissions: Set<string>;
  startGuest: (name?: string) => void;
  signOut: () => Promise<void>;
  addSession: (minutes: number) => Promise<void>;
  completeMission: (key: MissionKey) => Promise<boolean>;
  updateProfile: (p: Partial<Profile>) => Promise<void>;
  advanceJourney: (key: string, total: number) => Promise<void>;
};

const VoltaContext = createContext<Ctx | null>(null);

export function VoltaProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [state, setState] = useState<VoltaState>(emptyState());

  const loadUser = useCallback(async (uid: string) => {
    const [p, s, m, j] = await Promise.all([
      supabase.from("profiles").select("display_name,mascot_name,mascot_color").eq("id", uid).maybeSingle(),
      supabase.from("focus_sessions").select("minutes,xp,created_at").order("created_at"),
      supabase.from("mission_completions").select("mission_key,day,xp"),
      supabase.from("journey_progress").select("journey_key,steps_done"),
    ]);
    setState({
      profile: (p.data as Profile) ?? emptyState("Você").profile,
      sessions: s.data ?? [],
      missions: m.data ?? [],
      journeys: Object.fromEntries((j.data ?? []).map((r) => [r.journey_key, r.steps_done])),
    });
    setMode("user");
  }, []);

  useEffect(() => {
    const apply = (s: Session | null) => {
      setSession(s);
      if (s) {
        localStorage.removeItem(GUEST_FLAG);
        void loadUser(s.user.id);
      } else if (localStorage.getItem(GUEST_FLAG)) {
        const raw = localStorage.getItem(GUEST_STATE);
        setState(raw ? (JSON.parse(raw) as VoltaState) : emptyState());
        setMode("guest");
      } else {
        setState(emptyState());
        setMode("none");
      }
    };
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setTimeout(() => apply(s), 0));
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    return () => sub.subscription.unsubscribe();
  }, [loadUser]);

  useEffect(() => {
    if (mode === "guest") localStorage.setItem(GUEST_STATE, JSON.stringify(state));
  }, [mode, state]);

  const uid = session?.user.id;
  const [isPremium, setIsPremium] = useState(false);
  const refreshPremium = useCallback(async () => {
    const token = import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN'] as string | undefined;
    if (!uid || !token) return setIsPremium(false);
    const env = token.startsWith("pk_live_") ? "live" : "sandbox";
    const { data } = await supabase.from("subscriptions").select("status,current_period_end")
      .eq("user_id", uid).eq("environment", env).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const future = !data?.current_period_end || new Date(data.current_period_end) > new Date();
    setIsPremium(!!data && ((["active", "trialing", "past_due"].includes(data.status) && future) || (data.status === "canceled" && !!data.current_period_end && future)));
  }, [uid]);
  useEffect(() => { void refreshPremium(); }, [refreshPremium]);
  const today = todayKey();
  const todayMissions = useMemo(
    () => new Set(state.missions.filter((m) => m.day === today).map((m) => m.mission_key)),
    [state.missions, today],
  );
  const xp = useMemo(
    () => state.sessions.reduce((a, s) => a + s.xp, 0) + state.missions.reduce((a, m) => a + m.xp, 0),
    [state],
  );

  const completeMission = useCallback(
    async (key: MissionKey) => {
      if (todayMissions.has(key)) return false;
      const mission = MISSIONS.find((m) => m.key === key)!;
      const row = { mission_key: key, day: today, xp: mission.xp };
      if (uid) {
        const { error } = await supabase.from("mission_completions").insert({ ...row, user_id: uid });
        if (error && error.code !== "23505") throw error;
      }
      setState((s) => ({ ...s, missions: [...s.missions, row] }));
      return true;
    },
    [todayMissions, today, uid],
  );

  const addSession = useCallback(
    async (minutes: number) => {
      const row = { minutes, xp: SESSION_XP, created_at: new Date().toISOString() };
      if (uid) {
        const { error } = await supabase.from("focus_sessions").insert({ minutes, xp: SESSION_XP, user_id: uid });
        if (error) throw error;
      }
      setState((s) => ({ ...s, sessions: [...s.sessions, row] }));
    },
    [uid],
  );

  const updateProfile = useCallback(
    async (p: Partial<Profile>) => {
      if (uid) {
        const { error } = await supabase.from("profiles").update(p).eq("id", uid);
        if (error) throw error;
      }
      setState((s) => ({ ...s, profile: { ...s.profile, ...p } }));
    },
    [uid],
  );

  const advanceJourney = useCallback(
    async (key: string, total: number) => {
      const next = Math.min(total, (state.journeys[key] ?? 0) + 1);
      if (uid) {
        const { error } = await supabase
          .from("journey_progress")
          .upsert({ user_id: uid, journey_key: key, steps_done: next, updated_at: new Date().toISOString() });
        if (error) throw error;
      }
      setState((s) => ({ ...s, journeys: { ...s.journeys, [key]: next } }));
    },
    [uid, state.journeys],
  );

  const startGuest = useCallback((name?: string) => {
    localStorage.setItem(GUEST_FLAG, "1");
    const raw = localStorage.getItem(GUEST_STATE);
    const base = raw ? (JSON.parse(raw) as VoltaState) : emptyState();
    if (name) base.profile.display_name = name;
    setState(base);
    setMode("guest");
  }, []);

  const signOut = useCallback(async () => {
    localStorage.removeItem(GUEST_FLAG);
    await supabase.auth.signOut();
    setState(emptyState());
    setMode("none");
  }, []);

  const value: Ctx = { mode, session, state, xp, isPremium, refreshPremium, todayMissions, startGuest, signOut, addSession, completeMission, updateProfile, advanceJourney };
  return <VoltaContext.Provider value={value}>{children}</VoltaContext.Provider>;
}

export function useVolta() {
  const c = useContext(VoltaContext);
  if (!c) throw new Error("useVolta fora do VoltaProvider");
  return c;
}

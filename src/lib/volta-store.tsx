import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { MISSIONS, SESSION_XP, todayKey, type MissionKey } from "./volta-data";
import type { MascotColor } from "@/components/volta/Mascot";
import { useServerFn } from '@tanstack/react-start';
import { premiumStatus, listPremiumDocuments, savePremiumDocument, deletePremiumJourney, advancedStatistics } from './premium.functions';
import { type CustomJourney, type WeeklyPlan, type aggregateFocus } from './premium-policy';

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
  premiumError: string | null;
  customJourneys: CustomJourney[];
  weeklyPlans: WeeklyPlan[];
  refreshDocuments: () => Promise<void>;
  saveJourney: (document: CustomJourney, isNew: boolean) => Promise<void>;
  deleteJourney: (document: CustomJourney) => Promise<void>;
  savePlan: (document: WeeklyPlan, isNew: boolean) => Promise<void>;
  getStatistics: (start: string, days: number, timeZone: string) => Promise<ReturnType<typeof aggregateFocus>>;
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
  const readStatus = useServerFn(premiumStatus);
  const readDocuments = useServerFn(listPremiumDocuments);
  const saveDocument = useServerFn(savePremiumDocument);
  const removeJourney = useServerFn(deletePremiumJourney);
  const readStatistics = useServerFn(advancedStatistics);
  const [customJourneys, setCustomJourneys] = useState<CustomJourney[]>([]);
  const [weeklyPlans, setWeeklyPlans] = useState<WeeklyPlan[]>([]);
  const [premiumError, setPremiumError] = useState<string | null>(null);
  const identityEpoch = useRef(0);
  const statusRequest = useRef(0);
  const documentRequest = useRef(0);

  const loadUser = useCallback(async (uid: string) => {
    const epoch = identityEpoch.current;
    const [p, s, m, j] = await Promise.all([
      supabase.from("profiles").select("display_name,mascot_name,mascot_color").eq("id", uid).maybeSingle(),
      supabase.from("focus_sessions").select("minutes,xp,created_at").order("created_at"),
      supabase.from("mission_completions").select("mission_key,day,xp"),
      supabase.from("journey_progress").select("journey_key,steps_done"),
    ]);
    if (epoch !== identityEpoch.current) return;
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
      identityEpoch.current += 1;
      setIsPremium(false); setCustomJourneys([]); setWeeklyPlans([]);
      setState(emptyState());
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
    const epoch = identityEpoch.current;
    const request = ++statusRequest.current;
    documentRequest.current += 1;
    setIsPremium(false);
    setCustomJourneys([]); setWeeklyPlans([]); setPremiumError(null);
    if (!uid) return;
    try { const result = await readStatus(); if (epoch !== identityEpoch.current || request !== statusRequest.current) return; setIsPremium(result.active); if ('error' in result) setPremiumError(result.error ?? null); }
    catch { if (epoch === identityEpoch.current && request === statusRequest.current) setPremiumError('Não foi possível verificar sua assinatura.'); }
  }, [uid, readStatus]);
  useEffect(() => { void refreshPremium(); }, [refreshPremium]);
  const refreshDocuments = useCallback(async () => {
    const epoch = identityEpoch.current;
    const request = ++documentRequest.current;
    if (!uid || !isPremium) { setCustomJourneys([]); setWeeklyPlans([]); return; }
    const result = await readDocuments();
    if (epoch !== identityEpoch.current || request !== documentRequest.current) return;
    if ('error' in result) { setCustomJourneys([]); setWeeklyPlans([]); setPremiumError(result.error ?? null); throw new Error(result.error); }
    setCustomJourneys(result.journeys); setWeeklyPlans(result.plans); setPremiumError(null);
  }, [uid, isPremium, readDocuments]);
  useEffect(() => { void refreshDocuments().catch(() => {}); }, [refreshDocuments]);
  useEffect(() => {
    if (!uid) return;
    const channel = supabase.channel(`subscription-${uid}`).on('postgres_changes', { event: '*', schema: 'public', table: 'subscriptions', filter: `user_id=eq.${uid}` }, () => { void refreshPremium(); }).subscribe();
    const refresh = () => { void refreshPremium(); };
    window.addEventListener('focus', refresh);
    const interval = window.setInterval(refresh, 60000);
    return () => { void supabase.removeChannel(channel); window.removeEventListener('focus', refresh); window.clearInterval(interval); };
  }, [uid, refreshPremium]);
  const saveJourney = async (document: CustomJourney, isNew: boolean) => { const result = await saveDocument({ data: { kind: 'journey', document, isNew } }); if ('error' in result) throw new Error(result.error); await refreshDocuments(); };
  const deleteJourney = async (document: CustomJourney) => { const result = await removeJourney({ data: { id: document.id, revision: document.revision } }); if ('error' in result) throw new Error(result.error); await refreshDocuments(); };
  const savePlan = async (document: WeeklyPlan, isNew: boolean) => { const result = await saveDocument({ data: { kind: 'plan', document, isNew } }); if ('error' in result) throw new Error(result.error); await refreshDocuments(); };
  const getStatistics = async (start: string, days: number, timeZone: string) => { const result = await readStatistics({ data: { start, days, timeZone } }); if ('error' in result) throw new Error(result.error); return result.statistics; };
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
      const mission = MISSIONS.find((m) => m.key === key);
      if (!mission) return false;
      const row = { mission_key: key, day: today, xp: mission.xp };
      if (uid) {
        const { error } = await supabase.from("mission_completions").insert({ ...row, user_id: uid });
        if (error?.code === "23505") return false;
        if (error) throw error;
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
      if (p.mascot_color && !['lavanda', 'menta'].includes(p.mascot_color) && (!uid || !isPremium)) throw new Error('Uma assinatura Premium ativa é necessária.');
      if (uid) {
        const { error } = await supabase.from("profiles").update(p).eq("id", uid);
        if (error) throw error;
      }
      setState((s) => ({ ...s, profile: { ...s.profile, ...p } }));
    },
    [uid, isPremium],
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

  const value: Ctx = { mode, session, state, xp, isPremium, premiumError, customJourneys, weeklyPlans, refreshDocuments, saveJourney, deleteJourney, savePlan, getStatistics, refreshPremium, todayMissions, startGuest, signOut, addSession, completeMission, updateProfile, advanceJourney };
  return <VoltaContext.Provider value={value}>{children}</VoltaContext.Provider>;
}

export function useVolta() {
  const c = useContext(VoltaContext);
  if (!c) throw new Error("useVolta fora do VoltaProvider");
  return c;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Sparkle } from "@/components/volta/Logo";
import { Mascot } from "@/components/volta/Mascot";
import { PageHead } from "@/components/volta/ui";
import { SESSION_XP, stageOf } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import { countdownSecondsUntil, manageValidatedFocus, remainingFocusSeconds, type ValidatedFocusAttempt } from "@/lib/validated-focus";
import { pageSeo } from "@/lib/seo";

const OPTIONS = [5, 15, 25, 45];

export const Route = createFileRoute("/_volta/foco")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { min?: number } => {
    const n = Number(s["min"]);
    return OPTIONS.includes(n) ? { min: n } : {};
  },
  head: () => ({
    meta: [
      { title: "Hora do foco — Focli" },
      { name: "description", content: "Respire. Uma coisa de cada vez. Escolha 5, 15, 25 ou 45 minutos de foco." },
      { property: "og:title", content: "Hora do foco — Focli" },
      { property: "og:description", content: "Um momento só seu, no seu ritmo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/foco").meta,
    ],
    links: pageSeo("/foco").links,
  }),
  component: Foco,
});

function Foco() {
  const { min } = Route.useSearch();
  const { mode, session, state, xp, addSession, completeMission } = useVolta();
  const userId = mode === "user" ? session?.user.id ?? null : null;
  const [minutes, setMinutes] = useState(min ?? 15);
  const [task, setTask] = useState("");
  const [left, setLeft] = useState((min ?? 15) * 60);
  const [running, setRunning] = useState(false);
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const [attempt, setAttempt] = useState<ValidatedFocusAttempt | null>(null);
  const [uncertainAttempt, setUncertainAttempt] = useState<ValidatedFocusAttempt | null>(null);
  const [localOnly, setLocalOnly] = useState(false);
  const [competitiveNotice, setCompetitiveNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const endsAt = useRef<number | null>(null);
  const celebrationDialog = useRef<HTMLDivElement>(null);
  const accountRef = useRef<string | null>(null);
  const finishing = useRef(false);
  const locallyStarted = useRef(false);

  useEffect(() => {
    if (celebrate === null) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    celebrationDialog.current?.querySelector<HTMLElement>("a[href], button")?.focus();
    return () => previousFocus?.focus();
  }, [celebrate]);

  const handleCelebrationKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      setCelebrate(null);
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      celebrationDialog.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ??
        [],
    );
    if (focusable.length === 0) return;
    const first = focusable[0]!,
      last = focusable[focusable.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  useEffect(() => {
    accountRef.current = userId;
    setAttempt(null);
    setUncertainAttempt(null);
    setLocalOnly(false);
    setCompetitiveNotice(null);
    setRunning(false);
    setMinutes(min ?? 15);
    setLeft((min ?? 15) * 60);
    setTask("");
    setCelebrate(null);
    endsAt.current = null;
    locallyStarted.current = false;
    if (!userId) {
      setBusy(false);
      if (mode === "guest") setCompetitiveNotice("Modo visitante: o timer funciona localmente, sem XP competitivo.");
      return;
    }
    setBusy(true);
    let cancelled = false;
    void manageValidatedFocus("get").then(({ attempt: saved, event }) => {
      if (cancelled || accountRef.current !== userId) return;
      if (saved?.status === "running" || saved?.status === "paused") {
        setAttempt(saved);
        setMinutes(saved.selected_duration_seconds / 60);
        const remaining = remainingFocusSeconds(saved);
        setLeft(remaining);
        if (saved.status === "running") {
          endsAt.current = Date.now() + remaining * 1000;
          setRunning(true);
        }
        setCompetitiveNotice("Sessão de foco recuperada do servidor.");
      } else if (saved?.status === "completed" && event) {
        setCompetitiveNotice(`Última sessão confirmada: ${event.competitive_xp} XP competitivo.`);
      } else if (saved?.status === "expired") {
        setCompetitiveNotice("A sessão anterior expirou. Inicie uma nova sessão para obter XP competitivo.");
      }
    }).catch(() => {
      if (!cancelled && accountRef.current === userId)
        setCompetitiveNotice("Tempo competitivo indisponível. O timer continua funcionando sem pontuação competitiva.");
    }).finally(() => {
      if (!cancelled && accountRef.current === userId) setBusy(false);
    });
    return () => { cancelled = true; };
  }, [userId, min, mode]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const end = endsAt.current;
      if (end === null) return;
      const now = Date.now();
      const r = countdownSecondsUntil(end, now);
      setLeft(r);
      if (now >= end) { setRunning(false); void finish(true); }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const pick = (m: number) => {
    if (running || busy || attempt?.status === "paused") return;
    setMinutes(m);
    setLeft(m * 60);
  };
  const startLocal = (seconds = left, localOrigin = true) => {
    endsAt.current = Date.now() + seconds * 1000;
    locallyStarted.current = localOrigin;
    setRunning(true);
  };
  const start = async () => {
    if (busy) return;
    if (!userId || localOnly) { startLocal(); return; }
    setBusy(true);
    try {
      const response = attempt?.status === "paused"
        ? await manageValidatedFocus("resume", { attemptId: attempt.id, revision: attempt.revision })
        : await manageValidatedFocus("start", { durationSeconds: minutes * 60 });
      if (accountRef.current !== userId) return;
      const next = response.attempt;
      if (next?.status === "completed") {
        setAttempt(next);
        setRunning(false);
        setCompetitiveNotice(response.event
          ? `${response.event.competitive_xp} XP competitivo já confirmados em outra aba.`
          : "Sessão já concluída no servidor.");
        return;
      }
      if (next?.status === "expired" || next?.status === "cancelled") {
        setAttempt(null);
        setRunning(false);
        setCompetitiveNotice("A sessão já terminou no servidor. Inicie uma nova sessão.");
        return;
      }
      if (!next || next.status !== "running") throw new Error("Focus not running");
      setAttempt(next);
      const remaining = remainingFocusSeconds(next);
      setLeft(remaining);
      startLocal(remaining, attempt?.status === "paused" ? locallyStarted.current : response.created === true);
      setCompetitiveNotice(attempt?.status === "paused" ? "Sessão retomada no servidor." :
        response.created ? "Sessão iniciada no servidor." : "Sessão ativa recuperada do servidor.");
    } catch {
      if (accountRef.current !== userId) return;
      if (attempt?.status === "paused") {
        setCompetitiveNotice("Não foi possível retomar no servidor. Tente sincronizar novamente.");
      } else {
        setLocalOnly(true);
        setCompetitiveNotice("Tempo competitivo indisponível. O timer continuará sem pontuação competitiva.");
        startLocal();
      }
    } finally { if (accountRef.current === userId) setBusy(false); }
  };
  const pause = async () => {
    if (busy) return;
    if (!userId || localOnly || !attempt) { setRunning(false); return; }
    setBusy(true);
    try {
      const { attempt: next, event } = await manageValidatedFocus("pause", { attemptId: attempt.id, revision: attempt.revision });
      if (accountRef.current !== userId) return;
      if (next?.status === "completed") {
        setAttempt(next);
        setRunning(false);
        setCompetitiveNotice(event ? `${event.competitive_xp} XP competitivo já confirmados em outra aba.` :
          "Sessão já concluída no servidor.");
        return;
      }
      if (next?.status === "expired") {
        setAttempt(next);
        setRunning(false);
        setCompetitiveNotice("A sessão expirou. Inicie uma nova sessão para obter XP competitivo.");
        return;
      }
      if (!next || next.status !== "paused") throw new Error("Focus not paused");
      setAttempt(next);
      setLeft(remainingFocusSeconds(next));
      setRunning(false);
      setCompetitiveNotice("Sessão pausada no servidor.");
    } catch {
      if (accountRef.current === userId)
        setCompetitiveNotice("Não foi possível confirmar a pausa. O tempo competitivo pode continuar em andamento; sincronize antes de prosseguir.");
    } finally { if (accountRef.current === userId) setBusy(false); }
  };
  const reset = async () => {
    if (busy) return;
    if (uncertainAttempt) {
      setCompetitiveNotice(
        "Há uma sessão competitiva ativa no servidor. Sincronize ou encerre-a explicitamente antes de recomeçar.",
      );
      return;
    }
    if (userId && !localOnly && attempt && (attempt.status === "running" || attempt.status === "paused")) {
      setBusy(true);
      try {
        const { attempt: next } = await manageValidatedFocus("cancel", { attemptId: attempt.id, revision: attempt.revision });
        if (accountRef.current !== userId) return;
        if (!next || !["cancelled", "completed", "expired"].includes(next.status))
          throw new Error("Focus not cancelled");
        setAttempt(null);
      } catch {
        if (accountRef.current === userId) setCompetitiveNotice("Não foi possível reiniciar a sessão no servidor. Sincronize e tente novamente.");
        return;
      } finally { if (accountRef.current === userId) setBusy(false); }
    }
    setRunning(false);
    setLeft(minutes * 60);
    setLocalOnly(false);
    locallyStarted.current = false;
  };

  const synchronize = async () => {
    if (!userId || busy) return;
    setBusy(true);
    try {
      const { attempt: next, event } = await manageValidatedFocus("get", attempt ? { attemptId: attempt.id } : {});
      if (accountRef.current !== userId) return;
      if (localOnly) {
        setAttempt(null);
        setUncertainAttempt(
          next && (next.status === "running" || next.status === "paused") ? next : null,
        );
        setCompetitiveNotice(next && (next.status === "running" || next.status === "paused")
          ? "Há uma sessão competitiva ativa no servidor. Não é possível atribuí-la a esta aba; o timer local continua sem XP competitivo."
          : event ? `${event.competitive_xp} XP competitivo confirmados pelo servidor; o timer atual segue local.`
          : "Timer local em andamento, sem XP competitivo para esta sessão.");
        return;
      }
      if (next?.status === "running" || next?.status === "paused") {
        setAttempt(next);
        const remaining = remainingFocusSeconds(next);
        setLeft(remaining);
        setMinutes(next.selected_duration_seconds / 60);
        setRunning(next.status === "running");
        locallyStarted.current = false;
        if (next.status === "running") endsAt.current = Date.now() + remaining * 1000;
        setLocalOnly(false);
        setCompetitiveNotice("Sessão sincronizada com o servidor.");
      } else {
        setAttempt(null);
        setRunning(false);
        locallyStarted.current = false;
        setCompetitiveNotice(event ? `${event.competitive_xp} XP competitivo confirmados.` :
          next?.status === "expired" ? "A sessão expirou. Inicie uma nova sessão para obter XP competitivo." :
          "Nenhuma sessão competitiva ativa.");
      }
    } catch {
      if (accountRef.current === userId) setCompetitiveNotice("Não foi possível sincronizar. Tente novamente.");
    } finally { if (accountRef.current === userId) setBusy(false); }
  };

  const discardUncertain = async () => {
    if (!userId || busy || !uncertainAttempt) return;
    setBusy(true);
    try {
      const { attempt: next } = await manageValidatedFocus("cancel", {
        attemptId: uncertainAttempt.id,
        revision: uncertainAttempt.revision,
      });
      if (accountRef.current !== userId) return;
      if (!next || !["cancelled", "completed", "expired"].includes(next.status))
        throw new Error("Focus cancellation unconfirmed");
      setUncertainAttempt(null);
      setAttempt(null);
      setRunning(false);
      setLeft(minutes * 60);
      setLocalOnly(false);
      endsAt.current = null;
      locallyStarted.current = false;
      setCompetitiveNotice(
        next.status === "completed"
          ? "A sessão competitiva já foi concluída no servidor. Você pode iniciar outra."
          : "Sessão competitiva encerrada no servidor. Você pode iniciar outra.",
      );
    } catch {
      if (accountRef.current === userId)
        setCompetitiveNotice(
          "Não foi possível encerrar a sessão competitiva. Sincronize para obter o estado atualizado.",
        );
    } finally {
      if (accountRef.current === userId) setBusy(false);
    }
  };

  const finish = async (automatic = false) => {
    if (finishing.current) return;
    if ((!userId || localOnly || !attempt) && (!locallyStarted.current || (running && endsAt.current !== null ? countdownSecondsUntil(endsAt.current) : left) > 0)) {
      toast.error("Complete o tempo do timer para liberar os pontos.");
      return;
    }
    if (userId && (localOnly || !attempt)) {
      setRunning(false);
      setCompetitiveNotice("Sessão local concluída sem pontos. Inicie uma sessão confirmada no servidor para pontuar.");
      return;
    }
    finishing.current = true;
    setBusy(true);
    try {
      if (userId && attempt && !localOnly) {
        try {
          const result = await manageValidatedFocus("complete", { attemptId: attempt.id, revision: attempt.revision });
          if (accountRef.current !== userId) return;
          setAttempt(result.attempt);
          if (result.attempt?.status !== "completed") {
            setRunning(false);
            setCompetitiveNotice("A sessão não foi concluída no servidor e não liberou pontos.");
            return;
          }
          setCompetitiveNotice(result.event
            ? `${result.event.competitive_xp} XP competitivo confirmados para ${result.event.competitive_date} (UTC).`
            : "Sessão confirmada pelo servidor.");
        } catch {
          if (accountRef.current !== userId) return;
          setCompetitiveNotice("Complete todo o tempo da sessão. Se o timer já terminou, sincronize para confirmar os pontos.");
          return;
        }
      }
      if (automatic && !locallyStarted.current) {
        setRunning(false);
        return;
      }
      await addSession(minutes);
      if (userId && accountRef.current !== userId) return;
      let bonus = 0;
      if (await completeMission("comece")) bonus += 10;
      if (minutes >= 15 && (await completeMission("foco"))) bonus += 25;
      setCelebrate(SESSION_XP + bonus);
      locallyStarted.current = false;
      setLeft(minutes * 60);
      setRunning(false);
    } catch {
      toast.error("Não deu para salvar sua sessão. Tente de novo.");
    } finally { finishing.current = false; if (!userId || accountRef.current === userId) setBusy(false); }
  };

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const pct = 1 - left / (minutes * 60);
  const R = 120, C = 2 * Math.PI * R;

  return (
    <>
      <PageHead eyebrow="Um momento só seu" title="Respire. Uma coisa de cada vez." sub="O mundo pode esperar alguns minutinhos." />
      <section className="card-soft mx-auto max-w-[740px] px-4 py-6 text-center sm:px-6 sm:pb-10">
        <Mascot stage={stageOf(xp)} color={state.profile.mascot_color} className="w-32 md:-mb-6 md:mr-auto" />
        <input aria-label="Tarefa para esta sessão de foco" value={task} onChange={(e) => setTask(e.target.value)} maxLength={60} placeholder="Uma pequena tarefa importante"
          className="mx-auto block min-h-11 w-full max-w-sm border-b border-dashed border-input bg-transparent py-2 text-center font-display text-base sm:text-lg text-muted-foreground outline-none placeholder:text-muted-foreground focus:border-primary" />
        <div className="mx-auto mt-5 grid w-full max-w-sm grid-cols-2 gap-1 rounded-xl border border-border bg-muted p-1 sm:grid-cols-4">
          {OPTIONS.map((o) => (
            <button key={o} onClick={() => pick(o)} aria-pressed={minutes === o} disabled={running || busy || attempt?.status === "paused"}
              className={`min-h-11 rounded-lg px-2 py-2 text-sm ${minutes === o ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}>{o} min</button>
          ))}
        </div>
        <div className="relative mx-auto mt-8 aspect-square w-full max-w-64">
          <svg viewBox="0 0 256 256" className="absolute inset-0 size-full -rotate-90">
            <circle cx="128" cy="128" r={R} fill="none" stroke="var(--color-primary-soft)" strokeWidth="6" />
            <circle cx="128" cy="128" r={R} fill="none" stroke="var(--color-primary)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * pct} className="transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="font-display text-[3.6rem] font-medium tabular-nums tracking-tight">{mm}<span className="text-primary/40">:</span>{ss}</p>
            <p className="text-[0.55rem] uppercase tracking-[0.2em] text-subtle">{running ? "Você está indo bem" : "Seu tempo, seu ritmo"}</p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {running ? (
            <button onClick={pause} disabled={busy} className="btn-primary px-7 py-3.5 text-sm disabled:opacity-60"><Pause className="h-4 w-4" /> Pausar</button>
          ) : (
            <button onClick={start} disabled={busy} className="btn-primary min-h-11 px-5 py-3.5 text-sm sm:px-10 disabled:opacity-60"><Play className="h-4 w-4" /> {attempt?.status === "paused" || locallyStarted.current || left < minutes * 60 ? "Continuar" : "Iniciar foco"}</button>
          )}
          {(left < minutes * 60 || localOnly) && (
            <button
              onClick={reset}
              disabled={busy}
              aria-label="Recomeçar"
              className="btn-outline h-12 w-12 disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
        {competitiveNotice && (
          <div role="status" className="mx-auto mt-4 max-w-md text-sm text-muted-foreground">
            <p>{competitiveNotice}</p>
            {userId && (
              <button
                onClick={synchronize}
                disabled={busy}
                className="mt-2 text-primary underline disabled:opacity-60"
              >
                Sincronizar sessão
              </button>
            )}
            {userId && uncertainAttempt && (
              <div className="mt-3">
                <p>
                  Esta sessão pode estar em outra aba. Encerrá-la também interrompe o timer local
                  desta aba.
                </p>
                <button
                  onClick={discardUncertain}
                  disabled={busy}
                  className="mt-2 text-primary underline disabled:opacity-60"
                >
                  Encerrar sessão competitiva ativa e recomeçar
                </button>
              </div>
            )}
          </div>
        )}
        <p className="mt-5 text-[0.75rem] italic text-primary">“Você não precisa ir rápido. Só precisa ir.”</p>
        <div className="mx-auto mt-8 flex max-w-md flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-input bg-primary-softer p-4 text-left">
          <div>
            <p className="text-[0.75rem] font-semibold">Complete o tempo escolhido</p>
            <p className="text-[0.65rem] text-subtle">Os pontos são liberados após a sessão completa.</p>
          </div>
          <button onClick={() => void finish()} disabled={busy} className="btn-outline min-h-11 px-4 py-2 text-sm disabled:opacity-60">Concluir sessão</button>
        </div>
        <p className="mt-3 text-center">
          <Link
            to="/guia-timer-de-estudo"
            className="inline-flex min-h-11 items-center text-xs text-muted-foreground underline underline-offset-4"
          >
            Veja como usar o timer em sessões curtas
          </Link>
        </p>
      </section>

      {celebrate !== null && (
        <div className="fixed inset-0 z-50 grid items-start justify-items-center overflow-y-auto bg-foreground/30 p-4 backdrop-blur-sm sm:items-center sm:p-5">
          <div
            ref={celebrationDialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="focus-celebration-title"
            onKeyDown={handleCelebrationKeyDown}
            className="card-soft w-full max-w-sm p-5 text-center sm:p-8"
          >
            <Mascot stage={stageOf(xp)} color={state.profile.mascot_color} className="mx-auto w-40" />
            <p className="eyebrow mt-2">Uma pequena vitória</p>
            <h2 id="focus-celebration-title" className="mt-3 text-2xl font-bold">
              Você voltou para você!
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{minutes} minutos de presença. {state.profile.mascot_name} está orgulhoso.</p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gold px-3 py-1.5 text-sm font-bold text-gold-foreground"><Sparkle className="h-4 w-4" /> +{celebrate} XP</span>
            <div className="mt-7 grid gap-3">
              <Link to="/hoje" className="btn-primary py-3 text-sm">Voltar para Hoje</Link>
              <button onClick={() => setCelebrate(null)} className="min-h-11 text-sm text-muted-foreground">Fazer outra sessão</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

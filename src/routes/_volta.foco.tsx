import { createFileRoute, Link } from "@tanstack/react-router";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Sparkle } from "@/components/volta/Logo";
import { Mascot } from "@/components/volta/Mascot";
import { PageHead } from "@/components/volta/ui";
import { SESSION_XP, stageOf } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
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
  const { state, xp, addSession, completeMission } = useVolta();
  const [minutes, setMinutes] = useState(min ?? 15);
  const [task, setTask] = useState("");
  const [left, setLeft] = useState((min ?? 15) * 60);
  const [running, setRunning] = useState(false);
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const endsAt = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const r = Math.max(0, Math.round(((endsAt.current ?? 0) - Date.now()) / 1000));
      setLeft(r);
      if (r === 0) { setRunning(false); void finish(); }
    }, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const pick = (m: number) => { if (running) return; setMinutes(m); setLeft(m * 60); };
  const start = () => { endsAt.current = Date.now() + left * 1000; setRunning(true); };
  const pause = () => setRunning(false);
  const reset = () => { setRunning(false); setLeft(minutes * 60); };

  const finish = async () => {
    try {
      await addSession(minutes);
      let bonus = 0;
      if (await completeMission("comece")) bonus += 10;
      if (minutes >= 15 && (await completeMission("foco"))) bonus += 25;
      setCelebrate(SESSION_XP + bonus);
      setLeft(minutes * 60);
      setRunning(false);
    } catch {
      toast.error("Não deu para salvar sua sessão. Tente de novo.");
    }
  };

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const pct = 1 - left / (minutes * 60);
  const R = 120, C = 2 * Math.PI * R;

  return (
    <>
      <PageHead eyebrow="Um momento só seu" title="Respire. Uma coisa de cada vez." sub="O mundo pode esperar alguns minutinhos." />
      <section className="card-soft mx-auto max-w-[740px] px-6 pb-10 pt-6 text-center">
        <Mascot stage={stageOf(xp)} color={state.profile.mascot_color} className="w-32 md:-mb-6 md:mr-auto" />
        <input aria-label="Tarefa para esta sessão de foco" value={task} onChange={(e) => setTask(e.target.value)} maxLength={60} placeholder="Uma pequena tarefa importante"
          className="mx-auto block w-full max-w-sm border-b border-dashed border-input bg-transparent pb-3 text-center font-display text-lg text-muted-foreground outline-none placeholder:text-muted-foreground focus:border-primary" />
        <div className="mx-auto mt-5 inline-flex rounded-xl border border-border bg-muted p-1">
          {OPTIONS.map((o) => (
            <button key={o} onClick={() => pick(o)} disabled={running}
              className={`rounded-lg px-4 py-2 text-[0.72rem] md:px-5 ${minutes === o ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}>{o} min</button>
          ))}
        </div>
        <div className="relative mx-auto mt-8 h-[256px] w-[256px]">
          <svg viewBox="0 0 256 256" className="absolute inset-0 -rotate-90">
            <circle cx="128" cy="128" r={R} fill="none" stroke="var(--color-primary-soft)" strokeWidth="6" />
            <circle cx="128" cy="128" r={R} fill="none" stroke="var(--color-primary)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * pct} className="transition-[stroke-dashoffset] duration-300" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="font-display text-[3.6rem] font-medium tabular-nums tracking-tight">{mm}<span className="text-primary/40">:</span>{ss}</p>
            <p className="text-[0.55rem] uppercase tracking-[0.2em] text-subtle">{running ? "Você está indo bem" : "Seu tempo, seu ritmo"}</p>
          </div>
        </div>
        <div className="mt-8 flex items-center justify-center gap-3">
          {running ? (
            <button onClick={pause} className="btn-primary px-7 py-3.5 text-sm"><Pause className="h-4 w-4" /> Pausar</button>
          ) : (
            <button onClick={start} className="btn-primary px-10 py-3.5 text-sm"><Play className="h-4 w-4" /> {left < minutes * 60 ? "Continuar" : "Iniciar foco"}</button>
          )}
          {left < minutes * 60 && <button onClick={reset} aria-label="Recomeçar" className="btn-outline h-12 w-12"><RotateCcw className="h-4 w-4" /></button>}
        </div>
        <p className="mt-5 text-[0.75rem] italic text-primary/70">“Você não precisa ir rápido. Só precisa ir.”</p>
        <div className="mx-auto mt-8 flex max-w-md flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-input bg-primary-softer p-4 text-left">
          <div>
            <p className="text-[0.75rem] font-semibold">Terminou antes?</p>
            <p className="text-[0.65rem] text-subtle">Registre a sessão como concluída agora.</p>
          </div>
          <button onClick={finish} className="btn-outline px-4 py-2 text-[0.72rem]">Concluir sessão</button>
        </div>
      </section>

      {celebrate !== null && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/30 p-5 backdrop-blur-sm">
          <div className="card-soft w-full max-w-sm p-8 text-center">
            <Mascot stage={stageOf(xp)} color={state.profile.mascot_color} className="mx-auto w-40" />
            <p className="eyebrow mt-2">Uma pequena vitória</p>
            <h2 className="mt-3 text-2xl font-bold">Você voltou para você!</h2>
            <p className="mt-2 text-sm text-muted-foreground">{minutes} minutos de presença. {state.profile.mascot_name} está orgulhoso.</p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gold px-3 py-1.5 text-sm font-bold text-gold-foreground"><Sparkle className="h-4 w-4" /> +{celebrate} XP</span>
            <div className="mt-7 grid gap-3">
              <Link to="/hoje" className="btn-primary py-3 text-sm">Voltar para Hoje</Link>
              <button onClick={() => setCelebrate(null)} className="text-xs text-muted-foreground">Fazer outra sessão</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

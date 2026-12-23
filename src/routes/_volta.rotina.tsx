import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock, Flame, Leaf, Pencil, Play, Sun, Target, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Sparkle } from "@/components/volta/Logo";
import { Mascot } from "@/components/volta/Mascot";
import { XpBadge, toneClass } from "@/components/volta/ui";
import { JOURNEYS, MISSIONS, levelInfo, stageOf, STAGES, todayKey } from "@/lib/volta-data";
import { victoryErrorMessage } from "@/lib/mission-errors";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";
import { WeeklyPlanning } from "@/components/volta/WeeklyPlanning";

export const Route = createFileRoute("/_volta/rotina")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Rotina de foco — Focli" },
      {
        name: "description",
        content: "Suas missões de hoje, seu nível e o mascote do Focli te esperando.",
      },
      { property: "og:title", content: "Rotina de foco — Focli" },
      { property: "og:description", content: "Não precisa fazer tudo. Só precisa começar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/rotina").meta,
    ],
    links: pageSeo("/rotina").links,
  }),
  component: Hoje,
});

const icons: Record<(typeof MISSIONS)[number]["key"], typeof Leaf> = {
  questao_dia: Leaf,
  cinco_questoes: Target,
  ciclo_questoes: Pencil,
};
const WEEK = ["S", "T", "Q", "Q", "S", "S", "D"];

function Hoje() {
  const { state, xp, todayMissions, completeMission } = useVolta();
  const [victory, setVictory] = useState(false);
  const [note, setNote] = useState("");
  const lv = levelInfo(xp);
  const stage = stageOf(xp);
  const done = todayMissions.size;
  const date = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const week = useMemo(() => {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return todayKey(d);
    });
    const active = new Set(state.sessions.map((s) => todayKey(new Date(s.created_at))));
    const minutes = state.sessions
      .filter((s) => days.includes(todayKey(new Date(s.created_at))))
      .reduce((a, s) => a + s.minutes, 0);
    const missions = state.missions.filter((m) => days.includes(m.day)).length;
    return { days, active, minutes, missions };
  }, [state]);

  const saveVictory = async () => {
    try {
      const ok = await completeMission("ciclo_questoes");
      setVictory(false);
      setNote("");
      if (ok) toast.success("Vitória registrada! +15 XP");
      else toast.info("Essa vitória já foi registrada hoje.");
    } catch (error) {
      toast.error(victoryErrorMessage(error));
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl space-y-2.5">
          <p className="enem-kicker">Rotina de foco</p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            Oi, {state.profile.display_name}! Um passo de cada vez.
          </h1>
          <p className="leading-relaxed text-[var(--enem-muted)]">
            Hoje é um bom dia para uma pequena vitória.
          </p>
        </div>
        <p className="flex items-center gap-2 text-sm text-[var(--enem-muted)]">
          <Sun className="h-4 w-4" strokeWidth={1.5} /> {date}
        </p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1fr_308px]">
        <section className="enem-card relative grid items-center gap-4 overflow-hidden p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,230px)] sm:p-7 md:p-8">
          <div>
            <p className="enem-kicker">Seu momento de recomeçar</p>
            <h2 className="mt-5 font-display text-[1.8rem] font-semibold leading-[1.2]">
              Não precisa fazer tudo.
              <br />
              Só precisa começar.
            </h2>
            <p className="mt-5 text-sm leading-6 text-[var(--enem-muted)]">
              {state.profile.mascot_name} está aqui para te acompanhar.
              <br />
              Que tal responder uma questão?
            </p>
            <Link to="/questoes" className="enem-button mt-6">
              <Play className="h-4 w-4" /> Responder uma questão <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-4 text-xs text-[var(--enem-muted)]">Sem pressão. No seu ritmo.</p>
          </div>
          <div className="relative text-center">
            <span className="absolute left-1/2 top-0 z-[1] -translate-x-1/2 -rotate-3 rounded-lg border border-[var(--enem-line)] bg-card px-3 py-1.5 text-xs text-[var(--enem-muted)]">
              Eu acredito em você!
            </span>
            <div className="mx-auto mt-6 w-full max-w-[200px]">
              <Mascot
                stage={stage}
                color={state.profile.mascot_color}
                loading="eager"
                alt=""
                className="h-full w-full"
              />
            </div>
            <p className="mt-1 text-sm">
              <b>{state.profile.mascot_name}</b>{" "}
              <span className="text-[var(--enem-muted)]">{STAGES[stage - 1]?.name}</span>
            </p>
          </div>
        </section>

        <section className="enem-card flex flex-col overflow-hidden">
          <div className="flex-1 p-6">
            <div className="flex items-start justify-between">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-[var(--enem-soft)] text-[var(--enem-blue)]">
                <Sparkle className="h-5 w-5" />
              </span>
              <span className="rounded-md border border-[var(--enem-line)] bg-[var(--enem-soft)] px-2 py-1 text-xs font-bold text-[var(--enem-ink)]">
                Nível {lv.level}
              </span>
            </div>
            <h3 className="mt-6 font-display text-lg font-semibold">Crescendo juntos</h3>
            <p className="mt-1 text-sm text-[var(--enem-muted)]">
              Cada pequena ação faz a diferença.
            </p>
            <div className="mt-6 flex items-end justify-between text-xs text-[var(--enem-muted)]">
              <p>
                <b className="font-display text-base text-foreground">{lv.inLevel}</b> / 100 XP
              </p>
              <p>Próximo nível</p>
            </div>
            <progress
              className="enem-mission-progress mt-3"
              value={lv.inLevel}
              max={100}
              aria-label="Progresso do nível"
            />
            <p className="mt-3 flex items-center gap-2 text-xs text-[var(--enem-muted)]">
              <Leaf className="h-4 w-4" /> Mais {lv.toNext} XP para a próxima conquista!
            </p>
          </div>
          <div className="flex items-center gap-3 border-t border-[var(--enem-line)] bg-[var(--enem-highlight)] px-6 py-4">
            <Flame className="h-5 w-5 text-[var(--enem-highlight-border)]" strokeWidth={1.6} />
            <div>
              <p className="text-sm font-semibold">
                {xp === 0 ? "Seu primeiro dia começa aqui" : `${xp} XP de pequenas vitórias`}
              </p>
              <p className="text-xs text-[var(--enem-muted)]">O importante é sempre voltar.</p>
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">Suas missões de hoje</h2>
          <p className="mt-1 text-sm text-[var(--enem-muted)]">
            Pequenos desafios. Uma versão mais leve do seu dia.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm text-[var(--enem-muted)]">
          <b className="text-[var(--enem-progress)]">{done}</b> de 3 concluídas
          <div className="w-14">
            <progress
              className="enem-mission-progress"
              value={done}
              max={3}
              aria-label="Missões concluídas hoje"
            />
          </div>
        </div>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {MISSIONS.map((m) => {
          const Icon = icons[m.key];
          const isDone = todayMissions.has(m.key);
          return (
            <article
              key={m.key}
              className={`enem-card flex flex-col p-5 ${isDone ? "border-[var(--enem-progress)]" : ""}`}
            >
              <div className="flex items-start justify-between">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-xl ${toneClass[m.tone]}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <XpBadge xp={m.xp} />
              </div>
              <p className="enem-kicker mt-6">Missão {m.n}</p>
              <h3 className="mt-2 font-display text-lg font-semibold">{m.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-[var(--enem-muted)]">{m.text}</p>
              <p className="mt-6 flex items-center gap-2 text-xs text-[var(--enem-muted)]">
                <Clock className="h-3.5 w-3.5" /> {m.time} <span>·</span> {m.tag}
              </p>
              {isDone ? (
                <span className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--enem-progress)] py-2.5 text-sm font-semibold text-white">
                  <Check className="h-4 w-4" /> Concluída
                </span>
              ) : m.key === "ciclo_questoes" ? (
                <button
                  type="button"
                  onClick={() => setVictory(true)}
                  className="enem-button enem-button-secondary mt-4 justify-between"
                >
                  {m.cta} <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <Link
                  to="/questoes"
                  className="enem-button enem-button-secondary mt-4 justify-between"
                >
                  {m.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </article>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="enem-card p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">Um pouquinho a cada dia</h3>
            <Link to="/progresso" className="enem-link text-sm">
              Ver progresso
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-[var(--enem-soft)] p-4">
              <p className="font-display text-2xl font-semibold">{week.minutes}</p>
              <p className="text-xs text-[var(--enem-muted)]">min de foco</p>
            </div>
            <div className="rounded-xl bg-[var(--enem-soft)] p-4">
              <p className="font-display text-2xl font-semibold">{week.missions}</p>
              <p className="text-xs text-[var(--enem-muted)]">missões concluídas</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-7 justify-items-center gap-1">
            {week.days.map((d, i) => (
              <span
                key={d}
                className={`grid aspect-square w-full max-w-8 place-items-center rounded-full text-xs ${week.active.has(d) ? "bg-[var(--enem-progress)] text-white" : d === todayKey() ? "border border-[var(--enem-blue)] text-[var(--enem-blue)]" : "bg-muted text-muted-foreground"}`}
              >
                {WEEK[i]}
              </span>
            ))}
          </div>
          <p className="mt-4 text-xs text-[var(--enem-muted)]">
            Seu próximo pequeno passo já pode mudar esta semana.
          </p>
        </section>
        <section className="enem-card p-6">
          <p className="enem-kicker">Um caminho, não uma corrida</p>
          <h3 className="mt-2 font-display text-lg font-semibold">Seu foco tem uma jornada.</h3>
          <div className="mt-4 space-y-3">
            {JOURNEYS.filter((j) => !j.premium).map((j) => (
              <Link
                key={j.key}
                to="/jornadas"
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--enem-line)] bg-[var(--enem-soft)] p-4 hover:bg-[var(--enem-highlight)]"
              >
                <div>
                  <p className="text-sm font-semibold">{j.title}</p>
                  <p className="text-xs text-[var(--enem-muted)]">
                    {state.journeys[j.key] ?? 0} de {j.days} passos
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--enem-blue)]" />
              </Link>
            ))}
          </div>
        </section>
      </div>

      <WeeklyPlanning />
      {victory && (
        <div
          className="fixed inset-0 z-50 grid items-start justify-items-center overflow-y-auto bg-foreground/30 p-4 backdrop-blur-sm sm:items-center sm:p-5"
          onClick={() => setVictory(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rotina-vitoria-titulo"
            className="enem-card w-full max-w-md p-5 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <span className={`grid h-12 w-12 place-items-center rounded-xl ${toneClass.peach}`}>
                <Pencil className="h-5 w-5" />
              </span>
              <button
                type="button"
                onClick={() => setVictory(false)}
                aria-label="Fechar"
                className="grid size-11 place-items-center rounded-md"
              >
                <X className="h-5 w-5 text-[var(--enem-muted)]" />
              </button>
            </div>
            <h3 id="rotina-vitoria-titulo" className="mt-5 font-display text-xl font-semibold">
              Qual foi sua pequena vitória?
            </h3>
            <p className="mt-1 text-sm text-[var(--enem-muted)]">
              Pode ser simples. Toda vitória conta.
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              rows={3}
              placeholder="Hoje eu consegui..."
              className="enem-input mt-5 w-full resize-none py-2"
            />
            <button type="button" onClick={saveVictory} className="enem-button mt-5 w-full">
              Registrar vitória <Sparkle className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

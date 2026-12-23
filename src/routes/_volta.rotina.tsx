import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock, Flame, Leaf, Pencil, Play, Sun, Target, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Sparkle } from "@/components/volta/Logo";
import { Mascot } from "@/components/volta/Mascot";
import { Bar, PageHead, XpBadge, toneClass } from "@/components/volta/ui";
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
    <>
      <PageHead
        title={`Oi, ${state.profile.display_name}! Um passo de cada vez.`}
        sub="Hoje é um bom dia para uma pequena vitória."
        right={
          <p className="flex items-center gap-2 text-[0.72rem] text-muted-foreground">
            <Sun className="h-4 w-4" strokeWidth={1.5} /> {date}
          </p>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_308px]">
        <section className="relative grid items-center gap-4 overflow-hidden rounded-3xl border border-primary/15 bg-primary-soft/70 p-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,230px)] sm:p-7 md:p-8">
          <div>
            <p className="eyebrow flex items-center gap-2 !text-[0.6rem] !text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Seu momento de recomeçar
            </p>
            <h2 className="mt-5 text-[1.8rem] font-bold leading-[1.2]">
              Não precisa fazer tudo.
              <br />
              Só precisa <span className="text-primary">começar.</span>
            </h2>
            <p className="mt-5 text-[0.75rem] leading-5 text-muted-foreground">
              {state.profile.mascot_name} está aqui para te acompanhar.
              <br />
              Que tal responder uma questão?
            </p>
            <Link to="/questoes" className="btn-primary mt-6 px-5 py-3 text-[0.8rem]">
              <Play className="h-4 w-4" /> Responder uma questão <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-4 text-[0.65rem] text-subtle">Sem pressão. No seu ritmo.</p>
          </div>
          <div className="relative text-center">
            <span className="absolute left-1/2 top-0 z-[1] -translate-x-1/2 -rotate-3 rounded-lg bg-card px-3 py-1.5 text-[0.62rem] text-muted-foreground shadow-sm">
              Eu acredito em você!
            </span>
            <div className="mx-auto mt-6 aspect-square w-full max-w-[200px] rounded-full bg-primary-softer/60 p-2">
              <Mascot
                stage={stage}
                color={state.profile.mascot_color}
                loading="eager"
                alt=""
                className="h-full w-full"
              />
            </div>
            <p className="mt-1 text-[0.7rem]">
              <b>{state.profile.mascot_name}</b>{" "}
              <span className="text-subtle">{STAGES[stage - 1]?.name}</span>
            </p>
          </div>
        </section>

        <section className="card-soft flex flex-col overflow-hidden">
          <div className="flex-1 p-6">
            <div className="flex items-start justify-between">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-primary-soft text-primary">
                <Sparkle className="h-5 w-5" />
              </span>
              <span className="rounded-md border border-primary/20 bg-primary-softer px-2 py-1 text-[0.58rem] font-bold uppercase tracking-wider text-primary">
                Nível {lv.level}
              </span>
            </div>
            <h3 className="mt-6 text-lg font-bold">Crescendo juntos</h3>
            <p className="mt-1 text-[0.7rem] text-muted-foreground">
              Cada pequena ação faz a diferença.
            </p>
            <div className="mt-6 flex items-end justify-between text-[0.65rem] text-subtle">
              <p>
                <b className="font-display text-base text-foreground">{lv.inLevel}</b> / 100 XP
              </p>
              <p>Próximo nível</p>
            </div>
            <div className="mt-3">
              <Bar value={lv.inLevel} max={100} />
            </div>
            <p className="mt-3 flex items-center gap-2 text-[0.62rem] text-subtle">
              <Leaf className="h-4 w-4" /> Mais {lv.toNext} XP para a próxima conquista!
            </p>
          </div>
          <div className="flex items-center gap-3 border-t border-border bg-gold/50 px-6 py-4">
            <Flame className="h-5 w-5 text-peach-foreground" strokeWidth={1.6} />
            <div>
              <p className="text-[0.68rem] font-semibold">
                {xp === 0 ? "Seu primeiro dia começa aqui" : `${xp} XP de pequenas vitórias`}
              </p>
              <p className="text-[0.6rem] text-subtle">O importante é sempre voltar.</p>
            </div>
          </div>
        </section>
      </div>

      <div className="mb-5 mt-10 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Suas missões de hoje</h2>
          <p className="mt-1 text-[0.7rem] text-muted-foreground">
            Pequenos desafios. Uma versão mais leve do seu dia.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[0.65rem] text-subtle">
          <b className="text-primary">{done}</b> de 3 concluídas{" "}
          <div className="w-14">
            <Bar value={done} max={3} />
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
              className={`card-soft flex flex-col p-5 ${isDone ? "border-mint-foreground/30 bg-mint/40" : ""}`}
            >
              <div className="flex items-start justify-between">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-xl ${toneClass[m.tone]}`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <XpBadge xp={m.xp} />
              </div>
              <p className="mt-6 text-[0.58rem] uppercase tracking-[0.15em] text-subtle">
                Missão {m.n}
              </p>
              <h3 className="mt-2 text-lg font-bold">{m.title}</h3>
              <p className="mt-2 flex-1 text-[0.72rem] leading-5 text-muted-foreground">{m.text}</p>
              <p className="mt-6 flex items-center gap-2 text-[0.62rem] text-subtle">
                <Clock className="h-3.5 w-3.5" /> {m.time} <span>·</span> {m.tag}
              </p>
              {isDone ? (
                <span className="mt-4 inline-flex items-center justify-center gap-2 rounded-[11px] bg-mint py-2.5 text-[0.72rem] font-semibold text-mint-foreground">
                  <Check className="h-4 w-4" /> Concluída
                </span>
              ) : m.key === "ciclo_questoes" ? (
                <button
                  onClick={() => setVictory(true)}
                  className="btn-outline mt-4 justify-between px-3 py-2.5 text-[0.72rem]"
                >
                  {m.cta} <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <Link
                  to="/questoes"
                  className="btn-outline mt-4 justify-between px-3 py-2.5 text-[0.72rem]"
                >
                  {m.cta} <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-2">
        <section className="card-soft p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">Um pouquinho a cada dia</h3>
            <Link to="/progresso" className="text-[0.7rem] text-primary">
              Ver progresso
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-muted p-4">
              <p className="font-display text-2xl font-bold">{week.minutes}</p>
              <p className="text-[0.65rem] text-subtle">min de foco</p>
            </div>
            <div className="rounded-2xl bg-muted p-4">
              <p className="font-display text-2xl font-bold">{week.missions}</p>
              <p className="text-[0.65rem] text-subtle">missões concluídas</p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-7 justify-items-center gap-1">
            {week.days.map((d, i) => (
              <span
                key={d}
                className={`grid aspect-square w-full max-w-8 place-items-center rounded-full text-xs ${week.active.has(d) ? "bg-primary text-primary-foreground" : d === todayKey() ? "border border-primary text-primary" : "bg-muted text-subtle"}`}
              >
                {WEEK[i]}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[0.65rem] text-subtle">
            Seu próximo pequeno passo já pode mudar esta semana.
          </p>
        </section>
        <section className="card-soft p-6">
          <p className="eyebrow !text-[0.58rem]">Um caminho, não uma corrida</p>
          <h3 className="mt-2 font-bold">Seu foco tem uma jornada.</h3>
          <div className="mt-4 space-y-3">
            {JOURNEYS.filter((j) => !j.premium).map((j) => (
              <Link
                key={j.key}
                to="/jornadas"
                className="flex items-center justify-between gap-3 rounded-2xl bg-muted p-4 hover:bg-primary-softer"
              >
                <div>
                  <p className="text-[0.78rem] font-semibold">{j.title}</p>
                  <p className="text-[0.62rem] text-subtle">
                    {state.journeys[j.key] ?? 0} de {j.days} passos
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-primary" />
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
            className="card-soft w-full max-w-md p-5 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <span className={`grid h-12 w-12 place-items-center rounded-xl ${toneClass.peach}`}>
                <Pencil className="h-5 w-5" />
              </span>
              <button
                onClick={() => setVictory(false)}
                aria-label="Fechar"
                className="grid size-11 place-items-center rounded-md"
              >
                <X className="h-5 w-5 text-subtle" />
              </button>
            </div>
            <h3 className="mt-5 text-xl font-bold">Qual foi sua pequena vitória?</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Pode ser simples. Toda vitória conta.
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={200}
              rows={3}
              placeholder="Hoje eu consegui..."
              className="field mt-5 resize-none"
            />
            <button onClick={saveVictory} className="btn-primary mt-5 w-full py-3 text-sm">
              Registrar vitória <Sparkle className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

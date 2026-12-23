import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Compass, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { JOURNEYS } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";
import { CustomJourneys } from "@/components/volta/CustomJourneys";

export const Route = createFileRoute("/_volta/jornadas")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Jornadas — Focli" },
      {
        name: "description",
        content: "Pequenos passos guiados para uma relação mais leve com a sua rotina.",
      },
      { property: "og:title", content: "Jornadas — Focli" },
      { property: "og:description", content: "Um caminho, não uma corrida." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/jornadas").meta,
    ],
    links: pageSeo("/jornadas").links,
  }),
  component: Jornadas,
});

type Filter = "todas" | "gratuitas" | "andamento";

function Jornadas() {
  const { state, advanceJourney } = useVolta();
  const [filter, setFilter] = useState<Filter>("todas");
  const [open, setOpen] = useState<string | null>(null);

  const list = JOURNEYS.filter((j) => !j.premium).filter((j) =>
    filter === "gratuitas"
      ? !j.premium
      : filter === "andamento"
        ? (state.journeys[j.key] ?? 0) > 0
        : true,
  );

  const step = async (key: string, total: number) => {
    try {
      await advanceJourney(key, total);
      toast.success("Passo concluído. Que bonito!");
    } catch {
      toast.error("Não deu para salvar.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="max-w-3xl space-y-2.5">
        <p className="enem-kicker">Um caminho, não uma corrida</p>
        <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
          Encontre a sua próxima jornada.
        </h1>
        <p className="leading-relaxed text-[var(--enem-muted)]">
          Pequenos passos guiados para uma relação mais leve com a sua rotina.
        </p>
      </header>
      <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-[var(--enem-line)] bg-[var(--enem-soft)] p-1">
        {(
          [
            ["todas", "Todas"],
            ["gratuitas", "Gratuitas"],
            ["andamento", "Em andamento"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
            className={`min-h-11 rounded-lg px-3 py-2 text-sm ${filter === k ? "bg-card font-semibold text-foreground" : "text-muted-foreground"}`}
          >
            {l}
          </button>
        ))}
      </div>
      {list.length === 0 && (
        <p className="enem-card p-8 text-center text-sm text-[var(--enem-muted)]">
          Nenhuma jornada em andamento ainda. Que tal começar uma?
        </p>
      )}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((j) => {
          const done = state.journeys[j.key] ?? 0;
          const isOpen = open === j.key;
          return (
            <article
              key={j.key}
              className={`enem-card flex min-w-0 flex-col p-4 sm:p-6 ${isOpen ? "md:col-span-2 lg:col-span-3" : ""}`}
            >
              <div className="flex items-start justify-between">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-xl ${j.premium ? "bg-gold text-gold-foreground" : "bg-mint text-mint-foreground"}`}
                >
                  {j.premium ? (
                    <Lock className="h-5 w-5" strokeWidth={1.6} />
                  ) : (
                    <Compass className="h-5 w-5" strokeWidth={1.6} />
                  )}
                </span>
                <span
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${j.premium ? "bg-gold text-gold-foreground" : "bg-mint text-mint-foreground"}`}
                >
                  {j.premium ? "Plus" : "Jornada gratuita"}
                </span>
              </div>
              <p className="enem-kicker mt-5">{j.days} dias · no seu ritmo</p>
              <h2 className="mt-2 font-display text-lg font-semibold leading-snug">{j.title}</h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-[var(--enem-muted)]">{j.text}</p>
              <div className="mt-5 flex items-center gap-3">
                <progress
                  className="enem-mission-progress"
                  value={done}
                  max={j.days}
                  aria-label={`Progresso de ${j.title}`}
                />
                <span className="shrink-0 text-xs text-[var(--enem-muted)]">
                  {done} de {j.days} passos
                </span>
              </div>
              {j.premium ? (
                <Link
                  to="/premium"
                  className="enem-button enem-button-secondary mt-5 min-h-11 justify-between"
                >
                  Conhecer o Plus <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : j.key)}
                  className="enem-button enem-button-secondary mt-5 min-h-11 justify-between"
                >
                  {isOpen ? "Fechar jornada" : done ? "Continuar jornada" : "Explorar jornada"}{" "}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              {isOpen && (
                <ol className="mt-6 grid gap-2 sm:grid-cols-2">
                  {j.steps.map((s, i) => {
                    const ok = i < done;
                    const next = i === done;
                    return (
                      <li
                        key={i}
                        className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border p-3 text-sm ${ok ? "border-[var(--enem-progress)] bg-mint/50" : next ? "border-[var(--enem-blue)] bg-[var(--enem-highlight)]" : "border-[var(--enem-line)] text-[var(--enem-muted)]"}`}
                      >
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${ok ? "bg-[var(--enem-progress)] text-white" : next ? "bg-[var(--enem-blue)] text-white" : "bg-muted"}`}
                        >
                          {ok ? <Check className="h-3.5 w-3.5" /> : i + 1}
                        </span>
                        <span className="min-w-0 break-words">
                          Dia {i + 1}: {s}
                        </span>
                        {next && (
                          <button
                            type="button"
                            onClick={() => step(j.key, j.days)}
                            className="enem-button col-start-2 min-h-11 justify-self-start"
                          >
                            Concluir
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </article>
          );
        })}
      </div>
      <CustomJourneys />
    </div>
  );
}

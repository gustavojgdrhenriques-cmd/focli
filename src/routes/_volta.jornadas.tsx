import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Compass, Lock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Bar, PageHead } from "@/components/volta/ui";
import { JOURNEYS } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";
import { CustomJourneys } from '@/components/volta/CustomJourneys';

export const Route = createFileRoute("/_volta/jornadas")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Jornadas — Focli" },
      { name: "description", content: "Pequenos passos guiados para uma relação mais leve com a sua rotina." },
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

  const list = JOURNEYS.filter(j => !j.premium).filter((j) =>
    filter === "gratuitas" ? !j.premium : filter === "andamento" ? (state.journeys[j.key] ?? 0) > 0 : true,
  );

  const step = async (key: string, total: number) => {
    try {
      await advanceJourney(key, total);
      toast.success("Passo concluído. Que bonito!");
    } catch { toast.error("Não deu para salvar."); }
  };

  return (
    <>
      <PageHead eyebrow="Um caminho, não uma corrida" title="Encontre a sua próxima jornada." sub="Pequenos passos guiados para uma relação mais leve com a sua rotina." />
      <div className="mb-6 flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-border bg-muted p-1">
        {([["todas", "Todas"], ["gratuitas", "Gratuitas"], ["andamento", "Em andamento"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`min-h-11 rounded-lg px-3 py-2 text-sm ${filter === k ? "bg-card font-semibold text-primary shadow-sm" : "text-muted-foreground"}`}>{l}</button>
        ))}
      </div>
      {list.length === 0 && <p className="card-soft p-8 text-center text-sm text-muted-foreground">Nenhuma jornada em andamento ainda. Que tal começar uma?</p>}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((j) => {
          const done = state.journeys[j.key] ?? 0;
          const isOpen = open === j.key;
          return (
            <article key={j.key} className={`card-soft flex min-w-0 flex-col p-4 sm:p-6 ${isOpen ? "md:col-span-2 lg:col-span-3" : ""}`}>
              <div className="flex items-start justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-xl ${j.premium ? "bg-gold text-gold-foreground" : "bg-mint text-mint-foreground"}`}>{j.premium ? <Lock className="h-5 w-5" strokeWidth={1.6} /> : <Compass className="h-5 w-5" strokeWidth={1.6} />}</span>
                <span className={`rounded-md px-2 py-1 text-[0.6rem] font-semibold ${j.premium ? "bg-gold text-gold-foreground" : "bg-mint text-mint-foreground"}`}>{j.premium ? "Premium" : "Jornada gratuita"}</span>
              </div>
              <p className="mt-5 text-[0.58rem] uppercase tracking-[0.15em] text-subtle">{j.days} dias · no seu ritmo</p>
              <h2 className="mt-2 text-lg font-bold leading-snug">{j.title}</h2>
              <p className="mt-2 flex-1 text-[0.75rem] leading-5 text-muted-foreground">{j.text}</p>
              <div className="mt-5 flex items-center gap-3"><Bar value={done} max={j.days} /><span className="shrink-0 text-[0.62rem] text-subtle">{done} de {j.days} passos</span></div>
              {j.premium ? (
                <Link to="/premium" className="btn-outline mt-5 min-h-11 justify-between px-3 py-2.5 text-sm">Conhecer o Premium <ArrowRight className="h-4 w-4" /></Link>
              ) : (
                <button onClick={() => setOpen(isOpen ? null : j.key)} className="btn-outline mt-5 min-h-11 justify-between px-3 py-2.5 text-sm">{isOpen ? "Fechar jornada" : done ? "Continuar jornada" : "Explorar jornada"} <ArrowRight className="h-4 w-4" /></button>
              )}
              {isOpen && (
                <ol className="mt-6 grid gap-2 sm:grid-cols-2">
                  {j.steps.map((s, i) => {
                    const ok = i < done;
                    const next = i === done;
                    return (
                      <li key={i} className={`grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border p-3 text-sm ${ok ? "border-mint-foreground/30 bg-mint/50" : next ? "border-primary/40 bg-primary-softer" : "border-border text-subtle"}`}>
                        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.65rem] font-bold ${ok ? "bg-mint-foreground text-primary-foreground" : next ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{ok ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
                        <span className="min-w-0 break-words">Dia {i + 1}: {s}</span>
                        {next && <button onClick={() => step(j.key, j.days)} className="btn-primary col-start-2 min-h-11 justify-self-start px-3 py-1.5 text-sm">Concluir</button>}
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
    </>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Heart, Leaf } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Mascot } from "@/components/volta/Mascot";
import { Bar, PageHead } from "@/components/volta/ui";
import { levelInfo, stageOf, STAGES } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/_volta/mascote")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Meu mascote — Focli" },
      { name: "description", content: "Dê um nome ao mascote do Focli e acompanhe a evolução dele." },
      { property: "og:title", content: "Meu mascote — Focli" },
      { property: "og:description", content: "Vocês crescem melhor juntos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/mascote").meta,
    ],
    links: pageSeo("/mascote").links,
  }),
  component: MascotePage,
});

function MascotePage() {
  const { state, xp, updateProfile } = useVolta();
  const [name, setName] = useState(state.profile.mascot_name);
  useEffect(() => setName(state.profile.mascot_name), [state.profile.mascot_name]);
  const stage = stageOf(xp);
  const lv = levelInfo(xp);

  const save = async () => {
    const n = name.trim().slice(0, 24);
    if (!n) { toast("Escolha um nome com carinho."); return; }
    try { await updateProfile({ mascot_name: n }); toast.success(`Agora ele se chama ${n}!`); } catch { toast.error("Não deu para salvar."); }
  };

  return (
    <>
      <PageHead eyebrow="Seu companheiro de pequenas vitórias" title="Vocês crescem melhor juntos." sub="Enquanto você pratica, seu companheiro floresce." />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col items-center rounded-3xl border border-primary/15 bg-primary-soft/70 p-5 text-center sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-3 py-1.5 text-[0.68rem] text-primary"><Leaf className="h-3.5 w-3.5" /> {STAGES[stage - 1]?.name}</span>
          <Mascot loading="eager" className="mt-4 w-full max-w-[280px]" />
          <h2 className="mt-2 max-w-full break-words text-3xl font-bold">{state.profile.mascot_name}</h2>
          <span className="mt-3 rounded-md border border-primary/20 bg-primary-softer px-2 py-1 text-[0.58rem] font-bold uppercase tracking-wider text-primary">Nível {lv.level}</span>
          <p className="mt-5 text-[0.75rem] leading-6 text-muted-foreground">Curioso por natureza. Companheiro por escolha.<br />Seu maior fã, em cada pequeno passo.</p>
        </section>
        <section className="card-soft min-w-0 p-4 sm:p-7">
          <h3 className="text-lg font-bold">Um jeitinho só de vocês</h3>
          <p className="mt-6 text-xs text-muted-foreground">Como seu companheiro se chama?</p>
          <div className="mt-2 flex gap-3">
            <input aria-label="Nome do mascote" value={name} onChange={(e) => setName(e.target.value)} maxLength={24} className="field min-w-0 flex-1" />
            <button onClick={save} className="btn-primary min-h-11 shrink-0 px-4 text-sm">Salvar</button>
          </div>
          <hr className="my-7" />
          <div className="flex items-center justify-between"><p className="text-sm font-bold">{xp} XP no total</p><p className="text-[0.65rem] text-subtle">Nível {lv.level}</p></div>
          <div className="mt-3"><Bar value={lv.inLevel} max={100} /></div>
          <p className="mt-3 text-[0.7rem] text-muted-foreground">Mais {lv.toNext} XP para o próximo nível.</p>
          <div className="mt-6 flex gap-4 rounded-2xl border border-border bg-muted p-4 text-[0.7rem] leading-5 text-muted-foreground">
            <Heart className="h-5 w-5 shrink-0 text-primary/70" strokeWidth={1.5} />
            Seu companheiro não perde progresso quando você faz uma pausa. Ele sempre estará aqui para o seu recomeço.
          </div>
        </section>
      </div>

      <h2 className="mt-10 text-lg font-bold">Toda grande amizade começa pequenininha</h2>
      <p className="mt-1 text-[0.7rem] text-muted-foreground">A evolução acontece naturalmente, uma pequena vitória de cada vez.</p>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {STAGES.map((s) => {
          const current = s.stage === stage;
          const reached = xp >= s.xp;
          return (
            <div key={s.stage} className={`card-soft p-5 ${current ? "border-primary/50 bg-primary-softer" : ""}`}>
              <Mascot alt="" float={false} className={`mx-auto w-40 ${reached ? "" : "opacity-40 grayscale"}`} />
              <p className="mt-2 font-bold">{s.name}</p>
              <p className="text-[0.7rem] text-subtle">{s.text} · {s.xp} XP</p>
              <p className={`mt-3 text-[0.65rem] ${current ? "font-semibold text-primary" : "text-subtle"}`}>{current ? "Seu estágio atual" : reached ? "Já vivido juntos" : "Um novo capítulo espera por vocês"}</p>
            </div>
          );
        })}
      </div>
    </>
  );
}

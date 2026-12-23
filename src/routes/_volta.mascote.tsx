import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Mascot } from "@/components/volta/Mascot";
import { levelInfo } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";

export const Route = createFileRoute("/_volta/mascote")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Meu mascote — Focli" },
      {
        name: "description",
        content: "Dê um nome ao mascote do Focli e acompanhe a evolução dele.",
      },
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
  const lv = levelInfo(xp);

  const save = async () => {
    const n = name.trim().slice(0, 24);
    if (!n) {
      toast("Escolha um nome com carinho.");
      return;
    }
    try {
      await updateProfile({ mascot_name: n });
      toast.success(`Agora ele se chama ${n}!`);
    } catch {
      toast.error("Não deu para salvar.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="max-w-3xl space-y-2.5">
        <p className="enem-kicker">Seu companheiro de pequenas vitórias</p>
        <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
          Vocês crescem melhor juntos.
        </h1>
        <p className="leading-relaxed text-[var(--enem-muted)]">
          Enquanto você pratica, seu companheiro floresce.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="enem-card flex flex-col items-center p-5 text-center sm:p-8">
          <Mascot loading="eager" className="mt-2 w-full max-w-[280px]" />
          <h2 className="mt-4 max-w-full break-words font-display text-3xl font-semibold">
            {state.profile.mascot_name}
          </h2>
          <span className="mt-3 rounded-md border border-[var(--enem-line)] bg-[var(--enem-soft)] px-2 py-1 text-xs font-bold text-[var(--enem-ink)]">
            Nível {lv.level}
          </span>
          <p className="mt-5 text-sm leading-6 text-[var(--enem-muted)]">
            Curioso por natureza. Companheiro por escolha.
            <br />
            Seu maior fã, em cada pequeno passo.
          </p>
        </section>
        <section className="enem-card min-w-0 p-4 sm:p-7">
          <h3 className="font-display text-lg font-semibold">Um jeitinho só de vocês</h3>
          <p className="mt-6 text-sm text-[var(--enem-muted)]">Como seu companheiro se chama?</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <input
              aria-label="Nome do mascote"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              className="enem-input min-w-0 flex-1"
            />
            <button type="button" onClick={save} className="enem-button min-h-11 shrink-0 px-4">
              Salvar
            </button>
          </div>
          <hr className="my-7 border-[var(--enem-line)]" />
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{xp} XP no total</p>
            <p className="text-xs text-[var(--enem-muted)]">Nível {lv.level}</p>
          </div>
          <progress
            className="enem-mission-progress mt-3"
            value={lv.inLevel}
            max={100}
            aria-label="Progresso do nível do mascote"
          />
          <p className="mt-3 text-sm text-[var(--enem-muted)]">
            Mais {lv.toNext} XP para o próximo nível.
          </p>
          <div className="mt-6 flex gap-4 rounded-xl border border-[var(--enem-highlight-border)] bg-[var(--enem-highlight)] p-4 text-sm leading-6 text-[var(--enem-muted)]">
            <Heart
              className="h-5 w-5 shrink-0 text-[var(--enem-highlight-border)]"
              strokeWidth={1.5}
            />
            Seu companheiro não perde progresso quando você faz uma pausa. Ele sempre estará aqui
            para o seu recomeço.
          </div>
        </section>
      </div>
    </div>
  );
}

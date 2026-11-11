import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Heart, Leaf, Lock } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PracticeFeedback, usePractice } from "@/components/enem/PracticeContext";
import { Mascot, type MascotColor } from "@/components/volta/Mascot";
import { mascotStudyMilestone } from "@/lib/enem/progress";
import { Bar, PageHead } from "@/components/volta/ui";
import { levelInfo, stageOf, STAGES } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import { pageSeo } from "@/lib/seo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_volta/mascote")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Meu mascote — Focli" },
      {
        name: "description",
        content: "Dê um nome e uma cor ao seu companheiro e acompanhe a evolução dele.",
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

const COLORS: { key: MascotColor; swatch: string }[] = [
  { key: "lavanda", swatch: "bg-[#a58bdd]" },
  { key: "menta", swatch: "bg-[#86c4a2]" },
  { key: "dourado", swatch: "bg-(--volti-gold-c)" },
  { key: "rosa", swatch: "bg-(--volti-rose-c)" },
  { key: "oceano", swatch: "bg-(--volti-ocean-c)" },
];

function MascotePage() {
  const { state, xp, updateProfile, isPremium } = useVolta();
  const { attempts, ready, error } = usePractice();
  const milestone = useMemo(() => mascotStudyMilestone(attempts), [attempts]);
  const [celebrating, setCelebrating] = useState(false);
  const [preview, setPreview] = useState<MascotColor | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(state.profile.mascot_name);
  useEffect(() => setName(state.profile.mascot_name), [state.profile.mascot_name]);
  const stage = stageOf(xp);
  const lv = levelInfo(xp);
  const color = state.profile.mascot_color;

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
    <>
      <PageHead
        eyebrow="Seu companheiro de pequenas vitórias"
        title="Vocês crescem melhor juntos."
        sub="Enquanto você cuida do seu foco, seu companheiro floresce."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col items-center rounded-3xl border border-primary/15 bg-primary-soft/70 p-5 text-center sm:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-3 py-1.5 text-[0.68rem] text-primary">
            <Leaf className="h-3.5 w-3.5" /> {STAGES[stage - 1]?.name}
          </span>
          <Mascot
            stage={stage}
            color={preview ?? color}
            mood={celebrating ? "celebrating" : "calm"}
            className="mt-4 w-full max-w-[280px]"
          />
          {preview && <p className="text-xs text-primary">Prévia: {preview}</p>}
          <h2 className="mt-2 max-w-full break-words text-3xl font-bold">
            {state.profile.mascot_name}
          </h2>
          <span className="mt-3 rounded-md border border-primary/20 bg-primary-softer px-2 py-1 text-[0.58rem] font-bold uppercase tracking-wider text-primary">
            Nível {lv.level}
          </span>
          <button
            type="button"
            aria-pressed={celebrating}
            className="enem-button enem-button-secondary mt-5"
            onClick={() => setCelebrating((current) => !current)}
          >
            Comemorar com Volti
          </button>
        </section>
        <section className="card-soft min-w-0 p-4 sm:p-7">
          <h3 className="text-lg font-bold">Um jeitinho só de vocês</h3>
          <p className="mt-6 text-xs text-muted-foreground">Como seu companheiro se chama?</p>
          <div className="mt-2 flex gap-3">
            <input
              aria-label="Nome do mascote"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              className="field min-w-0 flex-1"
            />
            <button onClick={save} className="btn-primary min-h-11 shrink-0 px-4 text-sm">
              Salvar
            </button>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">Uma cor para combinar com vocês</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {COLORS.map((c) => (
              <Button
                variant="ghost"
                size="icon"
                disabled={busy}
                key={c.key}
                aria-label={`Prévia ${c.key}`}
                title={c.key}
                onClick={() => setPreview(c.key)}
                className={`grid size-11 place-items-center rounded-full border-2 ${color === c.key ? "border-primary" : "border-border"}`}
              >
                <span className={`grid h-8 w-8 place-items-center rounded-full ${c.swatch}`}>
                  {!["lavanda", "menta"].includes(c.key) && !isPremium ? (
                    <Lock className="h-4 w-4 text-primary-foreground" />
                  ) : (
                    color === c.key && <Check className="h-4 w-4 text-primary-foreground" />
                  )}
                </span>
              </Button>
            ))}
            <Link
              to="/premium"
              aria-label="Mais cores no Premium"
              className="grid size-11 place-items-center rounded-full border-2 border-border bg-muted"
            >
              <Lock className="h-4 w-4 text-subtle" />
            </Link>
            <span className="text-[0.62rem] text-subtle">Mais cores no Premium</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {preview &&
              (!["lavanda", "menta"].includes(preview) && !isPremium ? (
                <Button asChild variant="outline">
                  <Link to="/premium">Aplicar com Premium</Link>
                </Button>
              ) : (
                <Button
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await updateProfile({ mascot_color: preview });
                      setPreview(null);
                      toast.success("Paleta salva.");
                    } catch {
                      toast.error("Não foi possível salvar a paleta.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Aplicar paleta
                </Button>
              ))}
            <Button
              variant="outline"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await updateProfile({ mascot_color: "lavanda" });
                  setPreview(null);
                } catch {
                  toast.error("Não foi possível salvar.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Restaurar lavanda
            </Button>
            {preview && (
              <Button variant="ghost" onClick={() => setPreview(null)}>
                Cancelar prévia
              </Button>
            )}
          </div>
          <hr className="my-7" />
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">{xp} XP no total</p>
            <p className="text-[0.65rem] text-subtle">Nível {lv.level}</p>
          </div>
          <div className="mt-3">
            <Bar value={lv.inLevel} max={100} />
          </div>
          <p className="mt-3 text-[0.7rem] text-muted-foreground">
            Mais {lv.toNext} XP para o próximo nível.
          </p>
          <div className="mt-6 flex gap-4 rounded-2xl border border-border bg-muted p-4 text-[0.7rem] leading-5 text-muted-foreground">
            <Heart className="h-5 w-5 shrink-0 text-primary/70" strokeWidth={1.5} />
            Seu companheiro não perde progresso quando você faz uma pausa. Ele sempre estará aqui
            para o seu recomeço.
          </div>
        </section>
      </div>

      <section className="enem-card mt-6 space-y-3 p-5 sm:p-6" aria-label="Marcos de estudo">
        <h2 className="font-display text-xl font-extrabold">Marcos de estudo</h2>
        {!ready || error ? (
          <PracticeFeedback />
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {milestone.answered} questões diferentes respondidas · {milestone.reached} de{" "}
              {milestone.total} marcos alcançados
            </p>
            <progress
              className="enem-mission-progress"
              value={milestone.reached}
              max={milestone.total}
              aria-label="Marcos de estudo alcançados"
            />
            <p className="text-sm">
              {milestone.next === null
                ? "Você completou todos os marcos de estudo."
                : `Próximo marco: responder ${milestone.next} questões diferentes do banco.`}
            </p>
            <Link to="/questoes" className="enem-button enem-button-secondary">
              Praticar com Volti
            </Link>
          </>
        )}
      </section>

      <h2 className="mt-10 text-lg font-bold">Toda grande amizade começa pequenininha</h2>
      <p className="mt-1 text-[0.7rem] text-muted-foreground">
        A evolução acontece naturalmente, uma pequena vitória de cada vez.
      </p>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {STAGES.map((s) => {
          const current = s.stage === stage;
          const reached = xp >= s.xp;
          return (
            <div
              key={s.stage}
              className={`card-soft p-5 ${current ? "border-primary/50 bg-primary-softer" : ""}`}
            >
              <Mascot
                stage={s.stage}
                color={color}
                float={false}
                className={`mx-auto w-40 ${reached ? "" : "opacity-40 grayscale"}`}
              />
              <p className="mt-2 font-bold">{s.name}</p>
              <p className="text-[0.7rem] text-subtle">
                {s.text} · {s.xp} XP
              </p>
              <p
                className={`mt-3 text-[0.65rem] ${current ? "font-semibold text-primary" : "text-subtle"}`}
              >
                {current
                  ? "Seu estágio atual"
                  : reached
                    ? "Já vivido juntos"
                    : "Um novo capítulo espera por vocês"}
              </p>
            </div>
          );
        })}
      </div>
    </>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { PracticeFeedback, usePractice } from "@/components/enem/PracticeContext";
import { PlusStudyCard } from "@/components/enem/ui";
import { AREAS } from "@/lib/enem/catalog";
import { useEnemQuestionsByIds } from "@/lib/enem/use-enem-catalog";
import { practiceStreak } from "@/lib/enem/attempts";

export const Route = createFileRoute("/_volta/progresso-enem")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Progresso no ENEM — Focli" },
      {
        name: "description",
        content: "Acompanhe seus acertos e sua sequência de prática por área do ENEM no Focli.",
      },
      { property: "og:title", content: "Progresso no ENEM — Focli" },
      {
        property: "og:description",
        content: "Acompanhe seus acertos e sua sequência de prática por área do ENEM no Focli.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Progress,
});

function Progress() {
  const { attempts, source, ready, error } = usePractice();
  const catalog = useEnemQuestionsByIds(attempts.map((attempt) => attempt.questionId));
  const areaById = new Map(
    (catalog.data?.items ?? []).map((question) => [question.id, question.area]),
  );
  const rate = (items: typeof attempts) =>
    items.length
      ? Math.round((100 * items.filter((item) => item.correct).length) / items.length)
      : 0;
  if (!ready || error || (attempts.length > 0 && catalog.isPending)) return <PracticeFeedback />;
  return (
    <div className="enem-study-grid">
      <div className="min-w-0 space-y-5">
        <header className="max-w-3xl space-y-2.5">
          <p className="enem-kicker">ENEM · Progresso por área</p>
          <h1 className="font-display text-[clamp(1.85rem,4vw,2.6rem)] leading-[1.12] font-semibold tracking-[-0.04em]">
            Progresso por área no ENEM
          </h1>
          <p className="leading-relaxed text-[var(--enem-muted)]">
            Acompanhe seu avanço por área no plano grátis, com questões oficiais e referência do
            Inep.
          </p>
        </header>
        {source === "browser" && (
          <div className="enem-notice flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="max-w-xl text-sm leading-relaxed">
              Seu progresso como visitante é temporário neste navegador. Para salvar e sincronizar
              seu histórico permanentemente, crie uma conta gratuita.
            </p>
            <Link
              to="/cadastro"
              className="enem-link inline-flex min-h-11 items-center text-sm font-semibold"
            >
              Criar conta grátis
            </Link>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              label: "Questões respondidas",
              value: new Set(attempts.map((item) => item.questionId)).size,
            },
            {
              label: "Taxa de acertos",
              value: attempts.length ? rate(attempts) + "%" : "—",
            },
            {
              label: "Dias seguidos",
              value: practiceStreak(attempts, new Date(), source),
            },
          ].map(({ label, value }) => (
            <div key={label} className="enem-card p-5">
              <p className="font-display text-[26px] font-semibold">{value}</p>
              <p className="text-sm text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
        <section className="enem-card space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-[22px] font-semibold">Acertos por área</h2>
          <p className="text-sm text-muted-foreground">
            {source === "account"
              ? "Percentuais sobre as tentativas salvas na sua conta."
              : "Percentuais sobre as suas tentativas neste navegador."}
          </p>
          {AREAS.map((area) => {
            const entries = attempts.filter((attempt) => areaById.get(attempt.questionId) === area);
            const correct = entries.filter((item) => item.correct).length;
            const wrong = entries.length - correct;
            return (
              <div key={area} className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link to="/questoes" search={{ area }} className="enem-source text-sm font-bold">
                    {area}
                  </Link>
                  <span className="text-sm font-bold tabular-nums">
                    {entries.length ? rate(entries) + "%" : "—"}
                  </span>
                </div>
                <progress
                  value={rate(entries)}
                  max={100}
                  className="enem-mission-progress"
                  aria-label={area}
                />
                <p className="text-xs text-[var(--enem-muted)]">
                  {entries.length
                    ? `${correct} ${correct === 1 ? "acerto" : "acertos"} · ${wrong} ${wrong === 1 ? "erro" : "erros"} · ${entries.length} ${entries.length === 1 ? "tentativa" : "tentativas"}`
                    : "Nenhuma tentativa nesta área ainda."}
                </p>
              </div>
            );
          })}
        </section>
        <Link to="/questoes" className="enem-button">
          Praticar questões →
        </Link>
      </div>
      <aside className="min-w-0 space-y-4">
        <section
          className="enem-card space-y-3 p-5 sm:p-6"
          aria-labelledby="progresso-treino-title"
        >
          <p className="enem-kicker">Praticar agora</p>
          <h2 id="progresso-treino-title" className="font-display text-xl font-semibold">
            Treino diário
          </h2>
          <Link to="/questoes" search={{ sessao: "missao" }} className="enem-button w-full">
            Começar 5 questões grátis
          </Link>
          <p className="text-xs leading-relaxed text-[var(--enem-muted)]">
            5 questões por sessão, com gabarito depois de uma conta gratuita.
          </p>
        </section>
        <PlusStudyCard />
      </aside>
    </div>
  );
}

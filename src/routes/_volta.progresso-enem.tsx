import { createFileRoute, Link } from "@tanstack/react-router";
import { PracticeFeedback, usePractice } from "@/components/enem/PracticeContext";
import { EnemHeading } from "@/components/enem/ui";
import { AREAS } from "@/lib/enem/catalog";
import { useEnemQuestionsByIds } from "@/lib/enem/use-enem-catalog";
import { practiceStreak } from "@/lib/enem/attempts";

export const Route = createFileRoute("/_volta/progresso-enem")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Progresso no ENEM — Focli" },
      { name: "description", content: "Acompanhe seus acertos e sua sequência de prática por área do ENEM no Focli." },
      { property: "og:title", content: "Progresso no ENEM — Focli" },
      { property: "og:description", content: "Acompanhe seus acertos e sua sequência de prática por área do ENEM no Focli." },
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
    <div className="space-y-5">
      <EnemHeading
        label="Seu estudo / Progresso"
        title="Veja o que já avançou."
        description="Acompanhe sua prática e os acertos por área."
      />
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
            <p className="font-display text-[26px] font-extrabold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <section className="enem-card space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-[22px] font-extrabold">Acertos por área</h2>
        <p className="text-sm text-muted-foreground">
          {source === "account"
            ? "Percentuais sobre as tentativas salvas na sua conta."
            : "Percentuais sobre as suas tentativas neste navegador."}
        </p>
        {AREAS.map((area) => {
          const entries = attempts.filter((attempt) => areaById.get(attempt.questionId) === area);
          return (
            <div
              key={area}
              className="grid gap-1.5 sm:grid-cols-[minmax(11rem,1fr)_2fr_4rem] sm:items-center"
            >
              <Link to="/questoes" search={{ area }} className="enem-source text-sm font-bold">
                {area}
              </Link>
              <progress
                value={rate(entries)}
                max={100}
                className="enem-mission-progress"
                aria-label={area}
              />
              <span className="text-sm font-bold">
                {entries.length ? rate(entries) + "%" : "—"}
              </span>
            </div>
          );
        })}
      </section>
      <Link to="/questoes" className="enem-button">
        Praticar questões →
      </Link>
    </div>
  );
}

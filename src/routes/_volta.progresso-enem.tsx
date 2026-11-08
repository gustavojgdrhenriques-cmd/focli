import { createFileRoute, Link } from "@tanstack/react-router";
import { PracticeFeedback, usePractice } from "@/components/enem/PracticeContext";
import { EnemHeading } from "@/components/enem/ui";
import { AREAS, QUESTIONS } from "@/lib/enem/catalog";
import { practiceStreak } from "@/lib/enem/attempts";

export const Route = createFileRoute("/_volta/progresso-enem")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Progresso no ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: Progress,
});

function Progress() {
  const { attempts, source, ready, error } = usePractice();
  const rate = (items: typeof attempts) =>
    items.length
      ? Math.round((100 * items.filter((item) => item.correct).length) / items.length)
      : 0;
  if (!ready || error) return <PracticeFeedback />;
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
            color: "bg-[#ede4ff]",
          },
          {
            label: "Taxa de acertos",
            value: attempts.length ? rate(attempts) + "%" : "—",
            color: "bg-[#ddf6ea]",
          },
          {
            label: "Dias seguidos",
            value: practiceStreak(attempts, new Date(), source),
            color: "bg-[#fff0d6]",
          },
        ].map(({ label, value, color }) => (
          <div key={label} className={`rounded-2xl p-4 ${color}`}>
            <p className="font-display text-[26px] font-extrabold">{value}</p>
            <p className="text-sm text-[#625b72]">{label}</p>
          </div>
        ))}
      </div>
      <section className="enem-card space-y-4 p-5 sm:p-6">
        <h2 className="font-display text-[22px] font-extrabold">Acertos por área</h2>
        <p className="text-sm text-[#625b72]">
          {source === "account"
            ? "Percentuais sobre as tentativas salvas na sua conta."
            : "Percentuais sobre as suas tentativas neste navegador."}
        </p>
        {AREAS.map((area) => {
          const ids = new Set(QUESTIONS.filter((q) => q.area === area).map((q) => q.id));
          const entries = attempts.filter((attempt) => ids.has(attempt.questionId));
          if (!ready || error) return <PracticeFeedback />;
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
                className="h-2.5 w-full accent-[#5222aa]"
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

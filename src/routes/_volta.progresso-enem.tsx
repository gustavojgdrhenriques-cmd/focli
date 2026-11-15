import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PracticeFeedback, usePractice } from "@/components/enem/PracticeContext";
import { EnemHeading } from "@/components/enem/ui";
import { buildStudyProgress, type StudyPeriod } from "@/lib/enem/progress";

export const Route = createFileRoute("/_volta/progresso-enem")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [{ title: "Progresso no ENEM — Focli" }, { name: "robots", content: "noindex" }],
  }),
  component: Progress,
});

const periods = [
  { value: 7, label: "7 dias" },
  { value: 30, label: "30 dias" },
  { value: "all", label: "Todo o histórico" },
] as const;

const shortDay = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" });
const calendarDay = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" });

function percentage(correct: number, total: number) {
  return total === 0 ? "—" : Math.round((100 * correct) / total) + "%";
}

function Progress() {
  const { attempts, source, ready, error } = usePractice();
  const [period, setPeriod] = useState<StudyPeriod>(30);
  const progress = useMemo(
    () => buildStudyProgress(attempts, source, period),
    [attempts, source, period],
  );
  if (!ready || error) return <PracticeFeedback />;

  const { total, areas, streak, coverage, activity } = progress;
  const peakActivity = Math.max(1, ...activity.map((entry) => entry.attempts));
  return (
    <div className="space-y-5">
      <EnemHeading
        label="Seu estudo"
        title="Progresso no ENEM"
        description={
          source === "account"
            ? "Veja como suas respostas mudaram e escolha o que praticar a seguir."
            : "Veja como suas respostas neste navegador mudaram e escolha o que praticar a seguir."
        }
      />
      <div role="group" aria-label="Período de estudo" className="flex flex-wrap gap-2">
        {periods.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === period}
            className="enem-filter-pill"
            onClick={() => setPeriod(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: "Questões no período", value: total.answered },
          {
            label: "Acerto na primeira resposta",
            value: percentage(total.firstCorrect, total.answered),
          },
          {
            label: "Acerto na última resposta",
            value: percentage(total.latestCorrect, total.answered),
          },
          { label: "Dias seguidos", value: streak },
        ].map(({ label, value }) => (
          <div key={label} className="enem-card p-4 sm:p-5">
            <p className="font-display text-2xl font-extrabold">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        A primeira e a última resposta são calculadas por questão dentro do período escolhido.{" "}
        {progress.correctAttempts} de {progress.totalAttempts} tentativas corretas.
      </p>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="enem-card space-y-4 p-4 sm:p-6">
          <h2 className="font-display text-xl font-extrabold">Atividade nos últimos 7 dias</h2>
          <ul className="grid grid-cols-7 gap-1.5">
            {activity.map(({ day, attempts }) => {
              const date = new Date(day + "T12:00:00Z");
              return (
                <li key={day} className="min-w-0 space-y-1.5 text-center text-xs">
                  <time
                    dateTime={day}
                    aria-label={calendarDay.format(date)}
                    className="text-muted-foreground"
                  >
                    {shortDay.format(date).replace(".", "")}
                  </time>
                  <progress
                    className="enem-mission-progress"
                    value={attempts}
                    max={peakActivity}
                    aria-label={calendarDay.format(date) + ": " + attempts + " tentativas"}
                  />
                  <p className="font-bold tabular-nums">{attempts}</p>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="enem-card space-y-3 p-4 sm:p-6">
          <h2 className="font-display text-xl font-extrabold">Cobertura do banco</h2>
          <p className="text-sm text-muted-foreground">
            {coverage.answered} de {coverage.catalog} questões respondidas ao longo do seu estudo.
          </p>
          <progress
            className="enem-mission-progress"
            value={coverage.answered}
            max={coverage.catalog}
            aria-label="Cobertura do banco de questões"
          />
        </section>
      </div>

      <section className="enem-card space-y-4 p-4 sm:p-6">
        <h2 className="font-display text-xl font-extrabold">Acertos por área e matéria</h2>
        <p className="text-sm text-muted-foreground">
          Os percentuais por matéria usam a última resposta no período escolhido.
        </p>
        <div className="grid gap-3 lg:grid-cols-2">
          {areas.map((row) => (
            <details
              key={row.area}
              className="min-w-0 rounded-xl border border-border p-3.5 sm:p-4"
            >
              <summary className="cursor-pointer text-sm font-bold">
                {row.area} · {percentage(row.latestCorrect, row.answered)}
              </summary>
              <p className="my-3 text-sm text-muted-foreground">
                {row.answered} questões · Primeira {percentage(row.firstCorrect, row.answered)}
                {" · Última "}
                {percentage(row.latestCorrect, row.answered)}
              </p>
              <ul className="space-y-2 text-sm">
                {row.subjects.map((entry) => (
                  <li
                    key={entry.subject}
                    className="flex flex-wrap justify-between gap-x-3 gap-y-1"
                  >
                    <Link
                      to="/questoes"
                      search={{ area: row.area, subject: entry.subject }}
                      className="enem-source"
                    >
                      {entry.subject}
                    </Link>
                    <span className="text-muted-foreground">
                      {percentage(entry.latestCorrect, entry.answered)} · {entry.answered}
                    </span>
                  </li>
                ))}
                {row.unclassified.answered > 0 && (
                  <li className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                    <span>Matéria a classificar</span>
                    <span className="text-muted-foreground">
                      {percentage(row.unclassified.latestCorrect, row.unclassified.answered)} ·{" "}
                      {row.unclassified.answered}
                    </span>
                  </li>
                )}
              </ul>
            </details>
          ))}
        </div>
      </section>

      <section className="enem-card space-y-3 p-4 sm:p-6">
        <h2 className="font-display text-xl font-extrabold">Revisão no período</h2>
        <p className="text-sm text-muted-foreground">
          {total.recovered} questões que você errou e depois acertou · {total.pending} para revisar
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/questoes" className="enem-button">
            Praticar questões
          </Link>
          <Link to="/caderno-de-erros" className="enem-button enem-button-secondary">
            Abrir Caderno de Erros
          </Link>
        </div>
      </section>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { trackEvent } from "@/lib/analytics";
import { pageSeo, SITE_ORIGIN } from "@/lib/seo";
import {
  AREA_LABEL,
  buildPlan,
  courseById,
  PLAN_AREAS,
  planoGeradoParams,
  QUESTION_AREA_PARAM,
  searchCourses,
  STUDY_PLAN_CATALOG,
  type DayKind,
  type PlanArea,
  type QuestionArea,
  type StudyPlan,
  type StudyPlanInput,
} from "@/lib/study-plan/rules";
import {
  loadStudyPlan,
  saveStudyPlan,
  STUDY_PLAN_VERSION,
  type StoredStudyPlan,
} from "@/lib/study-plan/storage";
import { saoPauloDay } from "@/lib/volta-data";
import { useVolta } from "@/lib/volta-store";
import "@/components/enem/study.css";

const TITLE = "Plano de estudos para o ENEM — Focli";
const DESCRIPTION =
  "Monte um plano gratuito por curso, prazo e horas por dia. A distribuição usa os pesos do Sisu 2026 e a referência do INEP, Enem 2024.";
const WEEKDAYS = [
  { value: 1, label: "Segunda" },
  { value: 2, label: "Terça" },
  { value: 3, label: "Quarta" },
  { value: 4, label: "Quinta" },
  { value: 5, label: "Sexta" },
  { value: 6, label: "Sábado" },
  { value: 0, label: "Domingo" },
];
const KIND_LABEL: Record<DayKind, string> = {
  pratica: "Prática",
  revisao: "Revisão",
  reta_final: "Reta final",
  revisao_geral: "Revisão geral",
};

export const Route = createFileRoute("/plano-de-estudos-enem")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/plano-de-estudos-enem").meta,
    ],
    links: pageSeo("/plano-de-estudos-enem").links,
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Plano de estudos para o ENEM",
          description: DESCRIPTION,
          url: `${SITE_ORIGIN}/plano-de-estudos-enem`,
          applicationCategory: "EducationalApplication",
          offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" },
          provider: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
        }),
      },
    ],
  }),
  component: StudyPlanPage,
});

export function StudyPlanPage() {
  const { mode } = useVolta();
  const userType = mode === "user" ? "authenticated" : "guest";
  const today = saoPauloDay();
  const [courseId, setCourseId] = useState("");
  const [query, setQuery] = useState("");
  const [deadline, setDeadline] = useState("");
  const [hoursPerDay, setHoursPerDay] = useState(1);
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [weakAreas, setWeakAreas] = useState<PlanArea[]>([]);
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const matches = useMemo(() => searchCourses(query), [query]);
  const selected = courseById(courseId);

  useEffect(() => {
    const stored = loadStudyPlan();
    if (!stored) return;
    applyStored(stored);
  }, []);

  function applyStored(stored: StoredStudyPlan) {
    setCourseId(stored.inputs.courseId);
    setQuery(stored.plan.courseName);
    setDeadline(stored.inputs.deadline);
    setHoursPerDay(stored.inputs.hoursPerDay);
    setWeekdays(stored.inputs.weekdays);
    setWeakAreas(stored.inputs.weakAreas.filter((area) => area !== "redacao"));
    setGoal(stored.inputs.goal ?? "");
    setPlan(stored.plan);
    setSaved(true);
  }

  function inputs(): StudyPlanInput {
    return {
      courseId,
      deadline,
      hoursPerDay,
      weekdays,
      weakAreas,
      ...(goal.trim() ? { goal: goal.trim() } : {}),
    };
  }

  function persist(next: StudyPlan, reason: "gerado" | "recalculado") {
    const stored: StoredStudyPlan = {
      version: STUDY_PLAN_VERSION,
      savedAt: new Date().toISOString(),
      inputs: inputs(),
      plan: next,
    };
    saveStudyPlan(stored);
    setPlan(next);
    setSaved(true);
    setError(null);
    if (reason === "gerado") trackEvent("plano_gerado", planoGeradoParams(next, userType));
    else trackEvent("plano_recalculado", { user_type: userType, motivo: "pedido" });
    trackEvent("plano_salvo", { user_type: userType, destino: "navegador" });
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    try {
      persist(buildPlan(inputs(), today), "gerado");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível gerar o plano.");
    }
  }

  function recalculate() {
    try {
      persist(buildPlan(inputs(), today), "recalculado");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível recalcular o plano.");
    }
  }

  function toggleWeekday(day: number) {
    setWeekdays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort(),
    );
  }

  function toggleWeak(area: PlanArea) {
    setWeakAreas((current) =>
      current.includes(area) ? current.filter((item) => item !== area) : [...current, area],
    );
  }

  return (
    <div className="enem-shell min-h-dvh">
      <SiteHeader />
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="min-w-0 space-y-6">
          <header className="max-w-3xl space-y-3">
            <p className="enem-kicker">Gratuito · sem conta</p>
            <h1 className="font-display text-[clamp(2rem,4.6vw,3.15rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance">
              Plano de estudos para o ENEM
            </h1>
            <p className="text-base leading-relaxed text-[var(--enem-muted)]">
              Escolha o curso, o prazo e quantas horas cabem no dia. O Focli monta as semanas com
              regras fixas, usando as 3.100+ questões do banco. O plano não promete nota, vaga nem
              aprovação.
            </p>
          </header>

          <form className="enem-card space-y-6 p-5 sm:p-7" onSubmit={onSubmit}>
            <div>
              <label htmlFor="curso" className="text-sm font-semibold">
                Curso
              </label>
              <input
                id="curso"
                className="enem-input mt-2 w-full"
                role="combobox"
                aria-expanded={matches.length > 0}
                aria-controls="curso-lista"
                aria-autocomplete="list"
                placeholder="Busque Medicina, Direito, Engenharia..."
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  if (selected && event.target.value !== selected.nome) setCourseId("");
                }}
              />
              <ul
                id="curso-lista"
                role="listbox"
                aria-label="Cursos do Sisu 2026"
                className="mt-2 max-h-64 overflow-auto rounded-lg border border-[var(--enem-line)] bg-card"
              >
                {matches.map((course) => (
                  <li key={course.id} role="option" aria-selected={course.id === courseId}>
                    <button
                      type="button"
                      className="min-h-11 w-full px-3 text-left text-sm hover:bg-muted"
                      onClick={() => {
                        setCourseId(course.id);
                        setQuery(course.nome);
                      }}
                    >
                      {course.nome}
                      {course.destaque ? (
                        <span className="ml-2 text-xs text-[var(--enem-muted)]">em destaque</span>
                      ) : null}
                    </button>
                  </li>
                ))}
                {matches.length === 0 ? (
                  <li className="px-3 py-3 text-sm text-[var(--enem-muted)]">
                    Nenhum curso com esse nome.
                  </li>
                ) : null}
              </ul>
              <p className="mt-2 text-xs leading-relaxed text-[var(--enem-muted)]">
                {query.trim()
                  ? "Busca nos 625 cursos."
                  : "Os 41 cursos com mais ofertas aparecem primeiro. Digite para ver os demais."}{" "}
                Pesos: mediana das ofertas. {STUDY_PLAN_CATALOG.weightsSourceLabel}. Coleta em{" "}
                {STUDY_PLAN_CATALOG.collectedAt}.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prazo" className="text-sm font-semibold">
                  Data da prova
                </label>
                <input
                  id="prazo"
                  type="date"
                  required
                  min={today}
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  className="enem-input mt-2 w-full"
                />
                <p className="mt-2 text-xs text-[var(--enem-muted)]">
                  Use a data do ENEM ou outra data que você escolher.
                </p>
              </div>
              <div>
                <label htmlFor="horas" className="text-sm font-semibold">
                  Horas por dia
                </label>
                <input
                  id="horas"
                  type="number"
                  min={0.5}
                  max={12}
                  step={0.5}
                  required
                  value={hoursPerDay}
                  onChange={(event) => setHoursPerDay(Number(event.target.value))}
                  className="enem-input mt-2 w-full"
                />
                <p className="mt-2 text-xs text-[var(--enem-muted)]">
                  Cerca de 4 minutos por questão, já com a correção.
                </p>
              </div>
            </div>

            <fieldset>
              <legend className="text-sm font-semibold">Dias da semana</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => (
                  <label
                    key={day.value}
                    className="enem-option inline-flex min-h-11 items-center gap-2 px-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={weekdays.includes(day.value)}
                      onChange={() => toggleWeekday(day.value)}
                    />
                    {day.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold">
                Áreas que você quer reforçar (opcional)
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {PLAN_AREAS.filter((area) => area !== "redacao").map((area) => (
                  <label
                    key={area}
                    className="enem-option inline-flex min-h-11 items-center gap-2 px-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={weakAreas.includes(area)}
                      onChange={() => toggleWeak(area)}
                    />
                    {AREA_LABEL[area]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="meta" className="text-sm font-semibold">
                Meta (opcional)
              </label>
              <textarea
                id="meta"
                maxLength={280}
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                className="enem-input mt-2 min-h-24 w-full py-2"
              />
              <p className="mt-2 text-xs text-[var(--enem-muted)]">
                Fica só neste navegador. Não entra em estatísticas.
              </p>
            </div>

            {error ? (
              <p role="alert" className="text-sm font-semibold">
                {error}
              </p>
            ) : null}
            <button type="submit" className="enem-button">
              Gerar plano <ArrowRight size={16} aria-hidden />
            </button>
          </form>

          {plan ? (
            <PlanResult plan={plan} saved={saved} userType={userType} onRecalculate={recalculate} />
          ) : null}
        </div>
      </main>
    </div>
  );
}

function PlanResult({
  plan,
  saved,
  userType,
  onRecalculate,
}: {
  plan: StudyPlan;
  saved: boolean;
  userType: "guest" | "authenticated";
  onRecalculate: () => void;
}) {
  const percents = percentLabels(plan.shares);
  return (
    <section className="space-y-6" aria-live="polite">
      <header className="enem-card p-5 sm:p-7">
        <p className="enem-kicker">Plano gerado</p>
        <h2 className="mt-2 font-display text-2xl font-semibold">{plan.courseName}</h2>
        <p className="mt-2 text-sm text-[var(--enem-muted)]">
          {plan.weeks.length} {plan.weeks.length === 1 ? "semana" : "semanas"} ·{" "}
          {plan.questionsPerDay} questões por dia de estudo
          {saved ? " · salvo neste navegador" : ""}
        </p>
        {plan.triOnly ? (
          <p className="mt-3 text-sm leading-relaxed">
            Neste curso a mediana dos pesos é 1 em todas as áreas. A prioridade usa só o fator TRI.
          </p>
        ) : null}
        {plan.cutoff != null ? (
          <p className="mt-3 text-sm leading-relaxed">
            Referência de nota de corte: {plan.cutoff.toLocaleString("pt-BR")} (
            {STUDY_PLAN_CATALOG.cutoffLabel}). Não é meta nem promessa de nota.
          </p>
        ) : null}
      </header>

      {plan.exceedsFreeLimit ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <article className="enem-card p-4 sm:p-5">
            <h3 className="font-bold">Gratuito</h3>
            <p className="mt-2 text-sm leading-relaxed">
              Até 5 questões por dia. A revisão é refazer os erros manualmente.
            </p>
            <p className="mt-2 text-sm font-semibold">Caderno de Erros: só no Plus.</p>
          </article>
          <article className="enem-card-highlight p-4 sm:p-5">
            <h3 className="font-bold">Plus</h3>
            <p className="mt-2 text-sm leading-relaxed">
              O volume deste plano: {plan.questionsPerDay} questões por dia, nas 3.100+ questões.
            </p>
            <p className="mt-2 text-sm">Caderno de Erros da sua conta.</p>
            <Link
              to="/premium"
              search={{ origem: "plano_estudos" }}
              className="enem-button mt-4"
              onClick={() =>
                trackEvent("plano_plus_clicado", { user_type: userType, origem: "plano_estudos" })
              }
            >
              Conhecer o Plus
            </Link>
          </article>
        </div>
      ) : (
        <p className="enem-card p-4 text-sm leading-relaxed sm:p-5">
          Este ritmo cabe nas 5 questões por dia do gratuito. O Caderno de Erros continua só no
          Plus.
        </p>
      )}
      {plan.exceedsFreeLimit ? (
        <p className="text-sm leading-relaxed">
          Seu plano prevê {plan.questionsPerDay} questões por dia. No gratuito você responde até 5
          por dia. No Plus, a prática segue o volume do plano.
        </p>
      ) : null}

      <div className="enem-card p-5 sm:p-6">
        <h3 className="font-display text-xl font-semibold">Por que essa divisão</h3>
        <ul className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-5">
          {PLAN_AREAS.map((area) => (
            <li key={area} className="rounded-lg border border-[var(--enem-line)] px-2 py-2">
              <span className="block font-semibold">{AREA_LABEL[area]}</span>
              <span className="text-[var(--enem-progress)]">{percents[area]}%</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-[var(--enem-muted)]">
          Na TRI, Matemática, Ciências da Natureza e Redação costumam separar mais os candidatos.
          Por isso o plano dá mais espaço a elas, ajustado ao peso do curso. Comece pelas questões
          fáceis e médias: acertar as fáceis e errar as difíceis pode derrubar a nota na TRI. O
          banco ainda não separa por dificuldade, então isso é orientação, não filtro. Linguagens
          fica no mínimo necessário e cresce se o curso der mais peso a ela.{" "}
          {STUDY_PLAN_CATALOG.triSourceLabel}.
        </p>
      </div>

      {plan.goal ? (
        <p className="enem-card p-4 text-sm sm:p-5">Sua meta, só neste navegador: {plan.goal}</p>
      ) : null}
      {plan.weeks.length === 0 ? (
        <p role="status" className="enem-card p-4 text-sm sm:p-5">
          Nenhum dia de estudo entre hoje e a data escolhida. Marque o dia de hoje ou avance a data.
        </p>
      ) : (
        <div className="space-y-3">
          <h3 className="font-display text-xl font-semibold">Semanas do plano</h3>
          {plan.weeks.map((week) => (
            <details
              key={week.index}
              className="enem-card px-4 py-3 sm:px-5"
              open={week.index === 1}
            >
              <summary className="min-h-11 cursor-pointer font-semibold">
                Semana {week.index}
                {week.finalStretch ? " · reta final" : ""} · {week.days.length}{" "}
                {week.days.length === 1 ? "dia" : "dias"}
              </summary>
              <ol className="mt-3 space-y-4">
                {week.days.map((day) => (
                  <li key={day.date} className="rounded-lg border border-[var(--enem-line)] p-3">
                    <p className="text-sm font-semibold">
                      {formatDay(day.date)} · {KIND_LABEL[day.kind]}
                    </p>
                    {day.kind === "revisao" || day.kind === "revisao_geral" ? (
                      <p className="mt-1 text-sm text-[var(--enem-muted)]">
                        Refaça os erros deste bloco manualmente. O Caderno de Erros, que junta isso
                        na conta, é só do Plus.
                      </p>
                    ) : null}
                    {day.kind === "reta_final" || day.kind === "revisao_geral" ? (
                      <p className="mt-1 text-sm text-[var(--enem-muted)]">
                        Simulado por área com questões de provas anteriores.
                      </p>
                    ) : null}
                    <ul className="mt-2 space-y-2">
                      {day.blocks.map((block) => (
                        <li key={block.area} className="text-sm">
                          {block.area === "redacao" ? (
                            <span>
                              Redação · {block.minutes} min. Escreva e revise um texto pelos
                              critérios oficiais do INEP. O Focli não corrige redação.
                            </span>
                          ) : (
                            <Link
                              to="/questoes"
                              search={{ area: QUESTION_AREA_PARAM[block.area as QuestionArea] }}
                              className="enem-link font-semibold"
                              onClick={() =>
                                trackEvent("plano_dia_praticar_clicado", {
                                  user_type: userType,
                                  area: QUESTION_AREA_PARAM[block.area as QuestionArea],
                                  questoes_previstas: block.questions,
                                  semana: week.index,
                                })
                              }
                            >
                              Praticar {AREA_LABEL[block.area]} · {block.questions}{" "}
                              {block.questions === 1 ? "questão" : "questões"}
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>
                    {plan.exceedsFreeLimit ? (
                      <p className="mt-1 text-xs text-[var(--enem-muted)]">
                        Neste dia o plano pede {day.questions} questões. No gratuito, o teto é{" "}
                        {day.freeQuestions}.
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      )}

      <button type="button" className="enem-button enem-button-secondary" onClick={onRecalculate}>
        Recalcular a partir de hoje
      </button>
      <p className="text-xs leading-relaxed text-[var(--enem-muted)]">
        {STUDY_PLAN_CATALOG.triSourceLabel}. Pesos: {STUDY_PLAN_CATALOG.weightsSourceLabel},
        coletados em {STUDY_PLAN_CATALOG.collectedAt}. Cada área fica com pelo menos 8% do tempo, e
        uma área marcada como fraca ganha prioridade maior.
      </p>
    </section>
  );
}

function percentLabels(shares: StudyPlan["shares"]): Record<PlanArea, number> {
  const total = 100;
  const raw = PLAN_AREAS.map((area) => shares[area] * total);
  const counts = raw.map((value) => Math.floor(value));
  let left = total - counts.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (const item of order) {
    if (left <= 0) break;
    counts[item.index] = (counts[item.index] ?? 0) + 1;
    left -= 1;
  }
  return Object.fromEntries(PLAN_AREAS.map((area, index) => [area, counts[index] ?? 0])) as Record<
    PlanArea,
    number
  >;
}

function formatDay(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
}

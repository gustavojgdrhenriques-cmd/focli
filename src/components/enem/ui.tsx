import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { APPLICATIONS, AREAS, SUBJECTS, type Filters, type Question } from "@/lib/enem/catalog";

export function EnemBrand() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-[30px] font-extrabold leading-none tracking-tight">
      <span
        className="grid size-[38px] place-items-center rounded-[11px] bg-[#5222aa] text-[22px] text-white"
        aria-hidden
      >
        ✦
      </span>
      focli
    </span>
  );
}

export function EnemIcon({ name, size = 18 }: { name: string; size?: number }) {
  return <img src={`/enem/${name}.svg`} width={size} height={size} alt="" className="shrink-0" />;
}

export function EnemHeading({
  label,
  title,
  description,
}: {
  label: string;
  title: string;
  description?: string;
}) {
  return (
    <header className="space-y-1.5">
      <p className="enem-kicker">{label}</p>
      <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-[40px]">
        {title}
      </h1>
      {description && <p className="text-[15px] text-[#625b72]">{description}</p>}
    </header>
  );
}

export function Chip({
  children,
  tone = "purple",
}: {
  children: ReactNode;
  tone?: "purple" | "gray" | "mint" | "rose" | "lime" | "orange";
}) {
  const tones = {
    purple: "bg-[#ede4ff] text-[#5222aa]",
    gray: "bg-[#f0edf4] text-[#211a30]",
    mint: "bg-[#ddf6ea] text-[#156244]",
    rose: "bg-[#ffe9e3] text-[#9c3224]",
    lime: "bg-[#effbdd] text-[#156244]",
    orange: "bg-[#fff0d6] text-[#815018]",
  };
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function SourceLinks({
  question,
  includeKey = true,
}: {
  question: Question;
  includeKey?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
      <a className="enem-source" href={question.exam} target="_blank" rel="noreferrer">
        Abrir prova oficial ↗
      </a>
      {includeKey && (
        <a className="enem-source" href={question.key} target="_blank" rel="noreferrer">
          Ver gabarito do Inep ↗
        </a>
      )}
    </div>
  );
}

export function Solution({
  question,
  selected,
  correction,
}: {
  question: Question;
  selected: number;
  correction?: { answerIndex: number; explanation: readonly string[] | null } | undefined;
}) {
  const answerIndex = correction?.answerIndex ?? question.answer;
  const explanation = correction
    ? correction.explanation
    : question.hasExplanation && question.explanation.length === 0
      ? null
      : question.explanation;
  return (
    <section
      className="enem-card space-y-3 p-5 sm:p-6"
      aria-label={explanation?.length ? "Explicação da questão" : "Gabarito da questão"}
    >
      <Chip tone={selected === answerIndex ? "mint" : "rose"}>
        {selected === answerIndex ? "Resposta correta" : "Resposta incorreta"}
      </Chip>
      <h2 className="font-display text-xl font-extrabold">
        Gabarito {String.fromCharCode(65 + answerIndex)}
        {question.prompt && " · " + question.options[answerIndex]}
      </h2>
      {explanation?.length ? (
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#625b72]">
          {explanation.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      ) : explanation === null ? (
        <p className="text-sm text-[#625b72]">
          Consulte explicações e refaça questões com o Focli Plus.
        </p>
      ) : (
        <p className="text-sm text-[#625b72]">
          Correção pelo gabarito oficial. A resolução comentada desta questão ainda não está
          disponível.
        </p>
      )}
      <SourceLinks question={question} />
    </section>
  );
}

export function PlusGate() {
  return (
    <section className="enem-hero flex flex-wrap items-center gap-6 rounded-[22px] p-6 sm:p-8">
      <div className="min-w-0 flex-1 space-y-3">
        <Chip tone="lime">EXCLUSIVO FOCLI PLUS</Chip>
        <h2 className="font-display text-2xl font-extrabold sm:text-[31px]">
          Seu histórico, pronto para revisar.
        </h2>
        <p className="max-w-xl text-sm leading-relaxed text-[#e2d3f5] sm:text-base">
          Volte às explicações, refaça as questões e veja o que aprendeu em cada nova tentativa.
        </p>
        <Link to="/planos-enem" className="enem-button enem-button-lime">
          Ver planos →
        </Link>
      </div>
      <img
        src="/enem/study-orbit.svg"
        width="156"
        height="156"
        alt=""
        className="hidden shrink-0 sm:block"
      />
    </section>
  );
}

export function FilterBar({
  filters,
  setFilters,
  years,
  children,
  additionalOptions,
}: {
  filters: Filters;
  setFilters: (next: Filters) => void;
  years: readonly number[];
  children?: ReactNode;
  additionalOptions?: ReactNode;
}) {
  const subjects =
    filters.area && AREAS.some((area) => area === filters.area)
      ? SUBJECTS[filters.area as keyof typeof SUBJECTS]
      : Object.values(SUBJECTS).flat();

  return (
    <div className="enem-card space-y-4 p-4">
      <label className="grid gap-1.5 text-xs font-bold text-[#625b72]">
        Buscar questão
        <input
          type="search"
          value={filters.query}
          onChange={(event) => setFilters({ ...filters, query: event.target.value })}
          className="enem-input w-full"
          placeholder="Buscar por assunto, questão ou palavra do enunciado"
        />
      </label>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <label className="enem-filter">
          Área
          <select
            value={filters.area}
            onChange={(event) => setFilters({ ...filters, area: event.target.value, subject: "" })}
          >
            <option value="">Todas as áreas</option>
            {AREAS.map((area) => (
              <option key={area}>{area}</option>
            ))}
          </select>
        </label>
        <label className="enem-filter">
          Matéria
          <select
            value={filters.subject}
            onChange={(event) => setFilters({ ...filters, subject: event.target.value })}
          >
            <option value="">Todas as matérias</option>
            {subjects.map((subject) => (
              <option key={subject}>{subject}</option>
            ))}
          </select>
        </label>
        <label className="enem-filter">
          Ano
          <select
            value={filters.year}
            onChange={(event) => setFilters({ ...filters, year: event.target.value })}
          >
            <option value="">Todos os anos</option>
            {years.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </select>
        </label>
        {children}
      </div>
      <fieldset>
        <legend className="enem-kicker mb-1.5">Aplicação</legend>
        <div className="flex flex-wrap gap-2">
          {["", ...APPLICATIONS].map((application) => (
            <button
              key={application}
              type="button"
              aria-pressed={filters.application === application}
              onClick={() => setFilters({ ...filters, application })}
              className="enem-filter-pill"
            >
              {application || "Todas"}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-9 w-fit cursor-pointer items-center gap-2 text-sm font-bold">
        <input
          type="checkbox"
          checked={filters.commented ?? false}
          onChange={(event) => setFilters({ ...filters, commented: event.target.checked })}
          className="size-4 accent-[#5222aa]"
        />
        Com resolução comentada
      </label>
      {additionalOptions}
    </div>
  );
}

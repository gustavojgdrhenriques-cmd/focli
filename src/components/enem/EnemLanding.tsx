import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { EnemBrand } from "@/components/enem/ui";
import { HOME_FAQ } from "@/lib/faq";
import { useVolta } from "@/lib/volta-store";
import "@/components/enem/study.css";

const areas = [
  { name: "Matemática", subjects: "Números, formas e raciocínio", symbol: "÷" },
  {
    name: "Linguagens",
    subjects: "Português, literatura e idiomas",
    symbol: "Aa",
  },
  {
    name: "Ciências da Natureza",
    subjects: "Biologia, física e química",
    symbol: "↗",
  },
  {
    name: "Ciências Humanas",
    subjects: "História, geografia, filosofia e sociologia",
    symbol: "◎",
  },
];

const steps = [
  {
    number: "01",
    title: "Comece com uma missão",
    copy: "Pratique com um bloco curto de questões oficiais do ENEM.",
  },
  {
    number: "02",
    title: "Entenda a resposta",
    copy: "Confira o gabarito depois de responder e acompanhe seu progresso por área.",
  },
  {
    number: "03",
    title: "Revise seus erros",
    copy: "No Plus, consulte os comentários disponíveis e tente de novo no Caderno de Erros.",
  },
];

const freeFeatures = [
  "Até 5 respostas por dia",
  "Questões oficiais com filtros",
  "Gabarito após responder",
  "Progresso por área",
];

const plusFeatures = [
  "Tudo do Gratuito",
  "Prática ilimitada no banco disponível",
  "Caderno de Erros da sua conta",
  "Comentários disponíveis e novas tentativas",
];

const OFFICIAL_QUESTIONS = "questões oficiais do ENEM";

function HomeFaqAnswer({ answer }: { answer: string }) {
  const at = answer.indexOf(OFFICIAL_QUESTIONS);
  if (at < 0) return answer;
  return (
    <>
      {answer.slice(0, at)}
      <Link
        to="/materiais/$slug"
        params={{ slug: "questoes-enem-com-gabarito" }}
        className="enem-link font-semibold"
      >
        {OFFICIAL_QUESTIONS}
      </Link>
      {answer.slice(at + OFFICIAL_QUESTIONS.length)}
    </>
  );
}

export function EnemLanding() {
  const { mode, startGuest } = useVolta();
  const navigate = useNavigate();
  const inside = mode === "guest" || mode === "user";

  function openStudy(to: "/questoes" | "/hoje" | "/premium") {
    if (mode === "loading") return;
    if (mode === "none") startGuest({ origin: "/" });
    void navigate({ to });
  }

  function startFirstQuestion() {
    if (mode === "loading") return;
    if (mode === "none") startGuest({ origin: "home" });
    void navigate({ to: "/questoes", search: { sessao: "missao" } });
  }

  return (
    <div className="enem-shell min-h-screen">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-14">
        <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-[var(--enem-line)] py-3.5 sm:py-5">
          <Link to="/" aria-label="Focli, página inicial" className="rounded-md">
            <EnemBrand />
          </Link>
          <nav
            aria-label="Seções da página"
            className="order-3 flex w-full flex-wrap items-center gap-x-5 text-sm text-[var(--enem-muted)] md:order-none md:w-auto md:gap-x-7"
          >
            <a className="inline-flex min-h-11 items-center hover:underline" href="#como-funciona">
              Como funciona
            </a>
            <a className="inline-flex min-h-11 items-center hover:underline" href="#questoes">
              Questões
            </a>
            <Link to="/materiais" className="inline-flex min-h-11 items-center hover:underline">
              Materiais
            </Link>
            <a className="inline-flex min-h-11 items-center hover:underline" href="#planos">
              Planos
            </a>
          </nav>
          <Link
            to={inside ? "/hoje" : "/entrar"}
            className="inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold"
          >
            {inside ? "Ir para Hoje" : "Entrar"} <ArrowRight size={16} aria-hidden />
          </Link>
        </header>

        <main id="conteudo-principal" tabIndex={-1}>
          <section
            aria-labelledby="enem-home-title"
            className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-14 lg:py-24"
          >
            <div className="min-w-0">
              <p className="enem-kicker">Um pouco de ENEM todo dia</p>
              <h1
                id="enem-home-title"
                className="mt-4 max-w-2xl text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.05] font-semibold tracking-[-0.05em] text-balance"
              >
                Pratique questões reais do ENEM e corrija seus erros sem perder tempo.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--enem-muted)] sm:mt-6 sm:text-lg">
                Mais de 3.100 questões do ENEM com gabarito na hora, Caderno de Erros automático no
                Plus e registro da sua evolução diária — direto no navegador.
              </p>
              <div className="mt-7">
                <button
                  type="button"
                  disabled={mode === "loading"}
                  onClick={startFirstQuestion}
                  className="enem-button disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Resolver 1ª questão grátis
                  <ArrowRight size={17} aria-hidden />
                </button>
                <p className="mt-3 text-xs text-[var(--enem-muted)]">
                  5 questões grátis por dia • Sem cadastro obrigatório • Funciona no celular e PC
                </p>
                <p className="mt-4 text-sm text-[var(--enem-muted)]">
                  <Link to="/plano-de-estudos-enem" className="enem-link font-semibold">
                    Montar um plano de estudos grátis
                  </Link>{" "}
                  com as 3.100+ questões, no seu prazo e no seu curso.
                </p>
                <Link
                  to="/entrar"
                  className="enem-link mt-2 inline-flex min-h-11 items-center text-sm font-semibold"
                >
                  Já tenho conta
                </Link>
              </div>
            </div>

            <section
              id="como-funciona"
              aria-labelledby="how-title"
              className="enem-card min-w-0 scroll-mt-6 p-5 sm:p-7"
            >
              <p className="enem-kicker">Sua rotina de estudo</p>
              <h2
                id="how-title"
                className="mt-3 text-2xl leading-tight font-semibold tracking-tight sm:text-3xl"
              >
                Pratique. Entenda. Tente de novo.
              </h2>
              <ol className="mt-6 divide-y divide-[var(--enem-line)] border-t border-[var(--enem-line)]">
                {steps.map(({ number, title, copy }) => (
                  <li key={number} className="flex items-start gap-4 py-4 last:pb-0">
                    <span className="enem-kicker mt-0.5" aria-hidden>
                      {number}
                    </span>
                    <div>
                      <h3 className="font-semibold">{title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--enem-muted)]">
                        {copy}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </section>

          <section
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-[var(--enem-line)] py-5 sm:py-6"
            aria-label="Aplicações do ENEM disponíveis"
          >
            <p className="enem-kicker">Direto das provas do Inep</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--enem-muted)] sm:gap-x-7">
              {["Regular", "Digital", "PPL", "2ª aplicação"].map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </section>

          <section
            id="questoes"
            aria-labelledby="bank-title"
            className="scroll-mt-6 py-14 sm:py-20"
          >
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl">
                <p className="enem-kicker">As quatro áreas do ENEM</p>
                <h2
                  id="bank-title"
                  className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl"
                >
                  Escolha o que praticar.
                </h2>
                <p className="mt-3 max-w-xl leading-relaxed text-[var(--enem-muted)]">
                  3.100+ questões, com links para a prova e o gabarito do Inep. Alguns enunciados
                  ficam no PDF oficial e parte do banco tem resolução comentada.
                </p>
              </div>
              <button
                type="button"
                disabled={mode === "loading"}
                onClick={() => openStudy("/questoes")}
                className="enem-button enem-button-secondary"
              >
                Ver banco de questões <ArrowRight size={16} aria-hidden />
              </button>
            </div>
            <div className="mt-8 grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
              {areas.map(({ name, subjects, symbol }) => (
                <article key={name} className="border-t border-[var(--enem-line)] pt-5">
                  <span className="block font-serif text-3xl leading-none" aria-hidden>
                    {symbol}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--enem-muted)]">
                    {subjects}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section
            id="planos"
            aria-labelledby="plans-title"
            className="scroll-mt-6 border-t border-[var(--enem-line)] py-14 sm:py-20"
          >
            <p className="enem-kicker">Gratuito e Plus</p>
            <h2 id="plans-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              Pratique no seu ritmo.
            </h2>
            <div className="mt-7 grid gap-4 md:grid-cols-2">
              <article className="enem-card flex flex-col p-6 sm:p-8">
                <h3 className="text-2xl font-semibold">Gratuito</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--enem-muted)]">
                  Uma missão curta por dia para criar sua rotina.
                </p>
                <ul className="my-6 flex-1 space-y-2.5 text-sm">
                  {freeFeatures.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check size={17} className="mt-0.5 shrink-0" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={mode === "loading"}
                  onClick={() => openStudy("/hoje")}
                  className="enem-button enem-button-secondary"
                >
                  Praticar grátis <ArrowRight size={16} aria-hidden />
                </button>
              </article>
              <article className="enem-hero flex flex-col rounded-xl p-6 sm:p-8">
                <h3 className="text-2xl font-semibold">Focli Plus</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--enem-inverse-muted)]">
                  Mais tentativas e um lugar para revisar suas dificuldades.
                </p>
                <ul className="my-6 flex-1 space-y-2.5 text-sm">
                  {plusFeatures.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check size={17} className="mt-0.5 shrink-0" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={mode === "loading"}
                  onClick={() => openStudy("/premium")}
                  className="enem-button enem-button-inverse"
                >
                  Conhecer o Plus <ArrowRight size={16} aria-hidden />
                </button>
                <p className="mt-3 text-xs leading-relaxed text-[var(--enem-inverse-muted)]">
                  O Plus usa sua assinatura ativa do Focli.
                </p>
              </article>
            </div>
          </section>

          <section
            aria-labelledby="faq-title"
            className="grid gap-6 border-t border-[var(--enem-line)] py-14 sm:py-20 lg:grid-cols-[0.7fr_1.3fr] lg:gap-14"
          >
            <div>
              <p className="enem-kicker">Antes da primeira questão</p>
              <h2 id="faq-title" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Perguntas frequentes.
              </h2>
            </div>
            <div className="divide-y divide-[var(--enem-line)] border-y border-[var(--enem-line)]">
              {HOME_FAQ.map(([question, answer]) => (
                <details key={question} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown size={18} className="shrink-0 group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="max-w-prose pb-4 text-sm leading-relaxed text-[var(--enem-muted)]">
                    <HomeFaqAnswer answer={answer} />
                  </p>
                </details>
              ))}
            </div>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--enem-line)] py-7 text-xs text-[var(--enem-muted)]">
          <p>© 2026 Focli · Um pouco de ENEM todo dia.</p>
          <nav aria-label="Mais sobre o Focli" className="flex flex-wrap gap-x-5">
            <Link
              className="enem-link inline-flex min-h-11 items-center"
              to="/plano-de-estudos-enem"
            >
              Plano de estudos para o ENEM
            </Link>
            <Link
              className="enem-link inline-flex min-h-11 items-center"
              to="/guia-cronograma-de-estudos-enem"
            >
              Cronograma de estudos para o ENEM
            </Link>
            <a
              className="enem-link inline-flex min-h-11 items-center"
              href="https://www.instagram.com/usefocli_/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram do Focli
            </a>
          </nav>
        </footer>
      </div>
    </div>
  );
}

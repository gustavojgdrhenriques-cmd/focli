import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check, ChevronDown, NotebookPen, Sparkles } from "lucide-react";
import { Chip, EnemBrand } from "@/components/enem/ui";
import { HOME_FAQ } from "@/lib/faq";
import { useVolta } from "@/lib/volta-store";
import "@/components/enem/study.css";

const areas = [
  {
    name: "Matemática",
    subjects: "Números, formas e raciocínio",
    color: "bg-[#ede4ff]",
    symbol: "÷",
  },
  {
    name: "Linguagens",
    subjects: "Português, literatura e muito mais",
    color: "bg-[#ffe9e3]",
    symbol: "Aa",
  },
  {
    name: "Ciências da Natureza",
    subjects: "Biologia, física e química",
    color: "bg-[#ddf6ea]",
    symbol: "↗",
  },
  {
    name: "Ciências Humanas",
    subjects: "História, geografia, filosofia e sociologia",
    color: "bg-[#fff0d6]",
    symbol: "◎",
  },
];

const steps = [
  {
    number: "01",
    title: "Comece com uma missão",
    copy: "Um bloco curto de questões oficiais para encaixar o ENEM no seu dia.",
    color: "bg-[#ede4ff]",
    Icon: BookOpen,
  },
  {
    number: "02",
    title: "Aprenda com a resposta",
    copy: "Confira o gabarito depois de responder e acompanhe seu progresso por área.",
    color: "bg-[#ddf6ea]",
    Icon: Check,
  },
  {
    number: "03",
    title: "Volte ao que precisa revisar",
    copy: "No Plus, reúna seus erros, consulte os comentários disponíveis e tente de novo.",
    color: "bg-[#fff0d6]",
    Icon: NotebookPen,
  },
];

export function EnemLanding() {
  const { mode, startGuest } = useVolta();
  const navigate = useNavigate();
  const inside = mode === "guest" || mode === "user";

  function openStudy(to: "/questoes" | "/hoje" | "/planos-enem") {
    if (mode === "loading") return;
    if (mode === "none") startGuest();
    void navigate({ to });
  }

  return (
    <div className="enem-shell min-h-screen">
      <div className="mx-auto max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-5 sm:py-7">
          <Link to="/" aria-label="Focli, página inicial" className="rounded-lg">
            <EnemBrand />
          </Link>
          <nav
            aria-label="Seções da página"
            className="order-3 flex w-full justify-center gap-5 border-t border-[#e4e0eb] pt-4 text-sm font-semibold text-[#625b72] md:order-none md:w-auto md:border-0 md:pt-0 lg:gap-7"
          >
            <a className="hover:text-[#5222aa]" href="#como-funciona">
              Como funciona
            </a>
            <a className="hover:text-[#5222aa]" href="#questoes">
              Questões
            </a>
            <a className="hover:text-[#5222aa]" href="#planos">
              Planos
            </a>
          </nav>
          <div className="flex items-center gap-3">
            {inside ? (
              <Link to="/hoje" className="enem-button">
                Ir para Hoje <ArrowRight size={16} aria-hidden />
              </Link>
            ) : (
              <>
                <Link
                  to="/entrar"
                  className="inline-flex min-h-11 items-center rounded-lg px-1 text-sm font-bold text-[#5222aa]"
                >
                  Entrar
                </Link>
                <Link to="/cadastro" className="enem-button">
                  Começar grátis
                </Link>
              </>
            )}
          </div>
        </header>

        <main id="conteudo-principal" tabIndex={-1}>
          <section
            className="enem-hero enem-home-hero relative isolate grid gap-10 overflow-hidden rounded-[28px] px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-12 lg:p-14"
            aria-labelledby="enem-home-title"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-32 -top-40 -z-10 size-[550px] rounded-full border border-white/10"
            />
            <div className="space-y-6">
              <Chip tone="lime">UM POUCO DE ENEM TODO DIA</Chip>
              <h1
                id="enem-home-title"
                className="max-w-2xl font-display text-[2.7rem] font-extrabold leading-[1.06] tracking-[-0.045em] sm:text-6xl lg:text-[4.3rem]"
              >
                Seu próximo <br />
                acerto começa <br />
                <span className="text-[#d5ff78]">com uma questão.</span>
              </h1>
              <p className="max-w-lg text-base leading-7 text-[#e2d3f5] sm:text-lg">
                Pratique com questões que já caíram no ENEM. Crie uma rotina, acompanhe o que
                aprendeu e volte aos seus erros com o Focli Plus.
              </p>
              <div className="flex flex-wrap gap-3">
                {inside ? (
                  <Link to="/hoje" className="enem-button enem-button-lime">
                    Continuar estudando <ArrowRight size={17} aria-hidden />
                  </Link>
                ) : (
                  <Link to="/cadastro" className="enem-button enem-button-lime">
                    Começar grátis <ArrowRight size={17} aria-hidden />
                  </Link>
                )}
                <button
                  type="button"
                  disabled={mode === "loading"}
                  onClick={() => openStudy("/questoes")}
                  className="enem-button enem-button-secondary"
                >
                  Explorar questões
                </button>
              </div>
              <p className="flex items-center gap-2 text-xs text-[#e2d3f5]">
                <Check size={15} aria-hidden /> Gratuito para começar · Explore sem cadastro
              </p>
            </div>
            <div className="relative mx-auto w-full max-w-[420px] lg:py-5">
              <img
                src="/enem/study-orbit.svg"
                width="156"
                height="156"
                alt=""
                className="absolute -right-7 -top-9 hidden size-28 rotate-12 sm:block"
              />
              <div className="relative rounded-[22px] border border-white/20 bg-[#f7f6f2] p-5 text-[#211a30] shadow-[0_22px_70px_#13082745] sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <p className="enem-kicker">UMA QUESTÃO POR VEZ</p>
                  <BookOpen size={20} className="text-[#5222aa]" aria-hidden />
                </div>
                <div className="my-5 flex items-center gap-1.5" aria-hidden>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      className={`h-2 flex-1 rounded-full ${n === 1 ? "bg-[#5222aa]" : "bg-[#e6e1ee]"}`}
                    />
                  ))}
                </div>
                <Chip tone="purple">ENEM · Matemática</Chip>
                <h2 className="mt-3 font-display text-2xl font-extrabold leading-tight">
                  Pequenos passos. <br />
                  Mais repertório para a prova.
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#625b72]">
                  Uma missão curta para praticar hoje. Um histórico para entender sua evolução.
                </p>
                <div className="mt-6 grid gap-2">
                  <div className="flex items-center gap-3 rounded-xl border border-[#e4e0eb] bg-white p-3 text-sm font-semibold">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ede4ff] text-[#5222aa]">
                      1
                    </span>{" "}
                    Pratique com a prova oficial
                  </div>
                  <div className="flex items-center gap-3 rounded-xl border border-[#d3e7dd] bg-[#ddf6ea] p-3 text-sm font-semibold text-[#156244]">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/70">
                      <Check size={18} aria-hidden />
                    </span>{" "}
                    Confira e continue aprendendo
                  </div>
                </div>
                <p className="mt-4 text-xs text-[#625b72]">Ilustração da sua rotina de estudo</p>
              </div>
            </div>
          </section>

          <section
            className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e4e0eb] py-7"
            aria-label="Aplicações do ENEM disponíveis"
          >
            <p className="enem-kicker">DIRETO DAS PROVAS DO INEP</p>
            <div className="flex flex-wrap gap-2">
              {["Regular", "Digital", "PPL", "2ª aplicação"].map((name) => (
                <Chip tone="gray" key={name}>
                  {name}
                </Chip>
              ))}
            </div>
          </section>

          <section
            id="como-funciona"
            aria-labelledby="how-title"
            className="scroll-mt-6 py-14 sm:py-20"
          >
            <div className="mb-7 max-w-2xl space-y-3">
              <p className="enem-kicker">UMA ROTINA QUE CABE NO SEU DIA</p>
              <h2
                id="how-title"
                className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
              >
                Pratique. Entenda. Volte melhor.
              </h2>
              <p className="text-base leading-7 text-[#625b72]">
                Você não precisa estudar tudo hoje. Só precisa encontrar a próxima questão.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {steps.map(({ number, title, copy, color, Icon }) => (
                <article key={number} className="enem-card p-6">
                  <div className="flex items-center justify-between">
                    <span
                      className={`grid size-12 place-items-center rounded-xl text-[#5222aa] ${color}`}
                    >
                      <Icon size={23} aria-hidden />
                    </span>
                    <span className="text-sm font-bold text-[#625b72]">{number}</span>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-extrabold">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#625b72]">{copy}</p>
                </article>
              ))}
            </div>
          </section>

          <section
            id="questoes"
            aria-labelledby="bank-title"
            className="scroll-mt-6 pb-14 sm:pb-20"
          >
            <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
              <div className="max-w-2xl space-y-3">
                <p className="enem-kicker">AS QUATRO ÁREAS DO ENEM</p>
                <h2
                  id="bank-title"
                  className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
                >
                  A matéria muda. <br />
                  Seu jeito de praticar continua.
                </h2>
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
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {areas.map((area) => (
                <article
                  key={area.name}
                  className={`rounded-[18px] border border-black/5 p-5 ${area.color}`}
                >
                  <span
                    className="mb-6 block font-display text-3xl font-extrabold text-[#5222aa]"
                    aria-hidden
                  >
                    {area.symbol}
                  </span>
                  <h3 className="font-display text-lg font-extrabold">{area.name}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#625b72]">{area.subjects}</p>
                </article>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-start gap-4 rounded-[18px] border border-[#e4e0eb] bg-white p-5 sm:p-6">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ede4ff] text-[#5222aa]">
                <BookOpen size={20} aria-hidden />
              </span>
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="font-display font-extrabold">
                  Mais de 600 questões. Um banco em expansão.
                </h3>
                <p className="text-sm leading-6 text-[#625b72]">
                  Filtre por matéria, edição, dia e aplicação. As questões têm links para a prova e
                  o gabarito do Inep. Parte dos enunciados é consultada no PDF oficial, e os
                  comentários estão disponíveis em parte do catálogo.
                </p>
              </div>
            </div>
          </section>

          <section id="planos" aria-labelledby="plans-title" className="scroll-mt-6 pb-14 sm:pb-20">
            <div className="mb-7 max-w-2xl space-y-3">
              <p className="enem-kicker">COMECE DE GRAÇA. REVISE COM MAIS PROFUNDIDADE.</p>
              <h2
                id="plans-title"
                className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
              >
                Seu próximo acerto <br />
                também pode nascer de um erro.
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <article className="enem-card flex flex-col p-6 sm:p-8">
                <Chip tone="gray">PARA CRIAR O HÁBITO</Chip>
                <h3 className="mt-5 font-display text-3xl font-extrabold">Gratuito</h3>
                <p className="mt-3 text-sm leading-6 text-[#625b72]">
                  O seu começo no ENEM, uma missão por dia.
                </p>
                <ul className="my-7 flex-1 space-y-3 text-sm">
                  {[
                    "Até 5 respostas por dia",
                    "Questões oficiais com filtros",
                    "Gabarito após responder",
                    "Progresso por área",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check size={17} className="mt-0.5 shrink-0 text-[#5222aa]" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={mode === "loading"}
                  onClick={() => openStudy("/hoje")}
                  className="enem-button enem-button-secondary w-full"
                >
                  Praticar grátis <ArrowRight size={16} aria-hidden />
                </button>
              </article>
              <article className="enem-hero enem-home-hero flex flex-col rounded-[18px] p-6 sm:p-8">
                <Chip tone="lime">PARA PRATICAR E REVISAR MAIS</Chip>
                <h3 className="mt-5 font-display text-3xl font-extrabold">Focli Plus</h3>
                <p className="mt-3 text-sm leading-6 text-[#e2d3f5]">
                  Mais tentativas. Um lugar para tudo o que você errou.
                </p>
                <ul className="my-7 flex-1 space-y-3 text-sm">
                  {[
                    "Tudo do Gratuito",
                    "Prática ilimitada no banco disponível",
                    "Caderno de Erros da sua conta",
                    "Comentários disponíveis e novas tentativas",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check size={17} className="mt-0.5 shrink-0 text-[#d5ff78]" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={mode === "loading"}
                  onClick={() => openStudy("/planos-enem")}
                  className="enem-button enem-button-lime w-full"
                >
                  Conhecer o Plus <Sparkles size={16} aria-hidden />
                </button>
                <p className="mt-3 text-xs leading-5 text-[#e2d3f5]">
                  O Plus usa sua assinatura ativa do Focli. Confira os detalhes antes de assinar.
                </p>
              </article>
            </div>
          </section>

          <section
            aria-labelledby="faq-title"
            className="grid gap-7 border-t border-[#e4e0eb] py-14 lg:grid-cols-[0.7fr_1fr] lg:gap-14 sm:py-20"
          >
            <div className="space-y-3">
              <p className="enem-kicker">ANTES DA PRIMEIRA QUESTÃO</p>
              <h2
                id="faq-title"
                className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
              >
                Pode perguntar.
              </h2>
              <p className="text-sm leading-6 text-[#625b72]">
                Entenda o que você pode fazer hoje e como seu progresso fica salvo.
              </p>
            </div>
            <div className="space-y-3">
              {HOME_FAQ.map(([question, answer]) => (
                <details key={question} className="enem-card group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-[18px] p-5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7b55a9] [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown
                      size={18}
                      className="shrink-0 text-[#5222aa] transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-6 text-[#625b72]">{answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="mb-14 flex flex-wrap items-center justify-between gap-6 rounded-[22px] bg-[#ddf6ea] p-6 sm:p-9">
            <div className="max-w-xl space-y-2">
              <p className="enem-kicker">SUA ROTINA COMEÇA AQUI</p>
              <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Uma questão hoje. <br />
                Um passo a mais para o ENEM.
              </h2>
            </div>
            <button
              type="button"
              disabled={mode === "loading"}
              onClick={() => openStudy("/questoes")}
              className="enem-button"
            >
              Encontrar minha próxima questão <ArrowRight size={17} aria-hidden />
            </button>
          </section>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-5 border-t border-[#e4e0eb] py-7 text-xs text-[#625b72]">
          <div>
            <p className="font-display text-lg font-extrabold text-[#211a30]">focli</p>
            <p className="mt-1">Um pouco de ENEM todo dia. © 2026 Focli</p>
          </div>
          <nav aria-label="Mais sobre o Focli" className="flex flex-wrap gap-x-5 gap-y-3">
            <Link className="underline underline-offset-4" to="/guia-timer-de-estudo">
              Guia do timer de estudo
            </Link>
            <a
              className="underline underline-offset-4"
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

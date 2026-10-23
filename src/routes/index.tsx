import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock, Heart, Leaf, Menu, Play, X } from "lucide-react";
import { useState } from "react";
import { Logo, Sparkle } from "@/components/volta/Logo";
import { Mascot } from "@/components/volta/Mascot";
import { Faq, PricingCards } from "@/components/volta/Pricing";
import { HOME_FAQ } from "@/lib/faq";
import { useVolta } from "@/lib/volta-store";
import { pageSeo, SITE_ORIGIN } from "@/lib/seo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Focli — Timer de estudo gratuito e pequenas tarefas" },
      { name: "description", content: "Timer de estudo gratuito com sessões de 5, 15, 25 ou 45 minutos. Comece uma tarefa, acompanhe seu progresso e experimente sem cadastro na demonstração." },
      { property: "og:title", content: "Focli — Timer de estudo gratuito e pequenas tarefas" },
      { property: "og:description", content: "Escolha uma tarefa de estudo e uma sessão de 5, 15, 25 ou 45 minutos. Experimente o timer gratuitamente na demonstração, com o Volti." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...pageSeo("/").meta,
    ],
    links: pageSeo("/").links,
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: HOME_FAQ.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      }),
    }, {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "Organization", "@id": `${SITE_ORIGIN}/#organization`, name: "Focli", url: `${SITE_ORIGIN}/` },
          { "@type": "WebSite", "@id": `${SITE_ORIGIN}/#website`, name: "Focli", url: `${SITE_ORIGIN}/`, inLanguage: "pt-BR", publisher: { "@id": `${SITE_ORIGIN}/#organization` } },
          { "@type": "SoftwareApplication", name: "Focli", url: `${SITE_ORIGIN}/`, applicationCategory: "ProductivityApplication", operatingSystem: "Web", description: "Aplicativo de foco com timer, missões diárias, XP, histórico de sessões e mascote Volti." },
        ],
      }),
    }],
  }),
  component: Landing,
});

function Header() {
  const [open, setOpen] = useState(false);
  const { mode } = useVolta();
  const inside = mode === "user" || mode === "guest";
  return (
    <header className="relative mx-auto flex max-w-[1240px] items-center justify-between px-5 py-5 md:px-10 md:py-7">
      <span className="hidden sm:block"><Logo /></span><span className="sm:hidden"><Logo size="sm" /></span>
      <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
        <a href="#como-funciona" className="hover:text-foreground">Como funciona</a>
        <a href="#companheiro" className="hover:text-foreground">Seu companheiro</a>
        <a href="#planos" className="hover:text-foreground">Planos</a>
      </nav>
      <div className="flex items-center gap-4 md:gap-6">
        {inside ? (
          <Link to="/hoje" className="btn-primary px-4 py-2.5 text-xs md:px-5 md:py-3 md:text-sm">Ir para Hoje <ArrowRight className="h-4 w-4" /></Link>
        ) : (
          <>
            <Link to="/entrar" className="text-sm font-semibold text-primary">Entrar</Link>
            <Link to="/cadastro" className="btn-primary px-3 py-2.5 text-[0.7rem] md:px-5 md:py-3 md:text-sm">Começar gratuitamente <ArrowRight className="hidden h-4 w-4 md:block" /></Link>
          </>
        )}
        <button className="hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && (
        <div className="absolute inset-x-4 top-20 z-20 card-soft flex flex-col gap-4 p-5 text-sm md:hidden">
          <a href="#como-funciona" onClick={() => setOpen(false)}>Como funciona</a>
          <a href="#companheiro" onClick={() => setOpen(false)}>Seu companheiro</a>
          <a href="#planos" onClick={() => setOpen(false)}>Planos</a>
        </div>
      )}
    </header>
  );
}

function Landing() {
  const { startGuest } = useVolta();
  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <Header />
      <main id="conteudo-principal" tabIndex={-1}>

      <section className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-[1.1fr_1fr] md:px-14 md:pb-24 md:pt-16">
        <div className="text-center md:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-mint-foreground/20 bg-mint px-3.5 py-1.5 text-[0.6rem] font-bold uppercase tracking-[0.14em] text-mint-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-mint-foreground" /> Um novo jeito de voltar para você
          </span>
          <h1 className="mt-8 font-display text-[2.9rem] font-extrabold leading-[1.04] tracking-[-0.05em] md:text-[3.6rem] lg:text-[4.1rem]">
            Focli: foco em<br />pequenas<br />
            <span className="relative inline-block text-primary">
              vitórias.
              <svg className="absolute -bottom-3 left-0 w-full" viewBox="0 0 200 8" preserveAspectRatio="none"><path d="M2 6 C60 1 140 1 198 4" stroke="currentColor" strokeOpacity=".35" strokeWidth="1.5" fill="none" /></svg>
            </span>
            <Sparkle className="ml-4 inline h-9 w-9 text-primary/70" />
          </h1>
          <p className="mt-8 text-[0.95rem] leading-7 text-muted-foreground">Um timer de estudo gratuito para começar uma tarefa por vez. Escolha uma sessão de 5, 15, 25 ou 45 minutos e acompanhe seu progresso com o Volti. Também vale para o trabalho e as tarefas do dia a dia.</p>
          <div className="mt-8 flex flex-col items-center gap-5 md:items-start">
            <Link to="/cadastro" className="btn-primary px-6 py-4 text-base">Encontre seu primeiro passo <ArrowRight className="h-5 w-5" /></Link>
            <Link to="/hoje" onClick={() => startGuest()} className="group inline-flex items-center gap-2.5 text-sm text-muted-foreground hover:text-primary">
              <span className="grid h-6 w-6 place-items-center rounded-full border border-input"><Play className="h-3 w-3" /></span>
              Experimentar sem cadastro <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.68rem] text-subtle md:justify-start">
            <Check className="h-3.5 w-3.5" /> Gratuito para começar <span>·</span> Sem cartão <span>·</span> Sem julgamentos
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[540px]">
          <div className="absolute inset-[8%] rounded-full bg-primary-soft/70 ring-[18px] ring-primary-softer" />
          <Mascot className="relative z-[1] mx-auto w-[78%]" />
          <div className="absolute left-0 top-[2%] z-[2] -rotate-3 card-soft flex items-center gap-2 px-4 py-2.5 text-[0.7rem] text-muted-foreground shadow-[var(--shadow-card)]">
            <Heart className="h-4 w-4 text-primary" /> Você não precisa fazer tudo hoje.
          </div>
          <div className="absolute right-0 top-[20%] z-[2] rotate-6 card-soft px-4 py-2 text-[0.68rem] text-muted-foreground">Oi, eu sou o Volti!</div>
          <div className="relative z-[2] -mt-6 -rotate-2 card-soft flex items-center gap-4 p-5 shadow-[var(--shadow-card)]">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-mint text-mint-foreground"><Check className="h-5 w-5" /></span>
            <div className="flex-1">
              <p className="text-[0.58rem] uppercase tracking-[0.14em] text-subtle">Uma pequena vitória</p>
              <p className="font-display text-sm font-bold">Você deu o primeiro passo!</p>
              <p className="text-[0.7rem] text-muted-foreground">5 minutinhos para sair do lugar.</p>
            </div>
            <span className="self-start rounded-md bg-gold px-2 py-1 text-[0.62rem] font-bold text-gold-foreground">+10 XP</span>
          </div>
        </div>
      </section>

      <div className="border-y border-border bg-primary-softer py-6">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-14 gap-y-3 text-[0.62rem] tracking-[0.22em] text-muted-foreground">
          <span>MENOS COBRANÇA.</span><Leaf className="h-4 w-4 text-primary/60" /><span>MAIS PRESENÇA.</span><Sparkle className="h-4 w-4 text-primary/60" /><span>UMA VITÓRIA DE CADA VEZ.</span>
        </div>
      </div>

      <section id="como-funciona" className="mx-auto max-w-[1100px] scroll-mt-10 px-5 py-20 text-center md:py-28">
        <p className="eyebrow">Um começo mais leve</p>
        <h2 className="mt-5 text-3xl font-bold md:text-[2.4rem] md:leading-tight">Timer de estudo.<br />Um pequeno passo por vez.</h2>
        <p className="mt-4 text-sm text-muted-foreground">Comece com uma tarefa concreta: ler duas páginas, resolver uma questão ou revisar suas anotações.</p>
        <div className="mt-12 grid gap-6 text-left md:grid-cols-3">
          {[
            { n: "01", t: "Escolha um pequeno passo", d: "Em vez de estudar toda a matéria, escolha uma questão e escreva sua tarefa no timer.", i: <Leaf className="h-5 w-5" />, c: "bg-mint text-mint-foreground" },
            { n: "02", t: "Dê um tempo para o seu foco", d: "Escolha 5, 15, 25 ou 45 minutos. Inicie a sessão e pause quando precisar.", i: <Clock className="h-5 w-5" />, c: "bg-primary-soft text-primary" },
            { n: "03", t: "Celebre. E cresça junto.", d: "Ganhe XP, desbloqueie conquistas e veja seu companheiro evoluir.", i: <Sparkle className="h-5 w-5" />, c: "bg-peach text-peach-foreground" },
          ].map((s) => (
            <div key={s.n} className="card-soft p-7">
              <div className="flex items-start justify-between">
                <span className={`grid h-12 w-12 place-items-center rounded-xl ${s.c}`}>{s.i}</span>
                <span className="font-display text-3xl font-light text-subtle">{s.n}</span>
              </div>
              <h3 className="mt-6 font-bold">{s.t}</h3>
              <p className="mt-3 text-[0.82rem] leading-6 text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
        <Button asChild variant="link" className="mt-8 h-auto whitespace-normal text-sm">
          <Link to="/guia-timer-de-estudo">Como usar um timer de estudo em sessões curtas <ArrowRight /></Link>
        </Button>
      </section>

      <section id="companheiro" className="mx-auto max-w-[1100px] scroll-mt-10 px-5">
        <div className="grid items-center gap-10 rounded-[2rem] border border-primary/15 bg-primary-soft/70 p-8 md:grid-cols-2 md:p-14">
          <div className="relative">
            <Mascot stage={2} className="mx-auto w-[75%]" />
            <span className="absolute bottom-0 left-1/2 -rotate-2 card-soft inline-flex items-center gap-2 px-4 py-2 text-[0.7rem] text-muted-foreground">
              <Sparkle className="h-4 w-4 text-primary" /> Vocês crescem juntos.
            </span>
          </div>
          <div>
            <p className="eyebrow">Um companheiro. Não um fiscal.</p>
            <h2 className="mt-5 text-3xl font-bold leading-tight md:text-[2.3rem]">Cuide do seu foco.<br />Ele cuida do seu ânimo.</h2>
            <p className="mt-6 text-sm leading-7 text-muted-foreground">Conheça o Volti: uma criaturinha curiosa que transforma seu progresso em uma amizade que floresce.</p>
            <ul className="mt-6 space-y-3 text-[0.8rem] text-muted-foreground">
              {["Sem punições por fazer uma pausa.", "Pequenas recompensas para avanços reais.", "Um motivo a mais para sempre voltar."].map((t) => (
                <li key={t} className="flex items-center gap-3"><Check className="h-4 w-4 text-primary/70" />{t}</li>
              ))}
            </ul>
            <Link to="/cadastro" className="btn-primary mt-8 px-5 py-3.5 text-sm">Conhecer meu companheiro <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>

      <section id="planos" className="scroll-mt-10 px-5 py-24 text-center md:py-28">
        <p className="eyebrow">Espaço para florescer</p>
        <h2 className="mt-5 text-3xl font-bold md:text-[2.4rem]">O primeiro passo é gratuito.</h2>
        <p className="mb-12 mt-4 text-sm text-muted-foreground">Escolha o que combina com o seu momento.</p>
        <div className="text-left"><PricingCards /></div>
        <p className="mt-6 text-[0.7rem] text-subtle">Premium: R$ 19,90/mês ou R$ 149,90/ano. Confira as condições de assinatura e pagamento na página Premium.</p>
      </section>

      <section className="px-5 pb-24">
        <h2 className="mb-10 text-center text-3xl font-bold">Um pouco mais de clareza</h2>
        <Faq items={HOME_FAQ} />
      </section>

      <section className="mx-auto max-w-[1100px] px-5 pb-20">
        <div className="rounded-[2rem] bg-primary-soft/70 px-6 py-16 text-center">
          <Mascot className="mx-auto w-40" />
          <h2 className="mt-4 text-3xl font-bold leading-tight md:text-[2.3rem]">Um pequeno passo.<br />Um novo começo.</h2>
          <p className="mt-4 text-sm text-muted-foreground">Volti está esperando por você. Sem pressa.</p>
          <Link to="/cadastro" className="btn-primary mt-8 px-6 py-4 text-sm">Começar gratuitamente <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      </main>
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center justify-between gap-3 px-5 text-xs text-subtle md:flex-row">
          <Logo size="sm" />
          <p>Um espaço para voltar para você. © 2026 Focli</p>
        </div>
      </footer>
    </div>
  );
}

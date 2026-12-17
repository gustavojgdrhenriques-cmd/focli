import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { EnemBrand } from "@/components/enem/ui";
import { pageSeo, SITE_ORIGIN } from "@/lib/seo";

const PATH = "/guia-cronograma-de-estudos-enem";
const HEADLINE = "Como montar um cronograma de estudos para o ENEM";
const TITLE = `${HEADLINE} — Focli`;
const DESCRIPTION =
  "Monte um cronograma de estudos para o ENEM que cabe na sua semana: divida as quatro áreas, reserve blocos curtos, pratique questões e revise seus erros.";

export const Route = createFileRoute("/guia-cronograma-de-estudos-enem")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo(PATH).meta,
    ],
    links: pageSeo(PATH).links,
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: HEADLINE,
          description: DESCRIPTION,
          inLanguage: "pt-BR",
          author: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
          publisher: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
          mainEntityOfPage: `${SITE_ORIGIN}${PATH}`,
        }),
      },
    ],
  }),
  component: EnemScheduleGuide,
});

const H2 = "text-2xl font-bold tracking-normal text-foreground";

function EnemScheduleGuide() {
  return (
    <div className="enem-shell min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
        <Link to="/" aria-label="Página inicial do Focli" className="inline-flex min-h-11 items-center">
          <EnemBrand />
        </Link>
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
          <ArrowLeft size={16} aria-hidden /> Início
        </Link>
      </header>
      <main id="conteudo-principal" tabIndex={-1} className="mx-auto max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
        <article className="space-y-8 text-base leading-relaxed text-muted-foreground sm:space-y-10">
          <header className="border-b border-border pb-8 pt-4">
            <p className="enem-kicker flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0" aria-hidden /> Guia de estudo · Focli
            </p>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
              {HEADLINE}
            </h1>
            <p className="mt-5">
              Um cronograma útil não é o mais cheio: é o que você consegue repetir. Em vez de planejar
              todas as matérias de uma vez, decida quando você estuda, o que entra em cada dia e como
              vai conferir o que errou.
            </p>
            <p className="mt-3">
              Este guia mostra um jeito simples de montar a semana. Ele organiza a rotina; não
              garante nota nem aprovação.
            </p>
          </header>

          <section aria-labelledby="horarios">
            <h2 id="horarios" className={H2}>1. Comece pelos horários que você realmente tem</h2>
            <p className="mt-4">
              Anote os dias e horários livres da sua semana antes de pensar em conteúdo. Conte
              escola, trabalho, deslocamento e descanso. Um bloco curto que acontece vale mais do que
              um bloco longo que fica só no papel.
            </p>
            <p className="mt-3">
              Deixe pelo menos um espaço sem nada marcado. Ele serve para repor um dia que não deu
              certo, sem desmontar o resto do cronograma.
            </p>
          </section>

          <section aria-labelledby="areas">
            <h2 id="areas" className={H2}>2. Distribua as quatro áreas e a redação</h2>
            <p className="mt-4">
              As provas objetivas do ENEM cobrem quatro áreas: Matemática, Linguagens, Ciências da
              Natureza e Ciências Humanas. Além delas, há a redação. Espalhe as áreas pela semana
              para que nenhuma fique muitos dias sem aparecer.
            </p>
            <p className="mt-3">Um exemplo de distribuição, para adaptar aos seus horários:</p>
            <dl className="mt-5 divide-y divide-border border-y border-border">
              {[
                ["Segunda", "Matemática"],
                ["Terça", "Linguagens"],
                ["Quarta", "Ciências da Natureza"],
                ["Quinta", "Ciências Humanas"],
                ["Sexta", "Redação"],
                ["Sábado", "Revisão dos erros da semana"],
                ["Domingo", "Descanso ou reposição"],
              ].map(([day, focus]) => (
                <div key={day} className="grid gap-1 py-4 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-display font-bold text-primary">{day}</dt>
                  <dd className="text-foreground">{focus}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4">
              É só um ponto de partida. Se uma área pesa mais para você, dê a ela um segundo bloco na
              semana em vez de alongar um único dia.
            </p>
          </section>

          <section aria-labelledby="blocos">
            <h2 id="blocos" className={H2}>3. Transforme cada dia em uma tarefa pequena</h2>
            <p className="mt-4">
              “Estudar Matemática” é difícil de começar e impossível de conferir. Escreva o que cabe
              no bloco: ler um assunto delimitado, resolver algumas questões ou refazer as que você
              errou.
            </p>
            <p className="mt-3">
              Se ajudar, marque o tempo. O timer do Focli tem sessões de 5, 15, 25 e 45 minutos; o{" "}
              <Link to="/guia-timer-de-estudo" className="enem-link font-semibold">
                guia do timer de estudo
              </Link>{" "}
              explica como escolher a duração.
            </p>
          </section>

          <section aria-labelledby="questoes">
            <h2 id="questoes" className={H2}>4. Reserve espaço para questões de provas anteriores</h2>
            <p className="mt-4">
              <Link
                to="/materiais/$slug"
                params={{ slug: "como-estudar-por-questoes-enem" }}
                className="enem-link font-semibold"
              >
                Resolver questões que já caíram
              </Link>{" "}
              mostra como o conteúdo é cobrado e onde estão suas dúvidas. Inclua um pouco de prática
              em todos os dias de estudo, mesmo que o bloco principal seja de leitura.
            </p>
            <p className="mt-3">
              No Focli, a missão diária reúne{" "}
              <Link
                to="/materiais/$slug"
                params={{ slug: "questoes-enem-com-gabarito" }}
                className="enem-link font-semibold"
              >
                questões de provas anteriores
              </Link>{" "}
              das quatro áreas objetivas e leva cerca de 10 minutos. Você também pode praticar por
              área no banco de questões. A prática gratuita tem um limite de respostas por dia.
            </p>
          </section>

          <section aria-labelledby="revisao">
            <h2 id="revisao" className={H2}>5. Marque um dia para rever o que errou</h2>
            <p className="mt-4">
              Errar faz parte do estudo, desde que o erro volte para o cronograma. Escolha um dia da
              semana para refazer as questões que você errou e anotar por que errou: conteúdo,
              interpretação ou atenção.
            </p>
            <p className="mt-3">
              No Focli Plus, o{" "}
              <Link
                to="/materiais/$slug"
                params={{ slug: "caderno-de-erros-enem" }}
                className="enem-link font-semibold"
              >
                Caderno de Erros
              </Link>{" "}
              reúne as questões que você errou, e a tela de progresso mostra seus acertos por área.
              Esses números refletem a sua prática no Focli, não uma previsão de nota.
            </p>
          </section>

          <section aria-labelledby="ajuste">
            <h2 id="ajuste" className={H2}>6. Ajuste o cronograma toda semana</h2>
            <p className="mt-4">
              No fim da semana, olhe o que aconteceu de verdade. Se você pulou os mesmos blocos mais
              de uma vez, eles estão no horário errado ou grandes demais: diminua ou mude de lugar.
              Se uma área concentrou os erros, ela ganha mais espaço na semana seguinte.
            </p>
            <p className="mt-3">
              Um dia perdido não cancela a semana. Use o espaço livre para repor e siga do ponto em
              que parou.
            </p>
          </section>

          <section aria-labelledby="comecar" className="border-t border-border pt-8">
            <h2 id="comecar" className={H2}>Comece com um bloco hoje</h2>
            <p className="mb-5 mt-4">
              Escolha uma área, separe um horário e resolva algumas questões. O cronograma melhora
              a cada semana em que você o usa.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/" className="enem-button w-full sm:w-auto">
                Conhecer a prática diária do Focli
                <ArrowRight size={16} className="shrink-0" aria-hidden />
              </Link>
              <Link to="/materiais" className="enem-link inline-flex min-h-11 items-center font-semibold">
                Ver materiais de estudo
              </Link>
            </div>
          </section>
        </article>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-sm text-muted-foreground">
        Focli · Um pouco de ENEM todo dia.
      </footer>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { EnemBrand } from "@/components/enem/ui";
import { Mascot } from "@/components/volta/Mascot";
import { pageSeo, SITE_ORIGIN } from "@/lib/seo";
import { useVolta } from "@/lib/volta-store";

const TITLE = "Como usar um timer de estudo em sessões curtas — Focli";
const DESCRIPTION =
  "Veja como organizar sessões curtas de estudo e siga para o plano de estudos gratuito do Focli.";

export const Route = createFileRoute("/guia-timer-de-estudo")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
      ...pageSeo("/guia-timer-de-estudo").meta,
    ],
    links: pageSeo("/guia-timer-de-estudo").links,
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Como usar um timer de estudo em sessões curtas",
          description: DESCRIPTION,
          inLanguage: "pt-BR",
          author: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
          publisher: { "@type": "Organization", name: "Focli", url: SITE_ORIGIN },
          mainEntityOfPage: `${SITE_ORIGIN}/guia-timer-de-estudo`,
        }),
      },
    ],
  }),
  component: StudyTimerGuide,
});

function StudyTimerGuide() {
  const { mode } = useVolta();
  return (
    <div className="enem-shell min-h-dvh">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
        <Link
          to="/"
          aria-label="Página inicial do Focli"
          className="inline-flex min-h-11 items-center"
        >
          <EnemBrand />
        </Link>
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
          <ArrowLeft size={16} aria-hidden /> Início
        </Link>
      </header>
      <main
        id="conteudo-principal"
        tabIndex={-1}
        className="mx-auto max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-10"
      >
        <article className="space-y-8 text-base leading-relaxed text-muted-foreground sm:space-y-10">
          <header className="border-b border-border pb-8 pt-4">
            <div className="flex items-center justify-between gap-4">
              <p className="enem-kicker flex items-center gap-2">
                <Clock className="size-4 shrink-0" aria-hidden /> Guia de estudo · Focli
              </p>
              <Mascot float={false} className="hidden w-20 shrink-0 sm:block" />
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
              Como usar um timer de estudo em sessões curtas
            </h1>
            <p className="mt-5">
              O timer de foco saiu do Focli. O plano de estudos gratuito organiza a prática por
              curso e por dia. O texto abaixo continua útil para montar uma sessão curta no seu
              próprio relógio.
            </p>
            <p className="mt-3">
              Você não precisa estudar a matéria toda em uma sessão. Escolha um passo concreto,
              reserve um tempo e, ao terminar, confira o que conseguiu fazer.
            </p>
            <p className="mt-3">
              Uma sessão curta pode durar 5, 15, 25 ou 45 minutos. A duração delimita o bloco; não
              garante aprendizagem nem uma tarefa concluída.
            </p>
          </header>

          <section aria-labelledby="tarefa">
            <h2 id="tarefa" className="text-2xl font-bold tracking-normal text-foreground">
              1. Troque “estudar tudo” por uma tarefa
            </h2>
            <p className="mt-4">
              Defina algo que você possa conferir depois: ler duas páginas e anotar uma dúvida,{" "}
              <Link
                to="/materiais/$slug"
                params={{ slug: "como-estudar-por-questoes-enem" }}
                className="enem-link font-semibold"
              >
                tentar uma questão
              </Link>{" "}
              ou revisar cinco cartões de perguntas. São exemplos de recortes, não metas
              obrigatórias.
            </p>
            <p className="mt-3">
              Deixe o material aberto antes de começar. Anote a tarefa no plano de estudos ou num
              papel. Esse texto é um lembrete do bloco; não é um registro de conteúdo estudado.
            </p>
          </section>

          <section aria-labelledby="duracao">
            <h2 id="duracao" className="text-2xl font-bold tracking-normal text-foreground">
              2. Escolha o tempo que cabe agora
            </h2>
            <p className="mt-4">
              Não existe uma duração ideal para todo mundo. Estas são sugestões de uso para as
              quatro opções do Focli:
            </p>
            <dl className="mt-5 divide-y divide-border border-y border-border">
              {[
                [
                  5,
                  "Para dar o primeiro passo",
                  "Abra as anotações, leia um trecho e marque por onde continuar.",
                ],
                [
                  15,
                  "Para uma tarefa pequena",
                  "Tente uma questão e confira a resolução, ou revise um assunto delimitado.",
                ],
                [
                  25,
                  "Para um bloco com começo e fim",
                  "Leia uma seção e escreva um resumo com suas próprias palavras.",
                ],
                [
                  45,
                  "Para um recorte maior",
                  "Trabalhe em uma lista curta de exercícios, sem tentar cobrir toda a matéria.",
                ],
              ].map(([minutes, title, text]) => (
                <div key={minutes} className="grid gap-1 py-5 sm:grid-cols-[6rem_1fr] sm:gap-4">
                  <dt className="font-display text-xl font-bold text-primary">{minutes} min</dt>
                  <dd>
                    <p className="font-semibold text-foreground">{title}</p>
                    <p className="mt-1">{text}</p>
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4">
              Se o recorte não couber no tempo escolhido, diminua a tarefa ou continue em outra
              sessão. Não é preciso aumentar a duração para reconhecer um avanço.
            </p>
          </section>

          <section aria-labelledby="sessao">
            <h2 id="sessao" className="text-2xl font-bold tracking-normal text-foreground">
              3. Inicie, pause e retome no seu ritmo
            </h2>
            <ol className="mt-4 list-decimal space-y-3 pl-6">
              <li>
                Na tela Foco, selecione 5, 15, 25 ou 45 minutos e escolha{" "}
                <strong className="text-foreground">Iniciar foco</strong>.
              </li>
              <li>
                Trabalhe na tarefa escolhida. Se precisar interromper, use{" "}
                <strong className="text-foreground">Pausar</strong> e depois{" "}
                <strong className="text-foreground">Continuar</strong>.
              </li>
              <li>
                Complete todo o tempo escolhido para registrar a sessão e liberar os pontos. Pausas
                não contam como tempo de foco.
              </li>
            </ol>
            <p className="mt-4 border-l-2 border-primary pl-4">
              Encerrar antes do tempo não libera pontos. Com uma conta, o servidor confirma a
              duração completa; se a confirmação estiver indisponível, o timer pode funcionar
              localmente, mas sem salvar pontos na conta.
            </p>
          </section>

          <section aria-labelledby="pausa">
            <h2 id="pausa" className="text-2xl font-bold tracking-normal text-foreground">
              4. Faça uma pausa e escolha o próximo passo
            </h2>
            <p className="mt-4">
              Depois de uma sessão, você pode levantar, beber água ou descansar antes de decidir se
              continua. O Focli não inicia um intervalo de descanso automaticamente nem impõe uma
              duração para ele.
            </p>
            <p className="mt-3">
              Uma sessão de 25 minutos pode ser parte de uma rotina inspirada em Pomodoro, mas o
              Focli também oferece outros tempos e não executa automaticamente ciclos de estudo e
              descanso.
            </p>
            <p className="mt-3">
              Antes de voltar, confira: qual questão você tentou? Que dúvida ficou? Anote o próximo
              passo no seu próprio material. O relógio organiza um bloco de tempo; entender o
              conteúdo exige conferir o que você aprendeu.
            </p>
          </section>

          <section aria-labelledby="progresso">
            <h2 id="progresso" className="text-2xl font-bold tracking-normal text-foreground">
              5. Consulte seus registros, sem confundir XP com aprendizagem
            </h2>
            <p className="mt-4">
              Em Progresso, você encontra sessões registradas, minutos de foco, missões concluídas e
              XP. Também há um gráfico semanal, dias com sessões e conquistas. Esses registros
              mostram sua atividade no Focli, não notas, domínio da matéria ou aprovação.
            </p>
            <p className="mt-3">
              Na demonstração sem cadastro, o progresso fica neste navegador e pode ser perdido se
              você limpar os dados locais. Com uma conta, os registros são salvos para o seu
              usuário. O plano de estudos e esses registros básicos não exigem Plus.
            </p>
          </section>

          <section aria-labelledby="experimentar" className="border-t border-border pt-8">
            <h2 id="experimentar" className="text-2xl font-bold tracking-normal text-foreground">
              Seu primeiro recorte pode caber em 5 minutos
            </h2>
            <p className="mb-5 mt-4">
              Escolha uma página, uma questão ou uma dúvida. Comece por esse passo e decida o
              próximo depois.
            </p>
            {mode === "loading" ? (
              <button type="button" disabled className="enem-button w-full sm:w-auto">
                Carregando…
              </button>
            ) : (
              <Link to="/plano-de-estudos-enem" className="enem-button w-full sm:w-auto">
                Montar meu plano de estudos
                <ArrowRight size={16} className="shrink-0" aria-hidden />
              </Link>
            )}
          </section>
          <nav
            aria-label="Leia também"
            className="flex flex-col items-start gap-1 border-t border-border pt-8"
          >
            <Link
              to="/materiais"
              className="enem-link inline-flex min-h-11 items-center font-semibold"
            >
              Materiais de estudo para o ENEM
            </Link>
            <Link
              to="/guia-cronograma-de-estudos-enem"
              className="enem-link inline-flex min-h-11 items-center font-semibold"
            >
              Como montar um cronograma de estudos para o ENEM
            </Link>
          </nav>
        </article>
      </main>
      <footer className="border-t border-border px-5 py-6 text-center text-sm text-muted-foreground">
        Focli · Uma tarefa por vez.
      </footer>
    </div>
  );
}

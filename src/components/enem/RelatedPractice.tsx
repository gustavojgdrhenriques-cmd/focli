import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, Lightbulb } from "lucide-react";
import type { BankView } from "@/lib/enem/bank-view";
import { origin, type PublicQuestion } from "@/lib/enem/catalog";
import { useEnemRelated } from "@/lib/enem/use-enem-catalog";
import { STUDY_TIPS } from "@/lib/enem/study-materials";
import { Chip } from "./ui";

function withoutSimuladoCopy(text: string) {
  return text.replace(/simulado aberto/gi, "prova").replace(/simulados?/gi, "prova externa");
}

export function RelatedPractice({
  question,
  bankView,
}: {
  question: PublicQuestion;
  bankView?: BankView | undefined;
}) {
  const related = useEnemRelated(question.id);
  const questions = related.data?.questions ?? [];
  const external = related.data?.external ?? [];
  const relatedStatus = related.isPending
    ? "Carregando questões relacionadas."
    : related.isError
      ? "Não foi possível carregar as questões relacionadas."
      : null;
  const tip = STUDY_TIPS.find((item) => item.area === question.area);

  return (
    <section className="space-y-4" aria-labelledby="related-practice-title">
      <div>
        <p className="enem-kicker">Próximos exercícios</p>
        <h2 id="related-practice-title" className="mt-1 font-display text-2xl font-extrabold">
          Questões relacionadas
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Pratique por assunto, matéria ou área. As questões externas abrem no caderno da fonte.
        </p>
        {relatedStatus && (
          <p role="status" className="mt-2 text-sm text-muted-foreground">
            {relatedStatus}
          </p>
        )}
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2">
        <section aria-labelledby="related-enem-title" className="enem-card space-y-3 p-4 sm:p-5">
          <h3 id="related-enem-title" className="font-bold">
            Questões do ENEM
          </h3>
          <ul className="divide-y divide-border">
            {questions.map(({ candidate, match }) => (
              <li key={candidate.id}>
                <Link
                  to="/questoes"
                  search={{ questao: candidate.id }}
                  state={bankView ? { focliEnemBank: bankView } : {}}
                  className="group flex min-h-11 items-center justify-between gap-3 py-3 text-sm"
                >
                  <span className="min-w-0">
                    <span className="block font-bold group-hover:underline">{candidate.title}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {match} · {candidate.prompt ? "No Focli" : "No PDF"} · {origin(candidate)}
                    </span>
                  </span>
                  <ArrowRight size={16} className="shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-labelledby="related-external-title"
          className="enem-card space-y-3 p-4 sm:p-5"
        >
          <h3 id="related-external-title" className="font-bold">
            Concursos e listas
          </h3>
          {external.length ? (
            <ul className="space-y-4">
              {external.map(({ item, match }) => (
                <li
                  key={item.id}
                  className="space-y-2 border-b border-border pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Chip>
                      {item.kind === "concurso"
                        ? "Concurso"
                        : item.kind === "lista"
                          ? "Lista de revisão"
                          : "Prova externa"}
                    </Chip>
                    <span className="text-xs text-muted-foreground">{match}</span>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="enem-link flex min-h-11 items-center justify-between gap-3 text-sm font-bold"
                  >
                    <span>
                      {withoutSimuladoCopy(item.title)} <span className="sr-only">(nova aba)</span>
                    </span>
                    <ExternalLink size={15} className="shrink-0" aria-hidden />
                  </a>
                  <p className="text-xs font-semibold text-muted-foreground">{item.provider}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {withoutSimuladoCopy(item.description)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              Veja leituras e exercícios da área na biblioteca.
            </p>
          )}
        </section>
      </div>

      <aside
        className="enem-card flex flex-wrap items-start gap-3 p-4 sm:p-5"
        aria-label="Dica e material de estudo"
      >
        <Lightbulb size={20} className="mt-0.5 shrink-0" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="enem-kicker">Dica de estudo</p>
          {tip && (
            <>
              <p className="mt-1 font-bold">{tip.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {tip.description}
              </p>
            </>
          )}
          <Link
            to="/materiais"
            search={{ area: question.area, materia: question.subject }}
            className="enem-link inline-flex min-h-11 items-center gap-2 text-sm font-bold"
          >
            Ver materiais da matéria <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      </aside>
    </section>
  );
}

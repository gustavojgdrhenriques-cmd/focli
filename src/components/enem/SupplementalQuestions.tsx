import { useEffect, useState } from "react";
import { z } from "zod";
import { AREAS, origin } from "@/lib/enem/catalog";

const letters = ["A", "B", "C", "D", "E"] as const;
const choice = z.enum(letters);
type Choice = z.infer<typeof choice>;
const repositoryUrl = z.url().refine((url) => new URL(url).origin === "https://riep.inep.gov.br");
const itemSchema = z.object({
  id: z.string().regex(/^enem-\d{4}-regular-d[12]-cd\d{1,2}-q\d{3}$/),
  year: z.number().int(),
  application: z.literal("Regular"),
  day: z.union([z.literal(1), z.literal(2)]),
  booklet: z.string(),
  area: z.enum(AREAS),
  subject: z.string(),
  topic: z.string(),
  number: z.number().int().positive(),
  stem: z.string().min(1),
  options: z.tuple([z.string(), z.string(), z.string(), z.string(), z.string()]),
  answer: choice,
  explanation: z.string().min(1),
  optionFeedback: z.record(choice, z.string().min(1)),
  images: z.array(
    z.object({
      path: z.string().regex(/^images\/enem-[a-z0-9-]+\.webp$/),
      alt: z.string().min(1),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    }),
  ),
  source: z.object({
    examUrl: repositoryUrl,
    keyUrl: repositoryUrl,
    licenseUrl: repositoryUrl,
    attribution: z.string().min(1),
    changes: z.string().min(1),
  }),
});
type Item = z.infer<typeof itemSchema>;
const packSchema = z.object({ schemaVersion: z.literal(1), items: z.array(itemSchema).min(1) });
const packBase = "/enem-supplement/2017-yellow/";

function SupplementalQuestion({ item }: { item: Item }) {
  const [selected, setSelected] = useState<Choice | null>(null);
  const [answered, setAnswered] = useState<Choice | null>(null);
  const originLabel = origin({
    ...item,
    applications: [item.application],
    title: item.topic,
    answer: 0,
    explanation: [],
    exam: item.source.examUrl,
    key: item.source.keyUrl,
  });

  return (
    <article className="enem-card min-w-0 space-y-4 p-4 sm:p-5">
      <header>
        <p className="text-xs text-muted-foreground">
          {originLabel} · {item.subject}
        </p>
        <h3 className="text-lg font-bold">{item.topic}</h3>
      </header>
      <p className="whitespace-pre-wrap break-words leading-relaxed">{item.stem}</p>
      {item.images.map((image) => (
        <a
          key={image.path}
          href={packBase + image.path}
          target="_blank"
          rel="noreferrer"
          className="block w-fit max-w-full rounded-lg border bg-white p-1"
        >
          <img
            src={packBase + image.path}
            alt={image.alt}
            width={image.width}
            height={image.height}
            loading="lazy"
            decoding="async"
            className="h-auto max-w-full rounded-md"
          />
        </a>
      ))}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (selected) setAnswered(selected);
        }}
      >
        <fieldset className="space-y-2" disabled={answered !== null}>
          <legend className="mb-2 text-sm font-semibold">Alternativas</legend>
          {item.options.map((option, index) => {
            const letter = letters[index]!;
            const correct = answered !== null && item.answer === letter;
            const incorrect = answered === letter && !correct;
            return (
              <label
                key={letter}
                className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${correct ? "border-emerald-600 bg-emerald-50 text-emerald-950" : incorrect ? "border-red-600 bg-red-50 text-red-950" : ""}`}
              >
                <input
                  type="radio"
                  name={item.id}
                  checked={selected === letter}
                  onChange={() => setSelected(letter)}
                  className="mt-1"
                />
                <span className="min-w-0 break-words">
                  <strong>{letter}.</strong> {option}
                  {correct ? " · Gabarito" : incorrect ? " · Sua resposta incorreta" : ""}
                </span>
              </label>
            );
          })}
        </fieldset>
        {!answered && (
          <button disabled={!selected} className="enem-button mt-3" type="submit">
            Conferir resposta
          </button>
        )}
      </form>
      {answered && (
        <div aria-live="polite" className="space-y-3 rounded-lg border p-4">
          <p className="font-bold">
            {answered === item.answer ? "Você acertou" : `Gabarito: alternativa ${item.answer}`}
          </p>
          <p className="text-sm leading-relaxed">{item.explanation}</p>
          <dl className="space-y-2 text-sm leading-relaxed">
            {letters.map((letter) => (
              <div key={letter}>
                <dt className="font-semibold">
                  Alternativa {letter}
                  {letter === item.answer
                    ? " · Correta"
                    : letter === answered
                      ? " · Sua resposta"
                      : ""}
                </dt>
                <dd>{item.optionFeedback[letter]}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            className="enem-button enem-button-secondary"
            onClick={() => {
              setSelected(null);
              setAnswered(null);
            }}
          >
            Refazer
          </button>
        </div>
      )}
      <footer className="space-y-1 text-xs text-muted-foreground">
        <p>
          {item.source.attribution}. {item.source.changes}
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <a className="enem-source" href={item.source.examUrl} target="_blank" rel="noreferrer">
            Prova original ↗
          </a>
          <a className="enem-source" href={item.source.keyUrl} target="_blank" rel="noreferrer">
            Gabarito oficial ↗
          </a>
          <a className="enem-source" href={item.source.licenseUrl} target="_blank" rel="noreferrer">
            Licença CC BY 4.0 ↗
          </a>
        </div>
      </footer>
    </article>
  );
}

export function SupplementalQuestions() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [area, setArea] = useState("");
  const [questionId, setQuestionId] = useState("");
  useEffect(() => {
    if (!open || items) return;
    const controller = new AbortController();
    setFailed(false);
    void fetch(packBase + "questions.json", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Pacote indisponível");
        const pack = packSchema.parse(await response.json());
        if (!controller.signal.aborted) setItems(pack.items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [open, items, revision]);

  const visible = items?.filter((item) => !area || item.area === area);
  const selected = visible?.find((item) => item.id === questionId) ?? visible?.[0];
  return (
    <details
      className="enem-card space-y-4 p-4"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-bold">Questões comentadas · ENEM 2017</summary>
      {open && (
        <div className="space-y-4">
          {failed && (
            <button
              type="button"
              className="enem-button enem-button-secondary"
              onClick={() => setRevision((value) => value + 1)}
            >
              Recarregar questões
            </button>
          )}
          {!items && !failed && <p role="status">Carregando questões…</p>}
          {items && (
            <>
              <p className="text-sm text-muted-foreground">
                Prática extra nas quatro áreas. As respostas desta coleção não entram no histórico
                da conta.
              </p>
              <div className="flex flex-wrap gap-3">
                <label className="enem-filter">
                  Área
                  <select
                    value={area}
                    onChange={(event) => {
                      setArea(event.target.value);
                      setQuestionId("");
                    }}
                  >
                    <option value="">Todas as áreas</option>
                    {AREAS.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <label className="enem-filter">
                  Questão
                  <select
                    value={selected?.id ?? ""}
                    onChange={(event) => setQuestionId(event.target.value)}
                  >
                    {visible?.map((item) => (
                      <option value={item.id} key={item.id}>
                        Q{item.number} · {item.topic}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {selected && <SupplementalQuestion key={selected.id} item={selected} />}
            </>
          )}
        </div>
      )}
    </details>
  );
}

import { useEffect, useState } from "react";
import { z } from "zod";
import type { Question } from "@/lib/enem/catalog";
import { OriginalQuestionText, useOriginalQuestionText } from "./OriginalQuestionText";

const pageSchema = z.object({
  page: z.number().int().positive(),
  image: z.string().regex(/^\/enem-original\/pages\/[a-zA-Z0-9_/-]+\.webp$/),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  transcript: z.string().optional(),
  transcriptUrl: z
    .string()
    .regex(/^\/enem-original\/pages\/[a-zA-Z0-9_/-]+\.txt$/)
    .optional(),
});
const manifestSchema = z.object({
  version: z.literal(1),
  questionId: z.string(),
  questionNumber: z.number().int().positive(),
  language: z.enum(["en", "es"]).optional(),
  source: z.object({
    url: z.url().refine((value) => new URL(value).origin === "https://download.inep.gov.br"),
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  pages: z.array(pageSchema).min(1).max(8),
});
type Manifest = z.infer<typeof manifestSchema>;
// Full original pages and transcripts are requested only for the open question.
// No page images or transcript text enter the searchable catalog bundle.
const manifestCache = new Map<string, Manifest>();

export function OriginalQuestion({
  question,
  onOptions,
}: {
  question: Question;
  onOptions: (options: Question["options"] | null) => void;
}) {
  const [loaded, setLoaded] = useState<{ id: string; manifest: Manifest } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [text, setText] = useState<{ url: string; value: string } | null>(null);
  const [textOpen, setTextOpen] = useState(false);
  const [textError, setTextError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(null);
    setPageIndex(0);
    setTextOpen(false);
    const cached = manifestCache.get(question.id);
    if (cached) {
      setLoaded({ id: question.id, manifest: cached });
      return () => controller.abort();
    }
    void fetch(`/enem-original/questions/${encodeURIComponent(question.id)}.json`, {
      signal: controller.signal,
      cache: revision ? "reload" : "no-cache",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("original_unavailable");
        const manifest = manifestSchema.parse(await response.json());
        if (manifest.questionId !== question.id || manifest.questionNumber !== question.number)
          throw new Error("original_identity_mismatch");
        if (controller.signal.aborted) return;
        manifestCache.set(question.id, manifest);
        setLoaded({ id: question.id, manifest });
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(question.id);
      });
    return () => controller.abort();
  }, [question.id, question.number, revision]);
  const manifest = loaded?.id === question.id ? loaded.manifest : null;
  const page = manifest?.pages[pageIndex];
  const isolated = useOriginalQuestionText({
    id: question.id,
    sourceSha256: manifest?.source.sha256,
    pageImage: manifest?.pages[0]?.image,
  });
  useEffect(() => {
    onOptions(isolated?.options ?? null);
  }, [isolated, onOptions]);
  useEffect(() => {
    if (!textOpen || !page?.transcriptUrl) return;
    const controller = new AbortController();
    setTextError(false);
    void fetch(page.transcriptUrl, { signal: controller.signal, cache: "force-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error("transcript_unavailable");
        const value = await response.text();
        if (!controller.signal.aborted) setText({ url: page.transcriptUrl!, value });
      })
      .catch(() => {
        if (!controller.signal.aborted) setTextError(true);
      });
    return () => controller.abort();
  }, [textOpen, page?.transcriptUrl]);
  if (failed === question.id)
    return (
      <section className="space-y-3 rounded-xl border p-4" aria-label="Questão original">
        <p role="status">Não foi possível carregar a página original.</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="enem-button enem-button-secondary"
            onClick={() => setRevision((value) => value + 1)}
          >
            Tentar novamente
          </button>
          <a className="enem-source" href={question.exam} target="_blank" rel="noreferrer">
            Abrir prova do Inep ↗
          </a>
        </div>
      </section>
    );
  if (!manifest || !page) return <p role="status">Carregando texto e imagens originais…</p>;
  const transcript =
    page.transcript ?? (text && text.url === page.transcriptUrl ? text.value : null);
  const originalPage = (
    <>
      <p className="text-xs leading-relaxed text-muted-foreground">
        A página completa preserva o texto, as figuras e os trechos compartilhados. Localize a
        questão {question.number}
        {manifest.language
          ? " no bloco de " + (manifest.language === "en" ? "Inglês" : "Espanhol")
          : ""}
        .
      </p>
      {manifest.pages.length > 1 && (
        <div role="group" aria-label="Páginas da questão" className="flex flex-wrap gap-2">
          {manifest.pages.map((item, index) => (
            <button
              key={item.page}
              type="button"
              className="enem-filter-pill"
              aria-pressed={index === pageIndex}
              onClick={() => {
                setPageIndex(index);
                setTextOpen(false);
              }}
            >
              Página {item.page}
              {index > 0 ? " · continuação/contexto" : ""}
            </button>
          ))}
        </div>
      )}
      <a
        href={page.image}
        target="_blank"
        rel="noreferrer"
        className="block min-w-0 rounded-xl border bg-white p-1"
        aria-label={`Ampliar página ${page.page} da questão ${question.number}`}
      >
        <img
          src={page.image + "?v=" + manifest.source.sha256.slice(0, 12)}
          width={page.width}
          height={page.height}
          decoding="async"
          loading="lazy"
          className="h-auto w-full rounded-lg"
          alt={`Página ${page.page} da prova original, com enunciados, alternativas e figuras. Questão ${question.number}${manifest.language === "en" ? ", bloco de Inglês" : manifest.language === "es" ? ", bloco de Espanhol" : ""}.`}
        />
      </a>
      <p className="text-xs text-muted-foreground">Toque na página para ampliar.</p>
    </>
  );
  return (
    <section aria-label="Texto e imagens originais do Inep" className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold">
          Original do Inep · página {page.page}
          {manifest.language === "en"
            ? " · Inglês"
            : manifest.language === "es"
              ? " · Espanhol"
              : ""}
        </p>
        <a
          className="enem-source text-xs"
          href={manifest.source.url + "#page=" + page.page}
          target="_blank"
          rel="noreferrer"
        >
          Ver PDF ↗
        </a>
      </div>
      {isolated && (
        <OriginalQuestionText
          item={isolated}
          pages={manifest.pages}
          language={manifest.language}
          number={question.number}
        />
      )}
      {isolated?.regions?.length ? (
        <details className="rounded-xl border p-3">
          <summary className="cursor-pointer text-sm font-bold">
            Ver página completa da prova
          </summary>
          <div className="space-y-3 pt-3">{originalPage}</div>
        </details>
      ) : (
        <div className="space-y-3">{originalPage}</div>
      )}
      <details
        open={textOpen}
        onToggle={(event) => setTextOpen(event.currentTarget.open)}
        className="rounded-xl border px-4 py-3"
      >
        <summary className="cursor-pointer text-sm font-bold">Texto selecionável da página</summary>
        {textOpen &&
          (textError ? (
            <p role="status" className="pt-3 text-sm">
              Texto indisponível. Consulte a página ou o PDF original.
            </p>
          ) : transcript ? (
            <>
              <p className="pt-3 text-xs text-muted-foreground">
                Extração automática da página completa. Fórmulas, tabelas e ordem das colunas devem
                ser conferidas na imagem.
              </p>
              <p className="whitespace-pre-wrap break-words pt-3 text-sm leading-relaxed">
                {transcript}
              </p>
            </>
          ) : (
            <p role="status" className="pt-3 text-sm">
              Carregando texto…
            </p>
          ))}
      </details>
    </section>
  );
}

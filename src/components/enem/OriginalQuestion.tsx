import { useEffect, useState } from "react";
import { z } from "zod";
import type { Question } from "@/lib/enem/catalog";
import { InlineArchiveImage } from "./InlineArchiveImage";
import { useOriginalQuestionText } from "./OriginalQuestionText";

const pageSchema = z.object({
  page: z.number().int().positive(),
  image: z.string().regex(/^\/enem-original\/pages\/[a-z0-9_-]+\/p[0-9]+\.webp$/),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
const manifestSchema = z.object({
  version: z.literal(1),
  questionId: z.string(),
  questionNumber: z.number().int().positive(),
  language: z.enum(["en", "es"]).optional(),
  source: z.object({ sha256: z.string().regex(/^[a-f0-9]{64}$/) }),
  contextPages: z.array(pageSchema).max(8).optional(),
  pages: z.array(pageSchema).min(1).max(8),
});
type Manifest = z.infer<typeof manifestSchema>;
const manifestCache = new Map<string, Manifest>();

export function OriginalQuestion({
  question,
  onOptions,
}: {
  question: Question;
  onOptions: (options: Question["options"] | null) => void;
}) {
  const [loaded, setLoaded] = useState<Manifest | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const cached = manifestCache.get(question.id);
    if (cached) {
      setLoaded(cached);
      return;
    }
    const controller = new AbortController();
    void fetch(`/enem-original/questions/${encodeURIComponent(question.id)}.json`, {
      signal: controller.signal,
      cache: revision ? "reload" : "no-cache",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("original_unavailable");
        const value = manifestSchema.parse(await response.json());
        if (value.questionId !== question.id || value.questionNumber !== question.number)
          throw new Error("original_identity_mismatch");
        if (controller.signal.aborted) return;
        if (manifestCache.size >= 64) {
          const first = manifestCache.keys().next().value;
          if (first) manifestCache.delete(first);
        }
        manifestCache.set(question.id, value);
        setLoaded(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(question.id);
      });
    return () => controller.abort();
  }, [question.id, question.number, revision]);

  const manifest = loaded?.questionId === question.id ? loaded : null;
  const original = useOriginalQuestionText({
    id: question.id,
    sourceSha256: manifest?.source.sha256,
    pageImage: manifest?.pages[0]?.image,
  });
  useEffect(() => {
    onOptions(original?.options ?? null);
  }, [onOptions, original]);

  if (!manifest)
    return (
      <section className="space-y-3 rounded-xl border p-4" aria-label="Questão original">
        <p role="status">
          {failed === question.id
            ? "Não foi possível carregar a questão original."
            : "Carregando questão original…"}
        </p>
        {failed === question.id && (
          <button
            type="button"
            className="enem-button enem-button-secondary"
            onClick={() => {
              setFailed(null);
              setRevision((value) => value + 1);
            }}
          >
            Carregar novamente
          </button>
        )}
      </section>
    );

  const wholePages = manifest.pages.map((page, index) => (
    <figure key={page.page} className="min-w-0 space-y-2">
      <figcaption className="text-xs font-semibold">
        Página {page.page}
        {index > 0 ? " · Continuação" : ""}
      </figcaption>
      <InlineArchiveImage
        page={page}
        label={`questão ${question.number}, página ${page.page} da prova`}
      />
    </figure>
  ));
  const contextPages = (manifest.contextPages ?? []).filter(
    (page) => !manifest.pages.some((item) => item.page === page.page),
  );
  const isolatedRegions = original?.regions?.filter((region) =>
    manifest.pages.some((page) => page.page === region.page),
  );
  const hasSinglePageCrop = manifest.pages.length === 1 && Boolean(isolatedRegions?.length);
  return (
    <section aria-label="Texto e imagens originais do Inep" className="min-w-0 space-y-4">
      <p className="text-xs font-semibold">
        Original do Inep
        {manifest.language === "en" ? " · Inglês" : manifest.language === "es" ? " · Espanhol" : ""}
      </p>
      {contextPages.map((page) => (
        <figure key={page.page} className="min-w-0 space-y-2">
          <figcaption className="text-xs font-semibold">
            Texto de apoio · página {page.page}
          </figcaption>
          <InlineArchiveImage
            page={page}
            label={`texto de apoio da questão ${question.number}, página ${page.page}`}
          />
        </figure>
      ))}
      {original && (
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed sm:text-base">
          {original.text}
        </p>
      )}
      {hasSinglePageCrop ? (
        <>
          {isolatedRegions?.map((region) => (
            <InlineArchiveImage
              key={`${region.page}:${region.x}:${region.y}`}
              page={manifest.pages[0]!}
              region={region}
              label={`questão ${question.number} da prova`}
            />
          ))}
          <details className="rounded-lg border px-3 py-2">
            <summary className="cursor-pointer text-sm font-bold">Ver página completa</summary>
            <div className="pt-3">{wholePages}</div>
          </details>
        </>
      ) : (
        wholePages
      )}
    </section>
  );
}

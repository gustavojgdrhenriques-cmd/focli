import { useEffect, useMemo, useState } from "react";
import { z } from "zod";

const isolatedItem = z.object({
  textStatus: z.literal("isolated"),
  text: z.string().trim().min(1).max(24000),
  options: z.tuple([
    z.string().min(1),
    z.string().min(1),
    z.string().min(1),
    z.string().min(1),
    z.string().min(1),
  ]),
  regions: z
    .array(
      z
        .object({
          page: z.number().int().positive(),
          x: z.number().min(0).max(1),
          y: z.number().min(0).max(1),
          width: z.number().positive().max(1),
          height: z.number().positive().max(1),
        })
        .refine(
          (region) => region.x + region.width <= 1.00001 && region.y + region.height <= 1.00001,
        ),
    )
    .max(8)
    .optional(),
});
type Item = z.infer<typeof isolatedItem>;
type Shard = { sourceSha256: string; questions: Record<string, unknown> };
const shardSchema = z.object({
  version: z.literal(1),
  sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
  questions: z.record(z.string(), z.unknown()),
});

const shards = new Map<string, Shard>();

export function useOriginalQuestionText({
  id,
  sourceSha256,
  pageImage,
}: {
  id: string;
  sourceSha256?: string | undefined;
  pageImage?: string | undefined;
}) {
  const namespace = pageImage?.match(/^\/enem-original\/pages\/([a-z0-9_-]+)\/p[0-9]+\.webp$/)?.[1];
  const requestKey = sourceSha256 && namespace ? `${namespace}:${sourceSha256}` : null;
  const [response, setResponse] = useState<{ key: string; shard: Shard } | null>(null);

  useEffect(() => {
    if (!namespace || !requestKey || !sourceSha256) return;
    const saved = shards.get(requestKey);
    if (saved) {
      setResponse({ key: requestKey, shard: saved });
      return;
    }
    const controller = new AbortController();
    void fetch(`/enem-original/items/${namespace}.json`, {
      signal: controller.signal,
      cache: "force-cache",
    })
      .then(async (result) => {
        if (!result.ok) return;
        const parsed = shardSchema.safeParse(await result.json());
        if (
          !parsed.success ||
          parsed.data.sourceSha256 !== sourceSha256 ||
          controller.signal.aborted
        )
          return;
        if (shards.size >= 8) {
          const oldest = shards.keys().next().value;
          if (oldest) shards.delete(oldest);
        }
        shards.set(requestKey, parsed.data);
        setResponse({ key: requestKey, shard: parsed.data });
      })
      .catch(() => {
        /* The official page remains available if a transcript fails to load. */
      });
    return () => controller.abort();
  }, [namespace, requestKey, sourceSha256]);

  return useMemo(() => {
    if (!requestKey || response?.key !== requestKey) return null;
    const parsed = isolatedItem.safeParse(response.shard.questions[id]);
    return parsed.success ? parsed.data : null;
  }, [id, requestKey, response]);
}

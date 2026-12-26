import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AREAS } from "@/lib/enem/catalog";

const hubInput = z
  .object({
    area: z.enum(AREAS).optional(),
    materia: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .max(60)
      .optional(),
    q: z.string().max(120).optional(),
    pagina: z.number().int().min(1).max(200).optional(),
  })
  .strict();

const slugInput = z
  .object({
    slug: z
      .string()
      .min(1)
      .max(140)
      .regex(/^[a-z0-9-]+$/),
  })
  .strict();

export const getAssuntosHub = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => hubInput.parse(input ?? {}))
  .handler(async ({ data }) => {
    const { loadAssuntosHub } = await import("./assuntos/loader.server");
    return loadAssuntosHub(data);
  });

export const getAssuntoSubjectPage = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => slugInput.parse(input))
  .handler(async ({ data }) => {
    const { loadAssuntoSubject } = await import("./assuntos/loader.server");
    return loadAssuntoSubject(data.slug);
  });

export const getAssuntoPage = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => slugInput.parse(input))
  .handler(async ({ data }) => {
    const { loadAssuntoPage } = await import("./assuntos/loader.server");
    return loadAssuntoPage(data.slug);
  });

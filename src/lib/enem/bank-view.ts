import { z } from "zod";
import { SUBJECTS, type Area } from "./catalog";

export const questionFiltersSchema = z.object({
  query: z.string(),
  area: z.string(),
  subject: z.string(),
  year: z.string(),
  application: z.string(),
  commented: z.boolean().default(false),
});

const bankViewSchema = z.object({
  filters: questionFiltersSchema,
  day: z.string(),
  status: z.string(),
  inAppPrompt: z.boolean().default(false),
  savedOnly: z.boolean().default(false),
  page: z.number().int().positive(),
});

export type BankView = z.infer<typeof bankViewSchema>;

declare module "@tanstack/react-router" {
  interface HistoryState {
    focliEnemBank?: BankView;
  }
}

export function readBankView(state: unknown): BankView | undefined {
  return bankViewSchema.safeParse(state).data;
}

export function createBankView(area?: Area, subject?: string): BankView {
  return {
    filters: {
      query: "",
      area: area ?? "",
      subject: subject && (!area || SUBJECTS[area].includes(subject)) ? subject : "",
      year: "",
      application: "",
      commented: false,
    },
    day: "",
    status: "",
    inAppPrompt: false,
    savedOnly: false,
    page: 1,
  };
}

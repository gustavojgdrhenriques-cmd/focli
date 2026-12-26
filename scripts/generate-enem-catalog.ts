import { format } from "prettier";
// Run with Bun: bun scripts/generate-enem-catalog.ts [--check]
// Source data is build-only. Explanations are delivered by authenticated RPCs.
import { readFileSync, writeFileSync } from "node:fs";
import {
  ARCHIVE_QUESTIONS,
  BASE_QUESTIONS,
  DAILY_MISSION,
  OFFICIAL_QUESTIONS,
  QUESTIONS,
  STYLE_QUESTIONS,
  type Question,
} from "../src/lib/enem/catalog-source.server";
import { TOTAL_STYLE_QUESTIONS } from "../src/lib/enem/style";

if (
  BASE_QUESTIONS.length !== 642 ||
  ARCHIVE_QUESTIONS.length !== 2491 ||
  STYLE_QUESTIONS.length !== TOTAL_STYLE_QUESTIONS ||
  new Set(QUESTIONS.map((question) => question.id)).size !== QUESTIONS.length
)
  throw new Error("Catálogo ENEM inesperado");

const json = await format(
  JSON.stringify(
    OFFICIAL_QUESTIONS.map((question) => ({
      ...question,
      hasExplanation: question.explanation.length > 0,
      explanation: [],
    })),
    null,
    2,
  ) + "\n",
  { parser: "json" },
);

function seedOfficial(questions: readonly Question[]) {
  const payload = JSON.stringify(
    questions.map((question) => ({
      id: question.id,
      answer_index: question.answer,
      explanation: question.explanation,
    })),
  );
  if (payload.includes("$enem_catalog$")) throw new Error("Delimitador SQL no conteúdo");
  return `-- Generated from the validated official ENEM catalog. Do not edit by hand.
-- Existing users, subscriptions and history are not changed.
INSERT INTO enem_internal.question_catalog (id, answer_index, explanation)
SELECT id, answer_index, explanation
FROM jsonb_to_recordset($enem_catalog$${payload}$enem_catalog$::jsonb)
AS q(id text, answer_index integer, explanation jsonb);
`;
}

function sqlLiteral(value: string): string {
  if (value.includes(";")) {
    throw new Error("Semicolon forbidden inside batched SQL literal for Lovable editor safety");
  }
  return `'${value.replace(/'/g, "''")}'`;
}

function seedStyleBatched(questions: readonly Question[], batchSize = 20) {
  const header = [
    "-- Generated from the curated original ENEM-style question set (NOT official Inep exam items).",
    "-- Do not edit by hand. Existing users, subscriptions and history are not changed.",
    "-- IMPORTANT: Apply this migration BEFORE deploying application code that exposes these question IDs.",
    "",
  ].join("\n");

  const statements: string[] = [];
  for (let start = 0; start < questions.length; start += batchSize) {
    const batch = questions.slice(start, start + batchSize);
    const values = batch
      .map((question) => {
        const idLit = sqlLiteral(question.id);
        const expLit = sqlLiteral(JSON.stringify(question.explanation));
        return `  (${idLit}, ${question.answer}, ${expLit}::jsonb)`;
      })
      .join(",\n");
    statements.push(
      `INSERT INTO enem_internal.question_catalog (id, answer_index, explanation)\nVALUES\n${values}\nON CONFLICT (id) DO UPDATE\n  SET answer_index = EXCLUDED.answer_index,\n      explanation = EXCLUDED.explanation;\n`,
    );
  }
  return `${header}\n${statements.join("\n")}`;
}

for (const [path, value] of [
  ["src/lib/enem/public-catalog.json", json],
  ["drizzle/migrations/0012_enem_catalog.sql", seedOfficial(BASE_QUESTIONS)],
  ["drizzle/migrations/0013_enem_archive_catalog.sql", seedOfficial(ARCHIVE_QUESTIONS)],
  ["drizzle/migrations/0019_enem_style_catalog.sql", seedStyleBatched(STYLE_QUESTIONS)],
]) {
  if (process.argv.includes("--check")) {
    if (readFileSync(path, "utf8") !== value)
      throw new Error("Catálogo gerado desatualizado: " + path);
  } else writeFileSync(path, value);
}

console.log(
  JSON.stringify({
    questions: QUESTIONS.length,
    official: OFFICIAL_QUESTIONS.length,
    style: STYLE_QUESTIONS.length,
    explanations: QUESTIONS.filter((question) => question.explanation.length).length,
    missionIds: DAILY_MISSION.map((q) => q.id),
  }),
);

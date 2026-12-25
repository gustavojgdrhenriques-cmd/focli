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
if (
  BASE_QUESTIONS.length !== 642 ||
  ARCHIVE_QUESTIONS.length !== 2491 ||
  STYLE_QUESTIONS.length !== 10_000 ||
  new Set(QUESTIONS.map((question) => question.id)).size !== QUESTIONS.length
)
  throw new Error("Catálogo oficial inesperado");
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
function seed(questions: readonly Question[], upsert = false) {
  const payload = JSON.stringify(
    questions.map((question) => ({
      id: question.id,
      answer_index: question.answer,
      explanation: question.explanation,
    })),
  );
  if (payload.includes("$enem_catalog$")) throw new Error("Delimitador SQL no conteúdo");
  const conflictClause = upsert
    ? "\nON CONFLICT (id) DO UPDATE SET answer_index = EXCLUDED.answer_index, explanation = EXCLUDED.explanation"
    : "";
  return `-- Generated from the validated official ENEM catalog. Do not edit by hand.
-- Existing users, subscriptions and history are not changed.
INSERT INTO enem_internal.question_catalog (id, answer_index, explanation)
SELECT id, answer_index, explanation
FROM jsonb_to_recordset($enem_catalog$${payload}$enem_catalog$::jsonb)
AS q(id text, answer_index integer, explanation jsonb)${conflictClause};
`;
}
for (const [path, value] of [
  ["src/lib/enem/public-catalog.json", json],
  ["drizzle/migrations/0012_enem_catalog.sql", seed(BASE_QUESTIONS)],
  ["drizzle/migrations/0013_enem_archive_catalog.sql", seed(ARCHIVE_QUESTIONS)],
  ["drizzle/migrations/0019_enem_style_catalog.sql", seed(STYLE_QUESTIONS, true)],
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

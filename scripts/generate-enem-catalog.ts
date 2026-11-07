import { format } from "prettier";
// Run with Bun: bun scripts/generate-enem-catalog.ts [--check]
// Source data is build-only. Explanations are delivered by authenticated RPCs.
import { readFileSync, writeFileSync } from "node:fs";
import { QUESTIONS, DAILY_MISSION } from "../src/lib/enem/catalog-source.server";
const rows = QUESTIONS.map((question) => ({
  id: question.id,
  answer_index: question.answer,
  explanation: question.explanation,
}));
if (rows.length !== 642 || new Set(rows.map((row) => row.id)).size !== rows.length)
  throw new Error("Catálogo oficial inesperado");
const json = await format(
  JSON.stringify(
    QUESTIONS.map((question) => ({
      ...question,
      hasExplanation: question.explanation.length > 0,
      explanation: [],
    })),
    null,
    2,
  ) + "\n",
  { parser: "json" },
);
const payload = JSON.stringify(rows);
if (payload.includes("$enem_catalog$")) throw new Error("Delimitador SQL no conteúdo");
const sql = `-- Generated from the validated official ENEM catalog. Do not edit by hand.\n-- Existing users, subscriptions and history are not changed.\nINSERT INTO enem_internal.question_catalog (id, answer_index, explanation)\nSELECT id, answer_index, explanation\nFROM jsonb_to_recordset($enem_catalog$${payload}$enem_catalog$::jsonb)\nAS q(id text, answer_index integer, explanation jsonb);\n`;
for (const [path, value] of [
  ["src/lib/enem/public-catalog.json", json],
  ["drizzle/migrations/0012_enem_catalog.sql", sql],
]) {
  if (process.argv.includes("--check")) {
    if (readFileSync(path, "utf8") !== value)
      throw new Error("Catálogo gerado desatualizado: " + path);
  } else writeFileSync(path, value);
}
console.log(
  JSON.stringify({
    questions: rows.length,
    explanations: rows.filter((row) => row.explanation.length).length,
    missionIds: DAILY_MISSION.map((q) => q.id),
  }),
);

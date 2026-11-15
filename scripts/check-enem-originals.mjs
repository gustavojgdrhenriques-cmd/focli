import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: { queue: { type: "string" }, "write-index": { type: "boolean" } },
});
const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
const coverage = read("../public/enem-original/coverage.json");
const catalog = read("../src/lib/enem/public-catalog.json");
const reasons = read("../src/lib/enem/option-feedback-data.json");
const byId = new Map(catalog.map((item) => [item.id, item]));
const fail = (message) => {
  throw new Error(message);
};

if (coverage.questionManifests !== catalog.length || byId.size !== catalog.length)
  fail("Quantidade de manifestos ou IDs não corresponde ao catálogo.");

for (const [id, entry] of Object.entries(reasons)) {
  if (
    byId.get(id)?.answer !== entry.answerIndex ||
    !Array.isArray(entry.reasons) ||
    entry.reasons.length !== 5 ||
    entry.reasons.some((reason) => typeof reason !== "string" || !reason.trim())
  ) {
    fail(`Explicação inválida para ${id}.`);
  }
}

const indexUrl = new URL("../src/lib/enem/option-feedback-index.json", import.meta.url);
const expectedIndex = JSON.stringify(Object.keys(reasons).sort(), null, 2) + "\n";
if (values["write-index"]) writeFileSync(indexUrl, expectedIndex);
else if (readFileSync(indexUrl, "utf8") !== expectedIndex)
  fail("Índice público de comentários desatualizado. Use --write-index.");

const files = new Set();
const editorial = [];
for (const question of catalog) {
  const manifest = read(`../public/enem-original/questions/${question.id}.json`);
  if (
    manifest.version !== 1 ||
    manifest.questionId !== question.id ||
    manifest.questionNumber !== question.number ||
    (question.page !== undefined && manifest.pages[0]?.page !== question.page) ||
    new URL(manifest.source.url).origin !== "https://download.inep.gov.br" ||
    !/^[a-f0-9]{64}$/.test(manifest.source.sha256) ||
    manifest.pages.length < 1 ||
    manifest.pages.length > 8
  ) {
    fail(`Identidade ou fonte original inválida para ${question.id}.`);
  }
  for (const page of manifest.pages) {
    for (const [path, extension] of [
      [page.image, "webp"],
      [page.transcriptUrl, "txt"],
    ]) {
      if (
        typeof path !== "string" ||
        !path.startsWith("/enem-original/pages/") ||
        !path.endsWith("." + extension) ||
        !/^[/a-zA-Z0-9_.-]+$/.test(path) ||
        path.includes("..")
      ) {
        fail(`Caminho de arquivo original inválido para ${question.id}.`);
      }
      if (!files.has(path)) {
        const asset = new URL("../public" + path, import.meta.url);
        if (!existsSync(asset) || statSync(asset).size === 0) fail(`Arquivo ausente: ${path}`);
        files.add(path);
      }
    }
  }
  if (!Object.hasOwn(reasons, question.id)) {
    editorial.push({
      id: question.id,
      area: question.area,
      subject: question.subject ?? null,
      question: question.number,
      answer: "ABCDE"[question.answer],
      key: question.key,
      source: manifest.source.url,
      sourceSha256: manifest.source.sha256,
      pages: manifest.pages,
      language: manifest.language ?? null,
    });
  }
}
if (files.size !== coverage.uniquePages * 2) fail("Contagem de páginas originais divergente.");
if (values.queue)
  writeFileSync(values.queue, editorial.map((row) => JSON.stringify(row)).join("\n") + "\n");
console.log(
  JSON.stringify({
    questions: catalog.length,
    pages: files.size / 2,
    reviewedOptions: Object.keys(reasons).length,
    missingOptionReview: editorial.length,
  }),
);

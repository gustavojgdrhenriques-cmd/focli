import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const repo = resolve(process.argv[2] ?? ".");
const load = (file) => JSON.parse(readFileSync(resolve(repo, file), "utf8"));
const original = "public/enem-original";
const index = load("src/lib/enem/public-catalog.json");
const reasons = load("src/lib/enem/option-feedback-data.json");
const sourceBooklets = ["official-booklets.json", "archive-practice-booklets.json"].flatMap(
  (name) => load(`src/lib/enem/${name}`),
);
const official = new Map(
  sourceBooklets.flatMap((book) =>
    book.items.map((entry) => {
      const [number, , answer, language] = entry;
      const suffix = language === "Inglês" ? "-en" : language === "Espanhol" ? "-es" : "";
      return [`${book.id}-${number}${suffix}`, { answer, key: book.key, hash: book.examSha256 }];
    }),
  ),
);
const shardFiles = readdirSync(resolve(repo, original, "items")).filter((name) =>
  name.endsWith(".json"),
);
const shards = new Map(shardFiles.map((name) => [name, load(`${original}/items/${name}`)]));

const used = new Set();
let isolated = 0;
let crop = 0;
for (const item of index) {
  const manifest = load(`${original}/questions/${item.id}.json`);
  const expected = official.get(item.id);
  assert(expected, item.id);
  assert.equal(expected.answer, item.answer, item.id);
  assert.equal(expected.key, item.key, item.id);
  assert.equal(expected.hash, manifest.source.sha256, item.id);
  const dir = manifest.pages[0].image.split("/").at(-2);
  const key = `${dir}.json`;
  const shard = shards.get(key);
  assert.equal(shard?.sourceSha256, manifest.source.sha256, item.id);
  assert.equal(shard.version, 1);
  const text = shard.questions[item.id];
  for (const page of manifest.contextPages ?? []) {
    assert(
      Number.isInteger(page.page) && page.page > 0 && page.width > 0 && page.height > 0,
      item.id,
    );
    assert.equal(page.image.split("/").at(-2), dir, item.id);
    assert.equal(
      page.image.split("/").at(-1),
      `p${String(page.page).padStart(3, "0")}.webp`,
      item.id,
    );
    assert(existsSync(resolve(repo, "public" + page.image)), item.id);
  }
  assert(text, item.id);
  used.add(`${key}:${item.id}`);
  if (text.textStatus === "isolated") {
    assert(text.text.trim().length > 0 && text.text.length <= 24000, item.id);
    assert.equal(text.options.length, 5, item.id);
    const normalized = text.options.map((option) =>
      option.normalize("NFKC").replace(/\s+/g, " ").trim(),
    );
    assert.equal(new Set(normalized).size, 5, item.id);
    assert(
      text.options.every((option) => typeof option === "string" && option.trim()),
      item.id,
    );
    isolated++;
  } else {
    assert.equal(text.textStatus, "page-fallback", item.id);
    assert.equal(text.text, undefined, item.id);
  }
  for (const region of text.regions ?? []) {
    assert(
      manifest.pages.some((page) => page.page === region.page),
      item.id,
    );
    assert(region.x >= 0 && region.y >= 0 && region.width > 0 && region.height > 0, item.id);
    assert(region.x + region.width <= 1.00001 && region.y + region.height <= 1.00001, item.id);
  }
  if (text.textStatus === "isolated" && text.regions?.length) crop++;
  if (reasons[item.id]) {
    assert.equal(reasons[item.id].answerIndex, item.answer, item.id);
    assert.equal(new Set(reasons[item.id].reasons).size, 5, item.id);
  }
}
assert.equal(
  used.size,
  [...shards.values()].reduce((n, shard) => n + Object.keys(shard.questions).length, 0),
);
assert.equal(shards.size, sourceBooklets.length);

const supplemental = "public/enem-supplement/2017-yellow";
const extras = load(`${supplemental}/questions.json`).items;
const unique = new Set(index.map(({ id }) => id));
const areas = new Set();
let images = 0;
for (const item of extras) {
  assert(!unique.has(item.id), item.id);
  unique.add(item.id);
  areas.add(item.area);
  assert.equal(item.options.length, 5, item.id);
  assert.match(item.answer, /^[A-E]$/, item.id);
  assert.deepEqual(Object.keys(item.optionFeedback).sort(), [..."ABCDE"], item.id);
  assert.equal(new Set(Object.values(item.optionFeedback)).size, 5, item.id);
  assert.equal(item.source.license, "CC-BY-4.0", item.id);
  for (const url of [item.source.examUrl, item.source.keyUrl, item.source.licenseUrl]) {
    assert.equal(new URL(url).origin, "https://riep.inep.gov.br", item.id);
  }
  for (const image of item.images) {
    assert.match(image.path, /^images\/enem-[a-z0-9-]+\.webp$/, item.id);
    assert(existsSync(resolve(repo, supplemental, image.path)), item.id);
    images++;
  }
}
assert.equal(areas.size, 4);
console.log(
  JSON.stringify({
    uploadedItems: index.length,
    isolated,
    crop,
    pageFallback: index.length - isolated,
    reviewedAnswers: Object.keys(reasons).length,
    supplementalItems: extras.length,
    supplementalImages: images,
  }),
);

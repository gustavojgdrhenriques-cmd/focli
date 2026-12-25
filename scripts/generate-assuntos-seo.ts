import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import {
  buildAssuntoFaq,
  renderAssuntoMarkdownDocument,
  type AssuntoRelatedRef,
  type AssuntoTopicSeed,
} from "../src/lib/assuntos/render";
import type {
  RawAssuntoSubject,
  RawAssuntoTuple,
  RawAssuntosServerRecords,
} from "../src/lib/assuntos/types";
import { HUMANAS_CURRICULA } from "./assuntos-data/humanas";
import { LINGUAGENS_PART1 } from "./assuntos-data/linguagens-part1";
import { LINGUAGENS_PART2 } from "./assuntos-data/linguagens-part2";
import { MATEMATICA_CURRICULUM } from "./assuntos-data/matematica";
import { NATUREZA_CURRICULA } from "./assuntos-data/natureza";
import {
  ASSUNTOS_DATE,
  ASSUNTOS_SUBJECT_QUOTAS,
  slugify,
  type SubjectCurriculum,
} from "./assuntos-data/types";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT_DIR = join(ROOT, "src", "content", "assuntos");
const RECORDS_SERVER_PATH = join(ROOT, "src", "lib", "assuntos", "records.server.json");
const LLMS_TXT_PATH = join(ROOT, "public", "llms.txt");
const SITE_ORIGIN = "https://focli.com.br";

const ALL_CURRICULA: readonly SubjectCurriculum[] = [
  MATEMATICA_CURRICULUM,
  ...LINGUAGENS_PART1,
  ...LINGUAGENS_PART2,
  ...NATUREZA_CURRICULA,
  ...HUMANAS_CURRICULA,
];

type CollectedTopic = AssuntoTopicSeed & {
  globalIdx: number;
  subjectIdx: number;
  clusterIdx: number;
  subjectLocalIdx: number;
};

function buildLlmsTxt(subjects: readonly RawAssuntoSubject[], totalTopics: number): string {
  const subjectLines = subjects
    .map(
      (s) =>
        `- [${s.subject} no ENEM (${s.count} assuntos)](${SITE_ORIGIN}/assuntos/materia/${s.subjectSlug}): ${s.area}, ${s.day}º dia — ${s.summary}`,
    )
    .join("\n");

  return [
    "# Focli — Plataforma de estudos e questões do ENEM",
    "",
    `> A Focli reúne banco de questões do ENEM com gabarito na hora, cronograma de revisão e uma biblioteca aberta com ${totalTopics} guias de assuntos divididos nas 14 matérias oficiais do exame.`,
    "",
    "## Páginas principais",
    "",
    `- [Página inicial da Focli](${SITE_ORIGIN}/): Missão diária de questões do ENEM e acesso ao banco.`,
    `- [Biblioteca de ${totalTopics} assuntos do ENEM](${SITE_ORIGIN}/assuntos): Índice completo por área do conhecimento e matéria.`,
    `- [Materiais de estudo para o ENEM](${SITE_ORIGIN}/materiais): Guias práticos, provas anteriores do Inep e links recomendados.`,
    `- [Plano de estudos para o ENEM](${SITE_ORIGIN}/plano-de-estudos-enem): Como organizar metas semanais e revisões.`,
    `- [Guia de cronograma de estudos para o ENEM](${SITE_ORIGIN}/guia-cronograma-de-estudos-enem): Distribuição semanal por área e foco.`,
    `- [Guia do timer de estudo](${SITE_ORIGIN}/guia-timer-de-estudo): Como usar blocos cronometrados com revisão ativa.`,
    "",
    "## Guias editoriais da Focli",
    "",
    `- [Questões do ENEM com gabarito](${SITE_ORIGIN}/materiais/questoes-enem-com-gabarito)`,
    `- [Caderno de erros para o ENEM](${SITE_ORIGIN}/materiais/caderno-de-erros-enem)`,
    `- [Como estudar por questões para o ENEM](${SITE_ORIGIN}/materiais/como-estudar-por-questoes-enem)`,
    `- [Melhor site de questões ENEM](${SITE_ORIGIN}/materiais/melhor-site-questoes-enem)`,
    "",
    `## Assuntos do ENEM por matéria (${totalTopics} guias em 14 matérias)`,
    "",
    subjectLines,
    "",
    "## Sitemap",
    "",
    `- [Sitemap XML completo](${SITE_ORIGIN}/sitemap.xml)`,
    "",
  ].join("\n");
}

function collectDataset(): {
  subjects: RawAssuntoSubject[];
  topics: CollectedTopic[];
  relatedMap: Map<number, [number, number, number, number]>;
} {
  const seenSubjects = new Set<string>();
  const seenSlugs = new Set<string>();
  const subjects: RawAssuntoSubject[] = [];
  const allTopics: CollectedTopic[] = [];
  const relatedMap = new Map<number, [number, number, number, number]>();

  ALL_CURRICULA.forEach((curriculum, subjectIdx) => {
    if (seenSubjects.has(curriculum.subject)) {
      throw new Error(`Duplicate subject curriculum: ${curriculum.subject}`);
    }
    seenSubjects.add(curriculum.subject);

    const expectedQuota = ASSUNTOS_SUBJECT_QUOTAS[curriculum.subject];
    const subjectTopics: CollectedTopic[] = [];

    curriculum.clusters.forEach((cluster, clusterIdx) => {
      for (const [name, focus, keyRule, trap] of cluster.topics) {
        const slug = slugify(name);
        if (!slug || slug === "materia") {
          throw new Error(`Invalid slug "${slug}" for topic "${name}"`);
        }
        if (seenSlugs.has(slug)) {
          throw new Error(`Duplicate slug "${slug}" on "${name}" (${curriculum.subject})`);
        }
        seenSlugs.add(slug);

        const collected: CollectedTopic = {
          globalIdx: allTopics.length,
          subjectIdx,
          clusterIdx,
          subjectLocalIdx: subjectTopics.length,
          slug,
          name,
          subject: curriculum.subject,
          subjectSlug: curriculum.subjectSlug,
          area: curriculum.area,
          day: curriculum.day,
          eixo: cluster.eixo,
          competency: cluster.competency,
          enemPattern: cluster.enemPattern,
          focus,
          keyRule,
          trap,
        };
        subjectTopics.push(collected);
        allTopics.push(collected);
      }
    });

    if (subjectTopics.length !== expectedQuota) {
      throw new Error(
        `Subject "${curriculum.subject}" has ${subjectTopics.length} topics, expected ${expectedQuota}`,
      );
    }

    subjects.push({
      area: curriculum.area,
      subject: curriculum.subject,
      subjectSlug: curriculum.subjectSlug,
      day: curriculum.day,
      summary: curriculum.summary,
      count: subjectTopics.length,
      clusters: curriculum.clusters.map((cluster) => ({
        eixo: cluster.eixo,
        competency: cluster.competency,
        enemPattern: cluster.enemPattern,
      })),
    });

    // Pick 4 topically close siblings within the same subject (prefer same cluster first, then nearest index)
    for (const current of subjectTopics) {
      const candidates = subjectTopics
        .filter((other) => other.globalIdx !== current.globalIdx)
        .sort((a, b) => {
          const sameA = a.clusterIdx === current.clusterIdx ? 0 : 1;
          const sameB = b.clusterIdx === current.clusterIdx ? 0 : 1;
          if (sameA !== sameB) return sameA - sameB;
          const distA = Math.abs(a.subjectLocalIdx - current.subjectLocalIdx);
          const distB = Math.abs(b.subjectLocalIdx - current.subjectLocalIdx);
          if (distA !== distB) return distA - distB;
          return a.subjectLocalIdx - b.subjectLocalIdx;
        })
        .slice(0, 4)
        .map((item) => item.globalIdx);

      if (candidates.length !== 4) {
        throw new Error(`Could not pick 4 related topics for ${current.slug}`);
      }
      relatedMap.set(current.globalIdx, [
        candidates[0]!,
        candidates[1]!,
        candidates[2]!,
        candidates[3]!,
      ]);
    }
  });

  const expectedSubjects = Object.keys(ASSUNTOS_SUBJECT_QUOTAS);
  if (subjects.length !== expectedSubjects.length) {
    throw new Error(`Expected ${expectedSubjects.length} subjects, found ${subjects.length}`);
  }
  if (allTopics.length !== 1000) {
    throw new Error(`Expected 1000 total topics, found ${allTopics.length}`);
  }

  return { subjects, topics: allTopics, relatedMap };
}

function listExistingMarkdownFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listExistingMarkdownFiles(full));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      results.push(full);
    }
  }
  return results.sort();
}

function main() {
  const checkOnly = process.argv.includes("--check");
  const { subjects, topics, relatedMap } = collectDataset();
  const dates = { datePublished: ASSUNTOS_DATE, dateModified: ASSUNTOS_DATE };

  const expectedFiles = new Map<string, string>();
  const topicTuples: RawAssuntoTuple[] = [];

  for (const topic of topics) {
    const relIndices = relatedMap.get(topic.globalIdx);
    if (!relIndices) throw new Error(`Missing related indices for ${topic.slug}`);

    const relatedRefs: AssuntoRelatedRef[] = relIndices.map((idx) => {
      const sibling = topics[idx];
      if (!sibling) throw new Error(`Missing sibling at ${idx}`);
      return { slug: sibling.slug, name: sibling.name, eixo: sibling.eixo };
    });

    const faq = buildAssuntoFaq(topic);
    for (const [q, a] of faq) {
      if (/[<>]/.test(q) || /[<>]/.test(a)) {
        throw new Error(`FAQ contains forbidden angle brackets on ${topic.slug}: ${q}`);
      }
    }

    const filePath = join(CONTENT_DIR, topic.subjectSlug, `${topic.slug}.md`);
    const markdown = renderAssuntoMarkdownDocument(topic, relatedRefs, dates);
    expectedFiles.set(filePath, markdown);

    topicTuples.push([
      topic.slug,
      topic.name,
      topic.subjectIdx,
      topic.clusterIdx,
      topic.focus,
      topic.keyRule,
      topic.trap,
      relIndices,
    ]);
  }

  const serverRecords: RawAssuntosServerRecords = {
    datePublished: ASSUNTOS_DATE,
    dateModified: ASSUNTOS_DATE,
    subjects,
    topics: topicTuples,
  };

  const recordsJson = `${JSON.stringify(serverRecords)}\n`;
  const llmsTxt = buildLlmsTxt(subjects, topics.length);

  expectedFiles.set(RECORDS_SERVER_PATH, recordsJson);
  expectedFiles.set(LLMS_TXT_PATH, llmsTxt);

  if (checkOnly) {
    const errors: string[] = [];
    const existingMd = new Set(listExistingMarkdownFiles(CONTENT_DIR));
    for (const mdPath of existingMd) {
      if (!expectedFiles.has(mdPath)) {
        errors.push(`Stale markdown file: ${relative(ROOT, mdPath)}`);
      }
    }
    for (const [filePath, expected] of expectedFiles.entries()) {
      if (!existsSync(filePath)) {
        errors.push(`Missing file: ${relative(ROOT, filePath)}`);
        continue;
      }
      const actual = readFileSync(filePath, "utf8");
      if (actual !== expected) {
        errors.push(`Out-of-date file: ${relative(ROOT, filePath)}`);
      }
    }
    if (errors.length > 0) {
      console.error(`SEO assuntos check failed (${errors.length} issue(s)):`);
      for (const err of errors.slice(0, 20)) console.error(`  - ${err}`);
      if (errors.length > 20) console.error(`  ... and ${errors.length - 20} more`);
      process.exit(1);
    }
    console.log(
      `OK: ${topics.length} markdown files across ${subjects.length} subjects + records.server.json + public/llms.txt are up to date.`,
    );
    return;
  }

  for (const existing of listExistingMarkdownFiles(CONTENT_DIR)) {
    if (!expectedFiles.has(existing)) {
      rmSync(existing);
    }
  }

  for (const [filePath, content] of expectedFiles.entries()) {
    mkdirSync(dirname(filePath), { recursive: true });
    writeFileSync(filePath, content, "utf8");
  }

  const recordsBytes = Buffer.byteLength(recordsJson, "utf8");
  const recordsGzip = gzipSync(recordsJson).byteLength;

  console.log(
    `Generated ${topics.length} markdown files across ${subjects.length} subjects in src/content/assuntos/`,
  );
  console.log(
    `  records.server.json: ${(recordsBytes / 1024).toFixed(1)} kB raw / ${(recordsGzip / 1024).toFixed(1)} kB gzip`,
  );
  console.log(`  public/llms.txt    : ${Buffer.byteLength(llmsTxt, "utf8")} bytes`);
}

main();

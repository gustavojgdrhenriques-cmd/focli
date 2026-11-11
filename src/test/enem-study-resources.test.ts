import { expect, it } from "vitest";
import { AREAS, QUESTIONS_BY_ID, SUBJECTS } from "@/lib/enem/catalog";
import { relatedPractice } from "@/lib/enem/related-practice";
import { filterStudyMaterials, STUDY_MATERIALS, STUDY_TIPS } from "@/lib/enem/study-materials";

it("offers HTTPS study resources for each ENEM subject and filters by subject and accent-insensitive search", () => {
  for (const area of AREAS) {
    expect(STUDY_TIPS.filter((tip) => tip.area === area)).toHaveLength(1);
    for (const subject of SUBJECTS[area]) {
      const resources = filterStudyMaterials({ area, subject, query: "" });
      expect(resources.length, subject).toBeGreaterThan(0);
      for (const resource of resources) expect(new URL(resource.url).protocol).toBe("https:");
    }
  }
  expect(new Set(STUDY_MATERIALS.map((resource) => resource.url)).size).toBe(
    STUDY_MATERIALS.length,
  );
  const chemistry = filterStudyMaterials({
    area: "Ciências da Natureza",
    subject: "Química",
    query: "quimica",
  });
  expect(chemistry.length).toBeGreaterThan(0);
  expect(chemistry.every((resource) => resource.subject === "Química")).toBe(true);
  expect(
    filterStudyMaterials({ area: "Linguagens", subject: "Português", query: "quimica" }),
  ).toEqual([]);
});

it("offers page-level source exercises and answer links for every ENEM subject", () => {
  for (const area of AREAS) {
    for (const subject of SUBJECTS[area]) {
      const exercises = filterStudyMaterials({ area, subject, query: "questao externa" });
      expect(exercises.length, subject).toBeGreaterThan(0);
      for (const exercise of exercises) {
        expect(new URL(exercise.url).hash, exercise.title).toMatch(/^#page=\d+$/);
        expect(exercise.answerUrl, exercise.title).toMatch(/^https:\/\//);
      }
    }
  }
  const history = QUESTIONS_BY_ID.get("2024-regular-d1-cd4-46");
  if (!history) throw new Error("Expected reference question");
  const social = { ...history, subject: "Sociologia", title: "Movimentos sociais" };
  const related = relatedPractice(social);
  expect(related.external.map(({ item }) => item.subject)).toEqual(["Sociologia", "Sociologia"]);
  expect(related.external[0]?.item.id).toBe("fgv-sead-ap-2022-sociologia-q59");
  expect(related.external[0]?.item.answerUrl).toContain(
    "seadap2022_gabarito_definitivo.pdf#page=19",
  );
});

it("recommends different ENEM questions and chooses relevant concurso and preparation sources", () => {
  const math = QUESTIONS_BY_ID.get("2024-regular-d2-cd7-140");
  const english = QUESTIONS_BY_ID.get("2022-digital-d1-cd1-en-4-en");
  if (!math || !english) throw new Error("Expected reference questions");

  const related = relatedPractice(math);
  expect(related.questions).toHaveLength(3);
  expect(
    related.questions.every(
      ({ candidate }) => candidate.id !== math.id && candidate.area === math.area,
    ),
  ).toBe(true);
  expect(related.external.map(({ item }) => item.id)).toEqual([
    "fgv-ibge-recenseador-2022-q12",
    "objetivo-enem-aberto-2025-dia2-q144",
  ]);
  expect(relatedPractice(english).external).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        item: expect.objectContaining({ provider: "SAS Educação", kind: "lista" }),
      }),
    ]),
  );
});

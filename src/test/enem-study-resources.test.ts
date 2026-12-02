import { expect, it } from "vitest";
import { AREAS, SUBJECTS } from "@/lib/enem/catalog";
import { QUESTIONS, QUESTIONS_BY_ID } from "@/lib/enem/catalog.server";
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

it("recommends different ENEM questions and chooses relevant concurso and preparation sources", () => {
  const math = QUESTIONS_BY_ID.get("2024-regular-d2-cd7-140");
  const english = QUESTIONS_BY_ID.get("2022-digital-d1-cd1-en-4-en");
  if (!math || !english) throw new Error("Expected reference questions");

  const related = relatedPractice(math!, QUESTIONS);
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
  expect(relatedPractice(english!, QUESTIONS).external).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        item: expect.objectContaining({ provider: "SAS Educação", kind: "lista" }),
      }),
    ]),
  );
});

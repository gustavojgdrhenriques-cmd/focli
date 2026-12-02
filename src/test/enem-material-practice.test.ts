import { expect, it } from "vitest";
import { readBankView } from "@/lib/enem/bank-view";
import { filterQuestions } from "@/lib/enem/catalog.server";
import {
  buildStudyMaterialPractice,
  createStudyPracticeView,
} from "@/lib/enem/study-material-practice";

const STUDY_MATERIAL_PRACTICE = buildStudyMaterialPractice(
  (filters) => filterQuestions(filters).length,
);
import { STUDY_MATERIALS } from "@/lib/enem/study-materials";

it("opens nonempty practice from every material and labels subject fallback clearly", () => {
  for (const material of STUDY_MATERIALS) {
    const practice = STUDY_MATERIAL_PRACTICE.get(material.url);
    if (!practice) throw new Error("Missing practice link for " + material.title);
    expect(readBankView(practice.view)).toEqual(practice.view);
    const { filters } = practice.view;
    const questions = filterQuestions(filters);
    expect(practice.area).toBe(material.area);
    expect(filters.subject).toBe(material.subject);
    expect(questions.length, material.title).toBeGreaterThan(0);
    expect(questions.every((question) => question.subject === material.subject)).toBe(true);
    if (material.topic === "Reações químicas") {
      expect(practice.label).toBe("Praticar assunto");
      expect(
        questions.some((question) => question.id === "2024-regular-d2-cd7-92" && question.prompt),
      ).toBe(true);
    }
    if (material.subject === "Inglês") {
      expect(practice.label).toBe("Praticar a matéria");
      expect(filters.query).toBe("");
    }
  }
  expect(createStudyPracticeView("Linguagens", "Inglês").filters.subject).toBe("Inglês");
  expect(createStudyPracticeView("Matemática", "Inglês").filters.subject).toBe("");
});

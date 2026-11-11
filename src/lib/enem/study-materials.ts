import externalPractice from "./related-external.json";
import data from "./study-materials.json";

const externalFormats: Record<string, string> = {
  concurso: "Questão externa · Concurso",
  lista: "Questão externa · Lista de revisão",
  simulado: "Questão externa · Simulado",
};

type StudyMaterial = (typeof data.materials)[number] & { answerUrl?: string };

export const STUDY_MATERIALS: readonly StudyMaterial[] = [
  ...data.materials,
  ...externalPractice.map((item) => ({ ...item, format: externalFormats[item.kind]! })),
];
export const STUDY_TIPS = data.tips;

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function filterStudyMaterials({
  area,
  subject,
  query,
}: {
  area?: string | undefined;
  subject?: string | undefined;
  query: string;
}) {
  const term = normalize(query);
  return STUDY_MATERIALS.filter(
    (item) =>
      (!area || item.area === area) &&
      (!subject || item.subject === subject) &&
      (!term ||
        normalize(
          [item.title, item.topic, item.subject, item.provider, item.description, item.format].join(
            " ",
          ),
        ).includes(term)),
  );
}

import data from "./study-materials.json";

export const STUDY_MATERIALS = data.materials;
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
          [item.title, item.topic, item.subject, item.provider, item.description].join(" "),
        ).includes(term)),
  );
}

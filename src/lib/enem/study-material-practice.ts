import { createBankView, type BankView } from "./bank-view";
import { AREAS, SUBJECTS, type Area, type Filters } from "./catalog";
import { STUDY_MATERIALS } from "./study-materials";

// Bank searches are literal. These phrases match relevant topics in the current question catalog.
const ALIASES: Record<string, readonly [query: string, broader?: true]> = {
  Estatística: ["mediana"],
  "Função afim": ["reta de tendência"],
  "Geometria espacial": ["cone"],
  "Coesão textual": ["coesão"],
  "Arte moderna brasileira": ["pintura e influências europeias", true],
  "Cultura corporal e saúde": ["atividade física"],
  "Leis de Newton": ["atrito"],
  "Reações químicas": ["semirreações"],
  Ecologia: ["sucessão ecológica"],
  Genética: ["heredograma"],
  "Escravidão e abolição": ["abolicionismo"],
  Urbanização: ["adaptação climática urbana", true],
  "Ética e política": ["soberania popular"],
  "Desigualdade social": ["interseccionalidade"],
};

export function createStudyPracticeView(area?: Area, subject?: string) {
  const view = createBankView(area);
  const subjects = area ? SUBJECTS[area] : Object.values(SUBJECTS).flat();
  if (subject && subjects.includes(subject)) view.filters.subject = subject;
  return view;
}

type MaterialPractice = {
  area: Area | undefined;
  view: BankView;
  label: "Praticar assunto" | "Praticar tema relacionado" | "Praticar a matéria";
};

export function buildStudyMaterialPractice(matchCount: (filters: Filters) => number) {
  return new Map<string, MaterialPractice>(
    STUDY_MATERIALS.map((material) => {
      const area = AREAS.find((value) => value === material.area);
      const view = createStudyPracticeView(area, material.subject);
      const [query, broader] = ALIASES[material.topic] ?? [material.topic];
      const filtered = { ...view.filters, query };
      if (matchCount(filtered) > 0) {
        return [
          material.url,
          {
            area,
            view: { ...view, filters: filtered },
            label: broader ? "Praticar tema relacionado" : "Praticar assunto",
          },
        ] as const;
      }
      return [material.url, { area, view, label: "Praticar a matéria" }] as const;
    }),
  );
}

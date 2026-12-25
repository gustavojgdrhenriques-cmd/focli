import artesBody from "@/content/assuntos/artes/arte-moderna-brasileira-e-antropofagia.md?raw";
import biologiaBody from "@/content/assuntos/biologia/ecologia-cadeias-alimentares-e-fluxo-de-energia.md?raw";
import edFisicaBody from "@/content/assuntos/educacao-fisica/cultura-corporal-saude-e-padroes-esteticos.md?raw";
import espanholBody from "@/content/assuntos/espanhol/heterossemanticos-e-falsos-cognatos.md?raw";
import filosofiaBody from "@/content/assuntos/filosofia/contratualismo-hobbes-locke-e-rousseau.md?raw";
import fisicaBody from "@/content/assuntos/fisica/circuitos-eletricos-e-consumo-em-kwh.md?raw";
import geografiaBody from "@/content/assuntos/geografia/urbanizacao-brasileira-e-metropolizacao.md?raw";
import historiaBody from "@/content/assuntos/historia/era-vargas-trabalho-e-estado-novo.md?raw";
import inglesBody from "@/content/assuntos/ingles/estrategias-de-leitura-skimming-e-scanning.md?raw";
import literaturaBody from "@/content/assuntos/literatura/modernismo-brasileiro-primeira-e-segunda-geracao.md?raw";
import matematicaBody from "@/content/assuntos/matematica/porcentagem-e-fatores-multiplicativos.md?raw";
import portuguesBody from "@/content/assuntos/portugues/variacao-linguistica-e-adequacao.md?raw";
import quimicaBody from "@/content/assuntos/quimica/estequiometria-pureza-e-rendimento.md?raw";
import sociologiaBody from "@/content/assuntos/sociologia/industria-cultural-e-meios-de-comunicacao.md?raw";
import type { Area } from "@/lib/enem/catalog";
import type {
  AssuntoHubData,
  AssuntoPageData,
  AssuntoSubjectPageData,
  AssuntoSubjectSlug,
  AssuntoSubjectSummary,
  AssuntoTopicSummary,
} from "./types";

const DATE_PUBLISHED = "2026-12-25";
const DATE_MODIFIED = "2026-12-25";
const PAGE_SIZE = 24;

type CuratedAssuntoEntry = {
  slug: string;
  name: string;
  title: string;
  description: string;
  h1: string;
  area: Area;
  subject: string;
  subjectSlug: AssuntoSubjectSlug;
  day: 1 | 2;
  subjectSummary: string;
  eixo: string;
  competency: string;
  enemPattern: string;
  body: string;
};

const CURATED_ENTRIES: readonly CuratedAssuntoEntry[] = [
  {
    slug: "porcentagem-e-fatores-multiplicativos",
    name: "Porcentagem e fatores multiplicativos",
    title: "Porcentagem e fatores multiplicativos no ENEM | Focli",
    description:
      "Aprenda a resolver aumentos, descontos sucessivos e porcentagem inversa no ENEM com fatores multiplicativos e exemplo passo a passo.",
    h1: "Porcentagem e fatores multiplicativos no ENEM",
    area: "Matemática",
    subject: "Matemática",
    subjectSlug: "matematica",
    day: 2,
    subjectSummary:
      "Guias revisados de Matemática e suas Tecnologias com exemplos resolvidos e estratégias de leitura para o 2º dia.",
    eixo: "Aritmética, Razão e Proporcionalidade",
    competency: "Competência 1 e 3 · Números, grandezas e proporcionalidade",
    enemPattern:
      "Problemas cotidianos de orçamento, descontos sucessivos, tabelas financeiras e comparações relativas.",
    body: matematicaBody,
  },
  {
    slug: "variacao-linguistica-e-adequacao",
    name: "Variação linguística e adequação",
    title: "Variação linguística e adequação no ENEM | Focli",
    description:
      "Entenda os tipos de variação linguística, adequação ao contexto e combate ao preconceito linguístico nas questões de Português do ENEM.",
    h1: "Variação linguística e adequação no ENEM",
    area: "Linguagens",
    subject: "Português",
    subjectSlug: "portugues",
    day: 1,
    subjectSummary:
      "Guias revisados de Língua Portuguesa focados em leitura crítica, variação linguística, gêneros textuais e coesão.",
    eixo: "Variação Linguística e Usos Sociais da Língua",
    competency: "Competência 8 · Diversidade linguística e adequação comunicativa",
    enemPattern:
      "Crônicas, letras de música, tirinhas e textos literários que contrastam norma-padrão e variedades regionais ou sociais.",
    body: portuguesBody,
  },
  {
    slug: "modernismo-brasileiro-primeira-e-segunda-geracao",
    name: "Modernismo brasileiro: primeira e segunda gerações",
    title: "Modernismo brasileiro: 1ª e 2ª gerações no ENEM | Focli",
    description:
      "Compare a ruptura formal de 1922 e o aprofundamento existencial e regionalista de 1930 nas questões de Literatura do ENEM.",
    h1: "Modernismo brasileiro: primeira e segunda gerações no ENEM",
    area: "Linguagens",
    subject: "Literatura",
    subjectSlug: "literatura",
    day: 1,
    subjectSummary:
      "Guias revisados de Literatura brasileira e teoria literária voltados à leitura de poemas e narrativas no ENEM.",
    eixo: "Modernismo Brasileiro (1922–1945)",
    competency: "Competência 5 · Texto literário, contexto histórico e estética",
    enemPattern:
      "Poemas de Oswald, Mário, Bandeira e Drummond e trechos da prosa social de 1930 analisados a partir do texto-base.",
    body: literaturaBody,
  },
  {
    slug: "arte-moderna-brasileira-e-antropofagia",
    name: "Arte moderna brasileira e antropofagia",
    title: "Arte moderna brasileira e antropofagia no ENEM | Focli",
    description:
      "Entenda Anita Malfatti, Tarsila do Amaral, Portinari e o conceito de antropofagia visual nas questões de Artes do ENEM.",
    h1: "Arte moderna brasileira e antropofagia no ENEM",
    area: "Linguagens",
    subject: "Artes",
    subjectSlug: "artes",
    day: 1,
    subjectSummary:
      "Guias revisados de Artes visuais, música, teatro e patrimônio cultural para interpretação de obras no 1º dia.",
    eixo: "Vanguardas e Arte Moderna no Brasil",
    competency: "Competência 4 · Expressões artísticas e diálogo cultural",
    enemPattern:
      "Análise de pinturas, legendas e textos críticos relacionando ruptura estética, identidade e temas sociais.",
    body: artesBody,
  },
  {
    slug: "cultura-corporal-saude-e-padroes-esteticos",
    name: "Cultura corporal, saúde coletiva e padrões estéticos",
    title: "Cultura corporal, saúde e padrões estéticos no ENEM | Focli",
    description:
      "Revise cultura corporal de movimento, saúde coletiva e crítica aos padrões estéticos midiáticos nas questões de Educação Física do ENEM.",
    h1: "Cultura corporal, saúde coletiva e padrões estéticos no ENEM",
    area: "Linguagens",
    subject: "Educação Física",
    subjectSlug: "educacao-fisica",
    day: 1,
    subjectSummary:
      "Guias revisados de Educação Física sobre cultura corporal, inclusão, saúde coletiva e mídia esportiva.",
    eixo: "Cultura Corporal, Saúde e Contemporaneidade",
    competency: "Competência 3 · Linguagem corporal, saúde e autonomia",
    enemPattern:
      "Reportagens e textos de divulgação que relacionam sedentarismo, lazer público, corpolatria e inclusão.",
    body: edFisicaBody,
  },
  {
    slug: "estrategias-de-leitura-skimming-e-scanning",
    name: "Estratégias de leitura em Inglês: skimming e scanning",
    title: "Skimming, scanning e inferência em Inglês no ENEM | Focli",
    description:
      "Veja como ler textos autênticos em Inglês no ENEM usando skimming, scanning, conectores lógicos e checagem de falsos cognatos.",
    h1: "Estratégias de leitura em Inglês no ENEM: skimming, scanning e inferência",
    area: "Linguagens",
    subject: "Inglês",
    subjectSlug: "ingles",
    day: 1,
    subjectSummary:
      "Guias revisados de Língua Inglesa com técnicas de leitura instrumental, conectores e gêneros autênticos.",
    eixo: "Leitura Instrumental e Gêneros em Língua Inglesa",
    competency: "Competência 2 · Compreensão de textos em língua estrangeira moderna",
    enemPattern:
      "Notícias, tirinhas, campanhas, poemas e letras de música avaliados por compreensão global e inferência.",
    body: inglesBody,
  },
  {
    slug: "heterossemanticos-e-falsos-cognatos",
    name: "Heterossemânticos e falsos cognatos em Espanhol",
    title: "Heterossemânticos e falsos cognatos em Espanhol | Focli",
    description:
      "Evite armadilhas de falsos cognatos em Espanhol no ENEM com tabela comparativa, exemplos reais e método de leitura contextual.",
    h1: "Heterossemânticos e falsos cognatos em Espanhol no ENEM",
    area: "Linguagens",
    subject: "Espanhol",
    subjectSlug: "espanhol",
    day: 1,
    subjectSummary:
      "Guias revisados de Língua Espanhola sobre falsos cognatos, variação hispano-americana e leitura crítica.",
    eixo: "Léxico, Semântica e Leitura em Língua Espanhola",
    competency: "Competência 2 · Interpretação de gêneros e diversidade hispânica",
    enemPattern:
      "Crônicas, reportagens e tirinhas hispano-americanas em que um falso cognato define a interpretação do trecho.",
    body: espanholBody,
  },
  {
    slug: "ecologia-cadeias-alimentares-e-fluxo-de-energia",
    name: "Cadeias alimentares, fluxo de energia e magnificação trófica",
    title: "Ecologia: cadeias alimentares e energia no ENEM | Focli",
    description:
      "Entenda fluxo unidirecional de energia, pirâmides ecológicas, decompositores e magnificação trófica nas questões de Biologia do ENEM.",
    h1: "Ecologia no ENEM: cadeias alimentares, fluxo de energia e magnificação trófica",
    area: "Ciências da Natureza",
    subject: "Biologia",
    subjectSlug: "biologia",
    day: 2,
    subjectSummary:
      "Guias revisados de Biologia focados nos temas mais recorrentes do 2º dia, começando por Ecologia.",
    eixo: "Ecologia e Dinâmica de Ecossistemas",
    competency: "Competência 1 e 4 · Ecossistemas, fluxos de matéria e impactos ambientais",
    enemPattern:
      "Teias aquáticas e terrestres, impactos de poluentes persistentes, controle biológico e eficiência alimentar.",
    body: biologiaBody,
  },
  {
    slug: "circuitos-eletricos-e-consumo-em-kwh",
    name: "Circuitos elétricos e consumo em kWh",
    title: "Circuitos elétricos e consumo em kWh no ENEM | Focli",
    description:
      "Revise Lei de Ohm, potência elétrica, associação em paralelo e cálculo de conta de energia em kWh com exemplo resolvido para o ENEM.",
    h1: "Circuitos elétricos e consumo em kWh no ENEM",
    area: "Ciências da Natureza",
    subject: "Física",
    subjectSlug: "fisica",
    day: 2,
    subjectSummary:
      "Guias revisados de Física com foco em eletrodinâmica cotidiana, unidades do SI e interpretação de fenômenos.",
    eixo: "Eletrodinâmica e Energia Elétrica Cotidiana",
    competency: "Competência 2 e 6 · Tecnologias elétricas, potência e consumo energético",
    enemPattern:
      "Chuveiros elétricos, disjuntores, circuitos residenciais em paralelo e contas mensais de luz em kWh.",
    body: fisicaBody,
  },
  {
    slug: "estequiometria-pureza-e-rendimento",
    name: "Estequiometria: pureza, rendimento e limitante",
    title: "Estequiometria: pureza e rendimento no ENEM | Focli",
    description:
      "Domine estequiometria com pureza, rendimento e reagente limitante no ENEM por meio de passo a passo claro e exemplo resolvido.",
    h1: "Estequiometria no ENEM: pureza, rendimento e reagente limitante",
    area: "Ciências da Natureza",
    subject: "Química",
    subjectSlug: "quimica",
    day: 2,
    subjectSummary:
      "Guias revisados de Química com cálculos contextualizados em processos industriais, ambientais e cotidianos.",
    eixo: "Cálculos Químicos e Estequiometria",
    competency: "Competência 7 · Transformações químicas e relações quantitativas",
    enemPattern:
      "Processos industriais, tratamento de água, combustão e correção de solo exigindo balanceamento, pureza e rendimento.",
    body: quimicaBody,
  },
  {
    slug: "era-vargas-trabalho-e-estado-novo",
    name: "Era Vargas: leis trabalhistas, propaganda e Estado Novo",
    title: "Era Vargas: CLT, DIP e Estado Novo no ENEM | Focli",
    description:
      "Revise as fases da Era Vargas (1930–1945), a criação da CLT, a censura e propaganda do DIP e como fontes do período caem no ENEM.",
    h1: "Era Vargas no ENEM: leis trabalhistas, propaganda e Estado Novo",
    area: "Ciências Humanas",
    subject: "História",
    subjectSlug: "historia",
    day: 1,
    subjectSummary:
      "Guias revisados de História do Brasil e Geral orientados à análise de documentos, cartazes e processos políticos.",
    eixo: "Brasil Republicano e Era Vargas (1930–1945)",
    competency: "Competência 3 e 4 · Instituições políticas, trabalho e cidadania",
    enemPattern:
      "Fontes de imprensa, propaganda estatal, discursos trabalhistas e tensões entre direitos sociais e autoritarismo.",
    body: historiaBody,
  },
  {
    slug: "urbanizacao-brasileira-e-metropolizacao",
    name: "Urbanização brasileira e metropolização",
    title: "Urbanização brasileira e metropolização no ENEM | Focli",
    description:
      "Entenda êxodo rural, conurbação, segregação socioespacial, gentrificação e crescimento das cidades médias na Geografia do ENEM.",
    h1: "Urbanização brasileira e metropolização no ENEM",
    area: "Ciências Humanas",
    subject: "Geografia",
    subjectSlug: "geografia",
    day: 1,
    subjectSummary:
      "Guias revisados de Geografia Humana e Física com leitura crítica de processos territoriais e ambientais.",
    eixo: "Geografia Urbana e Rede de Cidades",
    competency: "Competência 2 e 6 · Transformações espaciais, metrópoles e ambiente urbano",
    enemPattern:
      "Mapas, gráficos demográficos e textos sobre periferização, enchentes urbanas, gentrificação e desconcentração industrial.",
    body: geografiaBody,
  },
  {
    slug: "contratualismo-hobbes-locke-e-rousseau",
    name: "Contratualismo: Hobbes, Locke e Rousseau",
    title: "Contratualismo: Hobbes, Locke e Rousseau no ENEM | Focli",
    description:
      "Compare estado de natureza, contrato social e limites do governo em Hobbes, Locke e Rousseau para acertar Filosofia no ENEM.",
    h1: "Contratualismo no ENEM: Hobbes, Locke e Rousseau",
    area: "Ciências Humanas",
    subject: "Filosofia",
    subjectSlug: "filosofia",
    day: 1,
    subjectSummary:
      "Guias revisados de Filosofia política, ética e teoria do conhecimento com foco na leitura de fragmentos filosóficos.",
    eixo: "Filosofia Política Moderna e Teoria do Estado",
    competency: "Competência 3 e 5 · Fundamentos do Estado, direitos e participação política",
    enemPattern:
      "Trechos de Leviatã, Segundo Tratado sobre o Governo e Do Contrato Social contrastando legitimidade e liberdade.",
    body: filosofiaBody,
  },
  {
    slug: "industria-cultural-e-meios-de-comunicacao",
    name: "Indústria cultural e meios de comunicação",
    title: "Indústria cultural e mídia no ENEM | Focli",
    description:
      "Entenda o conceito de indústria cultural de Adorno e Horkheimer, a reprodutibilidade técnica em Benjamin e a mídia nas questões do ENEM.",
    h1: "Indústria cultural e meios de comunicação no ENEM",
    area: "Ciências Humanas",
    subject: "Sociologia",
    subjectSlug: "sociologia",
    day: 1,
    subjectSummary:
      "Guias revisados de Sociologia sobre cultura, mídia, cidadania, trabalho e desigualdade no mundo contemporâneo.",
    eixo: "Cultura, Mídia e Teoria Crítica",
    competency: "Competência 1 e 5 · Produção cultural, consumo e meios de comunicação",
    enemPattern:
      "Textos da Escola de Frankfurt dialogando com entretenimento de massa, publicidade e algoritmos digitais.",
    body: sociologiaBody,
  },
];

function extractFaqFromMarkdown(body: string): [string, string][] {
  const normalized = body.replace(/\r\n/g, "\n");
  const faqHeading = normalized.indexOf("\n## Perguntas frequentes");
  if (faqHeading === -1) return [];
  const section = normalized.slice(faqHeading);
  const faq: [string, string][] = [];
  const pattern = /### (.+)\n\n([^\n]+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(section)) !== null) {
    const q = match[1]?.trim();
    const a = match[2]?.trim();
    if (q && a) faq.push([q, a]);
  }
  return faq;
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

const SUBJECT_SUMMARIES: readonly AssuntoSubjectSummary[] = CURATED_ENTRIES.map((entry) => ({
  area: entry.area,
  subject: entry.subject,
  subjectSlug: entry.subjectSlug,
  day: entry.day,
  summary: entry.subjectSummary,
  count: 1,
}));

function toTopicSummary(entry: CuratedAssuntoEntry): AssuntoTopicSummary {
  return {
    slug: entry.slug,
    name: entry.name,
    subject: entry.subject,
    subjectSlug: entry.subjectSlug,
    area: entry.area,
    day: entry.day,
    eixo: entry.eixo,
    description: entry.description,
  };
}

export function loadAssuntosHub(filters?: {
  area?: Area | undefined;
  materia?: string | undefined;
  q?: string | undefined;
  pagina?: number | undefined;
}): AssuntoHubData {
  const area = filters?.area;
  const materia = filters?.materia;
  const qNorm = filters?.q ? normalizeSearch(filters.q) : "";

  const matched = CURATED_ENTRIES.filter((entry) => {
    if (area && entry.area !== area) return false;
    if (materia && entry.subjectSlug !== materia) return false;
    if (qNorm) {
      const haystack = normalizeSearch(
        `${entry.name} ${entry.subject} ${entry.eixo} ${entry.description}`,
      );
      if (!haystack.includes(qNorm)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const requestedPage = filters?.pagina ?? 1;
  const page = Math.min(Math.max(1, Math.trunc(requestedPage)), totalPages);
  const start = (page - 1) * PAGE_SIZE;

  return {
    datePublished: DATE_PUBLISHED,
    dateModified: DATE_MODIFIED,
    totalTopics: CURATED_ENTRIES.length,
    filteredTotal: matched.length,
    page,
    totalPages,
    subjects: [...SUBJECT_SUMMARIES],
    topics: matched.slice(start, start + PAGE_SIZE).map(toTopicSummary),
  };
}

export function loadAssuntoSubject(subjectSlug: string): AssuntoSubjectPageData | null {
  const entry = CURATED_ENTRIES.find((item) => item.subjectSlug === subjectSlug);
  const summary = SUBJECT_SUMMARIES.find((item) => item.subjectSlug === subjectSlug);
  if (!entry || !summary) return null;

  return {
    datePublished: DATE_PUBLISHED,
    dateModified: DATE_MODIFIED,
    subject: summary,
    clusters: [
      {
        eixo: entry.eixo,
        competency: entry.competency,
        enemPattern: entry.enemPattern,
        topics: [toTopicSummary(entry)],
      },
    ],
    otherSubjects: SUBJECT_SUMMARIES.filter((item) => item.subjectSlug !== subjectSlug),
  };
}

export function loadAssuntoPage(slug: string): AssuntoPageData | null {
  const entry = CURATED_ENTRIES.find((item) => item.slug === slug);
  if (!entry) return null;
  const body = entry.body.replace(/\r\n/g, "\n").trim();
  const related = CURATED_ENTRIES.filter(
    (other) => other.slug !== entry.slug && other.area === entry.area,
  )
    .slice(0, 3)
    .map((other) => ({ slug: other.slug, name: other.name, eixo: other.eixo }));

  return {
    slug: entry.slug,
    name: entry.name,
    title: entry.title,
    description: entry.description,
    h1: entry.h1,
    subject: entry.subject,
    subjectSlug: entry.subjectSlug,
    area: entry.area,
    day: entry.day,
    eixo: entry.eixo,
    competency: entry.competency,
    datePublished: DATE_PUBLISHED,
    dateModified: DATE_MODIFIED,
    body,
    faq: extractFaqFromMarkdown(body),
    related,
  };
}

export function listCuratedAssuntos(): readonly AssuntoTopicSummary[] {
  return CURATED_ENTRIES.map(toTopicSummary);
}

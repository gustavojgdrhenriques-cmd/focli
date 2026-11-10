import type { Question } from "./catalog-source.server";

type EditorialPrompt = Required<Pick<Question, "title" | "prompt" | "options">>;

// Editorial summaries of the 2024 regular exam, first day, green booklet 4.
export const PROMPTS_2024_HUMANAS: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  46: {
    title: "Quem exerce o poder na democracia",
    prompt:
      "Em um texto da década de 1920, Ortega y Gasset distingue duas questões: quem tem autoridade para governar e até onde essa autoridade pode ir. Ao falar de democracia, ele se concentra na primeira e afirma que os cidadãos, em conjunto, devem participar das decisões públicas. Que princípio sustenta o poder nesse caso?",
    options: [
      "Soberania do povo.",
      "Divisão da sociedade em classes.",
      "Acumulação de capital.",
      "Proteção da propriedade.",
      "Centralização da administração.",
    ],
  },
  47: {
    title: "Adaptação climática nas cidades",
    prompt:
      "Ondas de calor, alagamentos e inundações têm se intensificado em cidades brasileiras. Um estudo propõe começar a adaptação pelas áreas mais vulneráveis e recorrer a soluções baseadas na natureza para reduzir esses riscos. Que medida atende a essa proposta?",
    options: [
      "Pintar novas faixas de sinalização.",
      "Queimar resíduos sólidos em incineradores.",
      "Criar parques abertos ao público.",
      "Construir mais edifícios altos nas áreas centrais.",
      "Instalar estacionamentos de uso privado.",
    ],
  },
  49: {
    title: "Autonomia e controle no trabalho industrial",
    prompt:
      "Para Cornelius Castoriadis, uma fábrica deixaria de funcionar rapidamente se seus trabalhadores apenas obedecessem a ordens. A produção depende das decisões e da iniciativa deles, embora o sistema tente restringir essa iniciativa e tratá-los como peças da fábrica. Qual alternativa caracteriza a contradição descrita?",
    options: [
      "A tecnologia torna equipamentos obsoletos.",
      "A gestão se orienta pela administração de conflitos.",
      "A forma de organizar o trabalho produz alienação.",
      "A geração de riqueza deixa como resultado a igualdade de tratamento.",
      "A produtividade está associada à ampliação da autonomia.",
    ],
  },
  55: {
    title: "O Círio de Nazaré como patrimônio",
    prompt:
      "Realizado todos os anos em Belém, o Círio de Nazaré reúne práticas de devoção católica. Ladainhas e novenas marcaram seus primeiros anos, e a primeira procissão ocorreu em 1793. Ao longo de mais de dois séculos, a celebração incorporou diferentes práticas. Qual instrumento fundamenta o reconhecimento da festa como patrimônio?",
    options: [
      "Criação de políticas públicas municipais.",
      "Registro de uma prática cultural como bem imaterial.",
      "Tombamento de sítios arqueológicos privados.",
      "Proteção de elementos sagrados ligados à região.",
      "Classificação de celebrações cristãs oficiais.",
    ],
  },
  58: {
    title: "Educação e reconhecimento das mulheres",
    prompt:
      "No século XVIII, Mary Wollstonecraft criticou livros escritos por homens que ensinavam mulheres a conquistar admiração pela aparência e pela capacidade de agradar. Para ela, a educação deveria cultivar o entendimento, e as mulheres deveriam exigir respeito por suas capacidades e virtudes. Que reivindicação aparece nesse argumento?",
    options: [
      "Retomar a participação feminina na política.",
      "Igualar a remuneração de mulheres e homens.",
      "Dar maior valor ao papel das mulheres na sociedade.",
      "Distinguir características biológicas.",
      "Garantir que mulheres ocupem cargos públicos.",
    ],
  },
};

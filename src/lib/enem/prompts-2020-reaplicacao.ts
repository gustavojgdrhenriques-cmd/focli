import type { EditorialPrompt } from "./catalog-source.server";

// Editorial summaries from the 2020 second application and PPL, second day.
export const PROMPTS_2020_REAPLICACAO: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  94: {
    title: "Proteção de um tanque de aço contra corrosão",
    prompt:
      "Para proteger um tanque de aço, conecta-se a ele um metal de sacrifício, que deve se oxidar no lugar do ferro. Os potenciais padrão de redução são: ferro −0,44 V, zinco −0,76 V, cobre +0,34 V, níquel −0,25 V, cádmio −0,40 V e mercúrio +0,86 V. Qual dos metais indicados pode proteger o tanque?",
    options: ["Zinco.", "Cobre.", "Níquel.", "Cádmio.", "Mercúrio."],
  },
  95: {
    title: "Corrente elétrica em um cordão de luzes",
    prompt:
      "Um cordão natalino tem 200 lâmpadas iguais. Quando se retira qualquer uma delas, outras nove apagam e as 190 restantes continuam funcionando normalmente. Com todas as lâmpadas acesas, qual é a razão entre a corrente que passa por uma lâmpada e a corrente total do cordão?",
    options: ["1/200", "1/100", "1/20", "1/10", "1"],
  },
  97: {
    title: "Alimentação da gralha-do-cerrado",
    prompt:
      "Uma descrição da gralha-do-cerrado menciona seu topete e a coloração das penas. Também informa que a ave come frutos, sementes, insetos, pequenos répteis e ovos de outras aves. A informação sobre a alimentação da ave descreve um aspecto de qual conceito ecológico?",
    options: ["Hábitat.", "Ecótopo.", "Nível trófico.", "Nicho ecológico.", "Ecossistema."],
  },
  119: {
    title: "Tecidos vegetais e adaptação ao ambiente",
    prompt:
      "Ao examinar uma planta com flores, um pesquisador encontrou epiderme com cutícula fina, aerênquima bem desenvolvido, feixes vasculares pouco desenvolvidos e estômatos na parte de cima das folhas. Em qual ambiente seria mais provável encontrar essa planta?",
    options: [
      "Restinga, com solo arenoso e muita luz.",
      "Ambiente aquático, com água em abundância.",
      "Cerrado, com solo pobre em nutrientes e ocorrência de queimadas.",
      "Floresta, com boa disponibilidade de água e alta diversidade.",
      "Afloramento rochoso, com pouco solo e muita luz.",
    ],
  },
  145: {
    title: "Comparação de densidades demográficas",
    prompt:
      "Um geógrafo quer visitar o local de maior densidade demográfica, medida em habitantes por quilômetro quadrado. Os dados que ele reuniu são: Malta, 400.000 habitantes em 300 km²; Brasil, 200.000.000 em 9.000.000 km²; México, 120.000.000 em 2.000.000 km²; Namíbia, 2.000.000 em 820.000 km²; Ilha Norfolk, 1.841 em 35 km². Qual local deve ser escolhido?",
    options: ["Malta.", "Brasil.", "México.", "Namíbia.", "Ilha Norfolk."],
  },
  149: {
    title: "Número de reprovados em um concurso",
    prompt:
      "Um concurso tinha 300 candidatos por vaga antes da prorrogação das inscrições. Com 4.000 novos inscritos e o mesmo número de vagas, a razão passou a 400 candidatos por vaga. Todos os inscritos fizeram a prova e houve um aprovado por vaga. Quantos candidatos foram reprovados?",
    options: ["11.960", "11.970", "15.960", "15.970", "19.960"],
  },
  152: {
    title: "Ajuste no custo de uma receita",
    prompt:
      "Uma receita de doces usa 4/5 kg de amendoim e 1/5 kg de açúcar. O amendoim custava R$ 10,00 por kg e o açúcar, R$ 2,00 por kg. O açúcar passou a custar R$ 2,20 por kg. Para que o custo total da receita permaneça igual, qual deve ser o novo preço por kg do amendoim?",
    options: ["R$ 9,20", "R$ 9,75", "R$ 9,80", "R$ 9,84", "R$ 9,95"],
  },
  170: {
    title: "Velocidade média no último trecho",
    prompt:
      "Um motorista percorreu 100 km em 1 hora e 30 minutos. Nos primeiros 30 km, sua velocidade média foi de 90 km/h. Nos 40 km seguintes, a média foi de 80 km/h. Qual foi a velocidade média, em km/h, no trecho restante?",
    options: ["45", "67", "77", "85", "113"],
  },
};

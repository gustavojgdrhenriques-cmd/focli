import { HUMANAS } from "./commentaries-humanas";
import { LINGUAGENS } from "./commentaries-linguagens";
import { NATUREZA } from "./commentaries-natureza";

type Commentary = {
  title: string;
  topic: string;
  subject?: string;
  answer: 0 | 1 | 2 | 3 | 4;
  explanation: readonly string[];
};

// The IDs identify the exact booklet and number. The letter must match its official key.
export const COMMENTARIES: Readonly<Partial<Record<string, Commentary>>> = {
  ...LINGUAGENS,
  ...HUMANAS,
  ...NATUREZA,
  "2022-digital-d2-cd5-137": {
    title: "Volume liberado a cada disparo",
    topic: "Proporcionalidade e conversão de unidades",
    answer: 1,
    explanation: [
      "Sessenta dias correspondem a 60 × 24 × 60 = 86.400 minutos.",
      "Há um disparo a cada 48 minutos, então o total é 86.400 ÷ 48 = 1.800 disparos.",
      "Dividindo o volume de 360 mL pelos 1.800 disparos, obtemos 0,200 mL por disparo.",
    ],
  },
  "2022-digital-d2-cd5-138": {
    title: "Dias e anos de outro planeta",
    topic: "Conversão de unidades de tempo",
    answer: 0,
    explanation: [
      "Dois anos do planeta correspondem a 365 dias terrestres. Um ano lá dura 182,5 dias terrestres.",
      "Cada dia do planeta dura 73 dias terrestres. Portanto, um ano equivale a 182,5 ÷ 73 = 2,5 dias do planeta.",
    ],
  },
  "2022-digital-d2-cd5-140": {
    title: "Desconto sobre o preço normal",
    topic: "Porcentagens sucessivas",
    answer: 0,
    explanation: [
      "O preço normal é R$ 1.000 × 1,10 = R$ 1.100. O desconto de 2% incide sobre esse valor.",
      "O cartão leva o preço a R$ 1.100 × 0,98 = R$ 1.078. A cliente esperava R$ 1.000 × 1,08 = R$ 1.080.",
      "A loja cobrou R$ 2 a menos. Somar os percentuais diretamente falha porque as bases são diferentes.",
    ],
  },
  "2022-digital-d2-cd5-142": {
    title: "Comparação de caixas cilíndricas",
    topic: "Volume do cilindro e escala",
    answer: 4,
    explanation: [
      "O volume é a área da base multiplicada pela profundidade. Tome o volume do modelo I como referência.",
      "Os modelos II e IV mantêm o volume de I. No III, reduzir o raio pela metade reduz a área a um quarto. Dobrar a profundidade leva o volume à metade.",
      "No modelo V, dobrar o raio quadruplica a área. Com metade da profundidade, o volume fica duas vezes maior que o de I. É o maior.",
    ],
  },
  "2022-digital-d2-cd5-143": {
    title: "Rendimento de um aluguel",
    topic: "Leitura de gráficos e razão",
    answer: 1,
    explanation: [
      "Divida o aluguel mensal pelo valor de mercado do imóvel em cada ano. Lembre que o segundo gráfico apresenta valores em milhares de reais.",
      "As razões, de 2005 a 2013 na ordem do gráfico, são 0,7%, 0,8%, 0,5%, 0,4% e 0,6%.",
      "O maior rendimento é 0,8%, em 2007. O maior aluguel em reais, por si só, não indica a maior rentabilidade.",
    ],
  },
  "2022-digital-d2-cd5-144": {
    title: "Um bilhão em algarismos",
    topic: "Sistema decimal e potências de dez",
    answer: 4,
    explanation: [
      "Um bilhão é 10⁹, ou 1.000.000.000.",
      "Multiplicar 1,35 por 1.000.000.000 dá R$ 1.350.000.000,00.",
    ],
  },
  "2022-digital-d2-cd5-147": {
    title: "Porções para doces esféricos",
    topic: "Volume da esfera e escala",
    answer: 4,
    explanation: [
      "Dobrar o diâmetro dobra o raio. O volume da esfera depende do cubo do raio, então cada doce maior exige 2³ = 8 vezes mais massa.",
      "O pedido tem 150 doces em vez de 50, ou três vezes a quantidade. Ao todo, são 3 × 8 = 24 porções.",
    ],
  },
  "2022-digital-d2-cd5-148": {
    title: "Raio de um cone com menor volume",
    topic: "Volume do cone e porcentagem",
    answer: 2,
    explanation: [
      "O raio inicial é metade de 8 cm, ou 4 cm. Uma redução de 19% deixa o volume em 81% do original.",
      "Com a altura fixa, o volume é proporcional ao quadrado do raio. O fator do raio é √0,81 = 0,9.",
      "O novo raio é 4 × 0,9 = 3,60 cm.",
    ],
  },
  "2022-digital-d2-cd5-149": {
    title: "Recuperar o valor antes da queda",
    topic: "Porcentagem inversa",
    answer: 2,
    explanation: [
      "Com queda de 75%, o valor de 2013 representa 25% do valor de 2012.",
      "Se 28.900 corresponde a um quarto do total anterior, o valor de 2012 é 28.900 × 4 = 115.600.",
    ],
  },
  "2022-digital-d2-cd5-155": {
    title: "O maior número de voltas",
    topic: "Sistemas lineares e números inteiros",
    answer: 4,
    explanation: [
      "Se x é o percurso maior e y o menor, os dados dão 3x + 2y = 1.800 e 2x + y = 1.100. Resolvendo, x = 400 m e y = 300 m.",
      "Dezessete voltas não cabem, pois mesmo no circuito menor seriam 17 × 300 = 5.100 m.",
      "Duas voltas de 400 m e catorze de 300 m somam 5.000 m. Logo, o máximo possível é 16 voltas.",
    ],
  },
};

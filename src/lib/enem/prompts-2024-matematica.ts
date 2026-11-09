import type { Question } from "./catalog-source.server";

type EditorialPrompt = Required<Pick<Question, "title" | "prompt" | "options">>;

// Editorial summaries of the 2024 regular exam, second day, blue booklet 7.
// Preserve the official A–E order. The booklet index supplies the answer and PDF page.
export const PROMPTS_2024_MATEMATICA: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  136: {
    title: "Ampliação de hemácias",
    prompt:
      "Uma hemácia tem diâmetro de 0,007 mm. Para observá-la, a imagem precisa medir pelo menos 100 μm, e cada micrômetro vale 0,001 mm. A lente ocular amplia 10 vezes. Ao combiná-la com uma objetiva, as duas ampliações são multiplicadas. Qual é a objetiva de menor ampliação que permite ver a hemácia?",
    options: ["I — 2×", "II — 10×", "III — 15×", "IV — 1,1×", "V — 1,4×"],
  },
  137: {
    title: "Média de quatro notas",
    prompt:
      "Um estudante somou as notas de quatro provas e dividiu o total por 5. O resultado ficou um ponto abaixo da média correta. Qual era a média correta?",
    options: ["4", "5", "6", "19", "21"],
  },
  145: {
    title: "Redução da área do Maracanã",
    prompt:
      "Antes das mudanças para a Copa de 2014, o campo retangular do Maracanã media 110 m por 75 m. Depois das mudanças, passou a medir 105 m por 68 m. Qual foi a diminuição da área do campo?",
    options: ["24 m²", "35 m²", "555 m²", "1.110 m²", "1.145 m²"],
  },
  146: {
    title: "Área máxima do galinheiro",
    prompt:
      "Um galinheiro retangular será cercado nos quatro lados. A tela para os dois lados de comprimento L custa R$ 20 por metro, e a dos dois lados de comprimento C custa R$ 15 por metro. Com orçamento de até R$ 6.000 para a tela, o fazendeiro quer obter a maior área possível. Quanto mede o lado mais comprido desse retângulo?",
    options: ["85 m", "100 m", "175 m", "200 m", "350 m"],
  },
  151: {
    title: "Área em escala na maquete",
    prompt:
      "O espaço aberto para a galeria principal do Museu Whitney ocupa 1.672 m² no edifício real. A maquete usa a escala linear 1 : 200. Qual é a área desse espaço na maquete, em centímetros quadrados?",
    options: ["4,18 cm²", "8,36 cm²", "41,80 cm²", "83,60 cm²", "418,00 cm²"],
  },
  153: {
    title: "Crescimento em número decimal",
    prompt:
      "Em dez anos, a população de uma cidade cresceu 135,25%. Qual número decimal representa essa taxa de crescimento?",
    options: ["13.525,0", "135,25", "13,525", "1,3525", "0,13525"],
  },
  154: {
    title: "Tempo médio para ler contratos",
    prompt:
      "A leitura de seis contratos de serviços digitais leva, respectivamente, 36, 17, 27, 13, 13 e 13 minutos. Qual é a média desses tempos, arredondada para uma casa decimal?",
    options: ["13,0 min", "15,0 min", "19,8 min", "20,0 min", "23,3 min"],
  },
  157: {
    title: "Preço dos doces com entrega",
    prompt:
      "Uma doceira cobra R$ 25 por porção de doces e uma taxa de entrega de R$ 10 por pedido. A taxa subirá para R$ 15. Qual será o preço de cada porção se um pedido de cinco porções precisar manter o mesmo valor total?",
    options: ["R$ 12,50", "R$ 20,00", "R$ 24,00", "R$ 30,00", "R$ 37,50"],
  },
  160: {
    title: "Vazão para encher duas piscinas",
    prompt:
      "Uma piscina de 2.500.000 L é preenchida a uma vazão constante de 6.000 L por minuto. Outra piscina, com capacidade de 2.750.000 L, deve ser preenchida em um tempo 20% maior. Qual deve ser a vazão constante da segunda piscina, em litros por minuto?",
    options: ["8.250", "7.920", "6.545", "5.500", "5.280"],
  },
};

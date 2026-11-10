import type { Question } from "./catalog-source.server";

type EditorialPrompt = Required<Pick<Question, "title" | "prompt" | "options">>;

// Editorial summaries from the 2024 PPL and second application, second day, blue booklet 7.
export const PROMPTS_2024_PPL_D2: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  99: {
    title: "Duas abelhas em busca de pólen",
    prompt:
      "Duas abelhas visitam flores de maracujá em busca de pólen. A mamangava é grande o suficiente para tocar o estigma e transportar pólen até ele. A abelha europeia recolhe pólen, mas seu corpo é pequeno demais para alcançar o estigma a partir do ponto onde pousa. Qual é a relação ecológica entre as duas espécies de abelha?",
    options: ["Predação.", "Mutualismo.", "Competição.", "Inquilinismo.", "Comensalismo."],
  },
  138: {
    title: "Capacidade do ar-condicionado no escritório",
    prompt:
      "Para resfriar uma sala fechada de altura padrão com uma pessoa, calcule 600 BTUh por metro quadrado de piso. Some 600 BTUh por pessoa além da primeira e 600 BTUh por aparelho eletrônico ligado, sem contar o ar-condicionado. Uma sala de 6 m por 4 m tem cinco pessoas, cinco computadores ligados e um ar-condicionado de 24.600 BTUh. Cada novo funcionário terá mais um computador ligado. Sem trocar o ar-condicionado, quantos funcionários podem ser contratados no máximo?",
    options: ["3", "4", "6", "7", "8"],
  },
  140: {
    title: "Desconto em dois pacotes promocionais",
    prompt:
      "Um mercado oferece duas promoções para o mesmo produto, sem mudar o preço de uma unidade. Na opção 1, o cliente leva nove unidades e paga oito. Na opção 2, leva oito e paga sete. Qual opção dá o maior desconto percentual em relação ao preço normal de todas as unidades levadas, e qual é esse percentual?",
    options: [
      "Opção 1, com 8,88%.",
      "Opção 1, com 11,11%.",
      "Opção 1, com 12,50%.",
      "Opção 2, com 12,50%.",
      "Opção 2, com 14,28%.",
    ],
  },
  146: {
    title: "Preço de um prato com taxa de serviço",
    prompt:
      "Três pessoas pediram um prato cada, todos com o mesmo preço. Os sucos custaram R$ 16,50 ao todo, e não houve outros pedidos. Com uma taxa de serviço de 10% sobre pratos e sucos, a conta ficou em R$ 82,50. Quanto custava cada prato antes da taxa?",
    options: ["R$ 19,25", "R$ 19,50", "R$ 19,80", "R$ 20,00", "R$ 24,20"],
  },
  152: {
    title: "Pressão sonora de um carro",
    prompt:
      "O nível sonoro n, em decibéis, é dado por n = 20 log₁₀(P/P₀), em que P é a pressão sonora em N/m² e P₀ = 2 × 10⁻⁵ N/m². Um aparelho registrou 80 dB para o som de um carro. Qual era a pressão sonora, em N/m²?",
    options: ["8 × 10⁻⁵", "5 × 10⁻²", "2 × 10⁻¹", "1 × 10³", "2 × 10⁹"],
  },
  155: {
    title: "Sorteio entre funcionários com filhos",
    prompt:
      "Uma empresa tem 425 funcionários. Entre eles, 68 não têm filhos, 153 têm um filho, 119 têm dois filhos e os demais têm mais de dois. A empresa entrega um cartão numerado a cada funcionário que tem ao menos um filho e sorteia um dos cartões com chances iguais. Qual é a probabilidade de ganhar uma pessoa que tem exatamente dois filhos?",
    options: ["357/425", "238/425", "119/425", "119/357", "1/119"],
  },
};

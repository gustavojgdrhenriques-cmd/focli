import type { Question } from "./catalog-source.server";

type EditorialPrompt = Required<Pick<Question, "title" | "prompt" | "options">>;

// Editorial summaries from the 2022 digital exam, second day, yellow booklet 5.
export const PROMPTS_2022_DIGITAL_D2: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  104: {
    title: "Árvores exóticas e biodiversidade",
    prompt:
      "Trazida da Ásia ainda no período colonial, a jaqueira encontrou condições favoráveis em várias partes do Brasil. Ao se estabelecer fora de sua área de origem, de que forma uma árvore introduzida como essa pode reduzir a biodiversidade local?",
    options: [
      "Ocupando áreas de vegetação nativa e tomando o lugar de parte da flora original.",
      "Aumentando a disputa por seus frutos entre os animais locais e eliminando os que perdem a disputa.",
      "Alterando os nichos ecológicos e ampliando as relações possíveis entre os seres vivos.",
      "Reproduzindo-se depressa e mantendo a população acima da capacidade de suporte do ambiente.",
      "Reduzindo a competição entre polinizadores e favorecendo quem dispersa sementes de espécies nativas.",
    ],
  },
  105: {
    title: "Altura do jato de uma mangueira",
    prompt:
      "Com a saída de uma mangueira na horizontal e a 1 m do chão, a água cai a 3 m de distância horizontal da saída. Se a mangueira for apontada para cima com a mesma velocidade de saída, a que altura máxima, medida a partir do bocal, chega o jato? Use g = 10 m/s² e despreze a resistência do ar.",
    options: ["1,50 m", "2,25 m", "4,00 m", "4,50 m", "5,00 m"],
  },
  140: {
    title: "O preço da geladeira no cartão",
    prompt:
      "Uma geladeira custa R$ 1.000 à vista em dinheiro na promoção. O preço normal é 10% maior que o promocional, e o cartão da loja dá 2% de desconto sobre o preço normal. Uma cliente estimou o valor no cartão aplicando um acréscimo de 8% ao preço promocional. Quanto o preço real no cartão difere da estimativa dela?",
    options: [
      "R$ 2,00 a menos.",
      "R$ 100,00 a menos.",
      "R$ 200,00 a menos.",
      "R$ 42,00 a mais.",
      "R$ 80,00 a mais.",
    ],
  },
  142: {
    title: "Capacidade de caixas-d’água cilíndricas",
    prompt:
      "Uma loja vende cinco caixas-d’água cilíndricas. Em relação ao modelo I, o II tem o dobro da altura e metade da área da base, o III tem o dobro da altura e metade do raio, o IV tem metade da altura e o dobro da área da base, e o V tem metade da altura e o dobro do raio. Qual dos cinco modelos tem a maior capacidade?",
    options: ["Modelo I", "Modelo II", "Modelo III", "Modelo IV", "Modelo V"],
  },
  147: {
    title: "Quantidade de massa para os docinhos",
    prompt:
      "Uma porção da receita rende 50 docinhos esféricos maciços de 2 cm de diâmetro. Uma encomenda pede 150 docinhos esféricos maciços de 4 cm de diâmetro, feitos com a mesma massa. Quantas porções da receita serão necessárias?",
    options: ["2", "3", "6", "12", "24"],
  },
  152: {
    title: "Vencer a primeira partida e conquistar o título",
    prompt:
      "Na final de um campeonato de beisebol, dois times se enfrentam em até sete partidas. Vence a série o primeiro time que ganhar quatro jogos. Em cada partida, mesmo após qualquer sequência de resultados anteriores, cada time tem 50% de chance de ganhar. Qual é a probabilidade de o vencedor do primeiro jogo também ganhar a série?",
    options: ["35/64", "40/64", "42/64", "44/64", "52/64"],
  },
};

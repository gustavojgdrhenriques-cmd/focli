import type { EditorialPrompt } from "./catalog-source.server";

// Adapted questions from the 2022 Digital ENEM, day 2, yellow booklet 5.
export const PROMPTS_2022_DIGITAL_D2: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  92: {
    title: "Força e energia em barreiras de proteção",
    prompt:
      "Dois carros idênticos atingem barreiras diferentes com a mesma velocidade. Na barreira de pneus, o carro volta em sentido contrário, com velocidade menor que a inicial. Na barreira de blocos deformáveis, o carro para. As duas colisões duram o mesmo tempo. Comparando os choques, em qual é maior o módulo da força média sobre o carro e em qual se dissipa mais energia mecânica?",
    options: [
      "Força maior nos pneus e dissipação maior nos blocos.",
      "Força maior nos blocos e dissipação maior nos pneus.",
      "Força maior nos blocos e dissipação igual nos dois choques.",
      "Força e dissipação maiores nos pneus.",
      "Força e dissipação maiores nos blocos.",
    ],
    subject: "Física",
    topic: "Impulso e colisões",
  },
  96: {
    title: "Luz solar por uma garrafa de água",
    prompt:
      "Uma garrafa transparente com água atravessa uma abertura no telhado. A parte acima do telhado recebe a luz do Sol e a parte abaixo espalha essa luz pelo cômodo. O diâmetro da abertura é muito maior que o comprimento de onda da luz visível. Qual fenômeno óptico explica o funcionamento dessa iluminação?",
    options: ["Difração.", "Absorção.", "Polarização.", "Reflexão.", "Refração."],
    subject: "Física",
    topic: "Óptica",
  },
  97: {
    title: "Retirada de sólidos no tratamento da água",
    prompt:
      "Uma estação recebe água turva por causa de partículas sólidas em suspensão. Para tratá-la, emprega coagulação, decantação, filtração, desinfecção e fluoretação, nessa ordem. Em qual etapa sai a maior parte dos sólidos que estavam suspensos?",
    options: ["Coagulação.", "Decantação.", "Filtração.", "Desinfecção.", "Fluoretação."],
    subject: "Química",
    topic: "Separação de misturas",
  },
  98: {
    title: "Termogenina e metabolismo energético",
    prompt:
      "Nos ursos, a termogenina ajuda a produzir calor. Ela permite que parte dos prótons atravesse a membrana mitocondrial interna sem acionar a ATP sintase. Qual etapa do metabolismo energético é diretamente afetada?",
    options: [
      "Glicólise.",
      "Fermentação lática.",
      "Ciclo do ácido cítrico.",
      "Oxidação do piruvato.",
      "Fosforilação oxidativa.",
    ],
    subject: "Biologia",
    topic: "Respiração celular",
  },
  101: {
    title: "Sensibilidade dos bastonetes à luz",
    prompt:
      "Os cones da retina participam da distinção de cores. Os bastonetes respondem à quantidade de luz que chega à retina. Que característica é esperada em um animal cujos bastonetes são mais sensíveis?",
    options: [
      "Apresentar daltonismo.",
      "Perceber cores fora da faixa visível.",
      "Enxergar bem com pouca iluminação.",
      "Precisar de mais luz para enxergar.",
      "Distinguir poucas cores em ambientes iluminados.",
    ],
    subject: "Biologia",
    topic: "Órgãos dos sentidos",
  },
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
  138: {
    title: "Dias e anos de outro planeta",
    prompt:
      "Um dia do planeta Z dura 73 dias terrestres. Dois anos de Z correspondem a um ano terrestre de 365 dias. Quantos dias de Z há em um ano desse planeta?",
    options: ["2,5", "10,0", "730,0", "13.322,5", "53.290,0"],
    subject: "Matemática",
    topic: "Razão e unidades de medida",
  },
  140: {
    title: "Desconto sobre o preço normal",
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
    title: "Comparação de caixas cilíndricas",
    prompt:
      "Uma loja vende cinco caixas-d’água cilíndricas. Em relação ao modelo I, o II tem o dobro da altura e metade da área da base, o III tem o dobro da altura e metade do raio, o IV tem metade da altura e o dobro da área da base, e o V tem metade da altura e o dobro do raio. Qual dos cinco modelos tem a maior capacidade?",
    options: ["Modelo I", "Modelo II", "Modelo III", "Modelo IV", "Modelo V"],
  },
  147: {
    title: "Porções para doces esféricos",
    prompt:
      "Uma porção da receita rende 50 docinhos esféricos maciços de 2 cm de diâmetro. Uma encomenda pede 150 docinhos esféricos maciços de 4 cm de diâmetro, feitos com a mesma massa. Quantas porções da receita serão necessárias?",
    options: ["2", "3", "6", "12", "24"],
  },
  148: {
    title: "Raio de um cone com menor volume",
    prompt:
      "Um chocolate maciço tem a forma de um cone circular reto de 10 cm de altura e 8 cm de diâmetro na base. Um novo modelo conserva a forma e a altura, mas terá volume 19% menor. Qual será o raio da nova base, em centímetros?",
    options: ["1,52", "3,24", "3,60", "6,48", "7,20"],
  },
  149: {
    title: "Recuperar o valor antes da queda",
    prompt:
      "O Caged registrou um saldo de 28.900 vagas de emprego em janeiro de 2013. Esse número ficou 75% abaixo do saldo de janeiro de 2012. Qual foi o saldo de vagas em janeiro de 2012?",
    options: ["16.514", "86.700", "115.600", "441.343", "448.568"],
  },
  152: {
    title: "Vencer a primeira partida e conquistar o título",
    prompt:
      "Na final de um campeonato de beisebol, dois times se enfrentam em até sete partidas. Vence a série o primeiro time que ganhar quatro jogos. Em cada partida, mesmo após qualquer sequência de resultados anteriores, cada time tem 50% de chance de ganhar. Qual é a probabilidade de o vencedor do primeiro jogo também ganhar a série?",
    options: ["35/64", "40/64", "42/64", "44/64", "52/64"],
  },
  155: {
    title: "O maior número de voltas",
    prompt:
      "Um corredor treina em dois circuitos. Três voltas no maior e duas no menor somam 1.800 m. Duas voltas no maior e uma no menor somam 1.100 m. Em outro dia, ele quer correr exatamente 5.000 m fazendo apenas voltas completas. Qual é o maior número total de voltas que ele pode dar?",
    options: ["10", "13", "14", "15", "16"],
  },
  157: {
    title: "Combinações de modelos, motores e cores",
    prompt:
      "Uma montadora oferece sete modelos de carro e dois tipos de motor para cada modelo. O cliente pode incluir ou deixar de fora, independentemente, cada um dos três acessórios disponíveis. Todas as cores oferecidas servem para todas essas configurações. Qual é a menor quantidade de cores necessária para que o catálogo tenha mais de mil combinações?",
    options: ["8", "9", "11", "18", "24"],
    subject: "Matemática",
    topic: "Análise combinatória",
  },
};

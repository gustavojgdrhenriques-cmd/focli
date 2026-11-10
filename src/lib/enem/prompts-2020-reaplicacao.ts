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
  148: {
    title: "Compra de refrigerante pelo menor custo",
    prompt:
      "Uma pessoa pretendia comprar dois fardos de refrigerante, cada um com seis garrafas de 0,6 L. Como os fardos estavam em falta, ela vai comprar garrafas avulsas de um único tamanho e precisa levar pelo menos o volume que havia planejado. As embalagens disponíveis custam R$ 1,99 (1 L), R$ 2,19 (1,5 L), R$ 2,89 (2 L), R$ 3,69 (2,5 L) e R$ 4,39 (3 L). Que tamanho de garrafa resulta no menor gasto total?",
    options: ["1,0 L", "1,5 L", "2,0 L", "2,5 L", "3,0 L"],
  },
  149: {
    title: "Número de reprovados em um concurso",
    prompt:
      "Um concurso tinha 300 candidatos por vaga antes da prorrogação das inscrições. Com 4.000 novos inscritos e o mesmo número de vagas, a razão passou a 400 candidatos por vaga. Todos os inscritos fizeram a prova e houve um aprovado por vaga. Quantos candidatos foram reprovados?",
    options: ["11.960", "11.970", "15.960", "15.970", "19.960"],
  },
  151: {
    title: "Comparação de preços para uma compra de tintas",
    prompt:
      "Para uma pintura, serão comprados três galões da tinta T1, um da T2 e dois da T3. Todos devem sair da mesma loja. Na ordem T1, T2 e T3, os preços por galão em reais são: loja 1 (82, 134 e 202), loja 2 (80, 122 e 214), loja 3 (85, 115 e 209), loja 4 (88, 132 e 199) e loja 5 (90, 116 e 202). Qual loja oferece o menor preço médio por galão para essa compra?",
    options: ["Loja 1.", "Loja 2.", "Loja 3.", "Loja 4.", "Loja 5."],
  },
  152: {
    title: "Ajuste no custo de uma receita",
    prompt:
      "Uma receita de doces usa 4/5 kg de amendoim e 1/5 kg de açúcar. O amendoim custava R$ 10,00 por kg e o açúcar, R$ 2,00 por kg. O açúcar passou a custar R$ 2,20 por kg. Para que o custo total da receita permaneça igual, qual deve ser o novo preço por kg do amendoim?",
    options: ["R$ 9,20", "R$ 9,75", "R$ 9,80", "R$ 9,84", "R$ 9,95"],
  },
  153: {
    title: "Custo por litro de produtos diluídos",
    prompt:
      "Um consumidor vai comprar um litro de concentrado de cada produto. Para escolher a marca, ele compara o preço de compra com o volume que o concentrado rende depois de diluído. Para o sabão líquido, a marca A custa R$ 6,00 e rende 3 L, enquanto a B custa R$ 5,10 e rende 2,5 L. Para o alvejante, A custa R$ 4,50 e rende 12 L, e B custa R$ 3,00 e rende 9 L. Para o amaciante, A custa R$ 4,50 e rende 7 L, e B custa R$ 5,00 e rende 6 L. Para o detergente, A custa R$ 1,60 e rende 3 L, e B custa R$ 2,20 e rende 4 L. Quais marcas têm o menor custo por litro diluído, na ordem sabão, alvejante, amaciante e detergente?",
    options: ["A, A, A, B", "A, B, A, A", "B, B, B, A", "B, B, B, B", "B, B, A, A"],
  },
  155: {
    title: "Conversão de centímetros por minuto",
    prompt:
      "A velocidade registrada de uma lesma é de 16,5 centímetros por minuto. Para comparar esse valor com velocidades dadas em metros por segundo, é preciso multiplicá-lo por um fator de conversão. Qual é esse fator?",
    options: ["10⁻² × 60⁻²", "10⁻² × 60⁻¹", "10⁻² × 60", "10⁻³ × 60⁻¹", "10⁻³ × 60"],
  },
  162: {
    title: "Mediana das vendas mensais",
    prompt:
      "Uma concessionária registrou, de janeiro a dezembro, as seguintes quantidades mensais de automóveis vendidos: 25, 20, 30, 35, 40, 50, 45, 35, 60, 55, 70 e 65. Qual é a mediana dessas quantidades?",
    options: ["40,0", "42,5", "45,0", "47,5", "50,0"],
  },
  166: {
    title: "Reajuste no orçamento de um curso",
    prompt:
      "Um curso acontece todo fim de semana em três cidades. No ano anterior, o custo por fim de semana com alimentação e hospedagem foi, respectivamente, de R$ 1.400 e R$ 1.800 na cidade A, R$ 800 e R$ 2.000 na cidade B, e R$ 1.500 e R$ 3.500 na cidade C. Para o próximo ano, somente três valores mudam: hospedagem em A sobe 15%, alimentação em B sobe 20% e alimentação em C sobe 5%. De quanto será, aproximadamente, o aumento percentual do gasto total por fim de semana?",
    options: ["4,6%", "13,3%", "21,8%", "23,9%", "38,6%"],
  },
  168: {
    title: "Tempo transcorrido entre dois gols",
    prompt:
      "Em uma partida de futebol, cada tempo regulamentar dura 45 minutos, com intervalo de 15 minutos. O cronômetro do segundo tempo recomeça em 45 minutos, sem incluir o intervalo nem os acréscimos do primeiro tempo. Um gol ocorreu quando o relógio marcava 17 minutos e 45 segundos, e o outro, aos 54 minutos e 32 segundos. Houve dois minutos de acréscimo ao primeiro tempo. Quanto tempo de fato passou entre os dois gols?",
    options: [
      "54 minutos e 47 segundos.",
      "53 minutos e 47 segundos.",
      "51 minutos e 47 segundos.",
      "38 minutos e 47 segundos.",
      "36 minutos e 47 segundos.",
    ],
  },
  170: {
    title: "Velocidade média no último trecho",
    prompt:
      "Um motorista percorreu 100 km em 1 hora e 30 minutos. Nos primeiros 30 km, sua velocidade média foi de 90 km/h. Nos 40 km seguintes, a média foi de 80 km/h. Qual foi a velocidade média, em km/h, no trecho restante?",
    options: ["45", "67", "77", "85", "113"],
  },
  172: {
    title: "Percurso por ruas em forma de hexágono",
    prompt:
      "Em Contagem, seis trechos de rua formam um hexágono regular. Em um mapa de escala 1:20.000, um dos lados mede 5 cm. Quantos quilômetros uma pessoa percorre ao dar uma volta completa por essas ruas?",
    options: ["1 km", "4 km", "6 km", "20 km", "24 km"],
  },
  178: {
    title: "Comparação de preços em unidades diferentes",
    prompt:
      "Um produtor rural precisa comprar pelo menos 1 L de um produto, usando embalagens de uma única indústria. A indústria I vende frascos de 250 mL a R$ 23,00. A II vende frascos de 8 onças fluidas (fl oz) a R$ 18,50. A III vende frascos de 1 L a R$ 93,00. Use a equivalência 1 L = 33,81 fl oz. Que compra atende à quantidade exigida pelo menor preço?",
    options: [
      "Quatro embalagens da indústria I.",
      "Cinco embalagens da indústria I.",
      "Quatro embalagens da indústria II.",
      "Cinco embalagens da indústria II.",
      "Uma embalagem da indústria III.",
    ],
  },
  179: {
    title: "Arrecadação de um restaurante por quilo",
    prompt:
      "Um restaurante cobra um preço por quilo de comida e um valor fixo de couvert artístico por cliente. Em uma hora, 30 clientes consumiram juntos 10 kg. Um deles pagou R$ 50,00 por uma refeição de 500 g, e outro pagou R$ 34,00 por 300 g. Os dois pagamentos incluem o couvert. Qual foi a arrecadação total do restaurante nessa hora?",
    options: ["R$ 800,00", "R$ 810,00", "R$ 820,00", "R$ 1.100,00", "R$ 2.700,00"],
  },
};

import type { StyleSeed } from "./types";

export const MATEMATICA_STYLE_SEEDS: readonly StyleSeed[] = [
  {
    id: "estilo-enem-mat-001",
    title: "Desconto progressivo na compra de livros didáticos",
    area: "Matemática",
    subject: "Matemática",
    topic: "Porcentagem sucessiva",
    day: 2,
    prompt:
      "Uma livraria vende um conjunto de livros por R$ 400,00. Para escolas públicas, aplica 20% de desconto sobre o preço de tabela e, no pagamento via Pix, concede mais 10% de redução sobre o valor já descontado. Quanto a escola pagará pelo conjunto?",
    options: ["R$ 288,00", "R$ 296,00", "R$ 304,00", "R$ 320,00", "R$ 340,00"],
    answer: 0,
    explanation: [
      "O primeiro desconto reduz o preço para 400 × 0,80 = R$ 320,00.",
      "O segundo desconto incide sobre R$ 320,00, resultando em 320 × 0,90 = R$ 288,00.",
      "Somar 20% + 10% = 30% sobre R$ 400,00 erra porque o segundo desconto incide sobre R$ 320,00, e não sobre o valor inicial.",
    ],
  },
  {
    id: "estilo-enem-mat-002",
    title: "Escala cartográfica e área de parque urbano",
    area: "Matemática",
    subject: "Matemática",
    topic: "Escala e razão de áreas",
    day: 2,
    prompt:
      "Na planta de um bairro desenhada na escala 1 : 500, um futuro parque retangular aparece com 6 cm de largura por 8 cm de comprimento. Qual será a área real ocupada por esse parque em metros quadrados?",
    options: ["1.200 m²", "2.400 m²", "4.800 m²", "12.000 m²", "24.000 m²"],
    answer: 0,
    explanation: [
      "Na escala 1 : 500, cada 1 cm na planta equivale a 500 cm, ou 5 m reais.",
      "As dimensões reais são 6 × 5 = 30 m e 8 × 5 = 40 m.",
      "Multiplicando largura por comprimento, a área real é 30 × 40 = 1.200 m².",
    ],
  },
  {
    id: "estilo-enem-mat-003",
    title: "Média salarial ponderada em clínica comunitária",
    area: "Matemática",
    subject: "Matemática",
    topic: "Média ponderada",
    day: 2,
    prompt:
      "Uma clínica emprega 12 técnicos de enfermagem, cada um com salário mensal de R$ 2.500,00, e 8 enfermeiros, cada um recebendo R$ 4.500,00. Qual é o salário médio mensal desses 20 profissionais?",
    options: ["R$ 2.900,00", "R$ 3.300,00", "R$ 3.500,00", "R$ 3.700,00", "R$ 3.900,00"],
    answer: 1,
    explanation: [
      "A folha dos técnicos soma 12 × 2.500 = R$ 30.000,00 e a dos enfermeiros soma 8 × 4.500 = R$ 36.000,00.",
      "Dividindo o total de R$ 66.000,00 pelos 20 profissionais, chega-se a R$ 3.300,00.",
    ],
  },
  {
    id: "estilo-enem-mat-004",
    title: "Capacidade de reservatório cilíndrico de água da chuva",
    area: "Matemática",
    subject: "Matemática",
    topic: "Geometria espacial",
    day: 2,
    prompt:
      "Uma escola instalou uma cisterna cilíndrica de raio interno igual a 2 m e altura útil de 2,5 m para captar água da chuva. Adotando π = 3, quantos litros de água essa cisterna armazena quando está cheia?",
    options: ["15.000 L", "20.000 L", "24.000 L", "30.000 L", "45.000 L"],
    answer: 3,
    explanation: [
      "O volume do cilindro é V = π · r² · h = 3 · 2² · 2,5 = 30 m³.",
      "Como 1 m³ equivale a 1.000 L, a capacidade total é de 30.000 L.",
    ],
  },
  {
    id: "estilo-enem-mat-005",
    title: "Comparação de tarifas de transporte por aplicativo",
    area: "Matemática",
    subject: "Matemática",
    topic: "Função afim",
    day: 2,
    prompt:
      "Dois aplicativos calculam o valor de uma corrida em função da distância percorrida d (em km): o aplicativo X cobra taxa fixa de R$ 6,00 mais R$ 2,20 por km, enquanto o aplicativo Y cobra taxa fixa de R$ 10,00 mais R$ 1,70 por km. Para qual distância os dois aplicativos cobram exatamente o mesmo valor?",
    options: ["5 km", "6 km", "8 km", "10 km", "12 km"],
    answer: 2,
    explanation: [
      "Igualando as duas funções: 6 + 2,20d = 10 + 1,70d.",
      "Subtraindo 1,70d e 6 de ambos os lados, tem-se 0,50d = 4, logo d = 8 km.",
    ],
  },
  {
    id: "estilo-enem-mat-006",
    title: "Área máxima de horta retangular cercada",
    area: "Matemática",
    subject: "Matemática",
    topic: "Função quadrática",
    day: 2,
    prompt:
      "Um agricultor dispõe de 60 m de tela para cercar os três lados livres de uma horta retangular que já usa um muro reto como quarto lado. Qual é a maior área possível para essa horta?",
    options: ["225 m²", "300 m²", "400 m²", "450 m²", "600 m²"],
    answer: 3,
    explanation: [
      "Chamando de x os dois lados perpendiculares ao muro, o lado paralelo mede 60 − 2x.",
      "A área é A(x) = x(60 − 2x) = −2x² + 60x, cujo vértice ocorre em x = −60 / (2 · −2) = 15 m.",
      "Com lados 15 m e 30 m, a área máxima é 15 × 30 = 450 m².",
    ],
  },
  {
    id: "estilo-enem-mat-007",
    title: "Escolha de comissão estudantil de sustentabilidade",
    area: "Matemática",
    subject: "Matemática",
    topic: "Análise combinatória",
    day: 2,
    prompt:
      "Oito estudantes se inscreveram para formar uma comissão de 3 representantes sem distinção de cargos para organizar a feira de ciências. De quantas maneiras diferentes essa comissão pode ser escolhida?",
    options: ["24", "32", "42", "48", "56"],
    answer: 4,
    explanation: [
      "Como os 3 integrantes exercem a mesma função, a ordem de escolha não altera a comissão.",
      "Aplica-se combinação simples: C(8, 3) = (8 × 7 × 6) ÷ (3 × 2 × 1) = 56.",
    ],
  },
  {
    id: "estilo-enem-mat-008",
    title: "Probabilidade de sorteio em campanha de leitura",
    area: "Matemática",
    subject: "Matemática",
    topic: "Probabilidade",
    day: 2,
    prompt:
      "Em uma urna há 9 livros de romance, 6 de divulgação científica e 5 de poesia, todos do mesmo tamanho. Sorteando-se um livro ao acaso, qual é a probabilidade de ele NÃO ser de romance?",
    options: ["25%", "35%", "45%", "50%", "55%"],
    answer: 4,
    explanation: [
      "O espaço amostral tem 9 + 6 + 5 = 20 livros.",
      "Há 6 + 5 = 11 livros que não são de romance, portanto a probabilidade é 11 ÷ 20 = 0,55 = 55%.",
    ],
  },
  {
    id: "estilo-enem-mat-009",
    title: "Mediana do tempo de atendimento em posto de saúde",
    area: "Matemática",
    subject: "Matemática",
    topic: "Estatística e mediana",
    day: 2,
    prompt:
      "Os tempos de espera, em minutos, registrados para 6 pacientes atendidos em uma manhã foram: 22, 14, 30, 18, 26 e 16. Qual foi a mediana do tempo de espera nessa amostra?",
    options: ["19 min", "20 min", "21 min", "22 min", "24 min"],
    answer: 1,
    explanation: [
      "Ordenando os seis valores em ordem crescente: 14, 16, 18, 22, 26 e 30.",
      "Com quantidade par de observações, a mediana é a média dos dois termos centrais: (18 + 22) ÷ 2 = 20 min.",
    ],
  },
  {
    id: "estilo-enem-mat-010",
    title: "Rampa acessível conforme inclinação normativa",
    area: "Matemática",
    subject: "Matemática",
    topic: "Teorema de Pitágoras e razão",
    day: 2,
    prompt:
      "Para vencer um desnível vertical de 0,9 m em uma biblioteca, construiu-se uma rampa reta cuja projeção horizontal mede 1,2 m. Qual é o comprimento da superfície inclinada dessa rampa?",
    options: ["1,1 m", "1,3 m", "1,5 m", "1,8 m", "2,1 m"],
    answer: 2,
    explanation: [
      "O desnível vertical e a projeção horizontal são os catetos de um triângulo retângulo.",
      "Pelo Teorema de Pitágoras, L² = 0,9² + 1,2² = 0,81 + 1,44 = 2,25, portanto L = 1,5 m.",
    ],
  },
];

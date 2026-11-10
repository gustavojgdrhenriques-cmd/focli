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
  139: {
    title: "Custo dos materiais para um enfeite",
    prompt:
      "Um artesão precisa de duas peças X e uma peça Y por enfeite. Ele comprará tudo na mesma loja. Na loja I, cada X custa R$ 3 e cada Y custa R$ 1. Na loja II, cada X custa R$ 2 e cada Y custa R$ 4. Onde ele deve comprar para gastar menos por enfeite?",
    options: [
      "Loja I, pelo custo de R$ 7,00 por enfeite.",
      "Loja I, pelo custo de R$ 4,00 por enfeite.",
      "Loja II, pelo custo de R$ 6,00 por enfeite.",
      "Loja I, porque vende a peça mais barata.",
      "Loja II, porque vende por menos a peça X, usada em maior quantidade.",
    ],
  },
  142: {
    title: "Figuras que dobram a cada etapa",
    prompt:
      "Uma criança começa uma mensagem com três figuras na primeira etapa. Em cada etapa seguinte, copia todas as figuras que já estão na mensagem e cola a cópia ao lado, mantendo as originais. Quantas figuras há na mensagem ao terminar a 20ª etapa?",
    options: ["3 × 2¹⁹", "3 × 2²⁰", "3 × 2²¹", "3 × 2²⁰ − 1", "3 × 2²⁰ − 3"],
  },
  143: {
    title: "Lucro com ingressos e consumo",
    prompt:
      "Produzir um show custa R$ 34.350. Os 500 ingressos foram vendidos, a R$ 130 a inteira ou R$ 65 a meia. A previsão era vender 60% dos ingressos como meias, mas foram vendidas 50% mais meias do que o previsto. Todas as pessoas compareceram. A casa de shows recebe como lucro 60% do valor gasto pelo público com bebidas e petiscos. Para o show render R$ 17.000 de lucro no total, qual deve ser o gasto médio de cada pessoa com bebidas e petiscos?",
    options: ["R$ 19,50", "R$ 28,80", "R$ 34,00", "R$ 52,00", "R$ 68,70"],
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
  150: {
    title: "Menor custo para dividir uma sala",
    prompt:
      "Uma sala de 3 m por 6 m será dividida por uma fila de colunas cilíndricas que atravessa a largura de 3 m, com os centros alinhados. Cada espaço livre entre duas colunas ou entre uma coluna e a parede pode medir no máximo 15 cm. Todas as colunas virão da mesma loja. As ofertas, com raio e preço por coluna, são: I (5 cm, R$ 60), II (10 cm, R$ 70), III (12 cm, R$ 75), IV (15 cm, R$ 90) e V (20 cm, R$ 120). Qual loja permite montar a divisão com o menor custo total?",
    options: ["I", "II", "III", "IV", "V"],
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
  155: {
    title: "Área coberta por um sensor",
    prompt:
      "A área de cobertura de um sensor de presença é um setor circular. Quanto maior essa área, mais caro o sensor. Os modelos têm os seguintes ângulos centrais e raios: I (15°, 20 m), II (30°, 22 m), III (40°, 12 m), IV (60°, 16 m) e V (90°, 10 m). Usando π ≈ 3, qual é o sensor mais barato capaz de cobrir pelo menos 70 m²?",
    options: ["I", "II", "III", "IV", "V"],
  },
  156: {
    title: "Preço da corrida por aplicativo",
    prompt:
      "Um aplicativo de transporte soma três valores para cobrar uma corrida: a tarifa fixa F, o preço do tempo e o preço da distância. Nesse aplicativo, F vale R$ 2. A cobrança é de R$ 0,26 por minuto e R$ 1,40 por quilômetro. Se a viagem durar T minutos e percorrer D quilômetros, qual expressão dá o preço em reais?",
    options: [
      "2,00F + 0,26T + 1,40D",
      "2,00 + 0,26T + 1,40D",
      "2,00 + 0,26T + D",
      "0,26T + 1,40D",
      "F + T + D",
    ],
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
  162: {
    title: "Mês de início do financiamento",
    prompt:
      "Um apartamento é pago em 100 parcelas mensais. A primeira vence no mês da compra e tem o mesmo valor inicial em qualquer mês escolhido. Cada parcela seguinte é maior que a anterior por um percentual fixo. Como promoção, a imobiliária paga todas as parcelas que vencem no mês do aniversário do comprador. Uma pessoa que faz aniversário em maio deve iniciar a compra em que mês, entre os listados, para pagar o menor total?",
    options: ["Fevereiro", "Abril", "Maio", "Junho", "Agosto"],
  },
  164: {
    title: "Distância do hospital aos postos de saúde",
    prompt:
      "Três novos postos de saúde estarão no mesmo plano que o hospital. Cada par de postos ficará a 10 km de distância, e os três ficarão à mesma distância do hospital. Em que intervalo está a distância entre o hospital e cada posto?",
    options: [
      "Entre 2 e 3 km",
      "Entre 4 e 5 km",
      "Entre 5 e 6 km",
      "Entre 7 e 8 km",
      "Entre 8 e 9 km",
    ],
  },
  165: {
    title: "Probabilidade de dois sinais vermelhos",
    prompt:
      "Dois semáforos ficam vermelhos durante 15 segundos em cada ciclo de 60 segundos. A prefeitura reduzirá o tempo de vermelho em ambos pela mesma quantidade, mantendo os ciclos de 60 segundos. Para um ônibus, as chegadas aos semáforos são aleatórias e independentes. A meta é que a chance de encontrar os dois sinais vermelhos na mesma viagem seja de 4%. Em quantos segundos deve cair o tempo de vermelho de cada semáforo?",
    options: ["1,35 s", "3,00 s", "9,00 s", "12,60 s", "13,80 s"],
  },
  166: {
    title: "Densidade demográfica de duas regiões",
    prompt:
      "A região Q tem três quartos da área da região R e metade de sua população. A densidade demográfica é o número de habitantes dividido pela área em quilômetros quadrados. Como a densidade d(Q) se compara à densidade d(R)?",
    options: [
      "d(Q) = (1/4) × d(R)",
      "d(Q) = (1/2) × d(R)",
      "d(Q) = (3/4) × d(R)",
      "d(Q) = (3/2) × d(R)",
      "d(Q) = (2/3) × d(R)",
    ],
  },
  167: {
    title: "Diferença entre tamanhos de telas",
    prompt:
      "A tela de um celular mede 3 + 1/2 polegadas. A de outro mede 4 + 5/6 polegadas. Qual é a diferença entre as duas medidas, em polegadas, arredondada para uma casa decimal?",
    options: ["0,1", "0,5", "1,0", "1,3", "1,8"],
  },
  170: {
    title: "Energia e magnitude de terremotos",
    prompt:
      "As magnitudes M₁ e M₂ de dois terremotos e as energias E₁ e E₂ que eles liberaram obedecem à relação M₂ − M₁ = (2/3) × log₁₀(E₂/E₁). O primeiro terremoto teve magnitude 6,9 e liberou um décimo da energia do segundo. Qual foi a magnitude do segundo, arredondada para uma casa decimal?",
    options: ["5,4", "6,2", "7,6", "8,2", "8,4"],
  },
  171: {
    title: "Maior área para um jardim cercado",
    prompt:
      "Um jardineiro vai usar k metros de cerca para contornar todo o jardim. Ele pode fazê-lo na forma de um triângulo equilátero, um quadrado ou um hexágono regular. Qual opção identifica o formato que ocupa a maior área e apresenta a expressão correta dessa área em m²?",
    options: [
      "Hexágono regular, com área k²√3/24",
      "Hexágono regular, com área 3k²√3/2",
      "Quadrado, com área k²/16",
      "Triângulo equilátero, com área k²√3/36",
      "Triângulo equilátero, com área k²√3/4",
    ],
  },
  175: {
    title: "Volume máximo de uma embalagem cilíndrica",
    prompt:
      "Uma folha retangular de alumínio de 10 cm por 20 cm forma toda a superfície lateral de uma embalagem cilíndrica, sem sobreposição. Uma das medidas da folha vira a altura da embalagem e a outra vira o comprimento da circunferência da base. Depois, o cilindro recebe fundo e tampa. Qual é o volume da embalagem de maior capacidade?",
    options: ["4.000π cm³", "2.000π cm³", "(4.000/π) cm³", "(1.000/π) cm³", "(500/π) cm³"],
  },
  177: {
    title: "Custo de produção de mochilas",
    prompt:
      "O custo de produzir mochilas tem uma parcela fixa e outra proporcional à quantidade produzida. Produzir 30 mochilas custa R$ 1.050, produzir 50 custa R$ 1.650 e produzir 100 custa R$ 3.150. Qual será o custo total para produzir 80 mochilas?",
    options: ["R$ 2.400,00", "R$ 2.520,00", "R$ 2.550,00", "R$ 2.700,00", "R$ 2.800,00"],
  },
  178: {
    title: "Mediana da umidade do ar",
    prompt:
      "Durante seis meses, as médias mensais da umidade relativa do ar em uma cidade foram, na ordem do calendário, 66%, 64%, 54%, 46%, 60% e 64%. Qual é a mediana dessas seis medidas?",
    options: ["56%", "58%", "59%", "60%", "62%"],
  },
  179: {
    title: "Pagamento proporcional às horas de trabalho",
    prompt:
      "Uma empresa recebeu R$ 71.250 por um serviço e destinará 40% desse valor a três engenheiros, em proporção às horas trabalhadas. O primeiro trabalhou 4 dias de 5 horas e meia, o segundo, 5 dias de 4 horas, e o terceiro, 6 dias de 2 horas e meia. Qual é a maior diferença entre os pagamentos de dois desses engenheiros?",
    options: ["R$ 1.000", "R$ 1.500", "R$ 3.500", "R$ 3.800", "R$ 5.250"],
  },
};

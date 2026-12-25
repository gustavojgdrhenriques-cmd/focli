import type { Question } from "../catalog";
import {
  finalizeStyleQuestions,
  fmtDec,
  fmtInt,
  fmtMoney,
  makeUniqueNumericDistractors,
  pick,
  STYLE_SUBJECT_QUOTAS,
  type QuestionDraft,
} from "./helpers";

const PLACES = [
  "Uma escola pública de Belo Horizonte",
  "Uma cooperativa agrícola do interior de Goiás",
  "Uma rede de supermercados de Curitiba",
  "Um centro cultural de Recife",
  "Uma prefeitura do interior de São Paulo",
  "Uma clínica comunitária de Salvador",
  "Uma biblioteca municipal de Porto Alegre",
  "Uma fábrica de calçados de Franca",
  "Um parque ecológico de Manaus",
  "Uma associação de moradores de Fortaleza",
  "Uma gráfica universitária de Florianópolis",
  "Um terminal rodoviário de Goiânia",
];

type Generator = (variant: number) => QuestionDraft;

const GENERATORS: readonly Generator[] = [
  // 1. Porcentagem e acertos / meta (estilo ENEM 2024 Q140)
  (v) => {
    const total = [200, 400, 500, 600, 800, 1000][v % 6]!;
    const p1 = [60, 70, 75, 80, 90][Math.floor(v / 6) % 5]!;
    const red = [10, 20, 25, 30, 40][Math.floor(v / 30) % 5]!;
    const a1 = (total * p1) / 100;
    const exactCheck = (a1 * (100 - red)) % 100 === 0;
    const finalRed = exactCheck ? red : 20;
    const finalA2 = (a1 * (100 - finalRed)) / 100;
    const wrongSub = (total * (p1 - finalRed)) / 100;
    const wrongAdd = (a1 * (100 + finalRed)) / 100;
    const wrongOnlyRed = (a1 * finalRed) / 100;
    const wrongPct = (total * finalRed) / 100;
    const format = (n: number) => `${fmtInt(n)} questões`;
    const place = pick(PLACES, v);
    return {
      title: "Porcentagem relativa em simulado",
      topic: "Porcentagem",
      prompt: `${place} aplicou uma prova diagnóstica com ${fmtInt(total)} questões. Camila acertou ${p1}% da prova, e Diego acertou ${finalRed}% menos questões do que Camila. Quantas questões Diego acertou?`,
      correct: format(finalA2),
      distractors: makeUniqueNumericDistractors(
        finalA2,
        [wrongSub, wrongAdd, wrongOnlyRed, wrongPct],
        format,
        6,
      ),
      explanation: [
        `Camila acertou ${p1}% de ${fmtInt(total)}, o que corresponde a ${fmtInt(a1)} questões.`,
        `Diego acertou ${finalRed}% menos sobre a base de Camila: ${100 - finalRed}% de ${fmtInt(a1)} = ${format(finalA2)}.`,
        `Subtrair ${finalRed}% diretamente de ${p1}% erra porque a redução incide sobre os acertos de Camila, e não sobre o total da prova.`,
      ],
    };
  },
  // 2. Aumentos e descontos sucessivos
  (v) => {
    const price = [200, 250, 400, 500, 600, 800, 1000][v % 7]!;
    const inc = [10, 15, 20, 25, 30][Math.floor(v / 7) % 5]!;
    const dec = [5, 10, 15, 20][Math.floor(v / 35) % 4]!;
    const afterInc = price * (1 + inc / 100);
    const finalPrice = afterInc * (1 - dec / 100);
    const wrongNet = price * (1 + (inc - dec) / 100);
    const wrongBothInc = price * (1 + inc / 100) * (1 + dec / 100);
    const wrongBothDec = price * (1 - dec / 100);
    const place = pick(PLACES, v + 1);
    return {
      title: "Reajuste e desconto sucessivos",
      topic: "Porcentagens sucessivas",
      prompt: `${place} adquiriu um equipamento que custava ${fmtMoney(price)}. Antes da compra, o fornecedor aplicou um reajuste de ${inc}% e, no fechamento à vista, concedeu ${dec}% de desconto sobre o preço reajustado. Qual valor final foi pago pelo equipamento?`,
      correct: fmtMoney(finalPrice),
      distractors: makeUniqueNumericDistractors(
        finalPrice,
        [wrongNet, afterInc, wrongBothInc, wrongBothDec],
        fmtMoney,
        15,
      ),
      explanation: [
        `Com o reajuste de ${inc}%, o preço sobe para ${fmtMoney(price)} × ${fmtDec(1 + inc / 100, 2)} = ${fmtMoney(afterInc)}.`,
        `O desconto de ${dec}% incide sobre ${fmtMoney(afterInc)}: ${fmtMoney(afterInc)} × ${fmtDec(1 - dec / 100, 2)} = ${fmtMoney(finalPrice)}.`,
        `Fazer (${inc}% − ${dec}%) direto sobre ${fmtMoney(price)} falha porque as bases percentuais são diferentes.`,
      ],
    };
  },
  // 3. Regra de três simples (direta e inversa)
  (v) => {
    const inverse = v % 2 === 1;
    const place = pick(PLACES, v + 2);
    if (inverse) {
      const teams = [3, 4, 5, 6, 8, 9][Math.floor(v / 2) % 6]!;
      const mult = [2, 3, 4, 5][Math.floor(v / 12) % 4]!;
      const targetDays = [4, 6, 8, 10, 12][Math.floor(v / 48) % 5]!;
      const totalWork = teams * mult * targetDays;
      const days1 = mult * targetDays;
      const teams2 = teams * mult;
      const ans = targetDays;
      const wrongDirect = days1 * mult;
      const wrongSum = days1 - (teams2 - teams);
      const format = (n: number) => `${fmtInt(n)} dias`;
      return {
        title: "Grandezas inversamente proporcionais em obra",
        topic: "Regra de três inversa",
        prompt: `${place} contratou ${teams} técnicos que, no mesmo ritmo, concluem uma reforma em ${days1} dias. Se ${teams2} técnicos igualmente eficientes forem alocados para o mesmo serviço, em quantos dias a reforma ficará pronta?`,
        correct: format(ans),
        distractors: makeUniqueNumericDistractors(
          ans,
          [wrongDirect, wrongSum > 0 ? wrongSum : ans + 4, ans + 2, ans * 2],
          format,
          2,
        ),
        explanation: [
          `Número de técnicos e tempo de execução são inversamente proporcionais: mais técnicos reduzem o prazo.`,
          `O produto constante é ${teams} × ${days1} = ${fmtInt(totalWork)} técnico-dias.`,
          `Dividindo por ${teams2} técnicos, o novo prazo é ${fmtInt(totalWork)} ÷ ${teams2} = ${format(ans)}.`,
        ],
      };
    }
    const baseUnits = [12, 15, 18, 20, 24, 25][Math.floor(v / 2) % 6]!;
    const litersPerUnit = [3, 4, 5, 6, 7][Math.floor(v / 12) % 5]!;
    const targetUnits = baseUnits + [6, 10, 12, 15, 20][Math.floor(v / 60) % 5]!;
    const baseLiters = baseUnits * litersPerUnit;
    const ans = targetUnits * litersPerUnit;
    const format = (n: number) => `${fmtInt(n)} L`;
    return {
      title: "Proporcionalidade direta no consumo de insumos",
      topic: "Regra de três simples",
      prompt: `${place} utilizou ${fmtInt(baseLiters)} L de tinta para pintar ${baseUnits} salas idênticas. Mantendo o mesmo rendimento por sala, quantos litros de tinta serão necessários para pintar ${targetUnits} salas desse mesmo padrão?`,
      correct: format(ans),
      distractors: makeUniqueNumericDistractors(
        ans,
        [
          baseLiters + targetUnits,
          ans - baseLiters,
          (baseLiters * baseUnits) / targetUnits,
          ans + litersPerUnit * 2,
        ],
        format,
        litersPerUnit,
      ),
      explanation: [
        `Cada sala consome ${fmtInt(baseLiters)} ÷ ${baseUnits} = ${litersPerUnit} L de tinta.`,
        `Como as grandezas são diretamente proporcionais, para ${targetUnits} salas são necessários ${targetUnits} × ${litersPerUnit} = ${format(ans)}.`,
      ],
    };
  },
  // 4. Regra de três composta
  (v) => {
    const m1 = [4, 5, 6, 8][v % 4]!;
    const h1 = [5, 6, 8][Math.floor(v / 4) % 3]!;
    const d1 = [6, 8, 9, 10][Math.floor(v / 12) % 4]!;
    const m2 = m1 + [2, 4, 6][Math.floor(v / 48) % 3]!;
    const h2 = h1;
    const rate = [10, 15, 20, 25][Math.floor(v / 12) % 4]!;
    const prod1 = m1 * h1 * d1 * rate;
    const d2 = d1 + 2;
    const prod2 = m2 * h2 * d2 * rate;
    const format = (n: number) => `${fmtInt(n)} peças`;
    const place = pick(PLACES, v + 3);
    return {
      title: "Produção industrial em regra de três composta",
      topic: "Regra de três composta",
      prompt: `${place} utiliza ${m1} impressoras que, operando ${h1} horas por dia durante ${d1} dias, produzem ${fmtInt(prod1)} peças. Se ${m2} impressoras iguais operarem ${h2} horas por dia durante ${d2} dias, quantas peças serão produzidas?`,
      correct: format(prod2),
      distractors: makeUniqueNumericDistractors(
        prod2,
        [
          (prod1 * m2) / m1,
          (prod1 * d2) / d1,
          (prod1 * m1 * d1) / (m2 * d2),
          prod2 + m2 * rate * 2,
        ],
        format,
        rate * 10,
      ),
      explanation: [
        `A produção por impressora-hora é ${fmtInt(prod1)} ÷ (${m1} × ${h1} × ${d1}) = ${rate} peças/h.`,
        `No novo regime, são ${m2} × ${h2} × ${d2} = ${fmtInt(m2 * h2 * d2)} impressora-horas.`,
        `Multiplicando por ${rate}, obtém-se ${format(prod2)}.`,
      ],
    };
  },
  // 5. Escala linear e de área (ENEM clássico!)
  (v) => {
    const areaMode = v % 2 === 0;
    const place = pick(PLACES, v + 4);
    if (areaMode) {
      const scale = [100, 200, 250, 500][Math.floor(v / 2) % 4]!;
      const modelCm2 = [12, 18, 24, 30, 36, 45, 50, 64, 80][Math.floor(v / 8) % 9]!;
      const realM2 = (modelCm2 * scale * scale) / 10000;
      const wrongLinear = (modelCm2 * scale) / 100;
      const wrongNoConv = modelCm2 * scale;
      const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} m²`;
      return {
        title: "Área real a partir de maquete em escala",
        topic: "Escala e razão de áreas",
        prompt: `${place} encomendou a maquete de um auditório na escala linear 1 : ${scale}. Na maquete, o piso principal ocupa ${modelCm2} cm². Qual é a área real desse piso, em metros quadrados?`,
        correct: format(realM2),
        distractors: makeUniqueNumericDistractors(
          realM2,
          [wrongLinear, wrongNoConv, realM2 * 10, realM2 / 10],
          format,
          12,
        ),
        explanation: [
          `Na escala 1 : ${scale}, cada 1 cm na maquete equivale a ${fmtDec(scale / 100, 2)} m na realidade.`,
          `Para áreas, eleva-se o fator ao quadrado: 1 cm² equivale a (${fmtDec(scale / 100, 2)})² = ${fmtDec((scale * scale) / 10000, 2)} m².`,
          `Logo, ${modelCm2} cm² correspondem a ${modelCm2} × ${fmtDec((scale * scale) / 10000, 2)} = ${format(realM2)}.`,
        ],
      };
    }
    const scaleKmPerCm = [2, 5, 10, 15, 20, 25, 50][Math.floor(v / 2) % 7]!;
    const distCm = [4, 6, 7, 8, 9, 11, 12, 14][Math.floor(v / 14) % 8]!;
    const realKm = scaleKmPerCm * distCm;
    const scaleDenom = scaleKmPerCm * 100000;
    const format = (n: number) => `${fmtInt(n)} km`;
    return {
      title: "Distância real em mapa cartográfico",
      topic: "Escala cartográfica",
      prompt: `${place} planejou uma viagem consultando um mapa na escala 1 : ${fmtInt(scaleDenom)}. O trajeto reto entre duas cidades mede ${distCm} cm no mapa. Qual é a distância real aproximada entre essas cidades?`,
      correct: format(realKm),
      distractors: makeUniqueNumericDistractors(
        realKm,
        [realKm * 10, realKm / 10, realKm + scaleKmPerCm, distCm * 10],
        format,
        scaleKmPerCm,
      ),
      explanation: [
        `Como 1 km = 100.000 cm, a escala 1 : ${fmtInt(scaleDenom)} indica que 1 cm no mapa equivale a ${scaleKmPerCm} km reais.`,
        `Multiplicando por ${distCm} cm, a distância real é ${distCm} × ${scaleKmPerCm} = ${format(realKm)}.`,
      ],
    };
  },
  // 6. Vazão e tempo de enchimento de reservatório
  (v) => {
    const flow = [25, 40, 50, 60, 80, 100][v % 6]!;
    const hours = [2, 3, 4, 5, 6, 8][Math.floor(v / 6) % 6]!;
    const vol = flow * 60 * hours;
    const newFlow = [20, 30, 50, 75, 120][Math.floor(v / 36) % 5]!;
    const totalMin = vol / newFlow;
    const ansHours = totalMin / 60;
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} h`;
    const place = pick(PLACES, v + 5);
    return {
      title: "Vazão constante em reservatório",
      topic: "Razão e vazão",
      prompt: `${place} possui um reservatório com capacidade de ${fmtInt(vol)} L. Uma bomba com vazão constante de ${newFlow} L por minuto foi acionada com o reservatório vazio. Em quantas horas o reservatório ficará completamente cheio?`,
      correct: format(ansHours),
      distractors: makeUniqueNumericDistractors(
        ansHours,
        [ansHours * 2, ansHours / 2, totalMin / 100, ansHours + 1.5],
        format,
        0.5,
      ),
      explanation: [
        `Em minutos, o tempo necessário é ${fmtInt(vol)} ÷ ${newFlow} = ${fmtDec(totalMin, Number.isInteger(totalMin) ? 0 : 1)} min.`,
        `Dividindo por 60 min/h, obtemos ${format(ansHours)}.`,
      ],
    };
  },
  // 7. Média aritmética e nota necessária na última prova
  (v) => {
    const courses = [
      "um curso técnico",
      "uma disciplina de Biologia",
      "um módulo de Física",
      "uma disciplina de Química",
      "um semestre de Matemática",
      "um curso preparatório",
    ] as const;
    const course = pick(courses, v);
    const target = [6.5, 7, 7.5, 8][v % 4]!;
    const n1 = [5.5, 6, 6.5, 7, 7.5][Math.floor(v / 4) % 5]!;
    const n2 = [6, 6.5, 7, 7.5][Math.floor(v / 20) % 4]!;
    const n3 = [6, 6.5, 7][Math.floor(v / 8) % 3]!;
    const needed = 4 * target - (n1 + n2 + n3);
    const valid = needed >= 2 && needed <= 10;
    const s1 = valid ? n1 : 6.0 + (v % 3) * 0.5;
    const s2 = valid ? n2 : 6.5 + (Math.floor(v / 3) % 3) * 0.5;
    const s3 = valid ? n3 : 7.0 + (Math.floor(v / 9) % 3) * 0.5;
    const avg = valid ? target : 7.5;
    const req = 4 * avg - (s1 + s2 + s3);
    const fmt = (n: number) => fmtDec(n, 1);
    return {
      title: "Nota necessária para atingir a média",
      topic: "Média aritmética",
      prompt: `Em ${course} com quatro avaliações de mesmo peso, um estudante tirou ${fmt(s1)}, ${fmt(s2)} e ${fmt(s3)} nas três primeiras (turma ${v + 1}). Qual nota ele precisa obter na quarta avaliação para alcançar média aritmética igual a ${fmt(avg)}?`,
      correct: fmt(req),
      distractors: makeUniqueNumericDistractors(
        req,
        [(s1 + s2 + s3) / 3, avg, req - 0.5, req + 1],
        fmt,
        0.5,
      ),
      explanation: [
        `A soma das quatro notas precisa ser 4 × ${fmt(avg)} = ${fmt(4 * avg)}.`,
        `Como as três notas iniciais somam ${fmt(s1 + s2 + s3)}, a quarta nota deve ser ${fmt(4 * avg)} − ${fmt(s1 + s2 + s3)} = ${fmt(req)}.`,
      ],
    };
  },
  // 8. Média ponderada (estilo ENEM 2022 Digital Q136)
  (v) => {
    const q1 = [20, 30, 40, 50, 60][v % 5]!;
    const q2 = [10, 20, 30, 40][Math.floor(v / 5) % 4]!;
    const v1 = [1800, 2000, 2400, 3000][Math.floor(v / 20) % 4]!;
    const v2 = v1 + [1200, 1500, 2000][Math.floor(v / 10) % 3]!;
    const avg = (q1 * v1 + q2 * v2) / (q1 + q2);
    const simpleAvg = (v1 + v2) / 2;
    const place = pick(PLACES, v + 6);
    return {
      title: "Média salarial ponderada por categoria",
      topic: "Média ponderada",
      prompt: `${place} remunera ${q1} profissionais de nível técnico com ${fmtMoney(v1)} mensais e ${q2} profissionais de nível superior com ${fmtMoney(v2)} mensais. Qual é o salário médio mensal dessa equipe?`,
      correct: fmtMoney(avg),
      distractors: makeUniqueNumericDistractors(
        avg,
        [simpleAvg, (q2 * v1 + q1 * v2) / (q1 + q2), avg + 150, avg - 150],
        fmtMoney,
        100,
      ),
      explanation: [
        `A folha total soma ${q1} × ${fmtMoney(v1)} + ${q2} × ${fmtMoney(v2)} = ${fmtMoney(q1 * v1 + q2 * v2)}.`,
        `Dividindo pelos ${q1 + q2} profissionais, o salário médio é ${fmtMoney(avg)}.`,
        `Fazer a média simples entre os dois salários (${fmtMoney(simpleAvg)}) desconsidera o número diferente de pessoas em cada grupo.`,
      ],
    };
  },
  // 9. Mediana e estatística descritiva
  (v) => {
    const base = 12 + (v % 15);
    const step = 2 + (Math.floor(v / 15) % 4);
    const raw = [
      base + step * 4,
      base,
      base + step * 2,
      base + step * 5,
      base + step,
      base + step * 3,
    ];
    const sorted = [...raw].sort((a, b) => a - b);
    const median = (sorted[2]! + sorted[3]!) / 2;
    const mean = raw.reduce((s, x) => s + x, 0) / raw.length;
    const wrongUnsorted = (raw[2]! + raw[3]!) / 2;
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} min`;
    const place = pick(PLACES, v + 7);
    return {
      title: "Mediana de tempos de atendimento",
      topic: "Mediana e estatística",
      prompt: `${place} registrou o tempo de espera, em minutos, de seis atendimentos consecutivos: ${raw.join(", ")}. Qual é a mediana desses tempos de espera?`,
      correct: format(median),
      distractors: makeUniqueNumericDistractors(
        median,
        [wrongUnsorted, sorted[2]!, sorted[3]!, mean + 1.5],
        format,
        1,
      ),
      explanation: [
        `Ordenando os seis valores em ordem crescente: ${sorted.join(", ")}.`,
        `Com número par de dados, a mediana é a média dos dois centrais (${sorted[2]} e ${sorted[3]}): (${sorted[2]} + ${sorted[3]}) ÷ 2 = ${format(median)}.`,
      ],
    };
  },
  // 10. Probabilidade clássica
  (v) => {
    const good = [6, 9, 12, 15, 18, 21][v % 6]!;
    const bad = [4, 6, 8, 9, 10, 15][Math.floor(v / 6) % 6]!;
    const total = good + bad;
    const pct = (good / total) * 100;
    const format = (n: number) => `${fmtDec(n, 1)}%`;
    const place = pick(PLACES, v + 8);
    return {
      title: "Probabilidade em seleção aleatória",
      topic: "Probabilidade",
      prompt: `${place} montou um lote com ${total} kits pedagógicos, sendo ${good} completos e ${bad} com revisão pendente. Ao escolher aleatoriamente um kit desse lote, qual é a probabilidade aproximada de ele estar completo?`,
      correct: format(pct),
      distractors: makeUniqueNumericDistractors(
        pct,
        [(bad / total) * 100, (good / bad) * 10, (bad / good) * 100, 100 - pct / 2],
        format,
        4.5,
      ),
      explanation: [
        `Há ${good} casos favoráveis em um espaço amostral de ${total} kits igualmente prováveis.`,
        `A probabilidade é ${good} ÷ ${total} ≈ ${fmtDec(good / total, 3)}, ou ${format(pct)}.`,
      ],
    };
  },
  // 11. Análise combinatória (PFC e combinações)
  (v) => {
    const place = pick(PLACES, v + 9);
    if (v % 2 === 0) {
      const idx = Math.floor(v / 2);
      const n = [5, 6, 7, 8, 9, 10, 11, 12, 14, 15][idx % 10]!;
      const k = [2, 3][Math.floor(idx / 10) % 2]!;
      const comb = k === 2 ? (n * (n - 1)) / 2 : (n * (n - 1) * (n - 2)) / 6;
      const arr = k === 2 ? n * (n - 1) : n * (n - 1) * (n - 2);
      const format = (x: number) => `${fmtInt(x)} comissões`;
      return {
        title: "Formação de comissão sem ordem de cargos",
        topic: "Análise combinatória",
        prompt: `${place} vai sortear uma comissão de ${k} representantes, sem distinção de cargos, entre ${n} voluntários inscritos. Quantas comissões diferentes podem ser formadas?`,
        correct: format(comb),
        distractors: makeUniqueNumericDistractors(comb, [arr, n * k, n ** k, comb + n], format, 3),
        explanation: [
          `Como não há distinção de cargos, a ordem dos escolhidos não importa: usa-se combinação simples C(${n}, ${k}).`,
          `Calculando: ${k === 2 ? `(${n} × ${n - 1}) ÷ 2` : `(${n} × ${n - 1} × ${n - 2}) ÷ 6`} = ${format(comb)}.`,
        ],
      };
    }
    const idx = Math.floor(v / 2);
    const a = [3, 4, 5, 6, 7][idx % 5]!;
    const b = [2, 3, 4, 5][Math.floor(idx / 5) % 4]!;
    const c = [2, 3, 4][Math.floor(idx / 20) % 3]!;
    const total = a * b * c;
    const format = (x: number) => `${fmtInt(x)} combinações`;
    return {
      title: "Princípio fundamental da contagem no cardápio",
      topic: "Análise combinatória",
      prompt: `${place} oferece um kit lanche composto por 1 bebida, 1 sanduíche e 1 fruta. Há ${a} opções de bebida, ${b} opções de sanduíche e ${c} opções de fruta. Quantas combinações diferentes de kit podem ser montadas?`,
      correct: format(total),
      distractors: makeUniqueNumericDistractors(
        total,
        [a + b + c, a * b + c, a + b * c, total * 2],
        format,
        4,
      ),
      explanation: [
        `Pelo princípio fundamental da contagem, multiplicam-se as escolhas independentes de cada etapa.`,
        `Logo, ${a} × ${b} × ${c} = ${format(total)}.`,
      ],
    };
  },
  // 12. Função afim (tarifa fixa + variável)
  (v) => {
    const fixed = [4, 5, 6, 8, 10, 12][v % 6]!;
    const rate = [1.5, 2.0, 2.5, 3.0, 3.5][Math.floor(v / 6) % 5]!;
    const dist = [6, 8, 10, 12, 14, 16, 18][Math.floor(v / 30) % 7]!;
    const total = fixed + rate * dist;
    const place = pick(PLACES, v + 10);
    return {
      title: "Custo de serviço por função afim",
      topic: "Função afim",
      prompt: `${place} contratou um serviço de entregas que cobra taxa fixa de ${fmtMoney(fixed)} por pedido mais ${fmtMoney(rate)} por quilômetro percorrido. Quanto custará uma entrega de ${dist} km?`,
      correct: fmtMoney(total),
      distractors: makeUniqueNumericDistractors(
        total,
        [rate * dist, fixed * dist + rate, fixed + rate + dist, total + fixed],
        fmtMoney,
        2,
      ),
      explanation: [
        `O modelo é uma função afim C(d) = ${fmtDec(fixed, 2)} + ${fmtDec(rate, 2)}·d.`,
        `Substituindo d = ${dist}: C(${dist}) = ${fmtMoney(fixed)} + ${fmtMoney(rate * dist)} = ${fmtMoney(total)}.`,
      ],
    };
  },
  // 13. Função quadrática — área máxima com perímetro fixo
  (v) => {
    const perim = [
      40, 48, 56, 60, 64, 72, 80, 88, 96, 100, 108, 112, 120, 128, 136, 140, 148, 160, 180, 200,
    ][v % 20]!;
    const wall = v >= 20;
    const place = pick(PLACES, v + 11);
    if (wall) {
      // Cerca em 3 lados (1 muro): 2x + y = perim => área máxima em x = perim/4, y = perim/2
      const x = perim / 4;
      const y = perim / 2;
      const area = x * y;
      const format = (n: number) => `${fmtInt(n)} m²`;
      return {
        title: "Área máxima de terreno cercado junto a um muro",
        topic: "Função quadrática",
        prompt: `${place} usará exatamente ${perim} m de tela para cercar uma horta retangular aproveitando um muro já existente como um dos lados. Qual é a maior área possível para essa horta?`,
        correct: format(area),
        distractors: makeUniqueNumericDistractors(
          area,
          [(perim / 4) ** 2, (perim / 3) ** 2, area / 2, area + perim],
          format,
          25,
        ),
        explanation: [
          `Se os dois lados perpendiculares ao muro medem x, o lado paralelo mede (${perim} − 2x) e a área é A(x) = x(${perim} − 2x) = −2x² + ${perim}x.`,
          `O vértice ocorre em x = −b ÷ (2a) = ${perim} ÷ 4 = ${x} m, com o outro lado medindo ${y} m.`,
          `A área máxima é ${x} × ${y} = ${format(area)}.`,
        ],
      };
    }
    const side = perim / 4;
    const area = side * side;
    const format = (n: number) => `${fmtInt(n)} m²`;
    return {
      title: "Área máxima com perímetro retangular fixo",
      topic: "Função quadrática",
      prompt: `${place} dispõe de ${perim} m de cerca para delimitar os quatro lados de um pátio retangular. Qual é a área máxima que esse pátio pode ter?`,
      correct: format(area),
      distractors: makeUniqueNumericDistractors(
        area,
        [area * 2, area / 2, (side - 2) * (side + 2), perim * 2],
        format,
        20,
      ),
      explanation: [
        `Com perímetro ${perim} m, os lados x e y satisfazem x + y = ${perim / 2}, logo A(x) = x(${perim / 2} − x) = −x² + ${perim / 2}x.`,
        `O máximo da parábola ocorre em x = ${side} m (quadrado de lado ${side} m), resultando em ${format(area)}.`,
      ],
    };
  },
  // 14. Juros simples e compostos
  (v) => {
    const compound = v % 2 === 0;
    const cap = [1000, 1500, 2000, 2500, 3000, 4000, 5000][v % 7]!;
    const place = pick(PLACES, v + 12);
    if (compound) {
      const rate = [5, 10, 20][Math.floor(v / 7) % 3]!;
      const months = [2, 3][Math.floor(v / 21) % 2]!;
      const amount = cap * (1 + rate / 100) ** months;
      const simpleAmount = cap * (1 + (rate * months) / 100);
      return {
        title: "Montante em regime de juros compostos",
        topic: "Juros compostos",
        prompt: `${place} aplicou ${fmtMoney(cap)} em um fundo com rendimento de ${rate}% ao mês, no regime de juros compostos. Qual será o montante acumulado ao final de ${months} meses?`,
        correct: fmtMoney(amount),
        distractors: makeUniqueNumericDistractors(
          amount,
          [simpleAmount, amount - cap, cap * (1 + rate / 100), amount + cap * 0.05],
          fmtMoney,
          50,
        ),
        explanation: [
          `Nos juros compostos, aplica-se M = C·(1 + i)ⁿ = ${fmtMoney(cap)} × (${fmtDec(1 + rate / 100, 2)})^${months}.`,
          `O resultado é ${fmtMoney(amount)}, maior que no regime simples (${fmtMoney(simpleAmount)}) por causa dos juros sobre juros.`,
        ],
      };
    }
    const rate = [2, 3, 4, 5][Math.floor(v / 7) % 4]!;
    const months = [4, 5, 6, 8, 10][Math.floor(v / 28) % 5]!;
    const juros = (cap * rate * months) / 100;
    const montante = cap + juros;
    return {
      title: "Juros simples em financiamento curto",
      topic: "Juros simples",
      prompt: `${place} contratou um adiantamento de ${fmtMoney(cap)} à taxa de juros simples de ${rate}% ao mês, para quitação única após ${months} meses. Qual será o valor total pago na quitação?`,
      correct: fmtMoney(montante),
      distractors: makeUniqueNumericDistractors(
        montante,
        [juros, cap + (cap * rate) / 100, montante + juros / 2, cap * (1 + rate / 100) ** 2],
        fmtMoney,
        40,
      ),
      explanation: [
        `Os juros simples valem J = C·i·t = ${fmtMoney(cap)} × ${fmtDec(rate / 100, 2)} × ${months} = ${fmtMoney(juros)}.`,
        `Somando ao capital inicial, o montante é ${fmtMoney(cap)} + ${fmtMoney(juros)} = ${fmtMoney(montante)}.`,
      ],
    };
  },
  // 15. Progressão aritmética
  (v) => {
    const a1 = [15, 20, 24, 30, 40, 50][v % 6]!;
    const r = [3, 4, 5, 6, 8, 10][Math.floor(v / 6) % 6]!;
    const n = [8, 10, 12, 15][Math.floor(v / 36) % 4]!;
    const an = a1 + (n - 1) * r;
    const wrongNoMinusOne = a1 + n * r;
    const sum = ((a1 + an) * n) / 2;
    const askSum = v % 3 === 0;
    const place = pick(PLACES, v + 13);
    if (askSum) {
      const format = (x: number) => `${fmtInt(x)} unidades`;
      return {
        title: "Soma acumulada em progressão aritmética",
        topic: "Progressão aritmética",
        prompt: `${place} iniciou uma campanha arrecadando ${a1} unidades no 1º dia e aumentou a arrecadação em ${r} unidades a cada dia seguinte, em progressão aritmética. Quantas unidades foram arrecadadas ao todo nos ${n} primeiros dias?`,
        correct: format(sum),
        distractors: makeUniqueNumericDistractors(
          sum,
          [an, a1 * n, sum - an, sum + r * n],
          format,
          15,
        ),
        explanation: [
          `No ${n}º dia foram arrecadadas a_${n} = ${a1} + (${n} − 1)·${r} = ${an} unidades.`,
          `Pela soma da PA, S_${n} = (${a1} + ${an}) × ${n} ÷ 2 = ${format(sum)}.`,
        ],
      };
    }
    const format = (x: number) => `${fmtInt(x)} unidades`;
    return {
      title: "Termo geral em progressão aritmética",
      topic: "Progressão aritmética",
      prompt: `${place} produziu ${a1} unidades na 1ª semana e planejou aumentar a produção em ${r} unidades a cada nova semana. Mantendo esse ritmo em progressão aritmética, quantas unidades serão produzidas na ${n}ª semana?`,
      correct: format(an),
      distractors: makeUniqueNumericDistractors(
        an,
        [wrongNoMinusOne, a1 + (n - 2) * r, a1 * n, an + 2 * r],
        format,
        r,
      ),
      explanation: [
        `O termo geral da PA é a_n = a_1 + (n − 1)·r.`,
        `Para n = ${n}, temos a_${n} = ${a1} + ${n - 1} × ${r} = ${format(an)}.`,
      ],
    };
  },
  // 16. Progressão geométrica e dobramento (estilo ENEM 2024 Q142)
  (v) => {
    const a1 = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12][v % 10]!;
    const q = [2, 3][Math.floor(v / 10) % 2]!;
    const n = q === 2 ? [5, 6, 7, 8][Math.floor(v / 20) % 4]! : [4, 5][Math.floor(v / 20) % 2]!;
    const an = a1 * q ** (n - 1);
    const wrongExpN = a1 * q ** n;
    const wrongLinear = a1 * q * n;
    const format = (x: number) => `${fmtInt(x)}`;
    const place = pick(PLACES, v + 14);
    return {
      title: "Crescimento em progressão geométrica",
      topic: "Progressão geométrica",
      prompt: `${place} acompanhou um experimento que começa com ${a1} registros na 1ª etapa e multiplica a quantidade por ${q} a cada nova etapa. Quantos registros haverá exatamente na ${n}ª etapa?`,
      correct: format(an),
      distractors: makeUniqueNumericDistractors(
        an,
        [wrongExpN, wrongLinear, an / q, an + a1 * q],
        format,
        a1,
      ),
      explanation: [
        `A sequência forma uma PG com primeiro termo a_1 = ${a1} e razão q = ${q}.`,
        `O termo geral é a_n = a_1 · q^(n−1) = ${a1} × ${q}^${n - 1} = ${format(an)}.`,
      ],
    };
  },
  // 17. Geometria plana — áreas (retângulo, trapézio, círculo)
  (v) => {
    const place = pick(PLACES, v + 15);
    const kind = v % 3;
    if (kind === 0) {
      const b1 = [12, 16, 20, 24, 28][Math.floor(v / 3) % 5]!;
      const b2 = b1 + [6, 8, 10, 12][Math.floor(v / 15) % 4]!;
      const h = [6, 8, 10, 12][Math.floor(v / 60) % 4]!;
      const area = ((b1 + b2) * h) / 2;
      const format = (n: number) => `${fmtInt(n)} m²`;
      return {
        title: "Área de terreno em formato de trapézio",
        topic: "Geometria plana",
        prompt: `${place} vai revitalizar uma praça com formato de trapézio cujas bases paralelas medem ${b1} m e ${b2} m, com distância perpendicular de ${h} m entre elas. Qual é a área total dessa praça?`,
        correct: format(area),
        distractors: makeUniqueNumericDistractors(
          area,
          [(b1 + b2) * h, b1 * h, b2 * h, area + h * 2],
          format,
          10,
        ),
        explanation: [
          `A área do trapézio é dada por A = (B + b) · h ÷ 2.`,
          `Substituindo os valores: (${b2} + ${b1}) × ${h} ÷ 2 = ${format(area)}.`,
        ],
      };
    }
    if (kind === 1) {
      const r = [4, 5, 6, 8, 10, 12][Math.floor(v / 3) % 6]!;
      const angle = [60, 90, 120, 180][Math.floor(v / 18) % 4]!;
      const area = (3 * r * r * angle) / 360;
      const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} m²`;
      return {
        title: "Área de setor circular em jardim",
        topic: "Geometria plana",
        prompt: `${place} instalou um irrigador que cobre um setor circular de raio ${r} m e ângulo central de ${angle}°. Adotando π = 3, qual é a área irrigada?`,
        note: "Considere π = 3.",
        correct: format(area),
        distractors: makeUniqueNumericDistractors(
          area,
          [3 * r * r, (2 * 3 * r * angle) / 360, area * 2, area / 2],
          format,
          4,
        ),
        explanation: [
          `A área do círculo inteiro seria π·r² = 3 × ${r}² = ${3 * r * r} m².`,
          `Como o setor corresponde a ${angle}° / 360° da volta completa, a área irrigada é ${3 * r * r} × (${angle} ÷ 360) = ${format(area)}.`,
        ],
      };
    }
    const w1 = [40, 50, 60, 80, 100][Math.floor(v / 3) % 5]!;
    const h1 = [25, 30, 40, 50][Math.floor(v / 15) % 4]!;
    const dw = [4, 5, 6, 8][Math.floor(v / 60) % 4]!;
    const dh = [2, 3, 4, 5][Math.floor(v / 12) % 4]!;
    const diff = w1 * h1 - (w1 - dw) * (h1 - dh);
    const format = (n: number) => `${fmtInt(n)} m²`;
    return {
      title: "Redução de área em quadra retangular",
      topic: "Geometria plana",
      prompt: `${place} reformou uma quadra retangular que media ${w1} m por ${h1} m, reduzindo-a para ${w1 - dw} m por ${h1 - dh} m. Qual foi a redução na área da quadra?`,
      correct: format(diff),
      distractors: makeUniqueNumericDistractors(
        diff,
        [dw * dh, w1 * dh, h1 * dw, diff + dw * dh],
        format,
        10,
      ),
      explanation: [
        `A área original era ${w1} × ${h1} = ${fmtInt(w1 * h1)} m², e a nova área é ${w1 - dw} × ${h1 - dh} = ${fmtInt((w1 - dw) * (h1 - dh))} m².`,
        `A redução de área corresponde a ${fmtInt(w1 * h1)} − ${fmtInt((w1 - dw) * (h1 - dh))} = ${format(diff)}.`,
      ],
    };
  },
  // 18. Pitágoras e trigonometria no triângulo retângulo
  (v) => {
    const triples = [
      [3, 4, 5],
      [5, 12, 13],
      [6, 8, 10],
      [8, 15, 17],
      [9, 12, 15],
      [12, 16, 20],
    ] as const;
    const [a0, b0, c0] = triples[v % triples.length]!;
    const k = [1, 2, 3, 4, 5][Math.floor(v / triples.length) % 5]!;
    const a = a0 * k;
    const b = b0 * k;
    const c = c0 * k;
    const format = (n: number) => `${fmtInt(n)} m`;
    const place = pick(PLACES, v + 16);
    return {
      title: "Comprimento de rampa pelo Teorema de Pitágoras",
      topic: "Teorema de Pitágoras",
      prompt: `${place} construiu uma rampa reta de acesso que vence um desnível vertical de ${a} m ao longo de uma projeção horizontal de ${b} m. Qual é o comprimento inclinado dessa rampa?`,
      correct: format(c),
      distractors: makeUniqueNumericDistractors(c, [a + b, b - a, c + 2, c - 2], format, 2),
      explanation: [
        `O desnível e a projeção horizontal formam os catetos de um triângulo retângulo.`,
        `Pelo Teorema de Pitágoras: L² = ${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}, logo L = ${format(c)}.`,
      ],
    };
  },
  // 19. Geometria espacial — volume em litros (prisma e cilindro)
  (v) => {
    const place = pick(PLACES, v + 17);
    if (v % 2 === 0) {
      const r = [1, 2, 3, 4][Math.floor(v / 2) % 4]!;
      const h = [2, 3, 4, 5, 6][Math.floor(v / 8) % 5]!;
      const volM3 = 3 * r * r * h;
      const volL = volM3 * 1000;
      const format = (n: number) => `${fmtInt(n)} L`;
      return {
        title: "Capacidade de reservatório cilíndrico",
        topic: "Geometria espacial",
        prompt: `${place} instalou um reservatório cilíndrico de raio interno ${r} m e altura ${h} m. Usando π = 3 e sabendo que 1 m³ equivale a 1.000 L, qual é a capacidade máxima desse reservatório?`,
        note: "Considere π = 3 e 1 m³ = 1.000 L.",
        correct: format(volL),
        distractors: makeUniqueNumericDistractors(
          volL,
          [2 * 3 * r * h * 1000, volL / 10, volL / 2, volL * 2],
          format,
          1000,
        ),
        explanation: [
          `O volume do cilindro é V = π·r²·h = 3 × ${r}² × ${h} = ${volM3} m³.`,
          `Convertendo para litros (× 1.000), a capacidade é ${format(volL)}.`,
        ],
      };
    }
    const c = [2, 3, 4, 5][Math.floor(v / 2) % 4]!;
    const l = [2, 3, 4][Math.floor(v / 8) % 3]!;
    const h = [1.5, 2, 2.5, 3][Math.floor(v / 24) % 4]!;
    const volL = c * l * h * 1000;
    const format = (n: number) => `${fmtInt(n)} L`;
    return {
      title: "Volume de cisterna em formato de bloco retangular",
      topic: "Geometria espacial",
      prompt: `${place} construiu uma cisterna retangular com ${c} m de comprimento, ${l} m de largura e ${fmtDec(h, 1)} m de profundidade. Quantos litros de água cabem na cisterna completamente cheia?`,
      note: "Considere 1 m³ = 1.000 L.",
      correct: format(volL),
      distractors: makeUniqueNumericDistractors(
        volL,
        [(c + l + h) * 1000, volL / 10, volL / 2, volL + 2000],
        format,
        1000,
      ),
      explanation: [
        `O volume em metros cúbicos é V = ${c} × ${l} × ${fmtDec(h, 1)} = ${fmtDec(c * l * h, 1)} m³.`,
        `Como 1 m³ = 1.000 L, a cisterna comporta ${format(volL)}.`,
      ],
    };
  },
  // 20. Sistemas lineares do 1º grau
  (v) => {
    const x = [20, 30, 40, 50, 60][v % 5]!;
    const y = [15, 25, 35, 45][Math.floor(v / 5) % 4]!;
    const pInteira = [40, 50, 60, 80][Math.floor(v / 20) % 4]!;
    const pMeia = pInteira / 2;
    const totalTickets = x + y;
    const totalRevenue = x * pInteira + y * pMeia;
    const format = (n: number) => `${fmtInt(n)} ingressos`;
    const place = pick(PLACES, v + 18);
    return {
      title: "Sistemas lineares na venda de ingressos",
      topic: "Sistemas lineares",
      prompt: `${place} vendeu ${totalTickets} ingressos para uma apresentação, arrecadando ${fmtMoney(totalRevenue)}. Cada ingresso inteiro custou ${fmtMoney(pInteira)} e cada meia-entrada custou ${fmtMoney(pMeia)}. Quantos ingressos inteiros foram vendidos?`,
      correct: format(x),
      distractors: makeUniqueNumericDistractors(
        x,
        [y, Math.round(totalTickets / 2), x + 10, x - 10],
        format,
        5,
      ),
      explanation: [
        `Sendo x os ingressos inteiros e y as meias, temos x + y = ${totalTickets} e ${pInteira}x + ${pMeia}y = ${totalRevenue}.`,
        `Substituindo y = ${totalTickets} − x, obtém-se ${pMeia}x = ${totalRevenue - pMeia * totalTickets}, logo x = ${format(x)}.`,
      ],
    };
  },
];

export function buildMatematicaStyleQuestions(includeExplanations: boolean): Question[] {
  const target = STYLE_SUBJECT_QUOTAS["Matemática"];
  const drafts: QuestionDraft[] = [];
  for (let i = 0; i < target; i += 1) {
    const gen = GENERATORS[i % GENERATORS.length]!;
    const variant = Math.floor(i / GENERATORS.length);
    drafts.push(gen(variant));
  }
  return finalizeStyleQuestions(
    drafts,
    {
      prefix: "mat",
      area: "Matemática",
      subject: "Matemática",
      day: 2,
      booklet: "Banco Estilo ENEM · Matemática",
      seed: 202601,
    },
    includeExplanations,
  );
}

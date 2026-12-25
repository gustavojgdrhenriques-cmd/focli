import type { Question } from "../catalog";
import {
  buildConceptualDrafts,
  finalizeStyleQuestions,
  fmtDec,
  fmtInt,
  fmtMoney,
  makeUniqueNumericDistractors,
  pick,
  STYLE_SUBJECT_QUOTAS,
  type ConceptualTheme,
  type QuestionDraft,
} from "./helpers";

const CONTEXTS = [
  "Em uma rodovia federal monitorada por sensores,",
  "Durante um teste de laboratório escolar,",
  "Em uma residência brasileira equipada com medidor digital,",
  "No projeto de eficiência energética de um hospital,",
  "Em uma estação de bombeamento municipal,",
  "Durante uma aula prática de Física aplicada,",
  "Em um centro esportivo universitário,",
  "Na inspeção técnica de uma pequena indústria,",
];

const QUANTITATIVE_PHYSICS: readonly ((v: number) => QuestionDraft)[] = [
  // 1. Velocidade média e conversão km/h <-> m/s
  (v) => {
    const vmKmh = [54, 72, 90, 108, 36, 126][v % 6]!;
    const vmMs = vmKmh / 3.6;
    const secs = [10, 15, 20, 25, 30, 40][Math.floor(v / 6) % 6]!;
    const dist = vmMs * secs;
    const format = (n: number) => `${fmtInt(n)} m`;
    return {
      title: "Deslocamento com conversão de velocidade",
      topic: "Cinemática e velocidade média",
      prompt: `${pick(CONTEXTS, v)} um veículo mantém velocidade escalar constante de ${vmKmh} km/h ao longo de um trecho retilíneo. Qual distância ele percorre em ${secs} segundos?`,
      correct: format(dist),
      distractors: makeUniqueNumericDistractors(
        dist,
        [vmKmh * secs, vmKmh * 3.6 * secs, dist / 2, dist + vmMs * 5],
        format,
        25,
      ),
      explanation: [
        `Convertendo para metros por segundo: ${vmKmh} ÷ 3,6 = ${fmtInt(vmMs)} m/s.`,
        `Em movimento uniforme, Δs = v·Δt = ${fmtInt(vmMs)} × ${secs} = ${format(dist)}.`,
      ],
    };
  },
  // 2. MRUV — frenagem de segurança
  (v) => {
    const v0 = [10, 12, 16, 18, 20, 24, 30][v % 7]!;
    const a = [2, 3, 4, 5, 6][Math.floor(v / 7) % 5]!;
    const dist = (v0 * v0) / (2 * a);
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} m`;
    return {
      title: "Distância de frenagem no trânsito",
      topic: "Movimento uniformemente variado",
      prompt: `${pick(CONTEXTS, v + 1)} um automóvel trafega a ${v0} m/s quando o motorista aciona os freios, imprimindo desaceleração constante de ${a} m/s² até parar. Qual distância o veículo percorre durante a frenagem?`,
      correct: format(dist),
      distractors: makeUniqueNumericDistractors(
        dist,
        [dist * 2, v0 / a, (v0 * a) / 2, dist + v0],
        format,
        5,
      ),
      explanation: [
        `Pela equação de Torricelli (v² = v₀² − 2·a·Δs) com v = 0, temos Δs = v₀² ÷ (2a).`,
        `Substituindo: Δs = ${v0}² ÷ (2 × ${a}) = ${v0 * v0} ÷ ${2 * a} = ${format(dist)}.`,
      ],
    };
  },
  // 3. Queda livre
  (v) => {
    const t = [2, 3, 4, 5, 6][v % 5]!;
    const g = 10;
    const h = (g * t * t) / 2;
    const vf = g * t;
    const askSpeed = v % 2 === 1;
    if (askSpeed) {
      const format = (n: number) => `${fmtInt(n)} m/s`;
      return {
        title: "Velocidade final em queda livre",
        topic: "Queda livre e gravidade",
        prompt: `${pick(CONTEXTS, v + 2)} um objeto é solto a partir do repouso e cai em queda livre durante ${t} s, desprezando-se a resistência do ar. Qual é sua velocidade ao final desse intervalo?`,
        note: "Considere g = 10 m/s².",
        correct: format(vf),
        distractors: makeUniqueNumericDistractors(vf, [h, g * t * 2, vf / 2, vf + 10], format, 5),
        explanation: [
          `Na queda livre a partir do repouso (v₀ = 0), vale v = g·t.`,
          `Portanto, v = 10 × ${t} = ${format(vf)}.`,
        ],
      };
    }
    const format = (n: number) => `${fmtInt(n)} m`;
    return {
      title: "Altura de queda livre",
      topic: "Queda livre e gravidade",
      prompt: `${pick(CONTEXTS, v + 2)} uma esfera é abandonada do repouso do alto de uma torre e leva ${t} s para atingir o solo, desprezando-se a resistência do ar. Qual é a altura aproximada da torre?`,
      note: "Considere g = 10 m/s².",
      correct: format(h),
      distractors: makeUniqueNumericDistractors(h, [g * t, g * t * t, h / 2, h + 15], format, 10),
      explanation: [
        `Em queda livre a partir do repouso, h = g·t² ÷ 2.`,
        `Substituindo g = 10 m/s² e t = ${t} s: h = 10 × ${t * t} ÷ 2 = ${format(h)}.`,
      ],
    };
  },
  // 4. Segunda Lei de Newton e atrito
  (v) => {
    const m = [4, 5, 6, 8, 10, 12, 15][v % 7]!;
    const f = [30, 40, 50, 60, 80, 100][Math.floor(v / 7) % 6]!;
    const fat = [6, 10, 12, 16, 20][Math.floor(v / 42) % 5]!;
    const fres = Math.max(f - fat, 4);
    const a = fres / m;
    const format = (n: number) => `${fmtDec(n, 1)} m/s²`;
    return {
      title: "Aceleração sob força resultante com atrito",
      topic: "Leis de Newton e atrito",
      prompt: `${pick(CONTEXTS, v + 3)} uma caixa de massa ${m} kg sobre um piso horizontal recebe uma força horizontal de ${f} N enquanto atua uma força de atrito contrária de ${fat} N. Qual é o módulo da aceleração adquirida pela caixa?`,
      correct: format(a),
      distractors: makeUniqueNumericDistractors(
        a,
        [f / m, (f + fat) / m, fres * m, fat / m],
        format,
        0.5,
      ),
      explanation: [
        `A força resultante horizontal é F_R = ${f} − ${fat} = ${fres} N.`,
        `Pela 2ª Lei de Newton (F_R = m·a), temos a = ${fres} ÷ ${m} = ${format(a)}.`,
      ],
    };
  },
  // 5. Trabalho e potência mecânica (elevação de carga)
  (v) => {
    const m = [40, 50, 60, 80, 100, 120, 150][v % 7]!;
    const h = [4, 5, 6, 8, 10, 12][Math.floor(v / 7) % 6]!;
    const t = [4, 5, 8, 10, 20][Math.floor(v / 42) % 5]!;
    const pot = (m * 10 * h) / t;
    const format = (n: number) => `${fmtInt(n)} W`;
    return {
      title: "Potência mecânica para erguer uma carga",
      topic: "Trabalho e potência mecânica",
      prompt: `${pick(CONTEXTS, v + 4)} um motor elétrico ergue verticalmente, com velocidade constante, uma carga de ${m} kg a uma altura de ${h} m em ${t} s. Qual é a potência útil desenvolvida pelo motor?`,
      note: "Considere g = 10 m/s².",
      correct: format(pot),
      distractors: makeUniqueNumericDistractors(
        pot,
        [m * 10 * h, (m * h) / t, pot * 2, pot / 2],
        format,
        50,
      ),
      explanation: [
        `O trabalho útil corresponde ao ganho de energia potencial: τ = m·g·h = ${m} × 10 × ${h} = ${fmtInt(m * 10 * h)} J.`,
        `Dividindo pelo tempo (${t} s), a potência é P = ${fmtInt(m * 10 * h)} ÷ ${t} = ${format(pot)}.`,
      ],
    };
  },
  // 6. Consumo de energia elétrica em kWh (campeão de incidência no ENEM!)
  (v) => {
    const watts = [1500, 2000, 2400, 3000, 4000, 4500, 5400][v % 7]!;
    const minPerDay = [15, 20, 30, 40, 60][Math.floor(v / 7) % 5]!;
    const days = 30;
    const kwh = (watts / 1000) * (minPerDay / 60) * days;
    const tariff = [0.8, 0.9, 1.0][Math.floor(v / 35) % 3]!;
    const cost = kwh * tariff;
    if (v % 2 === 0) {
      const format = (n: number) => `${fmtDec(n, 1)} kWh`;
      return {
        title: "Consumo mensal de energia elétrica em kWh",
        topic: "Potência e consumo elétrico",
        prompt: `${pick(CONTEXTS, v + 5)} um chuveiro elétrico de potência ${fmtInt(watts)} W permanece ligado por ${minPerDay} minutos todos os dias durante um mês de ${days} dias. Qual é o consumo mensal de energia elétrica desse aparelho?`,
        correct: format(kwh),
        distractors: makeUniqueNumericDistractors(
          kwh,
          [kwh * 60, kwh / 10, (watts / 1000) * days, kwh * 2],
          format,
          5,
        ),
        explanation: [
          `A potência em quilowatts é ${fmtInt(watts)} ÷ 1.000 = ${fmtDec(watts / 1000, 1)} kW.`,
          `Em ${days} dias, o tempo total é (${minPerDay} × ${days}) ÷ 60 = ${fmtDec((minPerDay * days) / 60, 1)} h.`,
          `O consumo mensal é E = P·Δt = ${fmtDec(watts / 1000, 1)} × ${fmtDec((minPerDay * days) / 60, 1)} = ${format(kwh)}.`,
        ],
      };
    }
    return {
      title: "Custo mensal de eletrodoméstico na conta de luz",
      topic: "Potência e consumo elétrico",
      prompt: `${pick(CONTEXTS, v + 5)} um aparelho de ${fmtInt(watts)} W funciona ${minPerDay} minutos por dia durante ${days} dias. Se a tarifa de energia elétrica é de ${fmtMoney(tariff)} por kWh, qual é o custo mensal de uso desse aparelho?`,
      correct: fmtMoney(cost),
      distractors: makeUniqueNumericDistractors(
        cost,
        [kwh, cost * 2, cost / 2, cost + tariff * 10],
        fmtMoney,
        5,
      ),
      explanation: [
        `O consumo mensal é (${fmtDec(watts / 1000, 1)} kW) × (${fmtDec((minPerDay * days) / 60, 1)} h) = ${fmtDec(kwh, 1)} kWh.`,
        `Multiplicando pela tarifa de ${fmtMoney(tariff)}/kWh, o custo é ${fmtMoney(cost)}.`,
      ],
    };
  },
  // 7. Lei de Ohm e corrente nominal para disjuntor
  (v) => {
    const u = [110, 127, 220][v % 3]!;
    const i = [5, 10, 15, 20, 25, 30][Math.floor(v / 3) % 6]!;
    const p = u * i;
    const format = (n: number) => `${fmtInt(n)} A`;
    return {
      title: "Dimensionamento de corrente elétrica em circuito",
      topic: "Eletrodinâmica e Lei de Ohm",
      prompt: `${pick(CONTEXTS, v + 6)} um aquecedor de potência nominal ${fmtInt(p)} W é conectado corretamente a uma rede elétrica de ${u} V. Qual é a intensidade da corrente elétrica que atravessa o aparelho em operação normal?`,
      correct: format(i),
      distractors: makeUniqueNumericDistractors(i, [i * 2, i / 2, p / 1000, i + 5], format, 2),
      explanation: [
        `A relação entre potência, tensão e corrente é P = U·i.`,
        `Isolando a corrente: i = ${fmtInt(p)} ÷ ${u} = ${format(i)}.`,
      ],
    };
  },
  // 8. Associação de resistores (série e paralelo)
  (v) => {
    const parallel = v % 2 === 0;
    const r1 = [6, 10, 12, 15, 20, 30][Math.floor(v / 2) % 6]!;
    const r2 = [6, 10, 12, 15, 20, 30][Math.floor(v / 12) % 6]!;
    if (parallel) {
      const req = (r1 * r2) / (r1 + r2);
      const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} Ω`;
      return {
        title: "Resistência equivalente em associação paralela",
        topic: "Associação de resistores",
        prompt: `${pick(CONTEXTS, v + 7)} dois resistores ôhmicos de ${r1} Ω e ${r2} Ω são associados em paralelo entre os terminais de uma fonte. Qual é a resistência equivalente desse conjunto?`,
        correct: format(req),
        distractors: makeUniqueNumericDistractors(
          req,
          [r1 + r2, (r1 + r2) / 2, Math.abs(r1 - r2) || r1, req * 2],
          format,
          2,
        ),
        explanation: [
          `Para dois resistores em paralelo, R_eq = (R₁·R₂) ÷ (R₁ + R₂).`,
          `Calculando: (${r1} × ${r2}) ÷ (${r1} + ${r2}) = ${format(req)}, sempre menor que o menor resistor individual.`,
        ],
      };
    }
    const req = r1 + r2;
    const u = req * [1, 2, 3][Math.floor(v / 24) % 3]!;
    const i = u / req;
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} A`;
    return {
      title: "Corrente em circuito resistivo em série",
      topic: "Associação de resistores",
      prompt: `${pick(CONTEXTS, v + 7)} dois resistores de ${r1} Ω e ${r2} Ω são ligados em série a uma bateria ideal de ${u} V. Qual é a corrente elétrica que percorre o circuito?`,
      correct: format(i),
      distractors: makeUniqueNumericDistractors(i, [u / r1, u / r2, i * 2, i + 1], format, 0.5),
      explanation: [
        `Em série, a resistência equivalente é a soma: R_eq = ${r1} + ${r2} = ${req} Ω.`,
        `Pela Lei de Ohm, i = U ÷ R_eq = ${u} ÷ ${req} = ${format(i)}.`,
      ],
    };
  },
  // 9. Calorimetria — calor sensível
  (v) => {
    const mass = [200, 300, 400, 500, 600, 800, 1000][v % 7]!;
    const t0 = [20, 25, 30][Math.floor(v / 7) % 3]!;
    const dt = [20, 30, 40, 50, 60][Math.floor(v / 21) % 5]!;
    const tf = t0 + dt;
    const kcal = (mass * 1 * dt) / 1000;
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} kcal`;
    return {
      title: "Calor sensível no aquecimento de água",
      topic: "Calorimetria",
      prompt: `${pick(CONTEXTS, v + 8)} deseja-se aquecer ${fmtInt(mass)} g de água líquida de ${t0} °C até ${tf} °C. Sabendo que o calor específico da água é 1 cal/(g·°C), qual quantidade de calor a água deve absorver?`,
      note: "1 kcal = 1.000 cal.",
      correct: format(kcal),
      distractors: makeUniqueNumericDistractors(
        kcal,
        [(mass * tf) / 1000, (mass * t0) / 1000, kcal * 2, kcal / 2],
        format,
        4,
      ),
      explanation: [
        `A variação de temperatura é ΔT = ${tf} − ${t0} = ${dt} °C.`,
        `Pela equação fundamental da calorimetria, Q = m·c·ΔT = ${mass} × 1 × ${dt} = ${fmtInt(mass * dt)} cal = ${format(kcal)}.`,
      ],
    };
  },
  // 10. Ondulatória — equação fundamental v = λ·f
  (v) => {
    const inWater = v % 2 === 1;
    const idx = Math.floor(v / 2);
    const speed = inWater ? 1500 : 340;
    const medium = inWater ? "na água a 1.500 m/s" : "no ar com velocidade de 340 m/s";
    const freqs = inWater
      ? [300, 500, 600, 750, 1000, 1200, 1500, 2000, 2500, 3000]
      : [100, 170, 200, 250, 340, 400, 500, 680, 850, 1000];
    const f = freqs[idx % freqs.length]!;
    const lambda = speed / f;
    const format = (n: number) => `${fmtDec(n, 2)} m`;
    return {
      title: "Comprimento de onda sonora",
      topic: "Ondulatória e acústica",
      prompt: `${pick(CONTEXTS, v + Math.floor(idx / freqs.length))} um emissor produz uma onda sonora de frequência ${fmtInt(f)} Hz que se propaga ${medium}. Qual é o comprimento de onda desse som?`,
      correct: format(lambda),
      distractors: makeUniqueNumericDistractors(
        lambda,
        [f / speed, lambda * 2, lambda / 2, lambda * 10],
        format,
        0.15,
      ),
      explanation: [
        `Pela equação fundamental da ondulatória, v = λ·f, logo λ = v ÷ f.`,
        `Substituindo: λ = ${fmtInt(speed)} ÷ ${fmtInt(f)} = ${format(lambda)}.`,
      ],
    };
  },
  // 11. Hidrostática — pressão hidrostática e empuxo
  (v) => {
    const depth = [5, 10, 15, 20, 25, 30, 40][v % 7]!;
    const pAtm = 1;
    const pTotal = pAtm + depth / 10;
    const format = (n: number) => `${fmtDec(n, 1)} atm`;
    return {
      title: "Pressão total em mergulho subaquático",
      topic: "Hidrostática",
      prompt: `${pick(CONTEXTS, v + 10)} um equipamento submerso opera a ${depth} m de profundidade em água doce (densidade 1.000 kg/m³), onde a pressão atmosférica na superfície é 1,0 atm (1,0 × 10⁵ Pa). Qual é a pressão total suportada pelo equipamento?`,
      note: "Considere g = 10 m/s² e 1 atm = 1,0 × 10⁵ Pa.",
      correct: format(pTotal),
      distractors: makeUniqueNumericDistractors(
        pTotal,
        [depth / 10, pTotal + 1, pTotal * 2, depth],
        format,
        0.5,
      ),
      explanation: [
        `A cada 10 m de profundidade em água, a pressão hidrostática aumenta 1,0 atm (d·g·h = 10³ × 10 × 10 = 10⁵ Pa).`,
        `Somando a pressão atmosférica da superfície: P_total = 1,0 + ${fmtDec(depth / 10, 1)} = ${format(pTotal)}.`,
      ],
    };
  },
  // 12. Rendimento de máquina térmica
  (v) => {
    const qQuente = [400, 500, 600, 800, 1000, 1200][v % 6]!;
    const rendPct = [20, 25, 30, 35, 40, 45][Math.floor(v / 6) % 6]!;
    const trabalho = (qQuente * rendPct) / 100;
    const qFria = qQuente - trabalho;
    const askRejected = v % 2 === 1;
    const format = (n: number) => `${fmtInt(n)} J`;
    if (askRejected) {
      return {
        title: "Calor rejeitado em máquina térmica",
        topic: "Termodinâmica",
        prompt: `${pick(CONTEXTS, v + 11)} uma máquina térmica recebe ${fmtInt(qQuente)} J de calor da fonte quente em cada ciclo e opera com rendimento de ${rendPct}%. Quanto calor é rejeitado para a fonte fria por ciclo?`,
        correct: format(qFria),
        distractors: makeUniqueNumericDistractors(
          qFria,
          [trabalho, qQuente, qFria - 50, qQuente + trabalho],
          format,
          40,
        ),
        explanation: [
          `O trabalho útil por ciclo é ${rendPct}% de ${fmtInt(qQuente)} J = ${fmtInt(trabalho)} J.`,
          `Pela 1ª Lei da Termodinâmica, o restante vai para a fonte fria: ${fmtInt(qQuente)} − ${fmtInt(trabalho)} = ${format(qFria)}.`,
        ],
      };
    }
    return {
      title: "Trabalho útil de máquina térmica",
      topic: "Termodinâmica",
      prompt: `${pick(CONTEXTS, v + 11)} um motor térmico absorve ${fmtInt(qQuente)} J da fonte quente a cada ciclo e converte ${rendPct}% dessa energia em trabalho mecânico. Qual é o trabalho realizado em um ciclo?`,
      correct: format(trabalho),
      distractors: makeUniqueNumericDistractors(
        trabalho,
        [qFria, qQuente, trabalho / 2, trabalho + 100],
        format,
        30,
      ),
      explanation: [
        `O rendimento é a razão η = τ ÷ Q_quente.`,
        `Assim, τ = ${fmtDec(rendPct / 100, 2)} × ${fmtInt(qQuente)} = ${format(trabalho)}.`,
      ],
    };
  },
];

const PHYSICS_CONCEPTUAL_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Efeito Doppler",
    concept: "efeito Doppler em ondas sonoras",
    shortTitle: "Efeito Doppler na aproximação",
    definition:
      "alteração na frequência percebida de uma onda devido ao movimento relativo entre fonte e observador",
    mechanism:
      "Durante a aproximação entre a fonte sonora e o observador, as frentes de onda chegam em intervalos menores, elevando a frequência percebida (som mais agudo).",
    exampleCase:
      "Uma ambulância com sirene acionada aproxima-se rapidamente de um pedestre parado na calçada.",
    realImpact:
      "O mesmo princípio permite que radares meçam velocidades de veículos e exames de ultrassom avaliem o fluxo sanguíneo.",
    contrastingConcept: "variação da velocidade do som no ar",
    distractors: [
      "A velocidade do som no ar dobra enquanto a fonte se aproxima.",
      "O comprimento de onda percebido aumenta, deixando o som mais grave.",
      "A amplitude da onda cai a zero por interferência destrutiva total.",
      "A frequência emitida pelo alto-falante muda fisicamente dentro da sirene.",
      "A onda sonora transforma-se em onda transversal ao se propagar no ar.",
      "O fenômeno só ocorre no vácuo, onde não há moléculas de ar.",
    ],
    keyDetail:
      "A velocidade de propagação no meio permanece constante; altera-se a frequência aparente percebida pelo observador.",
  },
  {
    topic: "Óptica geométrica e visão",
    concept: "correção da miopia com lentes divergentes",
    shortTitle: "Lentes corretivas para miopia",
    definition: "defeito refrativo em que a imagem de objetos distantes se forma antes da retina",
    mechanism:
      "Uma lente divergente (de bordas mais espessas) afasta os raios de luz antes de entrarem no olho, deslocando a imagem focalizada exatamente sobre a retina.",
    exampleCase:
      "Um estudante relata dificuldade para ler o quadro à distância, mas enxerga com nitidez textos próximos.",
    realImpact:
      "O uso adequado de lentes divergentes restaura a nitidez para objetos distantes sem alterar a estrutura anatômica da retina.",
    contrastingConcept: "hipermetropia corrigida por lentes convergentes",
    distractors: [
      "Utilizar lente convergente para aproximar ainda mais o foco da córnea.",
      "Aplicar um espelho plano para inverter a imagem antes da pupila.",
      "Substituir a refração da luz pela difração em fendas estreitas.",
      "Aumentar a curvatura do cristalino com lente biconvexa.",
      "Bloquear os raios luminosos periféricos com filtros polarizadores.",
      "Formar a imagem atrás da retina para compensar o alongamento ocular.",
    ],
    keyDetail:
      "Na miopia, o globo ocular alongado ou o excesso de convergência exige uma lente divergente para levar o foco até a retina.",
  },
  {
    topic: "Propagação de calor",
    concept: "convecção térmica em fluidos",
    shortTitle: "Convecção térmica no cotidiano",
    definition:
      "transferência de calor acompanhada pelo deslocamento de massas fluidas devido a diferenças de densidade",
    mechanism:
      "O fluido aquecido expande-se, fica menos denso e sobe, enquanto o fluido mais frio e denso desce, formando correntes de convecção.",
    exampleCase:
      "Em sistemas de climatização residencial, o aparelho de ar-condicionado é instalado próximo ao teto do ambiente.",
    realImpact:
      "A posição elevada do ar-condicionado facilita a descida do ar frio e a subida do ar quente, resfriando o cômodo de maneira mais uniforme.",
    contrastingConcept: "condução térmica exclusiva em sólidos",
    distractors: [
      "O ar frio sobe naturalmente por ser menos denso que o ar aquecido.",
      "O calor se transfere no ar exclusivamente por radiação infravermelha no vácuo.",
      "A convecção dispensa qualquer diferença de densidade entre camadas de fluido.",
      "O ar-condicionado é colocado no alto apenas para reduzir o atrito elétrico nos fios.",
      "A transferência térmica em gases ocorre sem deslocamento de matéria.",
      "O resfriamento exige contato direto entre o evaporador e o piso da sala.",
    ],
    keyDetail:
      "Correntes de convecção ocorrem em líquidos e gases (como na atmosfera, em geladeiras e aquecedores solares), nunca no vácuo.",
  },
  {
    topic: "Eletromagnetismo",
    concept: "indução eletromagnética de Faraday",
    shortTitle: "Indução eletromagnética e geradores",
    definition:
      "geração de força eletromotriz em um circuito submetido à variação do fluxo magnético",
    mechanism:
      "Sempre que o fluxo magnético que atravessa uma espira varia no tempo, surge uma corrente elétrica induzida no condutor.",
    exampleCase:
      "Em usinas hidrelétricas e eólicas, a rotação de turbinas gira ímãs ou bobinas para produzir eletricidade em larga escala.",
    realImpact:
      "A indução eletromagnética fundamenta geradores, transformadores de tensão e fogões de indução modernos.",
    contrastingConcept: "corrente contínua gerada por campo magnético estático",
    distractors: [
      "Um ímã completamente parado dentro de uma bobina fixa gera corrente constante indefinidamente.",
      "Transformadores funcionam com corrente contínua estável porque o fluxo não precisa variar.",
      "A eletricidade surge do atrito mecânico direto entre a água e os fios de cobre.",
      "A força eletromotriz depende apenas da massa do ímã, independentemente do movimento.",
      "A indução eletromagnética elimina completamente a resistência elétrica dos cabos.",
      "Campos magnéticos estacionários criam cargas elétricas a partir do nada.",
    ],
    keyDetail:
      "Sem variação do fluxo magnético no tempo não há corrente induzida; por isso transformadores operam em corrente alternada.",
  },
  {
    topic: "Impulso e segurança veicular",
    concept: "teorema do impulso em colisões",
    shortTitle: "Airbags e tempo de impacto",
    definition:
      "relação entre o impulso aplicado e a variação da quantidade de movimento de um corpo (I = F·Δt = ΔQ)",
    mechanism:
      "Para a mesma variação de quantidade de movimento, aumentar o intervalo de tempo da frenagem reduz proporcionalmente a força média de impacto.",
    exampleCase:
      "Cintos de segurança, airbags e zonas de deformação programada são projetados para proteger ocupantes em colisões frontais.",
    realImpact:
      "A redução da força máxima sobre o corpo humano diminui drasticamente a gravidade das lesões em acidentes.",
    contrastingConcept: "aumento da rigidez total da carroceria para parar instantaneamente",
    distractors: [
      "O airbag zera a quantidade de movimento antes mesmo de a colisão começar.",
      "A deformação da carroceria diminui o tempo de impacto para elevar a força média.",
      "Quanto mais rígida e indeformável a frente do carro, menor a desaceleração nos ocupantes.",
      "O cinto de segurança elimina a massa dos passageiros durante a freada.",
      "O impulso necessário para frear o passageiro torna-se nulo com o uso do airbag.",
      "A força de impacto independe do intervalo de tempo da desaceleração.",
    ],
    keyDetail:
      "Como ΔQ é fixo entre a velocidade inicial e o repouso, prolongar Δt reduz F_média = ΔQ / Δt.",
  },
  {
    topic: "Fenômenos ondulatórios",
    concept: "ressonância mecânica e acústica",
    shortTitle: "Ressonância em sistemas oscilantes",
    definition:
      "amplificação da amplitude de oscilação quando a frequência externa coincide com a frequência natural do sistema",
    mechanism:
      "A transferência de energia torna-se máxima quando a fonte externa excita o corpo exatamente na sua frequência natural de vibração.",
    exampleCase:
      "Projetistas de pontes e instrumentos musicais calculam frequências naturais para evitar vibrações destrutivas ou reforçar sons desejados.",
    realImpact:
      "A ressonância explica desde a sintonia de estações de rádio e o aquecimento no micro-ondas até falhas estruturais sob ventos periódicos.",
    contrastingConcept: "reflexão simples de ondas em obstáculos rígidos",
    distractors: [
      "A ressonância ocorre apenas quando a frequência externa é igual a zero.",
      "O fenômeno reduz a amplitude das vibrações ao anular a frequência natural.",
      "A transferência de energia máxima exige frequências completamente incompatíveis.",
      "Apenas ondas luminosas no vácuo podem apresentar ressonância.",
      "A ressonância transforma ondas mecânicas em corrente elétrica contínua.",
      "Pontes oscilam em ressonância somente quando a temperatura cai abaixo de 0 °C.",
    ],
    keyDetail:
      "Na ressonância, pequenas forças periódicas na frequência natural acumulam energia e geram grandes amplitudes.",
  },
  {
    topic: "Blindagem eletrostática",
    concept: "Gaiola de Faraday e campo elétrico nulo",
    shortTitle: "Blindagem eletrostática em veículos",
    definition:
      "distribuição de cargas elétricas na superfície externa de um condutor em equilíbrio eletrostático, mantendo o campo interno nulo",
    mechanism:
      "As cargas excedentes acumulam-se na parte externa da carcaça metálica, impedindo a penetração do campo elétrico no interior.",
    exampleCase:
      "Durante uma tempestade com descargas atmosféricas, permanecer dentro de um carro com janelas fechadas protege os ocupantes.",
    realImpact:
      "O mesmo princípio protege cabos coaxiais, equipamentos hospitalares sensíveis e aeronaves atingidas por raios.",
    contrastingConcept: "isolamento causado exclusivamente pelos pneus de borracha",
    distractors: [
      "A proteção ocorre exclusivamente porque os pneus de borracha impedem qualquer descarga até o solo.",
      "As cargas elétricas do raio concentram-se no centro geométrico interno da cabine.",
      "O campo elétrico no interior de um condutor oco dobra durante a descarga.",
      "A carcaça metálica anula a gravidade local em torno do automóvel.",
      "Os vidros absorvem toda a energia elétrica e a convertem em campo magnético estático.",
      "A blindagem só funciona quando o veículo está em alta velocidade.",
    ],
    keyDetail:
      "Os pneus molhados não isolam um raio de milhões de volts; quem protege é a carcaça metálica funcionando como Gaiola de Faraday.",
  },
  {
    topic: "Refração e fibras ópticas",
    concept: "reflexão interna total em fibras ópticas",
    shortTitle: "Reflexão interna total na comunicação",
    definition:
      "retorno integral da luz ao meio mais refringente quando o ângulo de incidência supera o ângulo limite",
    mechanism:
      "A luz que viaja no núcleo de maior índice de refração incide na interface com a casca acima do ângulo crítico e reflete integralmente.",
    exampleCase:
      "Redes de internet de alta velocidade transmitem pulsos luminosos por quilômetros dentro de cabos flexíveis de fibra óptica.",
    realImpact:
      "A transmissão óptica reduz perdas de sinal, amplia a largura de banda e evita interferências eletromagnéticas.",
    contrastingConcept: "absorção difusa em fios metálicos comuns",
    distractors: [
      "A fibra óptica exige que a casca tenha índice de refração maior que o do núcleo.",
      "Os pulsos de luz atravessam a casca para o ar externo em cada curva do cabo.",
      "A reflexão interna total ocorre somente quando a luz passa do ar para o vidro.",
      "O sinal na fibra óptica propaga-se como onda sonora longitudinal.",
      "O fenômeno só acontece quando o ângulo de incidência é igual a zero grau.",
      "A fibra óptica depende de corrente elétrica contínua no vidro para guiar a luz.",
    ],
    keyDetail:
      "Para haver reflexão interna total, a luz deve tentar passar do meio mais refringente (núcleo) para o menos refringente (casca) acima do ângulo limite.",
  },
  {
    topic: "Efeito estufa e radiação",
    concept: "radiação térmica infravermelha e efeito estufa",
    shortTitle: "Radiação térmica e absorção atmosférica",
    definition:
      "absorção e reemissão de radiação infravermelha emitida pela superfície terrestre por gases atmosféricos",
    mechanism:
      "A atmosfera é relativamente transparente à luz visível solar, mas gases como CO₂ e CH₄ absorvem parte do infravermelho reemitido pela superfície aquecida.",
    exampleCase:
      "Estudos climáticos monitoram o balanço energético da Terra comparando a radiação solar incidente com a radiação infravermelha emitida.",
    realImpact:
      "Enquanto o efeito estufa natural mantém temperaturas compatíveis com a vida, sua intensificação eleva a temperatura média global.",
    contrastingConcept: "bloqueio da luz visível pela camada de ozônio",
    distractors: [
      "Os gases estufa impedem que a luz visível do Sol chegue à superfície da Terra.",
      "O aquecimento resulta da condução térmica direta do Sol pelo espaço vazio.",
      "A camada de ozônio é a única responsável pela absorção do infravermelho terrestre.",
      "A superfície da Terra emite principalmente raios X de altíssima frequência.",
      "Sem nenhum gás estufa, a temperatura média da Terra seria superior a 60 °C.",
      "O efeito estufa decorre da reflexão de ondas sonoras pelas nuvens.",
    ],
    keyDetail:
      "A superfície aquecida emite na faixa do infravermelho, faixa retida seletivamente pelos gases de efeito estufa.",
  },
  {
    topic: "Conservação de energia",
    concept: "transformações de energia em usinas hidrelétricas",
    shortTitle: "Conversões de energia em hidrelétricas",
    definition:
      "conversão sequencial de energia potencial gravitacional da água em energia cinética e depois em energia elétrica",
    mechanism:
      "A água represada em grande altura converte energia potencial gravitacional em cinética na queda, movimentando turbinas acopladas a geradores.",
    exampleCase:
      "A matriz elétrica brasileira apoia-se fortemente em reservatórios instalados em rios de planalto com grandes desníveis.",
    realImpact:
      "A potência gerada depende tanto da vazão de água quanto da altura de queda disponível na barragem.",
    contrastingConcept: "fissão nuclear em reatores térmicos",
    distractors: [
      "A água represada gera eletricidade diretamente por reação química de eletrólise.",
      "A energia elétrica na hidrelétrica provém da queima do oxigênio dissolvido no rio.",
      "Quanto menor a altura de queda da barragem, maior a energia potencial gravitacional.",
      "A turbina transforma energia elétrica em energia potencial gravitacional da água.",
      "Não há nenhuma perda térmica ou por atrito ao longo da conversão hidrelétrica.",
      "Geradores hidrelétricos operam sem necessidade de movimento mecânico.",
    ],
    keyDetail:
      "A sequência correta é: potencial gravitacional → cinética (queda/rotação) → elétrica (gerador por indução).",
  },
];

const PHYSICS_SETTINGS = [
  "Em uma análise de situações do cotidiano brasileiro,",
  "No estudo de tecnologias presentes no dia a dia,",
  "Ao investigar fenômenos físicos aplicados à engenharia e à saúde,",
  "Em uma atividade interdisciplinar de Ciências da Natureza,",
  "Considerando os princípios da Física clássica e moderna,",
  "Em um relatório técnico voltado à educação científica,",
  "Durante a avaliação de sistemas físicos reais,",
  "A partir da Matriz de Referência de Ciências da Natureza,",
];

export function buildFisicaStyleQuestions(includeExplanations: boolean): Question[] {
  const target = STYLE_SUBJECT_QUOTAS["Física"];
  const quantCount = 480;
  const conceptCount = target - quantCount;
  const drafts: QuestionDraft[] = [];
  for (let i = 0; i < quantCount; i += 1) {
    const gen = QUANTITATIVE_PHYSICS[i % QUANTITATIVE_PHYSICS.length]!;
    drafts.push(gen(Math.floor(i / QUANTITATIVE_PHYSICS.length)));
  }
  drafts.push(...buildConceptualDrafts(PHYSICS_CONCEPTUAL_THEMES, PHYSICS_SETTINGS, conceptCount));
  return finalizeStyleQuestions(
    drafts,
    {
      prefix: "fis",
      area: "Ciências da Natureza",
      subject: "Física",
      day: 2,
      booklet: "Banco Estilo ENEM · Física",
      seed: 202602,
    },
    includeExplanations,
  );
}

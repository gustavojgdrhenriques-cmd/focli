import type { Question } from "../catalog";
import {
  buildConceptualDrafts,
  finalizeStyleQuestions,
  fmtDec,
  fmtInt,
  makeUniqueNumericDistractors,
  pick,
  STYLE_SUBJECT_QUOTAS,
  type ConceptualTheme,
  type QuestionDraft,
} from "./helpers";

const LABS = [
  "Em um laboratório de controle de qualidade de alimentos,",
  "Em uma estação municipal de tratamento de água,",
  "Durante uma aula prática de Química do ensino médio,",
  "No controle sanitário de uma farmácia de manipulação,",
  "Em um projeto de monitoramento ambiental de bacias hídricas,",
  "Na análise industrial de combustíveis renováveis,",
  "Em um laboratório universitário de análise química,",
  "No controle agronômico de correção de solos,",
];

const QUANTITATIVE_CHEMISTRY: readonly ((v: number) => QuestionDraft)[] = [
  // 1. Concentração comum (g/L e mg/mL)
  (v) => {
    const conc = [2, 4, 5, 6, 8, 9, 12, 15][v % 8]!;
    const volMl = [250, 500, 750, 1000, 1500, 2000][Math.floor(v / 8) % 6]!;
    const massG = (conc * volMl) / 1000;
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 2)} g`;
    return {
      title: "Massa de soluto em solução aquosa",
      topic: "Concentração de soluções",
      prompt: `${pick(LABS, v)} preparou-se ${fmtInt(volMl)} mL de uma solução salina com concentração comum de ${conc} g/L. Qual massa de soluto foi dissolvida nessa solução?`,
      correct: format(massG),
      distractors: makeUniqueNumericDistractors(
        massG,
        [conc * volMl, massG * 10, massG / 2, massG + conc],
        format,
        1.5,
      ),
      explanation: [
        `Convertendo o volume para litros: ${fmtInt(volMl)} mL = ${fmtDec(volMl / 1000, 2)} L.`,
        `Pela definição C = m ÷ V, a massa é m = ${conc} × ${fmtDec(volMl / 1000, 2)} = ${format(massG)}.`,
      ],
    };
  },
  // 2. Diluição de soluções (C1·V1 = C2·V2)
  (v) => {
    const c1 = [2, 3, 4, 5, 6, 8][v % 6]!;
    const v1 = [50, 100, 150, 200, 250][Math.floor(v / 6) % 5]!;
    const factor = [2, 4, 5, 10][Math.floor(v / 30) % 4]!;
    const v2 = v1 * factor;
    const c2 = c1 / factor;
    const format = (n: number) => `${fmtDec(n, 2)} mol/L`;
    return {
      title: "Concentração final após diluição",
      topic: "Diluição de soluções",
      prompt: `${pick(LABS, v + 1)} adicionou-se água destilada a ${v1} mL de uma solução ${fmtDec(c1, 1)} mol/L até completar o volume final de ${fmtInt(v2)} mL. Qual é a nova concentração molar da solução?`,
      correct: format(c2),
      distractors: makeUniqueNumericDistractors(
        c2,
        [c1 * factor, c2 * 2, c1 / 2, c2 + 0.5],
        format,
        0.25,
      ),
      explanation: [
        `Na diluição, a quantidade de soluto conserva-se: C₁·V₁ = C₂·V₂.`,
        `Assim, C₂ = (${c1} × ${v1}) ÷ ${fmtInt(v2)} = ${format(c2)}.`,
      ],
    };
  },
  // 3. Estequiometria — combustão de etanol / metano / calcinação CaCO3
  (v) => {
    const reactions = [
      {
        name: "calcinação do carbonato de cálcio (CaCO₃ → CaO + CO₂)",
        reagent: "CaCO₃",
        product: "CO₂",
        mReag: 100,
        mProd: 44,
        coef: 1,
      },
      {
        name: "combustão completa do metano (CH₄ + 2 O₂ → CO₂ + 2 H₂O)",
        reagent: "CH₄",
        product: "CO₂",
        mReag: 16,
        mProd: 44,
        coef: 1,
      },
      {
        name: "combustão completa do etanol (C₂H₆O + 3 O₂ → 2 CO₂ + 3 H₂O)",
        reagent: "etanol (C₂H₆O)",
        product: "CO₂",
        mReag: 46,
        mProd: 88,
        coef: 2,
      },
      {
        name: "síntese da amônia (N₂ + 3 H₂ → 2 NH₃)",
        reagent: "N₂",
        product: "NH₃",
        mReag: 28,
        mProd: 34,
        coef: 2,
      },
    ] as const;
    const rx = reactions[v % reactions.length]!;
    const mult = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25][Math.floor(v / reactions.length) % 12]!;
    const massIn = rx.mReag * mult;
    const massOut = rx.mProd * mult;
    const format = (n: number) => `${fmtInt(n)} g`;
    return {
      title: `Estequiometria na ${rx.name.split(" (")[0]}`,
      topic: "Estequiometria",
      prompt: `${pick(LABS, v + 2)} realizou-se a reação de ${rx.name} com rendimento de 100% partindo de ${fmtInt(massIn)} g de ${rx.reagent}. Qual massa de ${rx.product} é produzida?`,
      note: `Massas molares (g/mol): H = 1; C = 12; N = 14; O = 16; Ca = 40.`,
      correct: format(massOut),
      distractors: makeUniqueNumericDistractors(
        massOut,
        [massOut / 2, massOut * 2, massIn, massOut + rx.mReag],
        format,
        12,
      ),
      explanation: [
        `Pela proporção estequiométrica balanceada, ${rx.mReag} g de ${rx.reagent} geram ${rx.mProd} g de ${rx.product}.`,
        `Para ${fmtInt(massIn)} g (${mult} mol de reagente), formam-se ${mult} × ${rx.mProd} = ${format(massOut)}.`,
      ],
    };
  },
  // 4. Estequiometria com rendimento percentual
  (v) => {
    const theoretical = [50, 80, 100, 120, 150, 200, 250, 300][v % 8]!;
    const yieldPct = [60, 70, 75, 80, 85, 90][Math.floor(v / 8) % 6]!;
    const actual = (theoretical * yieldPct) / 100;
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} g`;
    return {
      title: "Rendimento percentual em síntese química",
      topic: "Estequiometria e rendimento",
      prompt: `${pick(LABS, v + 3)} o cálculo estequiométrico de uma síntese indicava a formação teórica de ${fmtInt(theoretical)} g de produto puro. Contudo, o processo operou com rendimento real de ${yieldPct}%. Qual massa de produto foi efetivamente obtida?`,
      correct: format(actual),
      distractors: makeUniqueNumericDistractors(
        actual,
        [theoretical - actual, (theoretical * 100) / yieldPct, theoretical, actual + 15],
        format,
        10,
      ),
      explanation: [
        `O rendimento indica a fração da massa teórica efetivamente convertida em produto.`,
        `Logo, m_real = ${fmtInt(theoretical)} × ${fmtDec(yieldPct / 100, 2)} = ${format(actual)}.`,
      ],
    };
  },
  // 5. Termoquímica — energia liberada por combustível
  (v) => {
    const fuels = [
      { name: "etanol", heatKjPerG: 30 },
      { name: "gasolina", heatKjPerG: 44 },
      { name: "biodiesel", heatKjPerG: 40 },
      { name: "gás metano", heatKjPerG: 55 },
    ] as const;
    const fuel = fuels[v % fuels.length]!;
    const massG = [15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 120, 150, 200][Math.floor(v / 4) % 13]!;
    const energy = fuel.heatKjPerG * massG;
    const format = (n: number) => `${fmtInt(n)} kJ`;
    return {
      title: `Energia liberada na combustão de ${fuel.name}`,
      topic: "Termoquímica",
      prompt: `${pick(LABS, v + 4)} testou-se uma amostra de ${massG} g de ${fuel.name}, cujo poder calorífico é de ${fuel.heatKjPerG} kJ/g. Na combustão completa dessa amostra, qual quantidade de energia térmica é liberada?`,
      correct: format(energy),
      distractors: makeUniqueNumericDistractors(
        energy,
        [energy / 2, energy * 2, energy / 10, energy + fuel.heatKjPerG * 5],
        format,
        100,
      ),
      explanation: [
        `Cada grama de ${fuel.name} libera ${fuel.heatKjPerG} kJ na combustão completa.`,
        `Para ${massG} g, a energia liberada é ${massG} × ${fuel.heatKjPerG} = ${format(energy)}.`,
      ],
    };
  },
  // 6. Radioatividade — meia-vida
  (v) => {
    const m0 = [16, 32, 40, 64, 80, 96, 128, 160][v % 8]!;
    const halfLife = [3, 4, 5, 6, 8, 10][Math.floor(v / 8) % 6]!;
    const periods = [2, 3, 4][Math.floor(v / 48) % 3]!;
    const elapsed = halfLife * periods;
    const rem = m0 / 2 ** periods;
    const format = (n: number) => `${fmtDec(n, Number.isInteger(n) ? 0 : 1)} mg`;
    return {
      title: "Decaimento radioativo por meia-vida",
      topic: "Radioatividade",
      prompt: `${pick(LABS, v + 5)} um radioisótopo usado em medicina nuclear tem meia-vida de ${halfLife} horas. Partindo de uma amostra inicial de ${m0} mg, qual massa desse isótopo permanecerá ativa após ${elapsed} horas?`,
      correct: format(rem),
      distractors: makeUniqueNumericDistractors(
        rem,
        [m0 / periods, m0 - rem, rem * 2, rem / 2],
        format,
        2,
      ),
      explanation: [
        `Em ${elapsed} horas transcorrem ${elapsed} ÷ ${halfLife} = ${periods} meias-vidas.`,
        `A massa cai pela metade a cada meia-vida: ${m0} ÷ 2^${periods} = ${format(rem)}.`,
      ],
    };
  },
  // 7. Eletroquímica — ddp de pilha
  (v) => {
    const pairs = [
      { ox: "Zn²⁺/Zn", eOx: -0.76, red: "Cu²⁺/Cu", eRed: 0.34 },
      { ox: "Mg²⁺/Mg", eOx: -2.37, red: "Cu²⁺/Cu", eRed: 0.34 },
      { ox: "Fe²⁺/Fe", eOx: -0.44, red: "Ag⁺/Ag", eRed: 0.8 },
      { ox: "Al³⁺/Al", eOx: -1.66, red: "Ni²⁺/Ni", eRed: -0.25 },
      { ox: "Zn²⁺/Zn", eOx: -0.76, red: "Ag⁺/Ag", eRed: 0.8 },
      { ox: "Pb²⁺/Pb", eOx: -0.13, red: "Cu²⁺/Cu", eRed: 0.34 },
      { ox: "Mg²⁺/Mg", eOx: -2.37, red: "Fe²⁺/Fe", eRed: -0.44 },
      { ox: "Ni²⁺/Ni", eOx: -0.25, red: "Ag⁺/Ag", eRed: 0.8 },
    ] as const;
    const pair = pairs[v % pairs.length]!;
    const cells = [1, 2, 3, 4, 5, 6][Math.floor(v / pairs.length) % 6]!;
    const ddpOne = Number((pair.eRed - pair.eOx).toFixed(2));
    const ddp = Number((ddpOne * cells).toFixed(2));
    const format = (n: number) => `${fmtDec(n, 2)} V`;
    const plural =
      cells === 1
        ? "uma pilha espontânea formada pelas semicelas"
        : `${cells} pilhas idênticas ligadas em série, cada uma formada pelas semicelas`;
    return {
      title: `Cálculo de ddp na pilha ${pair.ox} e ${pair.red}`,
      topic: "Eletroquímica e pilhas",
      prompt: `${pick(LABS, v + 6)} montou-se ${plural} ${pair.ox} (E° = ${fmtDec(pair.eOx, 2)} V) e ${pair.red} (E° = ${fmtDec(pair.eRed, 2)} V) em condições padrão. Qual é a diferença de potencial (ddp) fornecida?`,
      correct: format(ddp),
      distractors: makeUniqueNumericDistractors(
        ddp,
        [Math.abs(pair.eRed + pair.eOx) * cells, ddpOne, ddp + 0.5, ddp / 2],
        format,
        0.25,
      ),
      explanation: [
        `Na pilha espontânea, o maior potencial de redução atua como cátodo (${pair.red}) e o menor como ânodo (${pair.ox}).`,
        `Para uma célula, ΔE° = E°_cátodo − E°_ânodo = ${fmtDec(pair.eRed, 2)} − (${fmtDec(pair.eOx, 2)}) = ${format(ddpOne)}.`,
        cells > 1
          ? `Com ${cells} pilhas em série, a ddp total é ${cells} × ${format(ddpOne)} = ${format(ddp)}.`
          : `O sinal positivo confirma a espontaneidade da pilha sob condições padrão.`,
      ],
    };
  },
  // 8. Escala de pH e variação de [H+]
  (v) => {
    const samples = [
      "água de chuva",
      "efluente industrial",
      "extrato de solo agrícola",
      "bebida cítrica",
      "água lacustre",
    ] as const;
    const phLow = [2, 3, 4, 5, 6][v % 5]!;
    const diff = [1, 2, 3, 4][Math.floor(v / 5) % 4]!;
    const sample = samples[Math.floor(v / 20) % samples.length]!;
    const phHigh = phLow + diff;
    const factor = 10 ** diff;
    const format = (n: number) => `${fmtInt(n)} vezes maior`;
    return {
      title: "Escala logarítmica de pH e concentração de H⁺",
      topic: "Equilíbrio iônico e pH",
      prompt: `${pick(LABS, v + 7)} comparou-se uma amostra de ${sample} com pH = ${phLow} a uma amostra de referência com pH = ${phHigh}. Em relação à amostra de referência, a concentração de íons H⁺ na amostra mais ácida é`,
      correct: format(factor),
      distractors: makeUniqueNumericDistractors(
        factor,
        [diff, diff * 10, 2 ** diff, factor * 10],
        format,
        10,
      ),
      explanation: [
        `A escala de pH é logarítmica de base 10: pH = −log[H⁺].`,
        `Uma redução de ${diff} unidade(s) no pH significa multiplicar [H⁺] por 10^${diff} = ${fmtInt(factor)} vezes.`,
      ],
    };
  },
  // 9. Densidade e massa em controle de qualidade
  (v) => {
    const dens = [0.75, 0.8, 0.85, 0.9, 1.1, 1.2, 1.25][v % 7]!;
    const vol = [200, 300, 400, 500, 600, 800, 1000][Math.floor(v / 7) % 7]!;
    const mass = dens * vol;
    const format = (n: number) => `${fmtInt(n)} g`;
    return {
      title: "Cálculo de massa pela densidade de líquido",
      topic: "Propriedades da matéria e densidade",
      prompt: `${pick(LABS, v + 8)} um líquido orgânico apresenta densidade de ${fmtDec(dens, 2)} g/cm³ a 25 °C. Qual é a massa correspondente a um volume de ${fmtInt(vol)} cm³ desse líquido?`,
      correct: format(mass),
      distractors: makeUniqueNumericDistractors(
        mass,
        [vol / dens, vol, mass / 2, mass + 50],
        format,
        25,
      ),
      explanation: [
        `Pela definição de densidade, d = m ÷ V, logo m = d × V.`,
        `Multiplicando: m = ${fmtDec(dens, 2)} × ${fmtInt(vol)} = ${format(mass)}.`,
      ],
    };
  },
  // 10. Cinética química — velocidade média
  (v) => {
    const c0 = [0.8, 1.0, 1.2, 1.6, 2.0][v % 5]!;
    const frac = [0.25, 0.5, 0.75][Math.floor(v / 5) % 3]!;
    const cf = Number((c0 * (1 - frac)).toFixed(2));
    const dt = [2, 4, 5, 10][Math.floor(v / 15) % 4]!;
    const rate = (c0 - cf) / dt;
    const format = (n: number) => `${fmtDec(n, 3)} mol/(L·min)`;
    return {
      title: "Velocidade média de consumo de reagente",
      topic: "Cinética química",
      prompt: `${pick(LABS, v + 9)} a concentração de um reagente caiu de ${fmtDec(c0, 2)} mol/L para ${fmtDec(cf, 2)} mol/L em ${dt} minutos. Qual foi a velocidade média de consumo desse reagente nesse intervalo?`,
      correct: format(rate),
      distractors: makeUniqueNumericDistractors(
        rate,
        [c0 / dt, cf / dt, (c0 - cf) * dt, rate * 2],
        format,
        0.02,
      ),
      explanation: [
        `A variação consumida foi |ΔC| = ${fmtDec(c0, 2)} − ${fmtDec(cf, 2)} = ${fmtDec(c0 - cf, 2)} mol/L.`,
        `Dividindo pelo tempo (${dt} min), v_m = ${fmtDec(c0 - cf, 2)} ÷ ${dt} = ${format(rate)}.`,
      ],
    };
  },
];

const CHEMISTRY_CONCEPTUAL_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Forças intermoleculares e sabões",
    concept: "ação anfifílica de sabões e detergentes",
    shortTitle: "Ação limpante de tensoativos",
    definition:
      "moléculas com região polar (hidrofílica) e longa cadeia apolar (hidrofóbica) capazes de formar micelas",
    mechanism:
      "A extremidade apolar interage com a gordura enquanto a extremidade polar interage com a água, permitindo o arraste da sujeira na forma de micelas.",
    exampleCase:
      "Ao lavar uma panela engordurada, a água pura não remove o óleo com eficiência, mas a adição de detergente facilita a limpeza.",
    realImpact:
      "O mesmo princípio anfifílico explica emulsificantes em alimentos, cosméticos e a estrutura da bicamada lipídica celular.",
    contrastingConcept: "neutralização ácido-base direta do óleo pela água",
    distractors: [
      "A água dissolve a gordura porque ambas possuem cadeias carbônicas apolares idênticas.",
      "O detergente converte fisicamente o óleo em gás carbônico à temperatura ambiente.",
      "A limpeza ocorre porque o sabão elimina totalmente a polaridade da água.",
      "A parte polar da molécula de sabão liga-se exclusivamente às gorduras apolares.",
      "Os detergentes atuam solidificando a gordura por resfriamento endotérmico.",
      "A água pura forma ligações covalentes permanentes com os triglicerídeos.",
    ],
    keyDetail:
      "Semelhante dissolve semelhante: a cadeia carbônica liga-se à gordura apolar e a cabeça iônica/polar interage com a água.",
  },
  {
    topic: "Separação de misturas",
    concept: "destilação fracionada do petróleo",
    shortTitle: "Refino e destilação fracionada",
    definition:
      "separação de componentes líquidos miscíveis com base na diferença de seus pontos de ebulição",
    mechanism:
      "Na coluna de fracionamento, frações mais leves e com menor temperatura de ebulição condensam no topo, enquanto frações pesadas permanecem na base.",
    exampleCase:
      "O petróleo bruto é aquecido e encaminhado a torres de fracionamento para originar GLP, gasolina, querosene, diesel e asfalto.",
    realImpact:
      "A eficiência da destilação fracionada possibilita o aproveitamento de cadeias carbônicas específicas para combustíveis e petroquímica.",
    contrastingConcept: "filtração simples de sólidos insolúveis",
    distractors: [
      "A separação baseia-se apenas na diferença de cor das frações do petróleo.",
      "As cadeias carbônicas mais longas evaporam primeiro e saem pelo topo da torre.",
      "O processo depende da adição de ímãs para separar hidrocarbonetos líquidos.",
      "A destilação fracionada rompe todas as ligações carbono-carbono em metano.",
      "Frações com maior massa molar possuem sempre menor ponto de ebulição.",
      "A decantação simples separa instantaneamente gasolina e diesel miscíveis.",
    ],
    keyDetail:
      "Quanto maior a cadeia carbônica do hidrocarboneto, mais intensas as interações de dipolo induzido e maior o ponto de ebulição.",
  },
  {
    topic: "Tratamento de água",
    concept: "coagulação, floculação e decantação em ETAs",
    shortTitle: "Etapas do tratamento de água",
    definition:
      "aglomeração de partículas coloidais suspensas por sais coagulantes para posterior sedimentação por gravidade",
    mechanism:
      "A adição de sulfato de alumínio em meio levemente básico forma hidróxido de alumínio gelatinoso, que aglutina impurezas em flocos densos que decantam.",
    exampleCase:
      "Água turva captada de um rio recebe coagulante, passa por agitação controlada e segue para tanques de repouso antes da filtração e cloração.",
    realImpact:
      "A remoção da turbidez torna a desinfecção final por cloro muito mais eficaz contra microrganismos patogênicos.",
    contrastingConcept: "destilação simples de toda a água municipal",
    distractors: [
      "O cloro adicionado no final tem a função principal de dissolver areia grossa.",
      "A decantação remove os sais solúveis dissolvidos por diferença de ponto de ebulição.",
      "A floculação aumenta a solubilidade da argila para mantê-la invisível na água.",
      "A filtração em areia retém todos os íons metálicos dissolvidos em solução verdadeira.",
      "A adição de flúor substitui a necessidade de desinfecção microbiológica.",
      "O sulfato de alumínio ferve a água para esterilizá-la antes da filtração.",
    ],
    keyDetail:
      "A sequência clássica da ETA é: coagulação/floculação → decantação → filtração → cloração (desinfecção) e fluoretação.",
  },
  {
    topic: "Química ambiental",
    concept: "formação da chuva ácida por óxidos ácidos",
    shortTitle: "Chuva ácida e óxidos de enxofre e nitrogênio",
    definition:
      "acidificação da precipitação abaixo de pH 5,6 pela reação de SO₂, SO₃ e NOₓ com a água atmosférica",
    mechanism:
      "A queima de combustíveis fósseis libera óxidos de enxofre e nitrogênio que reagem com a umidade do ar formando ácidos fortes como H₂SO₄ e HNO₃.",
    exampleCase:
      "Monumentos de mármore (CaCO₃) e lagos em regiões industrializadas sofrem corrosão acelerada e queda acentuada de pH.",
    realImpact:
      "A chuva ácida degrada solos, compromete ecossistemas aquáticos e ataca estruturas calcárias e metálicas.",
    contrastingConcept: "efeito estufa causado apenas por metano",
    distractors: [
      "A chuva ácida resulta exclusivamente da dissolução de gás oxigênio (O₂) puro.",
      "Óxidos básicos como CaO reagem com a água da nuvem formando ácido sulfúrico.",
      "A redução do teor de enxofre no diesel intensifica a formação de ácido sulfúrico.",
      "O mármore (CaCO₃) torna-se mais resistente quando exposto a soluções ácidas.",
      "A chuva natural limpa possui pH igual a 14 devido ao gás nitrogênio.",
      "A chuva ácida eleva o pH dos lagos para valores fortemente alcalinos.",
    ],
    keyDetail:
      "Óxidos ácidos como SO₂ e NO₂ reagem com água originando ácidos fortes; já o CO₂ natural gera apenas acidez branda (pH ≈ 5,6).",
  },
  {
    topic: "Equilíbrio químico",
    concept: "Princípio de Le Chatelier em sistemas reversíveis",
    shortTitle: "Deslocamento de equilíbrio químico",
    definition:
      "tendência de um sistema em equilíbrio reagir a uma perturbação externa para minimizar seu efeito",
    mechanism:
      "Aumentar a concentração de um reagente desloca o equilíbrio no sentido de consumi-lo, favorecendo a formação de produtos.",
    exampleCase:
      "O aumento de CO₂ atmosférico eleva a dissolução desse gás nos oceanos, formando ácido carbônico e reduzindo a disponibilidade de íons carbonato.",
    realImpact:
      "A acidificação oceânica prejudica a formação de conchas e recifes de corais compostos por carbonato de cálcio.",
    contrastingConcept: "ação de catalisadores que alteram a posição do equilíbrio",
    distractors: [
      "Adicionar um catalisador desloca o equilíbrio químico para aumentar o rendimento final.",
      "Aumentar a concentração de reagentes desloca o equilíbrio no sentido inverso.",
      "Elevar a temperatura sempre favorece reações exotérmicas no sentido direto.",
      "A constante de equilíbrio Kc altera-se toda vez que se muda apenas a pressão.",
      "No equilíbrio químico, as reações direta e inversa param completamente.",
      "Remover um produto impede a reação direta de continuar ocorrendo.",
    ],
    keyDetail:
      "Catalisadores aceleram igualmente os dois sentidos sem deslocar o equilíbrio; já variações de concentração, pressão ou temperatura o deslocam.",
  },
  {
    topic: "Química orgânica",
    concept: "transesterificação na produção de biodiesel",
    shortTitle: "Biodiesel e reação de transesterificação",
    definition:
      "reação entre triglicerídeos (óleos vegetais ou gorduras) e álcool de cadeia curta, gerando ésteres graxos e glicerol",
    mechanism:
      "Na presença de catalisador, o álcool substitui o glicerol nas moléculas de triglicerídeos, produzindo ésteres menos viscosos adequados a motores diesel.",
    exampleCase:
      "Cooperativas reutilizam óleo de fritura filtrado reagindo-o com etanol ou metanol para produzir combustível renovável.",
    realImpact:
      "O biodiesel reduz emissões líquidas de enxofre e aproveita resíduos lipídicos, embora exija gestão ambiental do glicerol residual.",
    contrastingConcept: "craqueamento térmico de gás natural",
    distractors: [
      "A transesterificação converte amido diretamente em metano por fermentação anaeróbia.",
      "O principal produto combustível do biodiesel pertence à função ácido inorgânico.",
      "O biodiesel tem maior teor de enxofre que o diesel mineral derivado do petróleo.",
      "A reação consome glicerol e produz água pura como único combustível.",
      "O processo elimina o uso de catalisadores e ocorre apenas acima de 2.000 °C.",
      "A transesterificação transforma plástico PET em carvão mineral.",
    ],
    keyDetail:
      "Triglicerídeo (óleo) + álcool (metanol/etanol) → biodiesel (ésteres) + glicerol (coproduto).",
  },
  {
    topic: "Eletroquímica e corrosão",
    concept: "proteção catódica com metal de sacrifício",
    shortTitle: "Metal de sacrifício contra corrosão",
    definition:
      "acoplamento de um metal com menor potencial de redução para oxidar preferencialmente e proteger a estrutura principal",
    mechanism:
      "Blocos de magnésio ou zinco cedem elétrons com maior facilidade que o ferro, sofrendo oxidação (ânodo) enquanto o casco de aço funciona como cátodo protegido.",
    exampleCase:
      "Cascos de navios, tubulações enterradas e plataformas marítimas recebem placas de zinco ou magnésio fixadas diretamente ao aço.",
    realImpact:
      "A substituição periódica dos blocos de sacrifício evita vazamentos e falhas estruturais graves a baixo custo.",
    contrastingConcept: "uso de metal mais nobre que o ferro como sacrifício",
    distractors: [
      "O metal de sacrifício deve ter potencial de redução maior que o do ferro.",
      "Placas de cobre ou ouro oxidam no lugar do ferro por serem mais reativas.",
      "A proteção catódica impede qualquer contato do casco com a água salgada.",
      "O aço passa a sofrer oxidação acelerada para preservar o bloco de magnésio.",
      "A água do mar atua como isolante elétrico, impedindo a formação de pilha.",
      "O zinco neutraliza o sal marinho convertendo NaCl em metal puro.",
    ],
    keyDetail:
      "O metal de sacrifício precisa ter menor potencial de redução (maior tendência a oxidar) que o metal protegido.",
  },
  {
    topic: "Funções orgânicas e isomeria",
    concept: "identificação de funções orgânicas em fármacos e aromas",
    shortTitle: "Funções orgânicas em moléculas do cotidiano",
    definition:
      "classificação de compostos orgânicos pelos grupos funcionais que determinam sua polaridade e reatividade",
    mechanism:
      "Grupos como hidroxila ligada a carbono saturado (álcool), carbonila terminal (aldeído), carboxila (ácido carboxílico) e grupo éster conferem propriedades físicas e olfativas características.",
    exampleCase:
      "Aromatizantes artificiais de frutas frequentemente pertencem à função éster, obtidos pela reação entre um ácido carboxílico e um álcool.",
    realImpact:
      "Reconhecer grupos funcionais permite prever solubilidade em água, caráter ácido-básico e absorção biológica de medicamentos.",
    contrastingConcept: "hidrocarbonetos puros desprovidos de heteroátomos",
    distractors: [
      "Hidrocarbonetos saturados possuem alta solubilidade em água por formarem ligações de hidrogênio.",
      "Todo composto com hidroxila ligada a anel benzênico classifica-se como álcool primário.",
      "Ésteres são sempre ácidos fortes que liberam grande quantidade de H⁺ em água.",
      "Aminas caracterizam-se pela presença exclusiva de átomos de oxigênio na cadeia.",
      "A esterificação consiste na quebra de hidrocarbonetos em presença de oxigênio.",
      "Grupos funcionais não interferem no ponto de ebulição nem na solubilidade.",
    ],
    keyDetail:
      "Ácido carboxílico + álcool ⇌ éster + água; ésteres são clássicos em flavorizantes, enquanto grupos –OH e –COOH favorecem ligações de hidrogênio.",
  },
  {
    topic: "Cinética e conservação de alimentos",
    concept: "controle de velocidade de reações na conservação",
    shortTitle: "Fatores cinéticos na conservação alimentar",
    definition:
      "redução da velocidade de degradação química e enzimática pela diminuição da temperatura ou retirada de reagentes",
    mechanism:
      "A refrigeração reduz a energia cinética média das moléculas, diminuindo a frequência de colisões efetivas com energia superior à de ativação.",
    exampleCase:
      "Alimentos embalados a vácuo e mantidos sob refrigeração duram muito mais do que produtos cortados e expostos ao ar quente.",
    realImpact:
      "Controlar temperatura, superfície de contato e exposição ao oxigênio reduz o desperdício alimentar e previne intoxicações.",
    contrastingConcept: "aumento da superfície de contato para desacelerar reações",
    distractors: [
      "Triturar um alimento em pedaços menores diminui a superfície de contato e retarda a oxidação.",
      "A geladeira reduz a energia de ativação das reações de decomposição.",
      "Elevar a temperatura diminui a frequência de choques entre moléculas reagentes.",
      "Catalisadores elevam a energia de ativação para frear reações indesejadas.",
      "A embalagem a vácuo aumenta a concentração de O₂ em contato com o alimento.",
      "A velocidade de uma reação química independe da temperatura do ambiente.",
    ],
    keyDetail:
      "Menor temperatura → menos colisões efetivas; catalisadores reduzem a energia de ativação; maior superfície de contato acelera a reação.",
  },
  {
    topic: "Solos e neutralização",
    concept: "calagem na correção da acidez do solo",
    shortTitle: "Calagem agrícola e hidrólise salina",
    definition:
      "aplicação de calcário (CaCO₃) ou cal (CaO/Ca(OH)₂) para elevar o pH de solos excessivamente ácidos",
    mechanism:
      "O íon carbonato (CO₃²⁻) sofre hidrólise gerando íons OH⁻, que neutralizam o excesso de H⁺ no solo e reduzem a toxidez do alumínio.",
    exampleCase:
      "Produtores rurais do Cerrado analisam o pH do solo e aplicam calcário moído antes do plantio para melhorar a absorção de nutrientes.",
    realImpact:
      "O ajuste do pH para a faixa adequada aumenta a produtividade agrícola sem exigir abertura de novas áreas.",
    contrastingConcept: "adição de ácidos fortes para alcalinizar o solo",
    distractors: [
      "O calcário acidifica ainda mais o solo ao liberar ácido clorídrico em água.",
      "A calagem utiliza cloreto de sódio neutro para reduzir o pH abaixo de 3.",
      "Sais de ácidos fortes e bases fracas são os mais indicados para neutralizar acidez.",
      "Elevar o pH do solo significa aumentar exponencialmente a concentração de H⁺.",
      "A correção do solo independe do equilíbrio ácido-base dos nutrientes.",
      "O cálcio metálico puro é espalhado no campo por não reagir com água.",
    ],
    keyDetail:
      "CaCO₃ é sal de base forte e ácido fraco; em água produz meio básico (OH⁻), elevando o pH do solo ácido.",
  },
];

const CHEMISTRY_SETTINGS = [
  "No contexto das aplicações ambientais e industriais da Química,",
  "Ao relacionar fenômenos químicos ao cotidiano brasileiro,",
  "Em um estudo sobre processos químicos na saúde e no meio ambiente,",
  "Considerando a Matriz de Referência de Ciências da Natureza,",
  "Na interpretação de processos produtivos sustentáveis,",
  "Durante a análise de problemas práticos em Química,",
  "Em uma reportagem científica sobre tecnologia e materiais,",
  "Ao avaliar procedimentos laboratoriais e industriais,",
];

export function buildQuimicaStyleQuestions(includeExplanations: boolean): Question[] {
  const target = STYLE_SUBJECT_QUOTAS["Química"];
  const quantCount = 460;
  const conceptCount = target - quantCount;
  const drafts: QuestionDraft[] = [];
  for (let i = 0; i < quantCount; i += 1) {
    const gen = QUANTITATIVE_CHEMISTRY[i % QUANTITATIVE_CHEMISTRY.length]!;
    drafts.push(gen(Math.floor(i / QUANTITATIVE_CHEMISTRY.length)));
  }
  drafts.push(
    ...buildConceptualDrafts(CHEMISTRY_CONCEPTUAL_THEMES, CHEMISTRY_SETTINGS, conceptCount),
  );
  return finalizeStyleQuestions(
    drafts,
    {
      prefix: "qui",
      area: "Ciências da Natureza",
      subject: "Química",
      day: 2,
      booklet: "Banco Estilo ENEM · Química",
      seed: 202603,
    },
    includeExplanations,
  );
}

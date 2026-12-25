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

const BIO_CONTEXTS = [
  "Em um estudo de campo em unidade de conservação brasileira,",
  "Em um laboratório de genética aplicada,",
  "Durante o monitoramento sanitário de um município,",
  "Em uma pesquisa universitária de ecologia,",
  "Em um experimento escolar de fisiologia comparada,",
  "No relatório técnico de uma reserva ambiental,",
];

const QUANTITATIVE_BIOLOGY: readonly ((v: number) => QuestionDraft)[] = [
  // 1. Fluxo de energia nas cadeias tróficas (regra dos 10%)
  (v) => {
    const biomes = [
      "da Mata Atlântica",
      "do Cerrado",
      "da Caatinga",
      "do Pantanal",
      "da Amazônia",
      "do Pampa",
    ] as const;
    const producers = [10000, 20000, 40000, 50000, 80000, 100000, 150000, 200000, 250000, 500000][
      v % 10
    ]!;
    const levels = [
      { label: "consumidores primários", steps: 1 },
      { label: "consumidores secundários", steps: 2 },
      { label: "consumidores terciários", steps: 3 },
    ] as const;
    const target = levels[Math.floor(v / 10) % 3]!;
    const biome = biomes[Math.floor(v / 30) % biomes.length]!;
    const energy = producers / 10 ** target.steps;
    const format = (n: number) => `${fmtInt(n)} kcal`;
    return {
      title: "Fluxo unidirecional de energia na cadeia trófica",
      topic: "Ecologia e pirâmides de energia",
      prompt: `${pick(BIO_CONTEXTS, v)} estimou-se que os produtores de um ecossistema ${biome} fixam ${fmtInt(producers)} kcal por metro quadrado ao ano. Considerando que apenas 10% da energia disponível em um nível trófico é transferida ao nível seguinte, qual quantidade aproximada de energia chega aos ${target.label}?`,
      correct: format(energy),
      distractors: makeUniqueNumericDistractors(
        energy,
        [energy * 10, energy / 10, producers / (target.steps + 1), producers * 0.9],
        format,
        Math.max(10, energy / 5),
      ),
      explanation: [
        `A transferência média de energia entre níveis tróficos consecutivos é de 10% (o restante dissipa-se principalmente como calor na respiração).`,
        `Após ${target.steps} transferência(s), chega aos ${target.label}: ${fmtInt(producers)} ÷ 10^${target.steps} = ${format(energy)}.`,
      ],
    };
  },
  // 2. Primeira Lei de Mendel — cruzamentos e probabilidades
  (v) => {
    const cases = [
      {
        cross: "dois indivíduos heterozigotos (Aa × Aa)",
        ask: "apresentar o fenótipo recessivo (aa)",
        pct: 25,
        exp: "Do cruzamento Aa × Aa resultam genótipos 1 AA : 2 Aa : 1 aa, ou seja, 1/4 (25%) recessivos.",
      },
      {
        cross: "dois indivíduos heterozigotos (Aa × Aa)",
        ask: "apresentar o fenótipo dominante (AA ou Aa)",
        pct: 75,
        exp: "Em Aa × Aa, 3 das 4 combinações igualmente prováveis (AA, Aa, Aa) expressam o alelo dominante, totalizando 75%.",
      },
      {
        cross: "um indivíduo heterozigoto e um homozigoto recessivo (Aa × aa)",
        ask: "apresentar o fenótipo recessivo (aa)",
        pct: 50,
        exp: "No cruzamento-teste Aa × aa, metade dos descendentes é Aa e metade é aa (50%).",
      },
      {
        cross: "dois indivíduos heterozigotos (Aa × Aa)",
        ask: "ser heterozigoto (Aa)",
        pct: 50,
        exp: "Em Aa × Aa, 2 das 4 combinações possíveis (Aa e aA) são heterozigotas, correspondendo a 50%.",
      },
    ] as const;
    const item = cases[v % cases.length]!;
    const trait = [
      "a cor da semente de ervilha",
      "a pigmentação de flores ornamentais",
      "a textura da pelagem em roedores",
      "uma característica autossômica recessiva humana",
      "a resistência fúngica em cultivares agrícolas",
    ][Math.floor(v / cases.length) % 5]!;
    const offspring = [80, 120, 160, 200, 240, 320, 400][Math.floor(v / 20) % 7]!;
    const expected = (offspring * item.pct) / 100;
    const format = (n: number) => `${fmtInt(n)} descendentes`;
    return {
      title: "Proporção fenotípica na Primeira Lei de Mendel",
      topic: "Genética mendeliana",
      prompt: `${pick(BIO_CONTEXTS, v + 1)} estudou-se ${trait}, determinada por um par de alelos com dominância completa. Do cruzamento entre ${item.cross}, nasceram ${offspring} descendentes. Quantos descendentes são esperados com a condição de ${item.ask}?`,
      correct: format(expected),
      distractors: makeUniqueNumericDistractors(
        expected,
        [offspring - expected, offspring * 0.25, offspring * 0.75, offspring * 0.125],
        format,
        20,
      ),
      explanation: [
        item.exp,
        `Aplicando ${item.pct}% sobre ${offspring} descendentes, espera-se ${format(expected)}.`,
      ],
    };
  },
  // 3. Regra de Chargaff (proporção de bases nitrogenadas no DNA)
  (v) => {
    const organisms = [
      "de uma bactéria termofílica",
      "de uma folha de feijoeiro",
      "de uma levedura industrial",
      "de uma alga marinha",
      "de um fungo decompositor",
      "de um peixe amazônico",
    ] as const;
    const adenina = [14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36][v % 12]!;
    const askBase = ["citosina", "guanina", "timina"][Math.floor(v / 12) % 3]!;
    const organism = organisms[Math.floor(v / 36) % organisms.length]!;
    const ans = askBase === "timina" ? adenina : 50 - adenina;
    const format = (n: number) => `${fmtDec(n, 0)}%`;
    return {
      title: "Pareamento de bases nitrogenadas no DNA",
      topic: "Biologia molecular e DNA",
      prompt: `${pick(BIO_CONTEXTS, v + 2)} o sequenciamento de uma molécula de DNA de fita dupla ${organism} indicou que ${adenina}% de suas bases nitrogenadas são de adenina (A). Qual é o percentual esperado de ${askBase} nessa amostra?`,
      correct: format(ans),
      distractors: makeUniqueNumericDistractors(
        ans,
        [100 - adenina, (100 - adenina) / 2, 100 - 2 * adenina, adenina / 2],
        format,
        4,
      ),
      explanation: [
        `No DNA dupla fita, adenina pareia com timina (A = T = ${adenina}%) e citosina pareia com guanina (C = G).`,
        `Como A + T = ${2 * adenina}%, restam ${100 - 2 * adenina}% divididos igualmente entre C e G (${50 - adenina}% cada). Logo, ${askBase} = ${format(ans)}.`,
      ],
    };
  },
];

const BIOLOGY_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Eutrofização",
    concept: "eutrofização artificial de corpos hídricos",
    shortTitle: "Eutrofização e mortandade de peixes",
    definition:
      "enriquecimento excessivo da água por nitrogênio e fósforo que desencadeia proliferação de algas e queda do oxigênio dissolvido",
    mechanism:
      "O excesso de nutrientes multiplica algas na superfície, bloqueia a luz no fundo e eleva a decomposição aeróbia da matéria orgânica, esgotando o oxigênio dissolvido.",
    exampleCase:
      "O lançamento contínuo de esgoto doméstico sem tratamento e de fertilizantes agrícolas em uma lagoa urbana provocou camada verde superficial e morte de peixes.",
    realImpact:
      "A falta de oxigênio (hipóxia/anóxia) colapsa a fauna aeróbia e compromete o abastecimento de água potável.",
    contrastingConcept: "sucessão ecológica primária em rocha nua",
    distractors: [
      "As algas superficiais aumentam permanentemente o oxigênio nas camadas profundas da lagoa.",
      "O esgoto esteriliza imediatamente todas as bactérias decompositoras da água.",
      "A morte dos peixes ocorre por congelamento da camada superficial da lagoa.",
      "Os fertilizantes retiram todo o nitrogênio e fósforo disponíveis no ecossistema.",
      "A ausência de luz estimula a fotossíntese de plantas submersas no fundo.",
      "O fenômeno beneficia a biodiversidade aquática ao eliminar decompositores.",
    ],
    keyDetail:
      "Quem consome o oxigênio da água na eutrofização são principalmente as bactérias decompositoras aeróbias que degradam a massa morta de algas.",
  },
  {
    topic: "Bioacumulação e magnificação trófica",
    concept: "magnificação trófica de poluentes lipossolúveis",
    shortTitle: "Magnificação trófica em cadeias aquáticas",
    definition:
      "aumento progressivo da concentração de substâncias tóxicas não biodegradáveis ao longo dos níveis tróficos",
    mechanism:
      "Metais pesados (como mercúrio) e pesticidas apolares acumulam-se no tecido adiposo e, por serem pouco excretados, atingem maiores concentrações nos predadores de topo.",
    exampleCase:
      "Em um rio contaminado por garimpo de ouro, análises apontaram baixos teores de metilmercúrio no fitoplâncton e teores elevados em peixes carnívoros e aves piscívoras.",
    realImpact:
      "Populações ribeirinhas que consomem frequentemente peixes predadores de topo ficam mais expostas à intoxicação neurológica.",
    contrastingConcept: "diluição isotônica do poluente nos níveis superiores",
    distractors: [
      "A concentração do metal pesado é máxima nos produtores e desaparece nos carnívoros.",
      "Substâncias hidrossolúveis rapidamente excretadas na urina sofrem máxima magnificação.",
      "Os predadores de topo degradam completamente o mercúrio por digestão ácida.",
      "O acúmulo ocorre apenas nos ossos porque os poluentes organoclorados são iônicos.",
      "Quanto menor a posição na cadeia alimentar, maior a carga tóxica acumulada.",
      "A magnificação trófica depende de o poluente ser rapidamente biodegradável.",
    ],
    keyDetail:
      "Enquanto a energia diminui ao subir os níveis tróficos, contaminantes persistentes e lipossolúveis se concentram cada vez mais no topo.",
  },
  {
    topic: "Sucessão ecológica",
    concept: "sucessão ecológica secundária e comunidade clímax",
    shortTitle: "Sucessão ecológica em áreas degradadas",
    definition:
      "substituição ordenada e gradual de comunidades biológicas ao longo do tempo até maior estabilidade estrutural",
    mechanism:
      "Espécies pioneiras modificam o microclima e o solo, permitindo o estabelecimento posterior de espécies intermediárias e, depois, espécies clímax com maior biomassa e diversidade.",
    exampleCase:
      "Uma pastagem abandonada na Mata Atlântica foi ocupada inicialmente por gramíneas e arbustos heliófilos e, décadas depois, por árvores altas sombreadas.",
    realImpact:
      "Projetos de restauração florestal aceleram a sucessão ecológica combinando espécies pioneiras de rápido crescimento com espécies tardias nativas.",
    contrastingConcept: "extinção imediata por eutrofização hídrica",
    distractors: [
      "Na sucessão secundária não existe solo prévio, iniciando sempre sobre lava vulcânica.",
      "A diversidade de nichos ecológicos diminui à medida que a floresta se aproxima do clímax.",
      "Espécies pioneiras exigem sombra intensa e solo profundamente úmido para germinar.",
      "Na comunidade clímax a produtividade primária líquida é sempre infinitamente maior que a respiração.",
      "A sucessão ecológica ocorre de modo aleatório, sem alteração das condições do ambiente.",
      "Árvores de crescimento lento colonizam o solo exposto antes de gramíneas e liquens.",
    ],
    keyDetail:
      "Na sucessão secundária o solo e o banco de sementes já existem; ao longo do processo aumentam biodiversidade, biomassa e complexidade das teias.",
  },
  {
    topic: "Ciclo do nitrogênio",
    concept: "fixação biológica de nitrogênio por rizóbios",
    shortTitle: "Bactérias fixadoras e rotação de culturas",
    definition:
      "conversão do N₂ atmosférico em amônia por bactérias simbiontes associadas às raízes de leguminosas",
    mechanism:
      "Bactérias do gênero Rhizobium alojadas em nódulos radiculares de feijão e soja convertem N₂ em compostos nitrogenados assimiláveis, recebendo carboidratos da planta.",
    exampleCase:
      "Agricultores alternam o cultivo de milho com o de feijão ou soja para recuperar a fertilidade natural do solo sem excesso de adubo sintético.",
    realImpact:
      "A fixação biológica reduz o uso de fertilizantes químicos nitrogenados e minimiza a contaminação de lençóis freáticos.",
    contrastingConcept: "absorção direta de N₂ gasoso pelas folhas das plantas",
    distractors: [
      "As plantas absorvem diretamente o gás N₂ pelos estômatos para sintetizar proteínas.",
      "As bactérias nitrificantes convertem nitratos em gás nitrogênio perdido para o ar.",
      "A relação entre leguminosas e rizóbios é um exemplo clássico de parasitismo letal.",
      "Fungos micorrízicos substituem completamente a necessidade de nitrogênio nos aminoácidos.",
      "O nitrogênio não participa da composição química do DNA nem das proteínas.",
      "A desnitrificação enriquece o solo ao transformar amônia em nitratos sólidos.",
    ],
    keyDetail:
      "Plantas não assimilam N₂ diretamente: dependem da fixação (bactérias) e nitrificação (nitrosação e nitratação) para absorver nitrato (NO₃⁻) e amônio.",
  },
  {
    topic: "Biomas brasileiros",
    concept: "adaptações da vegetação no Cerrado e na Caatinga",
    shortTitle: "Adaptações vegetais em biomas brasileiros",
    definition:
      "estruturas morfológicas e fisiológicas que favorecem a sobrevivência a secas sazonais, solos ácidos e queimadas naturais",
    mechanism:
      "No Cerrado, raízes profundas alcançam o lençol freático e cascas suberosas espessas protegem tecidos vivos do fogo; na Caatinga, folhas reduzidas a espinhos e caules suculentos reduzem a perda de água.",
    exampleCase:
      "Árvores de troncos retorcidos e casca grossa conseguem rebrotar após queimadas naturais sazonais no Planalto Central brasileiro.",
    realImpact:
      "A conversão acelerada do Cerrado em monoculturas ameaça nascentes de grandes bacias hidrográficas brasileiras.",
    contrastingConcept: "adaptações exclusivamente hidrófitas de manguezais",
    distractors: [
      "A casca grossa das árvores do Cerrado serve para aumentar a perda de água por transpiração.",
      "Cactáceas da Caatinga possuem folhas largas e finas para acelerar a evaporação.",
      "As raízes superficiais e curtas são a única estratégia de acesso à água no Cerrado.",
      "A Caatinga caracteriza-se por chuvas abundantes e regulares durante os doze meses do ano.",
      "O solo do Cerrado é naturalmente alcalino e livre de alumínio em toda sua extensão.",
      "A Amazônia possui estação seca severa sem evapotranspiração florestal relevante.",
    ],
    keyDetail:
      "Cerrado: casca grossa (súber) e raízes profundas; Caatinga: xeromorfismo (espinhos, cutícula espessa, caducifolia e parênquima aquífero).",
  },
  {
    topic: "Membrana plasmática e osmose",
    concept: "osmose em células vegetais e animais",
    shortTitle: "Osmose e conservação de alimentos",
    definition:
      "passagem de água através de membrana semipermeável do meio hipotônico para o meio hipertônico",
    mechanism:
      "Em ambiente fortemente hipertônico (salga ou excesso de açúcar), a água sai das células por osmose, causando desidratação e impedindo a multiplicação de microrganismos.",
    exampleCase:
      "O preparo de carne-seca com sal grosso e de compotas com alta concentração de açúcar conserva alimentos mesmo sem refrigeração imediata.",
    realImpact:
      "A osmose explica também o murchamento de alface temperada com sal e a hemólise de hemácias em água destilada.",
    contrastingConcept: "transporte ativo com gasto direto de ATP pela bomba de sódio",
    distractors: [
      "A água desloca-se espontaneamente do meio hipertônico para o hipotônico.",
      "O sal entra nas bactérias e faz suas células incharem até romperem por lise osmótica.",
      "A parede celular impede totalmente a saída de água de qualquer célula vegetal.",
      "A osmose exige gasto direto de ATP para transportar moléculas de solvente.",
      "Hemácias colocadas em solução fortemente hipertônica sofrem ruptura por excesso de água.",
      "O açúcar na compota elimina a água do alimento por ebulição espontânea a frio.",
    ],
    keyDetail:
      "Na osmose (transporte passivo), o solvente (água) move-se sempre para o lado mais concentrado em soluto (hipertônico).",
  },
  {
    topic: "Enzimas e metabolismo",
    concept: "desnaturação enzimática por temperatura e pH",
    shortTitle: "Atividade enzimática, temperatura e pH",
    definition:
      "perda da conformação tridimensional do sítio ativo da enzima diante de temperaturas elevadas ou pH inadequado",
    mechanism:
      "Enzimas são proteínas catalisadoras que aceleram reações reduzindo a energia de ativação; o aquecimento excessivo desnatura sua estrutura terciária e bloqueia o encaixe com o substrato.",
    exampleCase:
      "O branqueamento de hortaliças e do milho em água fervente inativa enzimas que degradariam a cor, a textura e o sabor doce.",
    realImpact:
      "A especificidade de pH explica por que a pepsina atua no estômago ácido enquanto a tripsina atua no intestino delgado alcalino.",
    contrastingConcept: "consumo definitivo da enzima como reagente da reação",
    distractors: [
      "As enzimas são consumidas permanentemente a cada molécula de substrato convertida.",
      "Elevar indefinidamente a temperatura aumenta sempre a velocidade da reação enzimática.",
      "A pepsina estomacal atinge atividade máxima em meio fortemente alcalino (pH 10).",
      "O congelamento rompe definitivamente as ligações peptídicas primárias da enzima.",
      "Enzimas aumentam a energia de ativação para tornar as reações celulares mais lentas.",
      "A mesma enzima catalisa indiferentemente qualquer tipo de substrato celular.",
    ],
    keyDetail:
      "Catalisadores biológicos têm temperatura e pH ótimos; o calor extremo causa desnaturação irreversível do sítio ativo.",
  },
  {
    topic: "Fotossíntese e respiração celular",
    concept: "fases da fotossíntese e mitocôndrias",
    shortTitle: "Fotossíntese e balanço energético celular",
    definition:
      "conversão de energia luminosa em energia química na síntese de compostos orgânicos a partir de CO₂ e H₂O",
    mechanism:
      "Na etapa fotoquímica (tilacoides), a fotólise da água libera O₂ e produz ATP e NADPH; na etapa química (estroma), o ciclo de Calvin fixa CO₂ formando carboidratos.",
    exampleCase:
      "Plantas mantidas no escuro continuam consumindo O₂ e liberando CO₂ porque a respiração celular nas mitocôndrias ocorre durante todo o dia.",
    realImpact:
      "O ponto de compensação fótico marca a intensidade luminosa em que as taxas de fotossíntese e respiração se igualam.",
    contrastingConcept: "liberação de oxigênio originado da quebra direta do CO₂",
    distractors: [
      "O gás oxigênio (O₂) liberado na fotossíntese provém exclusivamente da molécula de CO₂.",
      "As plantas realizam respiração celular apenas no período noturno, na ausência de luz.",
      "A fase química (ciclo de Calvin) ocorre nas cristas internas das mitocôndrias.",
      "A respiração aeróbia produz menos ATP por glicose do que a fermentação lática.",
      "A clorofila absorve principalmente a radiação verde e reflete vermelho e azul.",
      "A fotossíntese converte gás oxigênio em glicose sem participação de água.",
    ],
    keyDetail:
      "O O₂ liberado na fotossíntese vem da água (H₂O), e o carbono da glicose vem do CO₂; plantas respiram 24 horas por dia.",
  },
  {
    topic: "Imunologia e vacinas",
    concept: "imunização ativa (vacinas) versus passiva (soros)",
    shortTitle: "Vacinas, memória imunológica e soros",
    definition:
      "estímulo à produção própria de anticorpos e células de memória por vacinas versus fornecimento direto de anticorpos prontos em soros",
    mechanism:
      "Vacinas introduzem antígenos atenuados, inativados ou mRNA viral que ativam linfócitos B e T de memória, conferindo proteção preventiva duradoura.",
    exampleCase:
      "Após uma picada de serpente peçonhenta, o atendimento emergencial aplica soro antiofídico em vez de vacina para neutralizar o veneno imediatamente.",
    realImpact:
      "A cobertura vacinal elevada gera imunidade coletiva e previne surtos de doenças imunopreveníveis como sarampo e poliomielite.",
    contrastingConcept: "uso de antibióticos contra infecções virais",
    distractors: [
      "A vacina contém anticorpos prontos para curar envenenamentos agudos em minutos.",
      "O soro antiofídico estimula memória imunológica permanente contra futuras picadas.",
      "Antibióticos eliminam vírus porque destroem rapidamente a cápsula proteica viral.",
      "Vacinas alteram o genoma humano permanente nas células germinativas.",
      "A imunidade passiva adquirida via soro dura toda a vida do paciente.",
      "Células de memória impedem qualquer reconhecimento do antígeno em nova exposição.",
    ],
    keyDetail:
      "Vacina = preventiva, ativa, contém antígenos, gera memória duradoura; Soro = curativo/emergencial, passivo, contém anticorpos prontos.",
  },
  {
    topic: "Evolução biológica",
    concept: "seleção natural e resistência bacteriana a antibióticos",
    shortTitle: "Seleção natural e superbactérias",
    definition:
      "sobrevivência e reprodução diferencial de variantes já presentes na população mais adaptadas à pressão seletiva",
    mechanism:
      "Mutações aleatórias pré-existentes conferem resistência a algumas bactérias; o uso inadequado de antibióticos elimina as sensíveis e seleciona as resistentes.",
    exampleCase:
      "A interrupção precoce de um tratamento com antibióticos permitiu o retorno da infecção com cepas bacterianas insensíveis ao mesmo medicamento.",
    realImpact:
      "O uso racional de antimicrobianos sob prescrição médica é essencial para conter a disseminação de infecções hospitalares multirresistentes.",
    contrastingConcept: "visão lamarckista de que o antibiótico induz a mutação benéfica",
    distractors: [
      "O antibiótico provoca deliberadamente mutações benéficas para que a bactéria sobreviva.",
      "As bactérias desenvolvem resistência pela lei do uso e desuso de suas organelas.",
      "A seleção natural cria os alelos de resistência somente após o contato com o fármaco.",
      "Bactérias sensíveis modificam seu DNA por vontade adaptativa ao encontrar o remédio.",
      "O uso indiscriminado de antibióticos reduz a proporção de bactérias resistentes.",
      "A evolução biológica ocorre sempre em linha reta rumo a organismos mais complexos.",
    ],
    keyDetail:
      "Pela teoria sintética (neodarwinismo), a mutação é aleatória e prévia; o antibiótico atua apenas como agente seletivo.",
  },
  {
    topic: "Biotecnologia e genética molecular",
    concept: "RT-PCR, transgênicos e DNA recombinante",
    shortTitle: "Biotecnologia e engenharia genética",
    definition:
      "manipulação direcionada de ácidos nucleicos com enzimas de restrição, ligases e amplificação gênica para diagnóstico ou produção de proteínas",
    mechanism:
      "Na produção de insulina humana recombinante, o gene humano é inserido em plasmídeos bacterianos, e a universalidade do código genético permite que bactérias traduzam a proteína humana.",
    exampleCase:
      "Bactérias geneticamente modificadas produzem insulina idêntica à humana em biorreatores industriais para tratamento do diabetes.",
    realImpact:
      "A tecnologia do DNA recombinante barateia biofármacos, reduz reações alérgicas e viabiliza testes diagnósticos moleculares precisos.",
    contrastingConcept: "clonagem reprodutiva por transferência nuclear",
    distractors: [
      "Bactérias não conseguem traduzir genes humanos porque o código genético muda em cada espécie.",
      "Enzimas de restrição servem para sintetizar lipídios na membrana plasmática.",
      "Um organismo transgênico recebe necessariamente todo o genoma de outra espécie.",
      "A técnica de PCR destrói fragmentos de DNA para impedir sua identificação.",
      "A insulina recombinante causa rejeição porque bactérias usam aminoácidos diferentes.",
      "Plasmídeos são organelas exclusivas de células nervosas de mamíferos.",
    ],
    keyDetail:
      "O código genético é praticamente universal: o mesmo códon codifica o mesmo aminoácido em bactérias e seres humanos.",
  },
  {
    topic: "Divisão celular",
    concept: "mitose e meiose (crossing-over e variabilidade)",
    shortTitle: "Mitose, meiose e variabilidade genética",
    definition:
      "processo equacional de manutenção cromossômica (mitose) em contraste com o reducional gerador de gametas variados (meiose)",
    mechanism:
      "Na prófase I da meiose ocorre permutação (crossing-over) entre cromossomos homólogos e, na anáfase I, sua segregação independente, ampliando a variabilidade genética.",
    exampleCase:
      "Irmãos filhos dos mesmos pais, exceto gêmeos monozigóticos, apresentam combinações únicas de características hereditárias.",
    realImpact:
      "A variabilidade gerada na meiose e na fecundação fornece matéria-prima para a seleção natural em populações sexuadas.",
    contrastingConcept: "clonagem natural por mitose em células somáticas",
    distractors: [
      "A mitose reduz o número de cromossomos à metade para formar óvulos e espermatozoides.",
      "O crossing-over ocorre durante a mitose das células epiteliais para reparar ferimentos.",
      "A meiose produz duas células-filhas geneticamente idênticas à célula-mãe diploide.",
      "A segregação independente ocorre apenas entre cromossomos não homólogos na mitose.",
      "Células somáticas humanas em regeneração tecidual dividem-se por meiose.",
      "Gêmeos bivitelinos são geneticamente idênticos por resultarem de um único zigoto.",
    ],
    keyDetail:
      "Mitose: crescimento e regeneração (2n → 2n); Meiose: formação de gametas (2n → n) com crossing-over e segregação independente.",
  },
  {
    topic: "Fisiologia humana e endocrinologia",
    concept: "regulação da glicemia por insulina e glucagon",
    shortTitle: "Controle hormonal da glicemia",
    definition:
      "mecanismo de retroalimentação negativa pancreática que mantém a concentração de glicose no sangue em níveis fisiológicos",
    mechanism:
      "Após uma refeição rica em carboidratos, o pâncreas libera insulina, que estimula a captação de glicose pelas células e sua estocagem como glicogênio no fígado e músculos.",
    exampleCase:
      "Em jejum prolongado, a queda da glicemia ativa a secreção de glucagon, promovendo a quebra do glicogênio hepático (glicogenólise).",
    realImpact:
      "A deficiência na produção ou ação da insulina caracteriza o diabetes mellitus, elevando a glicose sanguínea e exigindo acompanhamento clínico.",
    contrastingConcept: "secreção de enzimas digestivas no duodeno",
    distractors: [
      "A insulina eleva a glicemia ao quebrar glicogênio hepático em glicose livre.",
      "O glucagon reduz a glicose sanguínea após refeições ricas em sacarose.",
      "Insulina e glucagon são produzidos exclusivamente pela glândula tireoide.",
      "No jejum prolongado, o pâncreas aumenta a secreção de insulina para baixar a glicose.",
      "O fígado converte insulina diretamente em amido vegetal para reserva.",
      "O controle da glicemia independe de hormônios transportados pela corrente sanguínea.",
    ],
    keyDetail:
      "Hiperglicemia → insulina (armazena glicogênio); Hipoglicemia → glucagon (quebra glicogênio e libera glicose no sangue).",
  },
  {
    topic: "Saúde pública e arboviroses",
    concept: "ciclo do Aedes aegypti e prevenção de arboviroses",
    shortTitle: "Controle de vetores e arboviroses urbanas",
    definition:
      "doenças virais (dengue, zika, chikungunya) transmitidas pela picada de fêmeas infectadas de mosquitos adaptados ao ambiente urbano",
    mechanism:
      "As fêmeas depositam ovos resistentes à dessecação em recipientes com água parada, onde se desenvolvem larvas e pupas aquáticas antes da fase adulta.",
    exampleCase:
      "Campanhas municipais combinam vedação de caixas d'água, eliminação de criadouros e tecnologias como mosquitos com bactéria Wolbachia.",
    realImpact:
      "Interromper a fase larvária aquática reduz a densidade vetorial e diminui surtos sazonais durante períodos quentes e chuvosos.",
    contrastingConcept: "transmissão direta por ingestão de água contaminada por bactérias",
    distractors: [
      "Os machos do Aedes aegypti transmitem o vírus da dengue ao se alimentarem de sangue.",
      "A dengue é causada por uma bactéria eliminada rapidamente com antibióticos comuns.",
      "Os ovos do mosquito morrem imediatamente após 24 horas em recipiente seco.",
      "A transmissão ocorre principalmente pelo ar em salas fechadas sem presença do vetor.",
      "A água limpa parada em calhas e pratos de vasos impede o desenvolvimento das larvas.",
      "O controle de arboviroses dispensa saneamento básico e manejo de resíduos sólidos.",
    ],
    keyDetail:
      "Apenas fêmeas são hematófagas (precisam de sangue para maturar ovos); o controle foca na eliminação de criadouros aquáticos e vacinação.",
  },
  {
    topic: "Botânica e fisiologia vegetal",
    concept: "transpiração estomática e teoria da coesão-tensão",
    shortTitle: "Condução de seiva bruta e estômatos",
    definition:
      "subida da água e sais minerais pelo xilema impulsionada pela transpiração foliar e pelas ligações de hidrogênio entre moléculas de água",
    mechanism:
      "A perda de vapor d'água pelos estômatos cria tensão (pressão negativa) que puxa a coluna contínua de água unida por coesão e adesão ao longo dos vasos do xilema.",
    exampleCase:
      "Em dias muito secos e quentes, plantas fecham seus estômatos para evitar desidratação excessiva, reduzindo temporariamente a entrada de CO₂.",
    realImpact:
      "O equilíbrio entre abertura estomática e economia de água determina a produtividade agrícola sob estresse hídrico.",
    contrastingConcept: "transporte de seiva elaborada exclusiva pelo xilema",
    distractors: [
      "A seiva bruta desce das folhas para as raízes exclusivamente pelos vasos do floema.",
      "A subida da água até o topo de árvores de 40 m depende apenas da pressão positiva da raiz.",
      "Estômatos abertos aumentam a retenção de água e bloqueiam a entrada de CO₂.",
      "O xilema transporta prioritariamente sacarose produzida na fotossíntese.",
      "A transpiração foliar impede a absorção de água pelas raízes no solo.",
      "Plantas em ambiente árido mantêm os estômatos totalmente abertos ao meio-dia.",
    ],
    keyDetail:
      "Xilema = seiva bruta (água + sais, raiz → folhas, coesão-tensão); Floema = seiva elaborada (açúcares, folhas → resto da planta).",
  },
  {
    topic: "Herança ligada ao sexo",
    concept: "herança recessiva ligada ao cromossomo X",
    shortTitle: "Heredogramas e herança ligada ao X",
    definition:
      "transmissão de genes situados na porção não homóloga do cromossomo X, como daltonismo e hemofilia",
    mechanism:
      "Como homens (XY) possuem apenas um cromossomo X, basta herdar um alelo recessivo da mãe para manifestar o fenótipo, enquanto mulheres (XX) precisam herdar dois alelos recessivos.",
    exampleCase:
      "Em um heredograma familiar, um pai afetado transmite o alelo ligado ao X para todas as suas filhas, mas para nenhum de seus filhos do sexo masculino.",
    realImpact:
      "Essa característica explica a maior prevalência estatística de daltonismo e hemofilia clássica em indivíduos do sexo masculino.",
    contrastingConcept: "herança restrita ao cromossomo Y (holândrica)",
    distractors: [
      "Um pai afetado transmite o alelo recessivo ligado ao X diretamente para todos os filhos homens.",
      "Mulheres nunca podem manifestar daltonismo mesmo sendo homozigotas recessivas.",
      "Homens precisam herdar dois alelos recessivos ligados ao X para expressar a hemofilia.",
      "Na herança ligada ao X, a mãe nunca transmite o cromossomo X aos filhos homens.",
      "Todos os filhos homens de uma mãe homozigota dominante manifestam a condição recessiva.",
      "Genes ligados ao cromossomo X manifestam-se com igual frequência em qualquer cruzamento.",
    ],
    keyDetail:
      "Pai transmite X apenas às filhas e Y aos filhos; por isso, na herança ligada ao X nunca ocorre transmissão direta de pai para filho homem.",
  },
  {
    topic: "Relações ecológicas",
    concept: "mutualismo, parasitismo e controle biológico",
    shortTitle: "Interações ecológicas e controle biológico",
    definition:
      "associações interespecíficas com diferentes efeitos sobre sobrevivência e reprodução das espécies envolvidas",
    mechanism:
      "O controle biológico emprega predadores naturais ou parasitoides específicos para manter populações de pragas agrícolas abaixo do nível de dano econômico.",
    exampleCase:
      "Lavouras de cana-de-açúcar liberam vespas parasitoides (Cotesia flavipes) para combater a broca-da-cana em substituição parcial a inseticidas químicos.",
    realImpact:
      "O controle biológico preserva polinizadores, evita bioacumulação de agrotóxicos e reduz a seleção de pragas resistentes.",
    contrastingConcept: "introdução descontrolada de espécie exótica invasora",
    distractors: [
      "No mutualismo obrigatório uma espécie beneficia-se enquanto a outra é prejudicada.",
      "O controle biológico consiste em aplicar altas doses de pesticidas sintéticos de amplo espectro.",
      "Espécies exóticas sem predadores naturais sempre equilibram o ecossistema invadido.",
      "No comensalismo ambas as espécies sofrem prejuízo competitivo imediato.",
      "A eliminação de todos os predadores de topo estabiliza permanentemente as populações de presas.",
      "No parasitismo ideal o parasita busca matar o hospedeiro instantaneamente.",
    ],
    keyDetail:
      "Controle biológico usa inimigos naturais específicos (predatismo/parasitismo), reduzindo impactos químicos sobre a teia alimentar.",
  },
  {
    topic: "Respiração, fermentação e fisiologia muscular",
    concept: "fermentação lática em exercício intenso",
    shortTitle: "Metabolismo anaeróbio e fibras musculares",
    definition:
      "produção rápida de ATP a partir da glicose na ausência de oxigênio suficiente, gerando ácido lático",
    mechanism:
      "Em esforços explosivos de alta intensidade, quando o aporte de O₂ não acompanha a demanda muscular, fibras rápidas recorrem à fermentação lática com rendimento de 2 ATP por glicose.",
    exampleCase:
      "Um velocista em prova de 100 metros rasos depende predominantemente de fibras musculares brancas (rápidas) e metabolismo anaeróbio.",
    realImpact:
      "Já maratonistas utilizam majoritariamente fibras vermelhas (ricas em mioglobina e mitocôndrias) sustentadas pela respiração aeróbia.",
    contrastingConcept: "fermentação alcoólica realizada por células musculares humanas",
    distractors: [
      "As células musculares humanas produzem etanol e gás carbônico durante esforços intensos.",
      "A fermentação lática gera mais moléculas de ATP por glicose do que a respiração aeróbia.",
      "Fibras musculares brancas possuem grande abundância de mitocôndrias e mioglobina.",
      "A respiração aeróbia ocorre inteiramente no citoplasma sem participação das mitocôndrias.",
      "Na fermentação lática há liberação abundante de CO₂ dentro das fibras musculares.",
      "Provas de resistência prolongada dependem exclusivamente de metabolismo anaeróbio.",
    ],
    keyDetail:
      "Músculos humanos fazem fermentação lática (sem liberar CO₂); leveduras (Saccharomyces) fazem fermentação alcoólica (etanol + CO₂).",
  },
];

const BIOLOGY_SETTINGS = [
  "Em uma questão contextualizada de Biologia no padrão do ENEM,",
  "Na análise de processos biológicos e ambientais brasileiros,",
  "Ao interpretar resultados experimentais em Ciências da Natureza,",
  "Em um estudo interdisciplinar sobre saúde e meio ambiente,",
  "Considerando a Matriz de Referência de Biologia do ENEM,",
  "Durante a avaliação de impactos ecológicos e fisiológicos,",
  "Em uma reportagem de divulgação científica sobre seres vivos,",
  "Ao relacionar conhecimentos celulares e ecológicos ao cotidiano,",
];

export function buildBiologiaStyleQuestions(includeExplanations: boolean): Question[] {
  const target = STYLE_SUBJECT_QUOTAS["Biologia"];
  const quantCount = 155;
  const conceptCount = target - quantCount;
  const drafts: QuestionDraft[] = [];
  for (let i = 0; i < quantCount; i += 1) {
    const gen = QUANTITATIVE_BIOLOGY[i % QUANTITATIVE_BIOLOGY.length]!;
    drafts.push(gen(Math.floor(i / QUANTITATIVE_BIOLOGY.length)));
  }
  drafts.push(...buildConceptualDrafts(BIOLOGY_THEMES, BIOLOGY_SETTINGS, conceptCount));
  return finalizeStyleQuestions(
    drafts,
    {
      prefix: "bio",
      area: "Ciências da Natureza",
      subject: "Biologia",
      day: 2,
      booklet: "Banco Estilo ENEM · Biologia",
      seed: 202604,
    },
    includeExplanations,
  );
}

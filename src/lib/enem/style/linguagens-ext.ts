import type { StyleSeed } from "./types";

export const LINGUAGENS_EXT_STYLE_SEEDS: readonly StyleSeed[] = [
  // ===================== INGLÊS (10) =====================
  {
    id: "estilo-enem-ing-001",
    title: "Urban community gardens in former parking lots",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Leitura instrumental e sustentabilidade",
    day: 1,
    passage:
      "Over the past decade, neighborhood volunteers in Detroit have converted dozens of vacant concrete lots into shared vegetable gardens. Although the plots cannot replace grocery stores, residents report lower food bills, cooler streets in summer, and stronger ties among neighbors who rarely spoke before.",
    prompt:
      "Segundo o texto, embora as hortas comunitárias em Detroit não substituam os supermercados, elas têm contribuído para",
    options: [
      "eliminar completamente a necessidade de comprar alimentos em mercados locais.",
      "reduzir gastos alimentares, amenizar o calor e fortalecer laços vizinhos.",
      "substituir voluntários locais por grandes redes agrícolas comerciais da região.",
      "aumentar o preço dos imóveis vazios sem beneficiar os antigos moradores do bairro.",
      "interromper a circulação de pedestres em áreas antes usadas como estacionamento.",
    ],
    answer: 1,
    explanation: [
      "O trecho iniciado por 'Although' mostra uma concessão ('cannot replace grocery stores') seguida pelos benefícios concretos: 'lower food bills', 'cooler streets in summer' e 'stronger ties among neighbors'.",
    ],
  },
  {
    id: "estilo-enem-ing-002",
    title: "False cognates in a workplace email",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Falsos cognatos e leitura contextual",
    day: 1,
    passage:
      "Dear team, I actually intended to attend the workshop on Friday, but my parents are arriving from Dublin that morning. Please do not pretend everything is fine if the software crashes again — report every bug to support so the engineers can fix it eventually.",
    prompt: "De acordo com o e-mail, o remetente informa à equipe que",
    options: [
      "atualmente pretende dar aula na oficina enquanto visita parentes distantes na Irlanda.",
      "na verdade planejava participar da oficina, mas receberá os pais vindos de Dublin.",
      "deseja que a equipe finja normalidade sempre que o programa apresentar falhas técnicas.",
      "acredita que os engenheiros resolverão os defeitos apenas de forma esporádica.",
      "cancelou definitivamente a oficina de sexta-feira por causa de falhas no sistema.",
    ],
    answer: 1,
    explanation: [
      "O texto testa falsos cognatos clássicos: 'actually' (na verdade), 'attend' (participar/comparecer), 'parents' (pais), 'pretend' (fingir) e 'eventually' (por fim/com o tempo).",
    ],
  },
  {
    id: "estilo-enem-ing-003",
    title: "Right to repair electronics and e-waste",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Tecnologia e meio ambiente",
    day: 1,
    passage:
      "Consumer advocates across Europe are pushing for 'right-to-repair' rules that require manufacturers to sell spare batteries and publish repair manuals for at least seven years. Supporters argue that gluing phone parts shut forces buyers to discard working devices over a single worn component.",
    prompt:
      "Os defensores das leis de 'direito ao reparo' descritas no texto criticam os fabricantes que",
    options: [
      "publicam manuais abertos gratuitos que facilitam o conserto por oficinas locais.",
      "dificultam a troca de peças simples levando ao descarte precoce de aparelhos úteis.",
      "oferecem baterias sobressalentes por mais de sete anos elevando o lixo eletrônico.",
      "incentivam consumidores europeus a conservar celulares antigos por tempo excessivo.",
      "exigem reciclagem obrigatória gratuita de todos os componentes eletrônicos quebrados.",
    ],
    answer: 1,
    explanation: [
      "O trecho 'gluing phone parts shut forces buyers to discard working devices over a single worn component' indica que vedar componentes força o descarte prematuro de aparelhos ainda funcionais.",
    ],
  },
  {
    id: "estilo-enem-ing-004",
    title: "Public libraries as social infrastructure",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Cidadania e cultura",
    day: 1,
    passage:
      "Far from becoming obsolete in the digital age, public libraries remain among the last indoor spaces where anyone can sit, read, use Wi-Fi, or shelter from extreme heat without having to buy a coffee or show a membership card.",
    prompt: "O argumento central do texto sobre as bibliotecas públicas na era digital é que elas",
    options: [
      "perderam relevância social desde que a internet sem fio chegou aos celulares pessoais.",
      "seguem vitais como espaços abertos e gratuitos que acolhem sem exigir consumo.",
      "passaram a cobrar cartão de associado para financiar climatização contra ondas de calor.",
      "substituíram integralmente livros impressos por cafeterias comerciais internas.",
      "atendem apenas pesquisadores acadêmicos interessados em acervos históricos raros.",
    ],
    answer: 1,
    explanation: [
      "A expressão 'Far from becoming obsolete' nega a obsolescência e destaca o acesso livre ('without having to buy a coffee or show a membership card').",
    ],
  },
  {
    id: "estilo-enem-ing-005",
    title: "Connectors of contrast in sleep research",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Conectores e ciência",
    day: 1,
    passage:
      "Teenagers are often labeled lazy when they struggle to wake up at 6 a.m. However, chronobiology studies show that puberty shifts the body's melatonin release roughly two hours later, making early school start times clash directly with adolescent biology.",
    prompt: "No texto, o conector 'However' introduz evidências científicas que",
    options: [
      "confirmam que a dificuldade matinal dos adolescentes resulta apenas de preguiça.",
      "contestam o rótulo de preguiça explicando o atraso biológico da melatonina.",
      "recomendam antecipar ainda mais o horário escolar para ajustar o relógio biológico.",
      "provam que a puberdade interrompe completamente a produção hormonal durante a noite.",
      "defendem que o sono adolescente não sofre interferência dos horários das aulas.",
    ],
    answer: 1,
    explanation: [
      "'However' (contudo/entretanto) opõe o estereótipo inicial ('labeled lazy') à explicação cronobiológica sobre o deslocamento da melatonina na puberdade.",
    ],
  },
  {
    id: "estilo-enem-ing-006",
    title: "Endangered languages and ecological knowledge",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Diversidade linguística e cultural",
    day: 1,
    passage:
      "When an indigenous language disappears, humanity loses more than grammar rules and vocabulary lists. Linguists and botanists note that local plant names often encode medicinal properties, seasonal rain patterns, and soil care practices never recorded in global scientific databases.",
    prompt:
      "De acordo com linguistas e botânicos citados no texto, o desaparecimento de línguas indígenas implica",
    options: [
      "apenas a substituição técnica de regras gramaticais antigas por idiomas mais práticos.",
      "a perda de saberes medicinais e ecológicos guardados no vocabulário local.",
      "o registro automático de todas as plantas medicinais em bancos científicos globais.",
      "a redução imediata dos períodos de chuva nas regiões onde essas línguas eram faladas.",
      "o fortalecimento das práticas tradicionais de manejo do solo em centros urbanos.",
    ],
    answer: 1,
    explanation: [
      "O texto afirma que nomes locais de plantas codificam ('encode') propriedades medicinais, regimes de chuva e manejo do solo ausentes em bases científicas globais.",
    ],
  },
  {
    id: "estilo-enem-ing-007",
    title: "Humor and irony in a museum comic strip",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Tirinhas e humor",
    day: 1,
    passage:
      "In a gallery filled with visitors holding smartphones aloft, one tourist turns to another in front of a famous Renaissance painting and says: 'Take a quick video of it so we can actually look at it later on the bus — we only have thirty seconds before the tour moves on!'",
    prompt: "A ironia presente na fala do turista critica sobretudo",
    options: [
      "a proibição rigorosa de fotografar obras renascentistas em museus europeus.",
      "o turismo apressado que troca a apreciação presencial pelo registro digital.",
      "a demora excessiva dos guias turísticos diante de pinturas pouco conhecidas.",
      "a falta de transporte público adequado para levar visitantes aos centros culturais.",
      "o desinteresse dos museus em preservar obras antigas fora das telas digitais.",
    ],
    answer: 1,
    explanation: [
      "O contraste irônico está em filmar a pintura correndo para 'olhá-la de verdade depois no ônibus' ('actually look at it later on the bus'), criticando o consumo apressado e mediado por telas.",
    ],
  },
  {
    id: "estilo-enem-ing-008",
    title: "Passive voice in an archaeology discovery report",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Voz passiva e texto científico",
    day: 1,
    passage:
      "Beneath dense rainforest canopy, lidar laser pulses emitted from small aircraft revealed geometric earthworks that had been hidden for centuries. Researchers emphasize that these settlements were built by large Amazonian societies long before European contact.",
    prompt: "Segundo o relato arqueológico, o uso do laser lidar sobre a floresta permitiu",
    options: [
      "comprovar que a Amazônia permaneceu desabitada até a chegada dos europeus.",
      "identificar estruturas erguidas por sociedades amazônicas pré-coloniais.",
      "construir estradas modernas sob a copa das árvores sem derrubar a vegetação.",
      "ocultar antigos vestígios indígenas da pesquisa aérea conduzida por historiadores.",
      "substituir escavações em campo por reconstruções puramente fictícias em vídeo.",
    ],
    answer: 1,
    explanation: [
      "As construções passivas ('had been hidden', 'were built by large Amazonian societies long before European contact') confirmam a descoberta de estruturas construídas por sociedades indígenas muito antes da colonização europeia.",
    ],
  },
  {
    id: "estilo-enem-ing-009",
    title: "Algorithmic echo chambers and news literacy",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Mídia digital e pensamento crítico",
    day: 1,
    passage:
      "Because social feeds reward content that triggers outrage rather than careful verification, misleading headlines often spread six times faster than corrections. Media literacy educators therefore urge students to check who funded a site before sharing an alarming post.",
    prompt:
      "Diante da dinâmica de circulação de notícias descrita no texto, educadores recomendam que estudantes",
    options: [
      "compartilhem manchetes alarmantes rapidamente antes que sejam corrigidas online.",
      "verifiquem a fonte e o financiamento de um site antes de repassar postagens.",
      "confiem apenas em publicações que provoquem indignação imediata nas redes.",
      "deixem de acompanhar correções jornalísticas por circularem com maior rapidez.",
      "evitem qualquer leitura de notícias em plataformas digitais ou jornais impressos.",
    ],
    answer: 1,
    explanation: [
      "O trecho 'urge students to check who funded a site before sharing an alarming post' resume a orientação central de checagem prévia da origem e do financiamento da informação.",
    ],
  },
  {
    id: "estilo-enem-ing-010",
    title: "Poem on memory and migration",
    area: "Linguagens",
    subject: "Inglês",
    topic: "Poesia em língua inglesa",
    day: 1,
    passage:
      "My grandmother packed no silverware / when she crossed the ocean at nineteen — / only dried thyme folded in a handkerchief / and three lullabies she refuses to translate, / saying some warmth vanishes / the moment you switch tongues.",
    prompt:
      "Nos versos finais do poema, a recusa da avó em traduzir as canções de ninar expressa a ideia de que",
    options: [
      "ela esqueceu completamente o vocabulário de seu idioma natal após a viagem.",
      "determinados afetos e memórias culturais permanecem ligados à língua de origem.",
      "objetos metálicos valiosos pesavam mais que as lembranças trazidas na bagagem.",
      "aprender uma nova língua impede imigrantes de cozinhar receitas da infância.",
      "as canções tradicionais perderam o sentido porque os netos rejeitam a família.",
    ],
    answer: 1,
    explanation: [
      "Os versos 'some warmth vanishes / the moment you switch tongues' associam a língua materna à preservação do calor afetivo e da memória identitária da migrante.",
    ],
  },

  // ===================== ESPANHOL (10) =====================
  {
    id: "estilo-enem-esp-001",
    title: "Heterossemânticos em crônica sobre restaurante familiar",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Heterossemânticos (falsos cognatos)",
    day: 1,
    passage:
      "Al llegar al pequeño comedor de barrio, el abuelo prometió que el guiso estaba exquisito. Tras un largo viaje en tren, todos nos sentamos en silencio; todavía me acuerdo del aroma a comino y de las risas en la cocina.",
    prompt: "De acordo com a crônica, o narrador relembra uma refeição em que",
    options: [
      "o ensopado tinha sabor estranho depois de uma viagem de trem muito larga.",
      "o prato estava delicioso após uma longa viagem e ele ainda se lembra do aroma.",
      "o avô acordou cedo na cozinha porém se esqueceu de temperar o prato principal.",
      "os familiares reclamaram do silêncio incômodo durante uma viagem curta de ônibus.",
      "o restaurante fechou as portas antes que os viajantes conseguissem jantar.",
    ],
    answer: 1,
    explanation: [
      "Os heterossemânticos definem o sentido: 'exquisito' (delicioso), 'largo' (comprido/longo), 'todavía' (ainda) e 'me acuerdo' (eu me lembro).",
    ],
  },
  {
    id: "estilo-enem-esp-002",
    title: "Diversidade lexical do espanhol na América Latina",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Variação hispano-americana",
    day: 1,
    passage:
      "Un viajero que recorre Hispanoamérica descubre pronto que el mismo transporte urbano se llama 'colectivo' en Buenos Aires, 'guagua' en La Habana, 'camión' en Ciudad de México y 'buseta' en Bogotá, sin que por ello falte comprensión mutua.",
    prompt: "O exemplo apresentado no texto ilustra que a língua espanhola na América",
    options: [
      "fragmentou-se em idiomas incomunicáveis que impedem viajantes de se entenderem.",
      "apresenta rica diversidade regional de vocabulário preservando a inteligibilidade.",
      "adota obrigatoriamente os mesmos termos urbanos definidos pela academia de Madri.",
      "restringe o uso da palavra 'guagua' exclusivamente ao transporte de carga pesada.",
      "perdeu a unidade cultural ao incorporar palavras indígenas e caribenhas no cotidiano.",
    ],
    answer: 1,
    explanation: [
      "O texto destaca a variação lexical regional ('colectivo', 'guagua', 'camión', 'buseta') ressaltando 'sin que por ello falte comprensión mutua'.",
    ],
  },
  {
    id: "estilo-enem-esp-003",
    title: "Uso de 'sino' e argumentação em campanha educativa",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Conectores e argumentação",
    day: 1,
    passage:
      'Campaña de bibliotecas escolares en Chile: "Leer no es una obligación aburrida para aprobar exámenes, sino una ventana para discutir el mundo con voz propia y escuchar historias ajenas sin prejuicios."',
    prompt: "Na frase da campanha, a conjunção 'sino' estabelece uma relação de sentido que",
    options: [
      "condiciona o hábito de leitura apenas à obtenção de notas altas nas provas escolares.",
      "retifica a visão negativa inicial contrapondo a leitura como espaço de voz crítica.",
      "indica consequência automática entre evitar provas e abandonar bibliotecas públicas.",
      "expressa dúvida sobre a utilidade dos livros na escuta de histórias de outras culturas.",
      "equivaleria em português à expressão 'se não', introduzindo uma ameaça ao estudante.",
    ],
    answer: 1,
    explanation: [
      "Após uma oração negativa ('no es...'), 'sino' equivale a 'mas sim', substituindo a ideia rejeitada pela concepção afirmativa proposta pela campanha.",
    ],
  },
  {
    id: "estilo-enem-esp-004",
    title: "Mulheres na ciência hispano-americana",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Ciência e gênero",
    day: 1,
    passage:
      "Aunque las mujeres representan casi la mitad de las investigadoras en universidades latinoamericanas, su presencia cae drásticamente en los cargos directivos y en los premios de ingeniería. El informe señala que la brecha no responde a falta de vocación, sino a obstáculos institucionales y sobrecarga de cuidados.",
    prompt:
      "Segundo o relatório mencionado no texto, a menor presença feminina em cargos de liderança científica resulta de",
    options: [
      "desinteresse natural das estudantes latino-americanas pelas carreiras de engenharia.",
      "barreiras institucionais e sobrecarga desigual de tarefas de cuidado.",
      "número reduzido de mulheres matriculadas na graduação e na iniciação científica.",
      "proibição formal de que pesquisadoras concorram a bolsas internacionais de estudo.",
      "abandono das universidades públicas em favor de cargos executivos bem remunerados.",
    ],
    answer: 1,
    explanation: [
      "O texto descarta 'falta de vocación' e aponta diretamente 'obstáculos institucionales y sobrecarga de cuidados' como causas da disparidade ('brecha').",
    ],
  },
  {
    id: "estilo-enem-esp-005",
    title: "Crítica ao desperdício alimentar em reportagem",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Meio ambiente e consumo",
    day: 1,
    passage:
      "Cada año, toneladas de frutas y verduras en perfecto estado nutricional se desechan antes de llegar a los supermercados simplemente porque tienen manchas en la piel o formas irregulares. Cooperativas en Uruguay rescatan esas cosechas 'feas' para abastecer comedores comunitarios a mitad de precio.",
    prompt: "A iniciativa das cooperativas uruguaias descrita na reportagem combate",
    options: [
      "o consumo de alimentos vencidos que oferecem risco sanitário aos refeitórios.",
      "o descarte de alimentos nutritivos apenas por critérios estéticos.",
      "a venda de frutas orgânicas em feiras populares com preços abaixo do custo.",
      "a falta de espaço de armazenamento nos portos de exportação agrícola do país.",
      "o uso excessivo de embalagens recicláveis nos supermercados das grandes capitais.",
    ],
    answer: 1,
    explanation: [
      "As cooperativas aproveitam frutas e verduras nutritivas descartadas apenas por 'manchas en la piel o formas irregulares', enfrentando o desperdício estético.",
    ],
  },
  {
    id: "estilo-enem-esp-006",
    title: "Memória e ofício artesanal em Oaxaca",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Cultura e trabalho artesanal",
    day: 1,
    passage:
      "En los talleres textiles de Oaxaca, los tintes naturales obtenidos de la cochinilla y el añil exigen días de preparación paciente. Cuando marcas internacionales copian esos diseños sin permiso ni pago justo, las tejedoras denuncian no solo pérdida económica, sino el despojo de un relato comunitario.",
    prompt:
      "Para as tecelãs de Oaxaca, a apropriação não autorizada de seus padrões por grandes marcas representa",
    options: [
      "uma oportunidade vantajosa de divulgação gratuita das cores naturais no exterior.",
      "prejuízo financeiro aliado à usurpação de uma memória simbólica coletiva.",
      "incentivo necessário para substituir pigmentos naturais por tintas industriais.",
      "prova de que o artesanato tradicional já não desperta interesse fora do México.",
      "acordo comercial justo que reconhece a autoria ancestral das oficinas locais.",
    ],
    answer: 1,
    explanation: [
      "O trecho 'denuncian no solo pérdida económica, sino el despojo de un relato comunitario' destaca a dupla dimensão: perda material e violação cultural.",
    ],
  },
  {
    id: "estilo-enem-esp-007",
    title: "Rotina urbana e ironia em microconto",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Literatura hispânica (microconto)",
    day: 1,
    passage:
      "En la oficina instalaron un reloj enorme que mide la productividad en segundos y promete un bono al empleado más veloz. Desde entonces, nadie mira por la ventana, pero tampoco nadie recuerda qué problema intentábamos resolver al principio de la semana.",
    prompt:
      "O microconto constrói uma crítica irônica ao ambiente corporativo ao mostrar que a obsessão por velocidade",
    options: [
      "elevou a criatividade coletiva ao impedir distrações desnecessárias na janela.",
      "fez a equipe perder de vista o objetivo real em troca de metas numéricas.",
      "garantiu promoções justas e reduziu a jornada diária de todos os funcionários.",
      "estimulou debates profundos sobre os objetivos semanais de cada departamento.",
      "eliminou definitivamente o cansaço mental gerado por prazos curtos de escritório.",
    ],
    answer: 1,
    explanation: [
      "Ao medir tudo em segundos por um bônus de rapidez, os funcionários deixam de compreender o próprio objetivo da tarefa ('nadie recuerda qué problema intentábamos resolver'). Note também 'oficina' = escritório.",
    ],
  },
  {
    id: "estilo-enem-esp-008",
    title: "Transporte ferroviário e revitalização de povoados",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Sociedade e infraestrutura",
    day: 1,
    passage:
      "Cuando cerraron el ramal ferroviario en los años noventa, la estación de piedra quedó cubierta de maleza y la mitad de los jóvenes emigró. Hoy, la reapertura de dos frecuencias semanales no devolvió el bullicio de antaño, pero permitió reabrir la panadería y traer visitantes los fines de semana.",
    prompt:
      "Com base no texto, a reabertura parcial da linha de trem teve como efeito sobre o povoado",
    options: [
      "o retorno imediato de todos os jovens que haviam emigrado na década de 1990.",
      "a reativação gradual do comércio local e do fluxo de visitantes.",
      "a demolição da antiga estação de pedra para construir uma rodovia expressa.",
      "o aumento abrupto do êxodo juvenil devido ao preço elevado das passagens.",
      "a recuperação integral da movimentação comercial registrada há trinta anos.",
    ],
    answer: 1,
    explanation: [
      "O texto equilibra expectativas ('no devolvió el bullicio de antaño') e resultados concretos ('permitió reabrir la panadería y traer visitantes los fines de semana').",
    ],
  },
  {
    id: "estilo-enem-esp-009",
    title: "Expressões idiomáticas em conversa cotidiana",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Expressões idiomáticas",
    day: 1,
    passage:
      "— ¿Conseguiste terminar el proyecto antes del plazo? — ¡Qué va! Me costó un ojo de la cara conseguir los materiales y, para colmo, se cortó la luz dos horas antes de entregarlo. Aun así, no voy a tirar la toalla: lo presentaré mañana a primera hora.",
    prompt:
      "No diálogo, as expressões 'me costó un ojo de la cara' e 'no voy a tirar la toalla' indicam, respectivamente, que",
    options: [
      "o trabalho foi muito barato e o falante decidiu desistir da apresentação final.",
      "os materiais saíram caríssimos e o falante mantém a decisão de não desistir.",
      "houve um acidente ocular na oficina e o falante esqueceu a toalha em casa.",
      "o prazo foi prorrogado sem custos e o projeto já foi aprovado pela equipe.",
      "a falta de energia reduziu os gastos e cancelou a entrega prevista para amanhã.",
    ],
    answer: 1,
    explanation: [
      "'Costar un ojo de la cara' equivale a 'custar os olhos da cara' (muito caro), e 'no tirar la toalla' significa 'não jogar a toalha' (não desistir).",
    ],
  },
  {
    id: "estilo-enem-esp-010",
    title: "Música urbana e identidade bilíngue na fronteira",
    area: "Linguagens",
    subject: "Espanhol",
    topic: "Identidade cultural e música",
    day: 1,
    passage:
      "En ciudades fronterizas entre México y Estados Unidos, bandas jóvenes alternan versos en español e inglés dentro de una misma canción de cumbia y rock. Para sus integrantes, mezclar códigos no revela confusión, sino la forma fiel de narrar una vida que transcurre a ambos lados de la línea.",
    prompt:
      "Segundo os músicos mencionados na reportagem, a alternância entre espanhol e inglês nas letras representa",
    options: [
      "desconhecimento das regras gramaticais básicas de ambos os idiomas nacionais.",
      "expressão autêntica de uma identidade cultural vivida entre dois lados da fronteira.",
      "estratégia imposta por gravadoras para abandonar ritmos latinos como a cumbia.",
      "tentativa de impedir que ouvintes mexicanos compreendam o tema das canções.",
      "sinal de desaparecimento inevitável do espanhol nas cidades fronteiriças jovens.",
    ],
    answer: 1,
    explanation: [
      "O texto afirma que misturar códigos ('mezclar códigos') não é confusão, mas o modo fiel de expressar uma vivência cotidiana fronteiriça.",
    ],
  },
];

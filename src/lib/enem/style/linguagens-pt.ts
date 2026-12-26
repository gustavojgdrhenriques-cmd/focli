import type { StyleSeed } from "./types";

export const LINGUAGENS_PT_STYLE_SEEDS: readonly StyleSeed[] = [
  // ===================== PORTUGUÊS (10) =====================
  {
    id: "estilo-enem-por-001",
    title: "Adequação linguística em campanha de vacinação",
    area: "Linguagens",
    subject: "Português",
    topic: "Variação linguística",
    day: 1,
    passage:
      "Em uma campanha de rádio voltada a comunidades ribeirinhas, a equipe de saúde substituiu termos como 'profilaxia imunológica sazonal' por 'vacina gratuita no barco da saúde antes das cheias'.",
    prompt: "A reformulação linguística adotada pela equipe de saúde justifica-se por",
    options: [
      "abandonar a precisão informativa para reproduzir erros gramaticais da oralidade.",
      "adequar o registro vocabular ao público-alvo e garantir eficácia comunicativa.",
      "substituir a norma-padrão escrita por gírias restritas a jovens das capitais.",
      "comprovar a incapacidade dos ouvintes locais de compreender notícias de rádio.",
      "eliminar o caráter institucional da campanha para torná-la um texto literário.",
    ],
    answer: 1,
    explanation: [
      "Adequar o vocabulário ao suporte e aos interlocutores é princípio central da competência comunicativa.",
      "A linguagem clara amplia o alcance da informação de saúde pública sem qualquer prejuízo de correção.",
    ],
  },
  {
    id: "estilo-enem-por-002",
    title: "Valor lógico de conectivos em artigo de opinião",
    area: "Linguagens",
    subject: "Português",
    topic: "Coesão e conectivos",
    day: 1,
    passage:
      '"Embora a malha cicloviária tenha crescido 40% nos últimos cinco anos, a maioria dos bairros periféricos ainda carece de conexões seguras até os terminais de ônibus."',
    prompt:
      "No período acima, a substituição da conjunção 'Embora' mantém o sentido original e a correção gramatical — ajustando o verbo quando necessário — se trocada por",
    options: [
      "Portanto, indicando conclusão decorrente do crescimento registrado.",
      "Ainda que, preservando a relação de concessão entre os fatos.",
      "Porque, apresentando o crescimento das ciclovias como causa da carência.",
      "Conforme, estabelecendo relação de conformidade entre os dois dados.",
      "Caso, transformando a expansão já ocorrida em hipótese futura incerta.",
    ],
    answer: 1,
    explanation: [
      "'Embora' introduz uma oração subordinada adverbial concessiva, opondo um avanço parcial a uma limitação persistente.",
      "'Ainda que' preserva exatamente esse valor concessivo sem alterar a relação lógica entre as orações.",
    ],
  },
  {
    id: "estilo-enem-por-003",
    title: "Função da linguagem predominante em campanha social",
    area: "Linguagens",
    subject: "Português",
    topic: "Funções da linguagem",
    day: 1,
    passage:
      'Cartaz afixado em pontos de ônibus: "Verifique seu quintal toda semana. Tampe caixas-d\'água, vire garrafas e elimine água parada. A prevenção contra a dengue começa na sua casa."',
    prompt:
      "Pelo emprego de verbos no imperativo e direcionamento direto ao leitor, predomina nesse cartaz a função",
    options: [
      "metalinguística, pois explica as regras de construção de campanhas visuais.",
      "fática, pois testa apenas se o canal de leitura está livre de ruídos externos.",
      "apelativa, pois busca convencer o destinatário a adotar ações concretas.",
      "emotiva, pois expressa sentimentos pessoais íntimos do redator do cartaz.",
      "poética, pois prioriza jogos sonoros e ambiguidade acima da mensagem prática.",
    ],
    answer: 2,
    explanation: [
      "A função apelativa (ou conativa) centra-se no receptor, usando verbos no imperativo ('Verifique', 'Tampe', 'vire') e pronomes de 2ª/3ª pessoa para induzir comportamento.",
      "É a função característica de campanhas de saúde pública e peças publicitárias.",
    ],
  },
  {
    id: "estilo-enem-por-004",
    title: "Ironia como recurso crítico em crônica urbana",
    area: "Linguagens",
    subject: "Português",
    topic: "Figuras de linguagem",
    day: 1,
    passage:
      '"Admirável a eficiência do nosso trânsito matinal: em apenas duas horas consegui avançar quatro quarteirões e ler metade de um romance enquanto o semáforo permanecia solenemente vermelho."',
    prompt: "O efeito crítico construído pelo cronista apoia-se principalmente no uso da",
    options: [
      "eufemismo, ao suavizar a gravidade de um acidente ocorrido no cruzamento.",
      "ironia, ao empregar elogio aparente para denunciar a lentidão do tráfego.",
      "prosopopeia, ao atribuir intenções humanas ao romance lido no automóvel.",
      "onomatopeia, ao reproduzir foneticamente o ruído contínuo das buzinas.",
      "antítese pura, ao opor o prazer da leitura à utilidade das leis de trânsito.",
    ],
    answer: 1,
    explanation: [
      "O termo 'Admirável a eficiência' afirma literalmente o oposto do que os fatos seguintes comprovam (duas horas para quatro quarteirões).",
      "Essa inversão intencional entre o dito e o pretendido caracteriza a ironia.",
    ],
  },
  {
    id: "estilo-enem-por-005",
    title: "Intertextualidade em anúncio ambiental",
    area: "Linguagens",
    subject: "Português",
    topic: "Intertextualidade",
    day: 1,
    passage:
      'Uma campanha contra queimadas no Pantanal estampa a frase: "Minha terra tem palmeiras onde ardia o sabiá — preserve antes que reste apenas cinza."',
    prompt: "Ao retomar de forma alterada versos célebres de Gonçalves Dias, a campanha emprega",
    options: [
      "paráfrase fiel, reproduzindo sem mudança o elogio ufanista da natureza.",
      "paródia crítica, subvertendo o texto conhecido para alertar sobre destruição.",
      "citação científica literal voltada a catalogar espécies ameaçadas do bioma.",
      "plágio inadvertido por omitir a data de nascimento do poeta romântico.",
      "tradução intersemiótica de uma pintura histórica para linguagem jornalística.",
    ],
    answer: 1,
    explanation: [
      "A substituição de 'canta' por 'ardia' subverte o sentido original da 'Canção do Exílio' para provocar impacto ambiental.",
      "Essa retomada com inversão de sentido caracteriza a paródia.",
    ],
  },
  {
    id: "estilo-enem-por-006",
    title: "Diferença estrutural entre notícia e editorial",
    area: "Linguagens",
    subject: "Português",
    topic: "Gêneros jornalísticos",
    day: 1,
    passage:
      "Na capa de um jornal, o texto A relata horários, número de inscritos e locais de prova do concurso municipal; na página 2, o texto B, sem assinatura individual, defende que o município deveria ampliar o número de vagas docentes.",
    prompt:
      "Considerando os gêneros da esfera jornalística, os textos A e B correspondem, respectivamente, a",
    options: [
      "artigo de opinião assinado e entrevista pingue-pongue com candidatos.",
      "notícia informativa e editorial institucional do veículo de imprensa.",
      "crônica literária ficcional e carta aberta enviada por leitores locais.",
      "resenha crítica cultural e reportagem investigativa de longa duração.",
      "editorial de abertura e nota oficial publicada pela prefeitura municipal.",
    ],
    answer: 1,
    explanation: [
      "A notícia prioriza o relato objetivo dos fatos essenciais (o quê, quando, onde), enquanto o editorial expressa a posição institucional do jornal sem assinatura individual.",
    ],
  },
  {
    id: "estilo-enem-por-007",
    title: "Referenciação pronominal e coesão textual",
    area: "Linguagens",
    subject: "Português",
    topic: "Coesão referencial",
    day: 1,
    passage:
      '"A prefeitura reformou três bibliotecas de bairro e ampliou o horário das salas de estudo até as 21h. Essa iniciativa dobrou o número de empréstimos mensais entre estudantes do ensino médio."',
    prompt:
      "Na construção da coesão do parágrafo, a expressão 'Essa iniciativa' desempenha o papel de",
    options: [
      "introduzir um assunto inédito sem relação com as medidas mencionadas antes.",
      "retomar e encapsular as ações descritas na primeira frase evitando repetição.",
      "apontar para uma informação futura que só será apresentada no período seguinte.",
      "indicar oposição argumentativa entre a reforma física e o aumento de leitores.",
      "restringir o efeito positivo apenas à ampliação do horário noturno de leitura.",
    ],
    answer: 1,
    explanation: [
      "O pronome demonstrativo 'Essa' acompanhado do substantivo geral 'iniciativa' realiza coesão anafórica por encapsulamento.",
      "Ele resume o conjunto das duas medidas anteriores e conecta-as à consequência observada.",
    ],
  },
  {
    id: "estilo-enem-por-008",
    title: "Ambiguidade em manchete jornalística",
    area: "Linguagens",
    subject: "Português",
    topic: "Semântica e sintaxe",
    day: 1,
    passage:
      'Manchete publicada em portal de esportes: "Treinador elogia atacante que superou lesão em entrevista coletiva."',
    prompt:
      "A frase apresenta ambiguidade estrutural porque a posição da expressão 'em entrevista coletiva' permite interpretar tanto que",
    options: [
      "o treinador foi afastado do cargo quanto que o atleta mudou de equipe.",
      "o elogio ocorreu na coletiva quanto que a lesão teria sido superada ali.",
      "o atacante deu a entrevista sozinho quanto que a lesão nunca aconteceu.",
      "a entrevista foi cancelada antes do jogo quanto que houve derrota da equipe.",
      "o verbo 'elogiar' exige objeto indireto quanto que 'superar' é intransitivo.",
    ],
    answer: 1,
    explanation: [
      "O adjunto adverbial 'em entrevista coletiva' posicionado ao final pode modificar o verbo principal ('elogia') ou o verbo da oração subordinada ('superou').",
      "Deslocá-lo para o início ('Em entrevista coletiva, treinador elogia...') elimina a dupla leitura.",
    ],
  },
  {
    id: "estilo-enem-por-009",
    title: "Voz passiva e foco informativo em textos científicos",
    area: "Linguagens",
    subject: "Português",
    topic: "Sintaxe e efeito de sentido",
    day: 1,
    passage:
      'Em um relatório técnico lê-se: "Foram coletadas 120 amostras de água ao longo da bacia durante seis meses, registrando-se queda de 30% na turbidez após o reflorestamento das margens."',
    prompt:
      "A escolha de construções na voz passiva sem explicitar o agente da ação produz como efeito principal",
    options: [
      "ocultar os dados numéricos obtidos para dificultar a revisão por outros técnicos.",
      "destacar os procedimentos e resultados obtidos com tom impessoal e objetivo.",
      "conferir subjetividade emocional típica de diários pessoais e memórias íntimas.",
      "inviabilizar a identificação da relação temporal entre coleta e reflorestamento.",
      "transformar o relatório técnico em instrução direta no modo imperativo.",
    ],
    answer: 1,
    explanation: [
      "A voz passiva analítica ('Foram coletadas') e sintética ('registrando-se') coloca o foco no objeto pesquisado e nos resultados, não nos autores.",
      "Esse recurso constrói o efeito de impessoalidade característico de relatórios e artigos científicos.",
    ],
  },
  {
    id: "estilo-enem-por-010",
    title: "Neologismos digitais e dinâmica da língua",
    area: "Linguagens",
    subject: "Português",
    topic: "Formação de palavras e usos digitais",
    day: 1,
    passage:
      "Verbos como 'printar', 'maratonar' e 'cancelar' (no sentido de boicote virtual) passaram a circular amplamente em conversas cotidianas e reportagens brasileiras, obedecendo às terminações regulares da primeira conjugação (-ar).",
    prompt: "A rápida incorporação desses usos evidencia que a língua portuguesa",
    options: [
      "perde sua estrutura morfológica sempre que adota termos ligados à internet.",
      "adapta criações e empréstimos às próprias regras gramaticais para nomear novas práticas.",
      "depende de aprovação parlamentar prévia antes que falantes criem novos verbos.",
      "rejeita qualquer ampliação semântica de palavras já registradas em dicionários.",
      "substitui integralmente o vocabulário tradicional por termos estrangeiros sem flexão.",
    ],
    answer: 1,
    explanation: [
      "Os neologismos adaptam-se à morfologia do português (por exemplo, o sufixo verbal '-ar' em 'printar' e 'maratonar') ou ganham novos sentidos por extensão semântica.",
      "Isso comprova a vitalidade e a produtividade histórica do idioma diante de transformações culturais.",
    ],
  },

  // ===================== LITERATURA (10) =====================
  {
    id: "estilo-enem-lit-001",
    title: "Oralidade e ruptura formal na poesia de 1922",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Modernismo — 1ª Geração",
    day: 1,
    passage:
      "Nos poemas curtos da primeira fase modernista, versos sem métrica fixa misturam expressões de rua, humor rápido e cenas triviais de bonde e padaria para desafiar a solenidade dos sonetos parnasianos.",
    prompt: "Essa opção estética dos poetas da geração de 1922 revela o propósito de",
    options: [
      "resgatar a rigidez métrica e as rimas raras valorizadas no fim do século XIX.",
      "aproximar a poesia da fala cotidiana brasileira e renovar a forma literária.",
      "restringir os temas poéticos à mitologia greco-latina e a paisagens europeias.",
      "submeter a criação artística às normas prescritivas das gramáticas escolares.",
      "substituir a experimentação formal por narrativas históricas em versos alexandrinos.",
    ],
    answer: 1,
    explanation: [
      "Oswald de Andrade, Mário de Andrade e Manuel Bandeira romperam com o academicismo parnasiano usando verso livre, coloquialismo e ironia.",
      "O cotidiano brasileiro ganhou estatuto poético legítimo.",
    ],
  },
  {
    id: "estilo-enem-lit-002",
    title: "Narrador não confiável no Realismo machadiano",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Realismo (Machado de Assis)",
    day: 1,
    passage:
      "Em Dom Casmurro, Bento Santiago reconstrói suas memórias de juventude dirigindo-se diretamente ao leitor, selecionando indícios, omitindo respostas alheias e convidando-o a confirmar sua suspeita sobre Capitu.",
    prompt:
      "A escolha de um narrador em primeira pessoa marcado por ciúme e ironia produz como efeito literário",
    options: [
      "a entrega de uma prova documental definitiva que encerra o mistério do romance.",
      "a relativização da versão narrada, exigindo leitura crítica do narrador.",
      "a reprodução impessoal dos fatos tal como defendida pelo determinismo naturalista.",
      "a idealização romântica do casamento burguês no Rio de Janeiro oitocentista.",
      "a eliminação completa da participação ativa do leitor na interpretação da trama.",
    ],
    answer: 1,
    explanation: [
      "Machado de Assis constrói em Bento Santiago um narrador-advogado parcial cuja versão dos fatos é permeada por suspeitas e lacunas.",
      "O foco recai sobre a ambiguidade psicológica e o olhar enviesado do próprio narrador.",
    ],
  },
  {
    id: "estilo-enem-lit-003",
    title: "Linguagem seca e exclusão social em Vidas Secas",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Modernismo — Prosa de 30",
    day: 1,
    passage:
      "Na narrativa de Graciliano Ramos, capítulos quase independentes acompanham Fabiano e sua família em frases breves, vocabulário enxuto e longos silêncios que acompanham a aridez do sertão e o desamparo diante das autoridades.",
    prompt: "A concisão verbal característica de Vidas Secas articula forma e conteúdo porque",
    options: [
      "embeleza a paisagem da caatinga com adjetivos exuberantes típicos do Romantismo.",
      "traduz na economia verbal a privação material e social dos personagens.",
      "imita a linguagem técnica jurídica para aproximar Fabiano do discurso do patrão.",
      "evita qualquer retrato dos conflitos entre retirantes, fazendeiros e força policial.",
      "prioriza descrições fantasiosas que afastam o romance da realidade nordestina.",
    ],
    answer: 1,
    explanation: [
      "Graciliano Ramos adota uma prosa enxuta e contida para espelhar estilisticamente a escassez física e a dificuldade de articulação verbal de Fabiano.",
      "Forma e denúncia social integram-se sem sentimentalismo.",
    ],
  },
  {
    id: "estilo-enem-lit-004",
    title: "Dualismo e tensão espiritual na poesia barroca",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Barroco",
    day: 1,
    passage:
      "Em sonetos seiscentistas, imagens de luz e sombra, brevidade da vida terrena e culpa religiosa alternam-se em antíteses cerradas que expõem o dilema do sujeito dividido entre o prazer mundano e a salvação eterna.",
    prompt: "O predomínio de antíteses e paradoxos na estética barroca expressa",
    options: [
      "a harmonia serena entre razão científica e natureza pastoral do campo.",
      "o conflito entre valores da Contrarreforma e desejos terrenos.",
      "a confiança otimista no progresso industrial e na objetividade experimental.",
      "o desprezo pela elaboração retórica em favor de versos coloquiais espontâneos.",
      "a celebração exclusiva da independência política das colônias americanas.",
    ],
    answer: 1,
    explanation: [
      "O Barroco reflete a crise religiosa e cultural do século XVII, opondo corpo e alma, efemeridade e eternidade.",
      "Antíteses, paradoxos e hipérbatos materializam essa tensão interna.",
    ],
  },
  {
    id: "estilo-enem-lit-005",
    title: "Escrevivência e memória na literatura afro-brasileira",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Literatura contemporânea",
    day: 1,
    passage:
      "Ao formular o conceito de 'escrevivência', Conceição Evaristo reúne escrita e vivência para construir narrativas que partem de experiências coletivas de mulheres negras brasileiras sem reduzi-las a meras autobiografias individuais.",
    prompt: "Na literatura contemporânea brasileira, a proposta da escrevivência destaca-se por",
    options: [
      "restringir a ficção exclusivamente ao registro documental de datas oficiais.",
      "deslocar sujeitos historicamente silenciados da condição de objeto à de narradores.",
      "retomar os modelos épicos clássicos sem vínculo com a memória social urbana.",
      "negar o valor estético da narrativa ficcional em favor de relatórios estatísticos.",
      "padronizar a fala de todos os personagens conforme o português quinhentista.",
    ],
    answer: 1,
    explanation: [
      "A escrevivência confere autoria e protagonismo estético a experiências historicamente marginalizadas na literatura canônica.",
      "Ficção e memória coletiva entrelaçam-se para questionar apagamentos sociais e raciais.",
    ],
  },
  {
    id: "estilo-enem-lit-006",
    title: "Idealização pastoral e fuga da cidade no Arcadismo",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Arcadismo",
    day: 1,
    passage:
      "Sob pseudônimos pastoris, poetas mineiros do século XVIII exaltam a vida simples nos campos, o equilíbrio racional e o aproveitamento do instante presente (carpe diem), rejeitando os excessos retóricos do século anterior.",
    prompt: "Na poesia árcade, o convite à simplicidade do campo (fugere urbem) relaciona-se com",
    options: [
      "a defesa do misticismo sombrio e do pessimismo diante do fim dos tempos.",
      "a valorização iluminista da clareza, da moderação e da harmonia com a natureza.",
      "o retrato cru das favelas industriais surgidas após a mecanização urbana.",
      "a exaltação do exagero sentimental e da morte precoce típicos do ultrarromantismo.",
      "a rejeição completa de referências à cultura clássica greco-romana.",
    ],
    answer: 1,
    explanation: [
      "O Arcadismo (Neoclassicismo) dialoga com o Iluminismo, valorizando clareza expressiva, equilíbrio e a convenção do locus amoenus (lugar ameno).",
    ],
  },
  {
    id: "estilo-enem-lit-007",
    title: "Epifania e fluxo interior em Clarice Lispector",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Literatura pós-1945",
    day: 1,
    passage:
      "Em um conto de Clarice Lispector, uma dona de casa interrompe subitamente sua rotina de compras ao observar um desconhecido na rua, experimentando um instante de vertigem que a faz questionar a solidez do próprio cotidiano.",
    prompt: "Nesse tipo de narrativa intimista, o clímax do conto concentra-se principalmente",
    options: [
      "em reviravoltas policiais externas repletas de perseguições e enigmas materiais.",
      "na epifania subjetiva desencadeada por um detalhe banal da vida comum.",
      "na descrição minuciosa de ciclos econômicos regionais ao longo de gerações.",
      "na defesa explícita de um programa partidário ao final do desfecho narrativo.",
      "no humor caricatural voltado a ridicularizar costumes aristocráticos coloniais.",
    ],
    answer: 1,
    explanation: [
      "A prosa de Clarice Lispector privilegia o tempo psicológico, o monólogo interior e a epifania — revelação súbita diante de um evento aparentemente trivial.",
    ],
  },
  {
    id: "estilo-enem-lit-008",
    title: "Canto lírico e denúncia abolicionista no Romantismo",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Romantismo — 3ª Geração",
    day: 1,
    passage:
      "Em poemas declamados em praças públicas na década de 1860, Castro Alves abandona o recolhimento melancólico do eu lírico para expor com imagens grandiosas o horror dos navios negreiros e convocar a solidariedade coletiva.",
    prompt:
      "A produção da terceira geração romântica (condoreira) diferencia-se da segunda geração por",
    options: [
      "aprofundar o escapismo mórbido e o isolamento pessimista diante do mundo.",
      "engajar a poesia em causas públicas como a abolição da escravidão e a república.",
      "substituir a emotividade retórica pela descrição fria e científica do determinismo.",
      "adotar versos concretos visuais desprovidos de pontuação ou metáforas sonoras.",
      "eleger o indígena idealizado do século XVI como único herói possível da nação.",
    ],
    answer: 1,
    explanation: [
      "Enquanto a 2ª geração (ultrarromântica) voltava-se ao subjetivismo extremo e ao tédio, a 3ª geração (condoreira) assumiu tom oratório e engajamento social.",
    ],
  },
  {
    id: "estilo-enem-lit-009",
    title: "Poesia concreta e espaço visual da página",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Vanguardas pós-1950 (Concretismo)",
    day: 1,
    passage:
      "Em um poema concreto dos anos 1950, poucas palavras são fragmentadas em sílabas e distribuídas geometricamente na página branca, explorando tipografia, simetria e aproximações sonoras sem recorrer a versos tradicionais.",
    prompt: "Nesse projeto estético, a organização gráfica das palavras cumpre a função de",
    options: [
      "servir apenas como enfeite secundário dissociado do sentido verbal do poema.",
      "integrar dimensão visual, sonora e semântica na construção direta do significado.",
      "restaurar a linearidade narrativa dos longos poemas épicos renascentistas.",
      "impedir múltiplas possibilidades de leitura ao fixar uma única frase discursiva.",
      "substituir a linguagem verbal por relatos biográficos escritos em prosa confessional.",
    ],
    answer: 1,
    explanation: [
      "A Poesia Concreta (Augusto de Campos, Haroldo de Campos, Décio Pignatari) propõe o poema 'verbivocovisual', no qual espaço em branco e tipografia produzem sentido.",
    ],
  },
  {
    id: "estilo-enem-lit-010",
    title: "Sertão universal e invenção verbal em Guimarães Rosa",
    area: "Linguagens",
    subject: "Literatura",
    topic: "Regionalismo pós-1945",
    day: 1,
    passage:
      "Na fala de Riobaldo em Grande Sertão: Veredas, neologismos, arcaísmos e ritmos orais do interior mineiro combinam-se a indagações filosóficas sobre o bem, o mal, o destino e a travessia humana.",
    prompt:
      "Ao recriar poeticamente a língua falada no sertão, Guimarães Rosa supera o regionalismo documentário porque",
    options: [
      "transcreve foneticamente o dialeto rural apenas para produzir efeito cômico.",
      "transforma a matéria regional em experiência estética e filosófica universal.",
      "elimina qualquer marca de oralidade para adotar o estilo acadêmico português.",
      "reduz o sertão a um catálogo geográfico de espécies da flora do Cerrado.",
      "abandona o enredo narrativo para redigir tratados sistemáticos de filologia.",
    ],
    answer: 1,
    explanation: [
      "Guimarães Rosa não copia passivamente a fala caipira: reinventa a língua portuguesa a partir de matrizes orais e eruditas, universalizando os dilemas humanos do sertão.",
    ],
  },

  // ===================== ARTES (10) =====================
  {
    id: "estilo-enem-art-001",
    title: "Readymade e deslocamento do objeto na arte moderna",
    area: "Linguagens",
    subject: "Artes",
    topic: "Dadaísmo e arte conceitual",
    day: 1,
    passage:
      "Em 1917, Marcel Duchamp apresentou um urinol industrial de porcelana assinado com pseudônimo para uma exposição em Nova York, provocando debate sobre quem define o que merece entrar em um museu.",
    prompt: "O gesto artístico do readymade revolucionou a arte do século XX ao",
    options: [
      "exigir perfeição artesanal manual como critério único de valor estético.",
      "deslocar o foco da técnica manual para a ideia e a crítica institucional.",
      "proibir a exibição de objetos cotidianos em galerias públicas de arte moderna.",
      "defender a imitação fotográfica fiel da natureza como finalidade da escultura.",
      "eliminar o papel interpretativo do público diante das exposições artísticas.",
    ],
    answer: 1,
    explanation: [
      "Ao deslocar um objeto industrial comum para o espaço expositivo, Duchamp questionou o conceito tradicional de obra de arte e abriu caminho para a arte conceitual.",
    ],
  },
  {
    id: "estilo-enem-art-002",
    title: "Neoconcretismo e participação ativa do espectador",
    area: "Linguagens",
    subject: "Artes",
    topic: "Arte contemporânea brasileira",
    day: 1,
    passage:
      "Nos Parangolés de Hélio Oiticica e nos Bichos articulados de Lygia Clark, a obra só se completa quando o público veste as capas coloridas, dança com elas ou manipula suas dobradiças metálicas.",
    prompt: "Essa proposta neoconcreta brasileira rompe com o modelo museológico tradicional ao",
    options: [
      "manter a obra atrás de vitrines isoladas para garantir contemplação distante.",
      "transformar o espectador passivo em cocriador corporal e sensorial da obra.",
      "restringir a fruição artística a colecionadores especializados em pintura a óleo.",
      "negar qualquer relação entre arte visual, corpo em movimento e música popular.",
      "retornar aos temas mitológicos da pintura histórica acadêmica do século XIX.",
    ],
    answer: 1,
    explanation: [
      "O Neoconcretismo superou a distância contemplativa tradicional, convidando o participante a tocar, vestir e ativar a obra no espaço.",
    ],
  },
  {
    id: "estilo-enem-art-003",
    title: "Grafite urbano e disputa simbólica na cidade",
    area: "Linguagens",
    subject: "Artes",
    topic: "Arte urbana",
    day: 1,
    passage:
      "Em viadutos e empenas cegas de metrópoles brasileiras, murais de grafite retratam rostos periféricos, referências afro-indígenas e críticas sociais, dialogando diretamente com quem circula diariamente pelo transporte público.",
    prompt: "Como manifestação artística contemporânea, o grafite caracteriza-se sobretudo por",
    options: [
      "limitar o acesso à experiência estética a galerias privadas com ingresso pago.",
      "ressignificar muros urbanos e ampliar o contato cotidiano com a arte.",
      "padronizar fachadas comerciais seguindo manuais publicitários corporativos.",
      "rejeitar o uso de cor, tipografia e narrativas ligadas à memória dos bairros.",
      "substituir permanentemente os museus históricos por anúncios governamentais.",
    ],
    answer: 1,
    explanation: [
      "O grafite ocupa muros e estruturas urbanas, transformando o espaço coletivo em suporte aberto de expressão estética, identidade e crítica social.",
    ],
  },
  {
    id: "estilo-enem-art-004",
    title: "Tropicália e mistura de referências culturais",
    area: "Linguagens",
    subject: "Artes",
    topic: "Música brasileira",
    day: 1,
    passage:
      "No fim dos anos 1960, o movimento tropicalista uniu guitarras elétricas, berimbaus, arranjos orquestrais eruditos, ritmos nordestinos e imagens publicitárias, irritando tanto setores conservadores quanto defensores de um purismo nacionalista.",
    prompt: "A estratégia estética do Tropicalismo dialoga com a antropofagia modernista por",
    options: [
      "recusar qualquer instrumento ou influência musical originada fora do Brasil.",
      "copiar integralmente o rock estrangeiro apagando gêneros populares brasileiros.",
      "devorar criticamente elementos locais e globais em síntese irônica e inovadora.",
      "abandonar toda referência ao contexto político brasileiro durante a ditadura.",
      "restaurar exclusivamente o repertório erudito de salão do período imperial.",
    ],
    answer: 2,
    explanation: [
      "Assim como Oswald de Andrade nos anos 1920, a Tropicália combinou tradições brasileiras e cultura pop internacional de maneira crítica e criativa.",
    ],
  },
  {
    id: "estilo-enem-art-005",
    title: "Patrimônio imaterial e salvaguarda de saberes",
    area: "Linguagens",
    subject: "Artes",
    topic: "Patrimônio cultural",
    day: 1,
    passage:
      "O reconhecimento da Roda de Capoeira, do Frevo e do Ofício das Baianas de Acarajé pelo Iphan protege não prédios de pedra e cal, mas práticas vivas transmitidas entre gerações por mestres e comunidades.",
    prompt: "A noção de patrimônio cultural imaterial amplia as políticas de preservação ao",
    options: [
      "congelar manifestações populares impedindo qualquer adaptação histórica.",
      "valorizar saberes, celebrações e expressões vivas ligadas à identidade coletiva.",
      "substituir a conservação de centros históricos tombados por eventos turísticos.",
      "restringir o reconhecimento oficial a monumentos arquitetônicos coloniais europeus.",
      "transferir a propriedade comercial de festas comunitárias a empresas privadas.",
    ],
    answer: 1,
    explanation: [
      "O patrimônio imaterial reconhece que cultura também se materializa em saberes, danças, músicas e rituais vivos mantidos pelas comunidades.",
    ],
  },
  {
    id: "estilo-enem-art-006",
    title: "Cubismo e ruptura com a perspectiva renascentista",
    area: "Linguagens",
    subject: "Artes",
    topic: "Vanguardas europeias",
    day: 1,
    passage:
      "Em telas cubistas de Pablo Picasso e Georges Braque, um violão ou um rosto humano é decomposto em planos geométricos que exibem simultaneamente frente, perfil e topo na superfície bidimensional.",
    prompt: "Ao abandonar o ponto de vista único fixado desde o Renascimento, o Cubismo propõe",
    options: [
      "uma representação mais fiel aos efeitos efêmeros da luz solar ao ar livre.",
      "uma construção intelectual do objeto visto sob múltiplos ângulos ao mesmo tempo.",
      "o retrato espontâneo de sonhos inconscientes livres de geometria estrutural.",
      "a imitação ilusionista de profundidade tridimensional por meio do claro-escuro.",
      "a eliminação completa de objetos reconhecíveis em favor de manchas aleatórias.",
    ],
    answer: 1,
    explanation: [
      "O Cubismo rompeu com a perspectiva linear única ao decompor volumes em facetas geométricas simultâneas, inspirando-se também em máscaras africanas.",
    ],
  },
  {
    id: "estilo-enem-art-007",
    title: "Teatro do Oprimido e participação cênica",
    area: "Linguagens",
    subject: "Artes",
    topic: "Artes cênicas",
    day: 1,
    passage:
      "No Teatro-Fórum criado por Augusto Boal, atores encenam uma situação concreta de injustiça cotidiana; na reapresentação, qualquer pessoa da plateia pode interromper a cena, subir ao palco e testar alternativas de enfrentamento.",
    prompt: "Essa metodologia teatral busca converter o público em 'espect-ator' com o objetivo de",
    options: [
      "manter a separação rígida entre palco iluminado e plateia silenciosa.",
      "ensaiar coletivamente soluções críticas para conflitos sociais reais pela cena.",
      "substituir o diálogo coletivo pela recitação fiel de tragédias clássicas gregas.",
      "oferecer entretenimento escapista desconectado das vivências da comunidade.",
      "selecionar apenas atores profissionais diplomados para intervir na peça.",
    ],
    answer: 1,
    explanation: [
      "Augusto Boal criou o Teatro do Oprimido como ferramenta estética e política de diálogo, transformando espectadores em agentes ativos na cena.",
    ],
  },
  {
    id: "estilo-enem-art-008",
    title: "Cinema Novo e 'estética da fome' no Brasil",
    area: "Linguagens",
    subject: "Artes",
    topic: "Cinema brasileiro",
    day: 1,
    passage:
      "Com câmeras na mão, locações reais no sertão e orçamentos modestos, cineastas do Cinema Novo dos anos 1960 recusaram o padrão luxuoso dos grandes estúdios estrangeiros para filmar contradições sociais brasileiras.",
    prompt: "A proposta cinematográfica desse movimento caracterizou-se por",
    options: [
      "reproduzir comédias musicais importadas voltadas ao escapismo de bilheteria.",
      "transformar a precariedade técnica em linguagem autoral de denúncia social.",
      "priorizar efeitos especiais de estúdio sobre filmagens em espaços externos reais.",
      "evitar temas ligados à seca, à miséria rural e aos conflitos políticos nacionais.",
      "substituir diálogos em português por trilhas instrumentais sem contexto local.",
    ],
    answer: 1,
    explanation: [
      "Glauber Rocha e Nelson Pereira dos Santos sintetizaram o lema 'uma câmera na mão e uma ideia na cabeça', unindo baixo orçamento e consciência crítica.",
    ],
  },
  {
    id: "estilo-enem-art-009",
    title: "Fotografia documental e enquadramento autoral",
    area: "Linguagens",
    subject: "Artes",
    topic: "Fotografia e linguagem visual",
    day: 1,
    passage:
      "Dois fotógrafos cobrem a mesma manifestação pública: o primeiro usa plano aberto de cima mostrando a multidão na avenida; o segundo escolhe plano fechado em contra-plongée destacando apenas o rosto e o cartaz de um manifestante.",
    prompt:
      "A comparação entre as duas imagens demonstra que a fotografia jornalística e documental",
    options: [
      "constitui espelho mecânico neutro, incapaz de refletir escolhas do fotógrafo.",
      "produz sentidos próprios conforme ângulo, luz e recorte escolhidos.",
      "perde valor informativo sempre que utiliza lentes que aproximam o retratado.",
      "depende exclusivamente da resolução técnica da câmera para comunicar um fato.",
      "anula a necessidade de legenda contextual ao apresentar qualquer cena urbana.",
    ],
    answer: 1,
    explanation: [
      "Toda fotografia envolve escolhas de enquadramento, ângulo, foco e momento do disparo, configurando um ponto de vista visual e discursivo.",
    ],
  },
  {
    id: "estilo-enem-art-010",
    title: "Arte indígena contemporânea em bienais e museus",
    area: "Linguagens",
    subject: "Artes",
    topic: "Arte indígena contemporânea",
    day: 1,
    passage:
      "Artistas indígenas contemporâneos como Jaider Esbell e Denilson Baniwa ocupam galerias e bienais internacionais com telas, vídeos e instalações que articulam cosmologias originárias, ironia política e denúncia ambiental.",
    prompt:
      "A presença crescente desses artistas no circuito contemporâneo questiona a visão colonial que",
    options: [
      "reconhece os povos indígenas como criadores atuais em diálogo com múltiplas mídias.",
      "enquadra a produção indígena apenas como peça etnográfica congelada no passado.",
      "valoriza a diversidade linguística e visual das diferentes etnias brasileiras.",
      "incorpora narrativas ancestrais em debates atuais sobre crise climática global.",
      "permite que curadores indígenas decidam como suas obras são apresentadas.",
    ],
    answer: 1,
    explanation: [
      "A arte indígena contemporânea afirma autoria individual e coletiva no presente, recusando o estereótipo museológico que reduz povos originários a objetos do passado.",
    ],
  },

  // ===================== EDUCAÇÃO FÍSICA (10) =====================
  {
    id: "estilo-enem-edf-001",
    title: "Padrões estéticos digitais e saúde de adolescentes",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Corpo, estética e mídia",
    day: 1,
    passage:
      "Pesquisas com estudantes do ensino médio indicam crescimento na busca por dietas restritivas sem acompanhamento e uso precoce de substâncias anabolizantes após exposição prolongada a perfis fitness com imagens retocadas por filtros.",
    prompt:
      "Sob a perspectiva da Educação Física voltada à saúde coletiva, esse cenário alerta para",
    options: [
      "a equivalência direta entre hipertrofia muscular acelerada e pleno equilíbrio clínico.",
      "os riscos físicos e psíquicos de perseguir modelos corporais artificiais da mídia.",
      "a comprovação de que redes sociais substituem com segurança a orientação médica.",
      "a ineficácia de atividades físicas moderadas na prevenção de doenças crônicas.",
      "a obrigação escolar de classificar estudantes conforme medidas corporais ideais.",
    ],
    answer: 1,
    explanation: [
      "A corpolatria estimulada por imagens editadas associa-se a transtornos alimentares, dismorfia corporal e uso perigoso de anabolizantes.",
      "A Educação Física crítica diferencia saúde integral de padrão estético mercadológico.",
    ],
  },
  {
    id: "estilo-enem-edf-002",
    title: "Espaços públicos de lazer e combate ao sedentarismo",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Saúde coletiva e determinantes sociais",
    day: 1,
    passage:
      "Levantamento municipal revelou índices bem menores de prática regular de caminhada e ciclismo em bairros sem calçadas contínuas, iluminação noturna ou praças esportivas gratuitas, mesmo onde moradores conhecem os benefícios do exercício.",
    prompt: "Os dados do levantamento permitem concluir que a redução do sedentarismo na população",
    options: [
      "depende exclusivamente de força de vontade individual e campanhas motivacionais.",
      "exige políticas urbanas com infraestrutura segura e lazer gratuito.",
      "ocorre apenas quando famílias contratam academias privadas especializadas.",
      "independe das condições de mobilidade, iluminação e jornada de trabalho no bairro.",
      "mostra que a informação sobre saúde não tem utilidade na prevenção de doenças.",
    ],
    answer: 1,
    explanation: [
      "O conceito ampliado de saúde reconhece determinantes sociais e ambientais: espaços seguros, gratuitos e próximos de casa ampliam diretamente a atividade física.",
    ],
  },
  {
    id: "estilo-enem-edf-003",
    title: "Esporte paralímpico e tecnologia assistiva",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Inclusão e esporte adaptado",
    day: 1,
    passage:
      "No futebol de cegos (futebol de 5), a bola contém guizos internos, as laterais da quadra possuem bandas de contenção, o goleiro é o único jogador vidente e a torcida mantém silêncio durante a disputa de bola.",
    prompt:
      "As adaptações regulamentares adotadas nessa modalidade paralímpica têm como finalidade",
    options: [
      "transformar a competição em atividade recreativa sem exigência técnica ou tática.",
      "garantir equidade perceptiva, segurança e alto rendimento esportivo aos atletas.",
      "impedir a participação de treinadores ou guias na orientação espacial de quadra.",
      "reduzir o grau de competitividade para evitar contato físico entre as equipes.",
      "substituir as regras oficiais internacionais por critérios locais improvisados.",
    ],
    answer: 1,
    explanation: [
      "As adaptações do esporte paralímpico preservam a competitividade e o alto desempenho, removendo barreiras sensoriais ou motoras com justiça esportiva.",
    ],
  },
  {
    id: "estilo-enem-edf-004",
    title: "Desigualdade de gênero na cobertura esportiva",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Esporte, mídia e gênero",
    day: 1,
    passage:
      "No Brasil, um decreto de 1941 proibiu mulheres de praticar modalidades como futebol, lutas e halterofilismo sob o argumento de 'incompatibilidade com a natureza feminina', restrição que só foi revogada em 1979.",
    prompt: "Esse histórico institucional ajuda a explicar por que o esporte feminino brasileiro",
    options: [
      "dispõe hoje exatamente dos mesmos patrocínios e salários que o futebol masculino.",
      "enfrenta lacunas históricas de investimento, estrutura e visibilidade.",
      "foi proibido apenas por desinteresse espontâneo das atletas brasileiras no século XX.",
      "alcançou profissionalização plena ainda na década de 1950 em todos os estados.",
      "não exige políticas de incentivo escolar para ampliar a base de novas praticantes.",
    ],
    answer: 1,
    explanation: [
      "Quase quatro décadas de proibição legal atrasaram formação de ligas, categorias de base e patrocínios, deixando efeitos estruturais até hoje.",
    ],
  },
  {
    id: "estilo-enem-edf-005",
    title: "Capoeira: luta, dança e patrimônio afro-brasileiro",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Lutas e cultura corporal",
    day: 1,
    passage:
      "Criminalizada no Código Penal republicano de 1890 e posteriormente estruturada em escolas por mestres como Bimba e Pastinha, a capoeira integra golpes de defesa, musicalidade do berimbau, canto coletivo e ancestralidade africana.",
    prompt: "A trajetória histórica da capoeira demonstra que as práticas corporais",
    options: [
      "limitam-se a gestos biomecânicos neutros sem ligação com conflitos sociais.",
      "carregam disputas culturais, memória de resistência e construção de identidade.",
      "só adquirem valor educativo quando abandonam música e elementos rituais.",
      "foram aceitas sem preconceito pelas elites urbanas desde o período imperial.",
      "perdem significado histórico ao serem ensinadas em escolas públicas contemporâneas.",
    ],
    answer: 1,
    explanation: [
      "A capoeira sintetiza luta, jogo, dança e resistência cultural afro-brasileira, evidenciando o sentido histórico da cultura corporal de movimento.",
    ],
  },
  {
    id: "estilo-enem-edf-006",
    title: "Esporte educacional versus seleção excludente na escola",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Esporte na escola",
    day: 1,
    passage:
      "Em vez de separar apenas os alunos mais habilidosos para o campeonato interclasses enquanto o restante da turma assiste da arquibancada, uma professora adaptou regras mistas e rodízio de funções para que todos jogassem.",
    prompt:
      "A intervenção pedagógica da professora alinha-se aos princípios da Educação Física escolar ao",
    options: [
      "reproduzir fielmente a lógica eliminatória do esporte profissional espetacularizado.",
      "garantir participação inclusiva, cooperação e vivência corporal de todos.",
      "extinguir qualquer regra coletiva impedindo o aprendizado tático das modalidades.",
      "privilegiar exclusivamente o desempenho atlético para descobrir talentos olímpicos.",
      "substituir a prática corporal em quadra por avaliações teóricas sobre arbitragem.",
    ],
    answer: 1,
    explanation: [
      "O esporte na escola tem caráter educacional e inclusivo: adaptar regras permite que estudantes de diferentes níveis motores participem e aprendam juntos.",
    ],
  },
  {
    id: "estilo-enem-edf-007",
    title: "Diferença entre atividade física cotidiana e exercício",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Fisiologia e estilo de vida ativo",
    day: 1,
    passage:
      "Diretrizes da Organização Mundial da Saúde recomendam ao menos 150 minutos semanais de movimentação moderada para adultos, incluindo deslocamento ativo a pé ou de bicicleta, dança, jardinagem ou treinos orientados.",
    prompt: "Essas recomendações ampliam a promoção da saúde populacional porque reconhecem que",
    options: [
      "somente treinos de alta intensidade em academias geram benefícios cardiovasculares.",
      "movimentos cotidianos acumulados ao longo da semana também protegem a saúde.",
      "atividades abaixo de duas horas diárias contínuas não alteram o gasto energético.",
      "o deslocamento ativo substitui integralmente o sono adequado e a hidratação.",
      "adultos sedentários devem iniciar imediatamente corridas extenuantes sem adaptação.",
    ],
    answer: 1,
    explanation: [
      "Tanto atividades físicas cotidianas quanto exercícios físicos estruturados contribuem para reduzir riscos cardiovasculares, metabólicos e de saúde mental.",
    ],
  },
  {
    id: "estilo-enem-edf-008",
    title: "Jogos tradicionais e sociabilidade na infância",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Jogos e brincadeiras",
    day: 1,
    passage:
      "Brincadeiras de rua como queimada, amarelinha e pique-bandeira permitem que as próprias crianças negociem limites do campo, ajustem regras para colegas menores e resolvam impasses sem juiz externo.",
    prompt:
      "Além do desenvolvimento motor, essas práticas lúdicas favorecem a formação social porque estimulam",
    options: [
      "a obediência passiva a regulamentos internacionais rígidos e imutáveis.",
      "a autonomia na negociação de regras, empatia e solução de conflitos.",
      "o isolamento individual prolongado típico do consumo passivo de telas.",
      "a especialização esportiva precoce voltada à profissionalização infantil.",
      "a eliminação do caráter simbólico e imaginativo presente no brincar.",
    ],
    answer: 1,
    explanation: [
      "Diferentemente do esporte institucionalizado com regras fixas, o jogo popular é flexível e desenvolve negociação democrática, cooperação e criatividade.",
    ],
  },
  {
    id: "estilo-enem-edf-009",
    title: "Doping esportivo: ética e riscos fisiológicos",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Ética no esporte e fisiologia",
    day: 1,
    passage:
      "Agências antidoping monitoram o uso de hormônios como eritropoietina sintética (EPO), empregada ilegalmente por alguns atletas de resistência para elevar a produção de hemácias e o transporte sanguíneo de oxigênio.",
    prompt:
      "O uso dessa substância é banido no esporte competitivo porque, além de violar a lealdade da disputa,",
    options: [
      "diminui a capacidade de coagulação causando perda imediata de massa óssea.",
      "aumenta a viscosidade sanguínea e eleva o risco de trombose e eventos cardíacos.",
      "reduz o número de glóbulos vermelhos provocando anemia aguda durante a prova.",
      "impede a absorção de carboidratos musculares nas provas de curta duração.",
      "oferece vantagens idênticas ao treinamento regular em altitude sem efeitos colaterais.",
    ],
    answer: 1,
    explanation: [
      "O excesso artificial de hemácias torna o sangue mais viscoso, sobrecarregando o coração e elevando drasticamente o risco de trombose, AVC e infarto.",
    ],
  },
  {
    id: "estilo-enem-edf-010",
    title: "Danças populares e diversidade corporal",
    area: "Linguagens",
    subject: "Educação Física",
    topic: "Dança e cultura corporal",
    day: 1,
    passage:
      "Em festivais de frevo, carimbó, quadrilha junina e samba de roda, pessoas de diferentes idades, estaturas e biótipos ocupam a roda coletivamente, valorizando ritmo, improviso e transmissão comunitária.",
    prompt:
      "Essa característica das danças populares brasileiras contrasta com concepções excludentes de dança ao",
    options: [
      "exigir um único padrão corporal esguio e formação clássica prévia obrigatória.",
      "afirmar a expressividade corporal como direito acessível à diversidade de corpos.",
      "eliminar o vínculo entre passos coreográficos, música regional e festa coletiva.",
      "reduzir o movimento dançado à contagem calórica isolada de calorias gastas.",
      "separar rigidamente bailarinos jovens de mestres idosos durante as celebrações.",
    ],
    answer: 1,
    explanation: [
      "As danças populares celebram a pluralidade de corpos, idades e saberes comunitários, contrapondo-se à exclusão estética.",
    ],
  },
];

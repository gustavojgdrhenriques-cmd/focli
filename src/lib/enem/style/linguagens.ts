import type { Question } from "../catalog";
import {
  buildConceptualDrafts,
  finalizeStyleQuestions,
  STYLE_SUBJECT_QUOTAS,
  type ConceptualTheme,
  type QuestionDraft,
} from "./helpers";

const PORTUGUES_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Variação linguística",
    concept: "variação regional, social e situacional da língua portuguesa",
    shortTitle: "Variação linguística e adequação comunicativa",
    definition:
      "diversidade natural de usos da língua conforme região, faixa etária, grupo social e grau de formalidade",
    mechanism:
      "Toda variedade linguística possui gramática interna consistente e cumpre funções identitárias e comunicativas; o critério adequado é a adequação ao contexto, não a ideia de erro absoluto.",
    exampleCase:
      "Em crônicas urbanas e sambas paulistanos, formas coloquiais expressam identidade cultural e aproximam o texto dos ouvintes.",
    realImpact:
      "Combater o preconceito linguístico valoriza a pluralidade cultural brasileira sem abrir mão do ensino da norma-padrão em contextos formais.",
    contrastingConcept:
      "visão prescritivista rígida que rotula variantes populares como degeneração",
    distractors: [
      "Qualquer variedade diferente da norma-padrão escrita impede a comunicação entre falantes brasileiros.",
      "O preconceito linguístico justifica-se cientificamente porque variantes regionais não possuem regras.",
      "A fala cotidiana informal deve seguir exatamente a mesma sintaxe de um parecer jurídico.",
      "Expressões regionais empobrecem a literatura e devem ser eliminadas de romances e canções.",
      "A língua portuguesa permaneceu imutável desde o século XVI sem incorporar termos indígenas ou africanos.",
      "Ensinar norma-padrão exige proibir que estudantes usem sua variedade materna na comunidade.",
    ],
    keyDetail:
      "Adequação linguística ≠ erro: norma-padrão é necessária em contextos formais, mas variantes regionais e sociais são legítimas.",
  },
  {
    topic: "Funções da linguagem",
    concept: "predomínio das funções referencial, conativa, poética e metalinguística",
    shortTitle: "Funções da linguagem em gêneros textuais",
    definition:
      "ênfase comunicativa do texto conforme o elemento priorizado: referente, interlocutor, mensagem, emissor, canal ou código",
    mechanism:
      "Um texto pode combinar várias funções, mas uma predomina: a referencial informa objetivamente, a conativa (apelativa) convoca o leitor, a poética elabora a forma e a metalinguística explica o próprio código.",
    exampleCase:
      "Um poema que reflete sobre o próprio ato de escolher palavras e construir versos evidencia a função metalinguística associada à função poética.",
    realImpact:
      "Identificar a função predominante ajuda a reconhecer o propósito social de campanhas públicas, notícias, crônicas e verbetes.",
    contrastingConcept: "presença obrigatória de apenas uma função isolada em todo texto",
    distractors: [
      "A função fática ocorre quando o texto foca exclusivamente na biografia íntima do emissor.",
      "Campanhas de vacinação usam prioritariamente a função metalinguística para definir dicionários.",
      "Na função referencial, o autor privilegia rimas subjetivas em vez de dados objetivos.",
      "A função emotiva (expressiva) centra-se no canal físico de transmissão, como testar um microfone.",
      "Um texto literário nunca pode combinar função poética e função conativa ao mesmo tempo.",
      "A função conativa caracteriza-se pela ausência total de verbos no imperativo ou apelo ao leitor.",
    ],
    keyDetail:
      "Referencial = informação; Conativa = persuasão/leitor; Emotiva = eu/emissor; Fática = canal; Metalinguística = código; Poética = forma da mensagem.",
  },
  {
    topic: "Coesão e coerência textual",
    concept: "coesão referencial e sequencial na progressão do texto",
    shortTitle: "Conectivos, retomadas e progressão temática",
    definition:
      "articulação gramatical e semântica entre palavras, períodos e parágrafos por meio de pronomes, sinônimos e conectores",
    mechanism:
      "Retomadas anafóricas evitam repetições mecânicas enquanto operadores argumentativos (embora, portanto, contudo) orientam relações de oposição, causa, concessão e conclusão.",
    exampleCase:
      "A substituição de um conectivo concessivo ('embora') por um conclusivo ('portanto') inverte a relação lógica entre as duas orações de um editorial.",
    realImpact:
      "O domínio da coesão garante clareza argumentativa na leitura de textos complexos e na escrita dissertativo-argumentativa.",
    contrastingConcept: "justaposição de frases soltas sem relação lógica de sentido",
    distractors: [
      "Conectivos adversativos como 'contudo' e 'todavia' expressam exatamente a mesma ideia de 'portanto'.",
      "A coerência textual depende exclusivamente da ortografia correta, mesmo quando há contradição lógica.",
      "Pronomes demonstrativos como 'esse' e 'isso' nunca podem retomar ideias já apresentadas antes.",
      "A substituição lexical por hiperônimos gera ambiguidade obrigatória e prejudica a coesão.",
      "Um texto repleto de conectivos desconexos torna-se automaticamente coerente.",
      "A elipse de um termo já identificável no contexto destrói sempre a compreensão do período.",
    ],
    keyDetail:
      "Coesão é a ligação explícita na superfície do texto (conectores, pronomes); coerência é a consistência lógica e semântica global.",
  },
  {
    topic: "Intertextualidade",
    concept: "paródia, paráfrase e alusão entre textos",
    shortTitle: "Intertextualidade e diálogo entre discursos",
    definition:
      "presença explícita ou implícita de um texto anterior na construção de sentidos de um novo texto",
    mechanism:
      "Na paráfrase, reafirma-se a ideia do texto-fonte com novas palavras; na paródia, subverte-se ou ironiza-se o original para produzir crítica ou humor.",
    exampleCase:
      "Uma releitura contemporânea da Canção do Exílio que substitui palmeiras por concreto e poluição usa paródia para provocar reflexão socioambiental.",
    realImpact:
      "Reconhecer referências intertextuais é decisivo para captar ironia, crítica social e humor em charges, crônicas e campanhas.",
    contrastingConcept: "plágio literal sem recriação crítica nem diálogo de sentido",
    distractors: [
      "A paródia reproduz fielmente o sentido original sem introduzir crítica, humor ou inversão.",
      "A intertextualidade existe somente entre livros clássicos impressos, nunca em memes ou publicidade.",
      "Na paráfrase, o autor contradiz radicalmente a tese defendida no texto de referência.",
      "Toda citação ou alusão literária constitui necessariamente plágio ilegal.",
      "A leitura de um texto intertextual dispensa qualquer conhecimento do repertório evocado.",
      "Apenas textos escritos em verso admitem relações intertextuais com obras anteriores.",
    ],
    keyDetail:
      "Paráfrase = aproximação/reafirmação de sentido; Paródia = subversão/ironia/crítica sobre o texto-fonte.",
  },
  {
    topic: "Gêneros textuais e digitais",
    concept: "propósito comunicativo e multimodalidade em gêneros contemporâneos",
    shortTitle: "Gêneros digitais, cartazes e multimodalidade",
    definition:
      "formas relativamente estáveis de uso social da língua que combinam texto verbal, imagem, som e layout conforme a esfera de circulação",
    mechanism:
      "Cartazes de campanha, infográficos, podcasts e reportagens mobilizam recursos visuais e verbais integrados para atingir objetivos específicos junto ao público.",
    exampleCase:
      "Um infográfico sobre coleta seletiva combina ícones coloridos, dados numéricos curtos e verbos no imperativo para orientar a ação cotidiana do leitor.",
    realImpact:
      "O letramento multimodal permite interpretar criticamente notícias, publicidade e postagens sem separar texto e imagem.",
    contrastingConcept: "classificação rígida baseada apenas no suporte físico de papel",
    distractors: [
      "Em um cartaz de campanha social, a imagem tem função meramente decorativa sem valor argumentativo.",
      "Gêneros digitais como podcasts e infográficos não seguem convenções comunicativas reconhecíveis.",
      "Tipo textual (narração, dissertação) e gênero textual (crônica, bula, charge) são sinônimos exatos.",
      "Uma notícia jornalística tem como finalidade principal persuadir o leitor a comprar um produto.",
      "A multimodalidade elimina a importância da escolha lexical e do título na construção do sentido.",
      "Bulas de remédio e poemas líricos pertencem ao mesmo gênero por serem impressos em papel.",
    ],
    keyDetail:
      "Gêneros textuais são definidos pela função social e situação de uso; textos multimodais constroem sentido integrando linguagem verbal e visual.",
  },
  {
    topic: "Figuras de linguagem",
    concept: "metáfora, metonímia, ironia e eufemismo",
    shortTitle: "Sentido figurado e expressividade textual",
    definition:
      "recursos estilísticos que ampliam a expressividade ao deslocar palavras de seu sentido literal (denotativo) para o figurado (conotativo)",
    mechanism:
      "A metáfora estabelece comparação implícita por semelhança; a metonímia substitui termos por contiguidade (parte pelo todo, autor pela obra); a ironia afirma o oposto do que pretende criticar.",
    exampleCase:
      "Dizer que alguém 'leu Machado de Assis durante as férias' exemplifica metonímia ao usar o nome do autor no lugar de suas obras.",
    realImpact:
      "Dominar figuras de linguagem evita leituras literais equivocadas em crônicas, charges, canções e poemas cobrados no ENEM.",
    contrastingConcept: "uso estritamente literal e unívoco dos termos do dicionário",
    distractors: [
      "Na metonímia, a substituição entre palavras ocorre apenas quando não há nenhuma relação real entre elas.",
      "A ironia caracteriza-se pela correspondência exata e literal entre o que se diz e o que se pensa.",
      "O eufemismo consiste em exagerar dramaticamente uma expressão para causar impacto extremo.",
      "A metáfora exige obrigatoriamente a presença das conjunções comparativas 'como' ou 'tal qual'.",
      "A antítese aproxima sinônimos idênticos para evitar qualquer contraste de ideias no texto.",
      "Figuras de linguagem aparecem exclusivamente em sonetos antigos, nunca na fala cotidiana.",
    ],
    keyDetail:
      "Metáfora = semelhança implícita; Metonímia = contiguidade; Ironia = dizer o contrário com intenção crítica; Eufemismo = suavização.",
  },
  {
    topic: "Estratégias argumentativas",
    concept: "tese, argumentos de autoridade, dados e contra-argumentação",
    shortTitle: "Construção argumentativa em artigos de opinião",
    definition:
      "articulação de ponto de vista explícito sustentado por evidências, exemplificações, causas e antecipação de objeções",
    mechanism:
      "Em textos opinativos, a credibilidade fortalece-se ao combinar dados verificáveis, alusões históricas e concessões controladas que refutam posições contrárias.",
    exampleCase:
      "Um editorial reconhece os custos iniciais de ciclovias urbanas, mas demonstra com indicadores de saúde e mobilidade que o retorno coletivo supera o investimento.",
    realImpact:
      "Reconhecer a estrutura tese–argumento–conclusão permite diferenciar fato apurado, opinião fundamentada e falácia emocional.",
    contrastingConcept: "ataque pessoal sem evidências em lugar de refutação de ideias",
    distractors: [
      "Um artigo de opinião bem estruturado dispensa tese clara e limita-se a listar fatos sem posição.",
      "Antecipar e responder a um contra-argumento enfraquece automaticamente a posição do autor.",
      "O argumento de autoridade consiste em atacar pessoalmente quem discorda da opinião do texto.",
      "Dados estatísticos em textos argumentativos servem apenas para substituir a conclusão do parágrafo.",
      "Todo texto jornalístico informativo deve adotar adjetivos altamente emotivos para convencer o leitor.",
      "Uma falácia de generalização apressada fortalece o rigor lógico de uma dissertação.",
    ],
    keyDetail:
      "Argumentar com rigor envolve tese clara, evidências pertinentes e diálogo crítico com contra-argumentos (concessão + refutação).",
  },
  {
    topic: "Letramento digital e checagem",
    concept: "leitura crítica de mídias e verificação de fontes",
    shortTitle: "Combate à desinformação e leitura crítica",
    definition:
      "conjunto de práticas leitoras para avaliar autoria, data, evidências, contexto e intenção antes de compartilhar conteúdos digitais",
    mechanism:
      "Títulos sensacionalistas (caça-cliques), imagens fora de contexto e afirmações sem fonte verificável exploram reações emocionais rápidas para viralizar.",
    exampleCase:
      "Antes de repassar uma mensagem alarmista sobre saúde pública, o leitor crítico verifica a data da publicação, a instituição emissora e agências independentes de checagem.",
    realImpact:
      "O letramento digital fortalece a autonomia cidadã e reduz a propagação de boatos que afetam vacinação, finanças pessoais e eleições.",
    contrastingConcept: "compartilhamento impulsivo guiado apenas pela manchete chamativa",
    distractors: [
      "O alto número de curtidas e encaminhamentos comprova automaticamente a veracidade de uma notícia.",
      "Ler apenas a manchete em caixa alta é suficiente para validar dados científicos complexos.",
      "Fotografias publicadas em redes sociais nunca podem ser retiradas de seu contexto original.",
      "Checar a fonte e a data de uma informação atrasa inutilmente a comunicação cidadã.",
      "Mensagens encaminhadas por conhecidos dispensam qualquer verificação em canais oficiais.",
      "O caça-cliques caracteriza-se pela sobriedade técnica e ausência de apelo emocional no título.",
    ],
    keyDetail:
      "Leitura crítica digital = checar fonte, data, evidência, contexto original da imagem e desconfiar de apelos emocionais extremos.",
  },
  {
    topic: "Semântica e implícitos",
    concept: "pressupostos, subentendidos e ambiguidade",
    shortTitle: "Sentidos implícitos na leitura de textos",
    definition:
      "informações não declaradas diretamente que o leitor infere por marcas linguísticas (pressupostos) ou pelo contexto pragmático (subentendidos)",
    mechanism:
      "Verbos e advérbios como 'deixar de', 'ainda' ou 'voltar a' acionam pressupostos difíceis de negar, enquanto o subentendido depende da situação comunicativa e da intenção do falante.",
    exampleCase:
      "A frase 'O município finalmente começou a investir em saneamento básico' pressupõe linguisticamente que antes não havia esse investimento adequado.",
    realImpact:
      "Perceber pressupostos e subentendidos protege o leitor de manipulações retóricas em propagandas e discursos políticos.",
    contrastingConcept: "interpretação restrita exclusivamente às palavras ditas explicitamente",
    distractors: [
      "Um texto comunica apenas o que está escrito literalmente, sem nenhum sentido implícito.",
      "O advérbio 'finalmente' não acrescenta nenhuma avaliação subjetiva nem pressuposto à frase.",
      "Subentendidos são sempre marcados por uma única palavra obrigatória independente do contexto.",
      "Ambiguidade em textos jurídicos ou manuais técnicos é sempre desejável por facilitar múltiplas leituras.",
      "Pressupostos linguísticos desaparecem completamente quando se transforma a frase em pergunta.",
      "A ironia depende exclusivamente da ausência de contexto compartilhado entre falante e ouvinte.",
    ],
    keyDetail:
      "Pressuposto = inscrito em marcas linguísticas (ex.: 'ainda', 'parou de'); Subentendido = sugerido pelo contexto e pela intenção comunicativa.",
  },
  {
    topic: "Morfossintaxe e efeitos de sentido",
    concept: "vozes verbais, tempos verbais e escolhas sintáticas no discurso",
    shortTitle: "Efeitos de sentido da gramática no texto",
    definition:
      "uso intencional de estruturas sintáticas — como voz passiva, indeterminação do sujeito e modos verbais — para destacar ou ocultar agentes",
    mechanism:
      "Optar pela voz passiva analítica ou sintética ('foram demolidas casas') desloca o foco para o fato ocorrido e pode omitir quem praticou a ação.",
    exampleCase:
      "Comparar duas manchetes — 'Empresa despeja rejeitos no rio' versus 'Rejeitos são despejados no rio' — revela como a sintaxe molda a percepção de responsabilidade.",
    realImpact:
      "No ENEM, a gramática é avaliada em funcionamento no texto, observando como cada escolha estrutural produz efeitos argumentativos.",
    contrastingConcept: "análise sintática mecânica desconectada do sentido discursivo",
    distractors: [
      "A troca entre voz ativa e voz passiva nunca altera o foco informativo de uma manchete.",
      "O modo imperativo é empregado principalmente para indicar hipóteses duvidosas no passado.",
      "Indeterminar o sujeito em uma reportagem serve para evidenciar nominalmente o autor da ação.",
      "O uso do futuro do pretérito ('teria afirmado') expressa certeza absoluta comprovada pelo jornalista.",
      "A pontuação — como aspas ou travessões — não interfere no distanciamento enunciativo do autor.",
      "A escolha entre 'nós' inclusivo e terceira pessoa impessoal produz o mesmo grau de proximidade.",
    ],
    keyDetail:
      "Voz passiva e sujeito indeterminado podem atenuar ou ocultar o agente; futuro do pretérito sinaliza cautela ou hipótese; aspas marcam distanciamento.",
  },
  {
    topic: "Oralidade e escrita",
    concept: "contínuo entre modalidade oral e modalidade escrita",
    shortTitle: "Relações entre fala, escrita e gêneros",
    definition:
      "entendimento de que fala e escrita são modalidades complementares da mesma língua, ambas com graus variados de formalidade",
    mechanism:
      "Não existe separação absoluta em que toda fala seja informal e toda escrita formal: uma conferência acadêmica oral é altamente planejada, enquanto uma mensagem instantânea escrita é informal.",
    exampleCase:
      "Na transcrição de entrevistas orais para reportagens impressas, editores ajustam marcas típicas da fala (pausas, repetições) sem trair a voz do entrevistado.",
    realImpact:
      "Compreender esse contínuo supera o mito de que a escrita seria uma versão superior da fala e melhora a produção em diferentes situações.",
    contrastingConcept: "ideia de que toda fala é caótica e toda escrita é impecavelmente formal",
    distractors: [
      "A modalidade oral é sempre desorganizada e incapaz de estruturar raciocínios formais complexos.",
      "Todo texto escrito apresenta automaticamente elevado grau de formalidade e rigor normativo.",
      "A escrita surgiu antes da fala na história humana e determina como todos devem pronunciar palavras.",
      "Gêneros orais como palestras e telejornais dispensam planejamento prévio do discurso.",
      "Marcas de oralidade em crônicas literárias caracterizam erro grave de revisão editorial.",
      "Fala e escrita funcionam como dois idiomas estrangeiros sem relação estrutural entre si.",
    ],
    keyDetail:
      "Fala e escrita organizam-se num contínuo de formalidade: há fala formal (palestra) e escrita informal (chat).",
  },
  {
    topic: "Polifonia e discurso citado",
    concept: "discurso direto, indireto e indireto livre",
    shortTitle: "Vozes no texto e discurso indireto livre",
    definition:
      "formas de incorporar falas e pensamentos de outras pessoas ou personagens na tessitura de um texto jornalístico ou literário",
    mechanism:
      "No discurso direto, preserva-se a fala entre aspas ou travessão; no indireto, o narrador a integra com conjunção; no indireto livre, a voz do personagem funde-se à do narrador sem marcas explícitas.",
    exampleCase:
      "Em romances modernos, o discurso indireto livre aproxima o leitor da subjetividade íntima do personagem sem interromper a fluidez da narração em terceira pessoa.",
    realImpact:
      "Identificar de quem é cada voz evita atribuir ao autor de uma reportagem opiniões que pertencem apenas a um entrevistado citado.",
    contrastingConcept: "monólogo sem qualquer citação ou perspectiva de outros sujeitos",
    distractors: [
      "No discurso indireto livre, a fala do personagem vem obrigatoriamente entre aspas após dois-pontos.",
      "Citar um especialista entre aspas em uma reportagem significa que o jornal inventou a declaração.",
      "O discurso indireto mantém inalterados todos os pronomes de primeira pessoa e advérbios do original.",
      "A polifonia textual impede que o leitor reconheça mais de um ponto de vista em uma matéria.",
      "O travessão em diálogos caracteriza o discurso indireto subordinado à voz do narrador.",
      "O discurso indireto livre ocorre somente em atas oficiais e receitas culinárias.",
    ],
    keyDetail:
      "Direto = aspas/travessão; Indireto = 'disse que...'; Indireto livre = fusão sutil entre voz do narrador e pensamentos do personagem.",
  },
  {
    topic: "Formação de palavras e neologismos",
    concept: "estrangeirismos, neologismos e produtividade lexical",
    shortTitle: "Criação de palavras e renovação do léxico",
    definition:
      "processos morfológicos e empréstimos que ampliam o vocabulário diante de novas tecnologias, práticas culturais e transformações sociais",
    mechanism:
      "A língua incorpora neologismos por derivação, composição, hibridismo ou aportuguesamento (como 'deletar', 'printar', 'escanear'), adaptando-os à morfologia do português.",
    exampleCase:
      "Verbos nascidos no ambiente digital recebem desinências regulares da primeira conjugação portuguesa ('tuitei', 'postamos'), demonstrando a vitalidade gramatical da língua.",
    realImpact:
      "Observar a produtividade lexical evidencia que a língua é um organismo histórico vivo, em constante diálogo com outras culturas.",
    contrastingConcept: "proibição estatal rígida de qualquer termo novo na língua",
    distractors: [
      "A entrada de neologismos tecnológicos provoca o desaparecimento imediato da gramática portuguesa.",
      "Termos de origem indígena (tupi) e africana (iorubá, quimbundo) nunca integraram o léxico brasileiro.",
      "Aportuguesar um verbo estrangeiro com terminação '-ar' desrespeita os padrões morfológicos da língua.",
      "O vocabulário de um idioma vivo permanece fechado após a publicação do primeiro dicionário.",
      "Estrangeirismos nunca sofrem adaptação fonológica ou morfológica ao serem usados no Brasil.",
      "A derivação prefixal e sufixal deixou de produzir novas palavras no português contemporâneo.",
    ],
    keyDetail:
      "Neologismos e empréstimos adaptados à morfologia portuguesa ('printar', 'escanear') mostram a vitalidade do idioma, não sua destruição.",
  },
  {
    topic: "Linguagem publicitária e persuasão",
    concept: "recursos verbais e visuais em campanhas educativas e comerciais",
    shortTitle: "Estratégias de persuasão em anúncios e campanhas",
    definition:
      "articulação de apelo emocional, duplo sentido, verbos no imperativo e imagens simbólicas para influenciar atitudes do público",
    mechanism:
      "Campanhas de utilidade pública (trânsito, doação de sangue, combate ao assédio) combinam jogos de palavras e interpelação direta ao leitor para promover mudança de comportamento.",
    exampleCase:
      "Um cartaz de prevenção no trânsito que associa o celular ao volante a uma pista interrompida usa metáfora visual para conscientizar motoristas.",
    realImpact:
      "Analisar criticamente peças publicitárias permite distinguir informação de utilidade pública de estímulo acrítico ao consumismo.",
    contrastingConcept: "texto puramente técnico-descritivo sem intenção de engajar o leitor",
    distractors: [
      "Campanhas educativas públicas evitam completamente recursos visuais e frases curtas de impacto.",
      "O uso do duplo sentido na publicidade constitui falha involuntária de redação.",
      "Verbos no imperativo ('doe', 'proteja') são proibidos em anúncios institucionais de saúde.",
      "Peças publicitárias têm como única finalidade descrever dados laboratoriais sem persuadir.",
      "A escolha de cores e tipografia em um cartaz não influencia a hierarquia de leitura.",
      "Toda campanha de utilidade pública visa exclusivamente ampliar o consumo de bens de luxo.",
    ],
    keyDetail:
      "Na publicidade e em campanhas sociais, função conativa + multimodalidade + duplo sentido atuam juntas para engajar o interlocutor.",
  },
  {
    topic: "Línguas indígenas e diversidade no Brasil",
    concept: "plurilinguismo brasileiro e revitalização de línguas originárias",
    shortTitle: "Diversidade linguística e povos originários",
    definition:
      "reconhecimento de que o Brasil é um país multilíngue, com centenas de línguas indígenas, Libras e línguas de imigração além do português",
    mechanism:
      "Iniciativas de educação escolar indígena bilíngue, teclados digitais adaptados e literatura indígena contemporânea fortalecem a transmissão intergeracional dessas línguas.",
    exampleCase:
      "Aplicativos que permitem digitar caracteres específicos de línguas como o tukano e o guarani ampliam a presença dos povos originários nos meios digitais.",
    realImpact:
      "Preservar línguas ameaçadas preserva sistemas únicos de memória, botânica, cosmologia e identidade cultural.",
    contrastingConcept: "mito do monolinguismo brasileiro que invisibiliza línguas minorizadas",
    distractors: [
      "O Brasil sempre foi um país estritamente monolíngue onde se fala apenas a língua portuguesa.",
      "A Língua Brasileira de Sinais (Libras) é apenas uma mímica improvisada sem estrutura gramatical.",
      "A tecnologia digital impede a escrita de línguas indígenas em celulares e computadores.",
      "O desaparecimento de uma língua indígena não afeta saberes culturais nem identidades locais.",
      "Todas as comunidades indígenas brasileiras falam exatamente uma única língua chamada tupi.",
      "A Constituição de 1988 proíbe o ensino bilíngue nas escolas de territórios indígenas.",
    ],
    keyDetail:
      "O Brasil é plurilíngue (português, Libras, cerca de 180+ línguas indígenas e línguas de imigração); tecnologia e escola bilíngue ajudam na revitalização.",
  },
];

const LITERATURA_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Barroco no Brasil",
    concept: "antítese, dualismo e transitoriedade em Gregório de Matos",
    shortTitle: "Barroco: cultismo, conceptismo e conflito",
    definition:
      "estética seiscentista marcada pela tensão entre o terreno e o divino, expressa por jogos de palavras (cultismo) e jogos de ideias (conceptismo)",
    mechanism:
      "Na poesia de Gregório de Matos e nos sermões de Padre Antônio Vieira, antíteses, paradoxos e hipérboles traduzem a angústia barroca diante da fugacidade da vida.",
    exampleCase:
      "Poemas sacros e satíricos da Bahia colonial contrastam culpa e perdão, luxo e miséria, criticando simultaneamente a corrupção administrativa colonial.",
    realImpact:
      "O Barroco inaugurou uma produção literária e artística de alta sofisticação na América Portuguesa, articulando crise espiritual e observação social.",
    contrastingConcept: "simplicidade linear e racionalismo sereno do Arcadismo",
    distractors: [
      "O Barroco caracteriza-se pela linguagem simples, direta e livre de antíteses ou metáforas.",
      "Gregório de Matos escreveu apenas poemas bucólicos celebrando pastores gregos ideais.",
      "O conceptismo de Padre Vieira rejeitava o uso de argumentos lógicos e analogias retóricas.",
      "A estética barroca expressa plena harmonia tranquila sem conflito entre corpo e espírito.",
      "O Barroco brasileiro surgiu no século XX após a Semana de Arte Moderna de 1922.",
      "Os textos barrocos aboliram completamente a temática religiosa da literatura colonial.",
    ],
    keyDetail:
      "Barroco = dualismo/conflito + antíteses/paradoxos + cultismo (forma/vocabulário) e conceptismo (raciocínio/Vieira).",
  },
  {
    topic: "Arcadismo",
    concept: "bucolismo, carpe diem e simplicidade em Cláudio Manuel e Gonzaga",
    shortTitle: "Arcadismo em Minas Gerais e neoclassicismo",
    definition:
      "movimento do século XVIII inspirado na antiguidade clássica que valoriza razão, natureza amena (locus amoenus) e vida simples (fugere urbem)",
    mechanism:
      "Em oposição aos excessos barrocos, os poetas árcades adotam pseudônimos pastoris e lemas latinos como carpe diem (aproveitar o presente) e inutilia truncat (cortar o inútil).",
    exampleCase:
      "Em Marília de Dirceu, Tomás Antônio Gonzaga combina o ideal bucólico da vida tranquila com a angústia pessoal vivida na prisão após a Inconfidência Mineira.",
    realImpact:
      "O Arcadismo mineiro dialogou com os ideais iluministas e produziu também a sátira política das Cartas Chilenas.",
    contrastingConcept: "rebuscamento sintático e pessimismo sombrio do Barroco",
    distractors: [
      "O Arcadismo rejeitava os modelos greco-latinos em favor do misticismo medieval sombrio.",
      "O lema 'fugere urbem' defendia a industrialização acelerada das metrópoles europeias.",
      "Poetas árcades buscavam a linguagem mais obscura e cheia de hipérbatos extremos possível.",
      "O movimento árcade no Brasil desenvolveu-se exclusivamente na Amazônia durante o século XX.",
      "Tomás Antônio Gonzaga manteve-se completamente alheio ao ambiente cultural de Vila Rica.",
      "A expressão 'carpe diem' recomenda renunciar ao presente em favor da melancolia fúnebre.",
    ],
    keyDetail:
      "Arcadismo = clareza clássica, bucolismo, locus amoenus, fugere urbem, carpe diem; núcleo brasileiro em Vila Rica (Minas Gerais).",
  },
  {
    topic: "Romantismo brasileiro",
    concept: "nacionalismo, indianismo e crítica abolicionista de Castro Alves",
    shortTitle: "As três gerações do Romantismo no Brasil",
    definition:
      "estética do século XIX centrada na subjetividade, na construção da identidade nacional pós-Independência e na liberdade formal",
    mechanism:
      "A 1ª geração (Gonçalves Dias, José de Alencar) idealizou o indígena e a natureza; a 2ª (Álvares de Azevedo) mergulhou no ultrarromantismo melancólico; a 3ª (Castro Alves) engajou-se na causa abolicionista.",
    exampleCase:
      "Em O Navio Negreiro, Castro Alves usa imagens grandiosas e apóstrofes dramáticas (condoreirismo) para denunciar os horrores do tráfico escravista.",
    realImpact:
      "O Romantismo consolidou o romance brasileiro como gênero popular e contribuiu para forjar símbolos nacionais e debates sociais.",
    contrastingConcept: "objetividade científica fria e determinismo biológico do Naturalismo",
    distractors: [
      "O Romantismo brasileiro ignorou a natureza local e o projeto de identidade nacional.",
      "A terceira geração romântica (Castro Alves) defendeu a manutenção perpétua da escravidão.",
      "Na primeira geração romântica, o indígena era retratado sob perspectiva científica determinista.",
      "O ultrarromantismo da segunda geração celebrava otimismo social e racionalismo ilustrado.",
      "José de Alencar recusou-se a escrever romances urbanos, regionalistas ou históricos.",
      "O Romantismo exigia obediência rígida às regras neoclássicas do Arcadismo.",
    ],
    keyDetail:
      "1ª geração = nacionalista/indianista; 2ª = ultrarromântica (mal do século); 3ª = condoreira/social (abolicionismo de Castro Alves).",
  },
  {
    topic: "Realismo e Machado de Assis",
    concept: "ironia, narrador não confiável e análise psicológica",
    shortTitle: "Machado de Assis: foco narrativo e ironia",
    definition:
      "narrativa realista que desmonta hipocrisias da elite oitocentista por meio da ironia sutil, digressões e narradores parciais",
    mechanism:
      "Em obras como Memórias Póstumas de Brás Cubas e Dom Casmurro, o narrador em primeira pessoa manipula o leitor e expõe suas próprias contradições morais e privilégios de classe.",
    exampleCase:
      "Em Dom Casmurro, o fato de conhecermos toda a história apenas pela versão ciumenta de Bentinho impede uma certeza objetiva sobre Capitu e convida à leitura crítica.",
    realImpact:
      "Machado de Assis superou esquemas maniqueístas e antecipou técnicas da narrativa moderna, tornando-se referência central da literatura brasileira.",
    contrastingConcept: "idealização sentimental sem ambiguidade moral do folhetim romântico",
    distractors: [
      "Machado de Assis constrói narradores totalmente imparciais que apresentam verdades absolutas.",
      "Dom Casmurro dá voz narrativa direta a Capitu na maior parte dos capítulos do romance.",
      "O Realismo machadiano idealiza os costumes da elite carioca sem ironia nem crítica social.",
      "Memórias Póstumas de Brás Cubas segue rigorosamente uma narrativa linear sem digressões.",
      "Na fase realista de Machado, o enredo de ação substitui completamente a análise psicológica.",
      "Os romances realistas mantêm a visão de que o amor romântico supera todas as barreiras de classe.",
    ],
    keyDetail:
      "Machado de Assis = foco narrativo suspeito (Bentinho, Brás Cubas), ironia refinada, metalinguagem e crítica às aparências da elite escravista.",
  },
  {
    topic: "Naturalismo",
    concept: "determinismo, zoomorfização e crítica social em O Cortiço",
    shortTitle: "Naturalismo: meio, raça e determinismo",
    definition:
      "vertente radicalizada do Realismo influenciada pelo cientificismo do século XIX, retratando personagens condicionados pelo meio e pela hereditariedade",
    mechanism:
      "Em O Cortiço, Aluísio Azevedo descreve a habitação coletiva quase como um organismo vivo que molda comportamentos, recorrendo à zoomorfização e à denúncia da exploração econômica.",
    exampleCase:
      "A transformação do imigrante Jerônimo sob a influência do ambiente tropical e do cortiço exemplifica a tese determinista do romance naturalista.",
    realImpact:
      "Embora hoje criticado pelos estereótipos raciais cientificistas da época, o Naturalismo trouxe trabalhadores pobres, cortiços e conflitos sociais para o centro da ficção.",
    contrastingConcept: "subjetivismo lírico e escapismo sentimental ultrarromântico",
    distractors: [
      "O Naturalismo retrata apenas a aristocracia rural sem interesse por camadas populares urbanas.",
      "Aluísio Azevedo fundamenta O Cortiço na liberdade espiritual absoluta acima do ambiente social.",
      "A zoomorfização naturalista consiste em idealizar personagens como heróis mitológicos perfeitos.",
      "O romance naturalista evita descrever aspectos físicos, instintos ou condições de moradia.",
      "O determinismo naturalista nega qualquer influência do meio social ou biológico sobre o indivíduo.",
      "O Naturalismo surgiu em oposição direta à ciência experimental do século XIX.",
    ],
    keyDetail:
      "Naturalismo = tese determinista (meio + hereditariedade + momento), zoomorfização, foco em ambientes coletivos populares (O Cortiço).",
  },
  {
    topic: "Pré-Modernismo",
    concept: "retrato crítico do Brasil profundo em Euclides, Lima Barreto e Monteiro Lobato",
    shortTitle: "Pré-Modernismo e contradições da República",
    definition:
      "período de transição no início do século XX que expõe o Brasil marginalizado — sertão, subúrbio e interior — fora da fachada europeizada",
    mechanism:
      "Lima Barreto satiriza o nacionalismo ufanista e o racismo na Primeira República em Triste Fim de Policarpo Quaresma, enquanto Euclides da Cunha revela o drama de Canudos em Os Sertões.",
    exampleCase:
      "Ao acompanhar a desilusão de Policarpo Quaresma diante da burocracia e do autoritarismo republicano, Lima Barreto desmonta o patriotismo retórico das elites.",
    realImpact:
      "A linguagem mais próxima do cotidiano em Lima Barreto e a denúncia regionalista abriram caminho diretamente para o Modernismo.",
    contrastingConcept: "ufanismo acrítico que celebra a República sem contradições sociais",
    distractors: [
      "O Pré-Modernismo constituiu uma escola literária única com manifesto formal unificado.",
      "Lima Barreto aderiu ao parnasianismo elitista e ignorou os subúrbios do Rio de Janeiro.",
      "Euclides da Cunha retratou a Guerra de Canudos como um episódio pacífico sem violência estatal.",
      "Policarpo Quaresma alcança pleno sucesso político graças à eficiência da burocracia da Primeira República.",
      "Autores pré-modernistas concentraram-se exclusivamente em cenários aristocráticos europeus.",
      "O Pré-Modernismo rejeitou toda temática social e regional brasileira.",
    ],
    keyDetail:
      "Pré-Modernismo = período de transição crítico (não escola fechada): Euclides da Cunha (Canudos), Lima Barreto (subúrbio/crítica à República), Augusto dos Anjos.",
  },
  {
    topic: "Modernismo — 1ª Fase (1922)",
    concept: "ruptura estética, Antropofagia e fala brasileira",
    shortTitle: "Semana de 1922 e Movimento Antropofágico",
    definition:
      "vanguarda brasileira que rompeu com o academicismo parnasiano, incorporou o verso livre, o humor e o português falado no Brasil",
    mechanism:
      "No Manifesto Antropófago, Oswald de Andrade propõe 'devorar' criticamente influências estrangeiras e digeri-las com elementos indígenas, africanos e populares para criar arte original.",
    exampleCase:
      "Mário de Andrade em Macunaíma e Manuel Bandeira em Poética rejeitam o lirismo bem-comportado e trazem o cotidiano, o folclore e a oralidade brasileira ao centro da obra.",
    realImpact:
      "A primeira fase modernista libertou a língua literária brasileira e redefiniu a relação entre cultura local e vanguardas internacionais.",
    contrastingConcept: "cópia passiva de modelos franceses e rigor métrico parnasiano",
    distractors: [
      "O Movimento Antropofágico defendia copiar servilmente a arte europeia sem transformação local.",
      "Os modernistas de 1922 exigiam sonetos decassílabos rígidos e vocabulário arcaico lusitano.",
      "Manuel Bandeira rejeitou o verso livre por considerá-lo incompatível com a poesia moderna.",
      "Oswald de Andrade propôs isolar totalmente o Brasil de qualquer diálogo com culturas estrangeiras.",
      "A Semana de 1922 consolidou o predomínio definitivo do Parnasianismo na literatura brasileira.",
      "Macunaíma celebra um herói europeu linear sem elementos do folclore indígena ou popular.",
    ],
    keyDetail:
      "1ª fase modernista (1922–1930) = ruptura com o academicismo, verso livre, oralidade brasileira e Antropofagia (devoração crítica, não cópia).",
  },
  {
    topic: "Modernismo — 2ª Fase (Romance de 30 e Poesia)",
    concept: "regionalismo crítico e poesia engajada/filosófica (Drummond, Graciliano)",
    shortTitle: "Geração de 30: seca, desigualdade e lírica moderna",
    definition:
      "consolidação do Modernismo com forte consciência social no romance nordestino e aprofundamento existencial e político na poesia",
    mechanism:
      "Graciliano Ramos em Vidas Secas usa estilo seco e conciso para expor a opressão socioeconômica e a seca, enquanto Carlos Drummond de Andrade une ironia, inquietação existencial e solidariedade social.",
    exampleCase:
      "A trajetória circular de Fabiano e Sinhá Vitória em Vidas Secas revela que a miséria resulta não apenas da seca climática, mas também da estrutura social injusta.",
    realImpact:
      "Autores como Rachel de Queiroz, Jorge Amado, Cecília Meireles e Vinícius de Moraes consolidaram a maturidade estética e crítica do século XX brasileiro.",
    contrastingConcept: "exotismo pitoresco que romantiza a pobreza sertaneja sem crítica",
    distractors: [
      "Em Vidas Secas, Graciliano Ramos atribui a miséria exclusivamente à natureza, sem crítica social.",
      "A poesia de Carlos Drummond de Andrade evita qualquer reflexão sobre o tempo presente e o mundo social.",
      "O Romance de 30 caracteriza-se pela linguagem hiper-ornamentada e desconectada do Brasil real.",
      "Rachel de Queiroz e Graciliano Ramos limitaram-se a descrever salões aristocráticos do Rio de Janeiro.",
      "A segunda geração modernista abandonou o verso livre para restaurar o rigor parnasiano.",
      "Em Vidas Secas, Fabiano domina plenamente a linguagem escrita e vence facilmente o patrão na justiça.",
    ],
    keyDetail:
      "Geração de 30 = maturidade crítica: Romance regionalista social (Graciliano, Rachel de Queiroz, Jorge Amado) + grande lírica (Drummond, Cecília).",
  },
  {
    topic: "Modernismo — 3ª Fase (Guimarães Rosa e Clarice Lispector)",
    concept: "invenção linguística e epifania psicológica na prosa",
    shortTitle: "Clarice Lispector e Guimarães Rosa",
    definition:
      "renovação radical da prosa brasileira após 1945 pela experimentação verbal no sertão universal e pelo fluxo de consciência intimista",
    mechanism:
      "Guimarães Rosa reinventa a sintaxe e cria neologismos unindo fala sertaneja e profundidade filosófica; Clarice Lispector explora o fluxo de consciência e a epifania em gestos cotidianos.",
    exampleCase:
      "Em contos de Clarice Lispector, um encontro banal — como observar uma barata ou um cego mascando chiclete — desencadeia súbita crise existencial (epifania).",
    realImpact:
      "A geração de 45 (incluindo João Cabral de Melo Neto na poesia construtivista) elevou a literatura brasileira a alto prestígio universal.",
    contrastingConcept:
      "narrativa estritamente documental sem experimentação formal nem interioridade",
    distractors: [
      "Clarice Lispector constrói narrativas focadas apenas em batalhas externas sem introspecção psicológica.",
      "Guimarães Rosa reproduz o sertão apenas como cartão-postal exótico sem invenção linguística.",
      "A epifania em Clarice Lispector significa sempre um final feliz convencional de novela romântica.",
      "João Cabral de Melo Neto defendeu a inspiração sentimental espontânea contra o trabalho consciente com a palavra.",
      "A prosa de 1945 abandonou completamente a experimentação estética em favor do folhetim clássico.",
      "Em Grande Sertão: Veredas, a linguagem segue estritamente a norma burocrática sem oralidade nem neologismos.",
    ],
    keyDetail:
      "Clarice = fluxo de consciência e epifania cotidiana; Guimarães Rosa = sertão universal e invenção lexical; João Cabral = poesia objetiva ('engenheiro').",
  },
  {
    topic: "Literatura Afro-Brasileira Contemporânea",
    concept: "escrevivência em Conceição Evaristo e protagonismo negro",
    shortTitle: "Conceição Evaristo e literatura afro-brasileira",
    definition:
      "produção literária que desloca sujeitos negros da posição de objeto estereotipado para o protagonismo narrativo e a elaboração da memória coletiva",
    mechanism:
      "O conceito de 'escrevivência', cunhado por Conceição Evaristo, articula escrita e vivência histórica de mulheres negras sem reduzir a ficção à autobiografia literal.",
    exampleCase:
      "Narrativas contemporâneas de autoras como Conceição Evaristo e Carolina Maria de Jesus rompem o silenciamento histórico e revelam subjetividades periféricas com rigor estético.",
    realImpact:
      "A ampliação do cânone literário enriquece a compreensão do Brasil e aparece com frequência crescente nas provas do ENEM.",
    contrastingConcept:
      "representação folclorizada ou secundária de personagens negros no cânone tradicional",
    distractors: [
      "O termo escrevivência significa que a literatura negra dispensa elaboração estética ou ficcional.",
      "Carolina Maria de Jesus escreveu diários fictícios sobre a vida aristocrática europeia.",
      "A literatura afro-brasileira contemporânea limita-se a repetir estereótipos coloniais do século XIX.",
      "Conceição Evaristo restringe sua obra a relatórios estatísticos sem narrativa literária.",
      "O protagonismo negro na literatura brasileira começou apenas após o ano de 2020.",
      "A incorporação de vozes periféricas enfraquece a diversidade estética da língua portuguesa.",
    ],
    keyDetail:
      "Escrevivência (Conceição Evaristo) = escrita enraizada na vivência coletiva afro-brasileira com plena elaboração literária e estética.",
  },
  {
    topic: "Poesia Concreta e Poesia Marginal",
    concept: "visualidade concretista versus coloquialismo da geração mimeógrafo",
    shortTitle: "Poesia Concreta e Poesia Marginal dos anos 1970",
    definition:
      "duas vertentes marcantes da poesia pós-1950: o rigor gráfico-espacial concretista e a circulação independente e coloquial da poesia marginal",
    mechanism:
      "Os poetas concretos (irmãos Campos, Décio Pignatari) exploram a página como espaço visual, geometria e som (verbivocovisual); já a poesia marginal (Ana Cristina Cesar, Paulo Leminski, Cacaso) usa humor, ironia e poemas curtos fora das grandes editoras.",
    exampleCase:
      "Durante a censura dos anos 1970, poetas marginais rodavam livretos em mimeógrafo e os vendiam diretamente em bares, praças e portas de cinema.",
    realImpact:
      "Ambas as correntes ampliaram os limites do poema, dialogando com o design gráfico, a canção popular (Tropicália) e a micropoesia digital contemporânea.",
    contrastingConcept: "submissão exclusiva à métrica parnasiana tradicional e editoras oficiais",
    distractors: [
      "A poesia concreta rejeita recursos gráficos e espaciais, mantendo versos discursivos tradicionais.",
      "A poesia marginal dos anos 1970 era financiada oficialmente pelos órgãos de censura do Estado.",
      "O conceito 'verbivocovisual' proíbe associar palavra, som e disposição visual na página.",
      "Poetas marginais evitavam humor, ironia e linguagem coloquial em seus poemas curtos.",
      "A Tropicália manteve-se totalmente isolada da poesia concreta e da cultura pop internacional.",
      "O concretismo brasileiro restringiu-se à imitação de sonetos árcades do século XVIII.",
    ],
    keyDetail:
      "Concretismo = espaço visual + som + concisão (verbivocovisual); Poesia Marginal = edição independente (mimeógrafo), cotidiano, humor e brevidade.",
  },
  {
    topic: "Crônica brasileira",
    concept: "olhar lírico e crítico sobre o cotidiano na crônica",
    shortTitle: "A crônica: entre o jornalismo e a literatura",
    definition:
      "gênero híbrido nascido no jornal que transforma episódios miúdos do cotidiano urbano em reflexão poética, bem-humorada ou crítica",
    mechanism:
      "Cronistas como Rubem Braga, Fernando Sabino, Luis Fernando Verissimo e Clarice Lispector adotam tom conversacional e breve para revelar sentidos profundos em cenas triviais.",
    exampleCase:
      "Uma conversa ouvida no ônibus ou a observação de uma fila de padaria serve de ponto de partida para discutir pressa, solidão e desigualdade nas grandes cidades.",
    realImpact:
      "A crônica aproxima o leitor da literatura pela leveza aparente, mas frequentemente carrega aguda crítica de costumes.",
    contrastingConcept: "tratado enciclopédico impessoal sem subjetividade do observador",
    distractors: [
      "A crônica literária exige linguagem jurídica impessoal e proíbe a presença da primeira pessoa.",
      "Por surgir no jornal, a crônica limita-se a copiar boletins policiais sem elaboração estética.",
      "O gênero crônica só aborda grandes eventos bélicos históricos, jamais cenas do cotidiano.",
      "A brevidade e o humor desqualificam a crônica como veículo de crítica social.",
      "Na crônica brasileira, o autor nunca pode misturar narração, reflexão e lirismo.",
      "A crônica deixou de existir na literatura brasileira após o fim do século XIX.",
    ],
    keyDetail:
      "Crônica = gênero curto, cotidiano, híbrido entre jornal e literatura, com tom conversacional e olhar lírico ou irônico.",
  },
  {
    topic: "Literatura de Cordel e tradição oral",
    concept: "oralidade, métrica popular e xilogravura no cordel nordestino",
    shortTitle: "Literatura de cordel e cultura popular",
    definition:
      "poesia narrativa popular rimada em folhetos ilustrados por xilogravura, herdeira dos romances orais e da cantoria nordestina",
    mechanism:
      "Estruturado em estrofes métricas rigorosas (como sextilhas em redondilha maior), o cordel noticia fatos contemporâneos, narra histórias fantásticas e exerce sátira social.",
    exampleCase:
      "Reconhecida como Patrimônio Cultural Imaterial do Brasil, a literatura de cordel integra-se hoje a escolas, podcasts e novas gerações de cordelistas mulheres.",
    realImpact:
      "O cordel evidencia o vigor estético da cultura popular e sua capacidade de dialogar com a literatura erudita (como em Ariano Suassuna).",
    contrastingConcept: "poesia hermética restrita a círculos acadêmicos sem ritmo oral",
    distractors: [
      "A literatura de cordel caracteriza-se pela total ausência de ritmo, rima e métrica regular.",
      "A xilogravura consiste em fotografias digitais impressas a laser sobre placas metálicas.",
      "O cordel trata exclusivamente de lendas medievais europeias, ignorando temas atuais brasileiros.",
      "Por ser expressão popular, o cordel não possui reconhecimento patrimonial nem valor literário.",
      "Ariano Suassuna rejeitou qualquer diálogo entre teatro brasileiro e literatura de cordel.",
      "O folheto de cordel era destinado exclusivamente à leitura silenciosa em bibliotecas reais.",
    ],
    keyDetail:
      "Cordel = poesia popular oral/impressa com métrica rigorosa (sextilhas/redondilha), xilogravura na capa e forte diálogo com o cotidiano.",
  },
  {
    topic: "Gêneros literários e metalinguagem",
    concept: "eu lírico, gênero lírico, narrativo e dramático",
    shortTitle: "Gêneros literários e construção do poema",
    definition:
      "distinção entre voz poética ficcional (eu lírico), narração de ações por narrador e encenação dialógica no texto dramático",
    mechanism:
      "No poema lírico, o eu lírico é uma construção estética que não se confunde automaticamente com a biografia empírica do poeta; no texto teatral, rubricas orientam a encenação.",
    exampleCase:
      "Quando um poeta homem escreve um poema em voz feminina ou assume a perspectiva de uma criança, evidencia-se a autonomia do eu lírico em relação ao autor real.",
    realImpact:
      "Distinguir autor empírico de eu lírico/narrador evita interpretações biográficas redutoras em provas de leitura literária.",
    contrastingConcept:
      "identificação direta e obrigatória entre eu lírico e vida pessoal do escritor",
    distractors: [
      "O eu lírico de todo poema corresponde literalmente a uma confissão biográfica do autor.",
      "Textos dramáticos (teatro) caracterizam-se pela presença obrigatória de um narrador onisciente em todas as falas.",
      "As rubricas em uma peça teatral devem ser declamadas em voz alta pelos atores como diálogos.",
      "Um romance narrado em primeira pessoa prova que todos os fatos ocorreram na vida real do escritor.",
      "A metalinguagem poética ocorre quando o poema proíbe qualquer menção à própria escrita.",
      "Apenas textos em prosa podem apresentar ritmo, metáforas ou ambiguidade poética.",
    ],
    keyDetail:
      "Eu lírico ≠ autor empírico; texto dramático estrutura-se em diálogos e rubricas (indicações cênicas); gênero narrativo tem enredo, narrador, tempo e espaço.",
  },
  {
    topic: "Trovadorismo e Classicismo português",
    concept: "cantigas medievais e lirismo clássico de Camões",
    shortTitle: "Das cantigas medievais aos sonetos de Camões",
    definition:
      "trajetória da lírica galego-portuguesa (cantigas de amor, amigo e escárnio) ao humanismo renascentista camoniano",
    mechanism:
      "Nas cantigas de amigo, o eu lírico é feminino (embora escrito por homens) e ambientado na natureza popular; já Camões funde o rigor clássico do soneto à reflexão sobre as contradições do amor e da desconcertante condição humana.",
    exampleCase:
      "O célebre soneto 'Amor é fogo que arde sem se ver' expressa por paradoxos a natureza contraditória do sentimento amoroso no Renascimento.",
    realImpact:
      "Esses textos continuam dialogando com a música popular brasileira e com a poesia contemporânea por meio de releituras intertextuais.",
    contrastingConcept: "ruptura surrealista automática sem forma fixa",
    distractors: [
      "Nas cantigas de amigo medievais, o eu lírico é sempre um cavaleiro nobre declarando vassalagem.",
      "As cantigas de escárnio e maldizer têm como tema exclusivo o louvor religioso místico.",
      "Luís de Camões escreveu Os Lusíadas em versos livres modernos sem estrofes fixas.",
      "O lirismo camoniano descreve o amor como experiência sempre simples, previsível e sem paradoxos.",
      "O Trovadorismo nasceu no Brasil após a proclamação da República em 1889.",
      "O Humanismo renascentista rejeitou completamente o estudo da Antiguidade Clássica greco-romana.",
    ],
    keyDetail:
      "Cantiga de amigo = eu lírico feminino (ambiente popular/natureza); Cantiga de amor = eu lírico masculino (vassalagem amorosa); Camões = rigor clássico + paradoxos do amor.",
  },
];

const ARTES_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Arte moderna brasileira",
    concept: "Tarsila do Amaral, Anita Malfatti e síntese modernista",
    shortTitle: "Pintura modernista brasileira e cores locais",
    definition:
      "apropriação criativa das vanguardas europeias (cubismo, expressionismo, surrealismo) para retratar paisagens, trabalhadores e mitos brasileiros",
    mechanism:
      "Obras como Abaporu e Operários, de Tarsila do Amaral, combinam geometria, cores vibrantes e crítica social, rompendo com o academicismo europeizante.",
    exampleCase:
      "A exposição de Anita Malfatti em 1917 causou polêmica conservadora ao adotar distorções cromáticas e traços expressionistas distantes da pintura acadêmica tradicional.",
    realImpact:
      "A arte moderna brasileira consolidou novas linguagens visuais comprometidas com a realidade cultural e social do país.",
    contrastingConcept: "cópia acadêmica fiel de modelos neoclássicos europeus",
    distractors: [
      "Tarsila do Amaral seguiu rigidamente as regras da pintura acadêmica neoclássica do século XVIII.",
      "A tela Operários retrata uma cena mitológica grega sem nenhuma relação com a industrialização paulista.",
      "Anita Malfatti rejeitou o uso de cores intensas e expressivas em favor do realismo fotográfico.",
      "O modernismo nas artes visuais proibiu referências à cultura popular e às paisagens brasileiras.",
      "O quadro Abaporu simbolizou a submissão passiva da arte brasileira aos padrões parisienses.",
      "As vanguardas brasileiras limitaram-se à escultura em mármore clássico sem pintura nem gravura.",
    ],
    keyDetail:
      "Modernismo visual brasileiro = diálogo com vanguardas europeias + temas, cores, corpos e contradições sociais do Brasil.",
  },
  {
    topic: "Arte contemporânea e participação",
    concept: "instalação, performance e arte participativa (Lygia Clark e Hélio Oiticica)",
    shortTitle: "Arte contemporânea e o espectador ativo",
    definition:
      "deslocamento da obra como objeto intocável em pedestal para experiências sensoriais e relacionais que incluem o público",
    mechanism:
      "Nos Parangolés de Hélio Oiticica e nos Bichos de Lygia Clark, a obra só se completa quando vestida, manipulada ou percorrida pelo corpo do espectador-participador.",
    exampleCase:
      "Em uma instalação contemporânea, o visitante atravessa ambientes com luz, som e texturas, tornando-se parte ativa da produção de sentido artístico.",
    realImpact:
      "A arte contemporânea questiona os limites entre museu e rua, obra e vida cotidiana, ampliando o conceito de experiência estética.",
    contrastingConcept: "contemplação passiva à distância exclusiva de telas emolduradas",
    distractors: [
      "Os Parangolés de Hélio Oiticica foram concebidos para permanecer trancados e imóveis em vitrines.",
      "Na arte contemporânea, a participação corporal do público destrói o caráter artístico da obra.",
      "Lygia Clark proibiu qualquer manipulação tátil em sua série de esculturas articuladas Bichos.",
      "Uma instalação artística resume-se a uma pintura a óleo convencional pendurada em parede branca.",
      "A performance artística dispensa totalmente o corpo humano e o tempo presente como linguagem.",
      "A arte contemporânea exige obrigatoriamente cópia fiel da anatomia humana clássica.",
    ],
    keyDetail:
      "Hélio Oiticica (Parangolés) e Lygia Clark (Bichos) transformam o espectador passivo em coautor sensorial da obra.",
  },
  {
    topic: "Arte afro-brasileira",
    concept: "estéticas de matriz africana e protagonismo negro nas artes",
    shortTitle: "Arte afro-brasileira: memória e criação",
    definition:
      "conjunto plural de produções visuais, musicais e cênicas que dialogam com cosmologias, técnicas e memórias africanas e afrodiaspóricas no Brasil",
    mechanism:
      "Artistas como Mestre Didi, Rubem Valentim, Rosana Paulino e Abdias do Nascimento recriam símbolos, geometrias, tecidos e narrativas históricas para afirmar identidade e criticar o racismo.",
    exampleCase:
      "Nas esculturas emblemáticas de Rubem Valentim, ferramentas simbólicas de orixás fundem-se ao rigor geométrico construtivista.",
    realImpact:
      "O reconhecimento da arte afro-brasileira supera olhares folclorizantes e destaca sua contribuição central para a arte contemporânea mundial.",
    contrastingConcept: "redução da produção afro-brasileira a artesanato exótico sem autoria",
    distractors: [
      "A arte afro-brasileira resume-se a uma única técnica imutável sem diálogo com linguagens contemporâneas.",
      "Rubem Valentim rejeitou qualquer referência a símbolos afro-brasileiros em sua obra construtivista.",
      "Rosana Paulino evita questões de memória, gênero e história negra em suas gravuras e instalações.",
      "Apenas obras anônimas do período colonial compõem o campo da arte afro-brasileira.",
      "As estéticas de matriz africana permaneceram separadas da música e das artes visuais brasileiras.",
      "A arte afro-brasileira busca apagar a autoria individual dos artistas contemporâneos.",
    ],
    keyDetail:
      "Arte afro-brasileira é plural, autoral e contemporânea — combina ancestralidade, crítica social e múltiplas linguagens artísticas.",
  },
  {
    topic: "Arte indígena contemporânea",
    concept: "grafismos, arte plumária e protagonismo indígena na arte atual",
    shortTitle: "Arte indígena: cosmologia e autoria",
    definition:
      "práticas estéticas que integram corpo, território, espiritualidade e vida comunitária, hoje também presentes em museus e bienais com artistas indígenas",
    mechanism:
      "Grafismos corporais, cestaria, cerâmica e obras contemporâneas (como as de Jaider Esbell e Denilson Baniwa) comunicam pertencimento étnico, memória ecológica e crítica colonial.",
    exampleCase:
      "Pinturas corporais com jenipapo e urucum seguem códigos visuais precisos que variam conforme o povo, o ritual e o papel social.",
    realImpact:
      "A presença de curadores e artistas indígenas em bienais questiona o apagamento colonial que tratava sua arte apenas como peça etnográfica.",
    contrastingConcept:
      "visão estereotipada que reduz a arte indígena a decoração genérica do passado",
    distractors: [
      "Os grafismos indígenas são rabiscos aleatórios idênticos entre todos os povos do Brasil.",
      "A arte indígena parou de existir no século XVI, restando apenas peças arqueológicas.",
      "Artistas indígenas contemporâneos não utilizam pintura, vídeo, fotografia ou performance.",
      "A arte plumária indígena desconhece técnicas elaboradas de cor, simetria e significado ritual.",
      "Na visão indígena tradicional, arte e vida comunitária são esferas totalmente separadas.",
      "Obras de artistas indígenas pertencem exclusivamente a museus de história natural, nunca de arte.",
    ],
    keyDetail:
      "Arte indígena não é relíquia do passado nem homogênea: possui códigos próprios por etnia e forte presença autoral na arte contemporânea.",
  },
  {
    topic: "Vanguardas europeias",
    concept: "Cubismo, Surrealismo, Dadaísmo e Expressionismo",
    shortTitle: "Vanguardas artísticas do início do século XX",
    definition:
      "movimentos de ruptura que abandonaram a obrigação de imitar fotograficamente a realidade e exploraram forma, inconsciente e provocação crítica",
    mechanism:
      "O Cubismo fragmenta planos em múltiplos ângulos simultâneos; o Expressionismo distorce cor e forma para traduzir angústia subjetiva; o Surrealismo explora sonhos e inconsciente; o Dadaísmo ironiza a lógica burguesa e o conceito tradicional de obra (ready-made).",
    exampleCase:
      "Ao assinar um urinol industrial sob o título Fonte (1917), Marcel Duchamp deslocou o valor da arte da destreza manual para a escolha conceitual.",
    realImpact:
      "As vanguardas transformaram permanentemente a pintura, o design, o cinema, a publicidade e a arte conceitual.",
    contrastingConcept: "perspectiva renascentista rigorosa voltada à cópia naturalista",
    distractors: [
      "O Cubismo busca reproduzir objetos sob um único ponto de vista fotográfico renascentista.",
      "O Dadaísmo celebrou a guerra industrial e defendeu regras acadêmicas rígidas de beleza.",
      "O Surrealismo rejeitava sonhos, associações livres e estudos sobre o inconsciente.",
      "O ready-made de Marcel Duchamp exigia anos de escultura manual em mármore branco.",
      "O Expressionismo evita qualquer distorção cromática ou carga emocional na pintura.",
      "As vanguardas europeias não exerceram nenhum impacto sobre o cinema nem sobre o design moderno.",
    ],
    keyDetail:
      "Cubismo = múltiplos planos; Expressionismo = subjetividade/angústia; Surrealismo = inconsciente/onírico; Dadaísmo = ironia/ready-made.",
  },
  {
    topic: "Arte urbana e grafite",
    concept: "grafite, intervenção urbana e direito à cidade",
    shortTitle: "Arte urbana e ressignificação do espaço público",
    definition:
      "manifestação artística visual em muros, viadutos e fachadas que democratiza o acesso estético e tensiona disputas pelo espaço urbano",
    mechanism:
      "Nascido em diálogo com a cultura hip-hop nas periferias, o grafite transforma paredes cinzentas em galerias abertas de crítica política, identidade comunitária e diálogo visual.",
    exampleCase:
      "Murais de artistas brasileiros como Os Gêmeos, Kobra e coletivos periféricos levam questões sociais e poéticas diretamente ao trajeto cotidiano de milhares de pessoas.",
    realImpact:
      "A arte urbana amplia o acesso gratuito à arte fora dos muros dos museus tradicionais e estimula o debate sobre pertencimento na cidade.",
    contrastingConcept: "restrição absoluta da experiência estética a galerias privadas pagas",
    distractors: [
      "A arte urbana limita-se a decorar salas privadas inacessíveis aos moradores da cidade.",
      "O grafite contemporâneo surgiu sem nenhuma relação com a cultura jovem periférica e o hip-hop.",
      "Intervenções urbanas não possuem dimensão estética, política ou comunicativa.",
      "A legislação brasileira proíbe completamente murais de grafite autorizados em espaços urbanos.",
      "A arte de rua exclui a participação de mulheres e coletivos comunitários.",
      "Murais urbanos têm como única função substituir sinalização oficial de trânsito.",
    ],
    keyDetail:
      "O grafite e a intervenção urbana levam a arte ao cotidiano da cidade, articulando estética, identidade periférica e crítica social.",
  },
  {
    topic: "Música brasileira e identidade cultural",
    concept: "samba, choro, bossa nova, Tropicália e hip-hop",
    shortTitle: "Música popular brasileira e hibridismo cultural",
    definition:
      "construção histórica de gêneros musicais brasileiros marcados pela matriz rítmica afro-brasileira e por diálogos culturais contínuos",
    mechanism:
      "Do samba das rodas de Tia Ciata à Tropicália (que fundiu guitarra elétrica, berimbau e crítica cultural) e ao rap periférico (Racionais MC's), a música registra e questiona a sociedade brasileira.",
    exampleCase:
      "Inicialmente criminalizado no início do século XX, o samba consolidou-se pela organização comunitária das escolas e rodas como símbolo cultural brasileiro.",
    realImpact:
      "A canção popular no Brasil atua simultaneamente como expressão estética, memória coletiva e espaço de denúncia social.",
    contrastingConcept: "pureza musical europeia isolada sem matrizes africanas nem populares",
    distractors: [
      "O samba nasceu nos salões aristocráticos europeus sem contribuição das comunidades afro-brasileiras.",
      "O movimento tropicalista proibiu o uso de guitarras elétricas por rejeitar elementos estrangeiros.",
      "O rap brasileiro afasta-se completamente das vivências urbanas periféricas e da crítica social.",
      "A bossa nova caracterizou-se por percussão extremamente estridente e canto operístico gritante.",
      "O choro e o frevo não possuem vínculo histórico com a formação musical urbana do Brasil.",
      "A música popular brasileira sempre contou com apoio oficial irrestrito, jamais sofrendo perseguição.",
    ],
    keyDetail:
      "A música brasileira é marcada por matrizes afro-diaspóricas, hibridismo criativo e forte diálogo com a história política e urbana.",
  },
  {
    topic: "Teatro brasileiro e Teatro do Oprimido",
    concept: "Augusto Boal e a transformação do espectador em espect-ator",
    shortTitle: "Teatro do Oprimido e função social da cena",
    definition:
      "metodologia teatral criada por Augusto Boal em que a plateia intervém na cena para ensaiar coletivamente soluções contra opressões reais",
    mechanism:
      "No Teatro-Fórum, após apresentar uma cena de conflito social, o público pode subir ao palco, substituir o protagonista oprimido e testar alternativas concretas de ação.",
    exampleCase:
      "Escolas, sindicatos e projetos comunitários em dezenas de países utilizam o Teatro do Oprimido para debater bullying, desigualdade e direitos humanos.",
    realImpact:
      "Ao quebrar a chamada 'quarta parede', o teatro contemporâneo afirma-se como ferramenta estética, pedagógica e democrática.",
    contrastingConcept: "palco italiano rígido com plateia estritamente silenciosa e passiva",
    distractors: [
      "O Teatro do Oprimido exige que a plateia permaneça totalmente passiva sem nunca intervir na cena.",
      "Augusto Boal criou o Teatro-Fórum para reforçar a separação rígida da quarta parede clássica.",
      "O teatro brasileiro contemporâneo limita-se a encenar exclusivamente tragédias gregas antigas.",
      "No Teatro do Oprimido, somente atores profissionais diplomados podem propor gestos ou cenas.",
      "As técnicas teatrais de Boal não têm aplicação em contextos educativos nem comunitários.",
      "A cena teatral depende exclusivamente do texto escrito, dispensando corpo, espaço e iluminação.",
    ],
    keyDetail:
      "Augusto Boal (Teatro do Oprimido / Teatro-Fórum) transforma o espectador em 'espect-ator', unindo estética e reflexão social.",
  },
  {
    topic: "Fotografia e cinema",
    concept: "enquadramento, montagem e olhar autoral na imagem",
    shortTitle: "Linguagem fotográfica e cinematográfica",
    definition:
      "construção intencional de sentido na fotografia e no cinema por meio de ângulo, luz, plano, montagem e trilha sonora",
    mechanism:
      "Mesmo uma foto documental ou um documentário cinematográfico não é cópia neutra do real: envolve recortar o que entra e o que fica fora do quadro, escolhendo luz e ponto de vista.",
    exampleCase:
      "No Cinema Novo brasileiro (como Vidas Secas, de Nelson Pereira dos Santos), a luz estourada do sertão e a câmera na mão expressavam a 'estética da fome' contra o modelo comercial hollywoodiano.",
    realImpact:
      "Compreender a linguagem audiovisual desenvolve leitura crítica diante de filmes, telejornais e vídeos curtos nas redes.",
    contrastingConcept: "crença de que a câmera registra a realidade de modo neutro e automático",
    distractors: [
      "A fotografia documental reproduz a realidade de maneira 100% neutra sem escolha de enquadramento.",
      "A montagem cinematográfica consiste apenas em colar cenas em ordem cronológica sem efeito expressivo.",
      "O Cinema Novo brasileiro buscava copiar cenários luxuosos de estúdios estrangeiros sem temas sociais.",
      "Ângulos de câmera (como plongée e contra-plongée) não alteram a percepção de poder do personagem.",
      "Na linguagem cinematográfica, som, silêncio e iluminação são secundários e sem função narrativa.",
      "Um plano-detalhe tem como finalidade mostrar a paisagem panorâmica inteira de uma cidade.",
    ],
    keyDetail:
      "Toda imagem fotográfica ou fílmica é um recorte autoral: enquadramento, iluminação, plano e montagem constroem o discurso visual.",
  },
  {
    topic: "Barroco Mineiro e Aleijadinho",
    concept: "pedra-sabão, expressividade e identidade colonial no Barroco Mineiro",
    shortTitle: "Aleijadinho e a arquitetura barroca em Minas",
    definition:
      "adaptação original do Barroco europeu ao contexto da região das Minas no século XVIII, usando materiais locais como pedra-sabão e cedro",
    mechanism:
      "Antônio Francisco Lisboa (Aleijadinho) e Mestre Ataíde integraram escultura, pintura ilusionista nos tetos e arquitetura curvilínea, inserindo traços mestiços nas figuras sacras.",
    exampleCase:
      "Os Doze Profetas esculpidos em pedra-sabão no adro do Santuário de Bom Jesus de Matosinhos, em Congonhas, combinam dramaticidade gestual e diálogo com a paisagem aberta.",
    realImpact:
      "O conjunto barroco mineiro é reconhecido pela UNESCO como Patrimônio Cultural da Humanidade pela originalidade estética brasileira.",
    contrastingConcept: "importação pronta e sem adaptação de fachadas europeias de mármore",
    distractors: [
      "Aleijadinho esculpiu os Profetas de Congonhas exclusivamente em mármore branco importado da Itália.",
      "A pintura de Mestre Ataíde evitava completamente referências aos traços mestiços da população local.",
      "O Barroco Mineiro caracterizou-se por linhas rigidamente retas e ausência de ornamentos.",
      "O ciclo do ouro impediu o desenvolvimento de igrejas, música sacra e escultura em Minas Gerais.",
      "As esculturas barrocas mineiras buscam rigidez geométrica fria sem expressividade dramática.",
      "Congonhas e Ouro Preto perderam relevância artística por não possuírem arquitetura colonial preservada.",
    ],
    keyDetail:
      "Barroco Mineiro (Aleijadinho e Ataíde) = uso de pedra-sabão e madeira local, curvas, dramaticidade e abrasileiramento das formas.",
  },
  {
    topic: "Dança como linguagem artística",
    concept: "corpo expressivo, dança contemporânea e danças populares brasileiras",
    shortTitle: "Dança, corpo e diversidade cultural",
    definition:
      "manifestação artística em que movimento, ritmo, espaço e peso corporal comunicam memórias, narrativas e sensibilidades",
    mechanism:
      "Da dança contemporânea (que questiona padrões rígidos do balé clássico) às manifestações brasileiras como frevo, maracatu, carimbó e jongo, a dança articula estética e identidade comunitária.",
    exampleCase:
      "Grupos de dança inclusiva integram bailarinos com e sem deficiência, ampliando as possibilidades expressivas do corpo para além de modelos padronizados.",
    realImpact:
      "Valorizar diferentes corpos e matrizes culturais na dança rompe estereótipos elitistas e democratiza a criação artística.",
    contrastingConcept: "restrição da dança artística a um único biótipo e técnica clássica",
    distractors: [
      "A dança contemporânea exige que todos os bailarinos possuam o mesmo biótipo rígido do balé clássico.",
      "Danças populares brasileiras como maracatu e carimbó não possuem valor estético nem história cultural.",
      "A dança inclusiva exclui pessoas com deficiência física das apresentações artísticas profissionais.",
      "O frevo surgiu recentemente em academias europeias sem ligação com o carnaval pernambucano.",
      "Na dança contemporânea, o movimento corporal serve apenas para ilustrar literalmente letras de músicas.",
      "A expressão corporal na dança independe da relação com o espaço, o tempo e o peso.",
    ],
    keyDetail:
      "Dança contemporânea e danças populares brasileiras ampliam o repertório expressivo e acolhem a diversidade de corpos e culturas.",
  },
  {
    topic: "Arte e tecnologia digital",
    concept: "arte digital, videoarte e interatividade contemporânea",
    shortTitle: "Novas mídias e criação artística digital",
    definition:
      "incorporação de vídeo, algoritmos, projeção mapeada e redes digitais como suportes e temas de investigação estética",
    mechanism:
      "A videoarte e a arte interativa não apenas substituem pincéis por telas: questionam nossa relação com vigilância, tempo acelerado, inteligência artificial e cultura visual.",
    exampleCase:
      "Projeções mapeadas (video mapping) em fachadas históricas transformam temporariamente a arquitetura da cidade em experiência audiovisual coletiva.",
    realImpact:
      "O encontro entre arte e tecnologia amplia a circulação de obras, mas também desperta debates éticos sobre autoria e acesso digital.",
    contrastingConcept: "ideia de que recursos tecnológicos anulam a dimensão poética da arte",
    distractors: [
      "O uso de recursos digitais impede qualquer reflexão crítica ou poética na arte contemporânea.",
      "A videoarte tem como único objetivo produzir comerciais padronizados para televisão.",
      "O avanço tecnológico eliminou completamente a pintura, o desenho e a escultura das bienais.",
      "Obras interativas digitais funcionam sem nenhuma participação ou percepção do público.",
      "A reprodutibilidade técnica impede que a arte dialogue com o espaço urbano público.",
      "Arte e ciência sempre caminharam em direções opostas sem trocas de métodos ou linguagens.",
    ],
    keyDetail:
      "Arte digital e videoarte usam tecnologia tanto como meio expressivo quanto como objeto de reflexão crítica sobre o mundo contemporâneo.",
  },
  {
    topic: "Design, arquitetura moderna e Brasília",
    concept: "funcionalismo, curvas de Niemeyer e urbanismo modernista",
    shortTitle: "Arquitetura moderna brasileira e patrimônio",
    definition:
      "síntese entre racionalismo funcional, concreto armado e liberdade plástica que projetou a arquitetura brasileira internacionalmente",
    mechanism:
      "Oscar Niemeyer explorou as possibilidades estruturais do concreto armado em curvas leves e vãos livres, enquanto Lúcio Costa concebeu o Plano Piloto de Brasília dividido em escalas urbanas.",
    exampleCase:
      "O Conjunto Moderno da Pampulha e os palácios de Brasília demonstram integração entre arquitetura, paisagismo (Burle Marx) e painéis artísticos (Athos Bulcão e Portinari).",
    realImpact:
      "O estudo crítico de Brasília também analisa os desafios contemporâneos de mobilidade e desigualdade entre o Plano Piloto e as regiões administrativas periféricas.",
    contrastingConcept: "fachadas ecléticas ornamentadas sem integração estrutural moderna",
    distractors: [
      "Oscar Niemeyer recusou o concreto armado e construiu Brasília exclusivamente em pedra talhada.",
      "A arquitetura moderna brasileira eliminou toda integração com jardins, azulejos e murais.",
      "O planejamento de Brasília resolveu definitivamente o crescimento das cidades-satélites sem desigualdade.",
      "Lúcio Costa projetou o Plano Piloto priorizando exclusivamente pequenas vielas medievais sem avenidas.",
      "Roberto Burle Marx importou apenas espécies vegetais europeias, rejeitando a flora brasileira.",
      "A arquitetura modernista brasileira não recebeu reconhecimento patrimonial da UNESCO.",
    ],
    keyDetail:
      "Arquitetura moderna brasileira = concreto armado, curvas leves (Niemeyer), flora nativa (Burle Marx) e integração com artes plásticas.",
  },
  {
    topic: "Função social e crítica da arte",
    concept: "arte como denúncia, memória e sensibilidade coletiva",
    shortTitle: "Função social da arte na contemporaneidade",
    definition:
      "papel da arte de provocar estranhamento, preservar memórias silenciadas e expandir nossa percepção crítica da realidade",
    mechanism:
      "Mais do que mero adorno ou entretenimento passageiro, obras como Retirantes (Cândido Portinari) ou Guernica (Picasso) mobilizam a emoção estética para denunciar injustiças e violências.",
    exampleCase:
      "Em Retirantes, Portinari utiliza figuras esquálidas, tons terrosos e expressões dramáticas para tornar visível a dor da fome e da migração forçada no sertão.",
    realImpact:
      "A arte educa a sensibilidade e abre espaço para empatia, imaginação política e questionamento do senso comum.",
    contrastingConcept: "redução da obra de arte a simples objeto decorativo neutro",
    distractors: [
      "A única função legítima de uma pintura é harmonizar com a cor dos móveis de uma sala.",
      "Em Retirantes, Cândido Portinari retrata o sertão nordestino de forma festiva e idealizada.",
      "Obras de forte crítica social perdem automaticamente sua qualidade estética e formal.",
      "Guernica, de Pablo Picasso, celebra o avanço tecnológico dos bombardeios aéreos.",
      "A arte não exerce qualquer papel na preservação da memória coletiva de um povo.",
      "Somente obras agradáveis e confortáveis ao olhar podem ser consideradas artísticas.",
    ],
    keyDetail:
      "A arte ultrapassa o decorativo: provoca estranhamento, empatia e consciência crítica (ex.: Portinari, Picasso, arte contemporânea).",
  },
  {
    topic: "Escultura e patrimônio visual",
    concept: "monumentos públicos, memória e disputas simbólicas",
    shortTitle: "Monumentos urbanos e releituras históricas",
    definition:
      "presença de esculturas e memoriais no espaço urbano que materializam narrativas históricas frequentemente debatidas pelas gerações presentes",
    mechanism:
      "Monumentos não são neutros: escolhem quem merece ser lembrado em destaque na cidade; por isso, sociedades democráticas debatem novos memoriais que incluam povos indígenas, negros e mulheres.",
    exampleCase:
      "Intervenções artísticas contemporâneas e exposições educativas contextualizam monumentos antigos, ampliando as vozes representadas na paisagem urbana.",
    realImpact:
      "Refletir sobre monumentos ajuda a compreender como arte pública, história e cidadania se entrelaçam nas cidades.",
    contrastingConcept:
      "ideia de que estátuas públicas representam uma memória única e indiscutível",
    distractors: [
      "Monumentos públicos refletem sempre um consenso absoluto e imutável de toda a população.",
      "A criação de memoriais dedicados a personalidades negras ou indígenas destrói a história nacional.",
      "Esculturas em praças públicas não possuem relação com disputas de memória nem poder simbólico.",
      "A contextualização histórica de monumentos impede que a população compreenda o passado.",
      "A escultura contemporânea abandonou completamente a presença em espaços públicos abertos.",
      "Apenas estátuas equestres de generais podem ser classificadas como arte pública.",
    ],
    keyDetail:
      "Monumentos expressam escolhas de memória de cada época; ampliar representações (negros, indígenas, mulheres) democratiza a paisagem histórica.",
  },
];

const ED_FISICA_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Cultura corporal de movimento",
    concept: "jogos, esportes, lutas, danças e ginásticas como patrimônio cultural",
    shortTitle: "Cultura corporal além do rendimento competitivo",
    definition:
      "compreensão das práticas corporais como construções históricas e culturais dotadas de significados sociais, e não apenas gasto calórico",
    mechanism:
      "A Educação Física contemporânea supera o modelo militarista e esportivista excludente, promovendo vivência crítica e inclusiva de esportes, jogos populares, danças, lutas e práticas de aventura.",
    exampleCase:
      "Uma escola que adapta regras de jogos coletivos para que estudantes com diferentes habilidades joguem juntos prioriza a participação e a cooperação.",
    realImpact:
      "Reconhecer a cultura corporal fortalece o prazer pelo movimento ao longo de toda a vida e respeita a diversidade de corpos.",
    contrastingConcept:
      "visão restrita da Educação Física à seleção exclusiva de atletas mais aptos",
    distractors: [
      "A Educação Física escolar deve limitar-se a treinar apenas os poucos alunos mais habilidosos para campeonatos.",
      "Jogos populares, capoeira e danças regionais não integram a cultura corporal de movimento.",
      "O movimento humano é um fenômeno estritamente biológico, sem influência cultural ou histórica.",
      "Adaptar regras de um jogo na escola destrói o caráter pedagógico da atividade física.",
      "Apenas esportes olímpicos individuais oferecem benefícios válidos nas aulas escolares.",
      "Estudantes que não desejam carreira atlética profissional devem ser dispensados da prática corporal.",
    ],
    keyDetail:
      "Cultura corporal = práticas corporais como produção cultural e direito de todos, superando a exclusão esportivista.",
  },
  {
    topic: "Atividade física, exercício e comportamento sedentário",
    concept: "distinção entre atividade física cotidiana, exercício e sedentarismo",
    shortTitle: "Atividade física e saúde coletiva",
    definition:
      "diferença entre qualquer movimento corporal com gasto energético acima do repouso (atividade física) e prática planejada/estruturada (exercício físico)",
    mechanism:
      "Segundo o Guia de Atividade Física do Ministério da Saúde, caminhar até a escola, pedalar, dançar ou brincar ativamente já traz benefícios importantes à saúde cardiovascular e mental.",
    exampleCase:
      "Mesmo quem pratica academia por uma hora pode acumular elevado comportamento sedentário se passa mais de dez horas diárias sentado sem pausas diante de telas.",
    realImpact:
      "Políticas de cidades caminháveis, ciclovias, parques seguros e tempo livre são determinantes sociais essenciais para uma vida fisicamente ativa.",
    contrastingConcept:
      "crença de que só existe benefício para a saúde em academias pagas de alto custo",
    distractors: [
      "Apenas treinos extenuantes em academias privadas produzem benefícios reais para a saúde.",
      "Caminhar para a escola ou subir escadas não conta como atividade física segundo guias de saúde.",
      "O sedentarismo depende exclusivamente de força de vontade individual, sem relação com infraestrutura urbana.",
      "Ficar doze horas sentado sem pausas não traz riscos à saúde de adolescentes.",
      "Atividade física e esporte profissional de alto rendimento são sinônimos exatos.",
      "Praticar atividade física moderada prejudica o sono e o rendimento cognitivo de estudantes.",
    ],
    keyDetail:
      "Atividade física = qualquer movimento (deslocamento, lazer, dança); Exercício = atividade planejada e repetitiva; ambos combatem o sedentarismo.",
  },
  {
    topic: "Gênero nas práticas esportivas",
    concept: "desigualdade de gênero no esporte e superação de estereótipos",
    shortTitle: "Mulheres no esporte e equidade de gênero",
    definition:
      "análise crítica de barreiras históricas, midiáticas e culturais que limitaram o acesso feminino a modalidades como futebol e lutas",
    mechanism:
      "No Brasil, um decreto de 1941 chegou a proibir mulheres de praticar futebol e lutas até 1979; resquícios desse estereótipo ainda reduzem investimento, patrocínio e participação escolar feminina.",
    exampleCase:
      "Quando aulas mistas de Educação Física redistribuem o uso da quadra e problematizam rótulos de 'esporte de menino' ou 'de menina', aumenta o engajamento de toda a turma.",
    realImpact:
      "A ampliação da cobertura midiática do futebol feminino e das atletas olímpicas fortalece referências positivas e combate desigualdades salariais no esporte.",
    contrastingConcept: "naturalização biológica da menor presença feminina em quadras e ringues",
    distractors: [
      "A menor presença histórica de mulheres no futebol brasileiro deve-se à incapacidade biológica feminina.",
      "Nunca houve no Brasil restrição legal contra a prática de futebol e lutas por mulheres.",
      "Separar rigidamente futebol para meninos e alongamento para meninas promove equidade escolar.",
      "A cobertura midiática distribui hoje espaço e patrocínio idênticos entre esportes masculinos e femininos.",
      "Lutas e artes marciais são modalidades incompatíveis com a formação escolar de meninas.",
      "O protagonismo de atletas brasileiras em Jogos Olímpicos enfraquece o esporte nacional.",
    ],
    keyDetail:
      "Estereótipos de gênero (reforçados historicamente até pela proibição legal de 1941–1979) explicam barreiras culturais no esporte, nunca incapacidade biológica.",
  },
  {
    topic: "Padrões estéticos e corpolatria",
    concept: "pressão estética, redes sociais e riscos do uso de anabolizantes",
    shortTitle: "Padrões corporais, mídia e saúde",
    definition:
      "imposição mercadológica de um corpo idealizado e filtrado que alimenta insatisfação corporal, distúrbios alimentares e uso perigoso de substâncias",
    mechanism:
      "Filtros digitais, publicidade de suplementos milagrosos e discursos de corpolatria associam valor pessoal à aparência, levando jovens a dietas extremas ou esteroides anabolizantes sem indicação médica.",
    exampleCase:
      "O uso estético de esteroides anabolizantes pode causar hipertensão, alterações hepáticas graves, disfunções hormonais e problemas cardiovasculares.",
    realImpact:
      "A educação crítica do corpo promove autonomia, aceitação da diversidade corporal e busca de saúde real em lugar de metas irreais.",
    contrastingConcept: "associação automática entre magreza extrema ou hipertrofia rápida e saúde",
    distractors: [
      "Corpos editados por filtros digitais refletem o padrão biológico natural e saudável da população.",
      "O uso estético de esteroides anabolizantes não oferece riscos cardiovasculares nem hormonais.",
      "Dietas altamente restritivas da internet garantem saúde física e equilíbrio emocional a adolescentes.",
      "Um corpo visualmente musculoso é garantia absoluta de plena saúde física e mental.",
      "A pressão estética nas redes sociais não influencia transtornos alimentares em jovens.",
      "A corpolatria fortalece a diversidade corporal ao valorizar igualmente todos os biótipos.",
    ],
    keyDetail:
      "Aparência padronizada ≠ saúde; a corpolatria e os filtros alimentam insatisfação corporal e riscos como anabolizantes e transtornos alimentares.",
  },
  {
    topic: "Esporte paralímpico e inclusão",
    concept: "inclusão de pessoas com deficiência e esporte adaptado",
    shortTitle: "Esporte paralímpico e acessibilidade",
    definition:
      "modalidades adaptadas e inclusivas que asseguram o direito à prática corporal e destacam o alto rendimento e a cidadania de pessoas com deficiência",
    mechanism:
      "Modalidades como goalball (criado especificamente para pessoas com deficiência visual), basquete em cadeira de rodas e natação paralímpica usam sistemas de classificação funcional para garantir equidade competitiva.",
    exampleCase:
      "O Brasil figura consistentemente entre as maiores potências mundiais dos Jogos Paralímpicos, evidenciando talento atlético e importância do investimento público contínuo.",
    realImpact:
      "Vivenciar jogos adaptados na escola sensibiliza estudantes, combate o capacitismo e reforça que a barreira está no ambiente inacessível, não na pessoa.",
    contrastingConcept:
      "visão assistencialista ou capacitista que exclui pessoas com deficiência da quadra",
    distractors: [
      "O esporte paralímpico tem caráter meramente recreativo, sem preparação técnica nem alto rendimento.",
      "A classificação funcional serve para impedir que atletas com deficiência compitam em igualdade.",
      "Estudantes com deficiência devem apenas assistir às aulas de Educação Física da arquibancada.",
      "O goalball é uma modalidade exclusiva para atletas sem deficiência visual.",
      "O capacitismo é combatido quando se impede a adaptação de regras e espaços esportivos.",
      "Pessoas com deficiência não podem praticar esportes coletivos nem atividades de aventura.",
    ],
    keyDetail:
      "Esporte paralímpico = alto rendimento com classificação funcional justa; na escola, inclusão exige adaptar espaços e regras contra o capacitismo.",
  },
  {
    topic: "Esporte de alto rendimento versus lazer",
    concept: "saúde mental, lesões e pressões no alto rendimento",
    shortTitle: "Esporte-espetáculo e saúde no alto rendimento",
    definition:
      "distinção entre o esporte voltado à saúde/lazer e o esporte profissional submetido a pressões comerciais, metas extremas e desgaste físico",
    mechanism:
      "Diferentemente da prática recreativa moderada, o alto rendimento frequentemente leva o organismo ao limite extremo, gerando sobrecarga articular, lesões e intensa pressão psicológica.",
    exampleCase:
      "Atletas olímpicos renomados trouxeram a saúde mental ao debate público ao priorizar o bem-estar psicológico diante da cobrança extrema por medalhas.",
    realImpact:
      "Desmistificar o slogan simplista de que 'esporte profissional é sempre sinônimo de saúde' permite escolhas mais equilibradas para praticantes amadores.",
    contrastingConcept:
      "equivalência automática entre treinamento olímpico extremo e saúde preventiva",
    distractors: [
      "O esporte profissional de alto rendimento nunca provoca lesões crônicas nem sobrecarga psicológica.",
      "Quanto mais extrema e dolorosa a carga de treino sem descanso, maior o benefício para a saúde.",
      "O debate sobre saúde mental de atletas demonstra falta de disciplina e deve ser silenciado.",
      "O esporte-espetáculo opera de forma totalmente independente da televisão e de patrocinadores.",
      "Lazer esportivo comunitário exige o mesmo volume de treinamento diário de um atleta olímpico.",
      "O uso de substâncias ilícitas (doping) é permitido sempre que melhora o espetáculo televisivo.",
    ],
    keyDetail:
      "Esporte-saúde/lazer ≠ esporte de alto rendimento: o profissionalismo envolve altas cargas, risco de lesão e pressão psicológica intensa.",
  },
  {
    topic: "Lutas e artes marciais",
    concept: "distinção entre luta (regra e respeito) e briga (violência)",
    shortTitle: "Lutas na escola: filosofia, regras e respeito",
    definition:
      "práticas corporais de oposição regidas por códigos éticos, regras de segurança e controle técnico, radicalmente distintas da violência de rua",
    mechanism:
      "Modalidades como judô, capoeira, karatê e luta olímpica ensinam autocontrole, respeito ao oponente, equilíbrio e estratégia sem intenção de ferir.",
    exampleCase:
      "A capoeira, patrimônio cultural da humanidade, integra luta, jogo, música, roda e memória da resistência afro-brasileira.",
    realImpact:
      "Incluir lutas com abordagem pedagógica na escola desmistifica preconceitos e trabalha valores de convivência e respeito mútuo.",
    contrastingConcept: "associação equivocada das lutas escolares ao estímulo à agressividade",
    distractors: [
      "Lutas esportivas e brigas de rua compartilham os mesmos objetivos e a ausência de regras.",
      "Ensinar princípios de judô ou capoeira na escola incentiva a violência entre os estudantes.",
      "A capoeira tem origem exclusivamente europeia e dispensa música ou expressão cultural.",
      "Nas artes marciais, o objetivo central do código ético é humilhar fisicamente o adversário.",
      "A luta não possui regras de segurança nem categorias de peso ou proteção aos praticantes.",
      "O respeito ao adversário é incompatível com as modalidades de combate olímpicas.",
    ],
    keyDetail:
      "Luta = prática corporal cultural com regras, segurança e ética (ex.: capoeira, judô); Briga = violência sem acordo nem respeito.",
  },
  {
    topic: "Esporte e mídia / espetacularização",
    concept: "influência midiática nas regras e na visibilidade esportiva",
    shortTitle: "Espetacularização do esporte na mídia",
    definition:
      "transformação de modalidades esportivas para atender interesses televisivos, publicitários e de audiência digital",
    mechanism:
      "Mudanças de horários de partidas, adaptações de pontuação (como o fim da vantagem no vôlei para encurtar jogos) e concentração de verbas em poucos esportes refletem a lógica comercial midiática.",
    exampleCase:
      "A introdução do tie-break e de pausas técnicas no voleibol tornou as transmissões mais dinâmicas e previsíveis para a grade televisiva.",
    realImpact:
      "Embora amplie a popularidade de certas modalidades, a espetacularização pode invisibilizar esportes amadores, indígenas e comunitários.",
    contrastingConcept:
      "regras esportivas imutáveis totalmente isoladas da indústria da comunicação",
    distractors: [
      "As regras dos esportes modernos nunca sofreram adaptações relacionadas às transmissões televisivas.",
      "A mídia esportiva dedica exatamente o mesmo tempo de tela a todas as modalidades existentes.",
      "Os horários das partidas profissionais consideram apenas o clima local, nunca a grade de audiência.",
      "A espetacularização eliminou os contratos de patrocínio e direitos de transmissão comercial.",
      "A chegada de esportes urbanos como skate e surfe aos Jogos Olímpicos desconectou-se do público jovem.",
      "A cobertura esportiva midiática nunca reforça estereótipos nacionais ou de gênero.",
    ],
    keyDetail:
      "A mídia molda calendários, regras (ex.: vôlei mais dinâmico) e patrocínios, transformando o esporte em produto cultural e comercial.",
  },
  {
    topic: "Jogos tradicionais e infância",
    concept: "brincadeiras populares, sociabilidade e autonomia infantil",
    shortTitle: "Jogos tradicionais e direito ao brincar",
    definition:
      "práticas lúdicas transmitidas entre gerações (amarelinha, queimada, pipa, ciranda) que desenvolvem criatividade, negociação de regras e convivência",
    mechanism:
      "Diferentemente de esportes institucionalizados por federações, jogos populares permitem que os próprios participantes negociem e adaptem regras ao espaço e ao grupo.",
    exampleCase:
      "O adensamento urbano, a insegurança nas ruas e o excesso de telas reduziram o brincar ao ar livre, ampliando a importância de praças e escolas como espaços lúdicos.",
    realImpact:
      "Preservar jogos tradicionais valoriza o patrimônio imaterial, estimula a resolução pacífica de conflitos e combate o sedentarismo infantil.",
    contrastingConcept:
      "rigidez absoluta de regulamentos federativos sem participação dos jogadores",
    distractors: [
      "Jogos populares seguem regulamentos internacionais imutáveis fiscalizados por federações oficiais.",
      "O brincar na infância tem função apenas recreativa sem impacto motor, cognitivo ou social.",
      "O excesso de tempo de tela substitui integralmente os benefícios motores do brincar coletivo.",
      "Quando crianças combinam novas regras para uma queimada, descaracterizam o valor educativo do jogo.",
      "Brincadeiras tradicionais brasileiras ignoram contribuições indígenas e africanas.",
      "Espaços públicos seguros e praças não influenciam o nível de atividade física infantil.",
    ],
    keyDetail:
      "Jogo = regras flexíveis negociadas pelos participantes; Esporte = regras institucionalizadas por federações.",
  },
  {
    topic: "Práticas corporais de aventura e meio ambiente",
    concept: "skate, escalada, surfe e consciência socioambiental",
    shortTitle: "Práticas corporais de aventura urbanas e naturais",
    definition:
      "atividades realizadas na natureza ou no espaço urbano (trilhas, rapel, skate, parkour) baseadas em superação pessoal, gestão de risco e interação ambiental",
    mechanism:
      "Ao se apropriar criativamente de praças e elementos da natureza com equipamentos de segurança, essas práticas valorizam a cooperação e a preservação dos ambientes onde ocorrem.",
    exampleCase:
      "A inclusão do skate e da escalada esportiva nos Jogos Olímpicos legitimou culturas juvenis urbanas historicamente marginalizadas.",
    realImpact:
      "Praticantes de surfe, trilhas e remo frequentemente engajam-se na proteção de praias, rios e parques contra a poluição.",
    contrastingConcept: "exposição imprudente ao perigo sem técnica nem cuidado ambiental",
    distractors: [
      "Práticas corporais de aventura incentivam a destruição do meio ambiente para abrir pistas de concreto.",
      "A gestão de risco e os equipamentos de segurança são dispensáveis em escalada e trilhas.",
      "O skate e o parkour não possuem relação com a cultura urbana nem com a ocupação criativa das cidades.",
      "Esportes na natureza impedem qualquer consciência ecológica dos praticantes.",
      "Apenas modalidades disputadas em quadras fechadas pertencem ao campo da Educação Física.",
      "Práticas de aventura proíbem a participação de mulheres e pessoas iniciantes.",
    ],
    keyDetail:
      "Práticas de aventura = interação consciente com espaço urbano ou natureza, gestão de risco com segurança e respeito socioambiental.",
  },
  {
    topic: "Fisiologia do exercício e aquecimento",
    concept: "adaptações cardiorrespiratórias, hidratação e prevenção de lesões",
    shortTitle: "Fisiologia do exercício e prática segura",
    definition:
      "respostas agudas e crônicas do organismo ao exercício regular, como aumento da capacidade aeróbia, melhora da circulação e fortalecimento musculoesquelético",
    mechanism:
      "O exercício regular reduz a frequência cardíaca de repouso (coração mais eficiente), melhora a sensibilidade à insulina e exige hidratação, progressão gradual de cargas e descanso.",
    exampleCase:
      "Um iniciante que aumenta gradualmente o ritmo da caminhada para corrida, hidrata-se adequadamente e respeita dias de descanso evita lesões por sobrecarga.",
    realImpact:
      "Compreender princípios básicos como progressão e recuperação dá autonomia ao cidadão para praticar exercícios com segurança.",
    contrastingConcept: "sobrecarga súbita sem hidratação nem recuperação muscular",
    distractors: [
      "Treinar até a exaustão extrema sem descanso acelera sempre o ganho saudável de condicionamento.",
      "A desidratação durante exercícios em dias quentes melhora a regulação térmica pelo suor.",
      "O exercício aeróbio regular enfraquece o músculo cardíaco e eleva permanentemente a pressão arterial.",
      "Aquecer gradualmente antes de atividades intensas aumenta o risco de estiramentos musculares.",
      "O sono e a alimentação equilibrada não interferem na recuperação física após exercícios.",
      "Suar excessivamente usando roupas plásticas no calor promove emagrecimento saudável de gordura.",
    ],
    keyDetail:
      "Treino seguro = progressão gradual, aquecimento, hidratação (suor perde água/sais, não gordura!) e descanso adequado.",
  },
  {
    topic: "Doping e ética esportiva",
    concept: "substâncias proibidas, jogo limpo (fair play) e riscos à saúde",
    shortTitle: "Ética no esporte e combate ao doping",
    definition:
      "uso ilícito de substâncias ou métodos para elevar artificialmente o desempenho atlético, violando a equidade competitiva e colocando a saúde em risco",
    mechanism:
      "O controle antidoping internacional busca proteger tanto a igualdade de condições entre competidores quanto a integridade física dos atletas diante de estimulantes, hormônios e transfusões ilegais.",
    exampleCase:
      "O aumento artificial de hemácias por eritropoetina (EPO) eleva o transporte de oxigênio, mas torna o sangue mais viscoso e aumenta o risco de trombose e infarto.",
    realImpact:
      "O fair play estende-se também ao combate ao racismo, à violência entre torcidas e à manipulação de resultados esportivos.",
    contrastingConcept: "vitória a qualquer custo sem respeito a regras nem à integridade física",
    distractors: [
      "O doping é proibido apenas por questões estéticas, sem causar efeitos colaterais ao organismo.",
      "O conceito de fair play defende vencer burlando regras sempre que o árbitro não percebe.",
      "O uso ilegal de EPO reduz a viscosidade do sangue e previne problemas cardiovasculares.",
      "A manipulação de apostas esportivas fortalece a credibilidade e a ética das competições.",
      "Suplementos desconhecidos sem registro sanitário são sempre isentos de substâncias proibidas.",
      "O combate ao racismo nos estádios não tem relação com os valores éticos do esporte.",
    ],
    keyDetail:
      "Antidoping protege duas bases do esporte: a equidade competitiva (fair play) e a saúde real dos atletas.",
  },
  {
    topic: "Ginásticas e consciência corporal",
    concept: "ginástica de condicionamento versus ginástica de conscientização corporal",
    shortTitle: "Ginásticas, postura e autocuidado",
    definition:
      "diversidade de práticas ginásticas que vão do fortalecimento físico a abordagens focadas em respiração, alongamento e percepção corporal",
    mechanism:
      "Enquanto ginásticas de condicionamento priorizam força, resistência e mobilidade, práticas como ioga, pilates e tai chi chuan enfatizam respiração, postura e redução do estresse.",
    exampleCase:
      "Pausas ativas com alongamento e respiração consciente durante longas jornadas de estudo ou trabalho aliviam tensões cervicais e melhoram a concentração.",
    realImpact:
      "A pluralidade das ginásticas permite que pessoas de todas as idades encontrem práticas adequadas às suas necessidades.",
    contrastingConcept: "padronização rígida de exercícios repetitivos sem escuta corporal",
    distractors: [
      "A ginástica resume-se exclusivamente às provas olímpicas acrobáticas em aparelhos.",
      "Práticas de conscientização corporal como ioga e pilates são proibidas para idosos e iniciantes.",
      "A respiração consciente não produz nenhum efeito sobre a postura nem sobre o estresse.",
      "Somente exercícios de altíssimo impacto trazem benefícios para mobilidade articular.",
      "Pausas ativas durante estudos prolongados prejudicam a postura e aumentam dores lombares.",
      "A ginástica laboral exige equipamentos pesados e espaço de estádio esportivo.",
    ],
    keyDetail:
      "Ginásticas abrangem práticas competitivas, de condicionamento físico e de conscientização corporal (respiração, postura e bem-estar).",
  },
  {
    topic: "Esporte e jogos indígenas",
    concept: "Jogos dos Povos Indígenas e significados rituais",
    shortTitle: "Jogos indígenas: celebração e identidade",
    definition:
      "práticas corporais tradicionais indígenas — como corrida de tora, arco e flecha e huka-huka — focadas na integração, celebração e memória cultural",
    mechanism:
      "Nos Jogos dos Povos Indígenas, o lema 'o importante não é competir, e sim celebrar' valoriza o encontro entre etnias, a transmissão de saberes e a afirmação identitária.",
    exampleCase:
      "A corrida de tora entre povos do tronco Macro-Jê fortalece a cooperação coletiva e marca momentos rituais da comunidade, distinguindo-se da lógica mercantil do esporte moderno.",
    realImpact:
      "Estudar práticas corporais indígenas na escola amplia o repertório cultural e combate estereótipos sobre os povos originários.",
    contrastingConcept: "mercantilização competitiva individualista voltada apenas ao lucro",
    distractors: [
      "Os Jogos dos Povos Indígenas têm como foco central contratos milionários e eliminação comercial.",
      "A luta huka-huka e a corrida de tora são esportes modernos inventados na Europa.",
      "Práticas corporais indígenas não guardam relação com rituais, cooperativismo nem identidade.",
      "O lema dos Jogos Indígenas prioriza humilhar os adversários acima da celebração comunitária.",
      "Todas as etnias indígenas brasileiras praticam exatamente os mesmos jogos com regras idênticas.",
      "Os jogos indígenas são proibidos de ser estudados na Educação Básica pela BNCC.",
    ],
    keyDetail:
      "Jogos dos Povos Indígenas = celebração, identidade, cooperação e ritualidade — contrastando com a lógica comercial do esporte-espetáculo.",
  },
  {
    topic: "Políticas públicas de esporte e lazer",
    concept: "direito constitucional ao esporte e ao lazer nas cidades",
    shortTitle: "Lazer como direito social e acesso urbano",
    definition:
      "garantia constitucional (art. 6º e art. 217) do acesso democrático a espaços públicos de lazer, cultura e prática esportiva",
    mechanism:
      "Praças iluminadas, pistas de caminhada, quadras comunitárias e programas gratuitos reduzem desigualdades de acesso ao lazer entre áreas centrais e periféricas.",
    exampleCase:
      "A abertura de avenidas aos domingos para pedestres e ciclistas amplia o uso democrático do espaço público por famílias de diferentes faixas etárias.",
    realImpact:
      "Investir em espaços gratuitos de esporte e lazer previne doenças crônicas e fortalece vínculos comunitários.",
    contrastingConcept: "privatização total do tempo livre condicionada ao poder de compra",
    distractors: [
      "O lazer não consta como direito social na Constituição Federal brasileira de 1988.",
      "A distribuição de parques e quadras públicas é idêntica em todos os bairros ricos e periféricos.",
      "Programas públicos gratuitos de esporte escolar não geram impacto sobre a saúde coletiva.",
      "Fechar avenidas aos domingos para lazer reduz a sociabilidade e o uso cidadão da cidade.",
      "O acesso à prática esportiva deve ficar restrito exclusivamente a clubes privados pagos.",
      "O tempo livre de lazer não guarda relação com qualidade de vida nem com jornada de trabalho.",
    ],
    keyDetail:
      "Esporte e lazer são direitos sociais constitucionais que dependem de infraestrutura urbana pública, gratuita e bem distribuída.",
  },
];

// Authentic English passages + Portuguese ENEM prompts (avoiding the exact phrase "Compreensão de texto" in topics/titles/prompts!)
const INGLES_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Leitura de notícias em inglês",
    concept: "interpretação de impacto ambiental em reportagem",
    shortTitle: "Florestas urbanas e calor nas cidades (Inglês)",
    passage:
      "City planners in several tropical regions are replacing dark asphalt lots with pocket parks and native trees. Studies show that shaded streets can stay up to five degrees cooler during summer afternoons, reducing both heat stress and electricity demand for air conditioning.",
    definition:
      "uso de parques e árvores nativas para reduzir o calor extremo e o consumo elétrico urbano",
    mechanism:
      "O texto destaca que ruas arborizadas reduzem o estresse térmico e a demanda por energia de ar-condicionado.",
    exampleCase: "O trecho descreve uma iniciativa de planejamento urbano em regiões tropicais.",
    realImpact:
      "A medida combina conforto térmico imediato com economia de energia elétrica durante o verão.",
    contrastingConcept: "expansão de estacionamentos asfaltados para refrescar bairros",
    distractors: [
      "A substituição de parques por asfalto escuro para reter mais calor no verão.",
      "O aumento proposital do uso de ar-condicionado em bairros residenciais.",
      "A proibição do plantio de espécies nativas nas ruas de cidades tropicais.",
      "A elevação em cinco graus da temperatura média das ruas arborizadas.",
      "O fechamento de áreas públicas para construir rodovias expressas.",
      "A substituição total da energia elétrica por aquecedores urbanos.",
    ],
    keyDetail:
      "A expressão 'stay up to five degrees cooler' indica redução de temperatura proporcionada pelas ruas sombreadas.",
  },
  {
    topic: "Tecnologia e sociedade em inglês",
    concept: "leitura crítica sobre atenção digital e notificações",
    shortTitle: "Notificações e foco cotidiano (Inglês)",
    passage:
      "Every buzz from a smartphone competes for our attention. Researchers noticed that even when students leave their phones face down on a desk, simply knowing a message might arrive lowers concentration. Turning off non-essential alerts helps people reclaim uninterrupted study time.",
    definition:
      "impacto negativo de alertas constantes na concentração e benefício de silenciar notificações não essenciais",
    mechanism:
      "Segundo o texto, a simples expectativa de receber mensagens já diminui a concentração, tornando útil desativar alertas não essenciais.",
    exampleCase: "Pesquisadores avaliaram hábitos de estudo com celulares sobre a mesa.",
    realImpact:
      "Desativar notificações dispensáveis permite recuperar blocos contínuos de foco durante o estudo.",
    contrastingConcept: "melhora automática da concentração ao manter todos os alertas ativos",
    distractors: [
      "Deixar o celular virado para baixo elimina totalmente qualquer distração cognitiva.",
      "Receber alertas frequentes durante o estudo aumenta a retenção de conteúdo.",
      "Os pesquisadores recomendam abandonar o estudo sempre que chega uma mensagem.",
      "Desligar notificações impede completamente a comunicação em emergências.",
      "Os estudantes pesquisados não usavam smartphones durante o período escolar.",
      "O som das notificações substitui a necessidade de organizar horários de estudo.",
    ],
    keyDetail:
      "O verbo 'reclaim' significa recuperar; 'non-essential alerts' refere-se às notificações dispensáveis.",
  },
  {
    topic: "Conectores e contraste em inglês",
    concept: "uso de 'however', 'although' e 'despite' na argumentação",
    shortTitle: "Conectores adversativos e concessivos (Inglês)",
    passage:
      "Public libraries were once expected to disappear as ebooks became popular. However, many neighborhoods now rely on libraries more than ever: they provide free internet access, quiet spaces to study, and community workshops for people of all ages.",
    definition:
      "oposição entre a previsão de desaparecimento das bibliotecas e sua relevância comunitária atual",
    mechanism:
      "O conector 'However' introduz uma quebra de expectativa, mostrando que as bibliotecas ganharam novas funções sociais mesmo na era digital.",
    exampleCase:
      "O parágrafo contrasta previsões antigas sobre livros digitais com o papel real das bibliotecas hoje.",
    realImpact:
      "As bibliotecas funcionam como centros comunitários de inclusão digital, estudo e oficinas gratuitas.",
    contrastingConcept:
      "confirmação de que os livros eletrônicos encerraram a utilidade das bibliotecas",
    distractors: [
      "As bibliotecas públicas fecharam definitivamente após a popularização dos ebooks.",
      "O conector 'However' indica que a segunda frase apenas repete a previsão anterior.",
      "Atualmente, as bibliotecas atendem exclusivamente leitores idosos sem acesso à internet.",
      "O texto defende cobrar taxas elevadas pelo uso de computadores em bibliotecas.",
      "Os livros digitais eliminaram a necessidade de espaços silenciosos para estudar.",
      "As oficinas comunitárias citadas são restritas a autores profissionais publicados.",
    ],
    keyDetail:
      "'However' equivale a 'no entanto / contudo', marcando contraste direto com a frase anterior.",
  },
  {
    topic: "Vocabulário em contexto e falsos cognatos",
    concept: "falsos cognatos ('actually', 'pretend', 'push', 'parents')",
    shortTitle: "Falsos cognatos em textos autênticos (Inglês)",
    passage:
      "Many learners assume that bilingual children get confused when speaking two languages at home. Actually, developmental studies reveal that growing up with two languages strengthens cognitive flexibility and helps parents preserve family heritage across generations.",
    definition:
      "sentido real de 'actually' (na verdade) e 'parents' (pais e mães) ao desmentir um mito sobre bilinguismo",
    mechanism:
      "No texto, 'Actually' introduz a correção de uma crença equivocada, enquanto 'parents' designa os genitores que preservam a herança familiar.",
    exampleCase:
      "O relato contrasta um mito comum sobre crianças bilíngues com evidências de estudos do desenvolvimento.",
    realImpact:
      "Crescer com duas línguas fortalece a flexibilidade cognitiva e mantém vivas as raízes familiares.",
    contrastingConcept:
      "tradução literal equivocada de 'actually' como 'atualmente' e 'parents' como 'parentes'",
    distractors: [
      "Crianças bilíngues sofrem confusão permanente que prejudica seu desenvolvimento escolar.",
      "A palavra 'parents' refere-se exclusivamente a parentes distantes fora do núcleo familiar.",
      "O advérbio 'Actually' significa 'atualmente' e indica que o bilinguismo existia só no passado.",
      "Estudos recomendam que famílias imigrantes abandonem sua língua materna em casa.",
      "Falar duas línguas reduz a flexibilidade cognitiva durante a infância.",
      "O texto afirma que apenas adultos conseguem preservar a herança cultural familiar.",
    ],
    keyDetail:
      "Falsos cognatos clássicos no ENEM: 'actually' = na verdade; 'parents' = pais (pai e mãe), não parentes ('relatives').",
  },
  {
    topic: "Cultura e identidade em inglês",
    concept: "relatos biográficos e pertencimento cultural",
    shortTitle: "Identidade bilíngue e memória afetiva (Inglês)",
    passage:
      "Growing up between two cultures taught me that translation is never just about matching words in a dictionary. When my grandmother cooks stew and hums old folk songs, every recipe carries stories of migration, resilience, and a homeland I first knew through her voice.",
    definition:
      "relação entre língua, culinária e memória familiar na construção da identidade cultural",
    mechanism:
      "A narradora evidencia que traduzir culturas envolve memórias afetivas, culinária e histórias de migração transmitidas pela avó.",
    exampleCase: "O relato pessoal evoca a convivência intergeracional entre neta e avó imigrante.",
    realImpact:
      "A linguagem e as tradições cotidianas conectam novas gerações à história de seus antepassados.",
    contrastingConcept: "tradução mecânica reduzida apenas a equivalências de dicionário",
    distractors: [
      "A narradora afirma que traduzir consiste apenas em trocar palavras com ajuda de um dicionário.",
      "A avó evita cantar ou cozinhar pratos tradicionais para apagar memórias do país de origem.",
      "O texto critica famílias migrantes por manterem receitas tradicionais em casa.",
      "A autora conheceu sua terra ancestral primeiro por meio de livros didáticos de geografia.",
      "A convivência entre duas culturas impediu a narradora de aprender a língua da avó.",
      "O relato descreve a abertura de um restaurante comercial de culinária internacional.",
    ],
    keyDetail:
      "'Never just about matching words' indica que a cultura vai muito além do vocabulário literal.",
  },
  {
    topic: "Meio ambiente e sustentabilidade em inglês",
    concept: "economia circular e reparo de eletrônicos",
    shortTitle: "Direito ao reparo e lixo eletrônico (Inglês)",
    passage:
      "Electronic waste is one of the fastest-growing trash streams worldwide. Right-to-repair campaigns argue that manufacturers should design phones and laptops with replaceable batteries and accessible spare parts, allowing devices to last years longer instead of ending up in landfills.",
    definition:
      "campanhas pelo direito ao reparo para prolongar a vida útil de eletrônicos e reduzir o lixo tecnológico",
    mechanism:
      "O texto defende aparelhos com baterias substituíveis e peças acessíveis para evitar descarte prematuro em aterros.",
    exampleCase:
      "A nota aborda o crescimento global do lixo eletrônico (e-waste) e propostas regulatórias.",
    realImpact:
      "Facilitar o conserto reduz impactos ambientais da mineração de novos componentes e economiza recursos dos consumidores.",
    contrastingConcept: "descarte imediato de aparelhos por obsolescência programada",
    distractors: [
      "As campanhas defendem fabricar celulares lacrados para acelerar a compra de novos modelos.",
      "O lixo eletrônico diminuiu rapidamente graças ao aumento do descarte em aterros sanitários.",
      "Os ativistas sugerem proibir a fabricação de peças de reposição para notebooks.",
      "Segundo o texto, substituir baterias danificadas reduz a vida útil dos aparelhos.",
      "A nota afirma que eletrônicos descartados decompõem-se naturalmente sem gerar poluição.",
      "Os consumidores são incentivados a descartar celulares inteiros diante de pequenos defeitos.",
    ],
    keyDetail:
      "'Replaceable batteries' (baterias substituíveis) e 'landfills' (aterros sanitários) são as chaves lexicais do trecho.",
  },
  {
    topic: "Ciência e saúde em inglês",
    concept: "hábitos de sono e desempenho cognitivo",
    shortTitle: "Sono, memória e aprendizagem (Inglês)",
    passage:
      "Pulling an all-nighter before an exam may feel productive, yet sleep scientists warn that it often backfires. During deep sleep, the brain consolidates newly learned facts into long-term memory. Skipping rest makes recall slower and raises the chance of simple mistakes.",
    definition:
      "papel do sono profundo na consolidação da memória de longo prazo e ineficiência de virar a noite estudando",
    mechanism:
      "A expressão 'backfires' indica que virar a noite estudando sai pela culatra, prejudicando a recuperação de informações e elevando erros simples.",
    exampleCase:
      "Cientistas do sono analisam a prática comum de estudar a madrugada inteira na véspera de provas.",
    realImpact:
      "Dormir adequadamente consolida o aprendizado e melhora a precisão na resolução de exames.",
    contrastingConcept: "estudo ininterrupto sem descanso como estratégia superior de memorização",
    distractors: [
      "Virar a noite antes de uma prova garante melhor desempenho na memória de longo prazo.",
      "A expressão 'backfires' indica que deixar de dormir traz resultados surpreendentemente positivos.",
      "Durante o sono profundo, o cérebro apaga conteúdos estudados no dia anterior.",
      "Dormir menos horas torna a lembrança dos conteúdos mais rápida e reduz erros de atenção.",
      "Os cientistas recomendam substituir o sono noturno por sessões contínuas de leitura.",
      "O texto afirma que o descanso não interfere na consolidação do que foi estudado.",
    ],
    keyDetail:
      "'Pulling an all-nighter' = virar a noite; 'backfires' = produz efeito contrário ao desejado ('sai pela culatra').",
  },
  {
    topic: "Campanhas sociais e cartazes em inglês",
    concept: "leitura de campanhas de inclusão e acessibilidade",
    shortTitle: "Acessibilidade digital e design inclusivo (Inglês)",
    passage:
      "Good design starts when nobody is left out. Adding captions to videos, clear contrast to websites, and step-free ramps to public buildings was first championed for people with disabilities — yet millions of parents with strollers, older adults, and commuters benefit every single day.",
    definition:
      "princípio do design universal em que recursos de acessibilidade beneficiam toda a sociedade",
    mechanism:
      "O texto mostra que legendas, contraste visual e rampas sem degraus — conquistados pela pauta das pessoas com deficiência — facilitam a vida de toda a população.",
    exampleCase:
      "Uma campanha de acessibilidade ilustra exemplos físicos e digitais de inclusão cotidiana.",
    realImpact:
      "Investir em acessibilidade desde o início amplia a autonomia coletiva e reduz exclusões.",
    contrastingConcept:
      "visão de que acessibilidade atende apenas um grupo restrito sem ganho coletivo",
    distractors: [
      "Recursos como rampas e legendas trazem benefícios exclusivamente para quem criou os projetos.",
      "Adicionar legendas aos vídeos prejudica a compreensão de pessoas sem deficiência auditiva.",
      "O texto argumenta que acessibilidade deve ser pensada apenas depois que o prédio fica pronto.",
      "Rampas sem degraus dificultam a circulação de idosos e carrinhos de bebê.",
      "A expressão 'nobody is left out' defende restringir o acesso a edifícios públicos.",
      "O design inclusivo aumenta barreiras digitais em sites informativos.",
    ],
    keyDetail:
      "'Left out' = deixado de fora/excluído; 'captions' = legendas; 'step-free ramps' = rampas sem degraus.",
  },
  {
    topic: "Artes e música em inglês",
    concept: "valorização da música independente e cenas locais",
    shortTitle: "Música independente e conexão comunitária (Inglês)",
    passage:
      "Streaming algorithms can introduce listeners to artists across oceans, still nothing replaces the energy of a small local venue. Independent bands rely on ticket sales and neighborhood word-of-mouth to keep live music alive outside major commercial circuits.",
    definition:
      "importância de espaços culturais locais e divulgação comunitária para sustentar bandas independentes",
    mechanism:
      "Embora reconheça o alcance global dos algoritmos de streaming, o texto ressalta que a sobrevivência da cena independente depende de shows presenciais e apoio do público local.",
    exampleCase:
      "Uma resenha cultural analisa o contraste entre plataformas digitais e pequenas casas de shows.",
    realImpact:
      "Frequentar apresentações locais fortalece a diversidade musical fora do circuito comercial dominante.",
    contrastingConcept: "substituição total da música ao vivo por playlists automatizadas",
    distractors: [
      "Algoritmos de streaming eliminaram a necessidade de venda de ingressos para bandas independentes.",
      "O texto afirma que pequenas casas de shows não conseguem competir com a energia do streaming.",
      "Artistas independentes dependem exclusivamente de grandes gravadoras comerciais para existir.",
      "A expressão 'word-of-mouth' refere-se a contratos milionários de publicidade televisiva.",
      "Os algoritmos digitais impedem que ouvintes descubram artistas de outros países.",
      "O autor recomenda o fechamento de espaços musicais de bairro em favor de festivais corporativos.",
    ],
    keyDetail:
      "'Venue' = espaço de apresentações; 'word-of-mouth' = divulgação boca a boca; 'still' aqui atua como 'ainda assim / contudo'.",
  },
  {
    topic: "Trabalho e futuro em inglês",
    concept: "automação, requalificação e habilidades humanas",
    shortTitle: "Automação e trabalho humano (Inglês)",
    passage:
      "While automated tools rapidly handle repetitive spreadsheets and routine scheduling, employers increasingly value skills that machines struggle to replicate: ethical judgment, clear communication, and empathy when solving ambiguous real-world problems.",
    definition:
      "complementaridade entre automação de tarefas repetitivas e valorização de habilidades humanas como ética e empatia",
    mechanism:
      "O texto contrasta tarefas rotineiras automatizadas com competências humanas — julgamento ético, comunicação clara e empatia — essenciais diante de problemas complexos.",
    exampleCase:
      "Um artigo sobre transformações no mundo do trabalho analisa o impacto da automação.",
    realImpact:
      "A formação educacional contemporânea precisa combinar fluência técnica com pensamento crítico e trabalho colaborativo.",
    contrastingConcept: "substituição integral do discernimento ético humano por algoritmos",
    distractors: [
      "Ferramentas automatizadas já substituíram completamente o julgamento ético e a empatia.",
      "O texto afirma que empregadores deixaram de valorizar comunicação clara no trabalho.",
      "Tarefas repetitivas de planilhas não podem ser realizadas por sistemas automatizados.",
      "A expressão 'struggle to replicate' indica que máquinas copiam a empatia com facilidade total.",
      "O artigo conclui que problemas reais do cotidiano são sempre simples e livres de ambiguidade.",
      "A automação torna desnecessária qualquer habilidade crítica na formação profissional.",
    ],
    keyDetail:
      "'While' introduz contraste ('enquanto'); 'struggle to replicate' = têm dificuldade para reproduzir.",
  },
  {
    topic: "Literatura e poesia em inglês",
    concept: "metáforas e voz poética em textos literários",
    shortTitle: "Metáfora da travessia e recomeço (Inglês)",
    passage:
      "We pack our suitcases with maps of places we have never seen, hoping a new skyline will quiet old doubts. Yet every train carries our own footsteps aboard; home is less an address on paper than the courage to begin again.",
    definition:
      "uso metafórico da viagem para refletir sobre busca interior e pertencimento afetivo",
    mechanism:
      "A imagem de levar os próprios passos no trem sugere que mudar de lugar físico não apaga inquietações internas, redefinindo 'lar' como coragem de recomeçar.",
    exampleCase:
      "Um breve texto poético utiliza imagens de malas, mapas e trens para falar de identidade.",
    realImpact:
      "A leitura metafórica mostra como o ENEM avalia sentidos figurados em poemas e crônicas em língua inglesa.",
    contrastingConcept: "guia turístico literal sobre roteiros ferroviários",
    distractors: [
      "O texto funciona como um manual prático para organizar malas em viagens de trem.",
      "Segundo o autor, mudar para uma cidade nova elimina instantaneamente todas as dúvidas pessoais.",
      "A palavra 'home' é definida exclusivamente como um endereço registrado em documentos.",
      "Os viajantes descritos já visitaram anteriormente todos os lugares marcados em seus mapas.",
      "O trecho recomenda evitar mudanças de cidade por considerar os trens meios inseguros.",
      "O texto critica a venda de mapas impressos na era da navegação por satélite.",
    ],
    keyDetail:
      "'Home is less an address... than the courage to begin again' redefine o conceito de lar em sentido figurado.",
  },
  {
    topic: "Cidadania e esportes em inglês",
    concept: "projetos esportivos comunitários para jovens",
    shortTitle: "Esporte comunitário e pertencimento juvenil (Inglês)",
    passage:
      "In a modest neighborhood court, volunteer coaches host free evening basketball sessions twice a week. Beyond teaching layups and defense, the program gives teenagers a safe place to build friendships, resolve disagreements calmly, and stay engaged with school.",
    definition:
      "papel formativo e comunitário do esporte gratuito para além do aprendizado técnico",
    mechanism:
      "A preposição 'Beyond' mostra que o projeto transcende fundamentos técnicos do basquete, promovendo convivência segura, diálogo e engajamento escolar.",
    exampleCase:
      "Uma reportagem destaca uma iniciativa de treinadores voluntários em uma quadra de bairro.",
    realImpact:
      "Projetos comunitários fortalecem redes de apoio juvenil e ampliam o acesso gratuito ao lazer.",
    contrastingConcept: "seleção elitista focada somente na formação de atletas profissionais",
    distractors: [
      "Os treinadores cobram mensalidades elevadas para custear a manutenção da quadra.",
      "O programa preocupa-se exclusivamente com técnicas competitivas, ignorando a convivência.",
      "As sessões acontecem apenas durante o horário escolar, afastando jovens das aulas.",
      "A palavra 'Beyond' indica que o projeto abandonou completamente o ensino de basquete.",
      "O texto relata o fechamento da quadra comunitária por falta de voluntários.",
      "O projeto proíbe a participação de adolescentes iniciantes que nunca jogaram basquete.",
    ],
    keyDetail:
      "'Beyond teaching...' ('além de ensinar...') marca o papel social e educativo ampliado da iniciativa.",
  },
  {
    topic: "Alimentação e cultura em inglês",
    concept: "desperdício de alimentos e consumo consciente",
    shortTitle: "Combate ao desperdício alimentar (Inglês)",
    passage:
      "Roughly one third of food produced globally is never eaten, often because supermarkets reject curved carrots or bruised apples that taste perfectly fine. Community initiatives now rescue this 'ugly produce' and sell it at lower prices, cutting both waste and household bills.",
    definition:
      "reaproveitamento de frutas e legumes fora do padrão estético comercial para reduzir desperdício e baratear alimentos",
    mechanism:
      "O texto explica que critérios puramente estéticos geram descarte massivo de alimentos saudáveis, combatido por iniciativas que vendem esses produtos a preços acessíveis.",
    exampleCase:
      "Uma matéria aborda o destino de alimentos perfeitamente próprios para consumo rejeitados pela aparência.",
    realImpact:
      "Valorizar alimentos 'imperfeitos' reduz emissões ligadas ao desperdício e alivia o orçamento familiar.",
    contrastingConcept: "descarte obrigatório de alimentos por apresentarem formato irregular",
    distractors: [
      "Cenouras tortas e maçãs com marcas leves são impróprias para o consumo humano.",
      "As iniciativas comunitárias aumentam o preço dos alimentos fora do padrão estético.",
      "Quase toda a comida produzida no mundo é integralmente consumida sem perdas comerciais.",
      "O termo 'ugly produce' refere-se a produtos vencidos recolhidos de aterros sanitários.",
      "Os supermercados priorizam exclusivamente o sabor, ignorando a aparência das frutas.",
      "Resgatar alimentos rejeitados aumenta o gasto mensal das famílias com alimentação.",
    ],
    keyDetail:
      "'Roughly one third' = cerca de um terço; 'household bills' = despesas domésticas; 'ugly produce' = hortifrúti fora do padrão visual.",
  },
  {
    topic: "História da ciência em inglês",
    concept: "reconhecimento de cientistas mulheres na história",
    shortTitle: "Mulheres na ciência e revisão histórica (Inglês)",
    passage:
      "For decades, textbooks highlighted famous male breakthroughs while mentioning women scientists only in footnotes, if at all. Historians are now restoring the crucial contributions of researchers like Rosalind Franklin in DNA imaging and Katherine Johnson in orbital calculations.",
    definition:
      "resgate historiográfico das contribuições decisivas de mulheres cientistas anteriormente invisibilizadas",
    mechanism:
      "A expressão 'only in footnotes, if at all' denuncia o apagamento histórico de cientistas mulheres em livros didáticos, agora revisado por historiadores.",
    exampleCase:
      "O trecho cita Rosalind Franklin (imagem do DNA) e Katherine Johnson (cálculos orbitais).",
    realImpact:
      "Reconhecer a diversidade na história da ciência corrige injustiças epistêmicas e inspira novas gerações de pesquisadoras.",
    contrastingConcept:
      "ideia de que mulheres não participaram de descobertas científicas marcantes",
    distractors: [
      "Os livros didáticos antigos sempre deram destaque igualitário às descobertas de mulheres cientistas.",
      "O texto afirma que Rosalind Franklin trabalhou em cálculos orbitais espaciais.",
      "A expressão 'in footnotes' significa que as pesquisadoras ocupavam a capa dos manuais escolares.",
      "Historiadores atuais defendem remover menções a cientistas mulheres dos materiais educativos.",
      "Segundo o trecho, mulheres só começaram a atuar em pesquisa científica no século XXI.",
      "O artigo atribui a descoberta da imagem do DNA exclusivamente a pesquisadores homens.",
    ],
    keyDetail:
      "'Footnotes' = notas de rodapé; 'restoring' = resgatando/restabelecendo o reconhecimento histórico.",
  },
  {
    topic: "Mobilidade urbana em inglês",
    concept: "transporte ativo e requalificação de ruas",
    shortTitle: "Bicicletas e mobilidade sustentável (Inglês)",
    passage:
      "When cities build protected bike lanes instead of painting thin lines next to fast traffic, cycling rises across all age groups — not just among fearless commuters. Safe infrastructure turns bicycles into a practical everyday choice for short trips to school and local shops.",
    definition:
      "papel da infraestrutura cicloviária fisicamente protegida para democratizar o uso da bicicleta por todas as idades",
    mechanism:
      "O texto contrasta faixas pintadas junto ao tráfego veloz com ciclovias protegidas, que tornam o ciclismo cotidiano seguro também para crianças, idosos e iniciantes.",
    exampleCase:
      "Um estudo de mobilidade urbana avalia o impacto de ciclovias segregadas no número de ciclistas.",
    realImpact:
      "Infraestrutura segura estimula deslocamentos ativos em trajetos curtos, reduzindo congestionamentos e emissões.",
    contrastingConcept:
      "uso da bicicleta restrito apenas a ciclistas experientes em meio aos carros",
    distractors: [
      "Pintar uma faixa fina no asfalto garante a mesma segurança de uma ciclovia fisicamente protegida.",
      "Mesmo com ciclovias seguras, apenas ciclistas destemidos optam pela bicicleta no dia a dia.",
      "O texto recomenda usar bicicletas exclusivamente em viagens intermunicipais muito longas.",
      "A implantação de ciclovias protegidas reduziu a adesão de estudantes e moradores locais.",
      "Segundo o trecho, a infraestrutura urbana não influencia quem decide pedalar na cidade.",
      "O estudo propõe substituir calçadas de comércio local por pistas expressas de alta velocidade.",
    ],
    keyDetail:
      "'Protected bike lanes' = ciclovias protegidas; 'fearless commuters' = ciclistas experientes/destemidos.",
  },
];

// Authentic Spanish passages + Portuguese ENEM prompts
const ESPANHOL_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Diversidade linguística em espanhol",
    concept: "variação lexical no mundo hispanofalante",
    shortTitle: "O espanhol plural da América Latina (Espanhol)",
    passage:
      "Un mismo objeto puede llamarse «bolígrafo» en España, «lapicera» en Argentina, «pluma» en México y «esfero» en Colombia. Lejos de dividir a los hablantes, esta riqueza léxica demuestra que el español pertenece a todas las comunidades que lo transforman cada día.",
    definition:
      "pluralidade lexical do espanhol em diferentes países como sinal de vitalidade, sem hierarquia entre variedades",
    mechanism:
      "A locução 'Lejos de dividir' (longe de dividir) destaca que a diversidade vocabular enriquece a língua e pertence igualmente a todas as regiões hispanofalantes.",
    exampleCase:
      "O trecho apresenta quatro nomes distintos para o mesmo objeto escolar em países de língua espanhola.",
    realImpact:
      "Reconhecer a variação hispano-americana evita o mito de que apenas o espanhol europeu seria correto.",
    contrastingConcept: "imposição de um único vocabulário regional como padrão exclusivo",
    distractors: [
      "A variedade de nomes para um mesmo objeto impede a comunicação entre países hispanofalantes.",
      "O texto afirma que apenas o termo utilizado na Espanha é linguisticamente legítimo.",
      "A expressão 'Lejos de dividir' indica que o espanhol está se fragmentando em línguas incompatíveis.",
      "Os termos citados designam quatro instrumentos completamente diferentes entre si.",
      "O autor defende proibir regionalismos mexicanos e argentinos nas escolas.",
      "O espanhol permaneceu imutável desde o século XVI sem contribuições americanas.",
    ],
    keyDetail:
      "'Lejos de' = longe de; o texto celebra o espanhol como língua policêntrica e diversa.",
  },
  {
    topic: "Heterossemânticos (falsos cognatos) em espanhol",
    concept: "falsos amigos ('apellido', 'exquisito', 'oficina', 'rato', 'embarazada')",
    shortTitle: "Heterossemânticos em contexto (Espanhol)",
    passage:
      "Después de un rato conversando en la oficina, la cocinera nos invitó a probar un plato exquisito preparado con maíz y hierbas locales. Además, nos explicó con orgullo el origen indígena de su apellido familiar.",
    definition:
      "interpretação correta de heterossemânticos em espanhol ('rato' = instante, 'oficina' = escritório, 'exquisito' = delicioso, 'apellido' = sobrenome)",
    mechanism:
      "Ler essas palavras com o sentido do português distorce completamente a cena: trata-se de um breve instante no escritório seguido de um prato saboroso e da história do sobrenome.",
    exampleCase:
      "O relato curto reúne quatro dos falsos cognatos mais cobrados em provas de espanhol do ENEM.",
    realImpact:
      "Dominar heterossemânticos evita erros clássicos de compreensão em notícias, diálogos e crônicas hispânicas.",
    contrastingConcept:
      "tradução literal pelo português ('esquisito', 'apelido', 'oficina mecânica')",
    distractors: [
      "A narradora considerou o prato estranho e desagradável após conversar sobre um roedor.",
      "O encontro ocorreu em uma oficina mecânica onde consertavam automóveis antigos.",
      "A cozinheira revelou a origem de um apelido ofensivo usado pelos vizinhos.",
      "A expressão 'un rato' indica que o diálogo durou vários meses consecutivos.",
      "O prato servido foi rejeitado pelos convidados por ter sabor desagradável ('exquisito').",
      "A narradora recusou o convite por desconhecer os ingredientes de origem indígena.",
    ],
    keyDetail:
      "Heterossemânticos-chave: rato = tempinho; oficina = escritório; exquisito = delicioso/refinado; apellido = sobrenome.",
  },
  {
    topic: "Línguas originárias na América Hispânica",
    concept: "preservação de línguas indígenas (quíchua, guarani, náuatle)",
    shortTitle: "Línguas originárias e rádio comunitária (Espanhol)",
    passage:
      "En varias comunidades andinas, jóvenes locutores producen programas de radio y pódcast en quechua y aimara. Su meta no es mirar solo al pasado, sino demostrar que las lenguas originarias sirven para hablar de ciencia, música y derechos en el siglo XXI.",
    definition:
      "uso de mídias contemporâneas por jovens para projetar línguas indígenas no presente e no futuro",
    mechanism:
      "A estrutura 'no es..., sino...' contrapõe a visão museológica do passado à vitalidade atual do quíchua e do aimará na ciência, na música e nos direitos.",
    exampleCase:
      "Jovens comunicadores andinos produzem programas de rádio e podcasts em línguas originárias.",
    realImpact:
      "A apropriação tecnológica por jovens indígenas fortalece a autoestima linguística e combate o apagamento cultural.",
    contrastingConcept: "tratamento das línguas indígenas como peças extintas restritas a museus",
    distractors: [
      "Os jovens locutores usam o rádio exclusivamente para gravar documentos antigos sem temas atuais.",
      "O texto afirma que quíchua e aimará são inadequados para tratar de ciência moderna.",
      "A conjunção 'sino' indica que os programas abandonaram as línguas originárias em favor do inglês.",
      "Os projetos radiofônicos andinos são voltados apenas a turistas europeus em visita.",
      "Segundo o relato, as comunidades andinas deixaram de falar suas línguas maternas no século XXI.",
      "O objetivo dos podcasts é substituir completamente o uso da música tradicional andina.",
    ],
    keyDetail:
      "'No es X, sino Y' = não é X, mas sim Y; destaca a contemporaneidade viva das línguas originárias.",
  },
  {
    topic: "Meio ambiente em espanhol",
    concept: "conservação hídrica e reflorestamento comunitário",
    shortTitle: "Proteção de nascentes e reflorestamento (Espanhol)",
    passage:
      "Tras años de sequías cada vez más prolongadas, agricultores de una sierra peruana recuperaron antiguas acequias prehispánicas y plantaron árboles nativos en las laderas. Con estas medidas lograron retener el agua de lluvia y asegurar el riego durante los meses secos.",
    definition:
      "integração entre saberes ancestrais de manejo hídrico e reflorestamento para enfrentar secas prolongadas",
    mechanism:
      "A recuperação de canais pré-hispânicos ('acequias') aliada ao plantio de árvores nativas aumentou a retenção de água da chuva para os períodos de estiagem.",
    exampleCase:
      "Agricultores serranos combinam engenharia hidráulica ancestral e conservação vegetal.",
    realImpact:
      "Saberes tradicionais e restauração ecológica oferecem respostas concretas às mudanças climáticas.",
    contrastingConcept: "abandono completo da agricultura diante das secas sem manejo hídrico",
    distractors: [
      "Os agricultores destruíram os canais antigos para pavimentar todas as encostas da serra.",
      "O termo 'sequías' refere-se a inundações permanentes causadas pelo excesso de árvores.",
      "O plantio de árvores nativas impediu a retenção de água das chuvas no solo.",
      "As medidas adotadas falharam em garantir irrigação durante os meses mais secos.",
      "Os canais recuperados foram construídos recentemente por empresas europeias.",
      "O texto defende substituir as lavouras serranas por áreas urbanas impermeabilizadas.",
    ],
    keyDetail: "'Sequías' = secas/estiagens; 'laderas' = encostas; 'riego' = irrigação.",
  },
  {
    topic: "Literatura hispano-americana",
    concept: "crônica, memória e realismo mágico latino-americano",
    shortTitle: "Memória e narração na literatura hispânica (Espanhol)",
    passage:
      "En los pueblos costeros que retrata la narrativa latinoamericana, lo cotidiano y lo asombroso conviven sin sobresalto: una lluvia que dura años o un abuelo que conversa con fantasmas aparecen narrados con la misma naturalidad con que se prepara el café de la mañana.",
    definition:
      "característica do realismo mágico de narrar eventos insólitos com a naturalidade da vida cotidiana",
    mechanism:
      "O texto destaca que o extraordinário ('lo asombroso') não causa espanto aos personagens, sendo tratado com a mesma simplicidade de preparar o café.",
    exampleCase:
      "O excerto sintetiza um traço marcante da ficção latino-americana do século XX (como em Gabriel García Márquez).",
    realImpact:
      "Essa estética expressa a singularidade histórica e cultural da América Latina sem reduzir o fantástico a mero conto de fadas europeu.",
    contrastingConcept:
      "separação rígida entre relatório científico realista e narrativa fantástica",
    distractors: [
      "Na narrativa descrita, qualquer fato extraordinário é rejeitado com terror científico pelos moradores.",
      "O realismo mágico evita mencionar elementos cotidianos como o preparo do café ou a vida familiar.",
      "A expressão 'sin sobresalto' significa que os acontecimentos causam pânico constante na vila.",
      "O texto afirma que a literatura latino-americana aborda exclusivamente grandes metrópoles industriais.",
      "O fantástico na narrativa citada só ocorre quando os personagens viajam à Europa.",
      "Segundo o trecho, o cotidiano e o insólito jamais aparecem combinados na mesma história.",
    ],
    keyDetail:
      "'Lo cotidiano y lo asombroso conviven sin sobresalto' define a essência do realismo mágico hispano-americano.",
  },
  {
    topic: "Gênero e sociedade em espanhol",
    concept: "redes de cuidado e trabalho doméstico não remunerado",
    shortTitle: "Economia do cuidado e corresponsabilidade (Espanhol)",
    passage:
      "Un informe regional advierte que las mujeres dedican casi el triple de horas semanales al trabajo doméstico y de cuidados no remunerados en comparación con los hombres. Repartir estas tareas en casa y ampliar guarderías públicas resulta clave para lograr igualdad laboral.",
    definition:
      "sobrecarga desigual do trabalho de cuidado sobre as mulheres e necessidade de corresponsabilidade e creches públicas",
    mechanism:
      "O relatório aponta a diferença de quase o triplo de horas dedicadas ao cuidado não remunerado como obstáculo direto à igualdade no mercado de trabalho.",
    exampleCase:
      "Um relatório latino-americano analisa o uso do tempo em tarefas domésticas e cuidados familiares.",
    realImpact:
      "Políticas públicas de creches ('guarderías') e divisão justa das tarefas domésticas ampliam a autonomia econômica feminina.",
    contrastingConcept:
      "atribuição naturalizada de todo o cuidado doméstico exclusivamente às mulheres",
    distractors: [
      "Segundo o relatório, homens e mulheres dedicam exatamente o mesmo tempo às tarefas domésticas.",
      "A palavra 'guarderías' refere-se a postos policiais instalados em fronteiras regionais.",
      "O texto conclui que o trabalho doméstico não afeta a inserção profissional das mulheres.",
      "O relatório recomenda reduzir creches públicas para incentivar o cuidado exclusivamente individual.",
      "O documento afirma que o trabalho de cuidado no lar recebe remuneração salarial equivalente ao emprego formal.",
      "Dividir tarefas domésticas na família é apontado como obstáculo à igualdade laboral.",
    ],
    keyDetail:
      "'Guarderías' = creches; 'repartir estas tareas' = dividir essas tarefas; 'casi el triple' = quase o triplo.",
  },
  {
    topic: "Tecnologia e educação em espanhol",
    concept: "leitura crítica e acesso desigual à conectividade",
    shortTitle: "Brecha digital e educação pública (Espanhol)",
    passage:
      "Aunque las plataformas educativas digitales ofrecen recursos valiosos, la brecha de conectividad en zonas rurales recuerda que la tecnología por sí sola no garantiza equidad. Sin dispositivos adecuados ni acompañamiento docente, los estudiantes con menos recursos quedan rezagados.",
    definition:
      "limites da tecnologia isolada diante da desigualdade de acesso (brecha digital) e papel insubstituível do professor",
    mechanism:
      "O conectivo 'Aunque' (embora) reconhece o valor dos recursos digitais, mas enfatiza que sem conectividade, equipamentos e mediação docente as desigualdades aumentam.",
    exampleCase:
      "Um artigo educacional examina o uso de plataformas digitais em escolas rurais e periféricas.",
    realImpact:
      "Garantir equidade educacional exige infraestrutura de internet pública e valorização do acompanhamento pedagógico.",
    contrastingConcept:
      "crença de que plataformas digitais substituem professores e resolvem desigualdades sozinhas",
    distractors: [
      "O texto afirma que plataformas digitais eliminam sozinhas todas as desigualdades escolares.",
      "A expressão 'quedan rezagados' significa que os alunos rurais avançam mais rapidamente que os demais.",
      "O autor defende substituir completamente o acompanhamento docente por aulas gravadas.",
      "Segundo o trecho, a conectividade à internet já alcança igualmente todas as áreas rurais.",
      "O conector 'Aunque' nega que recursos educacionais digitais possam ter qualquer utilidade.",
      "O artigo conclui que estudantes de baixa renda dispensam dispositivos adequados para estudar online.",
    ],
    keyDetail:
      "'Aunque' = embora; 'brecha' = desigualdade/abismo; 'quedan rezagados' = ficam para trás.",
  },
  {
    topic: "Saúde pública e campanhas em espanhol",
    concept: "leitura de campanhas preventivas e doação de sangue",
    shortTitle: "Campanha de doação de sangue (Espanhol)",
    passage:
      "Un cartel hospitalario recuerda: «No hace falta ser un superhéroe para salvar vidas; basta con dedicar media hora a donar sangre». La campaña busca derribar mitos sobre el procedimiento y fomentar donaciones voluntarias y frecuentes durante todo el año.",
    definition:
      "desmistificação da doação de sangue como gesto cotidiano, rápido e solidário acessível a pessoas comuns",
    mechanism:
      "Ao contrapor a figura do 'superhéroe' a dedicar apenas meia hora, o cartaz aproxima o ato de doar sangue do cidadão comum e incentiva regularidade anual.",
    exampleCase:
      "Um cartaz de saúde pública busca ampliar estoques de hemocentros fora de situações emergenciais.",
    realImpact:
      "Doações voluntárias e periódicas mantêm estoques estáveis para cirurgias, acidentes e tratamentos hematológicos.",
    contrastingConcept: "doação restrita apenas a grandes catástrofes ou pessoas excepcionais",
    distractors: [
      "O cartaz afirma que doar sangue exige horas de internação e preparo físico extraordinário.",
      "A expressão 'No hace falta' indica que é obrigatório ter experiência médica para doar.",
      "A campanha recomenda doar sangue apenas em datas comemorativas uma vez na vida.",
      "O texto busca alertar sobre perigos graves que tornam a doação de sangue desaconselhável.",
      "A expressão 'derribar mitos' significa criar novas lendas para assustar possíveis doadores.",
      "O cartaz dirige-se exclusivamente a funcionários da área hospitalar.",
    ],
    keyDetail:
      "'No hace falta' = não é preciso; 'basta con' = basta; 'derribar mitos' = derrubar mitos.",
  },
  {
    topic: "Cultura popular e música em espanhol",
    concept: "canção de protesto e memória sul-americana",
    shortTitle: "Música, memória e solidariedade (Espanhol)",
    passage:
      "En distintos países sudamericanos, las canciones populares funcionaron durante décadas como archivo vivo de la memoria colectiva. Cuando la censura cerraba periódicos, una guitarra y unos versos sencillos mantenían despierta la esperanza de justicia y encuentro.",
    definition:
      "papel histórico da canção popular sul-americana como veículo de memória e resistência diante da censura",
    mechanism:
      "O trecho mostra que, diante do silenciamento da imprensa oficial, a música simples e acessível preservou a memória social e o horizonte democrático.",
    exampleCase:
      "O texto evoca a tradição da Nova Canção latino-americana em contextos autoritários.",
    realImpact:
      "A música popular conecta gerações, preserva memórias de lutas por direitos e fortalece a identidade regional.",
    contrastingConcept: "música reduzida exclusivamente a entretenimento desconectado da história",
    distractors: [
      "A censura política conseguiu impedir completamente a circulação de canções populares.",
      "O termo 'periódicos' significa que as músicas eram gravadas apenas em revistas científicas.",
      "Segundo o texto, apenas orquestras sinfônicas complexas preservavam a memória coletiva.",
      "As canções populares citadas tinham como objetivo apoiar o fechamento dos jornais.",
      "O autor afirma que a música perdeu qualquer relação com a memória histórica na América do Sul.",
      "A imagem do violão simboliza o afastamento dos artistas em relação aos problemas sociais.",
    ],
    keyDetail:
      "'Periódicos' = jornais; 'archivo vivo' = registro dinâmico e compartilhado pela coletividade.",
  },
  {
    topic: "Cidades e mobilidade em espanhol",
    concept: "recuperação de espaços públicos para pedestres",
    shortTitle: "Ruas de pedestres e convivência urbana (Espanhol)",
    passage:
      "Al transformar avenidas saturadas de automóviles en paseos peatonales con bancos y sombra, varios centros históricos latinoamericanos vieron crecer el comercio local y el encuentro vecinal. Caminar sin prisa devolvió la plaza a quienes antes solo la cruzaban deprisa.",
    definition:
      "revitalização de centros históricos pela priorização de pedestres, fortalecendo o comércio local e a convivência",
    mechanism:
      "Reduzir a hegemonia dos carros em favor de calçadões arborizados devolve o espaço público ao convívio cotidiano ('encuentro vecinal') e dinamiza pequenas lojas.",
    exampleCase:
      "Cidades latino-americanas convertem vias congestionadas em passeios para pedestres.",
    realImpact:
      "Cidades desenhadas na escala das pessoas aumentam segurança viária, sociabilidade e vitalidade econômica de bairro.",
    contrastingConcept: "alargamento de pistas automotivas que afasta pedestres das praças",
    distractors: [
      "A criação de calçadões de pedestres provocou a falência imediata do comércio local.",
      "A palavra 'peatonales' indica vias reservadas exclusivamente a caminhões de carga pesada.",
      "A expressão 'sin prisa' sugere que os moradores passaram a cruzar o centro correndo.",
      "O texto defende substituir bancos e árvores por novos estacionamentos de automóveis.",
      "A mudança afastou os vizinhos das praças e concentrou o movimento apenas dentro de carros.",
      "Segundo o trecho, centros históricos não se beneficiam da redução do tráfego automotivo.",
    ],
    keyDetail:
      "'Peatonales' = de pedestres; 'vecinal' = de vizinhança/comunitário; 'sin prisa' = sem pressa.",
  },
  {
    topic: "Arte e patrimônio em espanhol",
    concept: "muralismo latino-americano e arte pública",
    shortTitle: "Muralismo e história nas paredes públicas (Espanhol)",
    passage:
      "El muralismo mexicano del siglo XX sacó la pintura de las colecciones privadas para llevarla a escuelas, mercados y edificios públicos. En muros gigantescos, artistas retrataron a campesinos, obreros y pueblos indígenas como verdaderos protagonistas de la historia nacional.",
    definition:
      "democratização da pintura pelo muralismo mexicano ao colocar trabalhadores e povos indígenas como sujeitos históricos",
    mechanism:
      "Ao ocupar paredes de escolas e edifícios públicos, o muralismo rompeu o circuito restrito das coleções privadas e tornou a arte acessível à população.",
    exampleCase:
      "O trecho resume o projeto estético e político de muralistas como Diego Rivera, Siqueiros e Orozco.",
    realImpact:
      "O muralismo influenciou fortemente a arte pública latino-americana e a valorização visual de grupos historicamente marginalizados.",
    contrastingConcept: "pintura de cavalete restrita a salões privados das elites",
    distractors: [
      "O muralismo mexicano restringiu suas obras a galerias privadas fechadas ao público comum.",
      "Nos murais citados, camponeses e indígenas foram excluídos da representação histórica.",
      "A palavra 'obreros' refere-se a mecenas aristocráticos que compravam quadros europeus.",
      "Os muralistas preferiam pequenas miniaturas portáteis em lugar de grandes paredes públicas.",
      "O movimento ocorreu na Europa medieval sem relação com a história mexicana do século XX.",
      "O texto afirma que escolas e mercados recusaram a instalação de murais artísticos.",
    ],
    keyDetail:
      "'Sacó... para llevarla' = tirou (das coleções privadas) para levar (aos espaços públicos); 'campesinos' = camponeses; 'obreros' = operários.",
  },
  {
    topic: "Juventude e leitura em espanhol",
    concept: "clubes de leitura juvenis e redes sociais",
    shortTitle: "Jovens leitores e comunidades literárias (Espanhol)",
    passage:
      "Contra el tópico de que los jóvenes ya no leen, bibliotecas y redes digitales multiplican clubes de lectura donde adolescentes comentan novelas, recomiendan poesía y debaten finales polémicos. Leer dejó de ser un acto solitario para convertirse también en conversación compartida.",
    definition:
      "desconstrução do clichê de que jovens não leem, destacando a dimensão comunitária da leitura contemporânea",
    mechanism:
      "A abertura 'Contra el tópico' (contra o lugar-comum/clichê) mostra que clubes presenciais e digitais transformam a leitura em experiência social compartilhada.",
    exampleCase:
      "Adolescentes organizam debates sobre romances ('novelas') e poesia em bibliotecas e redes.",
    realImpact:
      "O compartilhamento entre pares estimula novos leitores e amplia o repertório crítico juvenil.",
    contrastingConcept:
      "crença estereotipada de que o ambiente digital extinguiu o hábito de leitura",
    distractors: [
      "O texto confirma o clichê de que adolescentes abandonaram completamente a leitura de livros.",
      "A palavra 'novelas' refere-se exclusivamente a telenovelas exibidas na televisão aberta.",
      "Os clubes de leitura impedem que os jovens comentem ou debatam os livros escolhidos.",
      "Segundo o trecho, a leitura contemporânea tornou-se estritamente isolada e silenciosa.",
      "As redes digitais são apontadas como inimigas absolutas das bibliotecas juvenis.",
      "A expressão 'Contra el tópico' significa concordar integralmente com o senso comum.",
    ],
    keyDetail:
      "Falso cognato clássico: 'novela' em espanhol = romance (livro); 'tópico' = clichê/lugar-comum.",
  },
  {
    topic: "Trabalho e solidariedade em espanhol",
    concept: "cooperativismo de recicladores urbanos",
    shortTitle: "Catadores e economia solidária (Espanhol)",
    passage:
      "Durante mucho tiempo, quienes recogían cartón y vidrio en las calles trabajaban sin reconocimiento ni seguridad. Al organizarse en cooperativas, lograron mejorar sus ingresos, acceder a equipos de protección y mostrar que su labor ambiental beneficia a toda la ciudad.",
    definition:
      "valorização social, econômica e ambiental do trabalho de recicladores por meio da organização em cooperativas",
    mechanism:
      "A passagem do trabalho isolado e invisibilizado para cooperativas trouxe melhora de renda ('ingresos'), equipamentos de proteção e reconhecimento do serviço ambiental prestado.",
    exampleCase:
      "Trabalhadores da coleta seletiva na América Latina organizam-se em cooperativas urbanas.",
    realImpact:
      "Reconhecer os catadores como agentes ambientais reduz resíduos em aterros e promove inclusão produtiva digna.",
    contrastingConcept: "invisibilização e precarização individual do trabalho de reciclagem",
    distractors: [
      "A organização em cooperativas reduziu a renda e retirou equipamentos de proteção dos trabalhadores.",
      "A palavra 'ingresos' significa que os recicladores passaram a pagar ingressos para trabalhar.",
      "O texto afirma que a coleta de papelão e vidro não traz benefícios ambientais para a cidade.",
      "Segundo o relato, os catadores sempre contaram com pleno reconhecimento e segurança desde o início.",
      "As cooperativas proibiram o recolhimento de vidro e papelão em áreas urbanas.",
      "O trabalho de reciclagem é descrito como atividade prejudicial à limpeza municipal.",
    ],
    keyDetail:
      "'Ingresos' = renda/ganhos (não 'ingressos' de evento!); 'cartón' = papelão; 'labor' = trabalho.",
  },
  {
    topic: "Esporte e inclusão em espanhol",
    concept: "futebol feminino e conquista de espaços na América Latina",
    shortTitle: "Crescimento do futebol feminino hispânico (Espanhol)",
    passage:
      "Durante décadas, las niñas que querían jugar al fútbol escuchaban que ese deporte no era para ellas. Hoy, estadios llenos y escuelas deportivas mixtas demuestran que el talento siempre estuvo allí; lo que faltaba era abrir las puertas y ofrecer oportunidades reales.",
    definition:
      "superação de barreiras culturais históricas no futebol feminino mediante acesso, investimento e escolas inclusivas",
    mechanism:
      "O trecho sintetiza que a ausência anterior não era falta de talento, mas falta de acesso e oportunidades ('abrir las puertas').",
    exampleCase:
      "O texto celebra estádios cheios e escolinhas esportivas mistas em países latino-americanos.",
    realImpact:
      "Garantir igualdade de acesso desde a infância transforma a cultura esportiva e amplia horizontes profissionais para meninas.",
    contrastingConcept:
      "justificação da exclusão histórica pela suposta falta de interesse feminino",
    distractors: [
      "O texto afirma que o talento feminino para o futebol surgiu apenas nos últimos dois anos.",
      "Segundo o relato, escolas esportivas mistas prejudicaram a presença de meninas no esporte.",
      "Historicamente, meninas sempre receberam apoio irrestrito para jogar futebol em estádios.",
      "O autor defende manter o futebol como modalidade exclusivamente masculina nas escolas.",
      "Os estádios cheios mostram que o futebol feminino continua sem interesse do público.",
      "A frase final indica que faltava talento esportivo, e não oportunidades de acesso.",
    ],
    keyDetail:
      "'El talento siempre estuvo allí; lo que faltaba era abrir las puertas' é a tese central do excerto.",
  },
  {
    topic: "Ciência e cotidiano em espanhol",
    concept: "divulgação científica acessível e combate a boatos",
    shortTitle: "Divulgação científica em linguagem clara (Espanhol)",
    passage:
      "Explicar fenómenos complejos sin tecnicismos innecesarios no significa empobrecer la ciencia, sino acercarla a la ciudadanía. Cuando las personas comprenden cómo funcionan las vacunas o el clima, pueden tomar decisiones informadas y resistir mejor los bulos que circulan en línea.",
    definition:
      "papel democrático da divulgação científica clara para qualificar decisões cidadãs e conter boatos ('bulos')",
    mechanism:
      "A oposição 'no significa empobrecer..., sino acercarla' defende que linguagem acessível democratiza o saber científico sem perder rigor.",
    exampleCase:
      "O texto reflete sobre comunicação pública da ciência em temas como vacinas e clima.",
    realImpact:
      "Cidadãos bem informados resistem melhor à desinformação digital e participam com mais autonomia de debates públicos.",
    contrastingConcept:
      "jargão hermético inacessível como única forma legítima de falar de ciência",
    distractors: [
      "Simplificar a linguagem científica destrói necessariamente o rigor das pesquisas.",
      "A palavra 'bulos' refere-se a artigos científicos revisados por pares em universidades.",
      "O texto afirma que a população não precisa compreender temas como vacinas ou clima.",
      "O uso de jargões herméticos aproxima o público leigo das descobertas científicas.",
      "Segundo o autor, compreender a ciência aumenta a vulnerabilidade aos boatos online.",
      "A divulgação científica destina-se exclusivamente a especialistas da mesma área.",
    ],
    keyDetail:
      "'Bulos' = boatos/fake news; 'acercarla' = aproximá-la; 'sin tecnicismos innecesarios' = sem jargões desnecessários.",
  },
];

const LINGUAGENS_SETTINGS = [
  "Em uma leitura analítica de Linguagens no estilo do ENEM,",
  "Considerando a Matriz de Referência de Linguagens, Códigos e suas Tecnologias,",
  "Ao examinar usos sociais da linguagem e manifestações culturais,",
  "Em uma atividade de interpretação crítica no ensino médio,",
  "Na análise contextualizada de textos, artes e práticas corporais,",
  "Em um estudo interdisciplinar sobre comunicação, cultura e cidadania,",
  "A partir de situações comunicativas e estéticas contemporâneas,",
  "Ao relacionar linguagem, sociedade e produção de sentidos,",
  "Em uma proposta avaliativa voltada à leitura crítica,",
  "No diálogo entre repertório cultural, texto e contexto social,",
];

const LANGUAGE_EXAM_SETTINGS = [
  "Leia o texto acima com atenção.",
  "Considere o excerto apresentado acima.",
  "Com base na leitura do trecho acima,",
  "Analise o texto em língua estrangeira apresentado acima.",
  "A partir das informações presentes no texto acima,",
  "Observe os argumentos e expressões empregados no trecho acima.",
  "Considerando o contexto comunicativo do texto acima,",
  "A leitura atenta do excerto acima permite identificar um ponto central.",
  "Com apoio nas pistas lexicais e discursivas do texto acima,",
  "Relacionando o texto acima ao seu propósito comunicativo,",
];

function buildForeignLanguageDrafts(
  themes: readonly ConceptualTheme[],
  targetCount: number,
  langLabel: "inglês" | "espanhol",
): QuestionDraft[] {
  const frames: readonly ((t: ConceptualTheme, lead: string) => Omit<QuestionDraft, "topic">)[] = [
    (t, lead) => ({
      title: t.shortTitle,
      passage: t.passage!,
      prompt: `${lead} Qual ideia central é sustentada pelo texto em ${langLabel}?`,
      correct: t.mechanism,
      distractors: [t.distractors[0], t.distractors[1], t.distractors[2], t.distractors[3]],
      explanation: [
        `A leitura global do texto em ${langLabel} aponta para ${t.concept}: ${t.definition}.`,
        `${t.keyDetail}`,
      ],
    }),
    (t, lead) => ({
      title: `${t.shortTitle} · propósito do texto`,
      passage: t.passage!,
      prompt: `${lead} Qual é o principal propósito comunicativo desse texto em ${langLabel}?`,
      correct: `${t.definition.charAt(0).toUpperCase()}${t.definition.slice(1)}.`,
      distractors: [t.distractors[1], t.distractors[2], t.distractors[4], t.distractors[5]],
      explanation: [`O objetivo do texto é comunicar: ${t.definition}.`, `${t.mechanism}`],
    }),
    (t, lead) => ({
      title: `${t.shortTitle} · efeito prático`,
      passage: t.passage!,
      prompt: `${lead} De acordo com o trecho apresentado, que consequência ou conclusão se destaca?`,
      correct: t.realImpact,
      distractors: [t.distractors[0], t.distractors[3], t.distractors[4], t.distractors[5]],
      explanation: [
        `O texto destaca como desdobramento principal: ${t.realImpact}`,
        `${t.keyDetail}`,
      ],
    }),
    (t, lead) => ({
      title: `${t.shortTitle} · pista lexical`,
      passage: t.passage!,
      prompt: `${lead} Considerando as escolhas lexicais e conectores usados no trecho, qual leitura está de acordo com o texto?`,
      correct: t.keyDetail,
      distractors: [t.distractors[0], t.distractors[2], t.distractors[3], t.distractors[5]],
      explanation: [
        `${t.keyDetail}`,
        `Essa pista sustenta diretamente o ponto central: ${t.mechanism}`,
      ],
    }),
    (t, lead) => ({
      title: `${t.shortTitle} · inferência crítica`,
      passage: t.passage!,
      prompt: `${lead} Em contraste com ${t.contrastingConcept}, o texto em ${langLabel} evidencia que`,
      correct: t.mechanism,
      distractors: [t.distractors[1], t.distractors[3], t.distractors[4], t.distractors[0]],
      explanation: [
        `O texto contrapõe-se a ${t.contrastingConcept} ao mostrar que ${t.definition}.`,
        `${t.keyDetail}`,
      ],
    }),
  ];

  const totalCombos = themes.length * frames.length * LANGUAGE_EXAM_SETTINGS.length;
  const drafts: QuestionDraft[] = [];
  const used = new Set<string>();
  for (let i = 0; i < totalCombos && drafts.length < targetCount; i += 1) {
    const themeIdx = i % themes.length;
    const rem = Math.floor(i / themes.length);
    const frameIdx = rem % frames.length;
    const leadIdx = Math.floor(rem / frames.length) % LANGUAGE_EXAM_SETTINGS.length;
    const theme = themes[themeIdx]!;
    const frame = frames[frameIdx]!;
    const lead = LANGUAGE_EXAM_SETTINGS[leadIdx]!;
    const built = frame(theme, lead);
    const key = `${built.passage ?? ""}||${built.prompt}`;
    if (!used.has(key)) {
      used.add(key);
      drafts.push({ ...built, topic: theme.topic });
    }
  }
  if (drafts.length !== targetCount) {
    throw new Error(`Combinações insuficientes para ${langLabel}: obtidas ${drafts.length}`);
  }
  return drafts;
}

export function buildLinguagensStyleQuestions(includeExplanations: boolean): Question[] {
  const portugues = finalizeStyleQuestions(
    buildConceptualDrafts(PORTUGUES_THEMES, LINGUAGENS_SETTINGS, STYLE_SUBJECT_QUOTAS["Português"]),
    {
      prefix: "por",
      area: "Linguagens",
      subject: "Português",
      day: 1,
      booklet: "Banco Estilo ENEM · Português",
      seed: 202609,
    },
    includeExplanations,
  );
  const literatura = finalizeStyleQuestions(
    buildConceptualDrafts(
      LITERATURA_THEMES,
      LINGUAGENS_SETTINGS,
      STYLE_SUBJECT_QUOTAS["Literatura"],
    ),
    {
      prefix: "lit",
      area: "Linguagens",
      subject: "Literatura",
      day: 1,
      booklet: "Banco Estilo ENEM · Literatura",
      seed: 202610,
    },
    includeExplanations,
  );
  const artes = finalizeStyleQuestions(
    buildConceptualDrafts(ARTES_THEMES, LINGUAGENS_SETTINGS, STYLE_SUBJECT_QUOTAS["Artes"]),
    {
      prefix: "art",
      area: "Linguagens",
      subject: "Artes",
      day: 1,
      booklet: "Banco Estilo ENEM · Artes",
      seed: 202611,
    },
    includeExplanations,
  );
  const edFisica = finalizeStyleQuestions(
    buildConceptualDrafts(
      ED_FISICA_THEMES,
      LINGUAGENS_SETTINGS,
      STYLE_SUBJECT_QUOTAS["Educação Física"],
    ),
    {
      prefix: "edf",
      area: "Linguagens",
      subject: "Educação Física",
      day: 1,
      booklet: "Banco Estilo ENEM · Educação Física",
      seed: 202612,
    },
    includeExplanations,
  );
  const ingles = finalizeStyleQuestions(
    buildForeignLanguageDrafts(INGLES_THEMES, STYLE_SUBJECT_QUOTAS["Inglês"], "inglês"),
    {
      prefix: "ing",
      area: "Linguagens",
      subject: "Inglês",
      day: 1,
      booklet: "Banco Estilo ENEM · Inglês",
      seed: 202613,
    },
    includeExplanations,
  );
  const espanhol = finalizeStyleQuestions(
    buildForeignLanguageDrafts(ESPANHOL_THEMES, STYLE_SUBJECT_QUOTAS["Espanhol"], "espanhol"),
    {
      prefix: "esp",
      area: "Linguagens",
      subject: "Espanhol",
      day: 1,
      booklet: "Banco Estilo ENEM · Espanhol",
      seed: 202614,
    },
    includeExplanations,
  );
  return [...portugues, ...literatura, ...artes, ...edFisica, ...ingles, ...espanhol];
}

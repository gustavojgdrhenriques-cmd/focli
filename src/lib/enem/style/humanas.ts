import type { Question } from "../catalog";
import {
  buildConceptualDrafts,
  finalizeStyleQuestions,
  STYLE_SUBJECT_QUOTAS,
  type ConceptualTheme,
} from "./helpers";

const HISTORIA_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Brasil Colônia e economia açucareira",
    concept: "sistema de plantation na América Portuguesa",
    shortTitle: "Engenhos coloniais e pacto colonial",
    definition:
      "produção monocultora de exportação em grandes propriedades sustentada pelo trabalho escravizado",
    mechanism:
      "A empresa açucareira articulou latifúndio, monocultura voltada ao mercado europeu e tráfico atlântico de africanos sob o exclusivo comercial metropolitano.",
    exampleCase:
      "Relatos coloniais descrevem o engenho como unidade econômica e social hierarquizada, estruturada entre a casa-grande, a senzala e a moenda.",
    realImpact:
      "A concentração fundiária e a escravidão moldaram desigualdades sociais e raciais de longa duração na formação do Brasil.",
    contrastingConcept: "policultura camponesa voltada exclusivamente ao mercado interno",
    distractors: [
      "A economia açucareira baseou-se em pequenas propriedades familiares com trabalho assalariado livre.",
      "O pacto colonial autorizava o livre comércio direto dos engenhos com qualquer potência europeia.",
      "A produção de açúcar destinava-se prioritariamente ao abastecimento interno das vilas mineradoras.",
      "A Coroa portuguesa proibiu a entrada de africanos escravizados no Nordeste durante o século XVII.",
      "Os engenhos operavam sem hierarquia social, garantindo igualdade jurídica entre senhores e lavradores.",
      "A economia colonial prescindia da navegação atlântica e dos portos europeus.",
    ],
    keyDetail:
      "O tripé do plantation colonial era latifúndio, monocultura exportadora e trabalho escravizado, integrado ao mercantilismo europeu.",
  },
  {
    topic: "Resistência negra e quilombos",
    concept: "formação de quilombos e autonomia comunitária",
    shortTitle: "Quilombos e resistência à escravidão",
    definition:
      "comunidades organizadas por africanos e afrodescendentes em resistência ativa ao regime escravista",
    mechanism:
      "Os quilombos combinavam autodefesa, agricultura diversificada, redes de troca com povoados vizinhos e reelaboração de laços culturais e familiares.",
    exampleCase:
      "Palmares, na Serra da Barriga, reuniu milhares de habitantes por quase um século e resistiu a sucessivas expedições militares coloniais.",
    realImpact:
      "A Constituição de 1988 reconheceu o direito territorial das comunidades remanescentes de quilombos como patrimônio vivo da história brasileira.",
    contrastingConcept:
      "isolamento absoluto sem qualquer contato econômico com a sociedade colonial",
    distractors: [
      "Os quilombos eram aldeamentos oficiais criados pela Coroa para ampliar o tráfico negreiro.",
      "Comunidades quilombolas mantinham-se totalmente isoladas, sem trocas comerciais nem redes de informação.",
      "A resistência negra limitou-se a fugas individuais sem organização política ou agrícola.",
      "A Constituição de 1988 extinguiu o reconhecimento jurídico dos territórios quilombolas.",
      "Palmares foi destruído poucos meses após sua fundação sem oferecer resistência militar.",
      "Os quilombos adotaram a monocultura exportadora de açúcar sob controle metropolitano.",
    ],
    keyDetail:
      "Quilombos foram espaços plurais de resistência, produção autônoma e reconstrução cultural, nunca meros esconderijos passivos.",
  },
  {
    topic: "Mineração e sociedade colonial",
    concept: "urbanização e dinamismo social na região das Minas",
    shortTitle: "Ciclo do ouro e sociedade mineradora",
    definition:
      "deslocamento do eixo econômico colonial para o Centro-Sul com surgimento de vilas, mercado interno e maior mobilidade social relativa",
    mechanism:
      "A exploração aurífera em Minas Gerais impulsionou o comércio de abastecimento (tropeiros e pecuária), o artesanato urbano, a arte barroca e a fiscalização tributária da Coroa.",
    exampleCase:
      "O aumento da cobrança do quinto e a ameaça da derrama agravaram tensões entre elites locais e a administração portuguesa na Inconfidência Mineira.",
    realImpact:
      "A transferência da capital de Salvador para o Rio de Janeiro em 1763 consolidou a integração econômica do Centro-Sul colonial.",
    contrastingConcept: "estagnação urbana e ausência de controle fiscal metropolitano",
    distractors: [
      "A mineração eliminou o trabalho escravizado, substituindo-o integralmente por imigrantes europeus.",
      "A região mineradora caracterizou-se pela ausência de núcleos urbanos e de produção artística.",
      "A Coroa portuguesa isentou o ouro de impostos para estimular a autonomia política de Minas Gerais.",
      "A economia aurífera enfraqueceu o comércio interno entre o Sul pecuarista e o Sudeste.",
      "A capital da colônia foi transferida do Rio de Janeiro para Olinda durante o auge do ouro.",
      "A Inconfidência Mineira defendeu a manutenção integral da derrama e do domínio metropolitano.",
    ],
    keyDetail:
      "A sociedade mineradora manteve a escravidão, mas diferenciou-se pela vida urbana intensa, setores médios livres e rígido fisco régio.",
  },
  {
    topic: "Abolicionismo no Império",
    concept: "leis abolicionistas graduais e mobilização popular",
    shortTitle: "Processo de abolição da escravidão",
    definition:
      "trajetória marcada por pressões internacionais, lutas de escravizados, movimento abolicionista urbano e leis graduais até 1888",
    mechanism:
      "Da Lei Eusébio de Queirós (1850) às leis do Ventre Livre (1871) e dos Sexagenários (1885), o Estado tentou controlar o ritmo da emancipação enquanto fugas coletivas e clubes abolicionistas aceleravam o fim do regime.",
    exampleCase:
      "Jornalistas, advogados como Luiz Gama, jangadeiros no Ceará e os próprios escravizados atuaram decisivamente para tornar a escravidão insustentável antes de 13 de maio de 1888.",
    realImpact:
      "A abolição ocorreu sem reforma agrária nem políticas de inclusão educacional ou salarial para os libertos, perpetuando marginalização socioeconômica.",
    contrastingConcept: "concessão unilateral e exclusiva da família imperial sem lutas sociais",
    distractors: [
      "A abolição resultou exclusivamente de um gesto isolado da monarquia, sem resistência negra.",
      "A Lei Áurea incluiu distribuição imediata de terras e indenização financeira aos ex-escravizados.",
      "A Lei do Ventre Livre garantiu liberdade imediata a todos os adultos escravizados em 1871.",
      "A proibição do tráfico atlântico em 1850 encerrou o comércio interno de escravizados no Brasil.",
      "O movimento abolicionista restringiu-se ao Parlamento, sem participação da imprensa ou das ruas.",
      "A Lei dos Sexagenários beneficiou a maioria dos cativos porque a expectativa de vida superava 80 anos.",
    ],
    keyDetail:
      "A abolição foi conquista histórica de intensa mobilização social e resistência negra, mas sem políticas públicas de reparação e integração.",
  },
  {
    topic: "Primeira República",
    concept: "coronelismo, voto de cabresto e política dos governadores",
    shortTitle: "Poder oligárquico na Primeira República",
    definition:
      "arranjo político baseado no voto aberto controlado por chefes locais e na troca de favores entre governos estaduais e poder federal",
    mechanism:
      "Os coronéis asseguravam votos aos candidatos situacionistas por coerção ou clientelismo, sustentando o predomínio das oligarquias estaduais no Congresso Nacional.",
    exampleCase:
      "Durante eleições da República Velha, a Comissão de Verificação de Poderes frequentemente impedia a posse de deputados oposicionistas eleitos.",
    realImpact:
      "A exclusão política da maioria da população alimentou revoltas urbanas e rurais como Canudos, Contestado, Revolta da Vacina e tenentismo.",
    contrastingConcept: "sufrágio universal secreto com Justiça Eleitoral independente",
    distractors: [
      "A Constituição de 1891 instituiu voto secreto, obrigatório e estendido às mulheres e analfabetos.",
      "O coronelismo fortalecia a fiscalização independente das eleições pela Justiça Eleitoral.",
      "A Política dos Governadores garantiu ampla rotatividade de partidos populares na presidência.",
      "O voto de cabresto impedia a participação de grandes fazendeiros na política municipal.",
      "A Primeira República eliminou a influência das elites cafeeiras na política econômica federal.",
      "A Revolta da Chibata defendeu a manutenção dos castigos corporais na Marinha brasileira.",
    ],
    keyDetail:
      "Na Primeira República (1889–1930), o voto era aberto e restrito (analfabetos e mulheres excluídos), facilitando o controle coronelista.",
  },
  {
    topic: "Era Vargas e Estado Novo",
    concept: "trabalhismo, CLT e propaganda estatal no Estado Novo",
    shortTitle: "Era Vargas: direitos trabalhistas e autoritarismo",
    definition:
      "combinação de centralização política autoritária com regulamentação do trabalho urbano e controle estatal dos sindicatos",
    mechanism:
      "Enquanto o DIP promovia a imagem do governante como protetor dos trabalhadores e censurava opositores, a consolidação da legislação trabalhista (CLT) atrelou sindicatos à estrutura do Estado.",
    exampleCase:
      "Programas de rádio como A Hora do Brasil e grandes desfiles cívicos de 1º de Maio reforçavam o projeto nacionalista e desenvolvimentista varguista.",
    realImpact:
      "A Era Vargas impulsionou a industrialização de base (CSN) e direitos trabalhistas urbanos, mas excluiu trabalhadores rurais e suprimiu liberdades democráticas no Estado Novo.",
    contrastingConcept: "liberalismo clássico sem intervenção estatal na economia",
    distractors: [
      "O Estado Novo garantiu plena liberdade de imprensa, eleições diretas e autonomia sindical.",
      "A CLT estendeu imediatamente todos os direitos trabalhistas aos trabalhadores rurais em 1943.",
      "O Departamento de Imprensa e Propaganda (DIP) tinha como função estimular partidos de oposição.",
      "Vargas rejeitou a industrialização estatal, mantendo o país exclusivamente agroexportador.",
      "A Constituição de 1937 fortaleceu a autonomia legislativa dos estados e extinguiu o Executivo forte.",
      "O trabalhismo varguista proibiu a criação de leis sobre salário mínimo e jornada de oito horas.",
    ],
    keyDetail:
      "O Estado Novo (1937–1945) articulou censura/autoritarismo (DIP, fechamento do Congresso) com direitos trabalhistas urbanos (CLT) e industrialização estatal.",
  },
  {
    topic: "Ditadura Militar no Brasil",
    concept: "repressão política, AI-5 e resistência cultural",
    shortTitle: "Regime militar, censura e direitos humanos",
    definition:
      "período autoritário (1964–1985) marcado por atos institucionais, suspensão de garantias civis e controle estatal dos meios de comunicação",
    mechanism:
      "Com o AI-5 (1968), o Executivo fechou temporariamente o Congresso, cassou mandatos, suspendeu o habeas corpus para crimes políticos e institucionalizou a censura prévia.",
    exampleCase:
      "Compositores, dramaturgos e jornalistas da imprensa alternativa recorreram a metáforas e duplos sentidos para driblar censores e denunciar o autoritarismo.",
    realImpact:
      "A mobilização pela anistia, pelas Diretas Já e pela Constituinte culminou na Constituição Cidadã de 1988.",
    contrastingConcept: "plena vigência do Estado Democrático de Direito",
    distractors: [
      "O AI-5 ampliou o direito ao habeas corpus e restabeleceu eleições diretas para presidente.",
      "Durante o chamado milagre econômico houve drástica redução da desigualdade de renda no país.",
      "A censura prévia garantiu liberdade total a jornais, peças teatrais e festivais de música.",
      "O bipartidarismo oficial (Arena e MDB) permitiu a legalização imediata de todos os partidos políticos.",
      "A campanha das Diretas Já ocorreu antes do golpe de 1964 para aprovar o AI-1.",
      "O regime militar encerrou-se sem qualquer pressão de sindicatos, estudantes ou sociedade civil.",
    ],
    keyDetail:
      "O AI-5 marcou o endurecimento máximo da ditadura; o crescimento do 'milagre econômico' conviveu com arrocho salarial, concentração de renda e dívida externa.",
  },
  {
    topic: "Constituição de 1988 e redemocratização",
    concept: "ampliação da cidadania na Constituição Cidadã",
    shortTitle: "Constituição de 1988 e direitos sociais",
    definition:
      "marco jurídico da redemocratização brasileira que restabeleceu eleições diretas e consagrou direitos civis, políticos, sociais e coletivos",
    mechanism:
      "Elaborada com intensa participação de movimentos sociais, a Carta de 1988 criou o SUS universal, reconheceu terras indígenas e quilombolas e criminalizou o racismo.",
    exampleCase:
      "Pela primeira vez na história constitucional brasileira, o voto foi estendido de forma facultativa aos analfabetos e aos jovens de 16 e 17 anos.",
    realImpact:
      "Embora a efetivação prática ainda enfrente desafios, o texto constitucional fornece base legal para políticas públicas de inclusão e controle democrático.",
    contrastingConcept: "Carta outorgada sem participação parlamentar nem popular",
    distractors: [
      "A Constituição de 1988 foi outorgada pelo Executivo sem Assembleia Constituinte eleita.",
      "O texto constitucional restringiu o atendimento público de saúde apenas a trabalhadores com carteira assinada.",
      "A Carta de 1988 proibiu o voto de pessoas não alfabetizadas em eleições municipais.",
      "O documento eliminou o princípio da separação entre os Poderes Executivo, Legislativo e Judiciário.",
      "As comunidades indígenas perderam o reconhecimento constitucional de suas línguas e territórios.",
      "A Constituição manteve a censura prévia estatal sobre obras artísticas e jornalísticas.",
    ],
    keyDetail:
      "A Constituição de 1988 ampliou a cidadania (SUS, direitos indígenas e quilombolas, voto aos analfabetos, liberdade de expressão e direitos trabalhistas).",
  },
  {
    topic: "Democracia na Antiguidade Clássica",
    concept: "cidadania excludente na democracia ateniense",
    shortTitle: "Democracia direta em Atenas",
    definition:
      "participação política direta dos cidadãos na Assembleia (Eclésia), combinada à exclusão de mulheres, escravizados e estrangeiros",
    mechanism:
      "Na pólis ateniense, cidadãos homens adultos livres nascidos de pais atenienses debatiam e votavam leis diretamente na Ágora sob os princípios da isonomia e isegoria.",
    exampleCase:
      "O trabalho de grande número de pessoas escravizadas liberava tempo para que cidadãos participassem das assembleias e dos tribunais populares.",
    realImpact:
      "Comparar Atenas com as democracias modernas evidencia tanto o ideal de participação cívica quanto a ampliação contemporânea do conceito de cidadania.",
    contrastingConcept: "democracia representativa com sufrágio universal contemporâneo",
    distractors: [
      "A democracia ateniense garantia direito pleno de voto a mulheres, metecos e escravizados.",
      "Os atenienses elegiam partidos políticos nacionais em eleições representativas indiretas.",
      "A escravidão foi abolida em Atenas como pré-requisito para as reformas de Clístenes.",
      "Apenas sacerdotes hereditários podiam discursar nas sessões da Eclésia.",
      "A cidadania ateniense era concedida automaticamente a qualquer comerciante estrangeiro.",
      "A democracia grega eliminou qualquer distinção jurídica entre livres e cativos.",
    ],
    keyDetail:
      "Atenas praticava democracia direta, mas censitariamente/socialmente restrita: excluía mulheres, metecos (estrangeiros) e escravizados.",
  },
  {
    topic: "Iluminismo e Revolução Francesa",
    concept: "crítica ao absolutismo e Declaração dos Direitos do Homem",
    shortTitle: "Iluminismo, razão e soberania popular",
    definition:
      "movimento intelectual do século XVIII que defendeu razão, separação de poderes, tolerância e igualdade jurídica contra privilégios estamentais",
    mechanism:
      "Pensadores como Montesquieu, Voltaire e Rousseau questionaram o direito divino dos reis, inspirando a derrubada do Antigo Regime na Revolução Francesa (1789).",
    exampleCase:
      "A Declaração dos Direitos do Homem e do Cidadão proclamou igualdade perante a lei, embora mulheres como Olympe de Gouges denunciassem sua exclusão política.",
    realImpact:
      "Os ideais iluministas influenciaram independências nas Américas, constituições liberais e debates modernos sobre direitos humanos.",
    contrastingConcept: "sociedade estamental baseada em privilégios de nascimento",
    distractors: [
      "Os iluministas defendiam o direito divino dos monarcas absolutos e a censura religiosa.",
      "A sociedade do Antigo Regime francês baseava-se na igualdade tributária entre os três estados.",
      "Montesquieu propôs concentrar as funções legislativa, executiva e judiciária no rei.",
      "A Declaração de 1789 garantiu imediatamente o voto feminino e a abolição global da escravidão.",
      "O Iluminismo rejeitava a investigação científica em favor da tradição feudal.",
      "A Revolução Francesa fortaleceu os privilégios fiscais da nobreza e do alto clero.",
    ],
    keyDetail:
      "O Iluminismo atacou o absolutismo e os privilégios de nascimento, fundamentando o constitucionalismo moderno e a separação de poderes.",
  },
  {
    topic: "Revolução Industrial",
    concept: "mecanização, tempo fabril e movimento operário",
    shortTitle: "Revolução Industrial e mundo do trabalho",
    definition:
      "transição da manufatura artesanal para a produção fabril mecanizada, transformando a percepção do tempo, a urbanização e as relações de trabalho",
    mechanism:
      "A introdução da máquina a vapor e da divisão rígida de tarefas submeteu trabalhadores a jornadas extensas, disciplina do relógio e separação dos meios de produção.",
    exampleCase:
      "Na Inglaterra dos séculos XVIII e XIX, operários responderam às condições precárias com formas de organização como o ludismo, o cartismo e os sindicatos (trade unions).",
    realImpact:
      "A industrialização acelerou o crescimento urbano e a emissão de combustíveis fósseis, originando também a luta histórica por direitos trabalhistas.",
    contrastingConcept: "ritmo sazonal e autonomia plena das oficinas artesanais medievais",
    distractors: [
      "A mecanização fabril preservou o controle integral do artesão sobre todas as etapas e horários.",
      "O movimento ludista consistia em alianças de industriais para ampliar o número de máquinas.",
      "A Revolução Industrial reduziu imediatamente a jornada para 6 horas diárias e aboliu o trabalho infantil.",
      "A introdução do relógio fabril eliminou a divisão técnica do trabalho nas fábricas têxteis.",
      "A urbanização europeia diminuiu drasticamente com a instalação das primeiras indústrias.",
      "O cartismo defendia o fim do voto secreto e a exclusão operária do Parlamento britânico.",
    ],
    keyDetail:
      "A fábrica impôs o tempo disciplinado do relógio, o trabalho assalariado alienado e o surgimento da classe operária organizada.",
  },
  {
    topic: "Imperialismo e Neocolonialismo",
    concept: "Partilha da África e discurso civilizatório",
    shortTitle: "Imperialismo no século XIX e Conferência de Berlim",
    definition:
      "expansão econômica, militar e territorial das potências industrializadas sobre África e Ásia em busca de matérias-primas e mercados",
    mechanism:
      "Na Conferência de Berlim (1884–1885), potências europeias traçaram fronteiras artificiais na África justificando a dominação com ideologias pseudocientíficas como o darwinismo social.",
    exampleCase:
      "Limites coloniais retilíneos dividiram povos com laços históricos comuns e agruparam etnias rivais sob o mesmo domínio administrativo europeu.",
    realImpact:
      "As rivalidades imperialistas contribuíram para a Primeira Guerra Mundial, e as fronteiras artificiais deixaram conflitos persistentes no pós-descolonização.",
    contrastingConcept: "respeito diplomático à autodeterminação dos povos africanos",
    distractors: [
      "A Conferência de Berlim contou com a liderança dos reinos africanos para respeitar fronteiras étnicas.",
      "O darwinismo social condenava qualquer hierarquia racial e defendia o fim das colônias.",
      "O neocolonialismo do século XIX concentrou-se exclusivamente na conquista da América Latina.",
      "As potências europeias industrializaram plenamente a África para criar concorrentes manufatureiros.",
      "O imperialismo eliminou as tensões diplomáticas entre Alemanha, França e Reino Unido.",
      "A partilha colonial respeitou integralmente as estruturas políticas pré-coloniais africanas.",
    ],
    keyDetail:
      "Motivado pela Segunda Revolução Industrial, o imperialismo uniu interesse econômico (matérias-primas/mercados) e justificativa racista ('missão civilizatória').",
  },
  {
    topic: "Guerra Fria e mundo bipolar",
    concept: "bipolaridade ideológica, corrida espacial e descolonização",
    shortTitle: "Guerra Fria e conflitos periféricos",
    definition:
      "disputa geopolítica, militar e ideológica entre Estados Unidos (bloco capitalista) e União Soviética (bloco socialista) entre 1947 e 1991",
    mechanism:
      "Apesar de evitar confronto nuclear direto entre as duas superpotências, a bipolaridade expressou-se em guerras indiretas (Coreia, Vietnã), propaganda cultural, alianças militares (OTAN e Pacto de Varsóvia) e apoio a ditaduras.",
    exampleCase:
      "Países recém-independentes da Ásia e da África reuniram-se na Conferência de Bandung (1955) propondo o não alinhamento automático aos dois blocos.",
    realImpact:
      "A Guerra Fria moldou golpes militares na América Latina, o desenvolvimento tecnológico (satélites, internet) e a ordem internacional pós-1991.",
    contrastingConcept: "guerra nuclear aberta direta entre Washington e Moscou",
    distractors: [
      "A Guerra Fria caracterizou-se por bombardeios nucleares diretos entre EUA e URSS na Europa.",
      "O Plano Marshall financiou exclusivamente a reconstrução dos países membros do Pacto de Varsóvia.",
      "A Conferência de Bandung determinou a submissão militar da Ásia e da África à OTAN.",
      "A corrida espacial impediu qualquer investimento científico em telecomunicações e satélites.",
      "A América Latina permaneceu totalmente imune às influências geopolíticas da Guerra Fria.",
      "A queda do Muro de Berlim em 1989 fortaleceu a manutenção do bloco soviético na Europa Oriental.",
    ],
    keyDetail:
      "A Guerra Fria combinou dissuasão nuclear direta com guerras periféricas, disputas culturais/tecnológicas e pressão sobre países do Terceiro Mundo.",
  },
  {
    topic: "Patrimônio cultural e memória",
    concept: "patrimônio material e patrimônio imaterial",
    shortTitle: "Preservação do patrimônio cultural brasileiro",
    definition:
      "reconhecimento de bens tangíveis (edifícios, sítios) e práticas vivas (saberes, celebrações, modos de fazer) como referências identitárias",
    mechanism:
      "No Brasil, o IPHAN protege bens materiais por meio do tombamento e bens imateriais (como a roda de capoeira, o frevo e o Círio de Nazaré) por meio do registro e de planos de salvaguarda.",
    exampleCase:
      "O registro do ofício das baianas de acarajé valoriza saberes culinários, religiosos e comunitários transmitidos entre gerações.",
    realImpact:
      "Ampliar o patrimônio além de palácios e igrejas europeias reconhece a pluralidade indígena, afro-brasileira e popular na memória nacional.",
    contrastingConcept: "preservação restrita apenas a monumentos arquitetônicos das elites",
    distractors: [
      "O patrimônio imaterial protege exclusivamente edifícios de pedra, pontes e estátuas públicas.",
      "O tombamento é o instrumento usado para congelar danças e festas impedindo qualquer mudança.",
      "Apenas obras de origem europeia podem receber reconhecimento oficial do IPHAN.",
      "O registro de bem imaterial transfere automaticamente a propriedade privada de receitas ao Estado.",
      "Festas populares e saberes orais não integram a noção constitucional de patrimônio cultural.",
      "A preservação patrimonial visa uniformizar todas as culturas regionais em um único padrão.",
    ],
    keyDetail:
      "Tombamento protege bens materiais; Registro e salvaguarda reconhecem bens imateriais vivos (saberes, formas de expressão, celebrações e lugares).",
  },
  {
    topic: "Colonização espanhola e povos indígenas",
    concept: "mita, encomienda e resistência indígena na América",
    shortTitle: "Trabalho compulsório e povos originários",
    definition:
      "apropriação colonial de instituições indígenas e imposição de tributos e trabalho forçado sob a administração espanhola",
    mechanism:
      "Na região andina, os espanhóis adaptaram a antiga mita incaica em trabalho compulsório nas minas de prata de Potosí, enquanto a encomienda subordinava comunidades indígenas à catequese e ao tributo.",
    exampleCase:
      "Crônicas do século XVI e registros demográficos revelam drástica queda populacional indígena devido a epidemias trazidas da Europa, guerras e superexploração nas minas.",
    realImpact:
      "A resistência cultural, linguística e comunitária dos povos originários manteve vivas línguas como o quíchua, o guarani e o aimará até a atualidade.",
    contrastingConcept: "aliança comercial igualitária sem dominação colonial",
    distractors: [
      "A mita colonial era um sistema de trabalho voluntário altamente remunerado criado pelos espanhóis.",
      "O encontro colonial provocou aumento imediato da população indígena no século XVI.",
      "Os povos pré-colombianos desconheciam agricultura, arquitetura urbana e organização estatal.",
      "A encomienda garantiu autonomia política total e propriedade definitiva das minas aos indígenas.",
      "As doenças europeias não causaram impacto demográfico significativo na América colonial.",
      "A colonização espanhola eliminou completamente as línguas indígenas do continente americano.",
    ],
    keyDetail:
      "Os espanhóis ressignificaram a mita (trabalho compulsório rotativo nas minas) e instituíram a encomienda; epidemias e exploração dizimaram milhões.",
  },
];

const GEOGRAFIA_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Urbanização brasileira",
    concept: "metropolização acelerada e macrocefalia urbana",
    shortTitle: "Urbanização acelerada e desigualdade urbana",
    definition:
      "rápida concentração populacional nas cidades brasileiras na segunda metade do século XX sem infraestrutura proporcional",
    mechanism:
      "A industrialização concentrada no Sudeste e a mecanização do campo aceleraram o êxodo rural, gerando periferização, déficit habitacional e sobrecarga no transporte público.",
    exampleCase:
      "Entre 1950 e 1980, o Brasil passou de país majoritariamente rural para urbano, com intensa expansão de loteamentos periféricos autoconstruídos.",
    realImpact:
      "O planejamento urbano contemporâneo busca integrar habitação social, saneamento básico e mobilidade coletiva para reduzir a segregação socioespacial.",
    contrastingConcept: "urbanização lenta e equilibrada iniciada no século XVIII",
    distractors: [
      "A urbanização brasileira ocorreu lentamente ao longo de três séculos com pleno saneamento prévio.",
      "O êxodo rural brasileiro foi causado pela abundância de terras distribuídas aos pequenos lavradores.",
      "A periferização urbana eliminou o déficit habitacional nas regiões metropolitanas.",
      "A maior parte da população brasileira ainda reside hoje em áreas estritamente rurais.",
      "A desconcentração industrial recente esvaziou completamente as metrópoles do Sudeste.",
      "A gentrificação reduz o valor dos imóveis centrais para fixar moradores de baixa renda.",
    ],
    keyDetail:
      "A urbanização brasileira foi tardia, rápida e concentrada, marcada por forte êxodo rural e desigualdade no acesso à infraestrutura.",
  },
  {
    topic: "Segregação socioespacial e gentrificação",
    concept: "gentrificação em áreas centrais revitalizadas",
    shortTitle: "Gentrificação e valorização imobiliária",
    definition:
      "processo de requalificação urbana que eleva aluguéis e custo de vida, substituindo moradores tradicionais de menor renda",
    mechanism:
      "Investimentos públicos e privados em bairros históricos ou centrais valorizam o solo urbano e atraem camadas de maior poder aquisitivo, expulsando indiretamente a população original.",
    exampleCase:
      "Após a reforma de galpões portuários e a chegada de empreendimentos de alto padrão, antigos moradores e pequenos comércios deixaram o bairro por não suportar o novo aluguel.",
    realImpact:
      "Sem instrumentos como zonas especiais de interesse social (ZEIS), projetos de revitalização ampliam o deslocamento diário (migração pendular) dos trabalhadores.",
    contrastingConcept: "permanência garantida da população de baixa renda com aluguel social",
    distractors: [
      "A gentrificação consiste na queda dos preços imobiliários para ampliar moradias populares no centro.",
      "O processo reduz o tempo de deslocamento dos trabalhadores de baixa renda até o emprego.",
      "A segregação socioespacial ocorre apenas por escolha cultural, sem relação com a renda.",
      "A especulação imobiliária estimula a ocupação imediata de terrenos vazios por habitação social.",
      "Revitalizações urbanas sempre eliminam a periferização sem necessidade de políticas públicas.",
      "Condomínios fechados periféricos eliminam a fragmentação do espaço urbano.",
    ],
    keyDetail:
      "Gentrificação = enobrecimento/valorização imobiliária de área urbana que provoca expulsão econômica dos antigos moradores.",
  },
  {
    topic: "Demografia e Censo",
    concept: "transição demográfica e envelhecimento populacional",
    shortTitle: "Envelhecimento da população brasileira",
    definition:
      "queda acentuada da taxa de fecundidade combinada ao aumento da expectativa de vida, estreitando a base e alargando o topo da pirâmide etária",
    mechanism:
      "Urbanização, acesso a métodos contraceptivos, maior escolarização feminina e avanços sanitários reduziram o número médio de filhos por mulher abaixo da taxa de reposição.",
    exampleCase:
      "Dados recentes do IBGE mostram crescimento acelerado da proporção de pessoas com 65 anos ou mais e redução da parcela de crianças e adolescentes.",
    realImpact:
      "O novo perfil etário exige adaptação do sistema previdenciário, da atenção geriátrica no SUS e da acessibilidade urbana.",
    contrastingConcept: "explosão demográfica com natalidade crescente",
    distractors: [
      "A pirâmide etária brasileira atual apresenta base cada vez mais larga devido à alta fecundidade.",
      "O envelhecimento populacional resulta do aumento da taxa de mortalidade infantil nas cidades.",
      "O bônus demográfico dura indefinidamente, independentemente da queda na proporção de jovens.",
      "A taxa de fecundidade no Brasil hoje supera seis filhos por mulher em média.",
      "O aumento da expectativa de vida reduz a demanda por serviços públicos de saúde para idosos.",
      "A transição demográfica ocorre apenas em países europeus, sem reflexos na América Latina.",
    ],
    keyDetail:
      "A pirâmide etária brasileira está em transição: base mais estreita (menor fecundidade) e topo mais largo (maior longevidade).",
  },
  {
    topic: "Questão agrária e estrutura fundiária",
    concept: "concentração fundiária e modernização conservadora",
    shortTitle: "Estrutura fundiária e campo brasileiro",
    definition:
      "incorporação de tecnologias modernas e mecanização no campo sem desconcentrar historicamente a propriedade da terra",
    mechanism:
      "O crédito agrícola e a Revolução Verde elevaram a produtividade de commodities exportáveis em grandes propriedades, enquanto a agricultura familiar responde por grande parte dos alimentos do mercado interno.",
    exampleCase:
      "Pequenas propriedades que ocupam fração menor da área agrícola total abastecem parcela expressiva do consumo doméstico de feijão, mandioca e hortaliças.",
    realImpact:
      "A concentração fundiária associa-se a conflitos no campo, pressão sobre biomas e migração de pequenos produtores sem acesso a assistência técnica.",
    contrastingConcept: "reforma agrária ampla prévia à mecanização agrícola",
    distractors: [
      "A modernização agrícola no Brasil eliminou a concentração fundiária desde a década de 1970.",
      "A agricultura familiar produz exclusivamente commodities para exportação em grandes latifúndios.",
      "A mecanização do campo ampliou fortemente o emprego braçal permanente nas lavouras de soja.",
      "Pequenas propriedades rurais não têm relevância para o abastecimento alimentar interno brasileiro.",
      "A Revolução Verde reduziu o uso de sementes selecionadas, fertilizantes químicos e irrigação.",
      "A fronteira agrícola amazônica expande-se sem impacto sobre o desmatamento nem terras indígenas.",
    ],
    keyDetail:
      "Modernização conservadora = avanço técnico-produtivo mantendo a alta concentração de terras; agricultura familiar é vital para a segurança alimentar interna.",
  },
  {
    topic: "Climatologia urbana",
    concept: "ilhas de calor e inversão térmica nas metrópoles",
    shortTitle: "Ilhas de calor e adaptação climática",
    definition:
      "elevação das temperaturas médias nas áreas centrais impermeabilizadas em comparação às áreas vegetadas periféricas",
    mechanism:
      "Asfalto, concreto, baixa arborização e emissão de calor por veículos e edifícios retêm energia térmica, agravando desconforto térmico e tempestades convectivas.",
    exampleCase:
      "Cidades brasileiras implantam parques lineares, pavimentos permeáveis e corredores verdes para amenizar ondas de calor e reduzir alagamentos.",
    realImpact:
      "Soluções baseadas na natureza melhoram simultaneamente o microclima urbano e a infiltração da água da chuva no solo.",
    contrastingConcept: "resfriamento causado pela substituição de parques por asfalto",
    distractors: [
      "A pavimentação asfáltica contínua reduz a temperatura urbana por refletir toda a luz solar.",
      "A inversão térmica ocorre quando o ar frio sobe rapidamente e dispersa todos os poluentes.",
      "Áreas altamente verticalizadas e sem vegetação apresentam sempre temperaturas mais amenas.",
      "Canalizar e concretar margens de rios aumenta a infiltração natural das águas pluviais.",
      "As ilhas de calor são causadas exclusivamente pela aproximação da Terra ao Sol no inverno.",
      "A arborização urbana eleva a temperatura superficial do solo ao impedir a evapotranspiração.",
    ],
    keyDetail:
      "Ilha de calor: centro impermeabilizado mais quente que a periferia arborizada; inversão térmica: camada de ar frio presa próxima ao solo concentra poluentes.",
  },
  {
    topic: "Climas do Brasil e rios voadores",
    concept: "umidade amazônica e dinâmica climática sul-americana",
    shortTitle: "Evapotranspiração amazônica e regime de chuvas",
    definition:
      "transporte de grandes massas de vapor d'água da Amazônia para o Centro-Oeste, Sudeste e Sul do Brasil",
    mechanism:
      "A floresta amazônica bombeia água do solo para a atmosfera por evapotranspiração; bloqueados pela Cordilheira dos Andes, esses fluxos úmidos alimentam chuvas em outras regiões brasileiras.",
    exampleCase:
      "Pesquisas climatológicas alertam que o desmatamento extensivo na Amazônia pode alterar o regime de chuvas que sustenta reservatórios hidrelétricos e lavouras do Centro-Sul.",
    realImpact:
      "A conservação florestal amazônica é estratégica não apenas para a biodiversidade local, mas para a segurança hídrica, agrícola e energética nacional.",
    contrastingConcept: "isolamento climático completo entre os biomas brasileiros",
    distractors: [
      "A Cordilheira dos Andes facilita a passagem direta da umidade amazônica para o Oceano Pacífico.",
      "O desmatamento da Amazônia aumenta a evapotranspiração e intensifica as chuvas no Sudeste.",
      "Os rios voadores são cursos d'água subterrâneos que ligam a Amazônia ao Aquífero Guarani.",
      "A massa Equatorial Continental (mEc) é naturalmente fria e extremamente seca durante o verão.",
      "O clima do Centro-Oeste independe das massas de ar úmidas provenientes da região Norte.",
      "A substituição da floresta por pastagens mantém inalterado o volume de vapor liberado ao ar.",
    ],
    keyDetail:
      "A Amazônia funciona como bomba biótica de umidade ('rios voadores'), redirecionada pelos Andes para o Centro-Sul do Brasil.",
  },
  {
    topic: "Matriz energética",
    concept: "matriz elétrica brasileira e fontes renováveis intermitentes",
    shortTitle: "Energia renovável e transição energética",
    definition:
      "predomínio de hidrelétricas na geração elétrica do Brasil, complementado pela expansão recente das energias eólica e solar",
    mechanism:
      "Embora a energia elétrica brasileira seja majoritariamente renovável, períodos de estiagem exigem diversificação com fontes eólica (forte no Nordeste) e solar, além de sistemas de armazenamento e transmissão integrada.",
    exampleCase:
      "Parques eólicos no litoral e no semiárido nordestino passaram a fornecer parcela crescente da eletricidade conectada ao Sistema Interligado Nacional.",
    realImpact:
      "A diversificação renovável reduz o acionamento caro e poluente de termelétricas fósseis durante crises hídricas.",
    contrastingConcept: "dependência exclusiva de carvão mineral na matriz elétrica brasileira",
    distractors: [
      "Mais de 80% da eletricidade gerada no Brasil provém de usinas nucleares e carvão mineral.",
      "A energia eólica e a solar dispensam totalmente redes de transmissão e gestão de intermitência.",
      "As usinas hidrelétricas não provocam nenhum impacto socioambiental no alagamento de áreas.",
      "O Nordeste brasileiro apresenta baixo potencial solar e eólico devido à latitude tropical.",
      "Acionar termelétricas a óleo diesel reduz simultaneamente a tarifa de energia e as emissões de CO₂.",
      "A matriz energética total (incluindo transportes) no Brasil é 100% livre de derivados de petróleo.",
    ],
    keyDetail:
      "Atenção à distinção clássica do ENEM: matriz ELÉTRICA brasileira é majoritariamente renovável (hidro/eólica/solar); matriz ENERGÉTICA total ainda usa muito petróleo nos transportes.",
  },
  {
    topic: "Cartografia e projeções",
    concept: "projeções cartográficas e distorções espaciais",
    shortTitle: "Projeções de Mercator, Peters e poder dos mapas",
    definition:
      "técnicas matemáticas para representar a superfície curva da Terra no plano, sempre implicando escolhas e distorções",
    mechanism:
      "A projeção de Mercator (conforme) preserva ângulos e formas, mas amplia exageradamente áreas de altas latitudes; a de Peters (equivalente) preserva proporções de área, mas alonga os continentes.",
    exampleCase:
      "Enquanto Mercator serviu à navegação europeia e enfatizou visualmente o Hemisfério Norte, Peters destacou a dimensão territorial real da África e da América Latina.",
    realImpact:
      "Todo mapa envolve seleções técnicas e políticas; não existe representação cartográfica plana simultaneamente livre de distorções de forma, área e distância.",
    contrastingConcept: "representação plana perfeitamente fiel sem qualquer deformação",
    distractors: [
      "A projeção de Mercator representa fielmente o tamanho proporcional real de todos os continentes.",
      "A projeção de Peters preserva as formas exatas dos países sem deformar ângulos nem contornos.",
      "Um mapa-múndi plano moderno consegue eliminar simultaneamente distorções de forma e de área.",
      "Os mapas são documentos puramente neutros que nunca refletem escolhas políticas ou históricas.",
      "Na projeção cilíndrica conforme de Mercator, a Groenlândia aparece muito menor que a África.",
      "Projeções azimutais são usadas exclusivamente para ocultar as regiões polares.",
    ],
    keyDetail:
      "Mercator = conforme (preserva formas/ângulos, distorce áreas nos polos); Peters = equivalente (preserva áreas, distorce formas).",
  },
  {
    topic: "Globalização e redes técnicas",
    concept: "globalização desigual e Divisão Internacional do Trabalho",
    shortTitle: "Globalização, cadeias produtivas e Milton Santos",
    definition:
      "integração acelerada de fluxos financeiros, informacionais e produtivos acompanhada de seletividade espacial e desigualdades",
    mechanism:
      "Empresas transnacionais fragmentam a produção em escala global: concentram pesquisa, patentes e gestão em centros desenvolvidos e deslocam montagem para locais com menores custos trabalhistas e fiscais.",
    exampleCase:
      "Um smartphone projetado na Califórnia reúne semicondutores de Taiwan, minérios da América do Sul e da África e montagem final na Ásia antes de circular mundialmente.",
    realImpact:
      "Como apontou Milton Santos, a globalização amplia a conectividade técnica, mas distribui desigualmente o acesso a redes, renda e tecnologia.",
    contrastingConcept: "homogeneização plena de salários e infraestrutura entre todos os países",
    distractors: [
      "A globalização eliminou as desigualdades tecnológicas e salariais entre países centrais e periféricos.",
      "Na nova DIT, países emergentes detêm monopólio exclusivo das patentes de alta tecnologia.",
      "A fragmentação produtiva reduziu o papel do transporte marítimo de contêineres e das telecomunicações.",
      "Empresas transnacionais instalam todas as etapas produtivas exclusivamente em seu país de origem.",
      "O espaço geográfico tornou-se irrelevante para decisões de localização industrial na globalização.",
      "Os fluxos financeiros globais circulam hoje mais lentamente que o transporte de mercadorias.",
    ],
    keyDetail:
      "A globalização intensifica fluxos de capital, informação e mercadorias de forma seletiva, aprofundando especializações na DIT.",
  },
  {
    topic: "Geopolítica e organismos internacionais",
    concept: "assimetria no Conselho de Segurança da ONU",
    shortTitle: "Geopolítica e multilateralismo na ONU",
    definition:
      "estrutura decisória da ONU criada em 1945 em que cinco potências permanentes detêm poder de veto sobre resoluções vinculantes",
    mechanism:
      "EUA, Rússia, China, França e Reino Unido refletem o equilíbrio de poder do pós-Segunda Guerra e podem barrar sozinhos decisões do Conselho de Segurança.",
    exampleCase:
      "Países emergentes como Brasil e Índia defendem a reforma do Conselho de Segurança para torná-lo mais representativo da geopolítica multipolar do século XXI.",
    realImpact:
      "O uso recorrente do veto dificulta respostas multilaterais rápidas em crises humanitárias e conflitos armados regionais.",
    contrastingConcept: "igualdade absoluta de poder decisório entre todos os países membros",
    distractors: [
      "Todos os países membros da Assembleia Geral possuem poder de veto no Conselho de Segurança.",
      "O Conselho de Segurança da ONU tem assento permanente reservado a países da América Latina e África.",
      "A estrutura atual do Conselho foi criada após a queda do Muro de Berlim em 1991.",
      "Resoluções do Conselho de Segurança não podem ser bloqueadas por nenhum país isoladamente.",
      "A ONU possui governo mundial soberano acima das constituições de todos os Estados.",
      "O multilateralismo fortalece-se quando decisões globais ignoram tratados internacionais.",
    ],
    keyDetail:
      "Os 5 membros permanentes com veto (EUA, Rússia, China, França, Reino Unido) expressam a ordem geopolítica de 1945, alvo de debates por reforma.",
  },
  {
    topic: "Migrações e refúgio",
    concept: "migrações forçadas, refúgio e xenofobia",
    shortTitle: "Refúgio humanitário e deslocamentos contemporâneos",
    definition:
      "deslocamento involuntário de populações em razão de guerras, perseguições políticas, crises econômicas graves ou eventos climáticos extremos",
    mechanism:
      "Diferentemente da migração econômica voluntária, refugiados buscam proteção internacional assegurada por convenções humanitárias devido a risco fundado à vida ou liberdade.",
    exampleCase:
      "No século XXI, o Brasil consolidou-se como destino de migrantes e refugiados latino-americanos, caribenhos e africanos, demandando políticas de acolhimento e documentação.",
    realImpact:
      "O endurecimento de fronteiras e discursos xenófobos colidem com a necessidade demográfica de mão de obra em países envelhecidos e com o direito internacional humanitário.",
    contrastingConcept: "turismo temporário de lazer sem mudança de residência",
    distractors: [
      "A condição de refugiado aplica-se exclusivamente a executivos transferidos por multinacionais.",
      "Muros fronteiriços eliminaram completamente os fluxos migratórios forçados no século XXI.",
      "Mudanças climáticas extremas não exercem influência sobre deslocamentos populacionais.",
      "O direito internacional permite devolver refugiados a zonas de guerra sem avaliação de risco.",
      "Países desenvolvidos com população envelhecida não se beneficiam da inserção produtiva de imigrantes.",
      "As migrações internas brasileiras hoje ocorrem exclusivamente do Sudeste para a zona rural.",
    ],
    keyDetail:
      "Refúgio é migração forçada protegida pelo direito internacional; além de conflitos armados, emergem hoje os deslocados climáticos.",
  },
  {
    topic: "Solos, erosão e bacias hidrográficas",
    concept: "conservação do solo e mata ciliar",
    shortTitle: "Erosão, assoreamento e mata ciliar",
    definition:
      "proteção das margens dos rios pela vegetação nativa, contendo o escoamento superficial e o carreamento de sedimentos",
    mechanism:
      "A retirada da mata ciliar expõe o solo ao impacto direto da chuva, acelerando a erosão laminar, a formação de voçorocas e o assoreamento do leito fluvial.",
    exampleCase:
      "Em encostas agrícolas, o plantio em curvas de nível e o terraceamento diminuem a velocidade da enxurrada e preservam a camada fértil do solo.",
    realImpact:
      "Rios assoreados perdem profundidade e capacidade de vazão, aumentando a frequência de enchentes e prejudicando a navegação e a geração hidrelétrica.",
    contrastingConcept: "aração morro abaixo sem cobertura vegetal protetora",
    distractors: [
      "Retirar a mata ciliar evita o assoreamento ao deixar as margens do rio livres de raízes.",
      "Plantar em linhas retas no sentido do declive reduz a velocidade de escoamento da água.",
      "O assoreamento aumenta a profundidade dos rios e elimina o risco de transbordamentos.",
      "A lixiviação enriquece a camada superficial do solo ao fixar nutrientes pela enxurrada.",
      "Queimadas recorrentes aumentam a matéria orgânica e a infiltração hídrica no solo.",
      "Solos expostos sem cobertura vegetal sofrem menos erosão durante chuvas torrenciais.",
    ],
    keyDetail:
      "Mata ciliar + curvas de nível + cobertura vegetal = menor erosão, maior infiltração e proteção contra o assoreamento dos rios.",
  },
  {
    topic: "Industrialização brasileira",
    concept: "substituição de importações e desconcentração industrial",
    shortTitle: "Indústria brasileira: concentração e interiorização",
    definition:
      "industrialização tardia concentrada inicialmente no eixo Rio–São Paulo seguida de redistribuição parcial para o interior e outras regiões",
    mechanism:
      "A partir do final do século XX, custos elevados de terreno, congestionamentos e incentivos fiscais (guerra fiscal) levaram fábricas a se deslocar para cidades médias e novos polos regionais.",
    exampleCase:
      "Montadoras, indústrias de calçados e polos tecnológicos instalaram unidades no interior paulista, Sul, Minas Gerais e Nordeste, mantendo porém centros financeiros em São Paulo.",
    realImpact:
      "A desconcentração espacial diversificou economias regionais, mas manteve a concentração do comando financeiro e tecnológico nas metrópoles globais.",
    contrastingConcept: "desindustrialização total seguida de retorno exclusivo ao extrativismo",
    distractors: [
      "A industrialização brasileira começou simultaneamente à Primeira Revolução Industrial inglesa.",
      "A desconcentração industrial retirou de São Paulo o comando financeiro e corporativo do país.",
      "A substituição de importações baseou-se na eliminação total de tarifas alfandegárias para importados.",
      "A guerra fiscal entre estados consiste em elevar impostos locais para afastar novas fábricas.",
      "O modelo industrial de Juscelino Kubitschek priorizou o transporte ferroviário em detrimento das rodovias.",
      "A Zona Franca de Manaus foi criada para impedir a instalação de indústrias eletrônicas no Norte.",
    ],
    keyDetail:
      "A desconcentração industrial levou unidades fabris a novos polos (incentivos fiscais e menores custos), preservando o comando financeiro nas metrópoles.",
  },
  {
    topic: "Tectônica e relevo",
    concept: "estabilidade tectônica relativa e agentes externos no Brasil",
    shortTitle: "Relevo brasileiro e intemperismo",
    definition:
      "predomínio de estruturas geológicas antigas (escudos cristalinos e bacias sedimentares) intensamente modeladas pelo intemperismo e erosão",
    mechanism:
      "Por situar-se no centro da Placa Sul-Americana, o território brasileiro não possui dobramentos modernos nem vulcanismo ativo, sendo seu relevo suavizado por chuvas e rios ao longo de milhões de anos.",
    exampleCase:
      "Diferentemente da Cordilheira dos Andes, localizada na borda convergente entre as placas de Nazca e Sul-Americana, o relevo brasileiro caracteriza-se por planaltos, depressões e planícies modestas.",
    realImpact:
      "Os escudos cristalinos brasileiros concentram grandes reservas de minerais metálicos (como ferro), enquanto bacias sedimentares abrigam petróleo e aquíferos.",
    contrastingConcept: "formação recente de grandes cadeias montanhosas por choque de placas",
    distractors: [
      "O Brasil apresenta frequentes terremotos de grande magnitude por situar-se em falha convergente.",
      "A Cordilheira dos Andes originou-se pela erosão pluvial em uma bacia sedimentar estável.",
      "O território brasileiro possui extensos dobramentos modernos com vulcões ativos no Planalto Central.",
      "Bacias sedimentares são as únicas formações onde se encontram reservas de minério de ferro.",
      "O intemperismo químico é insignificante em climas tropicais quentes e úmidos.",
      "As placas tectônicas permanecem imóveis desde a formação da crosta terrestre.",
    ],
    keyDetail:
      "Brasil no interior da placa = relevo antigo e desgastado (planaltos, depressões, planícies); bordas convergentes (Andes) = dobramentos modernos, sismos e vulcanismo.",
  },
  {
    topic: "Redes técnicas e território",
    concept: "acesso desigual à infraestrutura de transporte e dados",
    shortTitle: "Infraestrutura logística e integração territorial",
    definition:
      "conjunto de rodovias, ferrovias, portos e cabos digitais que organizam a circulação de mercadorias, pessoas e informações",
    mechanism:
      "No Brasil, a forte dependência do modal rodoviário para longas distâncias encarece o frete de cargas pesadas em comparação a ferrovias e hidrovias.",
    exampleCase:
      "O escoamento de grãos do Centro-Oeste até portos litorâneos combina rodovias, ferrovias e terminais hidroviários do chamado Arco Norte.",
    realImpact:
      "A intermodalidade logística reduz custos produtivos, emissões de carbono por tonelada transportada e gargalos regionais.",
    contrastingConcept: "uso exclusivo de transporte aéreo para commodities agrícolas",
    distractors: [
      "O modal rodoviário é o mais econômico e menos poluente para transportar minérios por 2.000 km.",
      "A matriz de transportes brasileira utiliza predominantemente ferrovias e hidrovias para cargas.",
      "O transporte hidroviário apresenta o maior custo por tonelada transportada entre todos os modais.",
      "Redes digitais de banda larga distribuem-se de maneira perfeitamente homogênea em todas as áreas rurais.",
      "A intermodalidade consiste em proibir a integração entre ferrovias e portos marítimos.",
      "O escoamento pelo Arco Norte elimina o uso dos rios amazônicos no transporte de grãos.",
    ],
    keyDetail:
      "Rodovias são flexíveis para curtas distâncias; ferrovias e hidrovias são muito mais eficientes para cargas pesadas em longos percursos.",
  },
];

const FILOSOFIA_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Filosofia Antiga: Sócrates",
    concept: "maiêutica e ironia socrática",
    shortTitle: "Método socrático e autoconhecimento",
    definition:
      "investigação dialógica que questiona certezas aparentes para conduzir o interlocutor ao exame crítico da própria razão",
    mechanism:
      "Pela ironia, Sócrates evidencia as contradições de opiniões infundadas; pela maiêutica, ajuda o interlocutor a formular conceitos universais por esforço próprio.",
    exampleCase:
      "Nas ruas de Atenas, Sócrates interrogava cidadãos que se julgavam sábios sobre o que seria a justiça ou a coragem, revelando a fragilidade do senso comum.",
    realImpact:
      "A postura socrática ('só sei que nada sei') inaugura o valor filosófico da pergunta crítica e da ética fundada na razão.",
    contrastingConcept:
      "retórica sofística voltada apenas à persuasão sem compromisso com a verdade",
    distractors: [
      "A maiêutica consistia em ditar dogmas prontos que os discípulos deviam memorizar sem questionar.",
      "Sócrates cobrava altas quantias para ensinar técnicas de manipulação retórica nos tribunais.",
      "A ironia socrática tinha por objetivo confirmar que toda opinião do senso comum é verdadeira.",
      "Para Sócrates, o conhecimento verdadeiro dispensa o diálogo e o exame de si mesmo.",
      "O método socrático substituía a investigação racional pela obediência cega aos mitos tradicionais.",
      "Sócrates propôs que a justiça equivale exclusivamente à vontade do governante mais forte.",
    ],
    keyDetail:
      "Ironia = desmontar falsas certezas; Maiêutica = 'dar à luz' o conceito mediante diálogo racional.",
  },
  {
    topic: "Filosofia Antiga: Platão",
    concept: "Alegoria da Caverna e dualismo platônico",
    shortTitle: "Platão: mundo sensível e inteligível",
    definition:
      "distinção entre o mundo sensível (mutável e enganoso, captado pelos sentidos) e o mundo inteligível das Ideias eternas",
    mechanism:
      "Na Alegoria da Caverna, os prisioneiros tomam sombras projetadas pela realidade total; a filosofia representa a subida árdua até a luz do conhecimento racional (episteme).",
    exampleCase:
      "Quando o prisioneiro liberto retorna à caverna para compartilhar o que descobriu, enfrenta resistência dos demais, habituados às aparências imediatas.",
    realImpact:
      "A metáfora platônica segue mobilizada para debater alienação, manipulação midiática e o papel emancipador da educação crítica.",
    contrastingConcept: "empirismo radical segundo o qual toda verdade nasce apenas dos sentidos",
    distractors: [
      "Para Platão, os sentidos corporais oferecem conhecimento absoluto, imutável e infalível.",
      "As sombras na parede da caverna representam as Ideias perfeitas do mundo inteligível.",
      "O retorno do filósofo à caverna mostra que o conhecimento deve permanecer egoisticamente isolado.",
      "Platão rejeitava a matemática e a dialética na formação dos governantes da pólis.",
      "Na filosofia platônica, opinião (doxa) e ciência verdadeira (episteme) têm o mesmo estatuto.",
      "A Alegoria da Caverna defende que a ilusão sensorial traz mais liberdade do que a razão.",
    ],
    keyDetail:
      "Sombras = doxa (opinião/sensível); Sol/exterior = episteme (conhecimento racional/Ideia do Bem).",
  },
  {
    topic: "Filosofia Antiga: Aristóteles",
    concept: "ética das virtudes e justa medida (meio-termo)",
    shortTitle: "Aristóteles: virtude, hábito e felicidade",
    definition:
      "concepção teleológica em que a felicidade (eudaimonia) realiza-se pela prática habitual da virtude orientada pela prudência",
    mechanism:
      "A virtude moral não é inata nem mero cálculo abstrato: forma-se pelo hábito constante de escolher o justo meio entre o excesso e a falta em cada situação.",
    exampleCase:
      "Na ética aristotélica, a coragem posiciona-se como justo meio racional entre a covardia (falta) e a temeridade imprudente (excesso).",
    realImpact:
      "Aristóteles integra ética e política ao definir o ser humano como 'animal político' cuja vida boa realiza-se plenamente na comunidade cívica.",
    contrastingConcept: "imperativo categórico puramente formal independente de hábitos",
    distractors: [
      "Para Aristóteles, a virtude nasce pronta no ser humano e independe da educação e do hábito.",
      "A justa medida aristotélica consiste em fazer sempre a média aritmética fixa de qualquer ação.",
      "Aristóteles considerava a vida isolada fora da pólis superior à participação na comunidade.",
      "A eudaimonia equivale ao acúmulo ilimitado de prazeres sensoriais imediatos.",
      "Na ética de Aristóteles, o excesso de impulso emocional define o comportamento mais virtuoso.",
      "Aristóteles separou completamente a felicidade individual do bem comum da cidade.",
    ],
    keyDetail:
      "Aristóteles: virtude = hábito + prudência (phronesis) na escolha do justo meio; finalidade ética = eudaimonia na pólis.",
  },
  {
    topic: "Filosofia Política: Maquiavel",
    concept: "autonomia da política, virtù e fortuna",
    shortTitle: "Maquiavel e o realismo político",
    definition:
      "análise da política segundo a realidade efetiva dos fatos, independente da moral religiosa medieval",
    mechanism:
      "O governante precisa combinar virtù (habilidade prática, firmeza e adaptação estratégica) para enfrentar a fortuna (imprevisibilidade das circunstâncias) e preservar a estabilidade do Estado.",
    exampleCase:
      "Em O Príncipe, Maquiavel recomenda avaliar as decisões políticas pelas consequências concretas na manutenção da ordem pública, e não por modelos utópicos.",
    realImpact:
      "Maquiavel inaugura a ciência política moderna ao estudar o poder como fenômeno humano e histórico concreto.",
    contrastingConcept: "subordinação absoluta do governante à teologia escolástica",
    distractors: [
      "Maquiavel subordinava todas as decisões do Estado às normas morais da Igreja medieval.",
      "Para Maquiavel, a fortuna determina tudo, tornando inútil qualquer capacidade de ação do governante.",
      "A virtù maquiaveliana significa exclusivamente bondade passiva e renúncia ao poder.",
      "O realismo político descreve repúblicas ideais imaginárias sem observar a história concreta.",
      "Maquiavel defendia que o governante deve priorizar ser odiado para garantir estabilidade duradoura.",
      "A obra O Príncipe propõe a extinção definitiva do Estado e das leis civis.",
    ],
    keyDetail:
      "Maquiavel separa ética privada/religiosa da razão de Estado: virtù é a capacidade estratégica de conduzir a política diante da fortuna.",
  },
  {
    topic: "Contratualismo moderno",
    concept: "estado de natureza e contrato social em Hobbes, Locke e Rousseau",
    shortTitle: "Contratualismo e legitimidade do Estado",
    definition:
      "fundamentação racional do Estado no pacto entre indivíduos, superando a justificativa do direito divino dos reis",
    mechanism:
      "Enquanto Hobbes justifica um soberano forte para garantir segurança, Locke defende limites ao poder para proteger vida, liberdade e propriedade, e Rousseau fundamenta a legitimidade na vontade geral.",
    exampleCase:
      "Constituições democráticas modernas incorporam o princípio rousseauniano de soberania popular e o princípio lockeano de limitação do poder estatal.",
    realImpact:
      "O contratualismo estruturou o pensamento jurídico moderno sobre direitos naturais, soberania popular e resistência à tirania.",
    contrastingConcept: "origem divina hereditária e inquestionável da monarquia",
    distractors: [
      "Para John Locke, o soberano absoluto pode confiscar livremente a propriedade sem consentimento.",
      "Rousseau defendia que a soberania pertence ao monarca e nunca ao corpo coletivo dos cidadãos.",
      "Hobbes descreveu o estado de natureza como um paraíso pacífico onde o Estado seria desnecessário.",
      "Todos os contratualistas propuseram exatamente o mesmo modelo absolutista de governo.",
      "O contrato social fundamenta o poder político na revelação divina acima das leis humanas.",
      "Locke condenava qualquer direito de resistência dos cidadãos diante de governos tirânicos.",
    ],
    keyDetail:
      "Hobbes = segurança/absolutismo; Locke = direitos naturais e governo limitado (liberalismo); Rousseau = vontade geral e soberania popular.",
  },
  {
    topic: "Teoria do conhecimento: Racionalismo e Empirismo",
    concept: "dúvida metódica de Descartes versus empirismo de Hume",
    shortTitle: "Descartes, razão e crítica empirista",
    definition:
      "debate epistemológico moderno sobre a origem do conhecimento verdadeiro: ideias claras da razão versus impressões da experiência sensível",
    mechanism:
      "Descartes suspende crenças duvidosas até encontrar a certeza indubitável do 'penso, logo existo'; já Hume mostra que a causalidade nasce do hábito gerado por observações repetidas.",
    exampleCase:
      "O raciocínio indutivo que infere que o Sol nascerá amanhã porque nasceu todos os dias anteriores ilustra a crítica de David Hume à certeza absoluta da indução.",
    realImpact:
      "Esse embate preparou a síntese crítica de Kant e os fundamentos metodológicos da ciência moderna.",
    contrastingConcept: "aceitação acrítica da autoridade sem método de investigação",
    distractors: [
      "Descartes fundou o empirismo ao afirmar que a mente humana é uma folha em branco sem ideias inatas.",
      "David Hume provou que a relação de causa e efeito é demonstrável sem nenhuma observação sensível.",
      "A dúvida metódica cartesiana tem como finalidade concluir que nenhum conhecimento é possível.",
      "Francis Bacon defendia o abandono completo de experimentos para conhecer a natureza.",
      "Para John Locke, todas as ideias científicas já nascem gravadas na consciência antes da experiência.",
      "O racionalismo cartesiano recusa a matemática como modelo de clareza e distinção.",
    ],
    keyDetail:
      "Descartes (racionalismo): razão e dúvida metódica; Locke/Hume (empirismo): experiência sensível e crítica ao hábito indutivo.",
  },
  {
    topic: "Ética kantiana e Esclarecimento",
    concept: "imperativo categórico e autonomia moral em Kant",
    shortTitle: "Kant: dever, autonomia e dignidade humana",
    definition:
      "ética deontológica fundada na boa vontade e no dever universalizável, tratando cada pessoa sempre como fim em si mesma",
    mechanism:
      "Uma ação tem valor moral quando segue uma máxima que o agente racional pode querer como lei universal, sem usar outros seres humanos apenas como meios.",
    exampleCase:
      "Mentir para obter uma vantagem imediata falha no teste da universalização kantiana, pois se todos mentissem a própria confiança nas promessas se destruiria.",
    realImpact:
      "A ideia kantiana de dignidade humana fundamenta declarações contemporâneas de direitos humanos e o ideal de maioridade intelectual (ousar saber).",
    contrastingConcept: "cálculo utilitarista baseado exclusivamente nas consequências agradáveis",
    distractors: [
      "Para Kant, uma ação é moral sempre que gera lucro pessoal ou aprovação social imediata.",
      "O imperativo categórico autoriza tratar pessoas como simples instrumentos para fins econômicos.",
      "A autonomia moral kantiana consiste em obedecer passivamente a tutores sem pensar por si mesmo.",
      "Kant definiu a ética exclusivamente pela busca do prazer sensorial máximo.",
      "No pensamento de Kant, uma mentira conveniente torna-se dever universal sempre que evita incômodos.",
      "O Esclarecimento (Aufklärung) significa renunciar ao uso público da própria razão.",
    ],
    keyDetail:
      "Kant = ética do dever (imperativo categórico universalizável + dignidade da pessoa como fim em si) e autonomia racional.",
  },
  {
    topic: "Ética contemporânea: Utilitarismo",
    concept: "princípio da utilidade em Bentham e John Stuart Mill",
    shortTitle: "Utilitarismo e ética consequencialista",
    definition:
      "avaliação moral das ações pelas consequências produzidas na promoção do maior bem-estar para o maior número de pessoas",
    mechanism:
      "Ao decidir sobre políticas públicas ou dilemas coletivos, o utilitarismo pondera impactos reais de redução do sofrimento e ampliação da felicidade geral.",
    exampleCase:
      "Em debates sobre alocação de recursos escassos em saúde pública, critérios utilitaristas comparam o impacto coletivo agregado de cada intervenção.",
    realImpact:
      "Mill refinou o utilitarismo ao distinguir qualidades superiores de prazer (intelectuais e cívicas) e defender a liberdade individual sob o princípio do dano.",
    contrastingConcept: "deontologia que ignora inteiramente as consequências práticas",
    distractors: [
      "O utilitarismo julga a moralidade de uma ação ignorando completamente suas consequências.",
      "Para John Stuart Mill, o utilitarismo equivale ao egoísmo de buscar apenas o interesse próprio.",
      "Bentham defendia que a felicidade de um único governante vale mais que a de toda a população.",
      "O utilitarismo de Mill proíbe qualquer liberdade de pensamento ou expressão divergente.",
      "Na ética consequencialista, o sofrimento coletivo não entra na avaliação moral de uma lei.",
      "Mill igualou todos os prazeres exclusivamente pela intensidade física imediata, sem qualidade.",
    ],
    keyDetail:
      "Utilitarismo = consequencialismo voltado ao bem-estar coletivo (maior felicidade para o maior número), não ao egoísmo individual.",
  },
  {
    topic: "Existencialismo: Sartre",
    concept: "a existência precede a essência e responsabilidade",
    shortTitle: "Sartre: liberdade radical e escolha",
    definition:
      "concepção segundo a qual o ser humano não nasce com natureza fixa pré-determinada, mas constrói a si mesmo por suas escolhas",
    mechanism:
      "Por não haver essência humana prévia que justifique desculpas deterministas, o sujeito está 'condenado a ser livre' e responde integralmente pelo que faz de si.",
    exampleCase:
      "Diante de um dilema ético concreto, recusar-se a escolher também constitui uma escolha com consequências reais pelas quais o indivíduo é responsável.",
    realImpact:
      "A crítica sartreana à má-fé desafia determinismos biológicos ou sociais usados para isentar pessoas de responsabilidade moral.",
    contrastingConcept: "determinismo essencialista que fixa o destino antes do nascimento",
    distractors: [
      "Para Sartre, a essência humana é fixa desde o nascimento e determina rigidamente todas as ações.",
      "A liberdade existencialista isenta o indivíduo de qualquer responsabilidade pelos seus atos.",
      "Sartre define a má-fé como o exercício lúcido da responsabilidade sobre as próprias escolhas.",
      "No existencialismo, não escolher elimina completamente o engajamento no mundo.",
      "A frase 'o homem está condenado a ser livre' significa que a liberdade não existe.",
      "Sartre afirma que seres humanos funcionam como objetos fabricados com finalidade pronta.",
    ],
    keyDetail:
      "Em Sartre, 'a existência precede a essência': primeiro existimos, depois nos definimos livremente pelas escolhas, sem desculpas de má-fé.",
  },
  {
    topic: "Filosofia Política Contemporânea: Hannah Arendt",
    concept: "banalidade do mal e ausência de pensamento crítico",
    shortTitle: "Hannah Arendt: banalidade do mal e política",
    definition:
      "compreensão de que crimes atrozes em regimes totalitários podem ser executados por burocratas comuns que renunciam a julgar seus atos",
    mechanism:
      "Ao analisar o julgamento de Adolf Eichmann, Arendt observou não um demônio excepcional, mas um funcionário obediente que substituía o pensamento autônomo por clichês administrativos.",
    exampleCase:
      "Estruturas burocráticas desumanizadas podem naturalizar violências graves quando indivíduos se limitam a 'cumprir ordens' sem refletir sobre suas consequências éticas.",
    realImpact:
      "Arendt enfatiza que a preservação da democracia depende da pluralidade, do espaço público de debate e da capacidade cidadã de pensar criticamente.",
    contrastingConcept: "justificação burocrática da obediência cega como inocência moral",
    distractors: [
      "O conceito de banalidade do mal significa que crimes contra a humanidade são irrelevantes ou perdoáveis.",
      "Arendt concluiu que somente monstros irracionais, nunca funcionários comuns, participam do totalitarismo.",
      "Para Hannah Arendt, cumprir ordens superiores elimina toda responsabilidade ética do indivíduo.",
      "A esfera pública arendtiana exige silenciar a pluralidade de opiniões em favor de um partido único.",
      "Arendt defendeu que a ausência de pensamento crítico fortalece a convivência democrática.",
      "A banalidade do mal descreve exclusivamente crimes comuns sem relação com regimes políticos.",
    ],
    keyDetail:
      "Banalidade do mal NÃO trivializa o mal: alerta que pessoas comuns podem cometê-lo quando abdicam de pensar criticamente e apenas obedecem.",
  },
  {
    topic: "Michel Foucault",
    concept: "poder disciplinar, panoptismo e biopoder",
    shortTitle: "Foucault: microfísica do poder e disciplina",
    definition:
      "análise do poder não apenas como repressão central do Estado, mas como rede capilar presente em instituições e práticas cotidianas",
    mechanism:
      "Por meio da vigilância contínua (metáfora do Panóptico), do controle do tempo e da normatização de condutas, instituições produzem corpos dóceis e sujeitos que internalizam a vigilância.",
    exampleCase:
      "Sistemas modernos de monitoramento constante em espaços digitais e laborais induzem o autocontrole mesmo quando não se sabe ao certo quem está observando.",
    realImpact:
      "A teoria foucaultiana ilumina debates contemporâneos sobre vigilância de dados, saúde pública, sistema prisional e normalização social.",
    contrastingConcept: "visão do poder restrito exclusivamente às leis escritas do monarca",
    distractors: [
      "Para Foucault, o poder existe apenas no palácio presidencial e jamais atua nas relações cotidianas.",
      "O panoptismo depende do uso permanente de força física direta porque dispensa a vigilância.",
      "A disciplina escolar e fabril descrita por Foucault visa eliminar toda forma de controle do tempo.",
      "Na obra de Foucault, saber e poder são esferas totalmente separadas sem influência mútua.",
      "O conceito de biopoder refere-se apenas à geração de energia elétrica a partir de biomassa.",
      "Para Foucault, onde há relações de poder não existe nenhuma possibilidade de resistência.",
    ],
    keyDetail:
      "Em Foucault, o poder é relacional e capilar (microfísica); no panoptismo, a sensação permanente de poder ser vigiado gera autodisciplina.",
  },
  {
    topic: "Filosofia da Ciência e Epistemologia",
    concept: "falseabilidade científica em Karl Popper",
    shortTitle: "Karl Popper e o critério de falseabilidade",
    definition:
      "critério de demarcação segundo o qual uma teoria é científica quando pode ser submetida a testes empíricos capazes de refutá-la",
    mechanism:
      "Em vez de buscar apenas confirmações favoráveis, a ciência avança formulando hipóteses arriscadas e testáveis que permanecem válidas provisoriamente enquanto resistem a tentativas de refutação.",
    exampleCase:
      "Uma hipótese médica sobre a eficácia de um tratamento é científica porque especifica resultados observáveis que, se não ocorrerem em ensaios controlados, refutam a hipótese.",
    realImpact:
      "O pensamento popperiano combate pseudociências imunes a qualquer teste e valoriza o debate aberto e a correção de erros na ciência.",
    contrastingConcept: "dogma irrefutável imune a evidências contrárias",
    distractors: [
      "Para Popper, uma teoria só é científica quando é absolutamente impossível testá-la ou refutá-la.",
      "Uma afirmação vaga compatível com qualquer resultado possível representa o ideal de ciência popperiano.",
      "A falseabilidade significa que todas as teorias científicas já foram provadas falsas.",
      "Popper defendeu que a ciência avança proibindo críticas e mantendo dogmas inalterados.",
      "O método indutivo puro garante certeza definitiva para todas as leis universais segundo Popper.",
      "Resultados experimentais contrários devem ser descartados para proteger uma hipótese científica.",
    ],
    keyDetail:
      "Científico (Popper) = testável e potencialmente refutável (falseável); irrefutável por definição = fora da ciência empírica.",
  },
  {
    topic: "Justiça e Democracia",
    concept: "justiça como equidade e véu da ignorância (John Rawls)",
    shortTitle: "John Rawls e justiça como equidade",
    definition:
      "experimento mental que busca princípios imparciais de justiça escolhidos sem saber que posição social cada pessoa ocupará",
    mechanism:
      "Sob o véu da ignorância, pessoas racionais assegurariam liberdades básicas iguais para todos e só admitiriam desigualdades socioeconômicas se beneficiassem os menos favorecidos.",
    exampleCase:
      "Ao desenhar regras de acesso à educação e saúde sem saber se nascerá rico ou pobre, um cidadão tende a priorizar equidade de oportunidades.",
    realImpact:
      "A teoria de Rawls influencia políticas contemporâneas de justiça distributiva e igualdade equitativa de oportunidades.",
    contrastingConcept:
      "privilégios definidos para proteger exclusivamente quem já ocupa o topo social",
    distractors: [
      "O véu da ignorância exige que os legisladores conheçam exatamente sua riqueza para privilegiá-la.",
      "Para Rawls, a justiça permite sacrificar liberdades básicas individuais para elevar o PIB.",
      "O princípio da diferença proíbe qualquer política pública voltada aos grupos mais vulneráveis.",
      "Rawls defendeu que a desigualdade hereditária independe de igualdade justa de oportunidades.",
      "Na teoria de Rawls, justiça equivale à manutenção acrítica das hierarquias de nascimento.",
      "O experimento mental do véu da ignorância rejeita qualquer ideia de imparcialidade.",
    ],
    keyDetail:
      "Véu da ignorância (Rawls) = imparcialidade: liberdades iguais + desigualdades aceitáveis apenas se beneficiarem os menos favorecidos.",
  },
  {
    topic: "Filosofia Helenística",
    concept: "estoicismo, autocontrole e serenidade (ataraxia)",
    shortTitle: "Estoicismo e distinção entre o que controlamos",
    definition:
      "escola filosófica antiga voltada à ética prática de cultivar a virtude e distinguir o que depende de nós do que foge ao nosso controle",
    mechanism:
      "Pensadores como Epicteto, Sêneca e Marco Aurélio propõem focar a razão nos próprios juízos e escolhas, aceitando com serenidade os acontecimentos externos incontroláveis.",
    exampleCase:
      "Diante de adversidades externas inevitáveis, a atitude estoica busca manter integridade ética e equilíbrio emocional em vez de sucumbir ao desespero.",
    realImpact:
      "O estoicismo influenciou o cosmopolitismo moral (todos os humanos como cidadãos do mundo) e abordagens contemporâneas de ética prática.",
    contrastingConcept:
      "busca desenfreada por fama e riquezas materiais como condição de felicidade",
    distractors: [
      "O estoicismo ensina que a felicidade depende exclusivamente de riqueza material e fama política.",
      "Os estoicos defendiam agir por impulsos passionais sem intervenção da razão.",
      "Para Epicteto, o ser humano controla integralmente o clima, o passado e a opinião alheia.",
      "A filosofia helenística abandonou totalmente a reflexão sobre ética e modo de vida.",
      "O epicurismo propunha entregar-se a excessos desmedidos sem considerar dores futuras.",
      "O estoicismo rejeitava a ideia de fraternidade universal entre diferentes povos.",
    ],
    keyDetail:
      "Estoicismo = virtude, razão e foco no que depende das próprias escolhas; Epicurismo = prazer moderado e ausência de perturbação (ataraxia).",
  },
  {
    topic: "Injustiça epistêmica e ética do cuidado",
    concept: "injustiça epistêmica e reconhecimento de saberes",
    shortTitle: "Ética contemporânea e injustiça epistêmica",
    definition:
      "prejuízo causado a alguém em sua condição de sujeito de conhecimento quando estereótipos reduzem sua credibilidade",
    mechanism:
      "Como formula Miranda Fricker, preconceitos sociais levam ouvintes a desvalorizar injustamente o relato de grupos historicamente marginalizados ou privam esses grupos de recursos conceituais para nomear suas experiências.",
    exampleCase:
      "Quando o testemunho técnico de uma mulher ou de um morador de periferia recebe menos crédito apenas devido à sua origem ou gênero, ocorre injustiça testemunhal.",
    realImpact:
      "Reconhecer a injustiça epistêmica fortalece práticas democráticas mais inclusivas na ciência, na imprensa e na justiça.",
    contrastingConcept: "avaliação imparcial baseada apenas na consistência dos argumentos",
    distractors: [
      "A injustiça epistêmica ocorre apenas quando falta acesso físico a bibliotecas universitárias.",
      "O conceito afirma que nenhuma pessoa pode produzir conhecimento válido sobre a própria experiência.",
      "Desqualificar um argumento por preconceito de gênero é exemplo de rigor metodológico científico.",
      "A ética do cuidado nega a interdependência humana e valoriza apenas o isolamento individual.",
      "Estereótipos sociais ampliam a escuta democrática nos espaços públicos de debate.",
      "A justiça epistêmica exige silenciar saberes locais e tradicionais em qualquer pesquisa.",
    ],
    keyDetail:
      "Injustiça epistêmica (Miranda Fricker) = déficit injusto de credibilidade causado por preconceito identitário contra quem fala.",
  },
];

const SOCIOLOGIA_THEMES: readonly ConceptualTheme[] = [
  {
    topic: "Clássicos da Sociologia: Durkheim",
    concept: "fato social e coerção social em Émile Durkheim",
    shortTitle: "Durkheim: fato social e solidariedade",
    definition:
      "maneiras de agir, pensar e sentir exteriores ao indivíduo, gerais na sociedade e dotadas de poder coercitivo",
    mechanism:
      "Normas jurídicas, língua, moeda e costumes existem antes do nascimento de cada pessoa e impõem sanções formais ou morais quando violados, integrando a vida coletiva.",
    exampleCase:
      "O uso compartilhado da língua portuguesa e o cumprimento de regras de trânsito ilustram padrões que se impõem independentemente da vontade isolada de um indivíduo.",
    realImpact:
      "Durkheim também diferenciou a solidariedade mecânica (por semelhança) da solidariedade orgânica (por interdependência na divisão do trabalho moderno).",
    contrastingConcept: "escolha estritamente biológica ou capricho individual isolado",
    distractors: [
      "Fatos sociais são decisões exclusivamente individuais que nascem sem nenhuma influência coletiva.",
      "A coerção social ocorre somente mediante prisão policial, nunca por sanções morais ou costumes.",
      "Na solidariedade orgânica das cidades modernas, todos executam exatamente o mesmo trabalho.",
      "Para Durkheim, a Sociologia deve estudar apenas processos biológicos hereditários.",
      "Um fato social caracteriza-se por existir apenas na consciência privada de uma única pessoa.",
      "A anomia significa o excesso rigoroso de integração moral e clareza normativa.",
    ],
    keyDetail:
      "Três marcas do fato social (Durkheim): exterioridade, generalidade e coercitividade.",
  },
  {
    topic: "Clássicos da Sociologia: Max Weber",
    concept: "ação social e tipos de dominação legítima",
    shortTitle: "Max Weber: ação social e burocracia",
    definition:
      "conduta humana dotada de sentido subjetivo orientado pela conduta de outros indivíduos",
    mechanism:
      "Weber analisa a sociedade compreendendo os sentidos das ações (racional com relação a fins, a valores, afetiva e tradicional) e a legitimidade do poder (tradicional, carismática e racional-legal).",
    exampleCase:
      "O Estado moderno apoia-se predominantemente na dominação racional-legal, legitimada por normas constitucionais impessoais e cargos técnicos previstos em lei.",
    realImpact:
      "A sociologia compreensiva weberiana explica também o desencantamento do mundo e a expansão da racionalidade burocrática nas organizações modernas.",
    contrastingConcept: "determinismo econômico único que ignora sentidos culturais e valores",
    distractors: [
      "Na dominação racional-legal, a autoridade decorre apenas de milagres pessoais do líder.",
      "Para Weber, uma ação social independe de qualquer orientação ou sentido voltado a outras pessoas.",
      "A dominação tradicional baseia-se exclusivamente em concursos públicos e constituições escritas.",
      "Weber reduziu todas as transformações históricas exclusivamente à luta armada econômica.",
      "O conceito de tipo ideal designa um modelo moral perfeito que todas as sociedades devem copiar.",
      "A burocracia moderna caracteriza-se pela mistura entre patrimônio pessoal do governante e bens públicos.",
    ],
    keyDetail:
      "Weber: ação social tem sentido voltado ao outro; dominação legítima divide-se em tradicional (costume), carismática (líder) e racional-legal (leis impessoais).",
  },
  {
    topic: "Clássicos da Sociologia: Karl Marx",
    concept: "trabalho, alienação e mais-valia",
    shortTitle: "Marx: trabalho e alienação no capitalismo",
    definition:
      "separação do trabalhador em relação aos meios de produção, ao processo criativo e ao produto gerado pelo seu trabalho",
    mechanism:
      "Na produção capitalista, o trabalhador vende sua força de trabalho por salário inferior ao valor total produzido (mais-valia), perdendo o controle sobre o sentido e o destino do que produz.",
    exampleCase:
      "Em linhas de montagem altamente fragmentadas, o operário repete um gesto parcial sem autonomia sobre o conjunto da mercadoria nem apropriação do produto final.",
    realImpact:
      "O conceito de alienação continua central na análise de formas contemporâneas de trabalho plataformizado e controle algorítmico.",
    contrastingConcept: "propriedade coletiva dos meios de produção pelos trabalhadores",
    distractors: [
      "Para Marx, o trabalho humano no capitalismo garante sempre plena autonomia criativa ao operário.",
      "A mais-valia corresponde ao valor integral pago ao trabalhador acima do lucro da empresa.",
      "A alienação do trabalho decorre da posse plena das fábricas pelos trabalhadores assalariados.",
      "Na análise marxiana, classes sociais definem-se exclusivamente pelo nível de escolaridade formal.",
      "O fetichismo da mercadoria revela claramente todas as relações humanas por trás dos produtos.",
      "Para Marx, a história humana evolui sem conflitos entre interesses de classes sociais.",
    ],
    keyDetail:
      "Alienação (Marx): o trabalhador não controla os meios, o processo nem o produto do trabalho; mais-valia = trabalho excedente não remunerado.",
  },
  {
    topic: "Indústria cultural",
    concept: "padronização cultural na Escola de Frankfurt",
    shortTitle: "Indústria cultural e consumo de massa",
    definition:
      "produção mercantil e padronizada de bens culturais voltada ao entretenimento passivo e ao lucro em escala industrial",
    mechanism:
      "Adorno e Horkheimer observaram que cinema comercial, rádio e publicidade aplicam fórmulas repetitivas que transformam a arte em mercadoria e amortecem o senso crítico.",
    exampleCase:
      "A repetição de fórmulas previsíveis em campanhas e conteúdos virais busca manter o público em consumo contínuo sem estimular reflexão sobre contradições sociais.",
    realImpact:
      "O conceito ajuda a analisar algoritmos de recomendação, bolhas de conteúdo e a transformação do lazer em extensão da lógica produtiva.",
    contrastingConcept: "arte autônoma voltada à experiência estética crítica",
    distractors: [
      "A indústria cultural surgiu para libertar a arte de qualquer lógica comercial ou padronizada.",
      "Para Adorno e Horkheimer, a massificação cultural estimula automaticamente a crítica radical.",
      "Na indústria cultural, o público decide de forma totalmente autônoma e sem influência mercadológica.",
      "A padronização estética amplia a singularidade irrepetível de cada obra artística.",
      "A Escola de Frankfurt celebrou a publicidade de massa como auge da emancipação iluminista.",
      "O conceito de indústria cultural aplica-se apenas a manifestações folclóricas rurais sem mídia.",
    ],
    keyDetail:
      "Indústria cultural (Adorno e Horkheimer) = cultura transformada em mercadoria padronizada que induz consumo passivo.",
  },
  {
    topic: "Cultura e Antropologia",
    concept: "relativismo cultural versus etnocentrismo",
    shortTitle: "Diversidade cultural e combate ao etnocentrismo",
    definition:
      "compreensão de cada cultura a partir de seus próprios referenciais históricos, rejeitando hierarquias que tomam o próprio grupo como padrão superior",
    mechanism:
      "O etnocentrismo julga costumes, línguas e crenças diferentes como 'atrasados' ou 'inferiores'; a antropologia moderna adota o relativismo metodológico para compreender a diversidade humana.",
    exampleCase:
      "Valorizar sistemas de conhecimento indígena sobre manejo florestal rompe com a visão eurocêntrica que desqualificava saberes não ocidentais.",
    realImpact:
      "A superação do etnocentrismo é indispensável para políticas educacionais plurais e convivência respeitosa em sociedades multiculturais.",
    contrastingConcept: "evolucionismo social que classifica povos em selvagens e civilizados",
    distractors: [
      "O etnocentrismo promove o respeito igualitário entre todas as culturas sem julgamentos de valor.",
      "Para a antropologia contemporânea, existem culturas naturalmente superiores em termos biológicos.",
      "O relativismo cultural defende impor os hábitos ocidentais a todos os povos tradicionais.",
      "A cultura é transmitida geneticamente no DNA, independentemente do convívio social.",
      "Sociedades sem escrita formal são classificadas pela sociologia como desprovidas de cultura.",
      "O conceito antropológico de cultura restringe-se apenas a museus, óperas e literatura erudita.",
    ],
    keyDetail:
      "Etnocentrismo = julgar o outro pela própria régua; Relativismo cultural = compreender a lógica interna de cada cultura sem hierarquizá-la.",
  },
  {
    topic: "Cidadania e democracia",
    concept: "direitos civis, políticos e sociais (T. H. Marshall)",
    shortTitle: "Cidadania e conquista histórica de direitos",
    definition:
      "construção histórica que articula liberdades individuais (civis), participação no poder (políticos) e bem-estar coletivo (sociais)",
    mechanism:
      "Direitos como liberdade de expressão, voto, educação pública e saúde não são dádivas naturais: resultam de lutas sociais e demandam instituições democráticas para efetivar-se.",
    exampleCase:
      "No Brasil, como mostrou José Murilo de Carvalho, direitos sociais avançaram antes da plena consolidação dos direitos civis e políticos, gerando uma cidadania desigual.",
    realImpact:
      "A cidadania ativa exige não só o voto periódico, mas controle social, acesso à justiça e redução de desigualdades estruturais.",
    contrastingConcept: "cidadania reduzida apenas à capacidade de consumo privado",
    distractors: [
      "Os direitos civis, políticos e sociais foram conquistados simultaneamente no Brasil em 1822.",
      "A cidadania moderna resume-se ao pagamento de impostos sem direito à participação política.",
      "Direitos sociais como educação e saúde dispensam atuação estatal e políticas públicas.",
      "Para Marshall, a cidadania elimina automaticamente toda diferença de classe sem políticas redistributivas.",
      "A participação em conselhos municipais e movimentos sociais enfraquece a democracia.",
      "Apenas proprietários de terras possuem direitos civis nas democracias constitucionais contemporâneas.",
    ],
    keyDetail:
      "Direitos civis (liberdade/justiça), políticos (votar/ser votado) e sociais (educação/saúde/trabalho) são interdependentes e históricos.",
  },
  {
    topic: "Relações étnico-raciais no Brasil",
    concept: "crítica ao mito da democracia racial e racismo estrutural",
    shortTitle: "Racismo estrutural e ações afirmativas",
    definition:
      "reconhecimento de que desigualdades raciais resultam de processos históricos inscritos nas instituições, e não apenas de atos individuais isolados",
    mechanism:
      "Indicadores de renda, escolaridade, moradia e violência demonstram que o pós-abolição sem reparação reproduz desvantagens sistemáticas, desmontando a ideia de harmonia racial plena.",
    exampleCase:
      "A implementação de cotas raciais e sociais em universidades públicas ampliou a presença de estudantes negros, indígenas e de escolas públicas no ensino superior.",
    realImpact:
      "Políticas afirmativas e o ensino de história afro-brasileira e indígena (Leis 10.639/2003 e 11.645/2008) atuam para corrigir assimetrias históricas.",
    contrastingConcept: "crença de que o racismo desapareceu completamente com a miscigenação",
    distractors: [
      "A miscigenação eliminou historicamente qualquer desigualdade socioeconômica entre grupos raciais no Brasil.",
      "O racismo estrutural resume-se exclusivamente a ofensas verbais isoladas sem base institucional.",
      "As políticas de ações afirmativas visam criar privilégios sem relação com desigualdades históricas.",
      "Indicadores do IBGE mostram paridade absoluta de renda e acesso à universidade entre brancos e negros.",
      "O mito da democracia racial foi formulado para ampliar cotas raciais nas universidades públicas.",
      "A Lei 10.639/2003 proibiu o estudo da cultura afro-brasileira nas escolas básicas.",
    ],
    keyDetail:
      "O mito da democracia racial ocultava desigualdades reais; o conceito de racismo estrutural mostra como a desigualdade opera nas instituições.",
  },
  {
    topic: "Movimentos sociais e interseccionalidade",
    concept: "interseccionalidade entre gênero, raça e classe",
    shortTitle: "Movimentos sociais e interseccionalidade",
    definition:
      "ferramenta analítica que observa como marcadores sociais (raça, gênero, classe, território) se sobrepõem e produzem desigualdades específicas",
    mechanism:
      "Em vez de analisar opressões como camadas isoladas, a perspectiva interseccional evidencia como mulheres negras periféricas, por exemplo, enfrentam barreiras combinadas no mercado de trabalho e no acesso a direitos.",
    exampleCase:
      "Coletivos comunitários, movimentos feministas negros e associações de moradores articulam pautas de moradia, creche, transporte e igualdade salarial.",
    realImpact:
      "A abordagem interseccional torna políticas públicas mais precisas ao enxergar vulnerabilidades compostas.",
    contrastingConcept: "análise única que ignora diferenças de raça e gênero dentro de uma classe",
    distractors: [
      "A interseccionalidade afirma que gênero, raça e classe nunca interagem nas desigualdades sociais.",
      "Movimentos sociais contemporâneos restringem-se exclusivamente a disputas salariais fabris.",
      "A divisão sexual do trabalho distribui igualmente as tarefas domésticas não remuneradas entre homens e mulheres.",
      "O conceito de interseccionalidade propõe ignorar a condição socioeconômica na análise de direitos.",
      "A atuação de movimentos sociais enfraquece a formulação de leis de proteção a minorias.",
      "Desigualdades de gênero no trabalho explicam-se por diferenças biológicas naturais imutáveis.",
    ],
    keyDetail:
      "Interseccionalidade analisa o cruzamento de marcadores (raça, gênero, classe, deficiência), revelando desigualdades que olhares isolados ocultam.",
  },
  {
    topic: "Mundo do trabalho contemporâneo",
    concept: "uberização, precarização e flexibilização trabalhista",
    shortTitle: "Trabalho por plataformas digitais e precarização",
    definition:
      "reorganização do trabalho sob demanda mediada por aplicativos que transfere riscos, custos e jornadas extensas ao trabalhador",
    mechanism:
      "Sob o discurso de autonomia e empreendedorismo individual, algoritmos controlam preços, avaliações e bloqueios sem assegurar direitos como férias remuneradas, previdência ou limite de jornada.",
    exampleCase:
      "Entregadores por aplicativo arcam com manutenção do veículo, combustível e riscos de acidente enquanto recebem por tarefa controlada pela plataforma.",
    realImpact:
      "A plataformização recoloca na agenda pública o debate sobre regulação trabalhista, proteção previdenciária e organização coletiva.",
    contrastingConcept: "emprego formal estável com proteção social plena do Estado de bem-estar",
    distractors: [
      "O trabalho plataformizado elimina o controle sobre o ritmo produtivo e reduz a jornada média diária.",
      "Na uberização, as empresas assumem integralmente os custos do veículo, férias e seguro-acidente.",
      "A flexibilização trabalhista garantiu estabilidade permanente e pleno vínculo formal a entregadores.",
      "Os algoritmos dos aplicativos permitem que cada entregador defina livremente a tarifa cobrada.",
      "O toyotismo substituiu a automação tecnológica pelo retorno integral ao trabalho artesanal medieval.",
      "A precarização contemporânea fortaleceu automaticamente a cobertura previdenciária de todos os autônomos.",
    ],
    keyDetail:
      "Uberização combina subordinação algorítmica com ausência de garantias trabalhistas, transferindo custos e riscos ao trabalhador.",
  },
  {
    topic: "Pierre Bourdieu",
    concept: "capital cultural, habitus e violência simbólica",
    shortTitle: "Bourdieu: capital cultural e reprodução escolar",
    definition:
      "recursos culturais, linguísticos e disposições incorporadas na família que influenciam o desempenho escolar e a reprodução de desigualdades",
    mechanism:
      "A escola frequentemente avalia como 'dom natural' saberes e códigos culturais já transmitidos em famílias privilegiadas, legitimando desigualdades sociais por meio da violência simbólica.",
    exampleCase:
      "Estudantes com amplo acesso prévio a livros, viagens e norma-padrão tendem a se adaptar mais facilmente às expectativas escolares do que jovens privados desses bens.",
    realImpact:
      "Compreender o papel do capital cultural orienta políticas de acesso gratuito à cultura, bibliotecas, permanência estudantil e valorização da diversidade.",
    contrastingConcept: "meritocracia pura que atribui o sucesso escolar apenas ao talento inato",
    distractors: [
      "Para Bourdieu, o desempenho escolar reflete exclusivamente mérito biológico individual sem origem social.",
      "Violência simbólica refere-se apenas a agressões físicas visíveis praticadas em espaços públicos.",
      "O conceito de capital cultural restringe-se à soma de dinheiro depositado em conta bancária.",
      "O habitus é uma escolha consciente trocada diariamente como uma peça de roupa.",
      "A escola funciona sempre como espaço neutro totalmente imune às desigualdades de origem.",
      "Bourdieu propôs abolir políticas de acesso democrático à educação pública.",
    ],
    keyDetail:
      "Capital cultural + habitus (Bourdieu) mostram como desigualdades sociais são naturalizadas na escola sob a aparência de mero talento individual.",
  },
  {
    topic: "Zygmunt Bauman",
    concept: "modernidade líquida e sociedade de consumidores",
    shortTitle: "Bauman: vínculos fluidos e consumo",
    definition:
      "caracterização das sociedades contemporâneas pela fluidez de laços afetivos, carreiras instáveis e identidade mediada pelo consumo",
    mechanism:
      "Na modernidade líquida, instituições antes duráveis tornam-se flexíveis e efêmeras, e relações humanas passam a ser tratadas sob a lógica descartável da mercadoria.",
    exampleCase:
      "A busca incessante por novidades tecnológicas e validação em redes sociais alimenta insatisfação contínua e fragilidade nos compromissos comunitários.",
    realImpact:
      "A reflexão de Bauman estimula o debate sobre solidariedade, ética da responsabilidade e consumo consciente.",
    contrastingConcept: "estabilidade rígida de instituições tradicionais da modernidade sólida",
    distractors: [
      "A modernidade líquida descreve uma era marcada por empregos vitalícios e vínculos imutáveis.",
      "Para Bauman, a sociedade de consumidores satisfaz permanentemente os desejos logo na primeira compra.",
      "O conceito de liquidez refere-se exclusivamente à escassez física de água potável nas cidades.",
      "Na modernidade líquida, as identidades sociais tornam-se fixas e herdadas para toda a vida.",
      "Bauman afirma que a descartabilidade das relações fortalece o senso de pertencimento comunitário.",
      "O consumo contemporâneo independe da publicidade e da obsolescência programada.",
    ],
    keyDetail:
      "Modernidade líquida (Bauman) = transitoriedade, flexibilização do trabalho, fragilidade dos laços e consumo contínuo de identidades.",
  },
  {
    topic: "Democracia, mídia e desinformação",
    concept: "algoritmos, câmaras de eco e esfera pública digital",
    shortTitle: "Redes digitais, bolhas e debate democrático",
    definition:
      "reconfiguração do debate público por plataformas digitais cujos algoritmos priorizam engajamento emocional e reforço de crenças",
    mechanism:
      "Sistemas de recomendação tendem a agrupar usuários em câmaras de eco e acelerar a circulação de desinformação, fragmentando consensos factuais necessários à democracia.",
    exampleCase:
      "Notícias falsas sobre saúde pública ou processos eleitorais espalham-se rapidamente em grupos fechados quando falta verificação de fontes e educação midiática.",
    realImpact:
      "O letramento midiático, o jornalismo profissional e a transparência algorítmica são centrais para proteger a qualidade da esfera pública.",
    contrastingConcept: "circulação automática apenas de informações verificadas nas redes",
    distractors: [
      "Os algoritmos de redes sociais priorizam automaticamente a checagem científica acima do engajamento.",
      "Câmaras de eco ampliam a exposição cotidiana dos usuários a argumentos divergentes e fundamentados.",
      "A desinformação digital não produz impactos concretos na saúde pública nem nas eleições.",
      "A liberdade de expressão democrática equivale à validação factual de qualquer boato publicado.",
      "O letramento midiático consiste em abolir o acesso da população à internet.",
      "A esfera pública digital eliminou completamente assimetrias econômicas no alcance da comunicação.",
    ],
    keyDetail:
      "Câmaras de eco + priorização algorítmica do engajamento polarizado fragilizam o debate democrático e exigem letramento midiático.",
  },
  {
    topic: "Estado laico e pluralismo",
    concept: "laicidade estatal e liberdade religiosa",
    shortTitle: "Estado laico e respeito à diversidade de crenças",
    definition:
      "neutralidade confessional do Estado para assegurar liberdade igualitária a todas as religiões e a quem não professa crença religiosa",
    mechanism:
      "Ao não adotar religião oficial, o Estado laico impede a discriminação institucional contra religiões minoritárias — como as de matriz africana — e protege a liberdade de consciência.",
    exampleCase:
      "O combate à intolerância religiosa contra terreiros de candomblé e umbanda apoia-se na garantia constitucional de liberdade de culto e laicidade pública.",
    realImpact:
      "A laicidade não é oposição à religião: é a condição jurídica que permite a convivência pacífica entre diferentes crenças na esfera pública.",
    contrastingConcept: "Estado teocrático ou confessional que impõe uma única doutrina",
    distractors: [
      "Estado laico significa proibir cidadãos de professar qualquer fé religiosa na sociedade.",
      "A laicidade obriga o governo a financiar exclusivamente a religião com maior número de fiéis.",
      "Em um Estado laico, religiões de matriz africana têm menos proteção jurídica que outras crenças.",
      "A liberdade religiosa dispensa a separação entre instituições estatais e igrejas oficiais.",
      "O Estado laico impõe o ateísmo obrigatório nas escolas públicas e nos espaços comunitários.",
      "A Constituição de 1988 estabeleceu oficialmente o catolicismo como religião do Estado brasileiro.",
    ],
    keyDetail:
      "Estado laico ≠ Estado ateu: significa neutralidade estatal para proteger igualmente todas as crenças e descrenças.",
  },
  {
    topic: "Justiça socioambiental",
    concept: "racismo ambiental e desigualdade diante de desastres",
    shortTitle: "Justiça socioambiental e vulnerabilidade",
    definition:
      "distribuição desigual de riscos ambientais e danos climáticos que recaem mais intensamente sobre populações periféricas, negras e tradicionais",
    mechanism:
      "Lixões, indústrias poluentes e áreas de encosta ou várzea sujeitas a deslizamentos concentram-se desproporcionalmente em territórios habitados por grupos de menor renda e poder político.",
    exampleCase:
      "Enchentes extremas atingem de modo muito mais severo bairros sem drenagem urbana nem saneamento do que áreas centrais dotadas de infraestrutura completa.",
    realImpact:
      "A justiça socioambiental integra política climática, direito à cidade, saneamento básico e participação das comunidades afetadas nas decisões.",
    contrastingConcept: "impacto ambiental perfeitamente igualitário entre todas as classes",
    distractors: [
      "Desastres climáticos afetam com a mesma intensidade e capacidade de recuperação todas as faixas de renda.",
      "O conceito de justiça ambiental defende transferir indústrias poluentes para bairros periféricos.",
      "A falta de saneamento básico independe da desigualdade socioespacial nas metrópoles.",
      "Comunidades tradicionais e indígenas são as principais responsáveis pelas emissões industriais globais.",
      "A adaptação climática urbana dispensa participação popular e investimento em infraestrutura básica.",
      "O termo racismo ambiental descreve fenômenos naturais sem qualquer relação com escolhas urbanas.",
    ],
    keyDetail:
      "Os riscos ambientais e climáticos não são socialmente neutros: atingem desproporcionalmente populações vulnerabilizadas.",
  },
  {
    topic: "Estratificação e mobilidade social",
    concept: "desigualdade estrutural e mobilidade intergeracional",
    shortTitle: "Estratificação social e acesso a oportunidades",
    definition:
      "hierarquização duradoura de grupos segundo acesso desigual a renda, patrimônio, escolaridade e poder político",
    mechanism:
      "Diferentemente de sistemas fechados de castas, sociedades de classes admitem mobilidade formal, mas a concentração de patrimônio e o acesso desigual à educação básica limitam na prática a ascensão social.",
    exampleCase:
      "Estudos sociológicos mostram que a escolaridade e a renda dos pais ainda exercem forte influência sobre o percurso educacional e salarial dos filhos no Brasil.",
    realImpact:
      "Investimentos em educação pública de qualidade, tributação progressiva e proteção social ampliam a mobilidade social intergeracional.",
    contrastingConcept: "sistema rígido de castas definido irrevogavelmente pelo nascimento",
    distractors: [
      "Na sociedade de classes contemporânea, a origem familiar não exerce nenhuma influência nas oportunidades.",
      "Sistemas de castas caracterizam-se por alta mobilidade social por meio de escolarização livre.",
      "A tributação regressiva sobre o consumo reduz proporcionalmente a carga paga pelos mais pobres.",
      "Desigualdade social e pobreza extrema são sinônimos exatos de fenômenos puramente individuais.",
      "A mobilidade social ascendente prescinde de acesso à educação pública e ao emprego formal.",
      "A estratificação social existe somente em sociedades pré-industriais sem mercado de trabalho.",
    ],
    keyDetail:
      "Sociedades de classes permitem mobilidade em tese, mas fatores estruturais (educação, renda familiar, tributação) condicionam esse movimento.",
  },
];

const HUMANAS_SETTINGS = [
  "Em uma análise interdisciplinar de Ciências Humanas no estilo do ENEM,",
  "Ao interpretar processos históricos e sociais contemporâneos,",
  "Em um texto de apoio voltado à formação cidadã no ensino médio,",
  "A partir da Matriz de Referência de Ciências Humanas e suas Tecnologias,",
  "No exame crítico de documentos, teorias e fenômenos sociais,",
  "Em uma abordagem comparativa de dinâmicas políticas e culturais,",
  "Ao investigar transformações espaciais, históricas e institucionais,",
  "Considerando debates clássicos e contemporâneos das Ciências Humanas,",
  "Em um estudo de caso sobre sociedade, Estado e cultura,",
  "Na leitura crítica de processos sociais no Brasil e no mundo,",
];

export function buildHumanasStyleQuestions(includeExplanations: boolean): Question[] {
  const historia = finalizeStyleQuestions(
    buildConceptualDrafts(HISTORIA_THEMES, HUMANAS_SETTINGS, STYLE_SUBJECT_QUOTAS["História"]),
    {
      prefix: "his",
      area: "Ciências Humanas",
      subject: "História",
      day: 1,
      booklet: "Banco Estilo ENEM · História",
      seed: 202605,
    },
    includeExplanations,
  );
  const geografia = finalizeStyleQuestions(
    buildConceptualDrafts(GEOGRAFIA_THEMES, HUMANAS_SETTINGS, STYLE_SUBJECT_QUOTAS["Geografia"]),
    {
      prefix: "geo",
      area: "Ciências Humanas",
      subject: "Geografia",
      day: 1,
      booklet: "Banco Estilo ENEM · Geografia",
      seed: 202606,
    },
    includeExplanations,
  );
  const filosofia = finalizeStyleQuestions(
    buildConceptualDrafts(FILOSOFIA_THEMES, HUMANAS_SETTINGS, STYLE_SUBJECT_QUOTAS["Filosofia"]),
    {
      prefix: "fil",
      area: "Ciências Humanas",
      subject: "Filosofia",
      day: 1,
      booklet: "Banco Estilo ENEM · Filosofia",
      seed: 202607,
    },
    includeExplanations,
  );
  const sociologia = finalizeStyleQuestions(
    buildConceptualDrafts(SOCIOLOGIA_THEMES, HUMANAS_SETTINGS, STYLE_SUBJECT_QUOTAS["Sociologia"]),
    {
      prefix: "soc",
      area: "Ciências Humanas",
      subject: "Sociologia",
      day: 1,
      booklet: "Banco Estilo ENEM · Sociologia",
      seed: 202608,
    },
    includeExplanations,
  );
  return [...historia, ...geografia, ...filosofia, ...sociologia];
}

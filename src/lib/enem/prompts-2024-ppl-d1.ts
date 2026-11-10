import type { EditorialPrompt } from "./catalog-source.server";

// Adapted questions from the 2024 PPL and second application, day 1, yellow booklet 2.
export const PROMPTS_2024_PPL_D1: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  19: {
    title: "Exercício e saúde além da academia",
    prompt:
      "Desde os anos 1980, a divulgação das academias brasileiras passou a apresentar a boa forma como um meio individual de controlar riscos à saúde. As autoras consideram essa visão insuficiente. Elas propõem que as práticas corporais sejam discutidas junto com educação, trabalho, lazer e condições de vida da população. Que compreensão decorre dessa proposta?",
    options: [
      "Associar o exercício à prevenção de doenças.",
      "Adotar um estilo de vida ativo adequado à sociedade capitalista.",
      "Atribuir a saúde à melhora do condicionamento físico.",
      "Reconhecer a importância das academias e de suas inovações.",
      "Considerar os diversos fatores que favorecem condições de vida mais justas.",
    ],
    subject: "Educação Física",
    topic: "Cultura corporal e saúde",
  },
  22: {
    title: "Videogames que usam movimentos do corpo",
    prompt:
      "Os exergames são jogos virtuais comandados pelos movimentos do corpo. Eles aproveitam o interesse pelos videogames para colocar em prática habilidades motoras usadas em esportes, danças, lutas e ginásticas. Segundo o texto, que efeito resulta dessa combinação entre jogos digitais e exercício?",
    options: [
      "Aumenta a interação social entre jogadores.",
      "Reforça o treino voltado a competições.",
      "Diversifica as experiências corporais dos praticantes.",
      "Melhora os procedimentos cirúrgicos.",
      "Usa personagens para ensinar as táticas de um jogo.",
    ],
    subject: "Educação Física",
    topic: "Jogos e experiências corporais",
  },
  23: {
    title: "Uma palavra criada no contato entre línguas",
    prompt:
      "Na fronteira entre Brasil e Argentina, é comum morar de um lado e trabalhar do outro. Na fala de parte da população, o português e o espanhol se encontram e dão origem a formas do portunhol. Uma delas é «camiáu», usada para dizer caminhão e ausente das variedades de português e espanhol citadas na reportagem. O que esse exemplo revela?",
    options: [
      "Uma forma antiga do português brasileiro preservada por pessoas bilíngues.",
      "A criação de palavras próprias do comércio no português brasileiro.",
      "A necessidade de mudar a ortografia do espanhol.",
      "A diversidade linguística produzida pela convivência em regiões de fronteira.",
      "A variação de vocabulário do português entre estados brasileiros.",
    ],
    subject: "Português",
    topic: "Variação linguística",
  },
  24: {
    title: "Como verificar uma notícia antes de compartilhar",
    prompt:
      "Uma reportagem trata do alcance dos boatos em redes sociais e aplicativos de mensagens. Para ajudar o público a verificar o que recebe, ela divulga orientações do Conselho Nacional de Justiça: ler o texto completo, verificar quem o publicou e quando, e comparar a informação com outras fontes. Sobre o que a reportagem orienta o leitor?",
    options: [
      "Como se multiplicam sites de comportamento suspeito.",
      "Como agir diante da circulação de notícias falsas.",
      "Como usar ferramentas digitais de consulta popular.",
      "Como aplicar procedimentos técnicos a certas tecnologias.",
      "Como reconhecer boas práticas de comunicação em geral.",
    ],
    subject: "Português",
    topic: "Leitura crítica e notícias falsas",
  },
  27: {
    title: "Autoria e inteligência artificial na universidade",
    prompt:
      "Uma reportagem descreve uma turma universitária em Portugal na qual vários trabalhos tinham estruturas muito parecidas. O professor suspeitou do uso de uma ferramenta de IA. Ele havia permitido o uso como apoio, mas não para produzir o trabalho inteiro. A situação gerou discussões sobre autoria e sobre como escolas devem lidar com essas ferramentas. Que tipo de impacto a reportagem destaca?",
    options: [
      "Colaborativo, por aumentar o intercâmbio entre instituições de países diferentes.",
      "Teórico, por se apoiar na tradução de textos do inglês.",
      "Mercadológico, por exigir recursos para o aperfeiçoamento profissional.",
      "Normativo, por definir padrões de verificação das fontes.",
      "Pedagógico, por trazer novos desafios para o ensino.",
    ],
    subject: "Português",
    topic: "Interpretação de texto e autoria",
  },
  48: {
    title: "Cooperação internacional sobre migrações",
    prompt:
      "A Organização Internacional para as Migrações coordena uma rede das Nações Unidas dedicada à migração. Entre seus objetivos estão favorecer os deslocamentos regulares, reduzir os deslocamentos forçados ou irregulares e proteger os direitos das pessoas migrantes. Que motivo explica essa atuação em uma organização mais abrangente?",
    options: [
      "A ausência de instituições que tratem da mobilidade humana.",
      "O reconhecimento de novos desafios populacionais.",
      "O fortalecimento das políticas contra a fome.",
      "A coordenação das medidas de combate ao analfabetismo.",
      "A proximidade de diversos conflitos militares.",
    ],
    subject: "Geografia",
    topic: "Migrações",
  },
  58: {
    title: "Geolocalização e serviços no celular",
    prompt:
      "Durante muito tempo, determinar a posição de um ponto no planeta exigia profissionais especializados, instrumentos caros e cálculos demorados. Com os sistemas de posicionamento por satélite, uma pessoa pode obter sua localização em segundos usando um celular. Que mudança na oferta de serviços decorre dessa tecnologia?",
    options: [
      "A expansão dos serviços da indústria da beleza.",
      "A concentração das opções de lazer.",
      "A centralização dos serviços de segurança.",
      "A difusão de aplicativos de mobilidade.",
      "A distribuição de produtos de entretenimento.",
    ],
    subject: "Geografia",
    topic: "Cartografia e geolocalização",
  },
  69: {
    title: "Rosa Parks e o movimento por direitos civis",
    prompt:
      "Em 1955, no Alabama, a segregação racial reservava os lugares da frente dos ônibus para pessoas brancas. A costureira negra Rosa Parks foi presa por se recusar a ceder seu assento a um passageiro branco. Seu ato ganhou repercussão nacional. Que efeito político ele ajudou a produzir?",
    options: [
      "Reanimou a disputa militar entre os estados.",
      "Incentivou grupos oprimidos a se organizar politicamente.",
      "Ampliou as diferenças econômicas entre classes.",
      "Mostrou que as táticas pacíficas não funcionavam.",
      "Provocou a emigração forçada de parte da população.",
    ],
    subject: "História",
    topic: "Movimento por direitos civis",
  },
  78: {
    title: "Dragão do Mar e a luta pela abolição",
    prompt:
      "Um samba-enredo homenageia Chico da Matilde, conhecido como Dragão do Mar, e atribui a conquista da liberdade à ação de quem lutou por ela. Um texto histórico conta que, em 1881, ele liderou jangadeiros de Fortaleza que se recusaram a transportar pessoas escravizadas para outras províncias. Qual fator os dois textos destacam no processo de abolição?",
    options: [
      "A inovação das leis.",
      "A mobilização da sociedade.",
      "A formação para o trabalho no mar.",
      "A qualificação profissional.",
      "A organização do Estado.",
    ],
    subject: "História",
    topic: "Escravidão e abolição",
  },
  87: {
    title: "Memória dos moradores no Museu da Maré",
    prompt:
      "No Rio de Janeiro, o Museu da Maré reúne fotografias e objetos doados por moradores. Sua exposição permanente apresenta experiências como migração, trabalho e resistência. Também reconstrói em tamanho real uma palafita, tipo de moradia usado por muitas famílias no início da ocupação da região. Que propósito essa concepção de museu associa à preservação do patrimônio?",
    options: [
      "Mobilizar a cobertura jornalística de crimes.",
      "Conservar edifícios da engenharia civil.",
      "Manter a opinião pública.",
      "Definir uma identidade artística.",
      "Valorizar a diversidade de experiências históricas.",
    ],
    subject: "História",
    topic: "Patrimônio e memória",
  },
};

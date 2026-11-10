import type { Question } from "./catalog-source.server";

type EditorialPrompt = Required<Pick<Question, "title" | "prompt" | "options">>;

// Editorial summaries of the 2024 regular exam, first day, green booklet 4.
export const PROMPTS_2024_HUMANAS: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  46: {
    title: "Quem exerce o poder na democracia",
    prompt:
      "Em um texto da década de 1920, Ortega y Gasset distingue duas questões: quem tem autoridade para governar e até onde essa autoridade pode ir. Ao falar de democracia, ele se concentra na primeira e afirma que os cidadãos, em conjunto, devem participar das decisões públicas. Que princípio sustenta o poder nesse caso?",
    options: [
      "Soberania do povo.",
      "Divisão da sociedade em classes.",
      "Acumulação de capital.",
      "Proteção da propriedade.",
      "Centralização da administração.",
    ],
  },
  47: {
    title: "Adaptação climática nas cidades",
    prompt:
      "Ondas de calor, alagamentos e inundações têm se intensificado em cidades brasileiras. Um estudo propõe começar a adaptação pelas áreas mais vulneráveis e recorrer a soluções baseadas na natureza para reduzir esses riscos. Que medida atende a essa proposta?",
    options: [
      "Pintar novas faixas de sinalização.",
      "Queimar resíduos sólidos em incineradores.",
      "Criar parques abertos ao público.",
      "Construir mais edifícios altos nas áreas centrais.",
      "Instalar estacionamentos de uso privado.",
    ],
  },
  48: {
    title: "O poder de veto no Conselho de Segurança da ONU",
    prompt:
      "O Conselho de Segurança da ONU trata de questões ligadas à paz e à segurança internacional. Dos seus quinze integrantes, cinco têm assento permanente e podem impedir a aprovação de uma resolução por meio de veto. O que essa regra revela sobre as relações de poder entre os membros do Conselho?",
    options: [
      "Paridade entre as capacidades militares.",
      "Distribuição desigual de poder político.",
      "Consenso entre diversos centros de poder.",
      "Equilíbrio entre as posições estratégicas.",
      "Exercício conjunto da soberania nacional.",
    ],
  },
  49: {
    title: "Autonomia e controle no trabalho industrial",
    prompt:
      "Para Cornelius Castoriadis, uma fábrica deixaria de funcionar rapidamente se seus trabalhadores apenas obedecessem a ordens. A produção depende das decisões e da iniciativa deles, embora o sistema tente restringir essa iniciativa e tratá-los como peças da fábrica. Qual alternativa caracteriza a contradição descrita?",
    options: [
      "A tecnologia torna equipamentos obsoletos.",
      "A gestão se orienta pela administração de conflitos.",
      "A forma de organizar o trabalho produz alienação.",
      "A geração de riqueza deixa como resultado a igualdade de tratamento.",
      "A produtividade está associada à ampliação da autonomia.",
    ],
  },
  51: {
    title: "Reconhecimento das comunidades quilombolas",
    prompt:
      "Comunidades quilombolas de diferentes regiões do Brasil preservam vínculos com territórios de antigos quilombos e um patrimônio cultural próprio. Por muito tempo, receberam pouca atenção do poder público. Com a Constituição de 1988, que tipo de ação estatal passou a abranger essas comunidades e seus territórios?",
    options: [
      "Iniciativas de planejamento familiar.",
      "Projetos de mudança das práticas religiosas.",
      "Programas de habitação sustentável.",
      "Políticas de inclusão social.",
      "Medidas para uniformizar a educação.",
    ],
  },
  53: {
    title: "Mapas como instrumentos de poder",
    prompt:
      "Um pesquisador observa que, ao longo da história, quem encomendava mapas escolhia quais áreas e informações mereciam destaque. A melhoria das técnicas cartográficas atendia principalmente aos interesses dos grupos que exerciam poder. Qual função dos mapas o pesquisador enfatiza?",
    options: [
      "Preservar áreas naturais.",
      "Dar autonomia a grupos marginalizados.",
      "Valorizar novamente culturas reprimidas.",
      "Inverter hierarquias existentes.",
      "Manter o domínio de grupos sobre territórios.",
    ],
  },
  54: {
    title: "A xilogravura nos folhetos de cordel",
    prompt:
      "No início do século XX, os editores de cordel precisavam esperar mais de uma semana para que fotos ou desenhos virassem matrizes de impressão em Recife ou Fortaleza. Para abreviar o processo, passaram a encomendar a artesãos locais matrizes de madeira nas quais eram entalhadas figuras como cangaceiros, princesas e dragões. Em que aspecto dos folhetos essa técnica trouxe uma renovação?",
    options: [
      "Na prática de produzir notícias.",
      "No modo de narrar as histórias.",
      "Na estrutura industrial da região.",
      "Na apresentação visual das publicações.",
      "Nas tradições da cultura erudita.",
    ],
  },
  55: {
    title: "O Círio de Nazaré como patrimônio",
    prompt:
      "Realizado todos os anos em Belém, o Círio de Nazaré reúne práticas de devoção católica. Ladainhas e novenas marcaram seus primeiros anos, e a primeira procissão ocorreu em 1793. Ao longo de mais de dois séculos, a celebração incorporou diferentes práticas. Qual instrumento fundamenta o reconhecimento da festa como patrimônio?",
    options: [
      "Criação de políticas públicas municipais.",
      "Registro de uma prática cultural como bem imaterial.",
      "Tombamento de sítios arqueológicos privados.",
      "Proteção de elementos sagrados ligados à região.",
      "Classificação de celebrações cristãs oficiais.",
    ],
  },
  56: {
    title: "Salões e cafés no Iluminismo",
    prompt:
      "Na França iluminista, os salões aproximavam certos escritores da elite. Nos cafés, abertos a quem chegasse da rua, encontravam-se outros participantes da vida literária. Em ambos os espaços se discutiam textos e ideias. Qual efeito esses dois tipos de encontro tiveram?",
    options: [
      "Distinguir grupos de pensadores e ampliar a circulação de ideias.",
      "Apoiar revolucionários e perseguir a nobreza da região.",
      "Rejeitar poetisas e impedir o acesso das mulheres.",
      "Censurar cronistas e restringir o financiamento de publicações.",
      "Integrar artistas e ampliar as atividades comerciais da cidade.",
    ],
  },
  57: {
    title: "O conceito de rizoma na filosofia",
    prompt:
      "Deleuze e Guattari usam a ideia de rizoma para descrever um arranjo em que pontos de naturezas diferentes podem se conectar. Ao contrário de uma estrutura organizada por níveis, esse arranjo dispensa tanto uma autoridade central quanto caminhos determinados de antemão. Que característica da cultura contemporânea se aproxima desse modelo?",
    options: [
      "Permanência de uma estrutura fixa.",
      "Organização em torno de duas categorias opostas.",
      "Aplicação uniforme de mecanismos de controle.",
      "Convergência de opiniões para uma posição única.",
      "Diversidade de maneiras de estabelecer conexões.",
    ],
  },
  58: {
    title: "Educação e reconhecimento das mulheres",
    prompt:
      "No século XVIII, Mary Wollstonecraft criticou livros escritos por homens que ensinavam mulheres a conquistar admiração pela aparência e pela capacidade de agradar. Para ela, a educação deveria cultivar o entendimento, e as mulheres deveriam exigir respeito por suas capacidades e virtudes. Que reivindicação aparece nesse argumento?",
    options: [
      "Retomar a participação feminina na política.",
      "Igualar a remuneração de mulheres e homens.",
      "Dar maior valor ao papel das mulheres na sociedade.",
      "Distinguir características biológicas.",
      "Garantir que mulheres ocupem cargos públicos.",
    ],
  },
  61: {
    title: "Ética nas relações com pessoas com deficiência",
    prompt:
      "Uma pesquisa discute situações em que uma pessoa com deficiência dispõe de menos poder de decisão do que quem interage com ela. A vulnerabilidade pode aumentar quando se somam outras condições, como a menor autonomia de uma criança. Que orientação ética responde à situação descrita?",
    options: [
      "Cuidar das pessoas, protegê-las e reconhecer seu valor.",
      "Concentrar-se na compreensão, no perdão e na tolerância em relação aos responsáveis.",
      "Restringir e controlar as instituições envolvidas.",
      "Priorizar a criação de regras e a punição dos culpados.",
      "Voltar-se para si mesmo e tratar com indulgência quem age.",
    ],
  },
  62: {
    title: "Preconceito e credibilidade do testemunho",
    prompt:
      "Uma pessoa apresenta seu testemunho, mas quem a escuta dá menos crédito ao relato por preconceito ligado ao gênero ou à raça de quem fala. O julgamento recai sobre a identidade da pessoa, e o conteúdo do relato perde espaço. De acordo com a reflexão de Miranda Fricker, que tipo de injustiça se manifesta nessa situação?",
    options: [
      "Estética, pois impõe modelos de aparência física.",
      "Sensorial, pois dá preferência à percepção visual.",
      "Afetiva, pois impede a manifestação de sentimentos.",
      "Epistêmica, pois compromete a troca de conhecimentos.",
      "Econômica, pois mantém diferenças de renda e patrimônio.",
    ],
  },
  65: {
    title: "Conflitos e debates nos espaços públicos",
    prompt:
      "Em uma cidade, praças e outros espaços públicos permitem que grupos com posições diferentes tornem suas demandas visíveis. Os conflitos continuam existindo, mas podem ser discutidos e negociados diante de outras pessoas. Para qual processo essa característica é especialmente importante?",
    options: [
      "Praticar atividades de lazer.",
      "Vigiar a população.",
      "Eliminar a violência.",
      "Construir a democracia.",
      "Diversificar as formas de trabalho.",
    ],
  },
  66: {
    title: "Bartolomeu de Las Casas na América colonial",
    prompt:
      "Em uma narrativa sobre a colonização espanhola da América, Eduardo Galeano retrata duas reações ao bispo Bartolomeu de Las Casas. Para os senhores que dependiam do trabalho indígena nas minas e lavouras, o bispo era culpado por leis que limitavam a exploração dessa mão de obra. Para aqueles que sofriam os abusos, ele era alguém disposto a denunciá-los. Como essas posições opostas caracterizam o bispo?",
    options: [
      "Condenado pelos monarcas e admirado pelo clero local.",
      "Hostilizado pelos colonizadores e respeitado pelos povos indígenas.",
      "Desprezado pelos habitantes da colônia e celebrado pelas autoridades locais.",
      "Desacreditado pela metrópole e admirado pelos conquistadores espanhóis.",
      "Rejeitado pelos grupos excluídos e prestigiado pelos traficantes de pessoas escravizadas.",
    ],
  },
  68: {
    title: "Diversidade dentro de um movimento social",
    prompt:
      "Nos Estados Unidos, o Black Lives Matter questionou a ideia de que a luta antirracista devesse refletir apenas a experiência de homens negros heterossexuais. O movimento chamou a atenção para as experiências de mulheres negras, de pessoas negras LGBTQIA+ e de pessoas negras com deficiência, entre outras. Que reivindicação expressa essa postura?",
    options: [
      "Conservar direitos sociais já conquistados.",
      "Incluir as diferentes experiências presentes no grupo.",
      "Dar prioridade à preservação de culturas africanas.",
      "Defender princípios supremacistas.",
      "Manter os homens como centro do movimento.",
    ],
  },
  70: {
    title: "O comércio dos regatões na Amazônia",
    prompt:
      "No século XIX, comerciantes conhecidos como regatões navegavam pelos rios amazônicos levando utensílios, alimentos e tecidos a diferentes comunidades. Para abastecer as populações ribeirinhas, negociavam com povos indígenas, quilombolas, pequenos produtores e comerciantes locais. Além de fazer circular mercadorias, para que esse comércio contribuiu?",
    options: [
      "Para a abertura de caminhos de fuga pela mata.",
      "Para a oferta de empregos nas áreas de extração de látex.",
      "Para a difusão de fórmulas de remédios entre os ribeirinhos.",
      "Para a formação de redes de convivência e intercâmbio no interior do país.",
      "Para a criação de novos espaços de lazer nos territórios indígenas.",
    ],
  },
  71: {
    title: "Mães da Praça de Maio e a repressão na Argentina",
    prompt:
      "Durante a ditadura argentina, mães de pessoas desaparecidas passaram a caminhar em silêncio, com lenços brancos, na Praça de Maio, em Buenos Aires. Ao repetir a manifestação diante da sede do governo, deram repercussão internacional ao que acontecia com seus familiares. Que problema as mães denunciaram?",
    options: [
      "A violação de direitos humanos.",
      "A insegurança entre jovens da periferia.",
      "A aceitação da violência doméstica como normal.",
      "O agravamento das desigualdades sociais.",
      "A relativização de princípios democráticos.",
    ],
  },
  75: {
    title: "O engajamento de Chiquinha Gonzaga e Castro Alves",
    prompt:
      "Chiquinha Gonzaga se destacou como compositora e atuou em campanhas pelo fim da escravidão. Castro Alves escreveu poemas e peças em que a violência contra pessoas escravizadas ganhou destaque. Em que movimento convergiram essas duas atuações culturais?",
    options: [
      "Integralismo.",
      "Realismo literário.",
      "Abolicionismo.",
      "Política indigenista.",
      "Nacionalismo desenvolvimentista.",
    ],
  },
  77: {
    title: "Barreiras enfrentadas por refugiados",
    prompt:
      "Pessoas que atravessam fronteiras à força podem ser admitidas em um país e ainda encontrar barreiras para fazer parte da sociedade que as recebe. A distância entre ser admitido e participar da vida local prolonga a insegurança dessas pessoas. Que tipo de política pública ajuda a superar essa barreira?",
    options: [
      "Planejamento familiar.",
      "Separação territorial.",
      "Uniformização cultural.",
      "Diferenciação étnico-racial.",
      "Integração social e econômica.",
    ],
  },
  79: {
    title: "Da regra de ouro a um princípio moral",
    prompt:
      "Uma orientação de convivência presente em diferentes tradições pede que a pessoa considere como gostaria de ser tratada se estivesse no lugar de quem recebe sua ação. Entre as formulações filosóficas abaixo, qual se aproxima dessa regra?",
    options: [
      "Doutrina teleológica.",
      "Imperativo categórico.",
      "Pensamento utilitarista.",
      "Secularização inautêntica.",
      "Raciocínio baseado nas consequências.",
    ],
  },
  80: {
    title: "A chegada da pílula anticoncepcional ao Brasil",
    prompt:
      "A pílula anticoncepcional começou a ser comercializada nos Estados Unidos em 1960 e chegou ao Brasil em meio a discussões sobre o crescimento populacional e à expansão das farmacêuticas multinacionais. Que efeito social está ligado à difusão desse método contraceptivo naquele contexto?",
    options: [
      "Perda do papel dos médicos nas decisões ligadas à fecundidade.",
      "Abandono dos argumentos morais por iniciativa dos meios de comunicação estatais.",
      "Ampliação das discussões públicas sobre planejamento familiar.",
      "Concentração da pesquisa científica nas instituições privadas de saúde.",
      "Endurecimento das normas religiosas sobre a vida doméstica.",
    ],
  },
  82: {
    title: "O papel da floresta amazônica no ciclo da água",
    prompt:
      "Na Amazônia, árvores devolvem à atmosfera grandes volumes de água na forma de vapor. Em setembro de 2021, um monitoramento por satélite registrou a perda de mais de mil quilômetros quadrados de floresta na região. Considerando a contribuição da vegetação para a umidade do ar, qual processo tende a perder intensidade com o desmatamento?",
    options: [
      "A circulação regional dos ventos alísios.",
      "O aquecimento do solo da região.",
      "O nível médio da temperatura dos oceanos.",
      "A reflexão da radiação solar pela superfície.",
      "A formação de chuvas pela subida de ar quente e úmido.",
    ],
  },
  87: {
    title: "Abalos sísmicos no Chile e no Brasil",
    prompt:
      "Três notícias relatam tremores de magnitudes diferentes: 5,9 em Valparaíso, na costa chilena, 4,8 em Atalaia do Norte, no extremo oeste do Amazonas, e 3,0 no interior de São Paulo. O tremor no Amazonas foi associado à atividade da placa de Nazca. A posição das localidades em relação a qual feição geológica ajuda a explicar essa diferença?",
    options: [
      "Terrenos planos próximos ao litoral.",
      "Bacias no interior do continente.",
      "Limites onde uma placa tectônica mergulha sob outra.",
      "Áreas de desgaste e remoção de material do relevo.",
      "Encostas de inclinação acentuada.",
    ],
  },
  89: {
    title: "O rompimento da barragem de Fundão e o lugar vivido",
    prompt:
      "Em 2015, o rompimento da barragem de Fundão atingiu Bento Rodrigues e Paracatu, em Mariana (MG), e outras comunidades ao longo do rio. Ao fugir da lama, famílias deixaram para trás as casas e os lugares em que haviam construído suas trajetórias. Que consequência o relato destaca na relação dessas pessoas com o lugar onde viviam?",
    options: [
      "Flexibilização de critérios de proteção ambiental.",
      "Consolidação de identidades da região.",
      "Enfraquecimento dos laços afetivos com o lugar.",
      "Fim das atividades de exploração de recursos.",
      "Resgate de práticas transmitidas pelos antepassados.",
    ],
  },
};

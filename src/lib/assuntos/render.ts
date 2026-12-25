import type { Area } from "@/lib/enem/catalog";

export type AssuntoTopicSeed = {
  slug: string;
  name: string;
  subject: string;
  subjectSlug: string;
  area: Area;
  day: 1 | 2;
  eixo: string;
  competency: string;
  enemPattern: string;
  focus: string;
  keyRule: string;
  trap: string;
};

export type AssuntoRelatedRef = {
  slug: string;
  name: string;
  eixo: string;
};

function stripEndPeriod(text: string): string {
  return text.trim().replace(/\.+$/, "");
}

function capFirst(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function lowerFirstForClause(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  // Preserve acronyms and capitalized proper-noun openings
  if (
    /^(ENEM|SUS|ONU|PIB|IDH|TRI|DNA|RNA|ATP|CO₂|SO₂|NOₓ|Brasil|América|Europa|África|Ásia|Vargas|Idade|Guerra|Revolução|Constituição|Ditadura|República|Império|Grécia|Roma|Mesopotâmia|Egito|Feudalismo|Renascimento|Iluminismo|Modernismo|Barroco|Romantismo|Realismo|Parnasianismo|Simbolismo|Arcadismo|Trovadorismo|Quinhentismo|Humanismo|Pré-Modernismo|Pós-Modernismo|Ecologia|Genética|Citologia|Botânica|Física|Química|Biologia|Matemática|História|Geografia|Filosofia|Sociologia|Literatura|Português|Artes|Educação|Inglês|Espanhol)\b/.test(
      trimmed,
    )
  ) {
    return trimmed;
  }
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

export function buildAssuntoTitle(name: string): string {
  const full = `${name} no ENEM: resumo, como cai e como resolver | Focli`;
  if (full.length <= 72) return full;
  const medium = `${name} no ENEM: resumo e como cai | Focli`;
  if (medium.length <= 72) return medium;
  return `${name} no ENEM | Focli`;
}

export function buildAssuntoDescription(
  name: string,
  subject: string,
  day: 1 | 2,
  focus: string,
): string {
  const cleanFocus = stripEndPeriod(focus);
  const detailed = `Resumo de ${name} (${subject}) no ENEM: ${cleanFocus}, passo a passo de resolução, erros comuns e questões.`;
  if (detailed.length <= 160) return detailed;
  const concise = `Resumo de ${name} (${subject}) no ENEM: entenda como cai no ${day}º dia, conceito-chave, pegadinhas comuns e questões para praticar.`;
  if (concise.length <= 160) return concise;
  return `Guia de ${name} (${subject}) no ENEM: como cai no ${day}º dia, passo a passo, erros comuns e questões para praticar.`;
}

export function buildAssuntoQuickAnswer(topic: AssuntoTopicSeed): string {
  const focus = stripEndPeriod(topic.focus);
  const rule = stripEndPeriod(topic.keyRule);
  const trap = stripEndPeriod(topic.trap);
  return `${topic.name} (${topic.subject}, eixo de ${topic.eixo}) é cobrado no ${topic.day}º dia do ENEM em questões sobre ${focus}. Para acertar na prova, lembre-se: ${rule} — evitando o erro recorrente de ${trap}.`;
}

function buildSteps(topic: AssuntoTopicSeed): readonly [string, string, string, string] {
  const focus = stripEndPeriod(topic.focus);
  const rule = stripEndPeriod(topic.keyRule);
  const trap = stripEndPeriod(topic.trap);

  if (topic.area === "Matemática") {
    return [
      `Leia primeiro o comando final da questão para identificar exatamente qual grandeza, unidade ou relação de **${topic.name}** está sendo pedida.`,
      `Extraia do enunciado, gráfico ou tabela apenas os dados numéricos necessários para ${focus}, padronizando todas as unidades antes de montar a conta.`,
      `Aplique a relação central do tema: ${rule}.`,
      `Revise a resposta final verificando a ordem de grandeza e conferindo se você não caiu na armadilha de ${trap}.`,
    ];
  }
  if (topic.subject === "Física" || topic.subject === "Química") {
    return [
      `Identifique o fenômeno ou processo descrito no texto-base ligado a **${topic.name}** e anote as grandezas fornecidas com suas unidades no SI.`,
      `Conecte os dados experimentais, gráficos ou equações ao recorte cobrado (${focus}) antes de iniciar qualquer cálculo ou balanço.`,
      `Use o princípio fundamental do conteúdo: ${rule}.`,
      `Valide a coerência física ou química do resultado e descarte alternativas construídas sobre ${trap}.`,
    ];
  }
  if (topic.subject === "Biologia") {
    return [
      `Leia o comando da questão para saber se a prova pede a causa biológica, a consequência ecológica/fisiológica ou uma intervenção ligada a **${topic.name}**.`,
      `Localize no texto-base, esquema ou gráfico as evidências sobre ${focus}, separando dado observado de hipótese.`,
      `Aplique o conceito biológico central: ${rule}.`,
      `Elimine alternativas teleológicas ou distorcidas, conferindo especialmente se o item explora ${trap}.`,
    ];
  }
  if (topic.subject === "Inglês" || topic.subject === "Espanhol") {
    return [
      `Leia o comando e as alternativas em português primeiro para direcionar a busca no texto original sobre **${topic.name}**.`,
      `Observe título, fonte, gênero e palavras-chave que sustentam ${focus}, sem traduzir palavra por palavra.`,
      `Aplique a estratégia central de leitura: ${rule}.`,
      `Confirme a alternativa diretamente no trecho correspondente do texto para evitar ${trap}.`,
    ];
  }
  if (topic.area === "Linguagens") {
    return [
      `Comece pelo comando da questão para identificar o recorte analisado em **${topic.name}** (efeito de sentido, função social, recurso expressivo ou intenção comunicativa).`,
      `Volte ao texto-base, obra ou campanha observando autoria, gênero, data e pistas textuais relacionadas a ${focus}.`,
      `Apoie sua escolha no critério central do assunto: ${rule}.`,
      `Descarte alternativas que extrapolam o texto ou reproduzem o erro clássico de ${trap}.`,
    ];
  }
  return [
    `Leia o comando e a referência bibliográfica da fonte (autor, data e contexto) para situar **${topic.name}** no recorte cobrado.`,
    `Sublinhe no texto-base, mapa ou charge os elementos concretos relacionados a ${focus}, sem substituir o argumento do texto por opiniões genéricas.`,
    `Aplique o eixo analítico principal do tema: ${rule}.`,
    `Elimine distratores anacrônicos, reducionistas ou baseados em ${trap}.`,
  ];
}

function buildAreaTrap(topic: AssuntoTopicSeed): string {
  if (topic.area === "Matemática") {
    return "Ignorar a conversão de unidades (cm para m, minutos para horas, litros para m³) ou responder um valor intermediário em vez do que o comando pediu.";
  }
  if (topic.area === "Ciências da Natureza") {
    return "Decorar fórmulas ou nomes isolados sem interpretar o fenômeno descrito no texto-base, nos gráficos ou nas condições experimentais.";
  }
  if (topic.subject === "Inglês" || topic.subject === "Espanhol") {
    return "Confiar em falsos cognatos ou em conhecimento prévio sobre o assunto quando a resposta correta está ancorada no argumento específico do texto.";
  }
  if (topic.area === "Linguagens") {
    return "Escolher uma alternativa que parece verdadeira fora da prova, mas que não corresponde ao propósito comunicativo nem às marcas do texto-base.";
  }
  return "Fazer leituras anacrônicas ou generalizações sem considerar o contexto histórico, territorial, conceitual ou institucional indicado na fonte.";
}

export function buildAssuntoFaq(topic: AssuntoTopicSeed): [string, string][] {
  const focus = stripEndPeriod(topic.focus);
  const rule = capFirst(stripEndPeriod(topic.keyRule));
  const trap = stripEndPeriod(topic.trap);
  const pattern = lowerFirstForClause(stripEndPeriod(topic.enemPattern));

  return [
    [
      `Como ${topic.name} costuma ser cobrado no ENEM?`,
      `Em ${topic.subject} (${topic.day}º dia do ENEM), ${topic.name} aparece dentro do eixo ${topic.eixo} cobrando ${focus}. Os enunciados costumam explorar ${pattern}.`,
    ],
    [
      `Qual é o conceito principal para acertar questões de ${topic.name}?`,
      `${rule}. Dominar esse ponto ajuda a conectar o enunciado às competências da matriz (${topic.competency}) sem perder tempo com distrações.`,
    ],
    [
      `Qual é o erro mais comum em ${topic.name} no ENEM?`,
      `A pegadinha mais frequente nas alternativas distratoras é ${trap}. Ao revisar o item, confirme sempre o que o comando final exige e registre a falha no seu caderno de erros.`,
    ],
  ];
}

export function renderAssuntoBody(
  topic: AssuntoTopicSeed,
  related: readonly AssuntoRelatedRef[],
): string {
  const quickAnswer = buildAssuntoQuickAnswer(topic);
  const steps = buildSteps(topic);
  const faq = buildAssuntoFaq(topic);
  const focus = stripEndPeriod(topic.focus);
  const rule = stripEndPeriod(topic.keyRule);
  const trap = stripEndPeriod(topic.trap);
  const pattern = capFirst(stripEndPeriod(topic.enemPattern));
  const areaQuery = encodeURIComponent(topic.area);

  const relatedLinks = related
    .map((sibling) => `- [${sibling.name} no ENEM](/assuntos/${sibling.slug}) — ${sibling.eixo}`)
    .join("\n");

  const faqMarkdown = faq.map(([question, answer]) => `### ${question}\n\n${answer}`).join("\n\n");

  return [
    `# ${topic.name} no ENEM: resumo, como cai e como resolver`,
    "",
    `> **Resposta rápida:** ${quickAnswer}`,
    "",
    "| Aspecto | Detalhe para o ENEM |",
    "| --- | --- |",
    `| Área do conhecimento | ${topic.area} |`,
    `| Matéria | ${topic.subject} |`,
    `| Eixo temático | ${topic.eixo} |`,
    `| Dia de aplicação | ${topic.day}º dia de prova |`,
    `| Matriz de referência | ${topic.competency} |`,
    `| Foco nas questões | ${capFirst(focus)} |`,
    "",
    `## O que é ${topic.name} e o que você precisa dominar`,
    "",
    `No ENEM, **${topic.name}** integra o conteúdo de **${topic.subject}** na área de ${topic.area}, especificamente no eixo de **${topic.eixo}**. Em vez de cobrar definições soltas, a prova avalia como você mobiliza ${focus} para interpretar situações-problema reais.`,
    "",
    `**Ponto-chave para fixar:** ${rule}. Esse princípio orienta a leitura do enunciado e ajuda a cumprir o que a matriz exige em ${topic.competency}.`,
    "",
    `## Como ${topic.name} cai no ENEM`,
    "",
    `As questões desse eixo seguem um perfil recorrente no ${topic.day}º dia. ${pattern}. Ao encontrar um item sobre **${topic.name}**, observe como os dados do texto-base se conectam ao comando final antes de olhar as alternativas.`,
    "",
    `Na distribuição de dificuldades pela TRI, itens bem resolvidos desse tema combinam leitura atenta do contexto com aplicação direta de **${topic.name}**, sem exigir memorização excessiva quando o raciocínio central está claro.`,
    "",
    `## Passo a passo para resolver questões de ${topic.name}`,
    "",
    `1. ${steps[0]}`,
    `2. ${steps[1]}`,
    `3. ${steps[2]}`,
    `4. ${steps[3]}`,
    "",
    `## Erros comuns e pegadinhas em ${topic.name}`,
    "",
    `- **Armadilha principal do tema:** ${capFirst(trap)}.`,
    `- **Armadilha recorrente da área (${topic.area}):** ${buildAreaTrap(topic)}`,
    "- **Revisão sem registro:** errar o mesmo padrão de questão em semanas seguidas por não anotar a causa do erro no seu [Caderno de Erros para o ENEM](/materiais/caderno-de-erros-enem).",
    "",
    "## Continue sua revisão e pratique",
    "",
    relatedLinks,
    `- [Ver todos os assuntos de ${topic.subject} no ENEM](/assuntos/materia/${topic.subjectSlug})`,
    `- [Praticar questões de ${topic.area} no banco da Focli](/questoes?area=${areaQuery})`,
    "- [Como estudar por questões para o ENEM](/materiais/como-estudar-por-questoes-enem) e [Plano de estudos para o ENEM](/plano-de-estudos-enem)",
    "",
    `## Perguntas frequentes sobre ${topic.name} no ENEM`,
    "",
    faqMarkdown,
  ].join("\n");
}

export function renderAssuntoMarkdownDocument(
  topic: AssuntoTopicSeed,
  related: readonly AssuntoRelatedRef[],
  dates: { datePublished: string; dateModified: string },
): string {
  const title = buildAssuntoTitle(topic.name);
  const description = buildAssuntoDescription(topic.name, topic.subject, topic.day, topic.focus);
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `slug: ${JSON.stringify(topic.slug)}`,
    `name: ${JSON.stringify(topic.name)}`,
    `subject: ${JSON.stringify(topic.subject)}`,
    `subjectSlug: ${JSON.stringify(topic.subjectSlug)}`,
    `area: ${JSON.stringify(topic.area)}`,
    `eixo: ${JSON.stringify(topic.eixo)}`,
    `day: ${topic.day}`,
    `competency: ${JSON.stringify(topic.competency)}`,
    `datePublished: ${JSON.stringify(dates.datePublished)}`,
    `dateModified: ${JSON.stringify(dates.dateModified)}`,
    `related: [${related.map((item) => JSON.stringify(item.slug)).join(", ")}]`,
    "---",
  ].join("\n");

  return `${frontmatter}\n\n${renderAssuntoBody(topic, related)}\n`;
}

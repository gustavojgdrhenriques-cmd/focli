type EditorialPrompt = {
  title: string;
  prompt: string;
  options: [string, string, string, string, string];
};

export const PROMPTS_2024_NATUREZA: Partial<Record<number, EditorialPrompt>> = {
  97: {
    title: "Do sódio dissolvido à massa de sal",
    prompt:
      "Duas colheres pequenas de sal de cozinha, com massas iguais, forneceram todo o sódio de uma solução de 2 L. A concentração de íons sódio é de 1,4 mg/mL. Considere as massas molares de 58,5 g/mol para o NaCl e de 23 g/mol para o Na. Qual é a massa aproximada de NaCl em uma das colheres?",
    options: ["0,7 g", "1,8 g", "2,8 g", "3,6 g", "7,0 g"],
  },
  99: {
    title: "A sirene e o radar na aproximação",
    prompt:
      "Uma ambulância com a sirene ligada se aproxima de uma pessoa que opera um radar parado. O radar emite ondas de rádio de frequência f₀. Elas se refletem na ambulância e retornam ao detector com frequência fᵣ. Durante a aproximação, como a pessoa ouve a sirene em relação ao som emitido, e como fᵣ se compara a f₀?",
    options: [
      "Som mais grave, com fᵣ < f₀.",
      "Som mais agudo, com fᵣ < f₀.",
      "Som mais agudo, com fᵣ = f₀.",
      "Som mais agudo, com fᵣ > f₀.",
      "Som mais grave, com fᵣ > f₀.",
    ],
  },
  102: {
    title: "Como o milho preserva o sabor doce",
    prompt:
      "Para manter o sabor doce do milho recém-colhido, uma agricultora deixou as espigas por alguns minutos em água fervente e depois as transferiu para água gelada. Com o tratamento, parte da glicose que normalmente viraria amido permaneceu nos grãos. Qual efeito explica esse resultado?",
    options: [
      "O calor desnaturou as enzimas.",
      "O resfriamento converteu os nutrientes.",
      "A mudança brusca de temperatura degradou as reservas nutritivas.",
      "A fervura bloqueou a entrada de oxigênio.",
      "A variação de temperatura retirou água dos grãos.",
    ],
  },
  105: {
    title: "Onde se acumulam poluentes lipossolúveis",
    prompt:
      "Microplásticos podem se associar a poluentes orgânicos persistentes e apolares, como derivados de pesticidas que se dissolvem em gordura. Em vertebrados, em que tecido essa associação tende a se acumular?",
    options: ["Ósseo.", "Nervoso.", "Epitelial.", "Adiposo.", "Sanguíneo."],
  },
  108: {
    title: "Mudanças nas comunidades agroflorestais",
    prompt:
      "Para recuperar uma pastagem degradada, um sistema agroflorestal começa com árvores nativas e culturas anuais que geram renda. Depois, arbustos e trepadeiras são introduzidos em etapas planejadas. A composição e a estrutura da comunidade vegetal mudam gradualmente, e o ambiente se torna mais diverso. A qual processo natural essa transformação se assemelha?",
    options: [
      "Rotação de culturas.",
      "Sucessão ecológica.",
      "Coevolução entre espécies.",
      "Adaptação por seleção.",
      "Convergência adaptativa.",
    ],
  },
  109: {
    title: "Fibras musculares e desempenho olímpico",
    prompt:
      "Os músculos esqueléticos têm fibras lentas, ou vermelhas, ricas em mitocôndrias e bem irrigadas, e fibras rápidas, ou brancas, com menos mitocôndrias e menor irrigação. Um atleta tem mais fibras brancas do que vermelhas. Em qual prova olímpica essa característica mais o favorece?",
    options: [
      "Triatlo.",
      "Salto em altura.",
      "Marcha atlética.",
      "Maratona aquática.",
      "Ciclismo em estrada.",
    ],
  },
};

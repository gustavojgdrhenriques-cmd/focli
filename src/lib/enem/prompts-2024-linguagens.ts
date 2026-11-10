import type { Question } from "./catalog-source.server";

type EditorialPrompt = Required<Pick<Question, "title" | "prompt" | "options">>;

// Editorial summaries from the 2024 regular exam, first day, green booklet 4.
export const PROMPTS_2024_LINGUAGENS: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  8: {
    title: "Voz e estilo nos sambas de Adoniran",
    prompt:
      "Uma crônica conta que as letras de Adoniran Barbosa causavam estranhamento em parte do meio musical. O compositor usava de propósito formas como “nóis vai” e “nóis fizemo”, e muitos ouvintes se reconheciam nesse jeito de falar. Que aspecto do uso da língua levou parte do meio musical a rotular essas formas como erros?",
    options: [
      "O uso reproduzia a linguagem dos comediantes da época.",
      "O uso tornava as canções difíceis de entender.",
      "O uso revelava falta de estilo nas letras.",
      "O uso limitava a criação poética do compositor.",
      "O uso se afastava da norma-padrão da época.",
    ],
  },
  19: {
    title: "Um teclado para línguas indígenas",
    prompt:
      "Para traduzir as instruções de um jogo de tabuleiro para o tukano, uma professora do Amazonas usou o Linklado. O programa permite digitar letras e combinações de acentos ausentes de muitos teclados. A equipe do projeto observa que escrever na língua materna ajuda a preservá-la. Qual contribuição do aplicativo o texto destaca?",
    options: [
      "Criar novos fonemas para as línguas indígenas no meio digital.",
      "Ampliar o acesso à escrita nas línguas dos povos originários.",
      "Adaptar as regras de jogos de tabuleiro criados por povos indígenas.",
      "Divulgar métodos de tradução de línguas indígenas.",
      "Ensinar português às comunidades indígenas.",
    ],
  },
  20: {
    title: "Participação nas lutas escolares",
    prompt:
      "Competições, transmissões esportivas e turmas em academias mostram que a presença de mulheres nas lutas tem crescido. Uma pesquisa, porém, observou menor participação das meninas nas aulas de Educação Física. Na escola estudada, estudantes disseram que essa prática combinaria mais com os interesses dos meninos. Que fator ajuda a explicar a diferença?",
    options: [
      "O tratamento da luta como esporte competitivo.",
      "A associação da luta ao universo masculino.",
      "A maneira como a mídia cobre as lutas.",
      "A forma como se ensina essa atividade.",
      "O pouco espaço que a Educação Física dá ao tema.",
    ],
  },
  22: {
    title: "Uma releitura de Dom Casmurro",
    prompt:
      "Ao apresentar seu livro, Domício Proença Filho recorda o impacto que Dom Casmurro teve sobre ele na adolescência. Conta que se indignou ao ler a versão de Bentinho, em que Capitu não pôde se defender. Depois de mencionar suas releituras e a recepção crítica do romance, revela que, no novo livro, Capitu contará sua versão depois de morrer, como Brás Cubas. Como o autor organiza o texto para apresentar sua releitura?",
    options: [
      "Relaciona pontos centrais do romance e reafirma o ponto de vista da obra original.",
      "Expõe interpretações dos críticos e propõe uma nova avaliação de cada uma.",
      "Apresenta episódios importantes da história e depois reúne razões para contestá-los.",
      "Justifica sua abordagem inicial e depois reconsidera a escolha.",
      "Apresenta o enredo a partir de sua experiência de leitor e, ao final, revela quem narrará a nova versão.",
    ],
  },
  35: {
    title: "Dois percursos na arte afro-brasileira",
    prompt:
      "Um texto sobre arte afro-brasileira compara Mestre Didi, criado na tradição religiosa nagô da Bahia, e Carybé, nascido na Argentina e naturalizado brasileiro. Carybé se aproximou do candomblé e criou representações de orixás que ficaram conhecidas no Brasil. Mestre Didi produziu obras a partir de outro percurso. Que traço da arte afro-brasileira esses exemplos evidenciam?",
    options: [
      "O estranhamento dos artistas ao incorporar tradições religiosas de matriz africana.",
      "A separação entre as raízes africanas e as formas artísticas de outras culturas.",
      "O retrato das religiões de matriz africana como se fossem todas iguais.",
      "A relação entre a trajetória de cada artista e as referências estéticas de matriz africana.",
      "A repetição dos mesmos temas e modos de produção nas obras dos artistas citados.",
    ],
  },
};

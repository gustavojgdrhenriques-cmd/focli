import type { EditorialPrompt } from "./catalog-source.server";

// Adapted English reading passages and tasks from the 2022 digital exam.
export const PROMPTS_2022_DIGITAL_ENGLISH: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  1: {
    title: "Memórias de uma infância cubana em Miami",
    prompt: "Que aspecto da experiência do autor ganha destaque nesse relato?",
    options: [
      "O nível do ensino formal oferecido em Miami.",
      "O prestígio da cultura de Cuba em todo o país.",
      "O acesso à formação profissional na cidade de Miami.",
      "A experiência de inserção dos cubanos nos Estados Unidos.",
      "O fortalecimento dos laços familiares nas comunidades dos EUA.",
    ],
    passage:
      "Before I was born, my family left Cuba for Spain. I was born in Madrid, and within two months we moved again, first to New York and later to Miami. In the 1970s, many Cubans in Miami lived in a close community shaped by exile. At school and around town, most of the people I met were Cuban. I rarely felt like an outsider, and children with surnames such as Dawson or O’Neil were sometimes the ones classmates teased.",
  },
  2: {
    title: "Expectativas amorosas em duas épocas",
    prompt: "Qual é o objetivo do texto ao abordar relações amorosas?",
    options: [
      "Questionar os papéis de gênero nos casamentos atuais.",
      "Destacar a formação escolar na escolha de parceiros.",
      "Comparar as expectativas sobre parceiros amorosos em dois períodos.",
      "Discutir o uso de aplicativos para marcar encontros.",
      "Defender a aparência física como critério de escolha.",
    ],
    passage:
      "In Jane Austen’s time, a wealthy estate made a single man more attractive, while a single woman was expected to know languages and perform music. Good looks helped both. On dating apps today, people carefully select their photos and write profiles to attract interest. They also notice signs of status in other people’s profiles, such as a good job or an expensive car. The technology may be new, but money and looks still matter when people assess potential partners.",
  },
  4: {
    title: "Uma leitura sobre o Instagram",
    prompt: "A palavra inglesa “downsides” introduz a ideia de que o Instagram pode",
    options: [
      "oferecer ferramentas para fotografar.",
      "tornar públicos os problemas dos usuários.",
      "incentivar a aceitação por parte dos seguidores.",
      "contribuir para a ansiedade entre adolescentes.",
      "aproximar pessoas de várias partes do mundo.",
    ],
    passage:
      "On Instagram, users share photos and videos, explore posts from around the world, and see reactions to their own posts. But there are downsides. People tend to post the best parts of their lives and leave out their troubles. Teenagers who compare their everyday lives with those posts may feel inadequate or more anxious, especially if they use likes and followers as signs of acceptance.",
  },
};

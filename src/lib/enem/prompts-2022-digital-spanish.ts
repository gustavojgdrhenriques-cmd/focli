import type { EditorialPrompt } from "./catalog-source.server";

// Adapted Spanish reading passages and tasks from the 2022 digital exam.
export const PROMPTS_2022_DIGITAL_SPANISH: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  1: {
    title: "Um cartaz sobre línguas originárias",
    passage:
      "En un cartel mexicano del Instituto Nacional de Lenguas Indígenas aparecen un proverbio en zapoteco y un dibujo estilizado. El texto final dice que las lenguas originarias forman parte de la vida del país. También señala que hablarlas y respetarlas ayuda a cuidar el patrimonio nacional.",
    prompt: "Qual é a função social desse cartaz?",
    options: [
      "Divulgar a arte visual dos povos indígenas do México.",
      "Recuperar a literatura popular escrita em zapoteco.",
      "Questionar o que a população mexicana conhece sobre as línguas indígenas.",
      "Dar destaque à atuação do governo na conservação das línguas do país.",
      "Defender a preservação das línguas originárias para manter a diversidade linguística do México.",
    ],
  },
  2: {
    title: "O celular e as lembranças pessoais",
    passage:
      "Después de un viaje, el narrador hace unas fotos. Aunque había desactivado las alertas, el teléfono emite un aviso y presenta una de esas imágenes como un recuerdo nuevo. Al narrador le molesta que una máquina se crea capaz de decidir cuáles son sus recuerdos. Espera sobrevivir al aparato y conservar los recuerdos que él quiera.",
    prompt: "A que se dirige a crítica do narrador?",
    options: [
      "Ao conhecimento que as pessoas têm sobre a tecnologia.",
      "Ao uso do telefone de outra pessoa sem permissão.",
      "Ao funcionamento de recursos tecnológicos ultrapassados.",
      "À interferência do celular nas escolhas de quem o usa.",
      "À falta de informações para configurar os alertas do aparelho.",
    ],
  },
  3: {
    title: "Formas de nomear a amizade",
    passage:
      "En barrios de La Habana, a un amigo se le puede decir «mi tierra» o «mi sangre». En Caracas se usan «mi pana» y «mi llave». El narrador relaciona «pana» con el pan que alimenta. Para explicar «llave», recuerda que, durante la represión en Buenos Aires, Mario Benedetti llevaba las llaves de varias casas de amigos donde podía ponerse a salvo.",
    prompt: "Que fator explica, no texto, o sentido dessas diferentes formas de chamar um amigo?",
    options: [
      "As características próprias dos bairros periféricos hispano-americanos.",
      "A força da ligação espiritual entre amigos.",
      "O papel que a amizade assume em diferentes situações.",
      "O costume de reunir os amigos para uma refeição.",
      "Os diferentes graus de intimidade entre amigos.",
    ],
  },
  4: {
    title: "A infância em um amanhã sem sol",
    passage:
      "En una canción, mientras el narrador busca palabras para escribir, unos niños sueñan con un hogar, esquivan disparos, duermen en la calle, piden dinero y limpian parabrisas a cambio de comida o de unas monedas. La compasión, en cambio, parece estar lejos, ocupada en preparar un pesebre navideño. La canción termina con la imagen de «un mañana sin sol».",
    prompt: "No contexto da canção, a que se dirige a crítica sugerida pela imagem final?",
    options: [
      "À indiferença diante da situação das crianças que vivem nas ruas.",
      "À violência que marca a rotina das grandes cidades.",
      "Ao incentivo à mendicância nos centros urbanos.",
      "Ao crescimento do trabalho informal.",
      "À falta de atendimento adequado nos serviços de saúde.",
    ],
  },
  5: {
    title: "Maternidade durante a pandemia",
    passage:
      "En un cartel de un colectivo de mujeres, el cierre de escuelas y guarderías durante la pandemia aparece como un motivo por el que aumentó el trabajo de las madres. El texto también cuestiona la idea de que las mujeres nacen preparadas para asumir el cuidado con pocos recursos. Al final, afirma que la «crianza» no es tarea para una persona sola y que hace falta una «tribu» para ejercer la maternidad.",
    prompt: "Que ideia a associação entre «crianza» e «tribu» comunica?",
    options: [
      "A importância de uma rede de apoio para as mães na criação dos filhos.",
      "A desigualdade entre as tarefas de mães de diferentes classes sociais.",
      "O fechamento de escolas e creches durante a pandemia.",
      "A valorização da visão romantizada da dedicação das mães à educação dos filhos.",
      "A proteção das crianças que o isolamento das famílias proporcionava.",
    ],
  },
};

export type MockDifficulty = "facil" | "media" | "dificil";

type Rating = { level: MockDifficulty; rationale: string };

// Estimativa editorial baseada no enunciado e na resolução revisada.
// Fácil: uma relação ou leitura direta. Média: duas etapas ou inferência.
// Difícil: coordena conceitos, restrições ou várias etapas. Não é TRI/Inep.
const levels = {
  "2024-regular-d2-cd7-140": [
    "media",
    "Combina porcentagens com bases distintas e compara faixas.",
  ],
  "2022-digital-d2-cd5-136": [
    "dificil",
    "Coordena média ponderada, reajustes e um teto para o total.",
  ],
  "2024-ppl-d1-cd2-49": [
    "media",
    "Distingue duas dimensões da mudança no texto e aplica um conceito.",
  ],
  "2020-reaplicacao-d2-cd7-91": [
    "media",
    "Relaciona movimento vertical, duração e alcance horizontal.",
  ],
  "2024-regular-d1-cd4-7": ["media", "Interpreta uma imagem poética além do sentido literal."],
  "2022-digital-d2-cd5-137": ["media", "Converte unidades de tempo antes de comparar duas taxas."],
  "2022-digital-d2-cd5-138": [
    "media",
    "Distingue as duas escalas de tempo e faz conversões sucessivas.",
  ],
  "2022-digital-d2-cd5-140": ["media", "Compara duas estimativas com bases percentuais distintas."],
  "2022-digital-d2-cd5-142": [
    "dificil",
    "Compara cinco sólidos combinando escalas de raio, área e altura.",
  ],
  "2022-digital-d2-cd5-143": [
    "dificil",
    "Cruza dois gráficos, escalas e razões para vários períodos.",
  ],
  "2022-digital-d2-cd5-144": ["facil", "Aplica uma potência de dez a uma quantidade dada."],
  "2022-digital-d2-cd5-147": ["dificil", "Combina escala de volume com uma mudança de quantidade."],
  "2022-digital-d2-cd5-148": [
    "dificil",
    "Inverte uma relação quadrática sob uma restrição de volume.",
  ],
  "2022-digital-d2-cd5-149": ["media", "Recupera uma base percentual a partir do valor final."],
  "2022-digital-d2-cd5-155": [
    "dificil",
    "Resolve relações lineares e verifica uma restrição inteira.",
  ],
  "2024-regular-d2-cd7-91": ["media", "Distingue energia e quantidade de movimento no sistema."],
  "2024-regular-d2-cd7-94": [
    "dificil",
    "Compara grupos químicos, transferência de próton e estabilidade.",
  ],
  "2024-regular-d2-cd7-95": [
    "media",
    "Relaciona a técnica de laboratório às etapas de expressão gênica.",
  ],
  "2024-regular-d2-cd7-97": [
    "dificil",
    "Encadeia conversão de unidades, concentração e estequiometria.",
  ],
  "2024-regular-d2-cd7-99": [
    "dificil",
    "Compara ondas sonoras e refletidas em uma mesma situação.",
  ],
  "2024-regular-d2-cd7-102": [
    "facil",
    "Aplica um efeito biológico diretamente ao tratamento descrito.",
  ],
  "2024-regular-d2-cd7-109": [
    "facil",
    "Compara as características apresentadas com tipos de esforço.",
  ],
  "2024-regular-d2-cd7-118": ["media", "Relaciona pH e deslocamento de um equilíbrio químico."],
  "2024-ppl-d2-cd7-91": ["media", "Cruza linhas e colunas e calcula diferenças para comparação."],
  "2024-ppl-d2-cd7-99": ["facil", "Reconhece uma relação ecológica no cenário dado."],
  "2024-regular-d1-cd4-1-en": [
    "media",
    "Interpreta a função de um conector no contexto de uma letra.",
  ],
  "2024-regular-d1-cd4-5-es": [
    "media",
    "Distingue o percurso pessoal da implicação social do texto.",
  ],
  "2022-digital-d1-cd1-en-2-en": [
    "media",
    "Identifica o objetivo geral de uma comparação entre épocas.",
  ],
  "2022-digital-d1-cd1-es-3-es": [
    "dificil",
    "Integra exemplos regionais e um relato para interpretar a variação lexical.",
  ],
  "2024-regular-d1-cd4-6": ["media", "Reconhece a relação entre textos e sua função no argumento."],
  "2024-regular-d1-cd4-8": [
    "media",
    "Distingue descrição de variedade linguística e julgamento social.",
  ],
  "2024-regular-d1-cd4-19": ["facil", "Localiza o efeito principal da tecnologia descrita."],
  "2024-regular-d1-cd4-20": [
    "facil",
    "Identifica no relato um fator associado à diferença observada.",
  ],
  "2024-regular-d1-cd4-22": [
    "dificil",
    "Relaciona a ordem da apresentação, a leitura pessoal e a troca de narrador.",
  ],
  "2024-regular-d1-cd4-35": ["media", "Compara duas trajetórias e relaciona os exemplos à tese."],
  "2024-regular-d1-cd4-46": [
    "facil",
    "Identifica o princípio correspondente à relação política apresentada.",
  ],
  "2024-regular-d1-cd4-47": ["facil", "Reconhece uma medida que atende à proposta do texto."],
  "2024-regular-d1-cd4-49": [
    "dificil",
    "Articula uma contradição do trabalho com um conceito sociológico.",
  ],
  "2024-regular-d1-cd4-52": [
    "media",
    "Distingue observação particular de generalização no exemplo.",
  ],
  "2024-regular-d1-cd4-53": [
    "media",
    "Infere a função política da cartografia pelo argumento do texto.",
  ],
  "2024-regular-d1-cd4-55": [
    "media",
    "Diferencia instrumentos de proteção e categorias patrimoniais.",
  ],
  "2024-regular-d1-cd4-56": ["media", "Compara dois espaços sociais e sintetiza um efeito comum."],
  "2024-regular-d1-cd4-58": [
    "media",
    "Delimita a reivindicação da autora entre alternativas próximas.",
  ],
  "2024-regular-d1-cd4-59": [
    "media",
    "Relaciona infraestrutura e circulação no exemplo territorial.",
  ],
  "2024-regular-d1-cd4-64": [
    "media",
    "Interpreta a função social do ritual a partir de seus elementos.",
  ],
} satisfies Record<string, readonly [MockDifficulty, string]>;

export const MOCK_DIFFICULTY: Readonly<Partial<Record<string, Rating>>> = Object.fromEntries(
  Object.entries(levels).map(([id, [level, rationale]]) => [id, { level, rationale }]),
);

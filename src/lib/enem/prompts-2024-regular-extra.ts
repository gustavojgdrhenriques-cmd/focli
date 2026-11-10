import type { EditorialPrompt } from "./catalog-source.server";

// Adapted questions from the regular 2024 ENEM, second day, blue booklet 7.
export const PROMPTS_2024_REGULAR_EXTRA: Readonly<Partial<Record<number, EditorialPrompt>>> = {
  91: {
    title: "Por que a carroceria se deforma",
    prompt:
      "Em uma colisão contra um muro, a parte dianteira de um automóvel moderno é projetada para se deformar. Considere o automóvel, seus ocupantes e o muro como um sistema isolado. De que modo a deformação aumenta a segurança dos passageiros?",
    options: [
      "Aciona os airbags.",
      "Absorve energia cinética do sistema.",
      "Consome a quantidade de movimento do sistema.",
      "Ergue uma barreira de proteção para os ocupantes.",
      "Reduz a velocidade do centro de massa do sistema.",
    ],
  },
  103: {
    title: "Circulação de água em um aquecedor solar",
    prompt:
      "Um aquecedor solar tem coletores instalados abaixo de um reservatório isolado. A água que os coletores aquecem retorna ao reservatório, e a água mais fria segue do reservatório para os coletores. Qual processo transfere calor dos coletores para o reservatório?",
    options: ["Difusão.", "Absorção.", "Condução.", "Irradiação.", "Convecção."],
  },
  110: {
    title: "Semelhança entre corais-verdadeiras e falsas-corais",
    prompt:
      "Corais-verdadeiras são serpentes peçonhentas. Falsas-corais não têm peçonha, mas apresentam um padrão de cores muito semelhante ao delas. Que vantagem as falsas-corais obtêm com essa semelhança?",
    options: [
      "Facilitam a captura de presas.",
      "Reduzem a competição por recursos.",
      "Passam a gerar indivíduos híbridos.",
      "Correm menor risco de serem predadas.",
      "Encontram parceiros reprodutivos com mais facilidade.",
    ],
  },
  111: {
    title: "Crescimento dos crustáceos",
    prompt:
      "O exoesqueleto dos crustáceos contém quitina e sais minerais. A rigidez do revestimento protege o corpo, mas impede que ele se expanda continuamente. Que processo permite que o animal cresça?",
    options: [
      "Formar o exoesqueleto só na fase adulta.",
      "Quebrar o revestimento nas articulações para abri-lo.",
      "Moldar continuamente o revestimento ao tamanho do corpo.",
      "Trocar periodicamente o exoesqueleto durante as mudas.",
      "Depositar poucos sais para que o revestimento possa se esticar.",
    ],
  },
  116: {
    title: "Separação de um sólido formado em solução",
    prompt:
      "Na obtenção de magnésio a partir da água do mar, íons Mg²⁺ reagem com hidróxido de cálcio. O produto desejado é o hidróxido de magnésio, Mg(OH)₂, que forma um sólido pouco solúvel. Íons Ca²⁺ permanecem dissolvidos. Qual técnica permite separar o sólido dessa mistura?",
    options: ["Filtração.", "Catação.", "Destilação.", "Dissolução.", "Evaporação."],
  },
  125: {
    title: "Por que placas de saída brilham no escuro",
    prompt:
      "Placas de saída de emergência feitas com sulfeto de zinco dopado podem continuar emitindo luz depois que a iluminação do ambiente é desligada. O que produz esse brilho?",
    options: [
      "Colisões entre os átomos.",
      "A cor dos átomos.",
      "Mudanças de nível de energia dos elétrons.",
      "Transformações nos núcleos atômicos.",
      "Reflexão da luz incidente.",
    ],
  },
  133: {
    title: "Equivalência energética entre biogás e etanol",
    prompt:
      "Um gerador pode substituir 0,59 L de etanol anidro por 1 m³ de biogás. O etanol tem densidade de 0,78 g/mL e massa molar de 46 g/mol. O biogás tem 70% de metano em volume. O metano tem massa molar de 16 g/mol e volume molar de 22 L/mol. Qual massa de metano corresponde à substituição de 10 mol de etanol nesse gerador?",
    options: ["300 g", "400 g", "510 g", "590 g", "720 g"],
  },
  135: {
    title: "Economia de bauxita com a reciclagem de latas",
    prompt:
      "Em 2020, foram vendidas no Brasil 4,0 × 10⁵ toneladas de latas de alumínio, das quais 97,4% foram recicladas. Considere latas de alumínio puro e que produzir 10 kg de alumínio exige 50 kg de bauxita. Qual massa aproximada de bauxita deixou de ser extraída graças à reciclagem dessas latas?",
    options: ["1,0 × 10⁴ t", "3,9 × 10⁵ t", "5,0 × 10⁵ t", "1,9 × 10⁶ t", "2,0 × 10⁷ t"],
  },
  138: {
    title: "Contagem de senhas em um teclado",
    prompt:
      "Um funcionário pode usar os algarismos 0, 1, 2, 5 e 7 de um teclado. As letras disponíveis nessas teclas são A, B e C na tecla 2, J, K e L na tecla 5, e P, Q, R e S na tecla 7. As teclas 0 e 1 não têm letras. A senha deve ter dois algarismos distintos, seguidos de três letras distintas, nessa ordem. Quantas senhas podem ser criadas?",
    options: ["11.520", "14.400", "18.000", "312.000", "390.000"],
  },
  149: {
    title: "Do volume do cilindro à aresta do cubo",
    prompt:
      "Uma embalagem cilíndrica tem raio de 3 cm e altura de 15 cm. A empresa vai trocá-la por uma embalagem cúbica com 80% da capacidade anterior. Use π = 3. Quanto deve medir, em centímetros, a aresta do cubo?",
    options: ["6", "18", "6√6", "6∛6", "3∛12"],
  },
  172: {
    title: "Encontro de dois ônibus entre terminais",
    prompt:
      "Dois ônibus partem ao mesmo tempo de terminais separados por 9.000 m, indo um ao encontro do outro. O ônibus do terminal 1 anda a 250 m/min, e o do terminal 2, a 150 m/min. Do terminal 1 ao 2, as câmeras I, II, III, IV e V cobrem trechos consecutivos de 1/5, 3/10, 1/10, 1/10 e 3/10 do percurso, nessa ordem. Qual câmera registra o encontro?",
    options: ["I", "II", "III", "IV", "V"],
  },
  180: {
    title: "Formação de equipes com duas especialidades",
    prompt:
      "Um hospital tem 7 cardiologistas e 6 neurologistas. A direção precisa montar uma equipe de 5 médicos com pelo menos 3 cardiologistas. Qual expressão conta todas as equipes possíveis, sem distinguir a ordem dos médicos?",
    options: [
      "(7! ÷ 4!) × (6! ÷ 4!)",
      "[7! ÷ (3! × 4!)] × [6! ÷ (2! × 4!)]",
      "[7! ÷ (3! × 4!)] + [6! ÷ (2! × 4!)] + [5! ÷ (1! × 4!)]",
      "([7! ÷ (3! × 4!)] + [6! ÷ (2! × 4!)]) × ([7! ÷ (4! × 3!)] + [6! ÷ (1! × 5!)]) × ([7! ÷ (5! × 2!)] + [6! ÷ (0! × 6!)])",
      "[7! ÷ (3! × 4!)] × [6! ÷ (2! × 4!)] + [7! ÷ (4! × 3!)] × [6! ÷ (1! × 5!)] + [7! ÷ (5! × 2!)] × [6! ÷ (0! × 6!)]",
    ],
  },
};

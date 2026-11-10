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
  92: {
    title: "Balanceamento da reação de uma célula a combustível",
    prompt:
      "Em uma célula a combustível, o acetato sofre oxidação pela semirreação CH₃COO⁻ + 2 H₂O → 2 CO₂ + 7 H⁺ + 8 e⁻. No outro eletrodo, o oxigênio é reduzido pela semirreação 4 H⁺ + O₂ + 4 e⁻ → 2 H₂O. Qual equação representa a reação global?",
    options: [
      "CH₃COO⁻ + O₂ → 2 CO₂ + 3 H⁺.",
      "CO₂ + O₂ + H⁺ → H₂O + CH₃COO⁻.",
      "CH₃COO⁻ + H⁺ + 2 O₂ → 2 CO₂ + 2 H₂O.",
      "CH₃COO⁻ + 6 H₂O → 2 CO₂ + 2 O₂ + 15 H⁺.",
      "2 CO₂ + 11 H⁺ + O₂ → CH₃COO⁻ + 4 H₂O.",
    ],
  },
  93: {
    title: "O que caracteriza os compostos orgânicos",
    prompt:
      "A Química já associou a ideia de composto orgânico a substâncias produzidas por seres vivos. Hoje, a classificação se baseia na composição e na estrutura da substância. Qual característica identifica os compostos orgânicos na concepção atual?",
    options: [
      "Fazem bem à saúde humana.",
      "Podem ser decompostos biologicamente.",
      "São produzidos a partir de dióxido de carbono.",
      "São produzidos sem agrotóxicos.",
      "Têm o carbono como elemento principal.",
    ],
  },
  94: {
    title: "Carga e solubilidade da nimesulida",
    prompt:
      "A nimesulida é pouco solúvel em água. Uma base de Brønsted-Lowry, que recebe H⁺, pode convertê-la em uma espécie carregada e mais solúvel. A molécula contém os grupos sulfonamida (–SO₂–NH–), metila (–CH₃), fenila (–C₆H₅), nitro (–NO₂) e éter (–O–). Qual grupo cede o próton à base?",
    options: ["Sulfonamida.", "Metila.", "Fenila.", "Nitro.", "Éter."],
  },
  96: {
    title: "Centro de massa e balanceamento de uma roda",
    prompt:
      "Em uma roda que está sendo balanceada, o centro de massa fica deslocado para cima e para a direita do centro geométrico. O mecânico pode prender um pequeno peso na borda em cinco posições: 1, perto do topo; 2, à esquerda e ligeiramente acima do centro; 3, abaixo e à esquerda, na continuação da reta que une os dois centros; 4, perto do ponto mais baixo; 5, acima e à direita. Em qual posição o peso corrige o deslocamento?",
    options: ["1.", "2.", "3.", "4.", "5."],
  },
  98: {
    title: "Nutrição dos embriões e dos filhotes de mamíferos",
    prompt:
      "Um cladograma de mamíferos separa primeiro os monotremados, como o ornitorrinco, do ramo que depois se divide em marsupiais e placentários. Os três grupos descendem de um ancestral comum, mas apresentam diferenças na forma de nutrir seus embriões e filhotes. Que mudança evolutiva está associada a essas diferenças?",
    options: [
      "Aumento do número de filhotes por ninhada.",
      "Passagem da fecundação externa para a interna.",
      "Redução das formas de reprodução, que se torna exclusivamente sexuada.",
      "Mudança do desenvolvimento embrionário da água para a terra.",
      "Redução da vesícula vitelínica associada ao desenvolvimento da lactação.",
    ],
  },
  100: {
    title: "Formação de imagens em um mirascópio",
    prompt:
      "Um mirascópio é feito com dois espelhos côncavos voltados um para o outro. O foco de cada espelho coincide com o vértice do outro. O vértice inferior fica 3,8 cm abaixo do plano em que as bordas se encontram, e a abertura central superior fica 3,8 cm acima desse mesmo plano. Coloca-se um objeto junto ao vértice inferior. Depois de se refletirem no espelho de cima e no de baixo, os raios convergem na abertura. Como se classifica a imagem e qual é o deslocamento vertical do objeto até ela?",
    options: [
      "Real, 5 cm.",
      "Real, 3,8 cm.",
      "Real, 7,6 cm.",
      "Virtual, 7,6 cm.",
      "Virtual, 3,8 cm.",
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
  112: {
    title: "Herança recessiva ligada ao X no daltonismo",
    prompt:
      "Em um casal sem daltonismo, a mulher carrega um alelo recessivo ligado ao cromossomo X que pode causar daltonismo. O homem não tem esse alelo. Cada alternativa traduz um heredograma em uma lista com duas possibilidades para filhas e duas para filhos. Qual lista representa os quatro resultados possíveis do cruzamento?",
    options: [
      "Uma filha sem o alelo, uma filha daltônica, um filho daltônico e um filho não daltônico.",
      "Uma filha sem o alelo, uma filha portadora, um filho não daltônico e um filho daltônico.",
      "Duas filhas portadoras e dois filhos não daltônicos.",
      "Duas filhas sem o alelo e dois filhos daltônicos.",
      "Duas filhas daltônicas e dois filhos não daltônicos.",
    ],
  },
  115: {
    title: "Forma e movimento de uma ameba",
    prompt:
      "Em um experimento com amebas, o grupo de controle manteve a forma habitual e continuou se movendo. Após o tratamento, as células do outro grupo perderam a capacidade de mudar de forma e se deslocar normalmente. Qual componente celular explica os dois efeitos?",
    options: [
      "Vacúolos.",
      "Mitocôndrias.",
      "Microfilamentos.",
      "Material genético.",
      "Membrana plasmática.",
    ],
  },
  116: {
    title: "Separação de um sólido formado em solução",
    prompt:
      "Na obtenção de magnésio a partir da água do mar, íons Mg²⁺ reagem com hidróxido de cálcio. O produto desejado é o hidróxido de magnésio, Mg(OH)₂, que forma um sólido pouco solúvel. Íons Ca²⁺ permanecem dissolvidos. Qual técnica permite separar o sólido dessa mistura?",
    options: ["Filtração.", "Catação.", "Destilação.", "Dissolução.", "Evaporação."],
  },
  117: {
    title: "A função do canto de uma perereca",
    prompt:
      "Uma pequena perereca de origem caribenha se estabeleceu em jardins de São Paulo. À noite, os moradores ouvem um chamado agudo e repetitivo emitido por esses animais. Qual é a função desse chamado no comportamento da espécie?",
    options: [
      "Indicar que os animais estão fora de seu ambiente original.",
      "Avisar sobre a presença de poluentes na cidade.",
      "Sinalizar que há indivíduos demais na população.",
      "Atrair insetos dos quais os animais se alimentam.",
      "Atrair fêmeas para o acasalamento.",
    ],
  },
  118: {
    title: "O pH e o equilíbrio do esmalte dentário",
    prompt:
      "A hidroxiapatita compõe o esmalte dos dentes. Em equilíbrio na boca, o mineral sólido pode reagir com H⁺ e formar íons dissolvidos e água, ou voltar a se depositar. Cinco cremes dentais apresentam estes valores de pH: I, 9,5; II, 11,0; III, 7,7; IV, 6,9; V, 7,3. No modelo descrito, qual produto mais favorece a perda do mineral?",
    options: ["I", "II", "III", "IV", "V"],
  },
  119: {
    title: "Composição de velocidades em uma prova de natação",
    prompt:
      "Quatro boias delimitam um percurso retangular de 800 m por 400 m. A corrente, de 30 m/min, é paralela aos lados de 400 m. O nadador tem velocidade de 50 m/min em relação à água. Nos lados longos, ele inclina sua trajetória na água para que seu deslocamento em relação às boias acompanhe os lados do retângulo. Em quanto tempo, em minutos, ele completa a volta?",
    options: ["42.", "65.", "72.", "105.", "120."],
  },
  121: {
    title: "Força normal e atrito no contato com o chão",
    prompt:
      "Em uma tirinha, um garoto solta o balanço em movimento e cai. No primeiro contato com o piso horizontal, seu corpo ainda se desloca para baixo e para a esquerda. O piso exerce força normal e atrito. Para onde aponta a soma dessas duas forças exercidas pelo chão?",
    options: [
      "Na diagonal, para cima e para a direita.",
      "Na horizontal, para a esquerda.",
      "Na diagonal, para cima e para a esquerda.",
      "Na vertical, para cima.",
      "Na horizontal, para a direita.",
    ],
  },
  122: {
    title: "Por que usar uma geladeira dentro de um iglu?",
    prompt:
      "Uma tirinha apresenta a ideia de usar uma geladeira para fazer gelo dentro de um iglu. Embora as paredes sejam feitas de neve ou gelo, a água deixada em um recipiente no interior do abrigo não congela nas condições mostradas. Qual explicação física justifica o uso da geladeira?",
    options: [
      "O interior está acima da temperatura de solidificação da água.",
      "A umidade do abrigo dificulta a mudança de fase da água.",
      "O ar isolante do abrigo dificulta a perda de calor da água.",
      "A temperatura uniforme do abrigo impede correntes de convecção.",
      "A baixa pressão do ar impede a solidificação da água.",
    ],
  },
  123: {
    title: "Função orgânica comum em dois compostos vegetais",
    prompt:
      "Dois compostos participam da defesa das plantas. O primeiro possui um anel benzênico com dois substituintes, –OH e –C(=O)OH. O segundo possui um anel de cinco carbonos com um grupo C=O no anel, uma cadeia com ligação C=C e outra que termina em –C(=O)OH. Qual função orgânica está presente em ambos?",
    options: ["Ácido carboxílico.", "Cetona.", "Alceno.", "Álcool.", "Fenol."],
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
  128: {
    title: "Eletricidade a partir da chuva e do grafeno",
    prompt:
      "Um dispositivo experimental recobre uma célula solar com uma camada de grafeno. Gotas de chuva têm íons dissolvidos e, quando tocam a superfície, elétrons podem se deslocar ao longo dessa camada. Como a interação entre a gota e o grafeno pode contribuir para gerar eletricidade?",
    options: [
      "Os cátions da água são oxidados pelo grafeno.",
      "O grafeno impede que a água se difunda através da placa.",
      "O grafeno reduz a energia de ativação no pseudocapacitor.",
      "O grafeno e os íons se combinam em um compósito não metálico.",
      "A interação dos elétrons com os cátions gera uma diferença de potencial.",
    ],
  },
  130: {
    title: "Trabalho útil no ciclo de Otto",
    prompt:
      "Considere as etapas de um motor idealizado pelo ciclo de Otto: I, admissão da mistura ar-combustível a pressão constante; II, compressão adiabática; III, entrada de energia pela combustão; IV, expansão adiabática; V, rejeição de calor; VI, saída dos gases. Em qual etapa a energia recebida na combustão é convertida em trabalho útil sobre o pistão?",
    options: ["II.", "III.", "IV.", "V.", "VI."],
  },
  133: {
    title: "Equivalência energética entre biogás e etanol",
    prompt:
      "Um gerador pode substituir 0,59 L de etanol anidro por 1 m³ de biogás. O etanol tem densidade de 0,78 g/mL e massa molar de 46 g/mol. O biogás tem 70% de metano em volume. O metano tem massa molar de 16 g/mol e volume molar de 22 L/mol. Qual massa de metano corresponde à substituição de 10 mol de etanol nesse gerador?",
    options: ["300 g", "400 g", "510 g", "590 g", "720 g"],
  },
  134: {
    title: "Retirada de mercúrio por meio de plantas",
    prompt:
      "Na fitorremediação, plantas ajudam a tratar solos contaminados. Uma área contém mercúrio e o objetivo é retirar o metal da área e impedir que entre na cadeia alimentar. Qual método atende às duas condições?",
    options: [
      "Fitoestabilização: deixar o mercúrio retido na região das raízes.",
      "Fitovolatilização: transformar o mercúrio em uma forma que passe para o ar.",
      "Fitodegradação: degradar o mercúrio com enzimas das raízes.",
      "Fitoestimulação: estimular microrganismos das raízes a imobilizar o metal.",
      "Fitoextração: acumular o metal nas plantas e retirar do local a biomassa contaminada.",
    ],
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
  144: {
    title: "Rotação de um trapézio retângulo",
    prompt:
      "Uma professora recorta um trapézio retângulo com duas bases paralelas de comprimentos positivos e diferentes. Ela prende o lado perpendicular às duas bases em uma vareta e gira o trapézio uma volta completa em torno dela. Qual sólido é gerado?",
    options: ["Cone.", "Cilindro.", "Pirâmide.", "Tronco de cone.", "Tronco de pirâmide."],
  },
  147: {
    title: "Três formas de representar o mesmo número",
    prompt:
      "O visor de uma máquina de matemática mostra seis valores: I, a raiz quadrada de 4; II, o número misto 4 + 1/2; III, 10/45; IV, 18/4; V, 4,5; VI, 4/5. Quais três posições representam a mesma quantidade?",
    options: ["I, II e IV.", "II, IV e V.", "II, III e V.", "III, V e VI.", "III, IV e VI."],
  },
  148: {
    title: "O modelo de resfriamento de uma caneca",
    prompt:
      "Uma caneca com água quente esfria segundo o modelo T(t) = a + 80 × b^t, em que T é a temperatura em graus Celsius e t é o tempo em minutos. No gráfico do experimento, a temperatura é 100 °C em t = 0 e 60 °C em t = 10. Quais são os valores das constantes a e b?",
    options: [
      "a = 20 e b = log(0,5).",
      "a = 100 e b = 0,5.",
      "a = 20 e b = (0,5)^(1/10).",
      "a = 20 e b = 40^(1/10)/80.",
      "a = 20 e b = 40.",
    ],
  },
  149: {
    title: "Do volume do cilindro à aresta do cubo",
    prompt:
      "Uma embalagem cilíndrica tem raio de 3 cm e altura de 15 cm. A empresa vai trocá-la por uma embalagem cúbica com 80% da capacidade anterior. Use π = 3. Quanto deve medir, em centímetros, a aresta do cubo?",
    options: ["6", "18", "6√6", "6∛6", "3∛12"],
  },
  159: {
    title: "A unidade de fluxo em uma membrana",
    prompt:
      "Uma tubulação leva água a uma caixa por uma membrana filtrante. O fluxo através da membrana é diretamente proporcional à vazão, medida em mililitros por segundo, e inversamente proporcional à área, medida em centímetros quadrados. Qual unidade expressa esse fluxo?",
    options: ["mL × s × cm²", "(mL/s) × cm²", "mL/(cm² × s)", "(cm² × s)/mL", "cm²/(mL × s)"],
  },
  172: {
    title: "Encontro de dois ônibus entre terminais",
    prompt:
      "Dois ônibus partem ao mesmo tempo de terminais separados por 9.000 m, indo um ao encontro do outro. O ônibus do terminal 1 anda a 250 m/min, e o do terminal 2, a 150 m/min. Do terminal 1 ao 2, as câmeras I, II, III, IV e V cobrem trechos consecutivos de 1/5, 3/10, 1/10, 1/10 e 3/10 do percurso, nessa ordem. Qual câmera registra o encontro?",
    options: ["I", "II", "III", "IV", "V"],
  },
  176: {
    title: "Estimativa de receita por uma reta de tendência",
    prompt:
      "Uma indústria registrou sua receita anual e traçou uma reta de tendência no gráfico. Lendo a reta, e não os pontos de receita observada, obtêm-se cerca de 4 milhões de reais em 2014 e 6 milhões em 2020. Se a mesma tendência for prolongada, qual é a receita estimada para 2026, em milhões de reais?",
    options: ["7", "8", "9", "10", "11"],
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

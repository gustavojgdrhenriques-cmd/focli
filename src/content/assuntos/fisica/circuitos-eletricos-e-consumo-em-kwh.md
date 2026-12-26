# Circuitos elétricos e consumo em kWh no ENEM

> **Resposta rápida:** Em Física no ENEM, eletrodinâmica doméstica gira em torno de três relações fundamentais: a Lei de Ohm (U = R·i), a potência elétrica (P = U·i = U²/R = R·i²) e a energia consumida na conta de luz (E = P·Δt, com potência em kW e tempo em horas). Em casas, os aparelhos são ligados em paralelo para manter a mesma tensão da rede e funcionar de modo independente.

| Relação física | Equação | Cuidado com unidades |
| --- | --- | --- |
| Primeira Lei de Ohm | U = R · i | U em volts (V), R em ohms (Ω), i em ampères (A) |
| Potência elétrica | P = U · i = U² / R = R · i² | P em watts (W); 1 kW = 1.000 W |
| Energia na conta de luz | E = P · Δt | Use P em kW e Δt em horas para obter kWh diretamente |
| Associação em paralelo | Tensão U igual em todos os ramos; correntes se somam | Menor resistência equivalente = maior corrente total e maior potência |

## Chuveiro elétrico: o clássico absoluto da prova

Quando você muda a chave do chuveiro de "Verão" para "Inverno", a água esquenta mais porque a **potência elétrica aumenta**. Como a tensão da tomada doméstica (127 V ou 220 V) permanece constante, a fórmula mais direta para analisar esse efeito é `P = U² / R`: para aumentar `P` com `U` fixo, é preciso **diminuir a resistência elétrica R** (encurtando o comprimento do fio percorrido pela corrente, já que `R = ρ·L/A`).

Outro ponto que derruba muitos candidatos é o papel do disjuntor. Se vários eletrodomésticos são ligados simultaneamente em paralelo na mesma rede, a corrente total é a soma das correntes individuais (`i_total = i₁ + i₂ + ...`). Quando essa soma supera o limite nominal do disjuntor, o dispositivo abre o circuito para evitar superaquecimento dos cabos por efeito Joule.

## Exemplo resolvido de conta de energia

Um chuveiro de 5.400 W funciona por 20 minutos diários durante 30 dias. Se a tarifa local custa R$ 0,80 por kWh, qual é o gasto mensal desse aparelho?

1. Converta a potência para quilowatts: `5.400 W = 5,4 kW`.
2. Calcule o tempo total em horas: `20 min × 30 dias = 600 min = 10 h`.
3. Multiplique potência pelo tempo: `E = 5,4 kW × 10 h = 54 kWh`.
4. Multiplique pela tarifa: `54 × R$ 0,80 = R$ 43,20`.

## Deslizes que mais tiram pontos

- **Usar `P = R·i²` achando que maior resistência sempre aquece mais o chuveiro:** em tensão constante (`U` fixo), a corrente `i` também muda quando `R` varia; por isso `P = U²/R` é a escolha segura para rede doméstica.
- **Esquecer de converter watts para kW ou minutos para horas:** errar um fator de 1.000 ou 60 leva direto a um distrator clássico da alternativa.
- **Não revisar os erros de unidade:** manter um registro dos deslizes de cálculo — ou acompanhar tudo no [Caderno de Erros exclusivo do Focli Plus](/materiais/caderno-de-erros-enem) — corta perdas bobas no 2º dia.

## Continue praticando

- [Praticar questões de Ciências da Natureza no banco da Focli](/questoes?area=Ci%C3%AAncias%20da%20Natureza)
- [Ver a página de Física](/assuntos/materia/fisica)
- [Questões do ENEM com gabarito](/materiais/questoes-enem-com-gabarito)

## Perguntas frequentes

### Por que as tomadas e lâmpadas de uma residência são ligadas em paralelo?

Porque na associação em paralelo todos os aparelhos recebem a mesma tensão nominal da rede (127 V ou 220 V) e podem ser ligados ou desligados de forma independente sem apagar o restante da casa.

### Como converter energia de kWh para joules (J)?

Multiplique o valor em kWh por 3,6 milhões (3,6 × 10⁶), pois 1 kW equivale a 1.000 J/s e 1 hora tem 3.600 segundos.

### Por que diminuir a resistência faz o chuveiro esquentar mais?

Porque a rede elétrica mantém a tensão U constante. Pela relação P = U²/R, reduzir a resistência elétrica aumenta a corrente no resistor e eleva a potência térmica dissipada na água.

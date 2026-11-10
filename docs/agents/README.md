# Equipe Focli no Codex

Oito perfis Focli e dois especialistas opcionais ficam em `.codex/agents`.
As fontes dos perfis originais estão em `third_party/agency-agents`.

| Perfil | Quando usar | Entrega |
|---|---|---|
| focli-engenharia | React, TanStack, store, timer/XP | Causa, solução pequena e regressões |
| focli-seguranca | Auth, RLS, autorização e fronteiras | Ameaça/achado reproduzível e mitigação |
| focli-pagamentos | Checkout, reserva, gateway/webhooks | Estados, falhas e testes com mocks |
| focli-design | Fluxos e identidade acessível | Estados, microcopy e especificações |
| focli-produto | Descoberta/priorização | Brief com hipótese, aceite e métrica |
| focli-conteudo | Comunicação em pt-BR | Peças educativas em rascunho |
| focli-crescimento | Distribuição orgânica e ativação | Experimento e leitura com limites |
| focli-qualidade | Revisão independente | Achados, lacunas e parecer para humano |
| firestore-rules-author | Tarefa explícita de regras do Cloud Firestore | Análise ou protótipo local com casos de permissão e negação |
| rune-native-ui | Avaliação explícita do Rune ou protótipo isolado de interface nativa | Parecer ou protótipo com evidência visual e de acessibilidade |

O perfil `firestore-rules-author` adapta a persona oficial do Firebase. Consulte
as [referências e a licença](../../third_party/firebase-agent-skills/NOTICE.md)
e o [perfil do projeto](../../.codex/agents/firestore-rules-author.toml). Para
autorização no Supabase do Focli, use `focli-seguranca`. As 30 avaliações
históricas cobrem os oito perfis `focli-*`.

O [perfil Rune](../../.codex/agents/rune-native-ui.toml) foi criado para o
Focli. Ele consulta a [revisão fixada do framework](https://github.com/anomalyco/rune/tree/757bcb1d1da1b3f80484f36ef610b83ddbcc6003),
incluindo o exemplo `hello`, a documentação principal e a licença MIT. Use-o
quando o pedido mencionar Rune ou uma avaliação de interface nativa com Rune.

Comece pelo [contexto](contexto-focli.md) e pelo [contrato](contrato-de-tarefa.md).
Workflows: [PR #1](workflows/pr-1.md), [produto](workflows/produto.md) e
[orgânico](workflows/organico.md). Evidências reais ficam em `results/` e casos
comportamentais em `evals/`. Consulte o relatório de validação antes de assumir
que o cliente conseguiu descobrir ou invocar um agente nativo.

## Uso

Peça: “Use focli-seguranca para revisar este diff no SHA informado; não altere
código e declare testes não executados”. Se o cliente não descobrir perfis,
peça que a sessão leia explicitamente o TOML e aplique suas instruções; registre
esse modo como aplicação de perfil, sem afirmar descoberta nativa.

O esquema documentado usa name, description e developer_instructions:
https://learn.chatgpt.com/docs/agent-configuration/subagents . Os perfis herdam
permissões da sessão; texto não cria sandbox ou bloqueio de conectores.
Use snapshot por lista permitida, sem .env/chaves/dados reais e ferramentas
mínimas. Configure leitura/rede/conectores na sessão. Uma sandbox read-only
limita escrita, mas não impede todo acesso sensível ou efeito externo.

Não há regra de delegação automática. Primeiro comprovar descoberta, identidade
e retorno de tarefa sintética; depois, se autorizado, testar delegação com
evidência de atividade. O coordenador consolida e o responsável humano decide.

Atualizações: fixar commit de origem, revisar diff/fontes, atualizar manifesto,
executar avaliações e abrir nova branch/PR em rascunho. Não sobrescrever perfis
curados com instalador upstream nem copiar catálogo inteiro.

O [catálogo de referências da equipe](toolkit.md) reúne as nove fontes
adicionais e indica como escolher uma referência para cada tarefa.

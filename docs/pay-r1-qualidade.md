# PAY-R1 — parecer independente de qualidade

Data: 20/10/2026. Perfil: `focli-qualidade`. Branch revisada:
`codex/focli-pay-r1`, base `34af0228571ed9dfbfaccce7c3b05f6b31ab2dd2`.
Objeto: árvore de trabalho identificada pelos dez SHA-256 de código/SQL/testes
em `outputs/pay-r1-validation/evidencias.json`. Conferi todos esses hashes e os
onze hashes de logs da evidência. O parecer se aplica a esse conteúdo; mudanças
funcionais posteriores exigem nova revisão pertinente.

## Parecer

**Apto para revisão humana em Pull Request em rascunho.** Não encontrei defeito
bloqueante reproduzível de concorrência ou isolamento no conteúdo revisado.
O parecer não autoriza merge, migração hospedada, deploy ou operação financeira.

## Revisão independente realizada

Revisei AGENTS.md, perfil, plano anterior, código de referência e diff completo
da implementação, incluindo arquivos novos. O autor implementou; este revisor
não modificou o objeto. Solicitei e verifiquei cobertura adicional de customer
com resposta perdida, save confirmado no SQL com resposta RPC perdida,
ownership ambígua e retorno seguro da recuperação de expiração.

Executei separadamente, usando o executor inspecionado com ambiente sanitizado e
bloqueio de rede externa:

- `directed__qualidade`: **58/58**, zero falhos/pulados.
- `postgresql-qualidade`: **26/26**, zero falhos/pulados, PostgreSQL 17.11 real.
- `postgresql-qualidade-final`: **26/26**, zero falhos/pulados, novamente no
  conteúdo final, incluindo os asserts SQL reforçados de tentativa antiga com
  o mesmo token após rotate e token pertencente a outro ambiente.

Esses logs estão em `outputs/pay-r1-validation/`. O cluster próprio de qualidade
usou inicialmente `127.0.0.1:50357`, SCRAM, banco `focli_premium_test`, diretório
exclusivo `focli-premium-tests.b17b3c97ff712c52dc4b04e0`. A repetição final usou
porta `49809` e diretório `focli-premium-tests.36e752712d4de0c87ad3ffdc`.
Bootstrap 0000–0006, RPC sob
service_role, grants anon/authenticated negados e RLS reais. Stop retornou zero,
cleanup é true e confirmei posteriormente que o diretório temporário não existe.
Nenhuma tentativa de conexão externa foi registrada pelo bloqueador.

Auditei, sem apresentar como reexecução própria, os comandos, códigos de saída,
JSONs e logs finais do coordenador:

| Verificação | Resultado conferido |
|---|---|
| TypeScript | exit 0 |
| Lint de oito arquivos TS autorais alterados | exit 0; zero erros/avisos |
| Build | exit 0 |
| PostgreSQL dedicado final do coordenador | 26/26, zero falhos/pulados |
| Suíte completa com SQL | 172/172, zero falhos/pulados |
| Diff check | executado também por qualidade; aprovado |

Os 140 casos anteriores permanecem, com 32 adicionais. Os 26 casos SQL incluem
os 15 anteriores e 11 novos. A suíte completa também executou os SQL, e confirmei
seus JSONs, identidade do cluster, zero tentativas externas registradas e limpeza.

## Concorrência, integridade e contratos

O defeito original foi demonstrado por C2/C3 falhando sobre a main. A nova versão
remove a expiração indiscriminada e exige begin SQL antes de todos os POSTs de
customer/create/expire. Claim e begin usam o mesmo row lock. Uma intenção inflight
impede takeover mesmo além do TTL; confirmação pode terminar sob o token original
porque o sucessor não conseguiu assumir. Commit dos IDs e encerramento da intenção
ocorrem no mesmo UPDATE.

Uncertain mantém tentativa, operação, alvo e os campos persistidos que determinam
o payload. Save não troca IDs confirmados, rotate/reset não contornam intenção e
token antigo não pode save/begin/finish/uncertain/release. A reconsulta de sessão
evita publicar snapshot idempotente que já ficou complete/expired. Saves vazios
validam a geração após leituras demoradas antes da publicação do secret.

Os cenários C1–C12 têm testes identificáveis. C11 cobre duas ordens de retomada
de três workers, e não todas as permutações possíveis. Customer replay, payload
imutável, perda de resposta antes e depois do commit, timestamps futuros,
paginação e seis divergências de ownership têm cobertura adicional. C3 também
intercala a chamada de expire sintética com a coordenação SQL real.

Foram preservados preços, retorno, parâmetros financeiros, chaves idempotentes,
seleção de ambiente e regra de reassinatura após estado terminal. O diff não
altera gateway, portal, webhook, entitlement, dependências, configuração de lint,
AGENTS.md nem as seis migrações anteriores. A migração 0006 é aditiva e só foi
executada nos clusters temporários autorizados. O snapshot gerado muda apenas
nove campos correspondentes às três colunas.

## Falhas registradas e limite do lint

Não classificar a execução inteira como sem falhas históricas: C2/C3 falharam
intencionalmente na baseline; houve erro do tipo do harness, serialização de
infinity antes do SQL e falso timestamp futuro por diferença de precisão/relógio.
Os logs da baseline C2/C3 e das duas tentativas SQL falhas permanecem. O log
integral do primeiro erro TypeScript do harness foi sobrescrito pela execução
posterior aprovada; essa falha histórica é declarada, sem evidência integral
recuperável desse log. As asserções/guards não foram removidos;
o SQL continua recusando timestamp futuro mesmo dentro da tolerância de 5s
do precheck JavaScript.

O lint integral do arquivo gerado `types.ts` **continua falhando**: 295 erros
de `prettier/prettier` na base e os mesmos 295 na branch. O lint semântico com
essa regra desligada apenas na CLI passa. Isso é baseline declarado, não lint
integral aprovado. Não houve formatação massiva nem alteração de configuração.

## Riscos residuais e limites

- Worker morto ou confirmação de begin perdida pode manter inflight bloqueado
  indefinidamente. É o comportamento explícito e seguro C12; não há recuperação
  financeira automática nem autorização para apagar/forçar intenção.
- Um rollout futuro precisa de autorização separada, pausa de entrada,
  drenagem de instâncias antigas e reconciliação de legado. O banco não cerca
  um POST de código antigo que nunca chama begin.
- Customers/sessões legados e consistência eventual do search não permitem
  certificar unicidade financeira global. O protocolo cobre tentativas e
  customers gerenciados com legado conciliado, conforme documentação.
- O transporte Stripe é sintético. A prova SQL é real, mas não exercita gateway,
  JWT/PostgREST hospedados ou idempotência do provedor em produção.
- A versão validada é PostgreSQL 17.11 local; não foi consultada a versão hospedada.

A documentação `docs/pay-r1.md` registra os limites, a matriz, os comandos e
o rollout futuro. Recomendo entregar o rascunho com essas evidências e aguardar
autorização humana para qualquer etapa de integração ou ambiente hospedado.

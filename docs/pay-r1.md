# PAY-R1 — efeitos externos, reservas e concorrência

Estado posterior: a recuperação seletiva de PAY-R1/E1 desde a maincf7bf18
está documentada em [recovery/README.md](recovery/README.md), com resultados
próprios. As evidências e os estados do PR9 abaixo são históricos.

Base auditada: `34af0228571ed9dfbfaccce7c3b05f6b31ab2dd2`. Branch:
`codex/focli-pay-r1`. Implementação autorizada em 20/10/2026; somente PR em
rascunho. Sem merge, deploy, produção, credenciais ou gateway financeiro real.

## Auditoria do plano e contratos preservados

O plano de 19/10/2026, entregue anteriormente como `plano-pay-r1.md`, foi
confrontado com a main após os PRs #7 e #6. Os quatro TS2322 citados no plano
foram resolvidos pelo #7; E1 não alterou checkout. Não há dependências novas.
A ação SQL `reset_stale` de 0005 foi considerada e recebe cobertura explícita.

O defeito foi reproduzido antes da correção: A pausa antes de listar sessões,
seu lease vence, B assume e publica outra geração; A retoma e expira a sessão
de B pelo antigo loop baseado em userId. Outro teste demonstra takeover durante
um expire pendente. Ambos falharam na implementação da main e passam na branch.
Fencing do save, renovação de TTL e mutex local isoladamente não cobrem esse efeito.

Foram preservados preço mensal/anual, lookup keys, parâmetros de checkout,
automatic_tax, return_url controlada no servidor, ambiente selecionado no banco,
idempotency keys e a regra de reassinatura somente após assinatura terminal.
O portal, webhook, entitlement e regras de cobrança não foram alterados.

## Protocolo

A migração aditiva 0006 acrescenta provider_operation, provider_state e
provider_target à tabela privada checkout_attempts. Mantém assinatura e grants
da RPC manage_checkout_attempt. O contrato JSON é validado por Zod; o snapshot
dos tipos recebe somente os nove campos Row/Insert/Update correspondentes.

1. claim adquire lease com token/tentativa por usuário e ambiente. Leituras
   não autorizam efeitos externos por si só.
2. Antes de criar customer, criar checkout ou expirar sessão, begin_customer,
   begin_checkout ou begin_expire confere a geração/token/lease no banco e
   grava a intenção inflight sob o mesmo row lock usado por claim.
3. Enquanto inflight, claim não transfere a operação, mesmo após o TTL do lease.
   Seu alvo e parâmetros persistidos não podem ser trocados por save comum,
   rotate, reset_stale, outro begin ou release.
4. Resultado/IDs e encerramento da intenção são uma única atualização SQL.
   A confirmação pode terminar depois do TTL porque nenhum sucessor conseguiu
   assumir. A liberação renova o lease para o dono finalizar a fase seguinte.
5. Se a chamada ou sua confirmação falhar, o worker tenta marcar uncertain.
   Se isso também falhar, conserva inflight; não há fallback que libere a linha.
   Uma resposta perdida após commit não ressuscita a intenção já encerrada.
6. Um novo claim pode reconciliar uncertain somente como a mesma operação,
   tentativa, alvo e parâmetros persistidos. Criações continuam limitadas à
   janela conservadora existente de 20h, validada novamente pelo relógio SQL.
   A tolerância JS de 5s serve só ao precheck de precisão/relógios; não autoriza
   POST com started_at futuro no banco.
7. Expiração ambígua consulta primeiro o alvo exato. Se já expired, confirma
   sem outro POST; se open, repete apenas o expire idempotente desse alvo;
   complete, ownership incorreta ou estado desconhecido bloqueiam.
8. A publicação do client secret exige nova confirmação do token/geração após
   leituras lentas. Finalmente, release antigo não limpa a reserva sucessora.

A listagem não expira mais sessões de outras tentativas. Sessões desconhecidas,
duplicadas ou paginadas bloqueiam para reconciliação. Busca de customer também
bloqueia múltiplos resultados/paginação e confere usuário/ambiente. Respostas
idempotentes de criação são relidas: podem representar snapshots antigos.

O protocolo cobre tentativas e customers gerenciados pelo Focli com legado
conciliado. Não certifica unicidade global de customers antigos ou inexistência
de assinaturas em outros customers: a busca do provedor pode ser eventualmente
consistente. Não automatiza cancelamento, reembolso, cobrança ou reconciliação
financeira de legado.

## Matriz C1–C12 e evidências

Os testes usam barreiras e relógio controlado, sem sleeps para escolher vencedor.
O transporte financeiro é sintético; o teste de header do gateway existente
continua usando SDK real com fetch interceptado.

| Caso | Interleaving / falha                                                | Resultado verificado                                                         |
| ---- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| C1   | Duas instâncias e TTL durante create                                | Um efeito; inflight impede takeover                                          |
| C2   | Listagem antiga após B rotacionar/publicar                          | Nenhum expire do worker antigo; sucessora permanece open                     |
| C3   | Pausa entre begin e expire                                          | B bloqueado até confirmar o efeito; teste também com SQL real                |
| C4   | Expire confirmado no provedor, resposta perdida                     | Consulta do alvo antes de publicar; nenhum segundo expire desnecessário      |
| C5   | Resposta de create perdida; takeover/retry                          | Mesma chave, customer/email/price/retorno persistidos; uma sessão gerenciada |
| C6   | Save falha ou commit SQL confirma e perde resposta RPC              | IDs recuperados sem criar outra sessão/customer; intenção não ressuscita     |
| C7   | Token ou attempt antigos em todas as ações                          | save/rotate/release/reset_stale/begin/finish/uncertain não alteram sucessor  |
| C8   | B muda plano enquanto A lê                                          | Somente geração atual escolhe/publica o plano sucessor                       |
| C9   | Usuários e ambientes em paralelo                                    | Sem trava global, mistura de IDs ou aceitação de token de outro ambiente     |
| C10  | Complete, assinatura pendente, paginação, ownership/legado ambíguos | Bloqueio sem POST adicional                                                  |
| C11  | Três workers e takeovers repetidos                                  | Duas ordens de retomada registradas, sem invalidar sucessora                 |
| C12  | Processo morre com intenção ou uncertain não persiste               | Estado inflight explícito, bloqueado além do TTL; reset_stale não contorna   |

Fontes dos testes:

- [Interleavings e fronteiras](../src/test/pay-r1-concurrency.test.ts): 15 testes,
  incluindo C1–C12, timestamps, customer e ownership adicionais.
- [Coordenação PostgreSQL](../src/test/pay-r1-database.test.ts): 11 testes,
  incluindo wrapper real, SQL sob service_role e transporte de provedor falso.
- [Contrato RPC](../src/test/checkout-reservation-rpc.test.ts): oito casos antigos
  preservados e seis novos de intenção, rollout parcial e reconciliação explícita.
- Harness determinístico em [pay-r1-harness.ts](../src/test/helpers/pay-r1-harness.ts).
  O harness antigo recebeu métodos da nova interface e fixtures completas;
  suas asserções anteriores foram preservadas.

Validação da implantação inicial registrada em [results/pay-r1-validation.json](results/pay-r1-validation.json).
Parecer independente: [pay-r1-qualidade.md](pay-r1-qualidade.md), com reexecução
própria dos 58 testes direcionados e dos 26 testes PostgreSQL.
Suíte completa: **172 aprovados, zero falhos/pulados** (140 anteriores + 32 novos).
Direcionados: **58/58**. PostgreSQL dedicado: **26/26** (15 anteriores +11 novos),
também repetidos na suíte completa. TypeScript e build aprovados. Lint de todos
os oito arquivos TS autorais alterados: zero erros/avisos.

Limitação de lint declarada: o arquivo de tipos gerados apresenta **295 erros
preexistentes de prettier/prettier**, reproduzidos igualmente na base e na branch.
Seu lint semântico foi executado com essa regra desligada somente na linha de
comando e passou. Não se afirma lint integral desse arquivo aprovado; não houve
alteração de configuração ou formatação massiva para esconder o baseline.

Os logs da baseline C2/C3 e das duas rodadas SQL inicialmente falhas estão
preservados na entrega: erro de fixture ao serializar infinity antes do SQL e
bloqueio por precisão de relógio após rotate. Também houve um tipo redundante
no harness sob exactOptionalPropertyTypes; o log completo original desse erro
TypeScript foi sobrescrito pela execução aprovada e não está disponível.
As correções não removeram asserções ou guards.

## Execução segura e reprodução

O bootstrap versionado aplica 0000–0006 apenas no PostgreSQL temporário autorizado,
banco focli_premium_test. As mesmas verificações de diretório/host/banco anteriores
permanecem obrigatórias. Os testes não leem .env nem usam Supabase hospedado.
Cada rodada SQL usa cluster novo, dados sintéticos e loopback, sem reaproveitar
fixtures de outra rodada. Os logs de identidade, HBA/SCRAM, conexões, JSON dos
casos e limpeza acompanham o relatório da execução; não são substituídos por mocks.

Comandos locais, com dependências já instaladas e ambiente sanitizado:

```text
node node_modules/typescript/bin/tsc --noEmit --pretty false
node node_modules/vitest/vitest.mjs run src/test/pay-r1-concurrency.test.ts src/test/checkout-concurrency.test.ts src/test/checkout-reservation-rpc.test.ts src/test/payments-security.test.ts src/test/stripe-idempotency.test.ts
node node_modules/vitest/vitest.mjs run src/test/premium-database.test.ts src/test/checkout-database.test.ts src/test/pay-r1-database.test.ts
node node_modules/vitest/vitest.mjs run
node node_modules/vite/bin/vite.js build
git diff --check
```

Os comandos de PostgreSQL exigem o banco isolado previamente validado e os
seletores FOCLI_ISOLATED_PG_*; sem eles as suítes SQL pulam e isso não é aprovação.
Executar lint apenas nos arquivos alterados; comparar separadamente o formatter
do tipo gerado com a base conforme explicado acima.

## Recuperação, rollout futuro e riscos residuais

Uma intenção inflight de worker morto fica bloqueada indefinidamente. Essa é uma
escolha explícita de segurança, não promessa de recuperação automática. O suporte
precisa investigar o estado do worker, da tentativa e do provedor antes de propor
qualquer reconciliação autorizada. Não apagar a linha/intenção, renovar a chave
ou usar reset_stale como atalho; o PR não cria um procedimento financeiro de
reconciliação automática. Falha na confirmação de begin pode igualmente conservar
o bloqueio, pois não se presume que a intenção não tenha sido registrada.

Nenhuma migração hospedada foi executada ou autorizada. Um rollout futuro exige
nova autorização, pausa de entrada de checkout, drenagem e encerramento de todas
as instâncias antigas e reconciliação das tentativas legadas antes de retomar
tráfego com RPC0006 e código novos. Instâncias antigas não chamam begin: misturar
versões ou aplicar só a migração não cerca um POST antigo já em voo.

O PostgreSQL real validado é 17.11 local, com auth.uid sintético e RLS reais.
JWT/PostgREST hospedados e o comportamento do gateway financeiro real não foram
exercitados. O encaminhamento do header é testado; não é certificação do gateway.
Antes de qualquer rollout, revisar também a matriz e o parecer de qualidade.

Referências primárias do provedor: [idempotência](https://docs.stripe.com/api/idempotent_requests)
(chaves podem ser removidas após pelo menos 24h; parâmetros de replay são conferidos)
e [expiração de sessão](https://docs.stripe.com/api/checkout/sessions/expire).
A janela 20h e as chaves por tentativa são políticas existentes preservadas pelo PR.

## Auditoria final e preparação operacional

Antes da decisão de integração, consultar a [matriz de riscos](pay-r1-risk-audit.md),
o [relatório final](pay-r1-final-audit.md),
o [runbook de reconciliação](pay-r1-reconciliation.md) e o
[plano futuro de implantação/rollback](pay-r1-rollout.md). Esses procedimentos
não foram executados em produção. A recuperação administrativa de inflight não
é uma função implementada pelo PR; ambiguidades permanecem bloqueadas.

A auditoria acrescentou testes de recuperação e uma correção no catálogo de
migrações: o bootstrap por glob já aplicava0006, mas readMigrationFiles do Drizzle
a omitia porque não estava no journal. O SQL e os contratos financeiros foram
preservados. Resultados atuais ficam em
[results/pay-r1-final-audit.json](results/pay-r1-final-audit.json); os resultados
58/26/172 acima permanecem como histórico da implantação inicial.

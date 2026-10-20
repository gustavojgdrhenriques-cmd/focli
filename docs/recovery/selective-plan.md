# Plano de recuperação seletiva — antes das edições

Base verificada: cf7bf18392f5f0328f30833aedb6e9c5552a8482. Branch solicitada: codex/focli-pay-r1-e1-recovery.
PR8 mesclado externamente; PR9 aberto em rascunho, head2ab502bfa3e013be719d9e266fc72486d4bf98e5. Não alterar essesPRs.

A ancestralidade prova que o commit698be7a partiu de13fe52a e muda somente4linhas
de opcionaisRPC. O mergecf7 tem árvore igual a698: reintroduziu esse snapshot
antigo apesar de conservar os merges na história. Nenhuma feature adicional
foi encontrada nesse delta; a omissão dos quatro opcionais é legítima e será
preservada semanticamente, incluindo strings vazias.

## Ordem proposta e autorizada

1. Criar branch exclusiva a partir deC, sem checkout/edição da main.
2. Recuperar primeiro só testes/harness e demonstrar regressõesC2/C3 eE1 no
   código atual. Registrar falhas esperadas sem alterar asserções.
3. Aplicar hunks específicos por arquivo do inventário abaixo, sob allowlist e
   comparação de blobs. Não usar git revert, checkout de versão inteira ou
   resolução automática de conflitos. O wrapper será adaptado à omissão real
   dos opcionais e testado contra a serialização doSDK existente.
4. Incorporar seletivamente o complemento doPR9: catálogo0006, casosR/RSQL,
   runbook, riscos e plano futuro. Manter PR9 intacto; um novo rascunho consolidado
   substitui tecnicamente sua proposta, sem encerrar o anterior.
5. Verificar bootstrap e descoberta Drizzle e executar upgrade com dados legados
   sintéticos em cluster próprio, além de todos os testes SQL reais. Não inferir
   estado hospedado:0006 não é reaplicável sem checar histórico/esquema.
6. Rodar TypeScript, direcionadosPAY-R1/E1, SQL real, suíte completa, lint dos
   arquivos alterados, build, diff e hashes. Resultados181 anteriores são história.
7. Revisão adversarial independente focli-qualidade, correção de defeitos e PR
   consolidado em rascunho. Sem merge/deploy ou alterações das configurações.

## Inventário individual das17alterações

| # | Arquivo | Classe | Decisão e garantia |
|---|---|---|---|
| 1 | docs/checkout-rpc-types.md | Testes/documentação | Recuperar histórico identificado como do PR7; manter omissão de argumentos e default NULL. |
| 2 | docs/pay-r1-qualidade.md | Testes/documentação | Recuperar parecer histórico com escopo/SHA, sem apresentá-lo como nova aprovação. |
| 3 | docs/pay-r1.md | Testes/documentação | Adaptar índice ao relatório de recuperação; manter contratos e limites operacionais. |
| 4 | docs/premium-document-refresh.md | Regressão E1/documentação | Recuperar justificativa de coalescing/deadline/AbortSignal e evidências históricas. |
| 5 | docs/results/pay-r1-validation.json | Testes/documentação | Recuperar evidência histórica; novos resultados serão separados. |
| 6 | drizzle/migrations/0006_checkout_provider_intent.sql | Remoção de proteção financeira | Recuperar pin durável e fencing auditados, sem renumerar ou alterar SQL; testar upgrade0–5 local. |
| 7 | src/integrations/supabase/types.ts | Alteração incompatível | Repor nove campos das três colunas, sem formatar o arquivo gerado inteiro. |
| 8 | src/lib/checkout-errors.server.ts | Remoção de proteção financeira | Recuperar erro compartilhado necessário ao wrapper sem dependência circular. |
| 9 | src/lib/checkout-reservation.server.ts | Proteção financeira + alteração legítima | Adaptar: repor begin/uncertain/finish e contrato; preservar omissão de4opcionais do Lovable e strings vazias com teste de JSON real. |
| 10 | src/lib/checkout.server.ts | Remoção de proteção financeira | Repor intenção antes dos POSTs, reconciliação/alvo, ownership e fencing; preços/regras preservados. |
| 11 | src/lib/volta-store.tsx | Regressão E1 Premium | Reaplicar hunks de coalescing, prazo5min, cancelamento, identidade, revogação e invalidação após escrita; não mudar outras funções do store. |
| 12 | src/test/checkout-concurrency.test.ts | Testes/documentação | Repor interface de intenção no harness mantendo asserções históricas. |
| 13 | src/test/checkout-reservation-rpc.test.ts | Testes/documentação | Recuperar wire contracts e acrescentar equivalência semântica com4opcionais do Lovable. |
| 14 | src/test/helpers/pay-r1-harness.ts | Testes/documentação | Recuperar barreiras/relógio/transporte sintético determinístico. |
| 15 | src/test/pay-r1-concurrency.test.ts | Testes/documentação | Recuperar C1–C12 e R1–R4 doPR9; executar contra nova árvore. |
| 16 | src/test/pay-r1-database.test.ts | Testes/documentação | Recuperar SQL real, RLS/grants e RSQL1–3 doPR9. |
| 17 | src/test/premium-document-refresh.test.tsx | Regressão E1/testes | Recuperar testes removidos de starvation, timeout, identidade e saves/deletes; demonstrar falha atual antes do reparo. |

## Compatibilidade e riscos

Não há mudança comercial inconciliável identificada. Migrações0–5, RLS/grants,
preços, retorno, ambiente do banco, portal/webhook, dependências e AGENTS/Lovable
serão preservados. Os riscos de inflight morto, workers antigos e customer
legado incorreto continuam nos runbooks; nenhuma recuperação financeira automática.

A proteção básica consultada da branch informa protected=false e checks off.
Leitura administrativa detalhada foi403 por permissão; rulesets retornou403 com
mensagem de disponibilidade por plano/privacidade. Nada foi alterado. A proposta
de prevenção será documentada com verificações exigidas, sem ativar workflow,
CODEOWNERS, proteções ou integração nesta tarefa.

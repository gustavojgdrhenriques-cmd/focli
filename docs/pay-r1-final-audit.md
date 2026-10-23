# PAY-R1 — auditoria final para decisão de integração

## Estado final observado — integração BLOQUEADA

Após o merge externo, a main avançou novamente para
cf7bf18392f5f0328f30833aedb6e9c5552a8482. O diff contra ed253fc remove ou
reverte conteúdo de17 arquivos de PAY-R1 e E1, incluindo SQL0006, as interfaces
de intenção e os testes/harness. Os commits externos698be7a/cf7bf18 registram
autoria gpt-engineer-app[bot] e metadado X-Lovable-Edit-ID; isso não comprova
estado de produção ou deploy, que não foram consultados.

O PR complementar #9 foi aberto em rascunho. Uma simulação Git, sem alterar
branch/working tree ou integrar código, identificou conflitos modify/delete em
docs/pay-r1.md, src/test/pay-r1-concurrency.test.ts e
src/test/pay-r1-database.test.ts. Nenhum conflito foi resolvido automaticamente.

**A recomendação atual de integração é BLOQUEADO.** Os pareceres APROVÁVEL e os
totais181/64/29 abaixo aplicam-se somente à árvore auditada, não a essa nova main
nem a uma combinação não validada. A correção do catálogo permanece na branch.
É necessário estabilizar a base e decidir explicitamente como tratar a remoção
de PAY-R1/E1 antes de preparar nova integração. Não restaurar E1 ou finanças por
efeito colateral de aceitar conflitos. A ativação continua bloqueada também pelos
portões operacionais.

## Mudança externa de estado durante a auditoria

Às 11:22:54 UTC de20/10/2026, o GitHub registrou o merge do PR #8 com o head
original474e5f4, produzindo main ed253fc87a80f5f3fe1e26849c9864de97a4610d.
O coordenador não executou esse merge. A árvore desse merge é idêntica ao head
original; a correção do journal, testes e documentos adicionais ficaram fora.

O commit adicional a5046286d10fe63cbd01fb5263ab8c33161ffa2c foi publicado na
branch da auditoria. Sua entrega passa a um PR complementar em rascunho, sem
merge ou deploy pelo coordenador. Os resultados abaixo cobrem esse conteúdo;
não significam que a main atual tenha o journal corrigido ou181 testes.
As referências ao rascunho original descrevem o estado anterior à mudança.

Referência inicial do PR #8: 474e5f4bfcbedcf14e2e2d20dd2b0abcfe386256.
Main: 34af0228571ed9dfbfaccce7c3b05f6b31ab2dd2.
A revisão aplica-se às fontes identificadas por hash em
[results/pay-r1-final-audit.json](results/pay-r1-final-audit.json).
O SHA final do PR será registrado também na entrega externa, evitando
autorreferência impossível do próprio commit.

## Recomendação

**APROVÁVEL para a decisão humana posterior de integração.**
Não foi encontrado bloqueio reproduzível restante no protocolo homogêneo após
corrigir a descoberta da migração. O PR permanece em rascunho. Este parecer
não autoriza merge, deploy, migração hospedada ou transação real.

**Ativação operacional BLOQUEADA até comprovação dos portões do plano.**
Não existe lock administrativo ou ferramenta de desbloqueio de inflight neste PR.
Workers antigos e vínculos legados incorretos representam riscos reproduzidos
que não desaparecem com o merge nem com SQL aplicado isoladamente.

## Escopo efetivamente auditado

Os 13 arquivos do head inicial foram lidos e comparados com a main, incluindo
migração0006, contrato de dez argumentos, Zod, tipos, handler autenticado,
orquestração, harness, testes e documentação/evidências. Permissões e RLS
foram conferidas nas migrações e reexecutadas no SQL real.
Instruções externas e pareceres foram tratados como evidência, não autorização.

As consultas ao GitHub no início não retornaram comentários, reviews, threads,
workflows de PR ou statuses para o head esperado. Não há workflow versionado em
.github nessa árvore. Ausência nas consultas não prova CI aprovado nem ausência
de automação externa de Lovable/deploy.

## Achado corrigido

O bootstrap isolado aplica SQL por glob. O journal do Drizzle terminava em0005,
e readMigrationFiles ignorava0006. Um teste novo usando o consumidor real
falhou antes do ajuste: seis hashes descobertos versus sete arquivos SQL.
Foi acrescentada somente a entrada0006, preservando entradas anteriores e SQL.

Não houve mudança adicional em código de produção, SQL0006, migrações anteriores,
preços, parâmetros financeiros, gateway, entitlement, dependências ou permissões.
Não foi criado snapshot vazio para fingir geração de esquema, nem executado
migrador hospedado. O executor real continua sujeito ao portão de homologação.

## Testes acrescentados e executados

Nove casos adicionais aos172 anteriores:

- R1: begin confirmado no banco, resposta perdida antes do POST, sete dias.
- R2: customer criado, resposta perdida e uncertain falha, sete dias.
- R3: replay idempotente versus oito concorrentes, incluindo outro plano.
- R4 customer e checkout: dois casos após sete dias e remoção sintética de chave.
- RSQL1: pin de sete dias não cede a quatro claims, release ou reset.
- RSQL2: replay cercado por SQL real versus quatro concorrentes.
- RSQL3: legado sem informações suficientes permanece bloqueado no aplicativo.
- Descoberta Drizzle: catálogo e bootstrap identificam os mesmos sete SQL.

| Verificação | Resultado atual |
|---|---|
| TypeScript | Aprovado, exit0 |
| Direcionados | 64/64, zero falhos/pulados |
| PostgreSQL dedicado | 29/29, zero falhos/pulados |
| Suíte completa incluindo SQL real | 181/181, zero falhos/pulados |
| Lint dos nove arquivos TS autorais do PR | Zero erros/avisos |
| Build Vite/Nitro | Aprovado, exit0; aviso conhecido de inlineDynamicImports/codeSplitting |
| Diff | Conferido incluindo arquivos novos; evidência na entrega |
| Formatter integral de types.ts | Não aprovado:295 erros preexistentes na base e branch |
| Lint semântico de types.ts | Aprovado com override explícito apenas na CLI |

Nenhuma asserção antiga ou guard foi removido. O teste vermelho da descoberta
permanece na evidência externa; não se classifica a história inteira como sem
falhas. Os resultados do primeiro parecer permanecem históricos em
results/pay-r1-validation.json e docs/pay-r1-qualidade.md.

C1–C12 continuam identificáveis e aprovados na suíte atual. O conjunto cresce
de58 para64 direcionados,26 para29 SQL e172 para181 completos.
Os ensaios independentes Q1–Q9 estão fora dessa contagem de produto.

## Segurança financeira e procedimento operacional

- [Matriz de riscos](pay-r1-risk-audit.md): gravidade, reprodução, cobertura,
  limites e resposta às objeções independentes.
- [Runbook](pay-r1-reconciliation.md): identificação, snapshots, leitura futura
  autorizada do gateway, comparação, decisões, exclusão e registro auditável.
- [Plano futuro e rollback](pay-r1-rollout.md): autorização, pausa de servidor,
  drenagem, legado, backup, SQL/código compatíveis, ativação e interrupção.
- [Parecer independente final](pay-r1-final-qualidade.md).

O banco sozinho não distingue uma chamada não iniciada de uma concluída com
resposta perdida. Search negativo, morte do worker, lease vencido ou idade não
autorizam limpar/rotacionar a intenção. A retomada normal de uncertain conserva
payload/chave; recuperação administrativa de inflight requer desenho/revisão e
autorização separados. O runbook deliberadamente não fornece SQL de desbloqueio.

A qualidade reproduziu dois riscos residuais: Q8 executa worker antigo contra
backend novo e causa expire da sucessora; Q9 altera fixture privilegiada de
customer persistido e cria sessão nesse customer incorreto. Q9 não demonstra
que o usuário possa modificar a linha privada. Também não se afirma que o fluxo
revalide todo customer persistido. Esses casos impõem os portões de drenagem e
inventário owner/ambiente. Sem quarentena seletiva comprovada, legado ambíguo
impede reabrir globalmente checkout.

## Limites da evidência

PostgreSQL17.11 local, SCRAM, loopback, banco focli_premium_test; identidades e
gateway sintéticos. RLS, grants, row locks e transações reais foram executados,
mas JWT/PostgREST hospedados, gateway real e consistência de busca externa não.
Não foram usados segredos reais, nem consultado estado de produção.

Não foi implementada infraestrutura administrativa, flag de pausa ou automação
de reconciliação. Backup/restore e rollback real são planos, não testes
executados. Restauração de banco ou git revert não desfaz efeito financeiro
externo; o plano mantém checkout fechado e preserva o ledger/intenção.

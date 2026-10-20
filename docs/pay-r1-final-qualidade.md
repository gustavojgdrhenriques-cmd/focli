# PAY-R1 — parecer independente da auditoria final

Data: 20/10/2026. Perfil aplicado: focli-qualidade. Referência inicial do PR #8:
`474e5f4bfcbedcf14e2e2d20dd2b0abcfe386256`; main:
`34af0228571ed9dfbfaccce7c3b05f6b31ab2dd2`.

O parecer cobre a árvore revisada identificada pelos doze hashes de fontes em
`evidencias.json` e `qualidade-source-hashes.json`. O commit adicional resultante
será identificado na entrega; a revisão não depende de autorreferência de SHA.

## Decisão

**APROVÁVEL para decisão humana posterior de integração.** O defeito de descoberta
da migração foi corrigido; não reproduzi bloqueio restante no protocolo homogêneo
com mapeamentos íntegros. O PR deve continuar em rascunho, sem merge nesta tarefa.

**A ativação operacional permanece BLOQUEADA até comprovação dos portões.**
Reproduzi danos quando um worker antigo retoma e quando uma fixture privilegiada
contém customer incorreto já persistido. As invariantes não cobrem essas duas
condições. A drenagem total e a validação do legado são pré-condições concretas,
não recomendações opcionais nem garantias fornecidas pelo merge.

## Independência e inspeção

Não modifiquei produto nem testes do autor. Li o pedido anexado, AGENTS.md,
perfil e fontes/SQL/contratos/documentação dos treze arquivos originais; comparei
o checkout com a main e conferi os handlers autenticados e a fronteira service_role.
Revisei depois os testes e documentos adicionais e a correção do journal.
Nenhum segredo, gateway real ou ambiente de produção foi consultado.

O usuário não escolhe userId/ambiente/return_url no input de checkout. O handler
confere getUser/context.userId, entitlement e ambiente selecionado no banco.
RLS e grants continuam restritos; a RPC privilegiada não é uma API pública ou
autorização administrativa. Nomes de perfis e documentos não concedem permissão.

## Ensaios adversariais independentes

Criei ensaios somente fora do repositório e os executei com transporte sintético,
relógio/barreiras, ambiente sanitizado e bloqueio de rede externa. Não são simples
reexecuções das asserções do autor. Os testes usam o harness do produto para os
objetos sintéticos; portanto a prova de coordenação SQL é apresentada separadamente.

| Ensaio | Ataque/falha tentada | Evidência/resultado |
|---|---|---|
| Q1 | Morte após begin e antes do POST nos três tipos; sete dias | Cada intenção permanece inflight; nenhuma chamada adicional. |
| Q2 | Efeito confirmado, save falha e uncertain indisponível; sete dias | Um único objeto permanece; sucessor bloqueado. |
| Q3 | Replay de create com 20h ou 72h | Bloqueio antes do novo efeito; mesma identidade preservada. |
| Q4 | Reconciliadores concorrentes, TTL vencido e plano/email novos | Replay resolve payload original; só depois troca plano; concorrente não produz efeito. |
| Q5 | Expire uncertain cujo alvo passa a complete | Sem novo expire, create ou rotate. |
| Q6 | Reserva retornada em outro ambiente | Rejeitada antes de atingir transporte. |
| Q7 | Sessão legada sem checkout_attempt_id | Bloqueada sem expiração por suposição. |
| Q8 | Worker da main antiga em voo com backend novo e worker PAY-R1 | **Dano reproduzido:** worker antigo expira sessão sucessora; save/release rejeitados não desfazem o efeito. Rollout misto é inseguro. |
| Q9 | Customer de outra identidade previamente inserido em fixture privilegiada | **Pré-condição de risco reproduzida:** sessão é criada no customer salvo incorreto. Não demonstra que usuário comum possa forjar a tabela. |

`qualidade-adversarial-v3`: nove asserções executadas, nove satisfeitas, zero
puladas. Q8/Q9 são asserções que demonstram risco, e não nove garantias financeiras
aprovadas. Os nove ensaios não entram nos 181 testes do produto.

Fontes sintéticas exatas, fixture antiga, configuração original, bloqueador e
configuração de reprodução estão em `ensaios-independentes/`. A execução da cópia
com configuração relativa foi verificada em `qualidade-adversarial-repro-fixed`:
nove asserções satisfeitas. Uma primeira tentativa de empacotamento usou glob
Windows sem normalização, não iniciou os casos e terminou por timeout de120s;
o log e `qualidade-adversarial-repro-timeout.json` foram conservados, e a
configuração foi corrigida. Isso não é falha nem aprovação do produto.

Reprodução no workspace com runtime e dependências já existentes, sem instalar:

```text
python outputs/pay-r1-final-audit/ensaios-independentes/reexecutar.py qualidade-adversarial-nova-rodada
```

O executor recusa sobrescrever evidências e bloqueia conexões externas. Os hashes
SHA-256 de todas as fontes empacotadas estão em `ensaios-independentes/sha256.json`.
Em particular, a fonte Q1–Q9 tem SHA-256
`e4d5e7c68003ec973c15628745c5082cab2185b1bb78871d6ea366d621a2d8ef` e a fixture
antiga tem `052c6f770b4c5e92a569fb6114dcf47a0728be1cdff54d65b291ad8b0ed8a155`.

## Testes executados pela qualidade e evidências auditadas

Executei também os conjuntos finais do produto, sem alterar suas fontes:

- `directed__qualidade-audit`: **64/64**, zero falhos/pulados.
- `postgresql-qualidade-audit`: **29/29**, zero falhos/pulados, PostgreSQL real.

O cluster exclusivo de qualidade usou PostgreSQL 17.11, SCRAM, endereço
`127.0.0.1:63663`, banco `focli_premium_test`, diretório
`focli-premium-tests.79aba075179e718daeb0d074`. Verifiquei identidade, migrações
0000–0006, RPC sob service_role, rejeição para anon/authenticated, encerramento
exit0 e limpeza. Confirmei diretório ausente. Zero tentativas externas registradas.

Auditei, sem declarar como execução própria, códigos de saída e logs/JSONs do
coordenador: TypeScript aprovado; 64 direcionados; 29 SQL dedicados; **181/181 na
suíte completa**, incluindo SQL, sem falhas/pulados; build aprovado; lint dos nove
arquivos autorais aprovado sem erros/avisos. Executei diff check também nesta revisão.
O build registra o aviso conhecido de inlineDynamicImports/codeSplitting.

O arquivo gerado types.ts conserva **295 erros preexistentes de formatação**,
iguais na base e na branch. Seu lint semântico passa com override explícito
apenas na CLI. O lint integral desse arquivo não está aprovado; configuração e
histórico de resultados não foram reescritos para esconder a limitação.

C1–C12 continuam cobertos. R1–R4 e RSQL1–RSQL3 ampliam crash, sete dias,
reconciliadores concorrentes, chaves removidas sinteticamente e legado insuficiente.
A suíte cresceu de172 para181 por nove casos do produto, separados dos Q1–Q9.

## Objeções, correção e respostas verificadas

| Objeção/achado | Resposta conferida |
|---|---|
| Bootstrap por glob mascarava omissão de0006 no Drizzle | Teste com readMigrationFiles real falhou antes do ajuste, seis hashes versus sete; journal recebeu só entrada0006. Teste posterior passa. SQL0006 não foi alterado. |
| Search/list negativo, morte ou idade não provam ausência de efeito | Runbook preserva bloqueio e exige evidência com origem/completude; não inventa consulta por chave nem autoriza novo POST. |
| Inflight não distingue pré-POST e pós-efeito | Q1/Q2/R1/R2 demonstram pin; nenhum timeout ou limpeza temporal introduzidos. |
| Não existe exclusão administrativa/endpoint de reconcile | Runbook declara ausência e impede operação sem mecanismo verificável e autorização futura. RPC normal não é ferramenta administrativa. |
| Rollback pode ressuscitar worker que não chama begin | Q8 reproduz; rollout exige pausa/drenagem completa e proíbe fallback automático. Rollback preserva conhecimento local e considera ledger externo. |
| Customer já persistido incorreto não é revalidado | Q9 reproduz; F7, runbook e rollout agora declaram esse limite sem alegar bloqueio automático ou escrita por usuário. Inventário owner/ambiente e legado íntegro são portões obrigatórios. |

Os documentos de reconciliação, rollout e matriz foram lidos integralmente e
revisados após essas respostas. Não fornecem SQL de desbloqueio ou ferramenta
capaz de repetir cobranças. Se inflight morto exigir escrita futura, o incidente
continua bloqueado até desenho, revisão e autorização próprios.

## Limites e riscos residuais

- Pin inflight pode bloquear indefinidamente; isso preserva segurança, não prova
  disponibilidade nem recuperação financeira concluída.
- As duas condições Q8/Q9 são riscos operacionais críticos reproduzidos. Sem
  prova dos portões, não ativar; sem quarentena seletiva verificada, manter
  checkout global fechado com legado ambíguo.
- JWT/PostgREST hospedados, comportamento financeiro do gateway e sua consistência
  eventual não foram certificados. O transporte foi sintético e o SQL real local.
- Backup/restore, pausa de servidor, encerramento de workers, reconciliação real
  e rollback são planos não executados, com infraestrutura operacional ainda
  não implementada por este PR.
- Ausência de status CI não comprova aprovação CI ou ausência de publicação
  automática. Entender o vínculo Lovable e qualquer automação antes de integrar.

Não executei merge, deploy, migração hospedada, cobrança, reembolso ou consulta
ao gateway real. A recomendação é entregar o PR auditado para decisão posterior
de integração, preservando os bloqueios operacionais explícitos.

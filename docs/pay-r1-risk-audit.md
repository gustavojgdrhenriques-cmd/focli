# PAY-R1 — matriz de riscos e auditoria final

Auditoria iniciada no head 474e5f4bfcbedcf14e2e2d20dd2b0abcfe386256.
Main verificada: 34af0228571ed9dfbfaccce7c3b05f6b31ab2dd2.
Nenhuma observação abaixo autoriza produção, deploy, migração hospedada ou finanças.

## Classificação

Gravidade considera impacto possível; “reproduzido” descreve ensaio local,
não incidente em produção. Cobertura sintética não certifica gateway real.
Portões operacionais impedem ativação sem suas evidências; não são alegações
de defeito novo reproduzível no protocolo homogêneo.

| ID | Risco / gravidade | Reprodução e cobertura | Mitigação / estado |
|---|---|---|---|
| F1 | Inflight após crash antes ou depois do POST; alta disponibilidade, crítica se desbloqueado sem prova | C12, R1/R2/RSQL1; qualidade Q1/Q2 | Pin sem TTL; manter bloqueado. Banco sozinho não distingue as duas histórias. Runbook, sem liberação automática. Residual operacional. |
| F2 | Chave de criação repetida após possível remoção; crítica | R4 customer/checkout com sete dias e chaves sintéticas removidas; guard SQL C12 | Janela menor que20h para create; preservar chave/payload. Não zerar started_at. Bloqueado para investigação após a janela. |
| F3 | Reconciliadores/workers concorrentes; crítica | C1/C3/C11, R3 oito concorrentes, RSQL2 quatro, qualidade Q4 | Row lock + begin pin + fencing. Exclusão administrativa é pré-condição externa, não implementada/testada como recurso pelo PR. |
| F4 | Worker antigo retoma e expira sucessora; crítica | Qualidade Q8 reproduz dano usando checkout da main com backend novo e worker PAY-R1 | Encerramento total de versões antigas e pausa antes de migrar/ativar. Rollout misto bloqueado; SQL isolado não resolve. |
| F5 | Resposta/save perdidos; alta | C4–C6, R2/RSQL2, lost commit RPC | uncertain preserva operação/alvo e IDs; commit atômico não ressuscita intenção. Falha em uncertain conserva pin. |
| F6 | Token/tentativa/conta/ambiente incorretos; crítica | C7/C9/C10, RPC wire, SQL anon/authenticated42501 | Fronteira requireSupabaseAuth + getUser/context; DB seleciona ambiente; RPC service_role somente. Credencial administrativa continua altamente privilegiada. |
| F7 | Legado sem metadata ou customer incorreto/duplicado; crítica | C10, RSQL3, qualidade Q7/Q9: sessão inválida e customer buscado incorreto bloqueiam, mas customerID já persistido incorreto NÃO é revalidado e pode receber sessão | Inventário owner/ambiente e conciliação prévios são portão obrigatório de ativação. Q9 altera fixture privilegiada; não prova escrita por usuário, nem regressão nova. Search e NULL de intenção não provam ausência. Unicidade global não certificada. |
| F8 | Parâmetros/preço/retorno trocados em retry; alta | C5/C8, R3, SQL email/key, qualidade Q4 | Payload persistido, identidade e geração; troca de plano só depois de resolver a tentativa anterior. Regras comerciais preservadas. |
| F9 | Sessão completa ou assinatura pendente; crítica | C10 e testes antigos de reassinatura; qualidade Q5 expire uncertain + complete | Bloqueio; sucessora só após assinatura terminal e verificações existentes. Browser não concede Premium. |
| F10 | Catálogo Drizzle omite0006; alta integração | Novo teste falhou no head inicial:6 descobertas versus7 SQL | Correção mínima no journal; teste usa readMigrationFiles real, sem banco ou migração hospedada. Executor hospedado ainda requer homologação. |
| F11 | Versão nova com RPC antiga / dados parcialmente migrados; alta | Teste RPC legacy begin e RSQL3 | begin sem confirmação de intenção falha fechado. Pausar, não usar fallback nem reset para legado. Migração/versão/grants precisam ser verificados. |
| F12 | Rollback do banco/código apaga evidência, não efeito externo; crítica | Inferência arquitetural; não executar rollback financeiro para testar | Preservar intenções e ledger, tráfego fechado, reconciliação/forward fix; sem down automático. Plano separado. |
| F13 | Vazamento de client_secret, tokens ou IDs; alta | Revisão payments.functions, erros genéricos, logs estáticos; C9/C10 | Secret apenas na resposta autenticada apropriada; não publicar no log. Snapshot real restrito. JWT/hospedado não certificados. |
| F14 | Replay de RPC privilegiada / escrita administrativa arbitrária; crítica | Grants reais e SQL stale actions; RSQL1 | service_role não exposto; usuário não escolhe userId/env no handler. RPC confia no servidor privilegiado e não é API administrativa pública. Não ampliar grants. |
| F15 | Lint e build confundidos com validação financeira real; média | Formatter gerado baseline295, build com aviso conhecido | Declarar falha preexistente separadamente; SDK com transporte falso não certifica Stripe/gateway. |

## Inspeção dos 13 arquivos originais

Leitura integral das fontes novas e alteradas, diff contra main e contratos
adjacentes. Migração0006, checkout.server, checkout-reservation, checkout-errors,
types (nove campos no diff e contexto da tabela), testes de concorrência antigo,
RPC wire, harness, testes PAY-R1 unitários e SQL, docs/pay-r1, parecer inicial e
JSON de resultados. A descoberta Drizzle foi contrastada com o código da
dependência instalada e o journal. Também foram lidos handler autenticado,
gateway sem valores de ambiente, migrações0004/0005 e bootstrap isolado.

Contrato RPC mantém dez argumentos, defaults e omissão de opcionais. A função
SECURITY DEFINER mantém search_path e EXECUTE só para service_role. RLS/grants da
tabela não foram enfraquecidos. A RPC não compara p_user_id a auth.uid porque é
privilégio de servidor; não usá-la como endpoint de usuário ou operador público.

O secret permanece no retorno ao chamador autenticado, sem IDs operacionais em
mensagens públicas. prepareCheckout não aceita autorização por documento; o
handler mantém getUser/context.userId, entitlement e ambiente do banco.
Replay de uma resposta capturada não concede lease válido a outra geração.

## Objeções independentes e respostas

| Objeção da qualidade | Resposta e evidência |
|---|---|
| Ausência em search/list não prova que POST não ocorreu | Runbook §§3–5 exige fonte completa/registro confiável; ausência mantém bloqueio. |
| Morte/idade não distingue pré-POST e pós-efeito | R1/R2 e Q1/Q2 chegam ao mesmo pin; nenhuma limpeza temporal. |
| Não existe lock ou endpoint administrativo de reconcile | Documentado como pré-condição futura não implementada; sem exclusão verificável não executar. R3/RSQL2 provam só coordenação normal. |
| Rollback pode reativar código que não chama begin | Q8 demonstra risco; plano proíbe retorno automático e mantém checkout fechado. |
| Customer legado persistido não é revalidado a cada chamada | Q9 reproduz sessão criada no customer errado após alteração sintética da linha privilegiada; inventário owner/env obrigatório antes da ativação. Não afirmar bloqueio para esse caso nem acesso de usuário à escrita. |
| Bootstrap por glob não prova descoberta da migração | F10 reproduzida e corrigida no journal; SQL mantido intacto. |

Resultados atuais, hashes e conclusão final serão registrados no relatório desta
auditoria e em results/pay-r1-final-audit.json. Os resultados172/58/26 do primeiro
parecer permanecem históricos, vinculados ao conteúdo identificado naquele arquivo.

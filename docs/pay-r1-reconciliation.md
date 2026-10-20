# PAY-R1 — runbook de investigação e reconciliação

Status: procedimento para operação futura; nenhuma consulta real ou mutação
financeira autorizada por este documento. Exercícios atuais usam dados sintéticos.
Aplicável ao protocolo 0006 do PR #8. Consulte [riscos](pay-r1-risk-audit.md)
e [implantação/rollback](pay-r1-rollout.md).

## Garantias e limites que orientam a decisão

O estado inflight prova que begin foi persistido; não prova que o POST começou,
terminou ou falhou. Banco e gateway não participam da mesma transação. Nem morte
do processo, lease vencido, ausência no search/list, status HTTP perdido ou idade
de dias demonstram ausência de efeito externo.

O código normal consegue retomar uncertain sob novo claim, mesma operação,
tentativa, alvo e parâmetros. Creates exigem started_at válido, não futuro e
idade menor que 20h no relógio SQL. Não usar essa janela como autorização manual
para repetir POST. A documentação Stripe diz que uma chave pode ser removida
após pelo menos 24h; reutilizá-la após remoção pode iniciar nova operação.
[Fonte primária: idempotência](https://docs.stripe.com/api/idempotent_requests).

Inflight de worker morto não tem uma RPC administrativa de desbloqueio neste PR.
Não há endpoint de reconciliação, lock administrativo, fila de suporte, ferramenta
de replay ou mecanismo de quarentena por usuário implementados por este runbook.
O fluxo normal de uncertain não é uma ferramenta administrativa. reset_stale
continua uma RPC privilegiada de legado: para linha idle sem sessão e antiga,
pode rotacionar. Não inferir que isso seja seguro para legado não conciliado.

## 1. Abrir incidente e garantir exclusão

Antes de investigar em ambiente real, obter autorização explícita que delimite
ambiente, conta, acesso somente leitura e responsável. Não solicitar nem copiar
credenciais para documentos, chats, PRs ou navegador do usuário.

Abrir registro durável e restrito, com chave de exclusão (usuário, ambiente).
A tentativa e sua geração ficam no registro; a exclusão cobre também futuras
gerações do mesmo usuário/ambiente. Designar um executor e um revisor. Uma
atribuição informal em chat não substitui exclusão verificável.

Pré-condição de qualquer correção futura: impedir novos checkouts no servidor e
encerrar todos os workers capazes de atuar nesse usuário/ambiente; se não existir
bloqueio seletivo comprovado, manter checkout global pausado. Interromper também
reconciliações concorrentes. Usar mecanismo compartilhado de exclusão operacional
previamente aprovado, auditável e que impeça dois executores; sua implementação
não é fornecida aqui. Não prosseguir se o mecanismo não existir ou não puder ser
verificado. Sua expiração não autoriza takeover automático: um executor antigo
pode ainda estar ativo. Revalidar a exclusão antes de cada decisão.

Uma transação SQL aberta durante consultas externas não é o lock administrativo:
não manter row lock entre inspeções de rede. As RPCs normais coordenam workers,
não autorizam um operador a forçar a intenção.

## 2. Identificar sem divulgar segredos

Capturar em repositório de evidências restrito: número do incidente, SHA do
código/SQL, usuário, ambiente selecionado no banco, tentativa, operação, estado,
alvo, started_at, lease_until e IDs locais de customer/price/session.

Capturar a geração e uma impressão do lease token em ferramenta aprovada;
não registrar token em texto em logs públicos. Capturar payload original ou
referência imutável e sua impressão: email original protegido, lookup key,
stripe_price_id, customer, return_url, automatic_tax, customer_update e metadata.
Email, IDs de objetos e client_secret não devem aparecer no PR ou na resposta
ao usuário. client_secret e chaves nunca entram no dossiê comum.

Derivação existente da chave, sem inventar nova geração:
- customer: focli:customer:<attempt_id>;
- checkout: focli:checkout:<attempt_id>;
- expire: focli:expire:<provider_target>.

A chave identifica uma operação; não comprova que o gateway ainda a retém.
Não substituir email, preço, retorno, customer ou metadata por valores atuais
da interface durante uma investigação de tentativa antiga.

## 3. Snapshot somente leitura do banco

Em operação futura autorizada, usar acesso de auditoria aprovado, restrito ao
servidor e à necessidade. A tabela hoje é privada, sem SELECT para
anon/authenticated; este documento não cria um papel de auditoria.
Nunca expor service_role ou a RPC administrativa ao navegador.

Modelo parametrizado, informativo; não executado nesta tarefa:

```sql
BEGIN TRANSACTION READ ONLY;
SELECT user_id, environment, attempt_id, provider_operation, provider_state,
       provider_target, started_at, lease_until,
       price_id, return_url, stripe_customer_id, stripe_price_id, stripe_session_id
FROM public.checkout_attempts
WHERE user_id = $1::uuid AND environment = $2::text;
COMMIT;
```

Parâmetros devem ser fornecidos pelo mecanismo aprovado, não por concatenação.
Conferir premium_environment no mesmo contexto e as assinaturas locais
relacionadas ao usuário/ambiente. Preservar snapshot e horário UTC. Se houver
mudança de tentativa, token, configuração ou estado desde a captura, interromper,
invalidar a decisão anterior e recolher evidências. Não chamar claim para
simular uma leitura: claim altera a reserva.

## 4. Consulta futura ao gateway, apenas leitura e autorizada

Não executada nesta tarefa. Uma autorização futura de leitura não autoriza POST,
expire, create, cancelamento, cobrança, reembolso ou alteração de assinatura.

Conferir a conta/conexão e ambiente exatos antes de consultar IDs. Preferir
retrieve por ID conhecido, registros de requisição e chave idempotente, com
paginação completa aprovada. Search/list são evidências auxiliares; ausência
não prova que a operação não ocorreu. Se não houver registro confiável por
chave, escalar ao provedor; não inventar endpoint de consulta por chave.

Comparar customer, usuário/metadata, tentativa, livemode, preço/itens, retorno,
modo, status da sessão, assinatura vinculada e status financeiro. Conferir
customers legados persistidos: o fluxo normal não faz retrieve de cada customer
já salvo. O ensaio Q9 confirma que uma fixture privilegiada com customerID errado
pode criar sessão nesse customer; não existe bloqueio automático para esse caso.
Examinar outras sessões/assinaturas no mesmo customer e vínculos
legados conhecidos; não declarar unicidade global por uma única busca.

Registrar request IDs, timestamps e resultados sanitizados com origem e
completude. Divergência, falta de metadata, paginação incompleta, conta errada,
consistência eventual ou efeito ainda em execução mantêm o incidente aberto.

## 5. Comparar e decidir

| Evidência | Decisão segura nesta versão |
|---|---|
| Worker pode estar ativo ou versão antiga pode retomar | Manter bloqueado; drenar e escalar. |
| inflight sem evidência conclusiva sobre o efeito | Manter bloqueado, independentemente da idade. |
| Efeito confirmado, identidade e parâmetros compatíveis, mas ID ausente no banco | Registrar candidato a reconciliação; não repetir create nem limpar intenção. Worker morto exige mudança operacional específica, revisada e autorizada. |
| uncertain dentro da janela e objeto compatível | A retomada normal existe e usa a mesma intenção. Uma retomada administrativa não está autorizada; se for proposta, revisar separadamente, sob exclusão e payload preservado. |
| uncertain de create com 20h ou mais | Não repetir criação, nem gerar nova chave; investigar e escalar. |
| Sessão expire já expired e identidade compatível | Candidato à confirmação pelo protocolo normal; confirmação administrativa exige autorização separada. Não repetir expire para testar. |
| Sessão complete, assinatura ativa/pendente ou pagamento existente | Não criar sucessora nem forçar Premium. Conferir estado e webhook pelo processo autorizado. |
| Sessão open desconhecida, customer duplicado ou metadata insuficiente | Manter bloqueado e escalar; não expirar automaticamente. |
| Legado sem intenção, sessão ou parâmetros suficientes | NULL não prova ausência de efeito. Manter bloqueado; não usar reset_stale como reconciliação. |
| Evidência forte de que nenhuma chamada ocorreu | Ainda não limpar manualmente: propor reconciliação com comparação de geração/estado, revisão e autorização específicas. |

Qualquer futura escrita de reconciliação precisa de desenho próprio: exclusão
verificada, checagem atômica da geração/token/estado/identidade esperados,
negação se o estado mudou e registro antes/depois. Não restaurar um token antigo,
não apagar a linha e não permitir que uma atualização desprotegida habilite um
worker atrasado. Este PR não implementa tal escrita; quando ela for necessária,
o incidente fica bloqueado até sua implementação/revisão/autorização.

## 6. Registro auditável e encerramento

Registrar executor/revisor, autorizações, aquisição/liberação da exclusão,
snapshots e suas impressões, origem dos dados, timestamps UTC, hipóteses,
divergências, decisão e justificativa. Preservar histórico; correções de análise
são novos registros, nunca sobrescrita da decisão anterior. Dados reais ficam
fora do GitHub.

Antes de encerrar: reler banco e estado externo autorizado, confirmar que a
geração não mudou, verificar vínculo único e compatível dentro do escopo
investigado, ausência de nova sessão indevida e status da assinatura/entitlement.
Se não houver escrita autorizada, registrar explicitamente “mantido bloqueado”;
isso não é recuperação concluída.

Só liberar a exclusão após revisão do registro e confirmação de que nenhum
executor antigo pode retomar. A reabertura do tráfego é decisão separada do
encerramento de um incidente. Este documento não concede nenhuma dessas
permissões.

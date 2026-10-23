# PAY-R1 — plano futuro de implantação e rollback

Plano não executado. Merge, deploy, migração hospedada, acesso real e operações
financeiras dependem de autorizações próprias. O PR permanece em rascunho.
Leia o [runbook](pay-r1-reconciliation.md) e a [matriz de riscos](pay-r1-risk-audit.md).

## Portões de segurança

| Portão | Evidência necessária para operação futura |
|---|---|
| Revisão e autorização | SHA final, SQL/hash, resultados locais e revisão humana; aprovação explícita por etapa. |
| Separação de merge e deploy | Confirmar no sistema real se push/merge da branch conectada aciona Lovable/CI/publicação. Não integrar se isso implicar deploy não autorizado. Nenhum automatismo foi verificado em produção nesta tarefa. |
| Pausa efetiva | Controle de manutenção aprovado na fronteira de servidor, que rejeite createCheckoutSession antes de entrar no protocolo; esconder botão não basta. Não há feature flag de pausa criada pelo PR. |
| Drenagem comprovada | Inventário de todas as versões, instâncias, filas, retries e solicitações em voo; instâncias antigas encerradas e incapazes de retomar. Só esperar dois minutos é insuficiente. |
| Legado conciliado | Inventário por usuário/ambiente, IDs, metadata, sessões e assinaturas; ambiguidades bloqueadas pelo runbook. Sem quarentena seletiva efetiva, não reabrir globalmente com legado pendente. |
| Backup/recuperação | Backup consistente de esquema, função, grants, configuração, reservas e vínculos; restauração ensaiada em ambiente isolado sob autorização própria. Retenção e acesso definidos sem segredos nos logs. |
| Migração reproduzível | Journal descobre 0000–0006; executor real homologado aplica 0006 exatamente uma vez e registra hash/transação. O bootstrap local por glob não certifica executor hospedado. |
| Reconciliação operacional | Executor, revisor e exclusão durável verificáveis. Inflight morto pode exigir ferramenta/mudança separada; não prometer que o runbook sozinho o desbloqueia. |

Se a plataforma não permitir pausar chamadas e encerrar completamente workers
antigos, **não ativar PAY-R1**. Um proxy somente do navegador, cooldown ou TTL não
resolve uma requisição antiga já em execução. Restringir também toda ferramenta
privilegiada capaz de chamar reset_stale ou escrever checkout_attempts.

Dois ensaios adversariais confirmam esses portões: Q8 reproduz o worker antigo
expirando uma sessão sucessora; Q9 demonstra que customerID incorreto já salvo
na linha privilegiada pode receber checkout. O fluxo não reconsulta todo customer
persistido. Sem inventário owner/ambiente correto, manter checkout fechado.

## Ordem proposta, com tráfego fechado

1. Congelar os SHAs de código, migração e catálogo e registrar responsáveis.
   Validar procedimento primeiro em infraestrutura isolada. Não fazer merge
   antes de entender eventuais automações da branch conectada.
2. Pausar novos checkouts no servidor, inclusive chamadas diretas e retries.
   Preservar os fluxos existentes de webhook/entitlement conforme plano próprio;
   não desligar recebimento financeiro indiscriminadamente.
3. Drenar e terminar todas as instâncias antigas. Interromper retries/filas que
   possam ressuscitá-las; conservar evidência de encerramento. Ausência momentânea
   de tráfego em dashboard não é prova de que um worker pausado não retomará.
4. Inventariar e reconciliar legado sob o runbook. Comparar snapshots do banco e
   consultas futuras autorizadas ao gateway. Sem informações suficientes, parar.
5. Fazer o backup aprovado e conferir a capacidade de recuperação. Registrar
   estado externo de referência: backup do banco não contém o ledger do provedor.
6. Aplicar a migração aditiva 0006 com o executor aprovado, em transação e
   janela controlada, verificando catálogo, constraint, função e grants. Não
   reaplicar bootstrap 0000–0006 a banco compartilhado; ele é só para testes.
7. Implantar exclusivamente código PAY-R1, ainda sem tráfego de checkout.
   Conferir todas as instâncias pelo SHA e impedir rollback automático para
   versões anteriores. SQL novo sozinho não cerca POST de código antigo.
8. Verificar os contratos e permissões no ambiente autorizado. Rodar smoke
   sintético em ambiente de teste separado, sem live credentials. O fluxo novo
   contra RPC antiga falha fechado em begin, mas não se usa rollout parcial
   como estratégia de operação.
9. Com legado resolvido, exclusão de versões confirmada e autorização de
   ativação, reabrir de maneira controlada e monitorar invariantes.
10. Arquivar evidências, confirmar que nenhum worker antigo reapareceu e manter
    a capacidade de pausar imediatamente. Nenhuma etapa acima foi executada.

Não misturar código antigo e novo durante migração, canário, recuperação ou
rollback. A migração pode existir com tráfego fechado; a ativação exige o par
código/SQL compatível e todos os portões satisfeitos.

## Verificações e interrupção após uma ativação futura

Monitorar por ambiente e tentativa: quantidade/idade de inflight/uncertain,
erros de geração, chamadas rejeitadas, objetos criados, sessões desconhecidas,
duplicações, latência e status da assinatura/entitlement. Usar correlação
sanitizada; não emitir client_secret, email, chaves ou lease token.

Conferir que repetição normal reaproveita resultado, request simultânea não
gera efeito adicional, mudança de plano expira apenas o alvo persistido e conta
errada não vê resultado. Os testes locais comprovam o protocolo sintético/SQL;
essas verificações futuras não estão declaradas como executadas.

Parar a ativação e fechar o checkout se houver versão antiga, falha de migração
ou grants, identidade/ambiente divergente, efeito sem correspondência, duplicação,
erro de consistência, indisponibilidade de auditoria/exclusão ou aumento não
explicado de intenções pendentes. Idade gera alerta e investigação, não liberação.

## Rollback consciente dos efeitos externos

1. Pausar novos checkouts e cessar retries; inventariar e encerrar executores.
   Conservar banco, evidências e registros externos. Não limpar intenção para
   reduzir a fila de incidentes.
2. Se nenhum efeito novo ocorreu e tráfego nunca abriu, preferir manter esquema
   aditivo e checkout fechado enquanto se corrige para frente. Só considerar
   reversão de código/SQL após prova de ausência de workers e efeitos pendentes,
   nova análise e autorização. Este documento não fornece down migration.
3. Se qualquer efeito externo ocorreu ou for ambíguo, não restaurar snapshot
   anterior como rotina. Isso apagaria o conhecimento local sem desfazer
   customer, sessão, assinatura ou pagamento no gateway. Preservar 0006 e as
   intenções; manter tráfego fechado e reconciliar.
4. Não reativar automaticamente o checkout antigo sobre SQL 0006: ele não chama
   begin e continua capaz de expirar sessão sucessora. Fallback aceitável é
   serviço com checkout fechado ou versão corrigida compatível, sob autorização.
5. Eventual recuperação de desastre a partir de backup exige reconstruir o
   vínculo com o estado externo sob plano próprio, comparação auditada e testes.
   Reembolso, cancelamento, expiração e cobrança são operações separadas,
   irreversíveis em relação a git revert e nunca implícitas em rollback.
6. Reabertura só após nova revisão, todos os portões satisfeitos e autorização.

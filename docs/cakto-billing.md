# Cobrança do Focli com Cakto

O checkout usa o produto Cakto **Focli Premium Mensal** (`167fe10c-853d-45c9-8542-72b83e357e9c`). As três ofertas dão os mesmos benefícios Premium do Focli e diferem em preço e duração. Catálogo confirmado pela API Cakto em 2026-11-13:

| Oferta                   | ID        | Preço     | Recorrência             |
| ------------------------ | --------- | --------- | ----------------------- |
| Focli Premium Mensal     | `abo6oay` | R$ 19,90  | 30 dias                 |
| Focli Premium Trimestral | `di9bggj` | R$ 49,90  | 90 dias                 |
| Até O Enem de 2027       | `6teukap` | R$ 149,90 | 365 dias, com renovação |

A compra começa na página `/premium` com a conta Focli autenticada. O servidor cria uma referência opaca para aquela conta e oferta, e encaminha ao checkout hospedado. A Cakto retorna essa referência na notificação assinada. E-mail no checkout e retorno no navegador não autorizam acesso. Use a página do Focli nos links de divulgação: compras em links Cakto avulsos sem a referência ficam sem vínculo, e exigem atendimento com verificação da compra e da conta. Nunca vincule usando só o e-mail. Se uma referência reutilizada gerar uma segunda cobrança, confira o pedido no painel e trate a cobrança duplicada antes de qualquer alteração de acesso.

Cada pagamento válido libera o período da oferta a partir de `paidAt`. Reenvios não duplicam o período. Cancelar interrompe a renovação na Cakto; o período já pago continua valendo. Reembolso confirmado ou chargeback revogam apenas o pedido afetado. Se uma disputa for revertida sem nova cobrança, valide o estado com a Cakto e revise o caso antes de conceder acesso; o reenvio de uma aprovação antiga não reabre o pedido.

## Ativação de produção

1. Confirme o Supabase do site (`wrehtswkrpusloevceks`), a versão atual das migrations, o ambiente `live`, e a restauração isolada de um backup atualizado. Aplique a migration `0014_cakto_memberships.sql` após autorização; não use um banco de teste ou a conta de um estudante para comprovação.
2. Publique o código com `CAKTO_CHECKOUT_ENABLED` desativado. Preserve as credenciais, o webhook e o portal do Stripe para assinaturas existentes.
3. Crie o webhook aprovado para aquele produto: `https://focli.com.br/api/public/payments/cakto-webhook`, eventos `purchase_approved`, `subscription_renewed`, `refund`, `chargeback`. A criação pela API requer `write` e `webhooks`. Confira o histórico de apps antes de repetir uma criação que retornou erro de rede: a operação pode não ser idempotente.
4. Configure `CAKTO_WEBHOOK_SECRET` como variável sensível no ambiente Production do Vercel. Use o segredo gerado pela Cakto diretamente no campo seguro; nunca copie para chat, arquivo versionado, linha de comando ou log. Faça deploy com a nova variável e o checkout ainda desativado.
5. Envie uma [notificação de teste da Cakto](https://docs.cakto.com.br/api-reference/webhooks/test-webhook). Ela não cobra e deve receber `204` com uma assinatura válida. O teste usa dados fixos e só valida conectividade e assinatura; o teste local verifica vínculo de conta, oferta e acesso. Confirme também que uma requisição sem assinatura recebe `401`.
6. Antes de mudar o checkout, verifique as sessões Stripe abertas recentemente e aguarde as que ainda podem ser pagas expirarem. Só então configure `CAKTO_CHECKOUT_ENABLED=true` em Production e publique novamente. Verifique as três ofertas, o login, o redirecionamento ao checkout, o bloqueio de novas sessões Stripe live e a gestão das assinaturas antigas. Monitore a primeira venda real, sem criar uma cobrança de teste em produção.

Se a ativação precisar ser interrompida, volte a flag `CAKTO_CHECKOUT_ENABLED` para `false` e republique, preservando `CAKTO_WEBHOOK_SECRET`, as notificações e o histórico de pagamentos. A flag só controla novos checkouts. Após qualquer compra, não reverta a migration de acesso em produção.

A rota retorna `204` após persistência ou quando o produto/evento está fora de escopo. Erros de assinatura retornam `401`; mensagens assinadas fora do contrato retornam `422`; falhas de persistência retornam `503`. A Cakto [não repete automaticamente entregas com resposta não 2xx](https://docs.cakto.com.br/conceitos/webhooks#retentativas). Consulte o [histórico de eventos](https://docs.cakto.com.br/api-reference/webhooks/event-history), corrija a causa e [reenvie a entrega](https://docs.cakto.com.br/api-reference/webhooks/resend-event). Os logs do Focli não incluem corpo, segredo, dados do comprador ou IDs de pedidos.

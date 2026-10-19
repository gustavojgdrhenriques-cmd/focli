# Destravar checkout após tentativa antiga que falhou

## Problema confirmado
Se a primeira tentativa de abrir o checkout Premium falha antes de existir uma página de pagamento, a tentativa fica salva sem sessão. Depois de 20 horas, toda nova tentativa responde "entre em contato com o suporte", e nada no sistema limpa essa tentativa. O cliente fica bloqueado para sempre.

## Correção proposta
Uma tentativa sem sessão é "segura para recomeçar" quando já passou tempo suficiente para que qualquer página de pagamento criada por ela tenha expirado no Stripe (páginas de pagamento expiram em até 24 h).

1. Nova regra no banco: permitir recomeçar uma tentativa sem sessão somente se ela começou há mais de 25 horas. Gera nova identificação de tentativa e novo horário de início, mantendo o cliente Stripe já salvo.
2. No servidor de checkout:
   - Entre 20 h e 25 h sem sessão: mensagem "aguarde e tente novamente mais tarde" (sem pedir suporte).
   - Acima de 25 h: antes de recomeçar, conferir no Stripe que o cliente não tem assinatura ativa/pendente nem página de pagamento aberta (expirando as abertas do usuário, como já é feito). Só então recomeçar e seguir o fluxo normal.
3. Mensagem de suporte fica apenas para casos realmente ambíguos (ex.: assinatura não finalizada encontrada).

## Testes
- Tentativa sem sessão com 26 h: recomeça e entrega checkout.
- Tentativa sem sessão com 21 h: mensagem de espera, sem criar página nova.
- Tentativa antiga com assinatura ativa no Stripe: não recomeça.
- Banco isolado: recomeçar recusado antes de 25 h, aceito depois, e trabalhadores antigos continuam bloqueados.

## Detalhes técnicos
- Migração aditiva: `CREATE OR REPLACE FUNCTION manage_checkout_attempt` adicionando ação `reset_stale` (exige lease válido, `stripe_session_id IS NULL`, `started_at < now() - interval '25 hours'`; novo `attempt_id`, limpa `stripe_price_id`).
- `CheckoutReservations.resetStale` em `checkout-reservation.server.ts`; uso em `prepareCheckout` antes do guard de 20 h.
- Requer aplicar migração no banco hospedado — confirmar aprovação antes.

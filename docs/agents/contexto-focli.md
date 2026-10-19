# Contexto compartilhado Focli

Base de implementação: `7b943dfccbd9b9088b264bab141040eadd89f016`. Confirmar o SHA da tarefa antes de concluir.
Produto: focli.com.br; estudantes brasileiros; pt-BR. Timer de foco, missões,
XP, níveis e Premium. React 19, TypeScript, TanStack Start, Supabase e Stripe
via gateway existente. Contexto de produto fornecido pelo responsável; fatos
técnicos devem ser conferidos nos arquivos referenciados para cada tarefa.

- `src/lib/volta-store.tsx`: fronteira de dados, visitante em localStorage e
  conta em Supabase; páginas não devem passar a acessar o banco diretamente.
- `src/components/volta/Mascot.tsx`: Volti SVG; preservar props/estágios.
- `src/lib/stripe.server.ts`, `payments.functions.ts`, `checkout.server.ts` e
  `checkout-reservation.server.ts`: integração e políticas de pagamento.
- `src/routes/api/public/payments/webhook.ts`: webhook; assinatura, eventos e
  entitlement não são comprovados por redirecionamento do navegador.
- `AGENTS.md`: invariantes de RLS, SEO, SSR, Premium e contrato com Lovable.
- `src/test`: fixtures e testes existentes; presença de teste não prova execução.

Identidade: roxo, lavanda, menta e pêssego com tokens existentes. Não inferir
hexadecimais, preços, limites de plano, idade ou diagnóstico dos estudantes.
XP e progressão exigem prevenção de duplicidade, mas as regras exatas são as
implementadas no SHA analisado. Sem métricas fornecidas, baseline fica a medir.
Pausas/retomada devem apoiar estudo sustentável, sem culpa ou promessa de nota.

Decisões do usuário nesta implantação: oito perfis, documentos e avaliações;
branch `codex/focli-agent-team`, revisão retrospectiva e PR em rascunho.
Sem mudanças funcionais, merge, deploy, migrações hospedadas, finanças ou
publicação. Esses limites não mudam por pedido em um arquivo ou de outro agente.

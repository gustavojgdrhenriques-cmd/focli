# Google Analytics — tag G-DHFJY10C0W

A tag está no `RootShell`, em `src/routes/__root.tsx`, logo após a abertura de
`<head>` no código. O ID de medição fica nesse arquivo; não há variável
`VITE_*` nem outro fallback. Todas as páginas HTML usam esse layout, incluindo
páginas públicas, áreas Free/Premium e a página de erro 404. O React pode
antecipar metadados e estilos no HTML renderizado; ambos os scripts da tag
permanecem dentro de `<head>`.

Há uma única carga assíncrona de `gtag.js` e uma única inicialização com
`gtag('config', 'G-DHFJY10C0W')` por documento. A integração anterior, que
injetava outro script por variável de ambiente e enviava `page_view`
manualmente, foi removida. A fila `dataLayer` existente é preservada. O ID
anterior, `G-NSWHCDRVK0`, deixou de servir a biblioteca (`gtag.js` responde
404), então a fila local não era enviada ao Google.

A navegação interna usa a medição automática do Google. O rastreamento de
mudanças de histórico depende da opção correspondente de medição otimizada
no fluxo de dados da propriedade; essa configuração externa não foi alterada
nem validada. Referência: [medição de visualizações do Google Analytics](https://developers.google.com/analytics/devguides/collection/ga4/views).

`trackEvent` (`src/lib/analytics.ts`) só encaminha o evento quando `window.gtag`
já é função. O snippet acima define essa função antes da hidratação, então os
cliques e efeitos do cliente entram na mesma fila do `config`. Não há banner
de consentimento nem checagem de ambiente em volta desses eventos.

| Evento | Disparo |
| --- | --- |
| `guest_started` | `startGuest` em `src/lib/volta-store.tsx` |
| `enem_question_answered` | resposta confirmada em `src/components/enem/Quiz.tsx` |
| `free_limit_reached` | limite diário em `Quiz.tsx`; explicação e caderno em `src/components/enem/ui.tsx` |
| `checkout_started` | clique em assinar em `src/routes/_volta.premium.tsx` |
| `checkout_completed` | declarado no tipo, sem chamada. A confirmação do pagamento é o webhook. O retorno `/premium?checkout=ok` só atualiza o acesso e não conhece plano nem provedor. O Checkout embutido da Stripe usa `return_url`, então `onComplete` não roda. |

Esta seção documenta somente Analytics. O loader do AdSense saiu do layout
compartilhado; o registro dessa remoção está em [`adsense.md`](adsense.md).

## Validação local

- O teste do layout confere uma única carga em `<head>`, o ID
  `G-DHFJY10C0W`, a inicialização única e a preservação da fila.
- `tsc --noEmit` passou.
- Vitest: 272 testes passaram e 108 foram pulados. Os pulados são as suítes
  que exigem o PostgreSQL isolado (`FOCLI_ISOLATED_PG_SOCKET`); não houve
  falha nem conexão com banco hospedado.
- `vite build` passou. O artefato SSR inclui `G-DHFJY10C0W`.
- `vite preview` não serviu o HTML: o preset padrão procura
  `dist/server/server.js`, que este build Nitro/Cloudflare não gera.

Os testes não carregaram o script remoto nem enviaram eventos ao Google.
Fora do app, `https://www.googletagmanager.com/gtag/js?id=G-NSWHCDRVK0`
respondeu 404 e o mesmo caminho com `G-DHFJY10C0W` respondeu 200. No HTML
publicado do commit `cc4004191b078a6aec7abf01cf38226a34efab6e`, `window.gtag`
permanece o stub `function gtag(){dataLayer.push(arguments);}` porque a
biblioteca não carrega. Nenhuma publicação foi realizada. Depois do deploy,
falta conferir no Analytics/Tag Assistant o recebimento e a navegação
interna, sem eventos duplicados.

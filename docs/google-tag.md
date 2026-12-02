# Google Analytics — tag G-NSWHCDRVK0

A tag fornecida pelo proprietário está no `RootShell`, em
`src/routes/__root.tsx`, logo após a abertura de `<head>` no código. Todas as
páginas HTML usam esse layout, incluindo páginas públicas, áreas Free/Premium
e a página de erro 404. O React pode antecipar metadados e estilos no HTML
renderizado; ambos os scripts da tag permanecem dentro de `<head>`.

Há uma única carga assíncrona de `gtag.js` e uma única inicialização com
`gtag('config', 'G-NSWHCDRVK0')` por documento. A integração anterior, que
injetava outro script por variável de ambiente e enviava `page_view`
manualmente, foi removida. A fila `dataLayer` existente é preservada.

A navegação interna usa a medição automática do Google. O rastreamento de
mudanças de histórico depende da opção correspondente de medição otimizada
no fluxo de dados da propriedade; essa configuração externa não foi alterada
nem validada. Referência: [medição de visualizações do Google Analytics](https://developers.google.com/analytics/devguides/collection/ga4/views).

Esta seção documenta somente Analytics. O loader do AdSense saiu do layout
compartilhado; o registro dessa remoção está em [`adsense.md`](adsense.md).

## Validação local

- Quatro novos testes: presença única no layout, localização em `<head>`, ID
  correto, inicialização única e preservação da fila de eventos.
- Suíte completa: 107 testes passaram em 14 arquivos, sem falhas ou ignorados;
  PostgreSQL temporário local, sem conexão com banco hospedado.
- TypeScript, build e ESLint dos dois arquivos de código alterados passaram.
- HTML servido localmente: uma carga e uma configuração dentro de `<head>`
  em `/`, `/premium`, `/entrar`, `/hoje`, `/foco`, `/progresso`, `/mascote`,
  `/jornadas`, `/cadastro`, `/redefinir-senha` e uma rota inexistente (404).

Os testes não carregaram o script remoto nem enviaram eventos ao Google.
Nenhuma publicação foi realizada. Após uma publicação autorizada, permanece
pendente conferir o recebimento no Analytics/Tag Assistant e a medição de
navegação interna, verificando ausência de eventos duplicados.

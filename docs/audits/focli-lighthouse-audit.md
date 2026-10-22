# Auditoria Lighthouse do Focli

Base examinada: `9fae80d43831d8a6d697dfd9aef13a9a1a805997` (`main` remota em 22/10/2026). Branch de trabalho: `codex/focli-lighthouse-audit-fixes`. A página pública foi observada sem autenticação ou dados de usuário.

## NO_FCP e alcance da evidência

O relatório recebido traz somente `NO_FCP` e categorias com erros; não contém trace, versão do navegador, perfil ou parâmetros. Sua causa exata não é recuperável desse material. Na verificação atual, `https://focli.com.br/` respondeu `200` sem redirect e entregou HTML SSR com `h1`, `main` e conteúdo. O navegador em primeiro plano mostrou a homepage pintada e o primeiro Tab focou o logo com indicador visível. Lighthouse 13.5.0 em Chromium 155 headless no Windows produziu FCP válido e `runtimeError: null` em três execuções desktop e três mobile. Assim, não há prova de falha permanente da aplicação; falha do ambiente original ou intermitência continuam hipóteses. Não foi feita mudança no app para mascarar `NO_FCP`.

Relatórios brutos da medição pública antes do deploy das correções: `outputs/lighthouse-public-desktop-{1,2,3}.json` e `outputs/lighthouse-public-mobile-{1,2,3}.json` no workspace desta tarefa. Essas métricas medem a versão publicada, não a branch. Perfil novo de Chrome, extensões desativadas, cache próprio de cada processo, headless; a captura visual adicional foi feita em navegador visível. Não foram capturados HAR sanitizado, trace separado ou screenshot do erro original, pois a execução original não foi fornecida. Os JSONs do Lighthouse incluem trace e screenshot de suas próprias execuções válidas.

| Hipótese para o `NO_FCP` original | Evidência e decisão |
|---|---|
| Ambiente de auditoria (janela suspensa/segundo plano, perfil ou processo) | Compatível com a mensagem recebida e com seis execuções atuais sem erro. Não comprovada sem trace original. |
| Falha permanente de renderização da homepage | Contradita pelo HTML SSR, pintura visual e seis FCPs válidos. |
| Intermitência de rede ou inicialização | Não descartada; as métricas mobile variaram muito, mas nenhuma execução atual deu `NO_FCP`. |
| Problema exclusivo de outra rota/dispositivo | A amostra atual cobre homepage desktop/mobile; outras rotas são avaliadas separadamente. |

## Inventário técnico

React 19.2 e TanStack Start 1.168.60, Vite 8.1.5, SSR de rotas por arquivos em `src/routes`, shell em `src/routes/__root.tsx`, servidor em `src/server.ts` e configuração em `vite.config.ts`. O projeto usa renderização SSR com hidratação do cliente; não há HTML de entrada estático autoral. Hospedagem pública responde por Cloudflare/Lovable. Headers de produção são geridos fora deste PR. CSS Tailwind 4 em `src/styles.css`; fontes DM Sans e Manrope vêm de Google Fonts. Volti é SVG em `src/components/volta/Mascot.tsx`. O logo era um PNG remoto de 1254×1254, 805.568 bytes, exibido a cerca de 56×56.

Rotas públicas e política de indexação: `src/lib/seo.ts`, `src/lib/sitemap.ts`, `src/routes/sitemap[.]xml.ts`, `public/robots.txt`. Páginas no sitemap: `/`, `/premium`, `/guia-timer-de-estudo`; autenticação e áreas de usuário ficam de fora. O gate de rotas privadas está em `src/routes/_volta.tsx`, com estado em `src/lib/volta-store.tsx`. Não foi localizado service worker nem configuração PWA. Os testes existentes usam Vitest e jsdom; não havia suíte Lighthouse, Playwright ou axe-core versionada. Configuração CSP e cache do HTML devem ser avaliadas na camada de hospedagem antes de qualquer alteração; a resposta pública observada envia `Cache-Control: no-cache` e HSTS.

## Problemas comprovados e mudanças

Lighthouse da homepage publicada identificou `image-delivery-insight` com cerca de 786 KiB de economia no logo e falha `color-contrast` em navegação, texto secundário, selo menta e outros elementos. A branch passa a servir uma versão local WebP de 112×112, 4.594 bytes, do mesmo logo, e atualiza as dimensões do elemento. Os tokens de texto roxo, neutro, menta, dourado e pêssego em `src/styles.css` foram escurecidos preservando a paleta. São correções de evidências específicas, sujeitas à reavaliação visual e do Lighthouse após publicação autorizada.

O Lighthouse público também apontou resposta inicial de aproximadamente 930 ms, CSS bloqueante e cerca de 175 KiB de JavaScript não usado. Esses itens dependem de medição e compatibilidade adicionais; este PR não modifica pipeline, fontes, cache privado, scripts de analytics ou infraestrutura.

## Acessibilidade, SEO e segurança

A homepage pintou com landmarks e título principal. A categoria acessibilidade foi 96/100 em desktop e mobile; o contraste é o defeito confirmado. O primeiro Tab exibiu foco visível no logo. Não existe skip link na homepage. Teste manual completo de teclado, axe-core e fluxos autenticados ainda não foi executado. Não se atribui conformidade WCAG integral a essa pontuação.

A medição deu SEO 100/100 na homepage pública em desktop e mobile. O código declara `pt-BR`, title, description, canonical, Open Graph e dados estruturados. As três rotas públicas do sitemap responderam `200`, assim como `/sitemap.xml` e `/robots.txt`; uma rota inexistente respondeu `404`. Sitemap e robots são cobertos por testes existentes. Rotas privadas não foram navegadas com conta real. A categoria Best Practices deu 100/100 no mesmo relatório, sem equivaler a uma auditoria de segurança completa. O HEAD público apresentou HSTS, `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin`; não apresentou CSP nem header explícito contra embedding. Qualquer proposta de CSP/clickjacking exige testar autenticação, analytics, fontes e pagamentos em ambiente autorizado. Nenhuma política, autenticação, header, cookie ou fluxo de pagamento foi alterado.

## Métricas

Medianas de três medições válidas por configuração, com variação observada entre parênteses. A variação mobile é substancial e não permite atribuir uma diferença pequena a uma mudança de código. INP depende de dados de campo e não foi medido por estas execuções de laboratório.

| Métrica | Relatório original | Público desktop antes | Público mobile antes | Branch depois |
|---|---:|---:|---:|---:|
| Performance | indisponível — NO_FCP | 80/100 (70–80) | 51/100 (43–76) | pendente |
| Accessibility | indisponível — NO_FCP | 96/100 | 96/100 | pendente |
| Best Practices | indisponível — NO_FCP | 100/100 | 100/100 | pendente |
| SEO | indisponível — NO_FCP | 100/100 | 100/100 | pendente |
| FCP | indisponível — NO_FCP | 1,888 s (1,748–2,121) | 4,710 s (3,447–8,303) | pendente |
| LCP | indisponível — NO_FCP | 1,888 s (1,748–2,802) | 8,303 s (3,447–8,673) | pendente |
| TBT | indisponível — NO_FCP | 14 ms (0–16,5) | 248 ms (230–654) | pendente |
| CLS | indisponível — NO_FCP | ~0,001 | ~0,024 (0,024–0,025) | pendente |
| Speed Index | indisponível — NO_FCP | 2,825 s (2,265–3,022) | 7,437 s (5,332–18,764) | pendente |

Não existe comparação antes/depois honesta contra produção enquanto a branch não for implantada. A redução do arquivo do logo é medida localmente, sem atribuir a ela um ganho de LCP não observado.

Uma execução desktop adicional em cada outra rota pública teve FCP válido: `/premium`, 1,990 s, performance 72/100; `/guia-timer-de-estudo`, 1,366 s, performance 87/100. Ambas registraram acessibilidade 96/100, Best Practices 100/100, SEO 100/100 e nenhum `runtimeError`. Essas amostras únicas não têm mediana nem comprovam estabilidade temporal.

## Testes, limites e rollback

TypeScript, build, testes de roteamento/SEO e lint do componente foram executados nesta branch. O lint inicial do componente detectou duas formatações preexistentes no SVG adjacente; foram normalizadas sem alterar o SVG. A suíte completa disponível registrou 99 aprovados e 15 testes PostgreSQL pulados, pois não havia banco temporário preparado nesta execução. Isso não valida os 15 casos SQL. O lint integral foi executado e reprovou com 1503 erros e 8 avisos; os arquivos autorais alterados ficaram fora dessas mensagens, e o componente Logo passou em lint isolado. Não houve alteração de configuração para suprimir resultados. A execução local do servidor de desenvolvimento sem serviços de teste não respondeu em dez segundos. O preview de produção devolveu 500 por dependência local de servidor ausente no conjunto reutilizado de pacotes, e não representa a implantação real. Portanto não existe comparação Lighthouse antes/depois da branch. Medições públicas usam somente páginas abertas e não acessam usuário, gateway ou banco hospedado.

O rollback, se aprovado após eventual integração, consiste em reverter o commit deste PR por novo PR, restaurando referência do logo e tokens originais. O asset WebP pode ser removido no mesmo revert. Nenhuma migração ou dado foi alterado; não há efeito financeiro a reverter. Confirmar novamente o estado da `main` antes de integrar, pois o Lovable pode avançá-la.

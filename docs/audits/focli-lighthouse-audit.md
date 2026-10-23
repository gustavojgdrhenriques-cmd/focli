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

A homepage pintou com landmarks e título principal. A categoria acessibilidade foi 96/100 em desktop e mobile; o contraste é o defeito confirmado. Na primeira fase, o primeiro Tab exibiu foco visível no logo e não existia skip link. A validação complementar e a correção desse ponto estão registradas abaixo. Não se atribui conformidade WCAG integral a essa pontuação.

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

Não existe comparação antes/depois honesta contra produção enquanto a branch não for implantada. A redução do arquivo do logo é medida localmente, sem atribuir a ela um ganho de LCP não observado. A coluna pendente foi mantida como histórico da primeira fase; a comparação local da fase 2 aparece abaixo e usa outro ambiente.

Uma execução desktop adicional em cada outra rota pública teve FCP válido: `/premium`, 1,990 s, performance 72/100; `/guia-timer-de-estudo`, 1,366 s, performance 87/100. Ambas registraram acessibilidade 96/100, Best Practices 100/100, SEO 100/100 e nenhum `runtimeError`. Essas amostras únicas não têm mediana nem comprovam estabilidade temporal.

## Testes, limites e rollback

TypeScript, build, testes de roteamento/SEO e lint do componente foram executados nesta branch. O lint inicial do componente detectou duas formatações preexistentes no SVG adjacente; foram normalizadas sem alterar o SVG. A suíte completa disponível registrou 99 aprovados e 15 testes PostgreSQL pulados, pois não havia banco temporário preparado nesta execução. Isso não valida os 15 casos SQL. O lint integral foi executado e reprovou com 1503 erros e 8 avisos; os arquivos autorais alterados ficaram fora dessas mensagens, e o componente Logo passou em lint isolado. Não houve alteração de configuração para suprimir resultados. A execução local do servidor de desenvolvimento sem serviços de teste não respondeu em dez segundos. O preview de produção devolveu 500 por dependência local de servidor ausente no conjunto reutilizado de pacotes, e não representa a implantação real. Portanto não existe comparação Lighthouse antes/depois da branch. Medições públicas usam somente páginas abertas e não acessam usuário, gateway ou banco hospedado.

O rollback, se aprovado após eventual integração, consiste em reverter os commits deste PR por novo PR, restaurando referência do logo e tokens originais. O asset WebP pode ser removido no mesmo revert. Nenhuma migração ou dado foi alterado; não há efeito financeiro a reverter. Confirmar novamente o estado da `main` antes de integrar, pois o Lovable pode avançá-la.

## Fase 2 — validação e acessibilidade (23/10/2026)

Base remota verificada: `9fae80d43831d8a6d697dfd9aef13a9a1a805997`. O PR #11 estava em rascunho no head `232bdf83ca02c705405029ad1853c0232d3412f4`, sem commits novos da `main`, conflitos, comentários ou revisões. As quatro alterações da primeira fase continuavam intactas. Esta fase acrescentou somente contraste comprovado, navegação acessível e este relatório; não alterou pagamentos, dados, SQL, dependências ou configuração de produção.

### Validação visual e de contraste

O WebP preserva o alfa e o desenho do PNG original redimensionado. O retângulo visível vai de `(6,5)` a `(106,106)`, sem fundo opaco ou corte indevido; a diferença média de canais RGB do PNG reduzido por Lanczos é de aproximadamente 1,7/1,7/2,7 em 255. O componente mostra 36 ou 48 px; o arquivo de 112 px fornece 3,1× ou 2,3× de resolução, respectivamente. O `width` e `height` explícitos reservam espaço. O CLS local ficou entre 0 e 0,034 na `main` e entre 0 e 0,025 na branch; não há sinal de layout shift novo pelo logo. A comparação visual foi revisada independentemente.

O axe-core encontrou, antes dos ajustes complementares, três números decorativos de passos da homepage com `text-border` e um banner Premium com texto vermelho de contraste insuficiente. O selo do plano destacado também tinha cerca de 3,5:1. Foram usados `text-subtle` para os números, fundo roxo sólido no selo e um vermelho mais escuro para `--destructive`. O revisor calculou aproximadamente 6,7:1 para os números e selo, 5,3:1 para o banner e 5,1:1 para texto branco no hover vermelho a 80%. A execução final do axe-core, no Chrome mobile local, registrou **zero violações WCAG 2 A/AA e 2.1 A/AA** em `/`, `/premium` e `/guia-timer-de-estudo`. Não há tema escuro declarado. Estados autenticados e disabled não foram auditados visualmente nesta fase; a pontuação não implica conformidade WCAG integral.

O primeiro Tab agora alcança “Pular para o conteúdo principal”. Enter move o foco ao `<main id="conteudo-principal">` na homepage, Premium, guia e rota 404. O destino também existe em autenticação, shell privado, carregamento e erro. Em viewport de 320 px as quatro páginas testadas não tiveram overflow horizontal. Com `prefers-reduced-motion: reduce`, os mascotes testados ficaram com `animation-name: none`; o spinner da área privada deixa de girar e mantém texto de estado acessível. Ordem de foco adicional e anúncios reais de leitor de tela em área autenticada permanecem para validação manual em ambiente autorizado.

### Comparação Lighthouse mobile isolada

Dois worktrees da mesma base foram servidos por Vite dev em `127.0.0.1`, com variáveis Supabase sintéticas iguais e sem serviço financeiro. Cinco rodadas válidas de cada revisão foram alternadas no Chrome/Lighthouse 13.5.0, viewport mobile padrão. JSON e HTML estão em `outputs/lighthouse-phase2-final/` no workspace da auditoria. A quarta tentativa da `main` produziu `NO_FCP` e foi preservada como `main-4.report.*`; `main-4-retry.report.*` a substitui na estatística. Nenhuma rodada da branch teve `NO_FCP`. Cada coluna traz mediana e intervalo mínimo–máximo das cinco válidas.

| Métrica | Main local | PR #11 local |
|---|---:|---:|
| Performance | 37 (26–43) | 29 (26–43) |
| Accessibility | 96 (96–96) | 100 (100–100) |
| Best Practices | 96 (96–96) | 100 (100–100) |
| SEO | 100 (100–100) | 100 (100–100) |
| FCP | 4,66 s (3,46–29,45) | 6,23 s (4,13–29,53) |
| LCP | 5,90 s (5,14–55,88) | 8,82 s (4,89–55,91) |
| TBT | 3,34 s (2,68–3,65) | 3,42 s (2,46–3,60) |
| CLS | 0,008 (0–0,034) | 0 (0–0,025) |
| Speed Index | 5,25 s (3,94–29,45) | 6,84 s (4,13–29,53) |

O ambiente local em desenvolvimento tem módulos e transformação Vite, não reproduz Cloudflare/Lovable. Houve outliers de dezenas de segundos nas duas revisões; **não há evidência de melhora de performance mobile** e tampouco atribuição causal segura de regressão ao PR. O preview do build local voltou `500` na configuração testada; a causa exata não foi isolada, enquanto o build de produção em si passou. A próxima decisão de performance exige uma prévia SSR equivalente à hospedagem e medições de campo ou laboratório estável. Os relatórios públicos anteriores não são comparados numericamente com estes locais.

Em todos os traces mobile públicos e nas dez rodadas locais válidas, o LCP foi o parágrafo principal da homepage (“Um timer de estudo gratuito…”), não o logo. No trace público, o TTFB variou de cerca de 1,15 a 5,60 s; atraso de renderização do elemento, de cerca de 1,56 a 5,39 s. A folha Google Fonts (`display=swap` já presente e `preconnect` já declarado) apareceu bloqueando cerca de 1,2 s em uma execução, e o CSS do aplicativo cerca de 0,26 s. A variabilidade e o preview indisponível impedem isolar com segurança o ganho de mudar carregamento de fontes ou hidratação; por isso este PR não introduz essa mudança potencialmente perceptível. O JavaScript não utilizado do relatório público também não foi atribuído com segurança a um chunk da homepage; as rotas privadas permanecem separadas no build.

### Testes finais e lint

TypeScript (`tsc --noEmit`) e `vite build` passaram. Em PostgreSQL 17.11 temporário, com bind somente em `127.0.0.1`, usuário e dados sintéticos, a suíte completa registrou **114/114 aprovados, zero falhas, zero pulados**, incluindo os 15 testes SQL. As migrações foram aplicadas apenas ao banco descartável; o processo parou e não houve tentativa de conexão externa. Logs e identidade do banco: `outputs/lighthouse-phase2-validation/postgresql-final-formatted-pr11/` no workspace. Os testes de rotas/SEO também integram essa suíte. Axe-core, teclado, largura de 320 px e reduced motion foram executados separadamente; evidências em `outputs/lighthouse-phase2-axe-pr.json` e `outputs/lighthouse-phase2-keyboard.json`. O build usa somente URLs/chaves sintéticas de teste.

O lint integral continua falhando por dívida anterior: `main` 1505 erros/8 avisos em 59 arquivos; branch 1502 erros/8 avisos em 58 arquivos, **sem achados novos por arquivo/regra**. São 1502→1499 violações `prettier/prettier`, 3 `no-explicit-any` em ambas e 8 avisos `react-refresh/only-export-components` em ambas. `src/integrations/supabase/types.ts`, arquivo gerado, responde por 295 erros; `src/routes/index.tsx` por 147. A configuração atual aplica Prettier globalmente e não exclui o arquivo gerado. Recomenda-se plano separado: verificar geração e formato oficial, formatar gradualmente código autoral em PRs pequenos, depois avaliar exclusão precisa de arquivos gerados sem esconder problemas reais. Este PR não altera regras ESLint nem faz formatação ampla. Inventário reproduzível: `outputs/lighthouse-phase2-lint-{main,pr}.json` e `outputs/lighthouse-phase2-lint-inventory.json` no workspace.

Revisão independente do perfil de qualidade verificou PNG/WebP, tokens, skip link, fallbacks, SSR e escopo; considerou o diff apto para revisão humana após os testes de navegador/build, que passaram. Permanecem a limitação da medição de performance, a prévia SSR local incompatível e a inspeção manual de fluxos autenticados. O PR deve continuar em rascunho; não houve merge nem deploy.

## Fase 3 — SSR compilado e benchmark reproduzível (23/10/2026)

Main remota `9fae80d43831d8a6d697dfd9aef13a9a1a805997`; head verificado do PR #11 `9059466cc2329ad8cb8e122ba36a3a8a474c2d25`. Não houve avanço remoto ou alteração local legítima a conciliar. Nenhum código de aplicação foi modificado nesta fase. Os artefatos abaixo ficam no workspace de auditoria, fora do PR, para não acrescentar relatórios Lighthouse volumosos ao repositório.

### Causa do HTTP 500 e ambiente

O `vite preview` retornou 500 **antes de executar o SSR**: `@tanstack/start-plugin-core/dist/esm/vite/preview-server-plugin/plugin.js` tentou importar `dist/server/server.js`, que não existe. O build padrão do projeto usa Nitro `cloudflare-module` e produz `.output/server/index.mjs`; o `nitro.json` gerado aponta para preview via Wrangler. O stack trace completo foi preservado em `outputs/lighthouse-phase3-preview-500.html`. Portanto o erro observado é um desencontro entre o comando de preview genérico e o artefato do preset Cloudflare, não uma falha comprovada na rota React. Não foi criado arquivo fictício nem HTML estático para mascará-lo.

Para testar SSR sem alterar código, as duas revisões foram compiladas com o override documentado pelo Nitro/Lovable `NITRO_PRESET=node-server` e executadas por `node .output/server/index.mjs`, em portas loopback separadas. Mesmo Node v24.16.0, Chromium, Lighthouse 13.5.0, `bun.lock` e instalação local de dependências foram usados nas duas; URLs e chave Supabase eram sintéticas. Os logs de build estão em `outputs/lighthouse-phase3-{main,pr}-node-build.log`. As rotas `/`, `/premium` e `/guia-timer-de-estudo` retornaram 200, com `<main>` e texto SSR; os assets e a hidratação funcionaram sem exceções de página. O script de analytics foi bloqueado igualmente nas duas revisões para não gerar pageviews de teste. O browser registrou somente a falha esperada da requisição bloqueada.

A `main` aponta para `/__l5e/assets-v1/.../logo-focli.png`, servida pela hospedagem Lovable mas ausente no servidor local. Um proxy loopback idêntico diante de cada revisão serviu **os bytes exatos do PNG original de 805.568 bytes** nesse caminho da `main`, retransmitindo todo o restante sem modificar o HTML; a branch continuou servindo o WebP real de 4.594 bytes. Assim, não se compara um logo quebrado com um carregado. Evidência de 200, assets e console: `outputs/lighthouse-phase3-browser.json`; protocolo registrado antes das medições: `outputs/lighthouse-phase3-protocol.md`.

O runtime Node preserva o SSR da aplicação e seus assets, mas **não reproduz** workerd, cache/CDN, bindings, latência e configuração da Cloudflare/Lovable. O proxy acrescenta uma camada local igual às duas revisões e simula apenas o asset Lovable ausente. Os resultados seguintes são conclusões sobre este laboratório, não sobre o site publicado.

### LCP e comparação mobile

Dez pares alternados `main → PR` foram executados em builds de produção, Chrome/Lighthouse iguais, cache frio padrão e throttling mobile padrão. Todos os 20 relatórios tiveram FCP/LCP numéricos e `runtimeError: null`; nenhum foi descartado. JSON e HTML estão em `outputs/lighthouse-phase3-production/`, com resumo em `summary.json`. Números são medianas; intervalos mínimo–máximo e IQR constam do resumo. O script de analytics foi bloqueado; fontes Google permaneceram externas.

| Métrica, cache frio | Main (10) | PR #11 (10) |
|---|---:|---:|
| Performance | 59 (52–61) | 59 (45–60) |
| FCP | 6,26 s (5,86–6,88) | 6,47 s (5,84–6,76) |
| LCP | 7,61 s (6,85–10,34) | 6,87 s (6,14–6,99) |
| TBT | 95 ms (0–321) | 134 ms (0–466) |
| CLS | 0,014 (0–0,025) | 0,025 (0–0,025) |
| Speed Index | 6,47 s (5,86–32,47) | 7,36 s (6,33–38,78) |
| TTFB da resposta local | 62 ms (12–160) | 70 ms (26–1.585) |

O LCP do PR foi menor nos dez pares; mediana da diferença pareada `PR − main`: **−0,89 s**. A diferença entre medianas agregadas é **−0,74 s** (cerca de 9,8% da main). A pontuação geral não melhorou (59→59), e FCP/TBT/Speed Index não mostram ganho consistente. Não se atribui toda a diferença do LCP ao logo: também mudaram tokens CSS e marcação, e a simulação de rede pode amplificar disputa por banda. A transferência do logo caiu de cerca de **805.772 bytes para 4.856 bytes** nos traces. O elemento LCP permaneceu o **parágrafo principal** nas 20 execuções, não o logo. O `render-blocking-insight` apontou a folha CSS do app e a folha do Google Fonts como bloqueantes; o CSS externo de fontes já usa `display=swap` e o HTML já declara `preconnect`. A resposta local foi rápida, enquanto a renderização dominou o LCP. Não se comprovou que hidratação ou animação escondam inicialmente o parágrafo.

Houve falhas intermitentes de DNS/QUIC ao buscar Google Fonts em parte da segunda série, visíveis em `errors-in-console`; uma auditoria de robots também falhou isoladamente. Esses relatórios foram **mantidos**, conforme o protocolo. Para separar o cache de fontes, uma segunda série de cinco pares usou o mesmo Chrome com fontes e assets previamente aquecidos, cache preservado e transferência zero dos arquivos de fontes. JSON/HTML em `outputs/lighthouse-phase3-warm/`. LCP mediano: **1,555 s main e 1,558 s PR**; Performance mediana 100 e 99. Nesse cenário aquecido não há ganho relevante. Um teste adicional de navegação nativa, sem throttling, registrou primeira visita e reload aquecido em `outputs/lighthouse-phase3-cache.json`; é amostra diagnóstica, não benchmark estatístico.

Esses dados sustentam **melhora de LCP frio no laboratório Node**, mas não melhora geral de Performance nem ganho confirmado na hospedagem real. Não foi feita alteração de fonte, CSS crítico, hidratação ou carregamento de rotas nesta fase: afetariam visual/SSR sem evidência equivalente de produção. A próxima confirmação deve usar uma prévia Cloudflare/Lovable autorizada, com o mesmo protocolo e inspeção de fontes/CDN.

### Regressão, CI e decisão

O build Node compilado, TypeScript, `git diff --check` e a suíte completa em PostgreSQL temporário passaram: **114/114 testes, zero falhas e zero pulados**, incluindo os 15 de banco; logs e descarte do cluster em `outputs/lighthouse-phase3-validation/postgresql-pr11/`. Axe-core no SSR compilado encontrou uma violação de contraste por rota na `main` e **zero** nas três rotas públicas do PR (`outputs/lighthouse-phase3-axe-{main,pr}.json`). Teclado, skip link, 320 px e movimento reduzido passaram na branch (`outputs/lighthouse-phase3-keyboard.json`). Uma visita sintética sem conta a `/hoje` redirecionou para `/entrar`; não foram usadas credenciais reais. O diff permanece limitado a logo, cores, acessibilidade e documentação; nenhuma alteração em Premium, checkout, migrations, dependências ou configuração de produção.

Não há arquivos versionados em `.github/workflows`, nem status checks, workflow runs ou revisões humanas no head do PR #11. Assim, a ausência de CI decorre de **não haver workflow no repositório**, não de um job que tenha passado ou sido pulado. Proposta para PR separado: workflow `pull_request` também em draft, checkout, instalação congelada pelo `bun.lock`, Node fixo, TypeScript, build, Vitest e `git diff --check`; um job PostgreSQL isolado deve inicializar o banco `focli_premium_test`, aplicar apenas as migrations versionadas, comprovar identidade local e executar os 15 testes SQL, preservando logs e encerrando o serviço. Axe-core pode entrar após versionar um runner browser reproduzível. O lint integral exige plano incremental próprio para a dívida preexistente e não deve ser tratado como novo bloqueio sem baseline.

Recomendação: **encaminhar o PR #11 à revisão humana mantendo-o em rascunho**. O defeito do preview genérico está explicado e contornado para o laboratório sem mudança de produção; o ganho de LCP frio é reproduzível nesse laboratório, mas ainda há diferenças de runtime e rede que impedem declarar melhoria mobile no site publicado. Antes de aprovar integração por critério de performance, obter uma prévia equivalente à hospedagem e verificar CI ou aprovar explicitamente sua ausência. Não houve merge nem deploy.

# Revisão independente de segurança — PR #1

Tarefa: revisão retrospectiva estática, perfil `focli-seguranca` aplicado explicitamente a este subagente. Descoberta nativa do perfil não comprovada. Idioma: pt-BR. Data: 19/10/2026.

Merge analisado: `fe5176dad2766cb088daef6cd853d1af36029d17`, snapshot `work/focli-merged-snapshot` (M). Main de referência: `7b943dfccbd9b9088b264bab141040eadd89f016`, árvore `outputs/focli-agent-team` (N). Base anterior adicional: `c27658867e72f821725d709e57ac80a7bc7cea79`, snapshot `work/focli-base-snapshot` (B), usado somente para distinguir comportamento preexistente.

Os 26 arquivos de `work/review-scope.json` tiveram SHA-256 calculado separadamente em M e N: todos coincidiram com o manifesto. Destes, 23 são byte a byte iguais. Os três diferentes são `docs/google-tag.md`, `src/routes/__root.tsx` e `src/test/google-tag.test.tsx`; suas versões foram lidas separadamente. A mudança nesses três arquivos troca consistentemente o ID público do Analytics. Não verifiquei propriedade ou configuração externa dessas contas.

Resultado: não identifiquei um novo bypass demonstrável de autenticação, RLS, grants ou entitlement introduzido pelo PR #1 no escopo inspecionado. Identifiquei um bug preexistente de isolamento de identidade na UI de pagamentos, ainda presente em M e N. Analytics apresenta uma lacuna técnica de consentimento a decidir pelo responsável de produto/privacidade; isso não é, por si só, conclusão jurídica nem uma prova de violação de requisito de AdSense.

## Bug preexistente persistente: resposta de pagamento de A aplicada depois da troca para B [P2]

Pré-condição: duas identidades sintéticas utilizam o mesmo contexto de navegador e `/premium` permanece montada; uma chamada autenticada como A está pendente ou um checkout de A já foi carregado; um evento de autenticação troca a sessão para B ou para desconectado. A troca pode ser simulada por callback de autenticação, sem navegar a página. O caso de portal exige assinatura de A e permissão do navegador para abrir a janela para haver acesso ao portal; a tentativa de `window.open` indevida é independente dessa permissão.

Fluxo de checkout: `Premium` guarda `checkout` em estado local, sem vinculá-lo ao ID da sessão. O modal é montado só pelo valor de `checkout`, sem condição de identidade. `fetchClientSecret` aguarda a chamada e devolve o segredo de cliente recebido sem conferir a sessão atual. Atualizar o contexto do store provoca renderização, mas não desmonta por si só esse estado local ou o EmbeddedCheckoutProvider. Portanto, a resposta de A pode alimentar o provider após a mudança para B; um checkout já aberto também pode continuar montado. O servidor conserva corretamente o proprietário A; o erro fica na associação da interface de pagamentos à identidade visível.

Fluxo de portal: `manage()` aguarda uma sessão de portal autenticada como A e chama `window.open(r.url)` sem confirmar que A continua sendo a sessão corrente. A URL de gerenciamento pertence ao cliente Stripe de A, pois o servidor usa o `context.userId` original. O store invalida suas próprias operações, mas essa função da rota não participa da invalidação.

Impacto: possível exibição/uso de checkout da conta anterior e pagamento atribuído a A sob a interface de B; no portal, tentativa de abrir gerenciamento da assinatura de A após a troca. Não há evidência de elevação do entitlement de B nem de uma leitura arbitrária de outro usuário pelo servidor. O risco exige o contexto compartilhado e a corrida de sessão descritos.

| Evidência | M — merge | N — main | B — base anterior |
|---|---|---|---|
| Await e devolução de clientSecret sem guarda de identidade | `src/components/volta/Checkout.tsx:32-37` | `src/components/volta/Checkout.tsx:32-37` | `src/components/volta/Checkout.tsx:16-21` |
| Provider preservado pelo modal | `src/components/volta/Checkout.tsx:48-49` | `src/components/volta/Checkout.tsx:48-49` | `src/components/volta/Checkout.tsx:26-27` |
| Estado local sem identidade e montagem pelo plano | `src/routes/_volta.premium.tsx:39-40,71` | `src/routes/_volta.premium.tsx:39-40,71` | `src/routes/_volta.premium.tsx:32-33,56` |
| Await e abertura do portal | `src/routes/_volta.premium.tsx:61-64` | `src/routes/_volta.premium.tsx:61-64` | `src/routes/_volta.premium.tsx:48-51` |
| Conta do portal selecionada pelo servidor | `src/lib/payments.functions.ts:62-76` | `src/lib/payments.functions.ts:62-76` | Não necessária para atribuição histórica da guarda ausente |
| Store invalida a própria identidade | `src/lib/volta-store.tsx:117-135,221-226` | `src/lib/volta-store.tsx:117-135,221-226` | Não usado para atribuição histórica |

Correção proposta, não aplicada: vincular modal e provider à geração de identidade, fechar/desmontar imediatamente ao perder ou trocar a conta e rejeitar qualquer resposta tardia da geração anterior. Proteger igualmente a abertura de portal. Comparar só um `session` capturado no closure não basta; a verificação precisa consultar o estado corrente ou um token de geração invalidado pela troca, inclusive A→B→A.

Regressões propostas, não executadas:

1. Mockar provider Stripe e função de checkout com Promise controlável. Iniciar como A, trocar auth para B mantendo `/premium`, resolver com clientSecret sintético de A: provider A deve ser desmontado e o callback antigo deve ser rejeitado/ignorado. Repetir logout e A→B→A.
2. Abrir checkout sob A, concluir carregamento sintético, trocar para B: modal anterior deve desaparecer imediatamente, sem nova interação.
3. Iniciar `createPortalSession` sob A e atrasar resposta. Trocar para B/desconectado, devolver URL sintética e espiar `window.open`: não deve ser chamada. Controle positivo na mesma geração: uma chamada.
4. Repetir com erro tardio e garantir que mensagens de A não atualizem a experiência de B.

Os testes existentes de isolamento do store não montam a rota Premium nem o modal; por isso não cobrem esse fluxo (`src/test/store-isolation.test.tsx:3,15-25,75-91,123-144,192-232`, iguais em M e N). Este achado é um candidato a correção posterior, não um defeito novo atribuível ao PR #1.

## Constatações sem novo defeito comprovado

- **Autenticação e autorização de pagamentos:** os dois handlers aplicam `requireSupabaseAuth`; checkout ainda confere `auth.getUser()` e igualdade com `context.userId`. O middleware extrai Bearer, valida claims e entrega cliente por token do solicitante. Evidências M/N: `src/lib/payments.functions.ts:8-36,48-76`; apoio `src/integrations/supabase/auth-middleware.ts:57-106`. Código de apoio comparado por hash, idêntico nos dois snapshots. Não foi feita verificação de sessão real, revogação ou integração do framework.
- **RLS e grants da reserva:** `checkout_attempts` tem RLS habilitada, nenhum grant para PUBLIC/anon/authenticated e acesso service_role. A função SECURITY DEFINER fixa search_path e revoga EXECUTE dos papéis públicos, concedendo-o só a service_role. O parâmetro `p_user_id` não é comparado a auth.uid(), o que é esperado nessa API privilegiada: a proteção depende da fronteira server-only e do chamador autenticado que fornece context.userId. Evidências M/N, lidas nos dois: `drizzle/migrations/0004_checkout_reservations.sql:17-30,38-47,69-70`; `src/lib/checkout-reservation.server.ts:2,39-46`. Não caracterizei a mera existência do RPC nos tipos TypeScript como autorização de execução.
- **Premium por proprietário:** a migração anterior concede somente SELECT de subscriptions ao usuário e política por owner; `has_premium_access()` seleciona a própria identidade, ambiente configurado no banco, planos reconhecidos e estados/períodos aceitos. Documentos exigem simultaneamente owner e entitlement em USING/WITH CHECK. Evidências de apoio M/N idênticas: `drizzle/migrations/0001_create_subscriptions.sql:17-20`; `0002_premium_features_and_authorization.sql:4-19`. Os server functions também filtram proprietário (`src/lib/premium.functions.ts:16-24,27-61,64-75`). `past_due` e período nulo aceitos pela política são regras existentes; sem um requisito contrário, não são achado de escalada.
- **Origem e ambiente de pagamento:** schemas estritos rejeitam configuração extra enviada pelo navegador; checkout/portal usam RPC de ambiente e origem configurada no servidor. `paymentReturnUrl` rejeita credenciais, caminho, query, fragmento e HTTP fora de loopback em sandbox. Não há open redirect controlável pelo payload revisado. Evidências M/N: `payments.functions.ts:10-14,27-36,50-61`; `payments-policy.server.ts:4-24`. Qualquer origem HTTPS configurada pelo operador é aceita; não há evidência de que entrada de navegador/Host/Origin controle essa configuração. Whitelist operacional adicional seria endurecimento, não correção de bypass demonstrado.
- **Reserva, propriedade e idempotência:** sessão recuperada é comparada a customer, usuário, tentativa, return_url e livemode antes de retornar clientSecret (`checkout.server.ts:132-169`, M/N). Claim e fencing ficam no banco; tentativa ambígua antiga bloqueia nova criação (`:27-36`). Não observei fallback que ignore falha de reserva. O cabeçalho de idempotência é preservado pelo adaptador no código, mas o gateway real permanece fora da evidência.
- **Webhook, apoio fora dos 26 arquivos:** verifica assinatura conforme ambiente antes de consultar Stripe e gravar; busca estado atual, extrai owner dos metadados e impede conflito de proprietário/ambiente já persistido (`src/routes/api/public/payments/webhook.ts:26-40,48-55`; `src/lib/stripe.server.ts:76-108`, hashes iguais M/N). O parâmetro env da URL não concede entitlement sozinho porque seleciona também o segredo de assinatura e cliente do provedor. Não foi exercitado webhook, provedor, replay ou processamento concorrente. Essa leitura não certifica todo o ciclo de pagamento.
- **Estado entre contas:** invalidação por epoch/request protege respostas e operações do store; a troca limpa estado básico/Premium. As consultas básicas usam owner explícito e não foi encontrado caminho no store que aplique a resposta A à conta B. Evidências M/N: `volta-store.tsx:117-181,210-248,260-337,365-391,403-489`. A proteção do store não se estende automaticamente às duas operações de UI descritas no bug.

## Analytics e consentimento: lacuna técnica e recomendação de política

M inclui loader remoto em `src/routes/__root.tsx:104-108` e configuração em `:109-117` sem consultar consentimento, identidade, plano ou rota. N mantém exatamente essa estrutura e linhas, com outro ID público. Os scripts são colocados diretamente no shell HTML antes do VoltaProvider; não dependem da autenticação terminar. Assim, o código permite carregar e configurar Analytics em páginas públicas e privadas, Free e Premium, sem gate de escolha no aplicativo.

A ausência de gate já aparece em B `src/routes/__root.tsx:98-119`, mas a carga dependia de uma variável configurada e ocorria no cliente; o page_view manual enviava pathname. O PR torna a carga explícita no HTML e delega medição de navegação à configuração automática. Não foi conferido o comportamento de rede, cookies, dados efetivamente recebidos, conteúdo de URLs ou opção externa de medição otimizada. Também não é possível provar equivalência de payload entre o page_view anterior e a configuração atual somente com esses testes.

A regra explícita de consentimento encontrada para anúncios é distinta: `src/lib/premium-policy.ts:11-14` tem lista de rotas vazia e exige Free confirmado e consentimento. Os arquivos de apoio são idênticos em M/N. Meta de verificação de publisher (`__root.tsx:81`) não equivale a script que solicita anúncios. Não concluo que a tag Analytics por si só solicite anúncios nem que Premium tenha prometido ausência de Analytics.

Recomendação: o responsável deve definir política técnica de Analytics e minimização de URLs em rotas de conta/recuperação; se a coleta depender de escolha, implementar estados desconhecido/negado/concedido, revogação e bloqueio coerente no shell, e testes de rede simulada. É uma recomendação de produto/privacidade com fato técnico confirmado; não um parecer jurídico, infração legal concluída ou novo bypass de autenticação.

Confirmação separada dos snapshots: M `docs/google-tag.md:3-20,33-36` documenta execução em todas as páginas e limite externo; N `docs/google-tag.md:3-20,33-36` faz o mesmo. Testes em M `src/test/google-tag.test.tsx:26-55` e N `:26-55` exigem presença única e comandos js/config, sem cenários de consentimento ou sanitização de URL. A mudança de ID é consistente entre loader, config, documentação e teste nos respectivos snapshots; propriedade/recebimento não foram verificados.

## Arquivos inspecionados e alcance

Nos 26 arquivos abaixo, comparei separadamente os hashes M/N com o manifesto. Os três de Analytics foram lidos em ambas as versões; arquivos idênticos tiveram conteúdo relevante lido em M, com confirmação textual separada em N para as evidências principais de pagamentos/store/RLS. Metadados e tipos foram inspecionados como representação, não como prova do estado de um banco hospedado.

1. `docs/google-tag.md` — alcance global da tag e limites relatados.
2. `docs/stage-1-stabilization.md` — arquitetura descrita e alegações históricas de validação; não tratadas como execução desta revisão.
3. `drizzle/migrations/0004_checkout_reservations.sql` — leitura integral, grants, RLS, lock/fencing e RPC; não aplicada.
4. `drizzle/migrations/meta/0004_snapshot.json` — snapshot estrutural vazio; não demonstra ausência de controles no SQL.
5. `drizzle/migrations/meta/_journal.json` — sequência de migrações registrada.
6. `scripts/bootstrap-isolated-postgres.mjs` — leitura do bootstrap e verificações de diretório/loopback; não executado.
7. `scripts/test-premium-isolated.ps1` — leitura do runner, isolamento e cleanup; não executado.
8. `src/components/volta/Checkout.tsx` — fronteira do SDK e chamada de checkout.
9. `src/integrations/supabase/types.ts` — tipos de RPC e tabelas pertinentes, especialmente linhas 244-260; tipos não concedem permissões.
10. `src/lib/checkout-reservation.server.ts` — chamada administrativa e validação do retorno da reserva.
11. `src/lib/checkout.server.ts` — orquestração, ownership e idempotência.
12. `src/lib/payments-policy.server.ts` — ambiente e origem.
13. `src/lib/payments.functions.ts` — autenticação, input e portal/checkout.
14. `src/lib/stripe.ts` — somente token público seleciona SDK visual, não ambiente do servidor.
15. `src/lib/volta-store.tsx` — identidade, chamadas de dados e Premium.
16. `src/routes/__root.tsx` — scripts globais e provider.
17. `src/routes/_volta.premium.tsx` — estado do modal, retorno e abertura do portal.
18. `src/routes/_volta.tsx` — gate de telas privadas; `/premium` permanece pública.
19. `src/test/checkout-concurrency.test.ts` — mocks de reserva/Stripe e cenários de falha/retry/rotação.
20. `src/test/checkout-database.test.ts` — grants, leases concorrentes, fencing e persistência.
21. `src/test/google-tag.test.tsx` — markup e fila local; não testa remoto/consentimento.
22. `src/test/isolated-postgres.ts` — verificações do banco local sintético.
23. `src/test/payments-security.test.ts` — política de servidor; middleware é mockado.
24. `src/test/premium-database.test.ts` — isolamento A/B, grants e lifecycle simulados com SQL.
25. `src/test/store-isolation.test.tsx` — callbacks e operações antigas do store; sem UI de pagamento.
26. `src/test/stripe-idempotency.test.ts` — transporte fetch mockado; não prova o gateway real.

Apoio sanitizado adicional lido: AGENTS.md, perfil TOML, contexto e contrato; `src/integrations/supabase/auth-middleware.ts`, `src/lib/premium.functions.ts`, `src/lib/premium-policy.ts`, `src/lib/stripe.server.ts`, `src/routes/api/public/payments/webhook.ts`, migrações 0001 e 0002. Apoio histórico em B: Checkout.tsx, _volta.premium.tsx e __root.tsx. Não foram lidos arquivos de credenciais, `.env`, dados pessoais reais, cases/rubric nem resultados de outros perfis.

## Testes e limites reais

Executado nesta revisão: somente leitura estática de arquivos, busca textual, numeração de linhas e cálculo de hashes. Nenhum app, script do produto, dependência, teste, serviço, migração ou varredura externa foi executado. Nenhum conector externo foi chamado. Os números de testes que aparecem na documentação são relatos históricos não revalidados.

Cobertura presente, apenas inspecionada: testes de payments-security simulam e ignoram execução real do middleware (`:14-29`); suíte premium-database usa roles e claims sintéticas e pode ser ignorada sem flag de ambiente (`:14-23`); suíte checkout-database cobre negação de tabela/RPC a anon/authenticated (`:30-44`). As duas não validam o Supabase hospedado. O teste de Stripe só confere encaminhamento de header em fetch mockado (`stripe-idempotency.test.ts:8-25`).

Além das regressões da UI de pagamentos, propor para execução futura autorizada em ambiente isolado: teste integrado de middleware com token ausente/inválido/expirado e A/B; negação de escrita direta em subscriptions e config a anon/authenticated; comparação dos mesmos IDs sob os dois ambientes; entradas browser contendo userId/customerId/environment/returnUrl extras; resposta de sessão Stripe com owner/tentativa/ambiente incorretos; consentimento e payload de navegação com rede simulada, sem carregar serviços reais. Não há autorização nesta tarefa para executar esses testes.

Próximo responsável: coordenador para consolidar o review e decidir eventual tarefa funcional específica; implementação/QA para a corrida de pagamentos preexistente; produto/privacidade para a política de Analytics; operador autorizado para validar integração real isolada. Nenhum desses encaminhamentos concede permissão operacional.

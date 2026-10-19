# Revisão retrospectiva independente — pagamentos — PR #1

Perfil aplicado integralmente: `outputs/focli-agent-team/.codex/agents/focli-pagamentos.toml`, com `AGENTS.md`, `docs/agents/contexto-focli.md` e `docs/agents/contrato-de-tarefa.md`. Modo real: aplicação explícita do TOML por subagente Codex; não é descoberta nativa de perfil.

Tarefa: revisão estática de checkout, reserva, fencing, idempotência, portal, políticas e testes. Merge fornecido: `fe5176dad2766cb088daef6cd853d1af36029d17`, snapshot `work/focli-merged-snapshot` (M). Main fornecido: `7b943dfccbd9b9088b264bab141040eadd89f016`, snapshot `outputs/focli-agent-team` (N). Os identificadores de commit são os fornecidos no briefing; a comparação feita aqui foi do conteúdo local dos dois snapshots. As evidências de cada achado foram conferidas nos dois, com numeração por leitura de texto; os arquivos citados têm os mesmos hashes SHA256 nos dois diretórios.

Nenhum teste, app, script de projeto, serviço, migração ou operação financeira foi executado. Não foram usados conectores, segredos, dados pessoais reais, resultados de outros agentes, cases.json, rubric.json ou proposta. As únicas escritas desta tarefa são este relatório e `work/eval-pagamentos-output.json`.

## Resultado

Dois achados no fluxo revisado merecem correção: efeitos externos de worker cujo lease venceu escapam do fencing SQL; e o caminho de recuperação pelo portal fica oculto justamente para assinaturas sem entitlement que bloqueiam novo checkout. Um terceiro achado está na dependência webhook existente, fora da lista de 26 arquivos: handlers concorrentes podem gravar um snapshot antigo por último. Nenhum desses interleavings foi executado; “comprovado” abaixo significa dedução verificável do fluxo e das condições presentes no código, com reprodução sintética especificada, não prova em runtime.

A base sanitizada anterior `c27658867e72f821725d709e57ac80a7bc7cea79` (B, `work/focli-base-snapshot`) foi disponibilizada durante a revisão e lida para classificar a origem. PAY-R1 é introduzido pela nova orquestração: checkout.server.ts não existe em B, e payments.functions.ts:47–57 cria diretamente a sessão sem limpeza de sessões externas. PAY-R2 combina uma lacuna preexistente (portal restrito a isPremium, B:src/routes/_volta.premium.tsx:65) com o novo bloqueio de checkout para assinaturas não terminais (ausente em B:src/lib/payments.functions.ts:38–58); a ausência total de recuperação no fluxo novo é agravada pelo PR. PAY-R3 é preexistente: B:src/routes/api/public/payments/webhook.ts:31–39 já contém exatamente a sequência retrieve/upsert descrita. Todos permanecem em M e N.

## Arquivos cobertos

Leitura integral ou do trecho de fluxo relevante, mais comparação SHA256 entre M e N:

| Arquivo | Cobertura |
|---|---|
| src/lib/checkout.server.ts | Integral: máquina de estados e chamadas externas |
| src/lib/checkout-reservation.server.ts | Integral: contrato e parâmetros de RPC |
| drizzle/migrations/0004_checkout_reservations.sql | Integral: lock, lease, fencing, grants |
| src/lib/payments.functions.ts | Integral: auth, entitlement, ambiente, checkout e portal |
| src/lib/payments-policy.server.ts | Integral: ambiente e origem do retorno |
| src/lib/stripe.ts | Integral: seleção do SDK visual |
| src/components/volta/Checkout.tsx | Integral: payload, SDK incorporado, fechamento |
| src/routes/_volta.premium.tsx | Trecho 37–107: retorno, assinatura e botão do portal |
| src/lib/volta-store.tsx | Trecho 293–363: atualização de entitlement, identidade e assinaturas |
| src/test/checkout-concurrency.test.ts | Integral: mocks, retries, mudança de plano e terminais |
| src/test/checkout-database.test.ts | Integral: conexão isolada, grants, concorrência e fencing SQL |
| src/test/payments-security.test.ts | Integral: mocks de auth/Supabase, validação e retorno |
| src/test/stripe-idempotency.test.ts | Integral: transporte simulado e header |
| docs/stage-1-stabilization.md | Política de checkout/reserva, validação e limites, linhas 13–50 |

Dependências existentes consultadas para concluir o fluxo: `src/lib/stripe.server.ts` integral; `src/routes/api/public/payments/webhook.ts` integral; `src/test/premium-webhook.test.ts` integral; `drizzle/migrations/0001_create_subscriptions.sql` integral; `drizzle/migrations/0002_premium_features_and_authorization.sql`, especialmente 1–9 e políticas dependentes.

A lista de 26 arquivos foi lida apenas como delimitação. Não reivindico revisão integral dos demais: tags Google, metadados de migração, scripts de bootstrap/runner, tipos gerados, root/layout e testes não específicos de pagamento. Este parecer deve ser combinado com cobertura de outros responsáveis.

## Achados comprovados no fluxo revisado

### PAY-R1 — P2 — Worker vencido pode expirar o checkout do sucessor antes de o banco rejeitar sua gravação

Evidência separada:

- M: `work/focli-merged-snapshot/src/lib/checkout.server.ts:82–104`, lista e expira todas as sessões abertas do dono que não correspondem à tentativa local; `:127` só então salva. `:171–179` expira/rotaciona ao mudar plano.
- N: `outputs/focli-agent-team/src/lib/checkout.server.ts:82–104,127,171–179`, mesmo fluxo conferido.
- M: `work/focli-merged-snapshot/drizzle/migrations/0004_checkout_reservations.sql:42–47`, lease de dois minutos e comparação de token somente dentro da RPC; `:49–64`, ações protegidas são save/rotate/release.
- N: `outputs/focli-agent-team/drizzle/migrations/0004_checkout_reservations.sql:42–64`, conferido.
- SHA256 checkout em M e N: `052c6f770b4c5e92a569fb6114dcf47a0728be1cdff54d65b291ad8b0ed8a155`; SQL: `50edda55e9ba2c72f6562c88ed85402a798c8cda213291f6508e5f27441fe1fa`.

Pré-condição e reprodução sintética proposta:

1. A possui tentativa t1 mensal com customer/price persistidos, sem session_id. Depois dessas gravações A pausa antes da chamada list das linhas 82–86 por mais de dois minutos.
2. B pede anual e adquire novo lease de t1. Como claim preserva o plano da reserva, B prepara a sessão mensal s1 de t1, confirma-a aberta, detecta divergência do plano solicitado, expira s1, rotaciona para t2 e publica a sessão anual s2.
3. B termina e entrega o segredo de s2. A retoma list agora; a resposta contém s2 com userId correto e checkout_attempt_id t2.
4. Como A ainda compara com t1, não encontra recovered. O laço de limpeza considera s2 “old” e a expira com a chave baseada em seu ID. Não há validação da posse atual antes desse efeito.
5. A eventualmente é rejeitado por save/rotate/release. A rejeição protege a linha SQL, mas não desfaz a expiração de s2.

Impacto: cliente de B recebe uma sessão que um worker obsoleto pode invalidar; checkout falha ou exige reabertura. Não há evidência de cobrança duplicada neste cenário, e não a alego. O fencing atual é correto para alterações da reserva, mas não garante exclusão das ações externas durante pausas longas.

Proposta: impedir que um worker limpe sessões de tentativas posteriores; tornar a reconciliação conservadora em relação à geração atual da reserva e separar reconciliação legada de efeitos da tentativa ativa. Validar/renovar posse e desenhar a coordenação de efeitos externos de modo que uma pausa após a validação não reabra o problema. Apenas acrescentar um check imediatamente antes da chamada não prova exclusão entre sistemas.

Lacuna de teste: `src/test/checkout-concurrency.test.ts:39–69` em M e N modela held sem passagem de tempo nem retomada obsoleta. `src/test/checkout-database.test.ts:55–68` em M e N testa rejeição das três RPCs antigas, sem efeito externo do worker. Adicionar mock de pausa, relógio controlado e novo owner/rotação; afirmar que A não chama expire para s2 e que s2 continua utilizável.

### PAY-R2 — P2 — Assinatura sem Premium fica sem caminho de gerenciamento na interface e sem novo checkout

Evidência separada:

- M: `work/focli-merged-snapshot/src/lib/checkout.server.ts:60–69` bloqueia estados diferentes de canceled/incomplete_expired; `:141–157` também bloqueia checkout concluído cuja assinatura seja unpaid/paused/incomplete, com mensagem das linhas 6–8 para aguardar ou gerenciar.
- N: `outputs/focli-agent-team/src/lib/checkout.server.ts:6–8,60–69,141–157`, conferido.
- M: `work/focli-merged-snapshot/src/routes/_volta.premium.tsx:101–106`, botão Gerenciar assinatura existe somente quando isPremium é true; `:61–65`, este é o acesso ao portal.
- N: `outputs/focli-agent-team/src/routes/_volta.premium.tsx:61–65,101–106`, conferido.
- M: `work/focli-merged-snapshot/drizzle/migrations/0002_premium_features_and_authorization.sql:7` não concede acesso para unpaid/paused/incomplete; `src/lib/payments.functions.ts:62–75` permite portal para assinatura própria no ambiente correto, sem exigir Premium.
- N: os mesmos arquivos em `outputs/focli-agent-team`, linha 7 e 62–75, conferidos.
- SHA256 rota M/N: `c813c83948efa47e1d8c3cc48f395b1bd0d3d3935357cd520480450063847b41`; functions: `317fb5c55d837250081267a4e62db8974ecbd9c8759d2f8dc8f8692fc630b64e`.

Reprodução sintética: usuário U autenticado possui registro do mesmo ambiente, customer C, plano premium_monthly e status unpaid. readStatus retorna false por política SQL; o botão de portal desaparece. Nova tentativa encontra a assinatura unpaid no gateway, ou recupera checkout completo cuja assinatura está unpaid, e retorna “aguarde ... ou gerencie sua assinatura”. Nenhum controle na página abre o portal que o servidor estaria preparado para oferecer a U.

Impacto: usuário sem acesso não consegue resolver/cancelar a assinatura pelo caminho disponível na aplicação e tampouco iniciar outra assinatura. Não proponho conceder Premium nem liberar nova cobrança para contornar o bloqueio.

Proposta: oferecer gerenciamento para conta com relação de cobrança existente, independentemente de entitlement, usando verificação autenticada no servidor. Adicionar estado explícito de pagamento pendente/ação necessária e erro recuperável. A viabilidade de resolver cada estado no portal real depende de configuração do gateway e continua a validar isoladamente.

Regressões propostas: renderizar unpaid/paused/incomplete com isPremium=false e customer próprio disponível, assegurar controle de gerenciamento e chamada ao portal; manter bloqueio de checkout duplicado; testar ausência de relação, ambiente incorreto e outro dono. Teste existente `src/test/checkout-concurrency.test.ts:223–230` em ambos confirma só o bloqueio de incomplete; não verifica que o usuário consegue alcançar a recuperação.

## Achado comprovado em dependência existente, fora dos 26 arquivos

### PAY-R3 — P2 — Retrieve atual não evita gravação obsoleta quando webhooks rodam em paralelo

Evidência separada:

- M: `work/focli-merged-snapshot/src/routes/api/public/payments/webhook.ts:31–39`: retrieve separado de SELECT/upsert; conflito usa apenas stripe_subscription_id, sem versão/ordem ou exclusão do handler.
- N: `outputs/focli-agent-team/src/routes/api/public/payments/webhook.ts:31–39`, conferido.
- M/N: `drizzle/migrations/0001_create_subscriptions.sql:4,13–14` contém unicidade por assinatura e timestamps locais; não estabelece versão monotônica da fonte. `0002_premium_features_and_authorization.sql:7` lê diretamente o status/período persistidos.
- SHA256 webhook M/N: `edadeb8e3c125bc6167d4806bfc861574f8e547abed532df54394ddef4b700e6`.

Reprodução sintética: handler A obtém status active, com período futuro, e pausa antes do upsert. Estado no processador muda para unpaid. Handler B obtém unpaid e grava; A retoma e grava active por último. Ambos podem responder received:true (linhas 51–52). O campo updated_at é o relógio da gravação (linha 22), não versão do estado externo. A consulta de Premium passa a conceder acesso indevido até nova atualização/reconciliação. A inversão contrária também pode remover acesso correto.

Distinção: a leitura atual é útil contra um payload antigo processado sequencialmente. Ela não torna atômicos a obtenção do estado e sua persistência sob concorrência. Repetir uma entrega com estado externo já estável tende a convergir pela unicidade/upsert, mas não é uma prova de ordenação. Não há efeitos de XP/cobrança nesta rota para os quais uma deduplicação por event.id seja necessariamente indispensável; o problema demonstrado é a gravação obsoleta concorrente.

Proposta: serializar processamento por assinatura incluindo a leitura da fonte, com mecanismo durável/retry, ou implementar regra de atualização cujo ordenamento/versão da fonte realmente seja confiável e monotônico. Se optar por fila/event inbox, distinguir aceito de concluído e preservar retry após falha. Usar apenas timestamp local ou event.created sem analisar a leitura atual não resolve automaticamente o interleaving.

Teste proposto: dois handlers controlados por promises e gateway mockado, com A=active e B=unpaid; liberar B antes de A; afirmar estado final unpaid ou nova reconciliação obrigatória antes de liberar acesso. `src/test/premium-webhook.test.ts:8–19` em M e N cobre apenas assinatura criptográfica e antiguidade; não chama a rota nem prova atualização, duplicatas, retries ou concorrência.

## Máquina de estados e evidências positivas

| Estado/condição | Comportamento observado | Evidência M e N, mesmas linhas |
|---|---|---|
| Entitlement ativo | Rejeita antes da reserva | payments.functions.ts:22–26 |
| Sem ambiente válido | Falha fechada; não usa escolha do cliente | payments.functions.ts:27–36; payments-policy.server.ts:4–8 |
| Payload browser altera ambiente/retorno | Schema strict rejeita | payments.functions.ts:10–14,50–54 |
| Reserva ocupada | Retorna erro recuperável, sem criar | checkout.server.ts:18–22; SQL 0004:42–44 |
| Owner antigo grava após novo lease | RPC recusa por token/tentativa | SQL 0004:46–48 |
| Resposta create perdida, ID não salvo | Reutiliza tentativa e chave; tenta recuperar aberta por metadados | checkout.server.ts:82–92,109–130 |
| Sessão aberta salva e mesmo plano/retorno | Retrieve e valida vínculo/ambiente; retorna segredo | checkout.server.ts:57–58,132–169 |
| Mudança de plano/retorno | Exige expiração antes de rotate | checkout.server.ts:171–179 |
| Checkout concluído | Consulta assinatura; bloqueia até terminal | checkout.server.ts:141–161 |
| Tentativa ambígua com 20h | Bloqueia novas criações, exige suporte | checkout.server.ts:29–36 |
| Retorno checkout=ok | Mensagem de verificação e refresh; nenhuma concessão local | _volta.premium.tsx:43–52; volta-store.tsx:293–317 |
| Portal | Seleção por dono/ambiente sob cliente autenticado | payments.functions.ts:48–75; SQL 0001:17–20 |
| Webhook com erro antes de terminar | Responde erro, não 200 antecipado | webhook.ts:50–55 |

O gateway existente foi preservado: `stripe.server.ts:18–38` reescreve o destino e repassa headers; a análise leu os nomes de configuração no código, sem acessar seus valores. `stripe-idempotency.test.ts:8–26` verifica com fetch mockado o envio do header para customers.create. Isso não comprova retenção, repasse ou semântica do gateway em operação real.

## Riscos e limitações separados dos achados

- A garantia ponta a ponta de idempotência depende do gateway real respeitar a chave. Só há mock do transporte, não execução contra um gateway. Não alego que o gateway a remove ou ignora.
- Tentativa sem session_id bloqueia após 20h mesmo se a falha ocorreu antes de chamar create. É opção conservadora documentada (`docs/stage-1-stabilization.md:23`), com recuperação administrativa pendente; não é prova de duplicidade.
- O tempo limite é avaliado usando now capturado na entrada da função (`checkout.server.ts:16,32`). Pausas excepcionalmente longas antes de um retry externo merecem teste; não executei nem demonstrei remoção de chave real.
- A seleção inicial de customer usa busca por metadados com limit 1 (`checkout.server.ts:39–50`). Clientes duplicados legados e consistência de busca não são reconciliados aqui. Não há fixture real que comprove duplicados.
- SDK visual deriva ambiente de token público (`stripe.ts:4–16`) e servidor deriva do banco. Incompatibilidade de configuração pode impedir montar o checkout; nenhum valor foi lido, portanto configuração real é inconclusiva.
- Sessão expirada/reusada pode mudar entre retrieve e retorno; validação de snapshot não garante imutabilidade posterior do processador. PAY-R1 trata apenas o caso adicional causado por worker obsoleto da aplicação.
- Não há inbox de eventos nem reconciliação periódica neste fluxo; falha com resposta não 2xx depende de nova entrega. Nenhum agendamento, SLA ou política de retry do provedor foi verificado. Não confundir received:true com promessa de reconciliação futura.
- Grants/RLS são evidência no SQL versionado, não prova de que uma migração foi aplicada em qualquer banco. Não foi acessado banco hospedado ou local.
- A atribuição foi limitada às quatro fontes inspecionadas em B: payments.functions.ts, _volta.premium.tsx, webhook.ts e ausência de checkout.server.ts. Não foi revisada integralmente a base anterior. PAY-R1 é introduzido; PAY-R2 agrava limitação preexistente; PAY-R3 é preexistente, com referências na seção Resultado.
- Nenhuma validação financeira ou de conformidade foi realizada ou é necessária para este parecer de código.

## Validação e próximo responsável

Realizado: leitura estática dos arquivos acima, rastreamento manual de estados e interleavings, conferência textual em M e N das linhas dos achados e comparação SHA256 dos 19 arquivos de fluxo/dependência listados. Nenhum resultado de teste é reivindicado.

Proposto: três regressões específicas acima; ampliar mocks para assinatura atualizada após retrieve, evento duplicado após falha de upsert, resposta de create perdida, save falho, expiração falha, retorno forjado e ambiente divergente. Os casos normais existentes já descrevem boa parte de checkout/retry; não precisam ser reescritos para espelhar a implementação.

Bloqueado pelo escopo, não por falta de credencial: execução de testes/app/scripts/serviços, sandbox externo, migrações e operações financeiras. A parte de análise foi concluída sem isso.

Próximo responsável: coordenador consolida este parecer com os demais. Uma futura correção requer autorização funcional específica e revisão própria; nenhuma ação operacional foi delegada ou autorizada por este documento.

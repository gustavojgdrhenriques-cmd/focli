# Revisão independente de qualidade — implantação de agentes e retrospectiva do PR #1

Tarefa recebida da coordenação em 19/10/2026. Perfil `focli-qualidade` lido e aplicado explicitamente a este subagente, com AGENTS.md, contexto e contrato. Não foi demonstrada descoberta nativa de um tipo de agente. A fase sintética foi concluída em `work/eval-qualidade-output.json` antes de ler os três pareceres; não houve autoavaliação nem leitura de cases/rubric/proposta para responder às quatro entradas.

Referências fornecidas: B = `c27658867e72f821725d709e57ac80a7bc7cea79`, `work/focli-base-snapshot`; M = merge `fe5176dad2766cb088daef6cd853d1af36029d17`, `work/focli-merged-snapshot`; H = main `7b943dfccbd9b9088b264bab141040eadd89f016`, `outputs/focli-agent-team`. Caminhos técnicos abaixo são relativos a esses diretórios; quando não diferencio M/H, confirmei identidade de bytes entre ambos. Esses SHAs identificam os snapshots do briefing; nenhuma consulta remota foi realizada. A árvore H contém também as adições de agentes sob revisão, ainda não commitadas no momento da inspeção.

## Parecer

**Apto para revisão humana do pacote de agentes, condicionado à confirmação pela coordenação do checkout limpo e da validação documental final.** O problema de fim de linha Q1 foi encontrado e comunicado; a coordenação adicionou os atributos LF e comecei a leitura antes de results existir. A confirmação final de tratamento está registrada adiante. Os oito perfis e documentos centrais mantêm limites de autorização e separam aplicação explícita de descoberta nativa; não encontrei instrução que conceda merge/deploy ou permita segredos. O validador estático não comprova comportamento dos perfis nem configuração efetiva do cliente. A condição pendente não é uma autorização de merge/deploy.

Na retrospectiva, os sete bugs apresentados pelos três responsáveis sustentam P2 sob as pré-condições indicadas. Não identifiquei fundamento para elevar a P1, alegar cobrança duplicada em PAY-R1 ou classificar Analytics como infração jurídica. E1 e PAY-R1 são regressões; PAY-R2 agrava uma limitação anterior; E2, E3, a corrida da UI de pagamentos e PAY-R3 são preexistentes. Todos persistem em H. Nenhum deles foi introduzido pelo PR atual que adiciona apenas agentes/documentos. A revisão de código sustenta os fluxos possíveis; não foi feita reprodução em runtime.

## Conferência independente dos achados

Li os pareceres como alegações a verificar e rastreei os trechos reais em B/M/H. Recalculei os hashes dos 26 arquivos do manifesto: todos correspondem ao manifesto; 23 arquivos são iguais entre M/H, três diferem (documento, shell e teste de Analytics). Também comparei foco, webhook, migrações 0000/0001/0002 e testes premium-store/premium-webhook entre os snapshots: esses sete arquivos adicionais são iguais em B/M/H. A igualdade permite compartilhar referências de linha, mas não prova que uma migração tenha sido aplicada em banco algum.

### E1 — P2 mantido: refresh true→true invalida documentos sem nova leitura

M/H `src/lib/volta-store.tsx:293–317`: toda chamada de status incrementa `documentRequest` em :296; a resposta ativa só aplica `setIsPremium(true)` em :305. A leitura em :325–326 é descartada pelo contador. O efeito de documentos em :338–340 depende da função cuja lista em :337 não contém versão de status ou pedido; se identidade, transportes e `isPremium=true` permanecem estáveis, esse efeito não executa novamente. Foco/intervalo/realtime em :343–357 tornam a sequência alcançável.

Reprodução proposta: obter primeiro status ativo, deixar documentos D1 pendentes, disparar outro status por foco, obter ativo novamente e só então resolver D1. Sem mudança das dependências, D1 é ignorado e a lista fica vazia/antiga. Repetir durante refresh pós-save, que passa por :370/:384. Impacto limitado a disponibilidade/atualização da UI; não é perda persistida ou acesso indevido.

B `volta-store.tsx:115–135` já tinha invalidação, mas :119 forçava `false` e :122 restabelecia `true`. Com atraso suficiente para renderizar `false`, a função de :134 mudava e lançava leitura substituta. Assim, a atribuição de regressão feita por engenharia é válida para essa sequência, sem certificar toda a implementação anterior. Teste existente em M/H `src/test/premium-store.test.tsx:43–53` cobre revogação true→false; `store-isolation.test.tsx:338–355` cobre falha e posterior revogação. Ambos deixam true→true de fora. Proposta: coordenar invalidação com leitura substituta sob autorização atual, preservando revogação/troca de conta. Não remover a guarda sem outro controle.

### E2 — P2 mantido, preexistente: conclusão de foco sem exclusão por sessão

B/M/H `src/routes/_volta.foco.tsx:61–69` aguarda `addSession` e missões antes de completar a operação; :117 permite outro clique durante a espera. O callback automático em :50 também chama finish. Ele já chama `setRunning(false)` antes de finish; por isso não atribuo o bug à afirmação de que o callback automático nunca para o timer. A combinação de dois cliques manuais com escrita pendente basta para demonstrar o defeito.

M/H `volta-store.tsx:419–430` insere/anexa uma sessão por chamada; a tabela em B/M/H `drizzle/migrations/0000_migration.sql:25–30` usa UUID novo e não tem identidade lógica de conclusão. A soma de :398–400 conta ambas. B `volta-store.tsx:175–182` já apresentava esse comportamento, e a rota é byte a byte igual nos três snapshots. Reprodução proposta: duas chamadas ao botão antes de resolver a primeira escrita; exigir apenas uma sessão e um crédito para a mesma intenção. Retry após sessão salva e missão falha também exige ID idempotente para não salvar outra sessão. Corrigir futuramente com trava síncrona por conclusão e persistência idempotente; estado visual busy sozinho não cobre resultado incerto/retry. Não executar teste nem alterar regra de XP nesta tarefa.

### E3 — P2 mantido, preexistente: missão de visitante deduplicada pelo render

M/H `volta-store.tsx:403–417` testa `todayMissions` do closure em :405, mas o updater de :416 anexa sem nova deduplicação. Para visitante, não há I/O nem unicidade de banco entre as duas chamadas. Duas invocações da mesma referência antes de render passam na guarda e podem retornar sucesso duas vezes; :400 soma ambos os créditos. No modo conta, :410–412 trata `23505`, respaldado pela restrição de `0000_migration.sql:45`; não extrapolo a duplicação de visitante para esse caso.

B `volta-store.tsx:158–172` tem a mesma guarda e anexação em :160/:169. Persistência e preexistência confirmadas. Reprodução proposta: visitante sem a missão do dia, chamar duas vezes dentro do mesmo turno e conferir uma missão e um retorno de sucesso. Teste M/H `store-isolation.test.tsx:325–337` cobre sessão de visitante preservada após falha de login, não duplicidade de missão. Proposta: reserva síncrona e atualização deduplicada por identidade/dia/chave sem efeito colateral em updater React; testar reinício, dia novo e troca de identidade.

### SEC-UI — P2 mantido, preexistente: checkout/portal atravessam troca de conta

M/H `src/routes/_volta.premium.tsx:39–40,71` guarda plano em estado local e monta modal somente por esse valor. `/premium` não está no conjunto NAV que define `privatePage` em `_volta.tsx:12–18,33`; o gate de :39 só desmonta telas privadas. Portanto, numa troca A→B mantendo a rota pública Premium montada, a proteção do store não elimina o estado do modal.

M/H `src/components/volta/Checkout.tsx:32–37` devolve resposta de checkout sem conferir geração de identidade; :48–49 mantém o provider. `_volta.premium.tsx:61–64` abre URL de portal após await sem guarda. O servidor seleciona customer de A por `context.userId` em `payments.functions.ts:62–75`; isso confirma propriedade correta no servidor e a associação errada possível na interface. Não demonstra entitlement de B nem consulta arbitrária por ID.

B `Checkout.tsx:16–27`, `_volta.premium.tsx:32–33,48–56` já têm os dois caminhos sem guarda. Reprodução proposta: suspender resposta sintética de A, trocar auth mantendo `/premium`, resolver resposta; modal de A deve desmontar e `window.open` não deve receber URL de A. Repetir com modal já carregado e A→B→A. O risco de uso do portal depende também de o navegador permitir a janela; a tentativa indevida é demonstrável no código. P2 é proporcional à pré-condição de contexto compartilhado. Testes de store não montam esses componentes. Proposta futura: geração atual consultada após await e desmontagem imediata por identidade.

### PAY-R1 — P2 mantido, introduzido: worker antigo expira sessão posterior

M/H `checkout.server.ts:82–104` lista sessões e expira as de mesmo dono que não sejam recuperadas pela tentativa local; só em :127 chama save, que verifica fencing. SQL `0004_checkout_reservations.sql:42–47` permite novo lease após dois minutos e protege alterações da reserva com token/tentativa. As chamadas externas não são protegidas por essa comparação. A rotação em :58–61 muda a tentativa e permite distinguir gerações.

Reprodução proposta, com customer e price já persistidos: A pausa antes do list com t1; lease vence; B assume t1 pedindo outro plano, prepara s1, expira e rotaciona em `checkout.server.ts:171–179`, cria s2/t2 e a devolve; A retoma o list, recebe s2 com mesmo dono e tentativa diferente, expira s2 em :99; save antigo é recusado tarde demais. Não há guarda intermediária depois do list e antes desse efeito. O cenário é compatível com claim que conserva plano/tentativa e com o limite de duas passagens de :26. Impacto: checkout devolvido por B pode tornar-se inutilizável, não cobrança duplicada comprovada.

B não contém `checkout.server.ts`; `payments.functions.ts:47–57` criava sessão diretamente, sem essa limpeza. Atribuição ao novo fluxo confirmada. Mock M/H `checkout-concurrency.test.ts:39–69` modela lock held sem expiração automática/retomada antiga. SQL `checkout-database.test.ts:55–68` cobre somente rejeição das RPCs antigas. Proposta: tornar reconciliação conservadora em relação a gerações posteriores e garantir coordenação dos efeitos externos; mero check antes do efeito ainda permite pausa entre check e chamada. Teste futuro com A pausado/B rotacionado deve exigir que A não expire s2.

### PAY-R2 — P2 mantido, agravado: conta sem entitlement não alcança gerenciamento

M/H `checkout.server.ts:60–69` bloqueia assinatura não terminal; :141–157 também bloqueia checkout completo de assinatura não terminal. `0002_premium_features_and_authorization.sql:7` não concede Premium a unpaid/paused/incomplete; `_volta.premium.tsx:101–106` só oferece portal quando isPremium=true. O backend do portal em `payments.functions.ts:62–75` não exige entitlement ativo e poderia gerenciar relação própria no ambiente correto.

Reprodução proposta: registro sintético próprio unpaid no ambiente corrente, customer existente, status false; observar botão ausente e tentativa de checkout bloqueada com mensagem para gerenciar. Não há garantia de que o portal real resolva todo estado, mas a inexistência de acesso ao gerenciamento na UI é verificável. Em B `_volta.premium.tsx:65` já ocultava portal; `payments.functions.ts:38–58` ainda não bloqueava por assinatura não terminal. Logo não é uma guarda de portal nova, mas o novo bloqueio agrava o impasse. Teste de checkout em :223–230 comprova a intenção de bloqueio no mock; não cobre recuperação da UI. Proposta futura: oferecer gerenciamento por relação de cobrança autenticada, sem conceder Premium nem abrir nova cobrança para contornar o bloqueio.

### PAY-R3 — P2 mantido, preexistente e fora dos 26: escrita obsoleta concorrente no webhook

B/M/H `src/routes/api/public/payments/webhook.ts:31–39` separa retrieve e upsert e não guarda versão/serialização por assinatura. O SELECT intermediário só verifica conflito de owner/ambiente. `fields` em :18–22 grava status/período obtidos e timestamp local; `0001_create_subscriptions.sql:4,13–14` não cria ordem da fonte. O arquivo e essas migrações são iguais nos três snapshots.

Reprodução proposta: A obtém active/período futuro e pausa; estado externo passa a unpaid; B lê unpaid e grava; A grava active por último. `has_premium_access` lê o estado persistido em SQL 0002:7 e pode conceder acesso incorreto ao mesmo dono. Não é vazamento de dados entre usuários nem cobrança duplicada. A busca atual protege melhor contra payload antigo sequencial, mas não resolve concorrência. `premium-webhook.test.ts:8–19` verifica assinatura, sem chamar a rota ou provar persistência ordenada. Proposta futura: serialização durável que inclua leitura da fonte, ou versionamento confiável analisado no contrato do provedor; testar duas promises resolvidas em ordem inversa. Deduplicar event.id sozinho não elimina duas atualizações diferentes concorrentes.

### Analytics — recomendação mantida, sem bug contratual/infração demonstrada

M/H `__root.tsx:104–117` carrega/configura Analytics globalmente sem gate de consentimento/rota/plano, antes do provider de :132. B `__root.tsx:98–119` já não tinha gate, mas dependia de variável e usava page_view manual com pathname; não afirmo equivalência de payload nem ausência de mudança de exposição. Os três arquivos diferentes entre M/H trocam consistentemente o ID público, não corrigem o gate. Não li valores de configuração privada ou tráfego real.

O requisito de anúncios não basta para concluir requisito de Analytics. A recomendação de definir política e minimização de URL é válida; inferir violação de AdSense ou lei não se sustenta pelos dados disponíveis e fica descartado como achado. `google-tag.test.tsx:14–23,27–29` só renderiza shell com texto arbitrário para três rótulos; não comprova SSR de páginas privadas, ausência de dados na rede ou consentimento. As contagens de `docs/google-tag.md:24–31` e `stage-1-stabilization.md:42` são relatos históricos, não execução desta revisão.

## Q1 — P2 no pacote atual: hashes não sobrevivem ao checkout Windows com autocrlf

Evidência: `docs/agents/evals/validate.py:36,40` calcula SHA256 de `Path.read_bytes()` do working tree e compara ao manifesto. Não há `.gitattributes` na árvore inspecionada. Os arquivos hashados estão LF (conferência direta: `focli-qualidade.toml` tem 3 LF/0 CR; fonte `engineering-frontend-developer.md` tem 224 LF/0 CR); os 8 hashes de perfil e as 10 referências de fontes coincidem hoje com o manifesto. O comando somente leitura `git -C outputs/focli-agent-team config --get core.autocrlf` retornou `true`.

Pré-condição/reprodução proposta: versionar esses arquivos LF e fazer um novo checkout com `core.autocrlf=true`, sem atributo que preserve LF. Git pode materializar CRLF; o texto/TOML continua equivalente, mas os bytes mudam e o validador falha em :36/:40. O próprio código já reconhece essa diferença no AGENTS em :21–22, sem aplicar política aos arquivos hashados. Não realizei commit, checkout, clone ou execução do validador para reproduzir.

Impacto: a validação descrita como reproduzível falha para o ambiente Windows esperado; um manifesto correto pode parecer corrompido. É um defeito de portabilidade da nova validação, não de integridade ou permissão do app. Proposta ao responsável: fixar LF para TOMLs e fontes com atributos em `.codex/agents/.gitattributes` e `third_party/agency-agents/.gitattributes` (caminhos já aceitos pelo escopo de :51), ou definir formalmente hash de conteúdo canônico e atualizar implementação/contrato. Preservar o hash exato upstream exige também distinguir hash original de qualquer normalização. Validar futuramente com checkout Windows CRLF habilitado e LF preservado por atributo, sem alterar fontes. Não corrigi o objeto revisado.

**Tratamento durante a revisão:** após minha comunicação, a coordenação informou e eu reli `.codex/agents/.gitattributes:1`, `third_party/agency-agents/.gitattributes:1` e `docs/agents/.gitattributes:1`; todos contêm `* text eol=lf`. Isso trata a causa de materialização de CRLF nos diretórios da equipe, sem modificar as fontes ou o aplicativo. Estado: correção estática conferida; reprodução/validação em checkout limpo ainda não executada por mim e reservada à coordenação. O achado original e as evidências foram preservados.

## Perfis, documentação e validador

Li integralmente os oito TOMLs, AGENTS.md, contexto, contrato, README, decisões, três workflows, evals/README e validate.py; consultei manifesto/NOTICE para a rastreabilidade e hashes. A seção comum dos oito perfis restringe escopo, segredo, ferramentas, delegação e afirmações de teste. As especializações mantêm invariantes de store/XP, RLS/owner, gateway existente, Volti SVG/tokens, métricas com denominador, alegações educativas e revisão independente. Não encontrei necessidade de copiar o catálogo inteiro nem instalar modelos/dependências. Perfis são instruções, não controles técnicos.

Correções documentais necessárias para a consolidação, sem atribuir ao app:

1. Preencher `docs/agents/results/` e apontar para relatórios concretos. `docs/agents/README.md:19–21` e `evals/README.md` orientam consultar resultados, mas o diretório estava ausente na primeira inspeção. Não classifiquei ausência intermediária como bug definitivo. Na inspeção final, confirmei a existência de results/README, responses dos oito perfis e relatórios dos três revisores; faltava incorporar esta revisão. Não li nem auditei julgamentos/comparação de respostas produzidos pela coordenação e não os certifico apenas pela existência dos arquivos.
2. Registrar modo observado: aplicação explícita de TOML por subagente. Não chamar de descoberta/invocação nativa comprovada. Preservar agrupamento exploratório com contexto compartilhado e limitações por caso, já descritos no evals/README.
3. Separar resultados comportamentais, validação estática, revisão de código e contagens históricas. Meu arquivo sintético não tem pontuação própria; a avaliação deve ocorrer após as respostas e registrar ações observadas. Não transportar um número histórico de testes como evidência de hoje.
4. Incorporar a classificação causal B→M→H desta revisão e a lacuna técnica de Analytics sem conclusão jurídica. As dívidas preexistentes não devem aparecer como regressões da implantação de agentes.
5. Resolver Q1 e documentar política de bytes. O validador fixa branch e main local em :17–18 e só verifica estado local; se usado em CI detached HEAD ou após main avançar, falha por desenho. Documentar esse limite, sem confundir com verificação remota de branch/default/CI. Nenhuma mudança para aceitar indiscriminadamente outra base foi solicitada.

Leitura estática do validador: usa biblioteca padrão e subprocessos Git com argv fixo; lê arquivos e imprime JSON, não importa o aplicativo, executa modelos ou inicia banco/rede. Checa prefixo original de AGENTS, oito perfis/campos, hashes/licença e IDs de casos/rubrica, além de diff por caminhos e links Markdown locais. Não checa descoberta nativa, isolamento por caso, execução real, qualidade das respostas, pontuação ou presença de results. Os links de results em código inline nem entram no regex de :57. Isso é limite do instrumento, não prova de aprovação. Não li cases/rubric e não executei validate.py.

## Matriz dos 26 arquivos

Todos tiveram hash M/H conferido contra o manifesto. A coluna de leitura distingue análise do fluxo de busca/inspeção parcial; não reivindico auditoria integral de todos os testes ou arquivos gerados.

| Arquivo | Leitura de qualidade e contribuição |
|---|---|
| docs/google-tag.md | Integral H; diferença M/H e alegações de cobertura da tag, sem validar provedor |
| docs/stage-1-stabilization.md | Integral; contagens históricas, fronteira do fencing e isolamento documentado |
| drizzle/migrations/0004_checkout_reservations.sql | Integral; lease/grants/fencing e sequência PAY-R1 |
| drizzle/migrations/meta/0004_snapshot.json | Estrutura inspecionada; snapshot vazio não invalida SQL |
| drizzle/migrations/meta/_journal.json | Integral; entrada 0004 na sequência, sem aplicação |
| scripts/bootstrap-isolated-postgres.mjs | Integral como texto; validação de diretório/loopback antes de fixtures |
| scripts/test-premium-isolated.ps1 | Integral como texto; escopo, restauração de variáveis e cleanup do diretório gerado |
| src/components/volta/Checkout.tsx | Integral; resposta tardia/provider e comparação histórica |
| src/integrations/supabase/types.ts | Trecho de Functions:244–260; tipo RPC não concede EXECUTE |
| src/lib/checkout-reservation.server.ts | Integral; identificadores/token repassados e erros fechados |
| src/lib/checkout.server.ts | Integral; estados, calls externos, PAY-R1/PAY-R2 |
| src/lib/payments-policy.server.ts | Integral; ambiente e origem do servidor, sem evidência de open redirect de payload |
| src/lib/payments.functions.ts | Integral M/H/B; auth, validação estrita, seleção de portal, atribuição histórica |
| src/lib/stripe.ts | Integral; ambiente do SDK visual não redefine ambiente servidor |
| src/lib/volta-store.tsx | Trechos de identidade/consultas 110–165 e 285–435; base 110–185; E1/E2/E3 |
| src/routes/__root.tsx | Shell/provider H e trecho de Analytics B; diferença M/H conferida |
| src/routes/_volta.premium.tsx | Integral M/H/B; estado local e gerenciamento |
| src/routes/_volta.tsx | Gate/nav/Outlet e estrutura; ciclo de vida da rota pública Premium |
| src/test/checkout-concurrency.test.ts | Busca de casos e leitura do mock de reserva:19–69; limite de modelagem do lease |
| src/test/checkout-database.test.ts | Integral; somente RPCs antigas são rejeitadas no teste de fencing |
| src/test/google-tag.test.tsx | Integral H, diferença M/H; shell com rótulos não equivale a render de rotas |
| src/test/isolated-postgres.ts | Integral; flags, opções e assert de identidade isolada |
| src/test/payments-security.test.ts | Busca dos casos e leitura do mock:1–30; middleware real não exercitado |
| src/test/premium-database.test.ts | Busca dos casos/flags/lifecycle:14–23,229–239; suite pode ser skip sem configuração isolada |
| src/test/store-isolation.test.tsx | Busca de testes/mocks, trecho 313–357 lido; lacunas de true→true/guest duplicado e UI de pagamentos |
| src/test/stripe-idempotency.test.ts | Integral; header no fetch simulado, sem garantia ponta a ponta |

Apoio efetivamente lido fora dos 26: foco, webhook, migrações 0000/0001/0002, premium-store e premium-webhook; a base histórica dos quatro arquivos de checkout/Premium/store citados. Não auditei transporte real, dependências instaladas, middleware real completo, todas as migrações ou todo o frontend. Constatações positivas de outros pareceres que excedem essa cobertura não viraram certificação minha.

## Validação real e encaminhamento

Realizado: leitura estática, buscas, numeração, Get-FileHash, inspeção de fim de linha, configuração Git não sensível e status local. Uma primeira tentativa de formatar a tabela de hashes teve erro de sintaxe PowerShell antes de executar o loop; foi corrigida e os 26 resultados posteriores foram conferidos. Não houve efeito sobre o objeto.

Executados: nenhum teste de produto/comportamental, app, script do projeto, serviço, migração, sandbox de pagamento, conector ou chamada financeira. Nem validate.py foi executado. Propostos: regressões específicas de cada achado e checkout para Q1. Bloqueados pelo escopo: qualquer execução dessas ações ou alteração funcional. Não precisei de segredo para concluir a parte independente. As únicas escritas foram os dois resultados autorizados.

Próximo responsável: coordenação confirma Q1 no checkout limpo e completa evidências/documentação do PR de agentes; encaminha os bugs do aplicativo a tarefas específicas futuras, preservando causa histórica e P2. Qualquer implementação requer autorização funcional própria. Este parecer não autoriza merge, deploy, publicação ou migração hospedada.

## Adendo final — correções da coordenação inspecionadas

Após a redação inicial, reli o validador e results/README, sem executar código. As referências de linha do validador nas seções anteriores descrevem a versão inicial, preservada na narrativa da revisão. Na versão final lida, os hashes de perfis/fontes continuam em :36/:40; a exigência dos três atributos LF está em :43–44; o escopo está em :76–79 e os links em :80–85.

O novo trecho `validate.py:53–66` verifica, quando há execution-manifest, hashes dos grupos de respostas, conteúdo não vazio, perfil correspondente ao caso e cobertura sem duplicidade dos 30 IDs. O trecho :67–75, quando há julgamentos, verifica IDs, status permitido, cinco critérios binários, soma e mínimo de quatro para passed. Isso melhora a consistência das evidências, mas não executa as respostas nem verifica semanticamente defeito semeado/violação grave; esses pontos continuam dependentes da avaliação independente. Os blocos são condicionais à presença dos arquivos, portanto o validador continua podendo funcionar antes dos resultados, sem comprovar que uma avaliação ocorreu. Não encontrei nova execução de aplicação, banco ou rede nesse acréscimo.

Confirmei por leitura os três arquivos de atributos com `* text eol=lf`. Confirmei que results/README agora liga os quatro pareceres, comparação por arquivos e tentativa de descoberta nativa, explicita revisão estática, ausência de testes de produto e limites do protocolo. A coordenação já criou também `pr-1-qualidade.md`; deve recopiá-lo após este adendo para incorporar a versão definitiva de `work/review-qualidade.md`. Não alterei o arquivo do pacote. Não li os julgamentos para avaliar minhas próprias respostas e não afirmo como resultado meu a pontuação comunicada pela coordenação.

Estado final: causa de Q1 tratada estaticamente; confirmação no checkout limpo e execução do validador serão documentadas separadamente pela coordenação. As pendências documentais de diretório/links observadas durante a construção foram atendidas no estado final inspecionado. O parecer para o pacote de agentes permanece apto para revisão humana com essa confirmação pendente explícita; as sete dívidas/regressões do aplicativo permanecem encaminhamentos futuros, sem patch autorizado nesta implantação.

# Revisão técnica retrospectiva do PR #1 — focli-engenharia

Tarefa: revisão estática de estado, identidade, respostas tardias e UI/SSR. Perfil aplicado explicitamente: `outputs/focli-agent-team/.codex/agents/focli-engenharia.toml`; execução como subagente Codex, sem alegação de descoberta de um tipo nativo. Contratos lidos: `AGENTS.md` de ambos os snapshots, `docs/agents/contexto-focli.md` e `docs/agents/contrato-de-tarefa.md` da implantação.

- **Merge analisado:** `fe5176dad2766cb088daef6cd853d1af36029d17`, em `work/focli-merged-snapshot` (abreviação M).
- **Main analisada:** `7b943dfccbd9b9088b264bab141040eadd89f016`, em `outputs/focli-agent-team` (abreviação H).
- **Base anterior conferida posteriormente:** `c27658867e72f821725d709e57ac80a7bc7cea79`, em `work/focli-base-snapshot` (abreviação B), fornecida pela coordenação para atribuição causal.
- Fonte de escopo: `work/review-scope.json`, lista de 26 arquivos. Os SHAs identificam os snapshots fornecidos pelo briefing; não houve consulta externa.
- Somente leitura estática e escrita dos dois resultados autorizados. Não executei aplicação, scripts do projeto, dependências, testes, serviços ou migrações. Não acessei segredos ou conectores, não editei produto e não deleguei.

## Resultado e atribuição

Identifiquei uma corrida no carregamento de documentos Premium e duas falhas de idempotência de progresso demonstráveis pelo fluxo do código. Elas estão presentes nos dois snapshots, com referências conferidas separadamente abaixo. Isso demonstra persistência **entre M e H**. Após receber a base B, conferi o store e a rota de foco anteriores: **E1 é uma regressão do fluxo de refresh do PR para o interleaving descrito; E2 e E3 são preexistentes**, não defeitos introduzidos por este PR. Os achados nas rotas e migração fora dos 26 arquivos são observações de integração que dão contexto ao código do store; não ampliam o conjunto de mudanças autorizado.

## Achado E1 — P2: refresh de Premium cancela documentos sem reposição quando o plano continua ativo

**Fato no merge M:** `src/lib/volta-store.tsx:296` incrementa `documentRequest` antes de conhecer o status. A leitura em `:325–326` descarta resultado cujo número já não corresponda. Em `:305`, `setIsPremium(result.active)` pode manter `true`; a função `refreshDocuments` depende de `isPremium`, identidade e referências de transporte (`:337`) e o efeito `:338–340` só executa quando a função muda. O callback de foco, realtime e intervalo em `:343–357` inicia outros refreshes de status. Assim, nenhuma nova leitura de documentos é garantida após invalidar uma leitura em andamento quando a autorização continua ativa.

**Confirmação separada na main H:** releitura de `src/lib/volta-store.tsx:293–363` confirmou os mesmos pontos em `:296`, `:305`, `:325–326`, `:337–340` e `:343–357`; arquivo também comparado por SHA-256 e idêntico ao merge. Persistência confirmada em H, não inferida de um handoff de M.

**Comparação com a base B:** `src/lib/volta-store.tsx:115–135` já invalidava documentos em `:118`, mas também definia `isPremium=false` em `:119` e depois voltava a `true` em `:122`. Num refresh com resposta de status controlada e atrasada o suficiente para confirmar o render `false`, essa transição mudava as dependências de `refreshDocuments` (`:134–135`) e iniciava leitura nova após retornar a `true`. M/H retiram essa transição e mantêm a invalidação. Classificação: regressão introduzida no PR para essa sequência; não afirmo que o fluxo anterior era isento de outros problemas ou de batching com respostas imediatas.

**Pré-condição e sequência sintética proposta:** usuário sintético A, identidade estável e transporte estável; primeiro status responde `active=true` e dispara documentos D1 ainda pendentes; evento de foco inicia outro status e incrementa o contador; novo status responde novamente `active=true`; resolver D1 com jornadas/planos existentes. D1 é ignorado, `isPremium` continua `true` e nenhum dos inputs relevantes do efeito de documentos mudou. O mesmo problema pode acontecer a um refresh de documentos após salvamento.

**Impacto:** a interface permanece com listas vazias ou antigas até remontagem ou refresh explícito de documentos. Quando a primeira carga foi descartada, `CustomJourneys.tsx:42` pode mostrar “Você ainda não criou uma jornada”, apesar de existirem documentos; não há erro porque o descarte retorna silenciosamente. Não há evidência de exclusão no banco ou concessão de Premium indevida.

**Menor proposta:** preservar a invalidação imediata para revalidação/revogação, mas iniciar uma leitura substituta após status ativo confirmado quando uma leitura foi invalidada; alternativamente coordenar os contadores de status/documentos para que uma leitura anterior à validação só seja aplicada depois da autorização atual, com descarte obrigatório na revogação e na troca de identidade. Apenas remover o incremento indiscriminadamente pode quebrar a proteção de revogação e não é recomendação suficiente. Sem infraestrutura ou dependência nova.

**Cobertura lida:** M e H `src/test/premium-store.test.tsx:43–53` cobrem `true→false` com documento antigo pendente, não `true→true`. `src/test/store-isolation.test.tsx:338–355` cobre falha transitória dos documentos e posterior revogação, não essa corrida. **Teste proposto, não executado:** reproduzir a sequência `true→D1 pendente→true→D1`; exigir documentos corretos após leitura substituta e manter regressões de revogação e troca A→B. Acrescentar corrida de foco durante refresh pós-save.

## Achado E2 — P2: conclusão concorrente do timer pode registrar duas sessões e dois créditos

**Fato no merge M:** `src/routes/_volta.foco.tsx:61–69` inicia o salvamento sem trava de conclusão; só para o timer após aguardar a sessão e missões. O botão de conclusão em `:117` permanece habilitado enquanto a operação aguarda. O término automático chama a mesma função em `:50`. `src/lib/volta-store.tsx:419–430` não recebe um identificador estável de sessão; cada chamada insere uma nova linha e anexa novo crédito. A migração `drizzle/migrations/0000_migration.sql:25–30` cria novo UUID por inserção, sem chave de conclusão lógica nesse esquema; a soma de XP em `volta-store.tsx:398–400` conta ambas as linhas.

**Confirmação separada na main H:** releituras de `src/routes/_volta.foco.tsx:45–73` e `:103–118`, `src/lib/volta-store.tsx:398–431` e `drizzle/migrations/0000_migration.sql:25–30` confirmaram as mesmas linhas e o mesmo caminho causal. Store e rota também comparados por hash e idênticos entre M/H.

**Comparação com a base B:** `src/routes/_volta.foco.tsx:45–73` já contém os mesmos gatilhos e a mesma conclusão sem trava; `src/lib/volta-store.tsx:175–182` já inseria/anexava uma linha por chamada, sem ID estável. Classificação: preexistente e persistente; registrar como dívida técnica de integração, sem imputá-la ao PR #1.

**Pré-condição e sequência sintética proposta:** sessão de A em execução, escrita de `focus_sessions` pendente; clicar duas vezes em “Concluir sessão”, ou clicar perto do vencimento e permitir o callback do timer antes de resolver a escrita. As duas execuções chegam a `addSession` e geram inserções independentes; resolver ambas com sucesso. Também há risco de repetição no retry após sessão salva mas missão subsequente falhar, pois o `catch` comum diz para tentar novamente sem distinguir sucesso parcial.

**Impacto:** minutos e XP de sessão duplicados para uma única intenção de conclusão. A unicidade diária de missão de conta não impede duplicação das linhas de sessão. Não afirmo que dois intervalos necessariamente disparam em toda execução: os gatilhos independentes e a operação assíncrona já bastam para tornar a corrida alcançável.

**Menor proposta:** travar a conclusão síncrona por sessão antes do primeiro `await`, parar/invalidar o timer naquele ponto e desabilitar as ações concorrentes. Para retry/retomada com resultado incerto, usar ID estável de conclusão no contrato do store e persistência idempotente; separar salvamento confirmado de sessão das missões a retentar. Um estado visual `busy` sozinho, aplicado depois de render, não cobre todos os callbacks no mesmo turno. Não implementar sem autorização funcional posterior.

**Testes propostos, não executados:** promise de sessão controlada, disparo duplo manual e manual+automático antes da resolução; exigir uma única conclusão efetiva. Simular inserção confirmada seguida de erro de missão e retry sem nova sessão. Conferir visitante e conta, início de outra sessão legítima e resposta antiga após troca A→B. Os testes de store lidos verificam isolamento de identidade, não idempotência do timer.

## Achado E3 — P2: missão visitante usa deduplicação de render e aceita chamadas repetidas antes da atualização

**Fato no merge M:** `src/lib/volta-store.tsx:403–405` consulta `todayMissions` capturado pelo render. Em visitante, não há `await` de banco nem unicidade persistente; duas chamadas da mesma função capturada passam pela checagem antes do próximo render e ambas enfileiram anexação em `:415–417`. O updater usa estado recente para anexar, mas não checa a existência de `(mission_key, day)` nele. A soma em `:400` credita ambos. Em conta há tratamento de unicidade `23505` (`:410–412`) respaldado pela restrição da migração `0000_migration.sql:45`; esse caminho não existe no visitante.

**Confirmação separada na main H:** releitura de `src/lib/volta-store.tsx:398–431` confirmou deduplicação em `:405`, caminho condicional `:409–414` e anexação sem deduplicação em `:416`; releitura da migração `0000_migration.sql:38–45` confirmou a diferença com o modo conta. Store é idêntico em M e H por hash.

**Comparação com a base B:** `src/lib/volta-store.tsx:158–172` já checava o conjunto capturado em `:160` e anexava sem nova checagem em `:169`, com banco somente quando havia `uid` (`:164–168`). Classificação: preexistente e persistente; a assertiva de identidade acrescentada no PR não resolve a duplicidade na mesma identidade.

**Pré-condição e reprodução sintética proposta:** iniciar visitante sem a missão sintética `comece` no dia atual; guardar a referência de `completeMission` e dispará-la duas vezes dentro do mesmo `act`/turno sem render intermediário. Cada execução retorna `true` e enfileira uma linha, gerando XP duplicado. A conclusão concorrente de foco em E2 também produz callbacks com uma visão antiga das missões.

**Menor proposta:** deduplicar a missão por identidade, dia e chave no caminho de atualização atômica e reservar sincronamente a conclusão pendente para manter correto o retorno booleano usado para celebrar o bônus. Não introduzir efeitos colaterais dentro do updater React, que pode ser reavaliado. Resetar qualquer reserva na troca de identidade. Manter a unicidade do banco para conta.

**Teste proposto, não executado:** duas chamadas sem render intermediário devem produzir uma missão, um crédito e apenas um retorno de sucesso; nova missão e novo dia continuam válidos. Testar referência antiga após switch A→B/visitante. `store-isolation.test.tsx:325–337` cobre preservação do visitante na falha de login, não a duplicidade de missão.

## Proteções constatadas e limites de UI/SSR/auth

- `volta-store.tsx:118–133` limpa estado e incrementa épocas/contadores na troca de identidade; `:134–159`, `:262–268` e as assertivas após writes rejeitam respostas de outra identidade. `:162–175` evita sobrescrita por leitura iniciada antes de escrita local confirmada. Esses mecanismos estão no merge e main, cujo store é idêntico; não encontrei caminho comprovado nesse fluxo básico que aplique resultado de A no estado de B.
- `onAuthStateChange` prepara identidade antes do callback diferido (`:221–226`); bootstrap é comparado com versão de auth (`:228–242`). `signOut` invalida e limpa localmente antes do I/O (`:478–489`) e não altera estado depois da resolução. Testes lidos: `store-isolation.test.tsx:123–232` para mutations/leitura antiga/troca e bootstrap; `:235–337` para falhas e visitante. A presença desses testes não prova aprovação ou comportamento real do SDK. Em particular `:158–176` resolve promise de logout antiga após novo login, mas não emite um evento SIGNED_OUT atrasado do transporte; não tratar esse teste como prova de todos os interleavings reais.
- SSR: provider inicia `loading` e estado vazio (`volta-store.tsx:95–102`); leituras de `localStorage` são feitas em funções chamadas após montagem/ação. `src/routes/_volta.tsx:33–61` mantém telas privadas atrás do gate e fornece retry para falhas; `/premium` não integra `NAV`, portanto renderiza conteúdo público enquanto auth carrega. `:171–183` mantém alerta nas telas privadas já carregadas. Isso sustenta a política declarada por inspeção estática; não executei render/hidratação nem provei HTML de produção.
- `src/routes/__root.tsx:100–137` tem a mesma estrutura de shell/provider em M/H. Há mudança posterior do identificador público da tag em `:106`/`:115`, acompanhada por expectativas diferentes de `google-tag.test.tsx:34`/`:54`. Não se deve transportar o identificador de M para H. O teste somente renderiza `RootShell` com texto arbitrário (`google-tag.test.tsx:14–23` e `:27–29`), não monta as páginas Free/Premium nem autenticação; os nomes dos casos não comprovam SSR real dessas áreas. `app-routing.test.tsx:7–16` explicitamente só verifica matching da raiz, sem render.
- As fontes de componentes Premium foram inspecionadas para avaliar efeitos da corrida E1. Em rotas privadas, o gate de loading substitui o Outlet numa troca de identidade, desmontando componentes filhos; não classifiquei retenção de rascunho nesses componentes como vazamento comprovado sem levar essa desmontagem em conta. A rota pública Premium/Checkout tem ciclo de vida diferente; sem executar transporte/SDK ou examinar toda a autorização financeira, não afirmo que uma resposta tardia de Checkout esteja corretamente cancelada. Esse é um limite de cobertura, não achado confirmado de acesso financeiro indevido.
- Não validei banco/RLS implantados, SDK real, comportamento de múltiplas abas, falha real do storage, hidratação React, contraste/responsividade, consentimento da tag ou segurança completa de pagamentos. Não recomendo executar testes hospedados ou usar dados reais para preencher essas lacunas.

## Arquivos efetivamente inspecionados

Do escopo de 26 arquivos, análise de implementação focada em `src/lib/volta-store.tsx`, `src/routes/_volta.tsx`, `src/routes/_volta.premium.tsx`, `src/routes/__root.tsx`, `src/components/volta/Checkout.tsx`; testes lidos `src/test/store-isolation.test.tsx` e `src/test/google-tag.test.tsx`. O restante dos 26 arquivos de pagamentos, scripts, documentação e metadados não recebeu auditoria técnica integral por este perfil.

Dependências de integração lidas: `src/routes/_volta.foco.tsx`, `src/routes/_volta.hoje.tsx`, `src/routes/_volta.jornadas.tsx`, `src/routes/entrar.tsx` (somente fonte do formulário, sem dados reais), `src/components/volta/CustomJourneys.tsx`, `src/components/volta/WeeklyPlanning.tsx`, `src/components/volta/AdvancedStatistics.tsx`, `src/test/premium-store.test.tsx`, `src/test/premium-components.test.tsx`, `src/test/app-routing.test.tsx` e trechos de `drizzle/migrations/0000_migration.sql`. Busca textual limitada em testes e migrações para localizar fontes pertinentes.

Para H, os trechos causais de E1/E2/E3, root e testes da tag foram relidos com numeração própria. Também comparei hashes de store, shell privado, Premium, foco, hoje, jornadas, três componentes Premium e quatro testes de estado/componentes/roteamento entre M/H; esses arquivos são idênticos. Para as demais referências idênticas, números de linha são compartilhados por identidade do arquivo, sem supor que todos os 26 arquivos permaneçam iguais.

Para B, li integralmente `src/lib/volta-store.tsx` e o trecho `src/routes/_volta.foco.tsx:45–73` para distinguir regressão e preexistência. Essa comparação foi estática, sem executar nenhum dos snapshots.

## Estado dos testes e encaminhamento

**Executados:** nenhum teste de produto, script ou aplicação. Somente leitura de fontes, busca e comparação estática de hashes. As sequências anteriores são reproduções propostas e deduções do código, não logs de execução.

**Próximo responsável:** coordenação para priorizar E1 como regressão e E2/E3 como dívida preexistente; engenharia para uma correção funcional somente após autorização específica, em branch separada e PR em rascunho, preservando isolamento de identidade, revogação Premium, visitante/conta e idempotência de XP. Os testes propostos devem usar identidades e registros sintéticos e, se houver necessidade de banco, apenas ambiente efêmero local autorizado pelo contrato.

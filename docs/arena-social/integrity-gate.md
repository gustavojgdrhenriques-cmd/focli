# Arena Social V1 — auditoria e portão de integridade

Base auditada: `cd3d4fabf6197854751e24586f6361fa1bf2b1cb` (`main`, 23/10/2026).
Esta etapa é um plano, não uma implementação da Arena. Não há ranking, amigos,
ofensiva, migração ou nova rota ativa neste PR.

## Achado bloqueante

O timer atual é controlado no navegador em `src/routes/_volta.foco.tsx`. O botão
"Concluir sessão" chama `finish()` sem exigir que o relógio tenha começado ou
atingido o tempo escolhido. `finish()` chama `addSession(minutes)` com a duração
selecionada, não com tempo efetivamente medido. `addSession` em
`src/lib/volta-store.tsx` insere diretamente `minutes` e `xp: SESSION_XP` em
`focus_sessions` pela sessão autenticada; para visitantes, grava o mesmo registro
no armazenamento local. A migração `0000_migration.sql` aceita inserções pelo
usuário autenticado com RLS de propriedade e só limita `minutes` a 1–180. Não há
início, pausa, retomada, fim ou identificador idempotente validados no servidor.
Inserções repetidas pelo mesmo usuário satisfazem a política atual.

O XP geral soma `focus_sessions.xp` e `mission_completions.xp` no cliente. A
conclusão de missões também insere `xp` fornecido pelo cliente. Esses dados
servem à progressão atual, mas não constituem uma fonte confiável de minutos ou
pontos para uma competição. A validação de identidade/RLS impede escrever como
outro usuário; não prova duração nem evita que alguém aumente a própria
pontuação. `todayKey()` usa o fuso do navegador, que também não pode decidir
sozinho a data de uma ofensiva compartilhada.

Por isso, conforme o requisito de interromper a pontuação competitiva quando
não há validação suficiente, **não habilitar ranking, liga, ofensiva nem
conversão retroativa de sessões antigas** até concluir o portão abaixo. Não
alterar o XP geral nem o fluxo atual de foco nesta etapa.

## Mecanismo proposto antes da Arena

1. Criar uma tentativa de foco autenticada no servidor, com UUID estável,
   `user_id` derivado da sessão autenticada, duração escolhida de 5/15/25/45
   minutos, estado (`running`, `paused`, `completed`, `expired`), tempos do
   servidor, segundos acumulados, geração de revisão e expiração. O cliente
   não envia minutos ou XP creditados.
2. Expor operações de iniciar, pausar, retomar e concluir por RPC/função
   autenticada. Cada transição deve validar dono, estado, revisão e relógio do
   servidor sob bloqueio transacional. A conclusão calcula os segundos
   efetivamente decorridos e credita apenas minutos inteiros elegíveis; nunca
   mais que a duração escolhida. Limitar tentativas concorrentes ativas por
   usuário e a duração máxima de uma tentativa. Acesso direto de clientes às
   tabelas de pontuação competitiva deve ser negado.
3. Criar um evento competitivo imutável por tentativa concluída, com chave
   única `(user_id, attempt_id, event_type)` e quantidade calculada no servidor.
   Repetir a conclusão devolve o mesmo resultado sem novo crédito. Eventos
   antigos chegam fora de ordem sem reescrever eventos já finalizados. Um teto
   diário configurável é aplicado dentro da mesma transação. O XP geral
   permanece separado; não usar `focus_sessions.xp` nem XP de missão como
   entrada do ranking.
4. Definir um único fuso de referência da temporada (proposta: UTC) e data de
   elegibilidade da ofensiva no servidor. Para sessões que atravessam a
   meia-noite, usar a data da conclusão; mudanças no fuso pessoal afetam só a
   apresentação. Tornar essa regra explícita na UI antes de lançar.
5. Testar em PostgreSQL efêmero inicializado pelas migrações versionadas:
   conclusão antes de iniciar, conclusão imediata, pausa longa, retomada,
   concorrência de duas conclusões, replay, troca de conta, limite diário,
   falha após gravação, virada de dia/semana e upgrade aditivo. Rejeitar
   tentativas de inserir/alterar eventos por `authenticated` ou `anon`.

O servidor pode verificar tempo decorrido entre ações, não atenção humana.
O desenho mitiga falsificação trivial e sessões indefinidas, mas ainda exige
política antifraude e limites de produto antes de competir publicamente.

## Modelo social após o portão

- `arena_profiles`: referência a `auth.users`, apelido público separado de
  `profiles.display_name`, código de convite aleatório e rotativo, participação
  e visibilidade em opt-in, data de saída. Índices para código e apelido; não
  publicar e-mail, identidade de pagamento ou histórico de foco.
- `arena_friend_requests` e `arena_friendships`: pares canônicos de IDs,
  estado e unicidade para impedir convites paralelos. Operações autenticadas
  aceitam/recusam/removem sob transação; bloqueios impedem novas solicitações.
  Buscar somente por código, com resposta indistinguível e limite de taxa.
- `arena_seasons`, `arena_groups`, `arena_participants` e
  `arena_competitive_events`: grupos de tamanho limitado, paginação por
  `(score DESC, tie_breaker, user_id)`, snapshot de encerramento e geração
  idempotente. Proposta de ligas: Bronze, Prata, Ouro, Ametista, Diamante.
  Parâmetros de tamanho e promoção/rebaixamento devem ser versionados por
  temporada antes da primeira classificação.
- `arena_eligible_days`: um dia elegível por usuário e data de referência,
  derivado dos eventos válidos. Ofensiva atual/melhor são calculadas a partir
  desses dias. Reprocessar não duplica dias nem pontos.

Aplicar RLS de menor privilégio a todas as tabelas; usar funções de servidor
para transições que exigem atomicidade. O usuário escolhe entrar na Arena;
contas existentes começam fora dela. Sair remove a exibição futura e revoga
convites; política de retenção/remoção dos dados sociais requer decisão
explícita antes de criar tabelas definitivas. Visitantes não participam de
rankings nem amizades. Não inferir consentimento da assinatura Premium.

## Sequência de implementação e aceite

1. Aprovar a semântica de tempo elegível, teto diário, fuso, opt-in e retenção.
2. Implementar e testar o registro de foco no servidor em PR isolado, mantendo
   o XP atual e a experiência de visitante. Migrar o timer com estados de erro
   e recuperação; não importar sessões históricas para competição.
3. Em outro PR, adicionar modelo social aditivo, autorização, convite,
   bloqueio, saída e testes PostgreSQL reais.
4. Só então implementar temporadas, ranking paginado, ofensivas e interface
   mobile-first, com testes de desempate, encerramento repetido, privacidade,
   teclado, contraste e movimento reduzido. Desafios 1x1 e salas ficam para V2.
5. Antes de liberar usuários: executar TypeScript, suíte completa, build,
   migrações 0–N e upgrade em banco efêmero, ensaios de concorrência e revisão
   independente de segurança/qualidade. Rollout começa desativado; rollback
   desliga participação e escrita competitiva sem apagar dados. Migração
   hospedada ou deploy exige autorização separada.

PR #10 de recuperação PAY-R1/E1 está aberto e não integra a `main` auditada;
este plano não altera pagamentos nem depende de ativar o checkout.

## Validação desta auditoria

Na árvore da `main` auditada: TypeScript e build passaram; a suíte local passou
com 98 testes e pulou 15 testes PostgreSQL. Não há binários `pg_ctl`/`initdb`
nem Docker disponível neste ambiente; portanto, não houve teste SQL real ou
aplicação de migração nesta etapa. `git diff --check` passou. A evidência do
bloqueio vem da leitura dos callsites e da política SQL versionada acima; não
foi enviado tráfego a serviços externos nem simulada uma sessão real.

# Arena backend — contrato e implantação controlada

Base de implementação: `e30ffce46f64afccbc7501498ebbb37ed383a4ab` (main em 26/10/2026). Esta branch não aplica SQL hospedado nem ativa uma temporada. A Arena depende da migration `0007_validated_focus.sql`: **somente** `focus_competitive_events`, emitidos por `manage_validated_focus`, alimentam minutos, pontos, duelos e recompensas. `focus_sessions.xp` e `mission_completions.xp` permanecem no produto, mas não contam na Arena.

## Banco e permissões

`0008_arena_backend.sql` adiciona membros opt-in, amizades/bloqueios, regras versionadas, temporadas, snapshots/auditoria de encerramento, duelos e inventário cosmético. Todas as novas tabelas têm RLS habilitado e privilégios de tabela revogados para `anon` e `authenticated`. RPCs `SECURITY DEFINER` usam `search_path=pg_catalog, public`, validam `auth.uid()` e só concedem execução ao papel adequado. `arena_activate_season` e `arena_close_season` são exclusivos de `service_role`; não há chamada do navegador para fechar uma temporada. Nenhum reward aceita uma declaração de conquista do navegador.

O journal recebido da `main` repetia a tag `0007_validated_focus` nos índices 6 e 7. Esta branch conserva `0007` no índice 6 e usa o índice 7 para `0008_arena_backend`, com snapshot de metadados no padrão SQL manual existente. **Antes de aplicar em qualquer ambiente**, confirmar o histórico efetivamente aplicado no banco e reconciliar outras migrations que possam ter entrado na main. Não reaplicar o journal cegamente; a migração não foi testada em serviço remoto.

## Contratos para Cursor

Os tipos completos estão em `src/lib/arena-contracts.ts`, e as funções TanStack Start autenticadas em `src/lib/arena.functions.ts`. Todas usam POST e `requireSupabaseAuth`; usuários visitantes precisam receber uma opção de entrada/cadastro no frontend. O retorno é `ArenaResult<T>`: `{ok:true,value}` ou `{ok:false,code,message}`. Erros possíveis: `UNAVAILABLE`, `INVALID_INPUT`, `CONFLICT`, `RATE_LIMIT`. Erros de autenticação são lançados pelo middleware. Não exibir conteúdo privado da Arena durante SSR de visitante.

| Operação | Entrada | Saída / vazio |
| --- | --- | --- |
| `getArenaOverview` | nenhuma | membro ou `null`, minutos da semana, solicitações pendentes, temporada ou `null` |
| `setArenaMember` | handle 3–20 caracteres `a-z0-9_`, flags de descoberta, ranking e duelos | membro opt-in; handle único |
| `getArenaLeaderboard` | scope `global/friends/league`, segunda-feira UTC opcional, liga opcional, limit 1–50, offset 0–1000 | linhas ordenadas, `rows: []` se vazio |
| `getArenaSeasonLeaderboard` | seasonId, liga, limit, offset | histórico fechado, `rows: []` se vazio |
| `getArenaLeagues` | nenhuma | cinco ligas, de Bronze a Mestre |
| `getArenaSeason` | seasonId opcional | configuração aprovada e resultado próprio; ambos podem ser `null` |
| `getArenaFriends`, `searchArenaUsers` | nenhuma / prefixo exato de 3–20 caracteres | amigos/solicitações ou até dez resultados opt-in; arrays vazios |
| `sendFriendRequest`, `respondFriendRequest`, `removeArenaFriend` | userId; decisão `accept/decline` quando aplicável | estado da relação |
| `blockArenaUser`, `unblockArenaUser` | userId | estado do bloqueio |
| `getArenaDuels` | nenhuma | até 50 duelos próprios ou `[]` |
| `createArenaDuel` | opponentId, meta de 5–240 minutos, duração 1–168 horas | convite |
| `respondArenaDuel`, `cancelArenaDuel`, `finishArenaDuel` | duelId; decisão quando aplicável | duelo atualizado ou snapshot final |
| `getArenaRewards` | nenhuma | inventário cosmético, possivelmente `[]`; concessão idempotente pelo servidor |

Ranking semanal usa segunda-feira UTC e pontuação de um ponto por minuto validado. Desempate: minutos, depois UUID estável. A liga exibida em ranking semanal é a classificação do membro; ranking histórico de temporada usa o snapshot imutável. Apenas membros com `ranked_visible=true` aparecem para outros usuários; o próprio usuário sempre enxerga sua linha. Bloqueios eliminam a visibilidade mútua. A busca exige prefixo exato e retorna no máximo dez handles descobríveis, nunca email.

Solicitações de amizade e convites de duelo têm limite de dez criações por remetente a cada 24 horas. Repetir uma solicitação pendente retorna o mesmo estado. O destinatário é o único que pode aceitar ou recusar. Um bloqueio remove a amizade e cancela duelos pendentes/ativos entre o par. Apenas um duelo pode estar ativo por usuário, com travas transacionais em ordem estável. Convites expiram após 48 horas. O placar de duelo considera somente tentativas validadas iniciadas depois da aceitação e concluídas até o fim; minutos são limitados pela meta e o empate não escolhe vencedor. A finalização grava snapshot uma vez; repetição devolve o mesmo resultado. É necessário chamar `finishArenaDuel` depois do prazo (por participante ou por rotina controlada) para materializar o histórico/reward; não existe cron nesta branch.

## Temporadas e parâmetros **propostos**, ainda não aprovados

Nenhuma regra ou temporada é criada por padrão. Uma configuração sugerida para revisão do proprietário: temporada de quatro semanas UTC, 1 ponto por minuto competitivo, promoção dos três primeiros de cada liga com pelo menos 100 pontos, rebaixamento dos três últimos, exceto Bronze. A tabela `arena_rules` guarda `version`, multiplicador, contagens e mínimo; versões publicadas não podem ser editadas. Valores e calendário só devem ser inseridos após decisão de produto, acompanhados de descrição legível. Uma temporada agendada usa uma versão fixa. A ativação e o encerramento requerem uma operação administrativa aprovada, com `service_role`, após os horários configurados. O encerramento serializa por temporada, cria um resultado por participante, atualiza a liga, registra contagem e digest e pode ser repetido sem duplicar efeitos. Participantes inscritos depois do início contam apenas eventos após a inscrição.

As quatro recompensas iniciais são cosméticas: primeiro foco validado, sete dias distintos de foco validado, primeira vitória em duelo e primeira promoção de liga. A fonte é registrada em `source_id` e a restrição `(user_id,reward_code)` impede duplicação. O inventário é atualizado quando `getArenaRewards` é chamado, sem conceder XP geral ou Premium.

## Ordem de implantação futura

1. Revisar decisões de produto, privacidade, calendário de temporada, moderação e retenção de dados.
2. Conferir o histórico de migrations e aplicar `0008` **somente após autorização separada**, primeiro em ambiente isolado e com backup/plano de reversão.
3. Validar privilégios, RLS, RPCs, isolamento entre contas e concorrência no alvo aprovado com dados sintéticos.
4. Criar versão de regra e temporada agendada somente após aprovação dos parâmetros; ativar no momento adequado por operação administrativa auditada.
5. Integrar frontend do Cursor pelos contratos, mantendo visitante fora das chamadas autenticadas. Testar fluxos reais de duas contas sintéticas e diferentes larguras de tela antes de qualquer publicação.

Rollback de código: voltar a aplicação à revisão anterior e manter as tabelas aditivas. Reversão de banco exige análise separada de dados criados, snapshot e autorização; não executar `DROP` automático. Nenhuma cobrança, Premium, Stripe ou serviço de produção participa da Arena.

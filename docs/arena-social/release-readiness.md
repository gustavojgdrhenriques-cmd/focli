# Arena — preparação operacional antes de publicação

Este documento prepara decisões futuras; **não autoriza aplicação em banco hospedado, agendamento, merge ou deploy**. A migration `0008_arena_backend.sql` ainda pertence ao PR #28. O teste local aplica arquivos SQL em ordem, mas não reproduz o histórico de migrations de um projeto hospedado.

## 1. Reconciliar o histórico de migrations

Na `main` de referência (`e30ffce`), o journal tem `0007_validated_focus` nos índices 6 e 7; o índice 7 usa um timestamp posterior (`1793021172123`). O PR #28 corrige a segunda tag para `0008_arena_backend`, mantendo esse timestamp. O migrador PostgreSQL do Drizzle instalado no projeto lê as tags para localizar os arquivos, mas decide o que executar comparando **somente** o `created_at` mais recente em `drizzle.__drizzle_migrations` com o timestamp de cada entrada. Ele não reconcilia automaticamente hashes antigos nem detecta que a tag mudou.

Procedimento para um operador autorizado, em ambiente identificado pelo ID do projeto e fora desta auditoria:

1. Confirmar projeto, banco, branch, commit exato e ferramenta que historicamente aplicou o SQL. Registrar janela, responsáveis e plano de retorno. Não usar URL ou credenciais recebidas por chat.
2. Antes de qualquer escrita, criar snapshot/PITR ou backup lógico do banco e verificar que é possível restaurá-lo em **outro** projeto descartável. Registrar identificador, horário e retenção do backup sem expor seu conteúdo.
3. Com acesso **somente de leitura**, consultar os metadados abaixo. Se a tabela de histórico não existir, registrar esse fato; não criá-la nesta etapa. Comparar cada hash com o SHA-256 dos arquivos versionados e verificar objetos realmente existentes. Conferir também migrations de branches independentes, inclusive eventual `0006` de pagamentos, antes de definir ordem final.

```sql
select to_regclass('drizzle.__drizzle_migrations') as drizzle_history;
-- Executar a segunda consulta somente se a tabela acima existir.
select id, hash, created_at
  from drizzle.__drizzle_migrations order by created_at, id;
select to_regclass('public.validated_focus_attempts') as focus_table,
       to_regclass('public.arena_duels') as arena_duels,
       to_regprocedure('public.manage_validated_focus(text,uuid,integer,integer)') as focus_rpc,
       to_regprocedure('public.arena_duel(text,uuid,uuid,integer,integer)') as arena_rpc;
```

4. Se o último timestamp corresponder ao índice 6 e os objetos `0007` coincidirem com o código, `0008` pode ser candidata à aplicação **após autorização própria e ensaio de restauração**. Se o timestamp do índice 7 já estiver registrado, o Drizzle tenderá a pular `0008`: **parar** e investigar o SQL e o hash que foram realmente aplicados. Se houver objetos Arena sem histórico, histórico sem objetos, hash divergente, migration `0006` adicional ou qualquer timestamp desconhecido, **parar** e preparar uma reconciliação versionada específica para o estado constatado. Não alterar ou apagar linhas do journal nem reaplicar `0007`/`0008` às cegas.
5. Após eventual aplicação autorizada, conferir histórico, RLS, privilégios e assinaturas das RPCs, rodar testes com contas sintéticas no alvo isolado e registrar os resultados. Nenhum passo desta lista foi executado em banco hospedado nesta fase.

Reversão: desativar primeiro eventual agendamento e voltar o código à revisão anterior sem apagar as tabelas aditivas. Uma restauração de banco pode descartar dados posteriores ao backup; exige decisão administrativa separada e ensaio prévio. Não executar `DROP` automático ou editar `drizzle.__drizzle_migrations` como forma de rollback.

## 2. Finalização de duelos

`arena_duel('list')` apura um duelo ativo vencido da própria conta ao abrir a lista. `arena_internal.finish_due_duel(uuid)` concentra cálculo, trava participantes e linha em ordem estável e grava um único snapshot. A função interna não tem uso/execução concedidos ao navegador. `arena_finalize_due_duels(p_limit)` é restrita a `service_role`, aceita lotes de 1 a 100 e também expira convites com mais de 48 horas. Nenhum cron é criado na migration. O retorno `examinedActive` contabiliza duelos examinados, inclusive os já concluídos por outra execução; não é contagem de novas vitórias. Repetições retornam o snapshot preservado. `arena_reward_grants` tem chave única `(user_id,reward_code)` e as concessões usam `ON CONFLICT DO NOTHING`.

Para garantir que duelos vencidos sem visitas sejam concluídos em prazo previsível, o proprietário precisará aprovar um agendamento. [Supabase Cron](https://supabase.com/docs/guides/cron) é uma opção após verificar disponibilidade, papel executor, limite de duração e monitoramento no projeto **isolado**. A política Ascensão pede apuração a cada cinco minutos; proposta: um job a cada cinco minutos chamando `select public.arena_finalize_due_duels(100)`, com alerta para falhas e backlog crescente. Registrar nome/ID do job e consultar os resultados. Configurar, ativar, pausar ou remover esse job são operações futuras que exigem autorização; sem ele, a apuração ocorre na próxima consulta de um participante e não há garantia temporal para duelos abandonados.

## 3. Temporadas

O catálogo de ligas é Bronze, Prata, Ouro, Diamante e Mestre. Nenhuma regra ou temporada ativa é criada automaticamente. A política Ascensão exige janela UTC de 14 dias, um ponto por minuto validado, mínimo de 300 pontos para promoção e faixas por tamanho da liga descritas no [contrato](backend-contract.md). Antes de configurar uma temporada, aprovar datas oficiais e verificar que a versão de regras e todas as faixas foram cadastradas sem lacunas ou sobreposições.

Fluxo administrativo futuro: registrar uma versão imutável em `arena_rules`; criar `arena_seasons` como `scheduled` com `starts_at`, `ends_at` e `rule_version`; revisar limites e ausência de sobreposição; no início autorizado chamar `arena_activate_season(id)`; depois do fim chamar `arena_close_season(id)` e conferir `arena_season_results` e `arena_season_close_audit` (participantes, versão, digest). Repetir a chamada de encerramento deve devolver o resultado registrado sem recalcular movimentos. As RPCs de ativação e encerramento aceitam somente `service_role`; a chave de serviço jamais deve ir ao navegador. Não há tela administrativa ou agendamento de temporada neste PR. Qualquer automação posterior precisa de autorização, observabilidade e ensaio de falha/retry.

## 4. Teste autenticado completo ainda necessário

Criar infraestrutura **nova e descartável**, sem reutilizar o projeto antigo de homologação: deployment protegido para testadores autorizados, banco/Supabase/Auth separados, variáveis específicas do Preview, contas sintéticas, OAuth de teste se necessário, Stripe em modo teste ou checkout desligado, webhooks sem destinos de produção e AdSense desativado para o ensaio. Comprovar por identificação de projetos e configuração (sem imprimir segredos) que nenhum serviço de escrita aponta para produção. Executar cadastro/login, duas contas e duas abas, adesão e privacidade, busca/amizade/bloqueio, duelos e ranking, foco validado e recompensas, expiração/apuração, responsividade e acessibilidade. Limpar somente dados sintéticos no ambiente descartável.

Este PR **não** cria infraestrutura, não executa testes autenticados externos e não configura agendamentos. A Arena completa permanece bloqueada para publicação enquanto o histórico de migrations e o isolamento dos serviços não forem comprovados e o calendário, a ativação da temporada e o agendamento de duelos não forem autorizados.

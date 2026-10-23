# Foco validado no servidor — Arena fase 2

Esta fase cria uma fonte separada de tempo e XP **competitivos**. Ela não ativa a Arena, rankings nem ofensivas. O XP geral, as missões, as conquistas e o modo visitante continuam usando as regras existentes; `focus_sessions.xp` e `mission_completions.xp` não entram na pontuação competitiva e os históricos antigos não são importados.

## Fluxo e dados

O timer chama a RPC autenticada `manage_validated_focus` para iniciar, consultar, pausar, retomar, cancelar e concluir uma tentativa. O navegador envia a ação, o identificador/revisão da tentativa e, ao iniciar, uma das durações disponíveis (5, 15, 25 ou 45 minutos). Não envia usuário, XP ou horário oficial. O PostgreSQL usa `auth.uid()` e `clock_timestamp()` para determinar identidade, tempo corrido e data UTC.

`validated_focus_attempts` guarda uma tentativa por usuário em estado ativo (`running` ou `paused`), com duração selecionada, tempo acumulado, início do intervalo em execução, revisão e expiração após três horas. Uma pausa soma apenas o intervalo em execução; retomar inicia novo intervalo. A conclusão limita o total à duração escolhida e credita apenas minutos inteiros. O evento imutável em `focus_competitive_events` tem unicidade por tentativa/tipo e XP gerado pelo banco, igual aos minutos elegíveis. Eventos de zero minuto documentam conclusões antecipadas sem dar XP. `validated_focus_config` inicia com teto diário de 240 minutos por usuário. A data competitiva é a data **UTC da conclusão**, inclusive para sessões que atravessam meia-noite ou virada semanal.

A RPC executa cada transição em uma transação e usa bloqueio consultivo por usuário, além de bloqueio da tentativa, para serializar conclusões e o cálculo do teto. Repetir a conclusão retorna o mesmo evento; requisições simultâneas geram um único evento. Revisões desatualizadas são rejeitadas nas mudanças de estado. Somente usuários autenticados podem executar a RPC, e ela verifica a propriedade da tentativa. RLS permite ao usuário ler apenas suas tentativas e eventos; gravações diretas do cliente são revogadas. A função `SECURITY DEFINER` fixa `search_path` e concede execução apenas ao papel `authenticated`.

O contador visível é local para responder imediatamente, mas a pontuação competitiva vem somente do evento retornado pelo servidor. Em erro ou desconexão, o timer comum continua sem inventar XP competitivo. A interface oferece sincronização para recuperar a tentativa ou o resultado após uma resposta perdida. Uma sessão local iniciada sem confirmação do servidor não pode ser anexada retroativamente a uma tentativa incerta: a sincronização cancela essa tentativa antes de permitir um novo início competitivo. Visitantes permanecem inteiramente locais. A interface da Arena e a leitura agregada dos eventos ficam para fase posterior.

Uma aba que apenas recuperou uma tentativa ativa pode concluir o evento competitivo, mas não registra automaticamente outra sessão de XP geral quando seu contador chega a zero. Isso evita que duas abas gerem duas sessões legadas pelo mesmo foco. A conclusão manual continua disponível; o ledger competitivo segue idempotente.

## Implantação e compatibilidade

Aplicar `0007_validated_focus.sql` somente no processo de implantação autorizado, antes de expor o timer novo. Esta branch não aplica migração hospedada. A numeração 0007 evita colisão com a migração 0006 do PR de pagamentos ainda separado; ao integrar ambas as branches, reconciliar a ordem do journal de migrações sem alterar o conteúdo financeiro. A migração é aditiva. Não remove nem altera sessões, missões, assinaturas ou Premium. Para interromper o recurso, reverter a versão do aplicativo preserva o ledger criado; remoção de tabelas exigiria plano separado e autorização.

O modelo valida tempo decorrido no servidor e elimina créditos instantâneos e duplicados. Ele **não comprova atenção humana**: um usuário pode deixar uma tentativa em execução até completar a duração. Rankings públicos devem passar por uma revisão adicional de abuso e observabilidade antes de consumir estes eventos. Tentativas abandonadas expiram após três horas; a expiração não cria evento. O XP geral legado continua sujeito às regras anteriores e não deve ser apresentado como métrica antifraude.

## Verificação local

`scripts/test-validated-focus-isolated.ps1` inicializa um cluster PostgreSQL temporário limitado a `127.0.0.1`, aplica as migrações de uma instalação nova, testa uma atualização com dados legados e executa os testes de banco. O script exige o caminho explícito dos binários PostgreSQL, verifica a identidade do cluster e remove somente sua pasta temporária verificada. Exemplo:

```powershell
& scripts/test-validated-focus-isolated.ps1 -PostgresBin 'C:\caminho\para\pgsql\bin' -Port 55441
```

As verificações incluem 27 casos PostgreSQL para duração inválida, autenticação, isolamento entre contas, escritas diretas negadas, tempo efetivo, pausa, retomada, revisões, cancelamento, conclusão repetida, concorrência, limite diário, UTC, expiração, recuperação e preservação de XP/missões legados. Três testes unitários cobrem o contador visual; a suíte existente cobre o armazenamento local de visitantes. Nenhum teste usa credenciais ou gateway de produção.

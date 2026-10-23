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

As verificações incluem 31 casos PostgreSQL para duração inválida, autenticação, isolamento entre contas, escritas diretas negadas, tempo efetivo, pausa, retomada, revisões, cancelamento, conclusão repetida, concorrência, limite diário, UTC, expiração, recuperação e preservação de XP/missões legados. Quatro testes unitários cobrem o contador visual, inclusive o limite exato do minuto; a suíte existente cobre o armazenamento local de visitantes. Nenhum teste usa credenciais ou gateway de produção.

## Auditoria de validação — Arena fase 3

Referências verificadas em 23/10/2026: `main` `cd3d4fabf6197854751e24586f6361fa1bf2b1cb`, PR #10 de pagamentos `29245533951d2f51ff00942e3ad3c5cdc642231d` e PR #14 antes desta rodada `7499e688a456235aa9e48c51ac600e7daeaf7f8d`. O PR #10 permanece separado; nenhum arquivo financeiro foi alterado aqui.

### Revisão de segurança e antifraude

As operações de usuário comum foram repetidas com `SET LOCAL ROLE authenticated` e duas identidades sintéticas no PostgreSQL temporário. Os testes verificam que `anon` não executa a RPC, que `authenticated` não insere, edita nem apaga eventos, que RLS oculta tentativas da outra conta e que transições por identificador de outra pessoa são rejeitadas. As funções qualificam tabelas e `auth.uid()`, fixam `search_path`, validam parâmetros e serializam por usuário antes de bloquear a tentativa. O crédito de 240 minutos foi exercitado com seis sessões de 45 minutos: `45 + 45 + 45 + 45 + 45 + 15`.

O cliente não escolhe a identidade, o horário ou o XP do evento. Alterar o relógio ou o contador no navegador pode afetar a apresentação e o momento em que o usuário pede conclusão, mas não o cálculo oficial. Repetição, clique duplo, chamadas concorrentes e resposta perdida retornam o mesmo evento. Abandono ou expiração não criam evento. A validação de tempo ainda não prova atenção humana; deixar o timer em execução é um risco de abuso para a Arena, que deve ser tratado por política de produto e observabilidade antes de rankings públicos, sem monitoramento invasivo.

### Compatibilidade das migrações

O teste reproduzível `scripts/test-focus-payment-compatibility.mjs` recebe um SHA fixo da migração `0006` e cria quatro bancos locais separados: **A**, main → Arena; **B**, main → pagamentos → Arena; **C**, instalação limpa com todas as migrações; **D**, base com sessões, missões e reserva de checkout sintéticas → ambas as migrações. Em todos, as tabelas/funções necessárias existem, os dados legados permanecem, nenhuma sessão antiga vira evento competitivo e as três colunas de intenção financeira persistem onde `0006` se aplica. O script também constrói e valida a proposta de journal combinado sem tags repetidas: `0006_checkout_provider_intent` no índice 6 e `0007_validated_focus` no índice 7.

Como o PR #10 ainda não está na `main`, o journal desta branch registra `0007` no índice 6 para sua instalação isolada atual. Há conflito Git esperado se `0006` for integrada primeiro. A sequência recomendada é integrar `0006`, atualizar a base do PR #14 sem reescrever histórico, resolver o journal para os índices 6/7 e repetir os testes A–D, TypeScript e build. Não adicionar ao journal uma migração cujo arquivo SQL ainda não está na branch.

### Integração de interface e limites de evidência

Sete testes de componente com identidade fictícia exercitam iniciar, pausar, retomar, concluir, recuperar, reutilizar uma tentativa de outra aba, modo visitante, interrupção de rede e sincronizar resultado concluído. A RPC do componente é simulada; os testes PostgreSQL exercitam a função real de forma independente. O contador só conclui quando o prazo chega de fato, evitando pedir crédito alguns milissegundos antes do minuto completo. No navegador local com URL/chave **sintéticas**, foi observado o fluxo visitante em desktop: iniciar → pausar → concluir, com progresso local e mensagem de que não há XP competitivo. O resultado visual exibiu o modal de XP geral. Nenhum login real foi usado. O console desse navegador exibiu um aviso de hidratação em scripts globais de analytics/AdSense já presentes na `main`; o fluxo do timer continuou funcional e nenhum arquivo de analytics foi alterado.

**E2E autenticado em navegador não executado.** O ambiente inspecionado dispõe de PostgreSQL 17.11, mas não de Supabase local, PostgREST/GoTrue nem Docker. Por isso não há evidência de autenticação real no navegador, nem screenshots autenticados dos fluxos A–E. A captura do fluxo visitante foi inspecionada na execução, mas não exportada para o repositório. O navegador local foi conferido em viewport desktop; mobile/tela estreita e navegação por teclado completa não foram validados visualmente. Os controles são botões nativos com nomes acessíveis e o progresso circular agora respeita `prefers-reduced-motion`, mas essas observações não substituem o teste manual responsivo.

Na rodada final local, o cluster PostgreSQL isolado aprovou 31/31 testes direcionados e os quatro cenários de migração A–D; a suíte completa terminou com 155/155 testes e zero pulados. TypeScript, lint dos arquivos alterados, sintaxe do script de compatibilidade, build e `git diff --check` também passaram. Esses resultados não substituem o E2E autenticado pendente.

### Liberação futura

Antes de liberar a Arena V1: (1) obter ambiente Supabase local ou equivalente com JWT validado e PostgreSQL temporário; (2) executar e registrar screenshots/logs dos seis fluxos de navegador A–F, inclusive duas contas e duas abas; (3) integrar `0006` antes de resolver o journal `0007`, se o PR #10 for aprovado; (4) repetir o conjunto de migrações e a suíte completa no head final; (5) revisar limites de abuso e mensagens de erro; (6) autorizar separadamente a implantação. Para rollback da aplicação, voltar a versão do timer enquanto se preserva o ledger competitivo; não apagar eventos nem tabelas automaticamente. Uma migração reversa exigiria revisão e autorização próprias.

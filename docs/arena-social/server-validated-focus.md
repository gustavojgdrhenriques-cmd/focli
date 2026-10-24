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

Na fase 3, o E2E autenticado ainda não tinha sido executado. A fase 4 abaixo registra a execução posterior com Supabase local nativo, duas contas sintéticas e navegador real. O teste anterior de visitante permaneceu válido.

Na rodada final local, o cluster PostgreSQL isolado aprovou 31/31 testes direcionados e os quatro cenários de migração A–D; a suíte completa terminou com 155/155 testes e zero pulados. TypeScript, lint dos arquivos alterados, sintaxe do script de compatibilidade, build e `git diff --check` também passaram. Esses resultados não substituem o E2E autenticado pendente.

### Liberação futura

Antes de liberar a Arena V1: (1) se o PR #10 for aprovado, integrar `0006`, atualizar esta branch e reconciliar o journal `0007`; (2) repetir migrações e testes no head de integração final; (3) revisar limites de abuso e observabilidade antes de rankings públicos; (4) autorizar separadamente a implantação. Para rollback da aplicação, voltar a versão do timer enquanto se preserva o ledger competitivo; não apagar eventos nem tabelas automaticamente. Uma migração reversa exigiria revisão e autorização próprias.

## Validação de fase 4 — Auth real, navegador e mobile

Execução local em 23/10/2026, com `main` `cd3d4fabf6197854751e24586f6361fa1bf2b1cb`, PR #10 `29245533951d2f51ff00942e3ad3c5cdc642231d` e PR #14 inicialmente em `391309a9174402a8c54f109351fcf4530f1845e4`. Essas três referências continuavam iguais na preparação. O PR #10 não foi integrado nem editado.

### Ambiente e reprodução

O stack [Supabase nativo documentado oficialmente](https://supabase.com/docs/guides/local-development/docker-and-native-runtimes) foi executado no Ubuntu 26.04 dentro do WSL2, pela CLI 2.122.0, em pasta temporária com `SUPABASE_HOME` próprio. `[experimental] stack = true`, `supabase start --runtime native --preparation on-demand` e exclusão dos serviços que o teste não usa forneceram PostgreSQL 17.11, GoTrue e PostgREST em `127.0.0.1:54322` e `127.0.0.1:54321`. A versão padrão da CLI falhou ao baixar vários artefatos; a preparação sob demanda com apenas os serviços necessários funcionou. Não houve Docker, serviço hospedado ou chave produtiva.

As migrações `0000` a `0005` e `0007` foram aplicadas apenas ao banco desse stack após conferir host, porta e nome `postgres`. O aplicativo local usou a URL e as chaves **geradas pelo stack de desenvolvimento**, sem registrá-las em arquivos versionados. O script `scripts/test-validated-focus-browser.mjs` cria duas contas sintéticas por meio do formulário real, testa os cinco cenários com Playwright e Chrome e rejeita URLs não locais. Para reproduzir, copie esse script para uma pasta temporária com `playwright-core` instalado sem scripts de instalação, configure `CHROME_PATH` e as URLs locais se diferirem dos padrões, aponte o aplicativo exclusivamente ao stack local e execute o script com `node`. Ele espera cerca de um minuto de relógio real para conferir o primeiro XP competitivo. O relatório JSON versionado contém apenas e-mails e IDs sintéticos; não contém JWT, senha nem chaves.

Exemplo do passo de navegador em PowerShell, **depois** de iniciar a CLI local, aplicar as migrações e subir o aplicativo com `VITE_SUPABASE_URL`, `SUPABASE_URL` e as chaves locais retornadas por `supabase status --env`:

```powershell
$e2eDir = Join-Path $env:TEMP 'focli-arena-e2e'
New-Item -ItemType Directory -Force -Path $e2eDir | Out-Null
npm install --prefix $e2eDir --ignore-scripts --no-save playwright-core@1.64.1
Copy-Item scripts/test-validated-focus-browser.mjs (Join-Path $e2eDir 'run.mjs')
$env:CHROME_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$env:TEST_OUT = Join-Path $e2eDir 'evidence'
node (Join-Path $e2eDir 'run.mjs')
```

O script usa por padrão aplicativo `http://127.0.0.1:4174` e Supabase `http://127.0.0.1:54321`; `FOCLI_E2E_BASE_URL` e `FOCLI_E2E_SUPABASE_URL` permitem apenas outros endereços locais. Não use as chaves de ambiente hospedado. O relatório deve ser conferido com uma consulta direta ao banco temporário antes de descartar o stack.

### Resultados autenticados

| Cenário | Evidência observada no navegador e no banco local | Resultado |
| --- | --- | --- |
| A: iniciar, pausar, retomar, concluir | Auth local aceitou o cadastro; RPCs reais retornaram os estados esperados. Após mais de 60 segundos efetivos, o evento trouxe 1 XP competitivo e o modal preservou o XP geral. | Passou |
| Duas abas da conta A | A segunda aba recuperou o mesmo ID; após conclusão na primeira, sincronizou o evento sem criar outra sessão geral. | Passou |
| Contas A e B | Tentativas distintas. Leitura do ID de A com JWT de B retornou `attempt: null` e `event: null`; tentativa de pausa por B retornou HTTP 403, código `42501`. | Passou |
| Conclusão imediata | O evento da conta B registrou 0 minuto e 0 XP competitivo. | Passou |
| Reconexão | Uma pausa teve a chamada real de rede interrompida; ao reconectar, `get` recuperou a tentativa `running` do servidor, sem criar evento ou crédito duplicado. | Passou |

Na rodada final, a consulta direta ao PostgreSQL local mostrou A com **2 sessões gerais, 2 eventos competitivos e soma de 1 XP competitivo**; B com **1 sessão geral, 1 evento competitivo e soma de 0 XP competitivo**. A terceira tentativa de A continuou ativa após a reconexão, como esperado. [Relatório de RPCs e cenários](evidence/phase4-authenticated-report.json) e capturas [conclusão autenticada](evidence/phase4-auth-a-completed.png), [sincronização de duas abas](evidence/phase4-auth-two-tabs-synced.png) e [reconexão](evidence/phase4-auth-reconnected.png).

### Mobile, teclado e acessibilidade

Playwright/Chrome real mediu 320, 375, 390 e 768 px nos estados inicial, ativo, pausado e concluído de visitante: **16/16 estados sem overflow horizontal**. As capturas pausadas estão em [320](evidence/phase4-320-paused.png), [375](evidence/phase4-375-paused.png), [390](evidence/phase4-390-paused.png) e [768 px](evidence/phase4-768-paused.png); há também a [conclusão a 390 px](evidence/phase4-390-completed.png). São capturas de página inteira; a posição da barra fixa nelas reflete o scroll no momento da captura. O fluxo autenticado e a reconexão também foram observados a 390 px. As larguras de 320/375/768 não foram repetidas com conta autenticada, de modo que seus estados de erro e carregamento não têm captura própria.

A navegação por Tab e Enter alcançou e operou iniciar, pausar, continuar e concluir; os botões mostraram outline visível. Após a correção, o modal recebe foco, mantém o ciclo de Tab em seus controles, fecha com Escape e devolve o foco ao botão de conclusão. A pausa imediata de visitante agora mostra “Continuar”. O aviso competitivo usa `role="status"`. Com `prefers-reduced-motion`, a transição do anel é desligada. O axe-core 4.14.0 no estado concluído a 390 px passou nas regras WCAG 2 A/AA e 2.1 A/AA selecionadas, com **0 violações** e 1 item inconclusivo; antes da correção, apontou contraste de 3,45:1 na frase em itálico. A cor foi ajustada para o token primário existente. O item inconclusivo exige avaliação humana, não deve ser contado como aprovação automática.

### Hidratação, migrações e verificações finais

Na mesma versão local de Vite, a página inicial da `main` e a do PR #14 reproduziram, cada uma, **um aviso de hidratação e um aviso sobre `data-tsd-source` no AdSense**. `src/routes/__root.tsx` não difere da `main`; não há evidência de que o timer introduziu o aviso. A hidratação regenerou a árvore do cliente, mas cadastro, timer e RPCs funcionaram no teste. Investigar os scripts globais em PR separado, sem removê-los às cegas.

O banco isolado de verificação aprovou novamente instalação limpa, upgrade com dados legados, compatibilidade A–D com a `0006` do PR #10 e journal combinado proposto (`0006` índice 6, `0007` índice 7). Foram **31/31 testes PostgreSQL direcionados e 156/156 na suíte completa, zero pulados**. TypeScript, lint dos arquivos alterados, build e `git diff --check` passaram. A primeira repetição do banco e build foi interrompida por falta de espaço em C:; a execução foi repetida integralmente usando uma pasta temporária em E: e passou. Nenhum teste reprovado foi omitido da contagem final.

A migração `0007` continua no índice 6 do journal desta branch porque a `0006` ainda não entrou na `main`. Caso o PR #10 seja integrado antes, atualizar a base, reconciliar o journal sem reescrever histórico e repetir os testes no head final. O stack local não prova comportamento no ambiente hospedado nem autorização para deploy. A Arena pública segue condicionada à revisão de abuso, pois duração validada não equivale a atenção humana.

### Acompanhamento após o merge do PR #14

O PR #14 foi integrado externamente durante esta validação. O presente acompanhamento parte da `main` `12c0882d108b5094e88582bd8c8689a964cf2d2d` e contém somente os ajustes de teclado, foco do modal, contraste, rótulo de pausa visitante, declaração de tipo da RPC e evidências de fase 4. A `main` atual removeu a declaração `manage_validated_focus` de `src/integrations/supabase/types.ts` embora a função e seu uso continuem presentes; a declaração foi restaurada com a assinatura já utilizada pelo PR #14. Não houve mudança de SQL ou regra de XP.

Na base atual, o TypeScript ainda aponta erros em `src/lib/mcp/tools/get-progress.ts`, `src/lib/mcp/tools/list-focus-sessions.ts` e `src/routes/[.]lovable.oauth.consent.tsx`. A mesma execução em um worktree limpo da `main` reproduziu esses erros, além da declaração de RPC faltante corrigida neste acompanhamento. O ambiente de validação usa `zod` 3.25.76 do checkout compartilhado, enquanto a dependência MCP 3.3.0 foi instalada em pasta temporária; a incompatibilidade exata do MCP ainda requer análise na sua própria frente. Esses erros não foram mascarados nem corrigidos fora do escopo da Arena. O build da branch e da `main` limpa falhou de modo idêntico no plugin MCP 3.3.0 em Windows: a comparação de `routesDir` usa uma raiz com barras `/` e um caminho de rotas com barras `\`. Não se alterou o plugin ou a configuração do produto nesta branch.

No novo head, o PostgreSQL temporário aprovou novamente instalação limpa, atualização legada, cenários A–D com a migração `0006` do PR #10 e o journal combinado; **31/31 testes de banco e 156/156 testes da suíte completa passaram, zero pulados**. Os oito testes de componente do timer passaram. `git diff --check` passou. O novo script E2E passou no ESLint completo; nos quatro arquivos de código tocados, o lint completo apontou 407 diferenças de Prettier no estilo herdado (inclusive no arquivo gerado de tipos), enquanto todas as outras regras do ESLint passaram. TypeScript, build e lint completo continuam registrados como **falhas**, não como aprovações. O navegador autenticado e as capturas foram obtidos antes da atualização para esta `main`; não foram repetidos no novo head por causa da falha de configuração do build/dev MCP. Isso impede recomendar merge deste acompanhamento até corrigir a integração MCP em uma frente separada e repetir build, TypeScript e o E2E no head final.

**Atualização posterior:** a [validação da fase 5](phase5-validation.md) registra o reparo MCP no PR #16 e as novas verificações executadas na combinação temporária. Os resultados acima permanecem como histórico da fase 4, não como estado atual dos PRs.

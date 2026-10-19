# E1 — documentos Premium durante revalidações concorrentes

Validação: 19/10/2026. Base original verificada:
`ae065549296cd5d080d05875532dd2e2e70077c2`.
PR [#5](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/pull/5),
branch exclusiva `codex/focli-premium-document-refresh`.
HEAD inicial revisado: `70a0fd6c1ba2b4ea205884b5d89b10085c54ab7f`.

Na reconferência final, o PR #5 já estava mesclado externamente em
`c9cf55d51af8ce878a5353fd9c35dc71f90a41e0`, e a main havia avançado para
`13fe52ac5a2c586f20a4e821d8c329e607dc556d`. Os três arquivos E1 permaneciam
idênticos ao HEAD original do PR #5; o problema adicional continua nessa main.
A correção foi mantida na mesma branch, para PR complementar em rascunho.
Esta sessão não realizou merge, rebase ou alteração da main.
Complemento publicado: [PR #6](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/pull/6).

Código, testes, documentação e atualização do PR em rascunho foram autorizados
somente para E1. Sem merge, deploy, migrações, operações financeiras ou configuração
de produção. AGENTS, Lovable, perfis, licenças, dependências e lockfile preservados.

## Causa e comportamento final

Na base original `ae065549`, revalidar Premium invalidava uma leitura pendente sem reiniciá-la em
true→true. A primeira versão do PR resolveu isso com `premiumDocumentRevision`,
mas cada confirmação ativa iniciava outra leitura. Uma consulta mais lenta que
o intervalo de 60 segundos podia ser invalidada repetidamente; rajadas também
multiplicavam consultas de status e documentos.

A implementação final preserva o contrato público do store:

- `premiumDocumentRevision` acorda o efeito em true→true. O efeito reutiliza a
  leitura válida da mesma geração e não duplica leitura já concluída sob o status atual.
- `premiumDocumentsAllowed` fecha imediatamente ao iniciar status. Uma resposta
  de documentos aguarda a confirmação atual antes de ser aplicada. Revogação/erro
  invalidam seu contador; confirmação ativa permite a conclusão.
- O sinal `settled`/`finish` acorda quem espera um status substituído. Os leitores
  passam a esperar o mais recente sem depender da RPC antiga lenta.
- Geração de identidade, identidade atual e contadores descartam respostas fora
  de ordem e de outra sessão, inclusive A→B→A. Troca de identidade libera esperas
  e invalida respostas antes do callback de autenticação adiado.
- Save/delete/retry explícitos podem iniciar uma nova leitura. Se terminam durante
  status pendente, `documentRefreshRequired` obriga uma releitura posterior e
  impede aplicar um snapshot anterior à escrita.
- Foco, realtime e intervalo usam agendamento compartilhado: uma consulta automática
  em andamento e um pedido posterior acumulado. Rajadas no mesmo turno são agrupadas;
  eventos durante a consulta preservam um follow-up, inclusive para observar revogação.
  Um turno do event loop entre confirmações permite aplicar documentos concluídos.
  Cleanup remove timer, listener e canal.
- Chamadas **explícitas** de `refreshPremium()` mantêm concorrência com prevalência
  da requisição mais recente. A coalescência é dos eventos automáticos. Com eventos
  espaçados e nenhuma leitura pendente, uma confirmação ativa ainda pode atualizar
  documentos; não foi introduzido cache permanente.
- Leituras de status/documentos têm prazo local de cinco minutos e recebem um
  AbortSignal. O wrapper rejeita por conta própria mesmo se o transporte ignorar
  cancelamento; resposta tardia não volta a aplicar estado. Identidade/unmount
  cancelam leituras e limpam timers. Saves/deletes não recebem esse timeout.

Autorização continua no servidor/RLS; a guarda local não concede Premium. Falhas
de documentos preservam listas confirmadas e permitem retry. Revogação confirmada
limpa jornadas e planos.

## Regressões e resultados

Oito novos casos foram executados antes da segunda alteração: quatro falharam
e quatro passaram, além dos seis originais aprovados. Uma rajada durante status
pendente fez **62 consultas de status**, contra duas esperadas naquele ponto
(inicial + pendente). Corrigida, a mesma sequência usa uma consulta pendente
e uma única revalidação posterior acumulada.

O arquivo E1 passou de seis para **21 casos**. Cobertura adicionada: leitura lenta
atravessando três intervalos de 60 segundos com foco/realtime, sem consulta extra
de documentos; rajada com status pendente; revogação posterior; resposta retida até
confirmação; status antigo substituído; save/delete de jornada e save de plano
durante status; respostas fora de ordem; A→B→A e callbacks antigos; erros de status
retornados/lançados, retry e unmount. Os casos originais de foco e pós-save agora
exigem a conclusão da leitura preservada, em vez de exigir uma consulta substituta.

| Verificação executada | Resultado |
|---|---|
| E1 + Premium store + isolamento | **43/43 aprovados**, três arquivos, sem skips |
| Suíte completa | **113 aprovados, 15 pulados**, 13 arquivos passaram e dois de banco foram pulados |
| TypeScript `tsc --noEmit` | Aprovado |
| ESLint dos dois arquivos alterados | **0 erros**, um aviso preexistente `react-refresh/only-export-components` |
| Build Vite/Nitro | Aprovado, sem credenciais herdadas |
| `git diff --check` | Aprovado |
| CI GitHub no HEAD inicial | Nenhum workflow de PR retornado; não equivale a CI aprovada |

Compatibilidade com a main final `13fe52ac`: snapshot temporário de 134 arquivos
permitidos de src/config, sem arquivos de ambiente, com overlay somente dos dois
arquivos E1 de código/teste. A suíte completa passou novamente (**113 aprovados,
15 pulados**). TypeScript nesse snapshot **falhou** com quatro TS2322 em
`checkout-reservation.server.ts`, linhas 45, 61, 62 e 63: os tipos RPC gerados na
main atual aceitam string/undefined e o contrato existente envia string/null.
A execução na main sem overlay E1 reproduziu exatamente os mesmos quatro erros.
A main atual não foi modificada nem mesclada na branch; alterações de checkout,
SQL e tipos não entram no diff E1. O TypeScript aprovado da tabela refere-se à
branch E1 baseada no contrato anterior; não significa integração verde com a
main final. Os erros de tipos da main bloqueiam a validação integral de integração
e exigem tratamento separado autorizado.

Os 15 casos pulados exigem PostgreSQL isolado. A execução desativou somente os
três seletores `FOCLI_ISOLATED_PG_*` no processo filho; não iniciou banco nem executou
migrações. O lint global **não passou**: 10.771 erros e oito avisos no checkout
Windows; 10.767 são Prettier/formatação, incluindo CRLF. Os quatro outros erros
estão fora do diff: `previewAuthStorage.ts` (`prefer-const`), `stripe.server.ts`,
`routes/api/public/payments/webhook.ts` e `routes/lovable/email/auth/preview.ts`
(`no-explicit-any`).
Esses arquivos permanecem iguais à base. O lint do diff está limpo de erros.

O build foi executado com ambiente filho restrito às variáveis de sistema
necessárias e CI/DO_NOT_TRACK/NODE_ENV, sem repassar credenciais ou VITE reais.
Saídas geradas não entram no PR. O gerador tocou os finais de linha de
`routeTree.gen.ts`, restaurados após o build. Avisos de `inputValidator` depreciado,
resolução de tsconfig e opções do bundler não impedem o build e ficam fora de E1.

Comandos verificados, na raiz e com dependências já disponíveis:

```powershell
node node_modules/vitest/vitest.mjs run src/test/premium-document-refresh.test.tsx src/test/premium-store.test.tsx src/test/store-isolation.test.tsx --reporter=verbose
node node_modules/vitest/vitest.mjs run --reporter=verbose
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js src/lib/volta-store.tsx src/test/premium-document-refresh.test.tsx
node node_modules/eslint/bin/eslint.js .
node node_modules/vite/bin/vite.js build
git diff --check
```

Dependências existentes foram reutilizadas por junção ignorada pelo Git; as 740
entradas de pacote/versão do lock foram comparadas na implantação inicial. Versões:
React 19.2.8, Vitest 4.1.11, Vite 8.1.5 e TypeScript 5.9.3. Nenhum pacote instalado,
lock alterado ou arquivo `.env` materializado.

## Navegador e revisão independente

Harness temporário fora do repositório em `127.0.0.1:4187`: **VoltaProvider real**
do checkout e aliases para autenticação, Supabase e funções de servidor simulados.
Somente contas `sintetico-A`/`sintetico-B` e documentos locais, sem tokens reais,
chamadas de API ou acesso ao Focli hospedado. HMR desativado; nenhuma rota/configuração
do produto alterada. É validação do provider no navegador, não E2E autenticado
do aplicativo completo.

Confirmado visualmente: rajada de 60 eventos preserva a leitura inicial; resposta
que termina durante status pendente fica retida e é aplicada após confirmação;
B carrega seus documentos e a resposta tardia de A não os substitui. Capturas e
passos acompanham a entrega externa desta sessão.

Também observado no navegador: duas revalidações por intervalos reais de 60 segundos
mantiveram a leitura B número 4, que concluiu sem ser substituída; save de plano
durante status pendente gerou a leitura B número 5 após confirmação; revogação
descartou a resposta retida da leitura número 6 e limpou ambas as listas.

`focli-engenharia` foi aplicado pelo coordenador; `focli-qualidade`, por subagente
separado somente em leitura, sem corrigir o objeto revisado. Qualidade executou
independentemente 43/43 testes, TypeScript e lint do diff e não encontrou defeito
bloqueante reproduzível no E1. Há suporte real a subagente; isso não implica
descoberta nativa dos TOML pelo CLI.

Parecer independente do código E1: **apto para revisão final humana**, com evidências
e limites registrados. Integração com a main atual tem o bloqueio de tipos acima.
Não autoriza merge/deploy.

## Limitações e bloqueios

- O cancelamento enviado ao transporte não prova interrupção de trabalho no servidor.
  O prazo local de cinco minutos depende do event loop do navegador e não é um SLA.
- Sem RLS/banco real, Supabase hospedado, gateway/Stripe ou produção. Mocks não
  comprovam essas integrações. Lint global continua vermelho fora do diff.
- Uma execução intermediária não iniciou porque a revisão automática de aprovação
  atingiu limite de uso, sem julgamento de insegurança. Após atualização das
  permissões da sessão, a execução local foi retomada.
- PAY-R1 tem somente plano externo separado. Nenhuma alteração em checkout, SQL
  ou testes de checkout; os demais achados permanecem fora deste PR.

## Revisão final e desbloqueio de integração — nova rodada

Referências remotas reconferidas: main `13fe52ac`, PR #6 aberto em rascunho no
HEAD inicial desta rodada `e5065c9`. O diff completo foi revisado novamente por
engenharia e por qualidade independente. Os **43/43 testes anteriores e o build
foram executados novamente** e passaram antes das novas alterações.

A revisão independente reproduziu dois P2 de disponibilidade: RPC de status
permanentemente pendente bloqueava futuros eventos automáticos, e RPC de documentos
travada era reutilizada indefinidamente. Os dois cenários falharam em `e5065c9`
e recuperaram na main anterior, comprovando regressão de disponibilidade, sem
evidência de vazamento entre identidades. Isso foi corrigido neste PR com o prazo
e o cancelamento descritos acima, preservando o caso de leitura lenta de três minutos.

Quatro casos foram acrescentados: recuperação automática de status travado com
resposta tardia; recuperação de documentos travados com resposta tardia;
cancelamento imediato na troca de conta; limpeza no unmount.
O relógio falso do caso de três intervalos agora é instalado antes do login, para
capturar também o intervalo real do provider; com relógio falso, as asserções após
act são diretas, sem depender do timer interno de waitFor.

- Suíte direcionada atual: **47/47 aprovados**, incluindo **25 casos E1**.
- TypeScript da branch e build da versão final: aprovados.
- Os quatro TS2322 da main foram reproduzidos em uma branch separada sem E1.
  A correção isolada omite argumentos opcionais ausentes para usar DEFAULT NULL,
  respeitando exactOptionalPropertyTypes, sem tocar SQL ou tipos gerados.
- Snapshot temporário da main com as duas correções: **125 aprovados, 15 pulados**;
  TypeScript e build aprovados. Nenhum merge/rebase ou alteração da main.
- PostgreSQL continua bloqueado por ambiente: sem binários initdb/pg_ctl disponíveis,
  Docker instalado com daemon indisponível. Nenhuma migração executada.

O bloqueio TypeScript histórico acima é resolvido **na combinação com o PR separado
de tipos**, não neste diff E1. Até a correção de tipos entrar na main por revisão
humana, não se deve declarar TypeScript verde para o PR #6 isolado na main atual.
Nenhuma implementação de PAY-R1 foi iniciada.
Correção de tipos: [PR #7](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/pull/7),
branch `codex/focli-checkout-rpc-types`, separada do E1.

Qualidade independente reavaliou a versão final sem alterar o objeto: os dois
testes próprios de RPC travada passaram (2/2); TypeScript integrado passou;
55/55 testes direcionados integrados e 125 testes da suíte completa passaram,
com 15 casos PostgreSQL pulados. Os quatro arquivos de código/teste da integração
foram comparados por SHA-256 com os objetos revisados. Parecer: apto para revisão
final humana, sem defeito bloqueante reproduzível remanescente nos dois diffs;
o PR #7 deve corrigir a base antes de considerar o PR #6 isoladamente apto para
integração. Se a política exigir PostgreSQL antes do merge, essa etapa segue pendente.

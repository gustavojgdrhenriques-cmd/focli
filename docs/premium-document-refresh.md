# E1 — reposição de documentos após revalidação Premium

Base: `ae065549296cd5d080d05875532dd2e2e70077c2`, main verificada em
19/10/2026. Branch: `codex/focli-premium-document-refresh`.
Escopo funcional autorizado pelo responsável: corrigir E1, com testes e PR
em rascunho. Sem merge, deploy, migração ou operação financeira.

## Problema e comportamento corrigido

Um refresh de status invalidava a leitura de documentos em andamento. Quando
Premium continuava ativo, `isPremium` permanecia true, o efeito de documentos
não era disparado novamente e jornadas/planos podiam continuar vazios ou antigos.
Isso podia ocorrer por foco da janela, realtime ou intervalo, inclusive durante
a releitura iniciada após salvar um documento.

Cada confirmação ativa válida agora avança uma revisão local que dispara o
efeito de leitura dos documentos, mesmo em true→true. Respostas invalidadas
continuam sendo descartadas por geração de identidade e número da requisição.

Uma guarda atual, independente de closures antigos, bloqueia novas leituras
durante revalidação e após revogação/troca de identidade. Somente uma resposta
de status atual e ativa libera a leitura. A confirmação de estado continua no
servidor; esse controle local não substitui RLS ou autorização das funções.

Uma falha na leitura substituta preserva os documentos confirmados, expõe o
erro existente e permite retry. A implementação não altera contratos públicos,
regras de XP, checkout, preços, banco ou dependências. Cada confirmação ativa
pode iniciar uma nova leitura; não foi feito benchmark de custo/latência.

## Validação executada

- Antes da correção: cinco dos seis novos testes falharam; um passou.
- Após a correção: **28 testes passaram em três arquivos**, sem falhas ou skips:
  `premium-document-refresh.test.tsx`, `premium-store.test.tsx` e
  `store-isolation.test.tsx`.
- Os seis novos casos cobrem foco durante carga inicial; refresh após save;
  status pendente/callback antigo após revogação; resposta de A após troca para
  B; status ativo antigo após revogação mais recente; erro substituto e retry.
- TypeScript `tsc --noEmit`: passou.
- ESLint nos dois arquivos: zero erros, um aviso preexistente de
  `react-refresh/only-export-components` no store. O arquivo alterado foi
  normalizado para LF conforme Prettier; o Git mantém sua política de checkout.
- `git diff --check`: passou.

Comandos, a partir da raiz do projeto com dependências já disponíveis:

```powershell
node node_modules/vitest/vitest.mjs run src/test/premium-document-refresh.test.tsx src/test/premium-store.test.tsx src/test/store-isolation.test.tsx --reporter=verbose
node node_modules/typescript/bin/tsc --noEmit
node node_modules/eslint/bin/eslint.js src/lib/volta-store.tsx src/test/premium-document-refresh.test.tsx
```

O primeiro teste na sandbox foi bloqueado por EPERM numa renomeação temporária
do runner, antes de executar casos. A execução autorizada fora dessa restrição
usou somente testes locais com Supabase e transporte de servidor simulados.
Não houve acesso a serviços reais ou leitura de credenciais.

Foram reutilizadas dependências locais existentes por uma junção node_modules
ignorada pelo Git. As 740 entradas de pacote/versão do lock foram conferidas
iguais às da instalação existente; versões usadas incluem React 19.2.8,
Vitest 4.1.11, Vite 8.1.5 e TypeScript 5.9.3. Diferenças de URL no lock da cópia
de validação anterior não foram copiadas para este projeto. Nenhum pacote foi
instalado nem lockfile alterado. Arquivos `.env` não foram materializados.

## Limites e encaminhamento

São testes de integração do provider com transportes simulados. Não foram
executados build, testes de banco, Supabase hospedado, gateway/Stripe ou deploy.
O comportamento de navegador/rede reais ainda requer validação apropriada.
Os demais achados da retrospectiva do PR #1 permanecem fora deste PR.

O perfil focli-engenharia foi lido e aplicado à sessão principal. Não houve
delegação nesta correção nem alegação de descoberta nativa de perfil. Regras
do Lovable e AGENTS existentes foram preservadas.

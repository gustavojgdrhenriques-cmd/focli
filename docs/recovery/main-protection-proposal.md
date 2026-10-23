# Proposta de proteção da main — não aplicada

Data da investigação:20/10/2026. Basecf7bf18392f5f0328f30833aedb6e9c5552a8482.
Este documento propõe configuração futura. Nenhuma regra, permissão, integração,
workflow ou CODEOWNERS foi criado/alterado por esta recuperação.

## O que foi observado

- GET branches/main retornou protected=false; proteção resumida enabled=false,
  enforcement_level=off e listas de checks vazias.
- GET branches/main/protection foi403: Resource not accessible by integration.
  Não foi possível auditar detalhes administrativos com esta conexão.
- GET rulesets foi403, com mensagem de disponibilidade por plano/privacidade.
  Não interpretar isso como lista vazia de regras nem alterar a privacidade.
- A árvore Git atual não contém workflow em .github. As consultas de statuses
  anteriores não comprovaram checks aprovados; não excluem serviços externos.
- Não há acesso nesta tarefa às configurações internas do projeto Lovable
  (branch ativa, filas, sync ou publicação). Nenhuma delas foi modificada.

As respostas sanitizadas necessárias ficam no pacote de evidências externo.
O estado resumido indica ausência de proteção efetiva reportada para main;
as limitações403 continuam explícitas.

## Causa demonstrada e limite da inferência

698be7a parte de13fe52a e altera quatro opcionaisRPC. cf7bf18 tem como pais
ed253fc (main já com PAY-R1) e698be7a, porém sua árvore é idêntica a698be7a.
A presença dos commits integrados na ancestralidade não preservou seu conteúdo.
Não é preciso supor nova regra financeira ou feature para explicar as17regressões.

Os metadados identificam lovable-dev[bot]/gpt-engineer-app[bot] e um
X-Lovable-Edit-ID. Não foram consultados logs internos da integração; não afirmar
qual algoritmo, clique ou job produziu a seleção dessa árvore.

A documentação oficial descreve sincronização em duas vias, uma branch ativa
por vez e operações de branch/PR. A branch real conectada precisa ser conferida
por responsável autorizado; não presumir que uma branch de trabalho esteja
isolada da integração só por seu nome.
[Fonte Lovable](https://docs.lovable.dev/integrations/github).

## Configuração proposta para aprovação futura

1. Exigir PR para main e impedir pushes diretos normais de pessoas/apps.
   Uma aprovação humana independente, invalidada após novos commits relevantes,
   deve preceder integração de checkout, autorização, store, migrações e testes.
2. Exigir base atualizada e checks obrigatórios com origem confiável.
   Não conceder bypass normal ao aplicativo de sync ou a administradores.
   Qualquer exceção de incidente exige registro e revisão separados.
3. Proibir force push e exclusão da main. Não impor histórico linear nesta
   proposta, pois o projeto utiliza merge commits.
4. Definir responsáveis de revisão para src/lib/checkout*, volta-store.tsx,
   premium.functions.ts, src/integrations/supabase, drizzle/migrations e seus
   testes. CODEOWNERS é mecanismo proposto, não arquivo instalado agora.
5. Conferir a disponibilidade dessas proteções para o repositório privado e
   permissões do proprietário; a API retornou limitação. Não tornar o projeto
   público como solução automática.

GitHub permite exigir revisão/checks em branches protegidas, com opções de
atores e origem dos checks; a configuração concreta precisa de acesso
administrativo autorizado.
[Fonte GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).

## Checks propostos, com critérios verificáveis

| Nome proposto | Conteúdo obrigatório antes da integração |
|---|---|
| focli/types | TypeScript sem erros no SHA candidato. |
| focli/pay-r1 | C1–C12, R/RSQL, wire e preservação dos opcionais do Lovable. |
| focli/e1 | Revalidação, concorrência, identidade, revogação, save/delete, timeout e AbortSignal. |
| focli/postgresql | Banco temporário focli_premium_test, todas as migrações,29SQL reais, zero skips, RLS/grants e isolamento. |
| focli/migration-upgrade | Descoberta por Drizzle e SQL equivalente, três reservas sintéticas0–5 preservadas ao aplicar0006 e cinco probes aprovados. |
| focli/full-build | Suíte completa, lint pertinente e Vite/Nitro build; nenhuma operação de deploy. |
| focli/scope | Manifesto explícito dos arquivos/suítes críticos, hashes do SHA testado e diff sem mudanças não revisadas. |

Não basta executar uma busca genérica por testes: se os arquivos financeiros
forem excluídos, a suíte remanescente pode passar. O job precisa exigir a presença
dos caminhos críticos e os cenários nomeados, executar cada conjunto e rejeitar
SQL pulado. Mudanças legítimas de casos/manifesto exigem revisão; não usar um
número histórico fixo como substituto das garantias.

Comandos já exercitados nesta árvore, usando dependências disponíveis:

```text
node node_modules/typescript/bin/tsc --noEmit --pretty false
node node_modules/vitest/vitest.mjs run src/test/pay-r1-concurrency.test.ts src/test/checkout-concurrency.test.ts src/test/checkout-reservation-rpc.test.ts src/test/payments-security.test.ts src/test/stripe-idempotency.test.ts src/test/pay-r1-migration.test.ts src/test/premium-document-refresh.test.tsx src/test/premium-store.test.tsx src/test/store-isolation.test.tsx
node node_modules/vitest/vitest.mjs run
node node_modules/vite/bin/vite.js build
git diff --check
```

Os comandos de suíte completa/SQL exigem inicialização e seletores do banco
isolado antes da execução; sem eles há skips e o check não pode aprovar.
scripts/test-premium-isolated.sh já executa vitest run completo em cluster Unix
temporário; o novo scripts/test-checkout-upgrade-isolated.mjs é um bootstrap
alternativo guardado para a prova de atualização. O executor de CI deve
provisionar seu próprio cluster e verificar cleanup. Os runners desta auditoria
estão no pacote externo de reprodução.

Provisionar dependências em job futuro com runtime fixado e o lock real bun.lock,
instalação congelada revisada e sem segredos de produção. Não foram instaladas
dependências nesta tarefa. Não usar gateway real ou credenciais financeiras
para obter check verde. O aviso antigo de Fast Refresh e os295erros antigos de
formatter gerado devem ser comparados com a base, sem desativar regras no repo.

## Coordenação do Lovable e implantação gradual da proteção

Antes de qualquer mudança de configuração autorizada: registrar snapshot,
branch ativa/último SHA sincronizado, jobs em curso, permissões do app e gatilhos
de publicação. Confirmar com teste sintético em branch isolada que o bot respeita
PR/checks e não faz overwrite da main. A disponibilidade concreta de troca de
branch deve ser verificada no projeto, sem presumir a configuração da conta.

Roteamento desejado: trabalho do Lovable em branch própria, atualização a partir
da main validada, PR revisado e checks sobre a combinação final. Se a integração
não suportar esse fluxo sem bypass, a escrita automática na main precisa ficar
suspensa por operador autorizado antes de reabrir integração; este documento
não a suspendeu nem concede autorização para fazê-lo.

Aplicar e testar regras somente após aprovação explícita; registrar tentativas
negadas e aceitas, sem publicar o app. Separar merge/sync de deploy e confirmar
que o merge não acionará publicação não autorizada. O PR de recuperação continua
em rascunho e o runbook financeiro mantém os portões de ativação.

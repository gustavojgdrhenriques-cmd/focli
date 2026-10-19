# Contrato opcional da RPC de reservas de checkout

Base verificada: main `13fe52ac5a2c586f20a4e821d8c329e607dc556d`.
Branch isolada: `codex/focli-checkout-rpc-types`. Data: 19/10/2026.
Escopo: corrigir quatro TS2322, sem implementar PAY-R1 nem mudar orquestração,
SQL, tipos gerados, dependências, configuração de produção ou contratos públicos.

## Causa e menor correção

Na main sem E1, `tsc --noEmit` falha nas linhas 45, 61, 62 e 63 de
`checkout-reservation.server.ts`: os tipos gerados da RPC aceitam propriedades
opcionais string, mas as chamadas enviam null. `exactOptionalPropertyTypes: true`
também impede atribuir undefined explicitamente a uma propriedade opcional string.

Quatro spreads condicionais agora **omitem** `p_email`, `p_customer_id`,
`p_stripe_price_id` e `p_session_id` quando o valor está ausente. Valores presentes,
inclusive string vazia, são preservados. Não há cast, alteração do schema gerado,
mudança de tsconfig ou conversão por truthiness.

A assinatura em `0005_checkout_reset_stale_attempt.sql` define `DEFAULT NULL`
para esses quatro argumentos. Antes: JSON envia null. Depois: JSON omite o campo
e SQL recebe o mesmo NULL pelo default. O save mantém os mesmos COALESCE e preserva
IDs persistidos quando nada é fornecido. Propriedade, ambiente, tentativa, token,
preço e URL de retorno não mudam. Defaults SQL futuros precisam preservar esse
contrato ou revisar os callsites explicitamente.

## Testes efetivamente executados

`checkout-reservation-rpc.test.ts` usa o cliente Supabase real com fetch
interceptado, URL `.invalid` e chave sintética. Nenhuma requisição sai pela rede.
Os oito casos inspecionam o JSON produzido pelo SDK, não somente o objeto JS:
email ausente, email presente/vazio, save vazio e saves parciais, incluindo os
identificadores de fencing e os três campos vazios fornecidos explicitamente.

- Antes da correção, a main sem E1 apresentou os quatro TS2322.
- Novos testes contra o wrapper anterior: **cinco falharam e três passaram**.
- Após a correção: **8/8 testes novos aprovados**.
- RPC + concorrência de checkout + segurança de pagamentos: **36/36 aprovados**.
- Suíte completa desta branch: **106 aprovados, 15 pulados**.
- TypeScript: aprovado. ESLint dos dois arquivos alterados: zero erros/avisos.
- Build Vite/Nitro: aprovado em processo com ambiente sanitizado, sem credenciais.
- Integração temporária main + este diff + E1 atualizado: **125 aprovados,
  15 pulados**, TypeScript e build aprovados. Não houve merge Git.

Comandos na raiz, com as dependências locais já existentes:

```powershell
node node_modules/typescript/bin/tsc --noEmit --pretty false
node node_modules/vitest/vitest.mjs run src/test/checkout-reservation-rpc.test.ts src/test/checkout-concurrency.test.ts src/test/payments-security.test.ts
node node_modules/vitest/vitest.mjs run
node node_modules/eslint/bin/eslint.js src/lib/checkout-reservation.server.ts src/test/checkout-reservation-rpc.test.ts
node node_modules/vite/bin/vite.js build
git diff --check
```

## Limites

PostgreSQL não foi executado: initdb/pg_ctl não foram encontrados nos binários
locais disponíveis, e Docker Desktop está instalado, mas seu daemon não responde.
O script de testes isolados e o bootstrap foram inspecionados; eles exigem banco
efêmero `focli_premium_test`. Nenhum banco, container ou migração foi iniciado.
Os 15 casos SQL ficaram pulados, com os seletores do banco desativados no processo.
Equivalência de DEFAULT NULL foi conferida na assinatura SQL versionada; não foi
declarada como teste PostgreSQL aprovado.

O lint global preexistente permanece fora do escopo. Não houve serviço hospedado,
gateway real, credencial real, operação financeira, deploy ou merge. Esta correção
não resolve nem inicia PAY-R1. A validação integrada não altera a main e não aplica
a correção de tipos automaticamente ao PR E1; são PRs independentes para revisão.

## Revisão independente final

Qualidade inspecionou os dois diffs, o DEFAULT NULL/COALESCE versionado e a
serialização SDK. Executou independentemente TypeScript integrado (exit 0),
55/55 testes direcionados, suíte completa com 125 aprovados/15 pulados e os dois
testes externos de recuperação do E1 (2/2). Não encontrou defeito bloqueante
reproduzível remanescente. A confirmação de build é do coordenador; PostgreSQL
continua não executado. PR deste contrato: [#7](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/pull/7).

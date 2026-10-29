# Focli — proposta de integração atômica (fase 7)

## Objeto e proveniência

Este PR reúne as alterações dos PRs [#15](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/pull/15), [#16](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/pull/16) e [#17](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/pull/17) sobre `main` `12c0882d108b5094e88582bd8c8689a964cf2d2d`, sem integrar nenhum deles individualmente. Heads de origem: #15 `dd07f65cd9814c7509c1e1577f86ec17c236f64e`, #16 `cf3ece49fa0fbecbb43401d1fb722dcf70613712`, #17 `b728b587a79dfebf428aaa9688e2e1d4e1ff075f`. A composição de código e CI antes deste documento é `8133e3a8b704f2ae4e497f53aae40dd26ef8ad15`, árvore `340d2d8509b779b8cd2524137d68857872c715c2`. Os 26 arquivos dos PRs #15 e #16 foram comparados por hash de blob com a composição: zero divergências. O novo documento é a única diferença planejada nesta fase.

## Decisão sobre a dependência cruzada

- **A — PR integrador único (recomendado):** o merge futuro de um só PR faria a `main` passar da base diretamente para a árvore conjunta validada, sem estado intermediário com TypeScript ou build quebrado. O histórico dos PRs originais e os hashes acima mantêm a rastreabilidade. Os PRs originais ficam abertos em rascunho até decisão do proprietário; não usar auto-merge.
- **B — extrair o tipo da RPC:** é tecnicamente possível, mas exige editar novamente o #15 ou introduzir um quarto PR de código para evitar duplicação. Isso aumenta diffs e revalidações sem benefício sobre A no estado atual.
- **C — merges sequenciais:** o #16 sozinho ainda falha no tipo `manage_validated_focus`; o #15 sozinho mantém o defeito MCP. Não há prova das configurações externas de deploy do Focli. Portanto, não se recomenda C.

O workflow do #17 está incluído no integrador. Mesclar #17 primeiro deixaria o CI vermelho na `main` atual; incluí-lo no mesmo merge faz a primeira execução em `main` avaliar a árvore completa. O CI aprovado em branch temporária prova a composição, mas não substitui a execução após um merge futuro.

## Evidência e escopo

A [execução isolada da fase 6](https://github.com/gustavojgdrhenriques-cmd/volta-focus-hub/actions/runs/40125170072) registrou Bun 1.4.4 com lockfile congelado, Zod 4.6.7, MCP 3.3.0, TypeScript, build, 46/46 testes PostgreSQL reais em cluster descartável, 168/168 testes totais sem pulos, lint dos arquivos alterados, controle de formatação e `git diff --check` aprovados. O CI desta branch deve repetir essas verificações para o head final. Os testes de banco verificam RLS, concorrência do timer e comportamento da RPC; os testes de cliente cobrem modo visitante, isolamento e não duplicação de XP. O #16 inclui testes para retorno OAuth local e destinos inseguros.

O diff integrado não deve alterar `src/lib/payments.functions.ts`, `src/lib/checkout-reservation.server.ts`, `drizzle/migrations`, `package.json`, `bun.lock` nem arquivos `.env*`. O #10 de pagamentos permanece fora do escopo e atualmente exige reconciliação separada do journal `0006`/`0007` se for integrado antes desta proposta. Nenhuma migração hospedada é parte deste PR.

## Publicação, saúde e reversão

O `AGENTS.md` informa que commits em branches conectadas sincronizam com o editor Lovable. A [documentação oficial de publicação](https://docs.lovable.dev/features/publish) descreve republicação manual para colocar mudanças posteriores no site publicado. Isso **não comprova** a configuração real do Focli nem exclui deploy por outro serviço conectado ao GitHub: a configuração de hospedagem, webhooks e eventual auto-deploy externo não está acessível nesta revisão. Antes de autorizar o merge, o proprietário deve confirmar o destino da `main`, o estado de publicação e se existe outro pipeline automático. Nenhuma garantia de não publicação intermediária é presumida.

Após uma autorização futura, confirmar heads e base, exigir CI verde no SHA final do PR integrador e realizar **um único merge commit**. Na `main` resultante, repetir instalação congelada, TypeScript, build, 46 testes PostgreSQL, suíte completa sem pulos, lint de arquivos alterados, formatação e diff. Antes de qualquer publicação separada, verificar preview isolado com contas sintéticas: login/retorno local OAuth, timer visitante e autenticado, conclusão única de XP e ausência de dados de outra conta. Após uma publicação expressamente autorizada, conferir páginas públicas e saúde do aplicativo; não exercer pagamentos reais.

Se o merge causar regressão, parar qualquer publicação e preparar `git revert -m 1 <sha-do-merge>` em uma branch de recuperação, com revisão e testes antes de outro merge. Não usar reset, force-push ou rollback automático. Se a versão problemática já tiver sido publicada, o revert de código sozinho não desfaz a publicação: será necessária decisão separada sobre republicar a versão corrigida ou restaurar o snapshot anterior no provedor, conforme as capacidades verificadas. Esta proposta não autoriza merge nem deploy.

## Limitações

O consentimento OAuth completo com cliente registrado não foi executado em ambiente isolado; o retorno após login tem testes de sanitização e o bloqueio de visitante foi verificado localmente. A confiança nos cabeçalhos de proxy das rotas MCP geradas deve ser conferida com a configuração efetiva antes de deploy. A revisão manual do item de contraste inconclusivo do axe está em `docs/arena-social/phase5-validation.md` e não equivale a uma certificação WCAG completa. A dívida de formatação no tipo Supabase gerado é controlada por teto no CI, sem reformatação massiva.

# Revisão defensiva do Focli

Esta adaptação cobre revisão de código, configuração e testes de regressão
locais. A fonte é [Cloudflare security-audit na revisão fixada](https://github.com/cloudflare/security-audit-skill/tree/c1c8a8c1471069fb0e188eeaff69b8e8db6564a8).
O [manifesto](../source-manifest.json) registra o arquivo de licença e o
inventário de origem. Use apenas evidência sanitizada ou dados sintéticos.

- Delimite a mudança e trace a fronteira entre navegador, funções do servidor
  e Supabase. Identifique em qual camada cada regra deve valer.
- Confira que a identidade e o plano são resolvidos no servidor, a RLS isola
  registros de contas e a sessão visitante usa armazenamento local separado.
- Confirme que correção, cota e repetição de envio preservam o contrato de
  tentativas do ENEM. Verifique que o catálogo público leva somente os campos
  aprovados e que os comentários Plus continuam restritos no servidor.
- Revise rotas públicas, metadados e arquivos estáticos para evitar exposição
  de conteúdo privado ou configuração do servidor.
- Use os testes defensivos existentes com dados de exemplo em banco local
  descartável para conferir acesso permitido e negado. Registre o trecho
  revisado, os testes executados e a correção mínima, se houver um problema.

Faça uma revisão proporcional à alteração. Um parecer do diff não comprova
uma auditoria completa do ambiente hospedado.

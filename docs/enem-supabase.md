# ENEM com Supabase

A produção do Focli em `https://focli.com.br` usa o Supabase `wrehtswkrpusloevceks`, gerenciado pelo projeto Lovable `36d21d62-0f01-488b-8718-30488ad519c9`. O ENEM reutiliza esse login e o entitlement de assinatura `public.has_premium_access()`. A confirmação do destino foi feita na configuração compilada do cliente e nos metadados do banco, e o usuário autorizou expressamente manter esse ambiente. Esta alteração se apoia na interface da PR #31, já incorporada à main. Não depende do protótipo de PostgreSQL/contas próprias das PRs #32–34. VPS e SMTP próprios não são necessários para este caminho.

## Fluxo de dados

A conta passa por `volta-store` → `useEnemAccount` → funções autenticadas TanStack → RPC com o JWT do usuário → PostgreSQL com RLS. Nenhuma chave administrativa é usada nesse fluxo. As funções conferem a identidade esperada antes da consulta e o store descarta respostas atrasadas após troca de sessão, inclusive logout e novo login com o mesmo usuário.

Visitantes continuam no armazenamento do navegador. As tentativas locais anteriores são preservadas, mas não são importadas automaticamente para a conta. O banco só aceita novas respostas com correção e horário definidos no servidor.

O plano gratuito permite cinco respostas por dia de America/Fortaleza. Repetir uma questão já respondida exige Plus. A missão gratuita mantém sua composição ao longo do dia e exclui, no dia seguinte, questões respondidas anteriormente. O Plus libera novas tentativas e o Caderno de Erros. Consultar uma explicação exige Plus ativo e um erro anterior próprio e não registra outra tentativa.

## Alterações de banco preparadas

1. `0011_enem_study.sql` cria a role interna sem login, o esquema privado `enem_internal`, o catálogo e `public.enem_attempts`, com RLS e funções de leitura, envio e explicação. O executor não recebe acesso direto ao esquema `auth`; um helper privado, sem argumentos e com corpo fixo `SELECT auth.uid()`, delega somente a obtenção da identidade usando o migrador existente. Isso permite operar quando `postgres` não pode repassar privilégios de `auth`. O cliente tem SELECT apenas das próprias tentativas e não pode inserir, atualizar ou apagar diretamente. Os wrappers públicos usam SECURITY INVOKER; as funções internas usam uma role sem superusuário nem bypass de RLS, com privilégios limitados.
2. `0012_enem_catalog.sql` insere 642 questões oficiais validadas, com 45 explicações editoriais disponíveis. Não representa todas as edições históricas do ENEM. Gabaritos e URLs do Inep são preservados; questões sem transcrição remetem ao PDF oficial.

São acréscimos. Não alteram registros de perfis, assinaturas, Arena ou outros dados existentes. O arquivo de seed é gerado e conferido por `bun scripts/generate-enem-catalog.ts [--check]`. As explicações não entram no catálogo público nem no bundle do navegador.

Envios usam identificador UUID estável. Sob bloqueio transacional por conta, uma repetição com o mesmo identificador e conteúdo retorna o registro original antes da verificação de cota. Conteúdo diferente é recusado. A interface aguarda confirmação, impede alteração da seleção após uma falha incerta e repete o mesmo envio.

## Aplicação hospedada

As migrations 0011 e 0012 foram aplicadas ao banco atual wrehtswkrpusloevceks após autorização explícita e restauração testada do backup criptografado. Uma consulta independente em 8 de novembro de 2026 confirmou o commit, os dois hashes no diário Drizzle, 642 questões, 45 explicações, RLS habilitado e ausência de acesso direto de sandbox_exec à nova tabela. A transação conferiu que os dados das 13 tabelas anteriores permaneceram iguais. A função de assinatura existente manteve sua definição. Não executar novamente essas migrations ou as antigas; não usar migrate() global para repetir esta ativação. As variáveis de produção e o destino das contas foram preservados.

Antes da escrita, confirmar projeto, ausência dos objetos ENEM e estado de backup. Depois, verificar metadados, permissões e quantidade do catálogo sem criar identidades de teste no ambiente compartilhado. A publicação do código deve ocorrer depois do banco; uma conta não pode salvar prática ENEM enquanto as RPCs não estiverem disponíveis.

As PRs anteriores de hospedagem própria permanecem apenas como protótipos em rascunho e não devem ser incorporadas a esta integração.

## Validação

A validação do commit 6abb7532dada590c9a4106d161b5cc996fe3e805 passou no GitHub: 309 testes, incluindo 96 de PostgreSQL descartável, sem falhas ou testes ignorados. TypeScript, build, catálogo gerado, ESLint, formatação e whitespace também passaram.

A suíte do projeto inclui testes locais descartáveis de PostgreSQL e testes de integração da interface e das funções. Os 21 testes ENEM de banco verificam isolamento entre contas, ACL, identidade obrigatória, gabarito/horário do servidor, limite e concorrência, idempotência, assinatura, consulta de explicações sem gravação e criação das funções por um administrador sem superusuário, funcionamento sem acesso direto do executor ao esquema `auth` e remoção da concessão automática de sandbox_exec somente na tabela nova, preservando os privilégios padrão e objetos anteriores. O bootstrap aplica todas as migrations a um PostgreSQL temporário chamado `focli_premium_test`, nunca ao projeto hospedado.

O teste no navegador desta etapa cobre o fluxo de visitante. Os testes de funções usam transporte simulado e as permissões/consultas são verificadas no PostgreSQL real descartável. Não equivalem a uma sessão completa autenticada contra o Supabase hospedado.

## Ambientes e escopo do backup

A auditoria histórica da Arena ocorreu no projeto separado `bymlhnxpqnsbycjjlndx`. O backup nativo desse ambiente foi restaurado localmente em 7 de novembro de 2026: 63 tabelas de aplicação/Auth/Storage conferidas, catálogo 642/45 e contagens preservadas na cópia. Esse resultado não substitui o backup da produção `wrehtswkrpusloevceks`.

Para o banco atual, o roteiro prepara uma exportação lógica consistente das 12 tabelas públicas e de `auth.users`, com definições de tipos, funções, restrições, índices, gatilhos, RLS e concessões. A exportação é criptografada no servidor com chave pública antes de sair pelo conector; a chave privada é protegida por senha guardada via DPAPI do Windows. A restauração descartável deve conferir contagens e hashes de todas as linhas, além de aplicar as duas migrations na cópia e verificar que os dados anteriores permanecem iguais.

Esse backup lógico tem escopo explícito: aplicação e contas em `auth.users`. Não representa uma restauração completa de sessões/MFA do Auth, Realtime, Vault, arquivos externos do Storage ou de todos os serviços gerenciados. Os arquivos privados de backup e recuperação ficam fora do Git em E:. Nunca exibir conteúdo de dados pessoais, hashes de senha ou chaves privadas nos resultados das ferramentas.

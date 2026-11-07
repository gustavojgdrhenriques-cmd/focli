# ENEM com Supabase

O Focli ENEM reutiliza o Supabase `bymlhnxpqnsbycjjlndx`, o login existente e o entitlement de assinatura `public.has_premium_access()`. Esta alteração se apoia na interface da PR #31, já incorporada à main. Não depende do protótipo de PostgreSQL/contas próprias das PRs #32–34. VPS e SMTP próprios não são necessários para este caminho.

## Fluxo de dados

A conta passa por `volta-store` → `useEnemAccount` → funções autenticadas TanStack → RPC com o JWT do usuário → PostgreSQL com RLS. Nenhuma chave administrativa é usada nesse fluxo. As funções conferem a identidade esperada antes da consulta e o store descarta respostas atrasadas após troca de sessão, inclusive logout e novo login com o mesmo usuário.

Visitantes continuam no armazenamento do navegador. As tentativas locais anteriores são preservadas, mas não são importadas automaticamente para a conta. O banco só aceita novas respostas com correção e horário definidos no servidor.

O plano gratuito permite cinco respostas por dia de America/Fortaleza. Repetir uma questão já respondida exige Plus. A missão gratuita mantém sua composição ao longo do dia e exclui, no dia seguinte, questões respondidas anteriormente. O Plus libera novas tentativas e o Caderno de Erros. Consultar uma explicação exige Plus ativo e um erro anterior próprio e não registra outra tentativa.

## Alterações de banco preparadas

1. `0011_enem_study.sql` cria a role interna sem login, o esquema privado `enem_internal`, o catálogo e `public.enem_attempts`, com RLS e funções de leitura, envio e explicação. O cliente tem SELECT apenas das próprias tentativas e não pode inserir, atualizar ou apagar diretamente. Os wrappers públicos usam SECURITY INVOKER; as funções internas usam uma role sem superusuário nem bypass de RLS, com privilégios limitados.
2. `0012_enem_catalog.sql` insere 642 questões oficiais validadas, com 45 explicações editoriais disponíveis. Não representa todas as edições históricas do ENEM. Gabaritos e URLs do Inep são preservados; questões sem transcrição remetem ao PDF oficial.

São acréscimos. Não alteram registros de perfis, assinaturas, Arena ou outros dados existentes. O arquivo de seed é gerado e conferido por `bun scripts/generate-enem-catalog.ts [--check]`. As explicações não entram no catálogo público nem no bundle do navegador.

Envios usam identificador UUID estável. Sob bloqueio transacional por conta, uma repetição com o mesmo identificador e conteúdo retorna o registro original antes da verificação de cota. Conteúdo diferente é recusado. A interface aguarda confirmação, impede alteração da seleção após uma falha incerta e repete o mesmo envio.

## Aplicação hospedada pendente

Nenhuma das migrations ENEM foi executada no projeto hospedado nesta etapa. Não executar novamente as migrations antigas. Aplicar somente 0011 e 0012 após autorização explícita, com o conteúdo revisado e backup/restauração testados conforme o roteiro do projeto. O plugin do Supabase permite aplicar esse SQL sem pedir a senha do usuário no chat.

Antes da escrita, confirmar projeto, ausência dos objetos ENEM e estado de backup. Depois, verificar metadados, permissões e quantidade do catálogo sem criar identidades de teste no ambiente compartilhado. A publicação do código deve ocorrer depois do banco; uma conta não pode salvar prática ENEM enquanto as RPCs não estiverem disponíveis.

As PRs anteriores de hospedagem própria permanecem apenas como protótipos em rascunho e não devem ser incorporadas a esta integração.

## Validação

A suíte do projeto inclui testes locais descartáveis de PostgreSQL e testes de integração da interface e das funções. Os 19 testes ENEM de banco verificam isolamento entre contas, ACL, identidade obrigatória, gabarito/horário do servidor, limite e concorrência, idempotência, assinatura, consulta de explicações sem gravação e criação das funções por um administrador sem superusuário. O bootstrap aplica todas as migrations a um PostgreSQL temporário chamado `focli_premium_test`, nunca ao projeto hospedado.

O teste no navegador desta etapa cobre o fluxo de visitante. Os testes de funções usam transporte simulado e as permissões/consultas são verificadas no PostgreSQL real descartável. Não equivalem a uma sessão completa autenticada contra o Supabase hospedado.

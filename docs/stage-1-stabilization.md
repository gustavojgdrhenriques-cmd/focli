**Etapa 1 — estabilização e segurança**

Esta alteração parte de `c27658867e72f821725d709e57ac80a7bc7cea79`. Preserva os planos, preços, visual normal e dados existentes. Não inclui publicação, aplicação de migração hospedada ou operações reais no Stripe.

**Estado e falhas de leitura**

O store invalida a identidade antes de aguardar logout ou callbacks diferidos de autenticação. Leituras, gravações, documentos e estatísticas conferem a geração da identidade antes e depois do I/O. Uma resposta anterior não pode atualizar a nova conta; uma operação antiga também não inicia outra gravação após a troca. A inicialização tardia de sessão não substitui eventos de autenticação mais novos.

Consultas básicas são aplicadas em conjunto somente quando todas passam. Erros preservam o último estado confirmado da mesma conta e exibem retry; a primeira carga com erro permanece bloqueada. Trocar de identidade continua limpando os dados visíveis por segurança. Um carregamento iniciado antes de uma gravação bem-sucedida não desfaz essa gravação. Falhas Premium preservam os documentos em memória; revogação confirmada e troca de conta os removem do estado visível. O conteúdo de localStorage inválido não é substituído por dados vazios.

**Ambiente e retornos**

Checkout e portal leem `premium_environment()` no servidor. O payload do navegador não aceita `environment` ou `returnUrl`. A chave pública do cliente continua necessária para o SDK visual Stripe, mas não escolhe o ambiente do servidor.

As URLs são construídas no servidor em `/premium` e `/premium?checkout=ok`. A origem padrão é a origem canônica existente (`SITE_ORIGIN`). Para um ambiente isolado, o operador pode configurar a variável de servidor opcional `PAYMENTS_RETURN_ORIGIN`. Ela aceita uma origem HTTPS sem credenciais, caminho, query ou fragmento; HTTP só é aceito para loopback em sandbox. Nenhuma variável ou credencial foi alterada nesta implementação.

**Reserva durável e idempotência**

`0004_checkout_reservations.sql` cria uma tabela separada e uma RPC acessível apenas a service_role. Não altera nem exclui registros das tabelas existentes. Uma linha por usuário/ambiente e bloqueio de linha coordenam instâncias diferentes. O ambiente da reserva também é derivado no banco. O lease de dois minutos possui token de fencing: um worker antigo não pode salvar, liberar ou rotacionar o lease do worker seguinte.

Os IDs da tentativa e do preço Stripe, o e-mail usado na criação e a URL de retorno são persistidos para reutilizar parâmetros e chaves idempotentes após falhas. As chaves enviadas ao Stripe contêm um UUID de tentativa, sem e-mail ou ID pessoal. Uma sessão aberta é reutilizada; para mudar de plano, a anterior precisa ser confirmada como expirada. Checkouts concluídos aguardam confirmação ou gestão da assinatura. Uma nova assinatura só pode ser criada a partir desse checkout quando o Stripe confirma que a assinatura anterior está em estado terminal e a checagem de entitlement não concede Premium.

Sessões antigas abertas do mesmo cliente/dono são reconciliadas antes de uma nova criação. Assinaturas ativas ou pendentes bloqueiam novo checkout mesmo com webhook atrasado. Respostas idempotentes são relidas no Stripe para não usar snapshots desatualizados. Tentativas sem ID de sessão e com 20 horas ou mais bloqueiam novas criações até reconciliação: Stripe pode remover chaves depois de 24 horas. Esse bloqueio privilegia a prevenção de duplicidade; recuperação administrativa dessas tentativas continua sendo uma operação pendente de suporte.

Sem a migração ou sem acesso à reserva, o checkout falha de forma fechada. Não há fallback para um lock apenas em memória. O portal não depende dessa tabela.

**Validação local**

Os testes usam Stripe, Supabase e autenticação simulados para falhas de transporte e cenários de usuário, sem criar cobranças. A suíte SQL usa todas as migrações em PostgreSQL efêmero chamado `focli_premium_test`, incluindo RLS, grants e concorrência por conexões distintas.

No Linux, o runner existente `bash scripts/test-premium-isolated.sh` continua disponível. No Windows, com binários locais PostgreSQL e as dependências do projeto instaladas:

```powershell
$env:FOCLI_PG_BIN = 'C:\caminho\dos\binarios\PostgreSQL\bin'
./scripts/test-premium-isolated.ps1
```

O runner Windows cria diretório temporário aleatório, escuta apenas em loopback, verifica o data_directory antes de criar fixtures e encerra e remove somente seu diretório gerado. Não lê URLs de banco hospedado. Os binários portáteis usados na validação ficam fora do repositório e não foram adicionados às dependências do aplicativo.

**Pré-requisitos antes de merge ou implantação**

Validação desta implementação em 18/10/2026: **103 testes passaram em 13 arquivos, sem falhas ou testes ignorados**, com as cinco migrações aplicadas apenas no PostgreSQL efêmero local 18.4. Isso inclui os 51 testes anteriores e 52 regressões novas. TypeScript e build passaram. ESLint nos arquivos alterados ficou sem erros; permanece o aviso já existente de Fast Refresh no arquivo que exporta o provider e o hook. As versões do lockfile foram preservadas; a cópia de validação usa o registro público equivalente para os URLs de cache Lovable inacessíveis, sem alterar o lockfile do PR. Os testes do gateway usam fetch simulado: não validam uma chamada real ao gateway ou ao Stripe.

1. Revisar o PR e aprovar especificamente a migração hospedada. A migração não foi aplicada a ambiente compartilhado.
2. Validar em ambiente isolado o gateway Lovable repassando e respeitando a idempotência Stripe, checkout/portal incorporados e credenciais/chaves públicas compatíveis com o ambiente escolhido pelo banco.
3. Conferir a origem de retorno permitida do ambiente. Não apontar testes para live.
4. Após aprovação, aplicar a migração aditiva antes de disponibilizar o novo checkout; drenar requisições de checkout do código anterior e solicitar recarga de clientes antigos, cujos payloads com ambiente/URL agora serão rejeitados.
5. Confirmar sandbox com renovação, atraso de webhook, cancelamento, expiração, tentativa repetida e mudança de plano, sem cobranças reais. Publicação e merge dependem de autorização separada.

Se for necessário reverter o aplicativo, manter a tabela de reservas e seus dados para reconciliação. Não remover a reserva nem habilitar o checkout antigo sem uma avaliação da prevenção de duplicidade. Reconciliação periódica de webhooks, integridade de XP, paginação, persistência dos textos de vitória/tarefa e melhorias de SEO permanecem fora desta etapa.

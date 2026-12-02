# PostgreSQL próprio do Focli ENEM

Esta primeira etapa fornece um banco SQL e uma API local independentes de serviços gerenciados. O serviço importa os 642 itens do catálogo existente e possui contas, sessões e tentativas próprias. O protótipo aceita somente PostgreSQL local e serve HTTP em 127.0.0.1.

O modo local da interface usa a API própria para cadastro, login, histórico, progresso e Caderno de Erros. Ele é ativado por VITE_ENEM_SELF_HOSTED=true. A confirmação de e-mail e a recuperação de senha precisam ser concluídas antes de disponibilizar o fluxo aos estudantes.

## Construção e teste

Na raiz do repositório, com as dependências instaladas.

```sh
node scripts/build-enem-postgres.mjs
node node_modules/typescript/bin/tsc -p tsconfig.enem-postgres.json
bash scripts/test-enem-postgres.sh
```

No Windows, construa com Node no PowerShell e execute o último comando no Ubuntu/WSL, na mesma pasta em /mnt/e. O teste precisa de PostgreSQL instalado, sem Docker. Usa um cluster descartável, portas 55441/55442 e dados sintéticos. Gera uma senha aleatória, testa autenticação SCRAM, encerra o cluster e remove os arquivos temporários ao finalizar.

O teste cobre contas e login próprios, sessões, catálogo, correção no servidor, isolamento RLS, limite Free sob concorrência, refazer no Plus, idempotência e recuperação do histórico por outra sessão. Gera um pg_dump e restaura em outro banco vazio. Compara o conteúdo completo das quatro tabelas e a presença de RLS.

É possível guardar apenas o dump sintético validado definindo FOCLI_ENEM_TEST_BACKUP_DIR com o caminho de uma pasta existente. Os bancos e credenciais criados pelo teste são descartáveis.

## Interface conectada em ambiente descartável

Construa a API e, no Ubuntu/WSL, execute na raiz do projeto.

```sh
node scripts/build-enem-postgres.mjs
bash scripts/test-enem-postgres.sh --serve
```

O executor mantém um banco sintético em diretório temporário e a API abertos durante a sessão. Ao encerrar com Ctrl+C, remove o banco. Em outro terminal PowerShell, na mesma pasta, inicie a interface.

```powershell
$env:VITE_ENEM_SELF_HOSTED = 'true'
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort
```

Abra http://127.0.0.1:5173/cadastro. A interface usa cookie HttpOnly no mesmo domínio e o proxy local /api/enem. O proxy preserva Origin e a API valida a origem configurada em FOCLI_ENEM_ORIGIN, padrão http://127.0.0.1:5173 neste executor.

O modo local substitui a experiência da raiz pelas telas de estudo ENEM. A conta e o histórico são carregados num snapshot transacional. A API confere o ID de conta esperado antes de gravar ou sair, protegendo abas com sessão antiga. Atualizações de sessão anteriores à gravação são descartadas. Eventos entre abas e retorno do foco atualizam os dados. O reenvio de uma resposta mantém requestId e alternativa para evitar duplicação.

O catálogo exibido continua vindo do módulo editorial versionado. O servidor usa sua cópia importada no banco para corrigir as respostas. O acesso Plus é definido pelo administrador exclusivamente em contas sintéticas durante o teste.

## Desenvolvimento local

Crie um banco exclusivo chamado focli_enem_local em PostgreSQL local. A inicialização requer uma conexão administrativa capaz de criar schema e role. Configure a variável FOCLI_ENEM_DATABASE_URL somente no ambiente do servidor e execute uma vez.

```sh
node .output/enem-postgres/api.mjs init
node .output/enem-postgres/api.mjs serve
```

O primeiro comando cria o esquema e importa o catálogo em uma transação. Uma segunda inicialização aborta preservando o banco existente. A porta HTTP padrão é 55442 e pode ser definida com FOCLI_ENEM_PORT.

## Contrato HTTP

Todos os POST usam Content-Type application/json e Origin igual a http://127.0.0.1:55442. A sessão é enviada por cookie HttpOnly e SameSite=Strict. O teste Node mostra o fluxo completo.

| Operação     | Endpoint       | Conteúdo                                                      |
| ------------ | -------------- | ------------------------------------------------------------- |
| Criar conta  | POST /register | email e password, mínimo de 12 caracteres                     |
| Entrar       | POST /login    | email e password                                              |
| Sair         | POST /logout   | objeto vazio                                                  |
| Ver conta    | GET /me        | ID e permissão Plus da sessão                                 |
| Catálogo     | GET /questions | questões sem gabarito e explicação                            |
| Responder    | POST /attempts | requestId UUID, questionId e selected de 0 a 4                |
| Histórico    | GET /attempts  | tentativas da sessão                                          |
| Caderno Plus | GET /errors    | histórico das questões erradas, incluindo acertos posteriores |

O servidor define identidade, horário, gabarito e correção. Reenvios com requestId igual retornam o registro salvo. Reuso com outra questão ou alternativa retorna conflito. As tentativas são append-only e o limite Free é serializado por conta. Apenas o administrador do banco concede plus_until. O teste concede Plus exclusivamente à fixture sintética.

As consultas da API executam como focli_enem_api, com privilégios limitados. O contexto RLS é definido dentro de cada transação após validar a sessão. Credenciais do banco e hashes de sessão ficam no servidor.

## Próxima etapa de hospedagem

Escolher um servidor e orçamento, criar usuário PostgreSQL de login com privilégios mínimos, configurar TLS e HTTPS, backups externos com restauração periódica, monitoramento e atualização. Depois, preparar o acesso da interface hospedada e completar verificação de e-mail e recuperação de conta. O bloqueio de acesso remoto desta etapa deve ser revisado nesse trabalho. O limitador atual é destinado a um processo local.

O dump contém credenciais derivadas e sessões. Trate backups reais como dados privados, com controle de acesso, criptografia e retenção definida.

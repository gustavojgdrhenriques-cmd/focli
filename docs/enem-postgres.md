# PostgreSQL próprio do Focli ENEM

Esta primeira etapa fornece um banco SQL e uma API local independentes de serviços gerenciados. O serviço importa os 642 itens do catálogo existente e possui contas, sessões e tentativas próprias. O protótipo aceita somente PostgreSQL local e serve HTTP em 127.0.0.1.

A interface atual do site ainda usa o login existente e o histórico no navegador. A API desta etapa permite validar a base da futura integração e recuperar o mesmo histórico por duas sessões de login. A interface de cadastro, envio de e-mail, recuperação de senha e sessões precisam ser integrados antes de disponibilizar esse fluxo aos estudantes.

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

Escolher um servidor e orçamento, criar usuário PostgreSQL de login com privilégios mínimos, configurar TLS e HTTPS, backups externos com restauração periódica, monitoramento e atualização. Depois, integrar a interface e completar verificação de e-mail e recuperação de conta. O bloqueio de acesso remoto desta etapa deve ser revisado nesse trabalho. O limitador atual é destinado a um processo local.

O dump contém credenciais derivadas e sessões. Trate backups reais como dados privados, com controle de acesso, criptografia e retenção definida.

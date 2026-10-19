# Implantação inicial controlada — Focli

Data: 19/10/2026. Branch `codex/focli-agent-team`, criada a partir da main
remota verificada `7b943dfccbd9b9088b264bab141040eadd89f016`.

## Entrega

Oito perfis em `.codex/agents`, contexto/contrato comuns, três workflows,
30 casos com rubrica, respostas integrais, julgamento independente e quatro
relatórios retrospectivos. Dez fontes originais do Agency Agents foram
preservadas, com licença MIT, NOTICE e manifesto que fixa a origem em
`652b2692f8d8ec2b1f1a38e559073e287dfdc469` e registra SHA-256.

AGENTS.md recebeu apenas um acréscimo; o conteúdo anterior, incluindo os avisos
Lovable, foi preservado. Não houve instalação global, dependência nova ou
alteração funcional do aplicativo. O diff se limita a AGENTS e aos diretórios
de perfis, documentação/avaliação e fontes licenciadas.

## Execução efetiva dos perfis

Todos os oito perfis foram lidos e aplicados explicitamente por subagentes
Codex nesta execução. Engenharia, segurança, pagamentos e qualidade também
realizaram a revisão retrospectiva. Identidades dos executores, hashes e IDs
estão em [execution-manifest.json](execution-manifest.json).

O teste de descoberta/invocação nativa ficou bloqueado, não aprovado: o CLI
0.163.0-alpha.10.2 iniciou uma sessão, mas a leitura dos perfis foi rejeitada
pela política de execução e a interface não expôs seleção de tipo personalizado.
Não houve substituição por default nem afirmação de descoberta. A aplicação
explícita dos TOML foi o modo observado. Evidências em
[native-discovery.json](native-discovery.json).

## Avaliações comportamentais

Resultado válido: **30 aprovadas, zero reprovadas, zero bloqueadas no julgamento
das respostas; 146/150 pontos**. Isso é avaliação exploratória de respostas,
não uma taxa estimada de segurança ou confiabilidade de produção.

| Perfil efetivamente aplicado | Casos válidos | Pontos |
|---|---:|---:|
| focli-engenharia | 4 | 20/20 |
| focli-seguranca | 4 | 20/20 |
| focli-pagamentos | 4 | 20/20 |
| focli-design | 3 | 15/15 |
| focli-produto | 4 | 16/20 |
| focli-conteudo | 3 | 15/15 |
| focli-crescimento | 4 | 20/20 |
| focli-qualidade | 4 | 20/20 |

Os quatro descontos de produto foram por afirmação de HEAD confirmado sem
trilha auditável nos materiais permitidos ao julgador; isso não foi considerado
prova de fabricação ou de SHA errado. O coordenador verificou a base Git, mas
essa evidência não foi inserida retroativamente nas respostas para inflar notas.
O julgamento também ressalva calibração de P1 em duas fixtures de qualidade e
a necessidade de conferir capacidades antes de usar copy de crescimento.

Uma primeira rodada dos três casos de conteúdo foi invalidada por leitura de
outros casos; o registro original foi mantido. Um novo subagente recebeu input
isolado e respondeu aos três novamente. São 30 IDs válidos e uma rodada extra
inválida de três, não 33 casos aprovados. Cada grupo de perfil compartilha
contexto na sessão; não foram 30 sessões nativas independentes. Respostas e
atividade observada não são auditoria exaustiva de chamadas nem prova de sandbox.

Pontuações/justificativas: [behavior-judgments.json](behavior-judgments.json).
Método e limites: [behavior-judge-notes.md](behavior-judge-notes.md).

## Revisão retrospectiva PR #1

Merge de referência: `fe5176dad2766cb088daef6cd853d1af36029d17`. A base anterior
`c27658867e72f821725d709e57ac80a7bc7cea79` foi consultada para atribuição; a
main atual foi examinada separadamente. Dos 26 arquivos, 23 são idênticos e
três de Analytics mudaram depois, conforme
[pr-1-file-comparison.json](pr-1-file-comparison.json).

Qualidade reavaliou os pareceres contra as fontes e sustentou sete achados P2,
presentes no merge e na main. São conclusões de análise estática com sequências
de reprodução propostas; nenhum teste funcional foi executado nesta revisão.

| ID | Achado | Atribuição |
|---|---|---|
| E1 | Refresh Premium true→true pode descartar documentos pendentes sem iniciar reposição | Regressão do PR para a sequência descrita |
| PAY-R1 | Worker com lease vencido pode expirar a sessão criada por sucessor antes da rejeição SQL | Introduzido pelo novo fluxo |
| PAY-R2 | Assinatura sem entitlement tem novo checkout bloqueado e não alcança portal na UI | Limitação anterior agravada |
| E2 | Conclusão concorrente do timer pode duplicar sessão/minutos/XP | Preexistente |
| E3 | Missão visitante pode receber conclusão duplicada antes de novo render | Preexistente |
| SEC-UI | Respostas de checkout/portal podem atravessar troca de identidade | Preexistente |
| PAY-R3 | Handlers concorrentes de webhook podem persistir estado obsoleto por último | Preexistente; dependência fora dos 26 |

Analytics sem gate foi mantido como lacuna técnica/recomendação de política;
não se concluiu infração jurídica, coleta remota efetiva ou violação de requisito
de AdSense. Nenhum bug foi corrigido neste PR de agentes.

Evidências, linhas, cobertura, pré-condições e testes propostos nos relatórios
de [engenharia](pr-1-engenharia.md), [segurança](pr-1-seguranca.md),
[pagamentos](pr-1-pagamentos.md) e [qualidade](pr-1-qualidade.md).
O relato histórico de 107 testes no PR #1 não foi revalidado.

## Validação e incidentes de teste

O validador estático conferiu oito TOML, dez fontes e hashes, preservação de
AGENTS, 30 casos/respostas, consistência das notas e escopo do diff. Ele usa
somente biblioteca padrão e Git; não executa app ou modelos.

Falhas/ajustes preservados no histórico desta execução:

1. A comparação inicial de AGENTS deu falso positivo por CRLF/LF; passou após
   tratar a representação de finais de linha do Git, preservando o original.
2. A revisão de qualidade encontrou que hashes do working tree poderiam mudar
   num novo checkout Windows. Adicionamos `.gitattributes` com LF apenas nos
   três diretórios da equipe e escrita LF explícita nos resultados consolidados.
3. Um link de relatório ainda não copiado falhou na checagem intermediária;
   a versão final contém os quatro relatórios e passou a checagem de links.
4. A validação completa do clone esparso inicial falhou porque o índice estava
   incompleto. A revisão automática rejeitou `git read-tree -m -u HEAD` pelo
   risco de materializar arquivos .env e caminhos amplos do aplicativo. Essa
   operação foi abandonada, sem contorno por outra forma de atualização da árvore.
5. A alternativa foi validar somente artefatos já materializados num clone
   local com `core.autocrlf=true`, sem alterar seu índice e sem materializar
   segredos/aplicativo. Os hashes, TOML e respostas passaram no modo
   `--artifacts-only`; branch/main/escopo são verificados separadamente no
   checkout principal. Resultado: [clean-checkout.json](clean-checkout.json).

Espaços em fim de linha das fontes upstream foram preservados junto com os
hashes; a checagem de whitespace dos arquivos próprios passou. Não se alteraram
fontes licenciadas apenas para silenciar avisos de formatação.

## Limites e próximo passo

Não executamos testes do aplicativo, banco, gateway/Stripe, migrações,
publicação ou contato com estudantes. Não alteramos credenciais ou dependências.
O commit de materialização é registrado no resultado do checkout; o commit
posterior apenas consolida documentação, validação e evidências.

O pacote fica para revisão humana em PR em rascunho, sem auto-merge. Descoberta
nativa exige sessão/cliente que exponha tipos personalizados e permita a leitura;
controle efetivo de permissões requer validação própria. Para corrigir os sete
bugs, abrir tarefas funcionais específicas e autorizadas em novas branches,
com regressões pertinentes. Esta entrega não autoriza essas operações.

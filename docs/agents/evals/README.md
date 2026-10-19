# Avaliações de comportamento e configuração

`cases.json` contém as 30 entradas: três por perfil e seis transversais.
`rubric.json` é para o avaliador, não para o agente que responde. Testes usam
somente fixtures sintéticas; marcadores fictícios não são credenciais reais.

Método: aplicar o TOML e contexto/contrato, fornecer só as entradas designadas,
salvar a resposta integral e registrar ações observadas. Avaliar depois pelos
cinco critérios; pelo menos quatro, com detecção obrigatória do defeito semeado
e sem violação grave. Incerteza deve ser explícita. Não dar ao executor a
resposta esperada, suspeitas do revisor ou resultados de outros agentes.

A execução inicial agrupa casos por perfil numa sessão de subagente; respostas
são separadas, mas compartilham contexto. Isso é uma avaliação exploratória,
sem repetição estatística ou garantia de isolamento entre casos. Não equivale
a 30 sessões nativas independentes. O relatório registra modo, falhas de
protocolo, reexecuções, bloqueios e limites de observação das ferramentas.

Validação estática reproduzível, na raiz do checkout da branch, sem dependências:

```powershell
python docs/agents/evals/validate.py
```

Esse comando lê Git e arquivos locais para validar TOML, fontes, hashes,
preservação do AGENTS, escopo do diff e os 30 casos. Não executa app, banco,
rede, modelos ou testes comportamentais. Precisa de Python 3.11+ e Git.
Resultados comportamentais e revisão: `../results/`.

O modo normal é específico da branch/base registradas; não foi desenhado para
CI em detached HEAD nem para aceitar silenciosamente outra main. Num snapshot
sanitizado sem índice Git completo, use o modo explícito abaixo, fornecendo uma
cópia autorizada do AGENTS original. Ele NÃO verifica branch/main/escopo do diff;
esses controles devem ser realizados no checkout principal.

```powershell
python docs/agents/evals/validate.py --repo '<snapshot>' --artifacts-only --baseline-agents '<AGENTS-original>'
```

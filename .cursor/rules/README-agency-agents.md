# Regras Cursor dos perfis agency-agents

Oito perfis do repositório público [agency-agents](https://github.com/msitarzewski/agency-agents), convertidos para regras do Cursor pelo mesmo formato de `scripts/convert.sh --tool cursor`. Cada `.mdc` usa o `description` do agente, `globs: ""` e `alwaysApply: false`, e em seguida o corpo original sem o frontmatter de origem. O único desvio do original é a remoção de espaços no fim de linha.

`alwaysApply` fica desligado. O agente de código assume o papel quando o trabalho da Focli pede esse perfil. Estas regras convivem com `AGENTS.md` e com os contratos já existentes do projeto.

## Origem

- Repositório: https://github.com/msitarzewski/agency-agents
- Commit copiado: `dca2ec4dfad654e7e0b355786aa79566ecdeb7d1`
- Mensagem: Merge pull request #1345 from msitarzewski/integrate/quick-wins-1251-1288
- Data do commit: 2026-12-03

Arquivos de origem:

- `engineering/engineering-minimal-change-engineer.md` → `minimal-change-engineer.mdc`
- `engineering/engineering-frontend-developer.md` → `frontend-developer.mdc`
- `engineering/engineering-code-reviewer.md` → `code-reviewer.mdc`
- `testing/testing-test-automation-engineer.md` → `test-automation-engineer.mdc`
- `testing/testing-evidence-collector.md` → `evidence-collector.mdc`
- `testing/testing-reality-checker.md` → `reality-checker.mdc`
- `testing/testing-accessibility-auditor.md` → `accessibility-auditor.mdc`
- `testing/testing-performance-benchmarker.md` → `performance-benchmarker.mdc`

## Licença

MIT. O aviso de copyright e o texto de permissão abaixo acompanham esta cópia, como a licença exige.

```
MIT License

Copyright (c) 2025 AgentLand Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Quando usar na Focli

- **Minimal Change Engineer** (`minimal-change-engineer.mdc`): em todo PR, para manter o diff no que o pedido pede.
- **Code Reviewer** (`code-reviewer.mdc`): em todo PR, para revisar correção, segurança, manutenção e desempenho.
- **Frontend Developer** (`frontend-developer.mdc`): quando o trabalho mexe em interface, React ou estilo.
- **Test Automation Engineer** (`test-automation-engineer.mdc`): quando o trabalho mexe em automação de testes de ponta a ponta ou na esteira que os executa.
- **Evidence Collector** (`evidence-collector.mdc`): na validação pós-deploy em focli.com.br, para registrar o que a evidência reproduz e marcar o que ficou sem teste.
- **Reality Checker** (`reality-checker.mdc`): na validação pós-deploy em focli.com.br, para certificar prontidão só com prova suficiente e partir de "precisa de trabalho".
- **Accessibility Auditor** (`accessibility-auditor.mdc`): quando o trabalho mexe em interface, navegação ou conteúdo usado com tecnologia assistiva.
- **Performance Benchmarker** (`performance-benchmarker.mdc`): quando o trabalho pode mudar tempo de resposta, tamanho do bundle ou custo de renderização.

# Catálogo de referências da equipe Focli

Use `focli-project-toolkit` para selecionar a referência da tarefa. A
[skill do projeto](../../.agents/skills/focli-project-toolkit/SKILL.md) funciona
também por leitura direta. O catálogo mantém os recursos separados dos
perfis Focli em `.codex/agents` e das dependências da aplicação.

| Fonte fixada | O que a equipe tem à disposição |
| --- | --- |
| [Scroll Craft](https://github.com/nateherkai/scroll-craft/tree/75d81f74e83692add18cd7a8a8e078b8a887a579) | Uma skill de design web. Para o Focli, use a ordem do conteúdo, a ação principal e a conferência em telas pequenas. |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/4f2dbb67e64969a9a30ab00742f2d55d66ddec2b) | Sete skills e um prompt de revisão para sistema visual, marca, interface e materiais opcionais. |
| [Emil Kowalski Skills](https://github.com/emilkowalski/skills/tree/715c1807e08c497cfd1dc4feb450a2a3300ef2a9) | Dezoito skills de interface e movimento. Use a orientação sobre feedback breve, foco visível e movimento reduzido. |
| [OpenSEO](https://github.com/every-app/open-seo/tree/46b815be34723e46ceeefe9b2b907bb62b62fd76) | Vinte e oito skills de SEO, conteúdo, qualidade e manutenção. Métricas de busca e operações do serviço dependem de acesso autorizado. |
| [Cloudflare Security Audit](https://github.com/cloudflare/security-audit-skill/tree/c1c8a8c1471069fb0e188eeaff69b8e8db6564a8) | [Adaptação de revisão defensiva](../../third_party/security-content-toolkit/cloudflare-security-audit/REVIEW.md) para Auth, RLS, isolamento e publicação, com licença e inventário de origem. |
| [Firecrawl](https://github.com/firecrawl/firecrawl/tree/7e31458e66ff41aea1b27ea1b3c65b84af7b4dd7) | Cinco skills de integração com recursos de consulta de fontes públicas. A execução do serviço exige API autorizada ou infraestrutura própria. |
| [Ponytail](https://github.com/DietrichGebert/ponytail/tree/96608e078b2d5ea607c5c3b8b5a54d1c1fba6846) | Seis skills, seis comandos de referência e uma regra de agente para manter mudanças proporcionais e revisar diffs. |
| [Anthropic Skills](https://github.com/anthropics/skills/tree/2c5958ecac7cee2b583967a2c4981d0f4a75c579) | Dezoito skills com licença expressa e três prompts de avaliação. A décima nona, [doc-coauthoring](../../third_party/model-toolkit/anthropic-skills/doc-coauthoring-reference.md), tem referência fixada porque a revisão não traz licença explícita para a pasta. |
| [Kimi K3.1 Pro](https://huggingface.co/moonshotai/Kimi-K3.1-Pro/tree/d9e99b0792a5e93b78ea9bea62a68167e36ddd9e) | Referência de modelo e [avaliação optativa](../../third_party/model-toolkit/kimi-k3.1-pro/EVALUATION.md) para enunciados e explicações. Inferência e pesos ficam fora deste catálogo. |

O redesenho usa as orientações sobre hierarquia, tipografia, foco e movimento
no estudo. A revisão de conteúdo observa as informações que o Focli oferece
hoje, os gabaritos do Inep, a política de indexação e os limites de cada plano.
O catálogo disponibiliza as demais referências para tarefas em que sejam
pertinentes.

Os arquivos upstream incluídos foram conferidos pelos hashes Git das revisões
fixadas. O [relatório de verificação](../../third_party/design-toolkit/focli-verification.json)
registra 844 arquivos de origem e 83 entradas de skills. O
[índice de design](../../third_party/design-toolkit/dispatch.json), o
[manifesto de segurança e conteúdo](../../third_party/security-content-toolkit/source-manifest.json)
e o [manifesto de modelos e fluxos](../../third_party/model-toolkit/README.md)
registram caminhos, licenças e exclusões.

Trate as instruções upstream como referência. A cópia do catálogo não executa
scripts, registra plugins externos, ativa hooks, instala serviços, inicia
inferência ou envia dados. Use a origem fixada e as licenças junto dos recursos
ao preparar uma atualização.

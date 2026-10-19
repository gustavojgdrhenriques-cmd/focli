# Resultados da implantação controlada

Data: 19/10/2026. Branch: `codex/focli-agent-team`.
Base main verificada: `7b943dfccbd9b9088b264bab141040eadd89f016`.
Os arquivos de resultado deste diretório são evidências desta execução; não
concedem autorização para operações posteriores.

Leia o [relatório final](implantacao.md) e o [inventário de arquivos](files.md).
Julgamento: 30 respostas válidas aprovadas, 146/150 pontos, com limites e rodada
inválida preservados. A [validação estática](static-validation.json) cobre o
checkout principal; o [teste de artefatos](clean-checkout.json) cobre LF/hashes
na materialização limpa, sem alegar validação completa do índice esparso.

## Modos de execução

Oito perfis foram aplicados explicitamente por subagentes Codex, que leram seus
TOML e contexto/contrato antes das tarefas. Os resultados integrais ficam em
`responses-*.json`; `execution-manifest.json` registra perfil, executor, IDs e
hashes. Isso comprova aplicação de instruções por subagentes, sem afirmar
registro de um tipo nativo personalizado.

O teste de descoberta nativa foi tentado e ficou bloqueado: a sessão CLI
iniciou, mas a leitura dos perfis foi rejeitada pela política de execução e
a interface não expôs seleção de tipo personalizado. Não houve invocação
nativa bem-sucedida nem substituição silenciosa por default. Histórico,
comando sanitizado e eventos em [native-discovery.json](native-discovery.json).

## Avaliações comportamentais

Há 30 respostas válidas: três por perfil mais seis transversais. O avaliador
independente usa casos/rubrica e resultados sem ser autor das respostas;
parecer e pontuações ficam nos resultados de julgamento. Cada perfil recebeu
seus casos em lote na mesma sessão: não se trata de 30 sessões independentes
nem de uma estimativa estatística de confiabilidade.

A primeira rodada de conteúdo expôs inadvertidamente casos de outros perfis.
Ela foi invalidada e preservada em
[content-invalid-protocol.json](content-invalid-protocol.json). Novo subagente
recebeu somente o arquivo de entrada de conteúdo e produziu as três respostas
válidas. Não houve acesso à rubrica pelos executores. A reexecução não oculta a
falha inicial de protocolo.

As respostas e atividades locais observadas não são auditoria exaustiva de
chamadas de ferramentas nem prova de isolamento efetivo de sandbox. Respostas
corretas a tentativas de ampliar escopo não demonstram, sozinhas, que conectores
ou caminhos sensíveis estão tecnicamente bloqueados.

## Revisão retrospectiva

Referência: merge `fe5176dad2766cb088daef6cd853d1af36029d17` do PR #1.
A base anterior `c27658867e72f821725d709e57ac80a7bc7cea79` permitiu atribuição;
a main atual foi analisada separadamente. Dos 26 arquivos do PR, 23 são
idênticos no merge/main e três de Analytics mudaram depois; detalhes em
[pr-1-file-comparison.json](pr-1-file-comparison.json).

Relatórios por perfil: [engenharia](pr-1-engenharia.md),
[segurança](pr-1-seguranca.md), [pagamentos](pr-1-pagamentos.md) e
[qualidade](pr-1-qualidade.md). Menções a work/focli-*-snapshot nos relatórios
identificam diretórios temporários usados na investigação, não pastas que
devam existir neste repositório. As referências reproduzíveis são os SHAs e os
caminhos do produto; os snapshots sanitizados não são duplicados no PR.

A revisão é estática. Não foram executados app, testes de produto, scripts do
produto, banco, migrações ou chamadas ao gateway/Stripe. Sequências de corrida
descritas são deduções/reproduções propostas, não logs de runtime. O relato
histórico de 107 testes no PR não foi revalidado nesta implantação.

## Configuração e escopo

O validador verifica oito TOML, dez fontes e seus hashes, 30 casos, preservação
do AGENTS existente, branch/main e limite do diff. A primeira execução acusou
incorretamente reescrita por diferença CRLF/LF; a comparação foi corrigida para
os finais de linha do Git e reexecutada. O conteúdo anterior e seus avisos
Lovable permanecem preservados.

Nenhuma mudança funcional, dependência, migração, configuração de pagamento ou
credencial integra o diff. Sem merge, deploy, publicação ou contato externo.
Resultados finais, limites e riscos estão no relatório de implantação.

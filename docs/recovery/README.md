# Recuperação seletiva PAY-R1 + E1

Base real:cf7bf18392f5f0328f30833aedb6e9c5552a8482.
Branch:codex/focli-pay-r1-e1-recovery. Nenhum merge ou alteração da main.
Os resultados desta recuperação são separados dos pareceres históricos do PR9.

## Decisão de recuperação

A=34af022 após PR6/7; B=ed253fc após PR8; C=cf7bf18 atual;
D=2ab502b conteúdo auditado PR9. Os17arquivos de B→C foram inventariados com
hashes das quatro referências e classificação/justificativa por arquivo.
[Inventário](inventory.json) e [plano apresentado antes das edições](selective-plan.md).

O commit698be7a partiu do snapshot13fe52a e modificou somente quatro opcionais
RPC. A árvore do mergecf7 é idêntica a698, reintroduzindo o snapshot antigo.
A recuperação não faz revert/checkout do snapshot inteiro: aplica patches
específicos do inventário, reintroduz garantias perdidas e mantém a intenção
legítima da correção dos opcionais por omissão real dos campos ausentes.
Seis testes extras com serialização do SDK conferem null/undefined/strings vazias.

## Proteções e provas

PAY-R1 volta a registrar intenção antes de efeitos externos, coordenar workers
no banco, manter tentativa/chave/parâmetros, cercar respostas antigas e bloquear
ambiguidades. E1 volta a agrupar revalidações, preservar leituras lentas válidas,
cancelar leituras pendentes por prazo/identidade, rejeitar resultados obsoletos
e invalidar snapshots anteriores a save/delete.

A migração0006 original é necessária para essas intenções; catálogo termina
em0006 e Drizzle descobre os mesmos sete SQL. Não houve nova coluna além das
três já auditadas nem alteração de migrações0–5. A prova local de upgrade aplica
0–5, cria três reservas sintéticas e aplica0006 em transação, preservando todos
os campos anteriores, inicializando intenção emNULL, mantendo RLS/grants e
verificando pin/commit na RPC sob service_role.

Não se conhece o estado hospedado:0006 não é idempotente e não deve ser
reaplicada às cegas. Ledger de migrações/esquema/backup precisam de consulta
futura autorizada, sem executar bootstrap de testes em ambiente compartilhado.

Antes do reparo foram executados C2/C3 e um caso E1 de leitura lenta: os três
falharam na base atual. O filtro diagnóstico não selecionou42outros casos;
essa execução não é conjunto obrigatório aprovado e seu log foi preservado.

Os resultados atuais estão em [validation.json](validation.json); a revisão
independente estará em [quality-review.md](quality-review.md). Os arquivos
docs/pay-r1-final-* e seus JSONs recuperados são históricos, com escopo explícito.

## Preservação e PRs existentes

AGENTS/Lovable, migrações0–5, preços, parâmetros financeiros, regras de
reassinatura, gateway, portal/webhook, autorização server-only, dependências e
bun.lock permanecem preservados. Nenhum segredo ou dado real foi acessado.
Não há liberação automática, endpoint administrativo ou ferramenta de cobrança.

O PR9 continua intacto. A proposta consolidada incorpora suas correções em uma
branch a partir da main real e o substitui tecnicamente para esta revisão;
encerrar ou alterar o PR9 depende de autorização humana separada.

## Limites e preparação de integração

Os riscos de worker antigo, customer legado incorreto e inflight morto continuam
descritos no [runbook](../pay-r1-reconciliation.md) e
[rollout/rollback](../pay-r1-rollout.md). Não foram resolvidos com limpeza por tempo.
A [proposta de proteção da main](main-protection-proposal.md) não foi aplicada:
exige decisão sobre PRs obrigatórios, checks reais, revisão crítica e sync do app.

Antes de integrar: confirmar main sem novo delta, comparar hashes/candidato,
revisar o parecer e coordenar o sistema externo conectado. Se main avançar,
reavaliar sua combinação e repetir verificações pertinentes. Nenhuma aprovação
deste documento autoriza merge, deploy, migração hospedada ou operação financeira.

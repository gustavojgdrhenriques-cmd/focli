# Recuperação PAY-R1 + E1 — revisão independente

Data: 20/10/2026. Perfil aplicado: `focli-qualidade`.
Base inspecionada: `cf7bf18392f5f0328f30833aedb6e9c5552a8482`.
Branch: `codex/focli-pay-r1-e1-recovery`.

## Decisão

**APROVÁVEL PARA REVISÃO HUMANA**, limitado à árvore identificada pelos quinze
hashes em `qualidade-source-hashes.json`. Não reproduzi defeito bloqueante no
protocolo homogêneo recuperado, com mapeamentos íntegros e as pré-condições
documentadas. Esse parecer não autoriza merge, deploy ou migração hospedada.

**A ativação operacional continua bloqueada até comprovação de seus portões.**
Os riscos Q8/Q9 foram reproduzidos nesta árvore. É obrigatório encerrar todos os
workers antigos, conferir o legado e verificar o estado/histórico da migração
antes de qualquer ativação futura autorizada. Manter bloqueadas as operações
inconclusivas é parte da segurança, não uma garantia de recuperação automática.

## Independência e comparação

Li o pedido integral, AGENTS.md, o perfil, o plano prévio, diffs, código de checkout,
reservas, store Premium, migração e contratos. Inspecionei os executores e o
bloqueador de rede antes de executá-los. Não alterei produto ou testes do autor,
não consultei segredos nem produção e não realizei ações financeiras.

Conferi independentemente a ancestralidade: a árvore da base cf7 é igual à do
commit externo 698be7a. Contra o ancestral 13fe52a, esse commit contém somente
quatro alterações de opcionais RPC. A convergência para uma árvore antiga explica
tecnicamente a perda de proteções; não permite atribuir intenção ao autor.

Comparei os bytes normalizados do checkout, wrapper, store E1, tipos Supabase,
SQL0006 e catálogo com PR9/2ab502b. São iguais ao conteúdo auditado; a comparação
não foi usada como substituta dos testes novos. O wrapper usa conditional spreads,
preservando a omissão de argumentos nullish, strings vazias e valores explícitos.
O SDK real com fetch interceptado comprovou esse wire na execução desta revisão.
Nenhuma outra funcionalidade legítima foi identificada no delta externo.

Evidência: `qualidade-comparacao-independente.json`. O inventário individual das
17 alterações foi examinado em `qualidade-observacoes-iniciais.md`; a decisão
seletiva está no plano e em `inventory.json`, sem revert ou escolha de arquivo
inteiro como resolução de conflitos.

## Testes executados pela qualidade nesta árvore

- `directed__qualidade`: **117/117**, zero falhos, pulados ou TODO.
  Nove arquivos, incluindo C1–C12/R, wire RPC, pagamentos e E1/isolamento do store.
- `qualidade-adversarial-recovery`: **9/9 asserções**, zero puladas. Essas nove
  não entram no total da suíte do produto.
- `postgresql-qualidade-recovery`: **29/29**, zero falhos ou pulados. PostgreSQL
  17.11 real em `127.0.0.1:53964`, banco exclusivo `focli_premium_test`, SCRAM,
  diretório temporário `focli-premium-tests.d54da2198b02a50b8d75cf97`. Identidade e
  diretório conferidos, migrações 0000–0006 reais, RPC sob service_role, RLS e
  rejeição anon/authenticated, stop exit0 e cleanup=true. Nenhuma tentativa de
  rede externa registrada.

O conjunto E1 executado cobre respostas obsoletas, A→B→A, revogação, documentos
aguardando confirmação de entitlement, save/delete durante revalidação, leituras
fora de ordem, coalescing de foco/realtime/intervalo e recuperação após timeout
de RPC que ignora AbortSignal. Li as asserções; não inferi cobertura pelo nome.

Os ensaios independentes foram copiados com hashes da auditoria anterior e
reexecutados com alias apontando para **esta árvore de recuperação**. Assim,
reutilizar a fonte não reutiliza o resultado histórico. O transporte é sintético;
a prova SQL será registrada separadamente. Reprodução:

```text
python outputs/focli-recovery-validation/ensaios-independentes/reexecutar.py qualidade-nova-rodada
```

| Ensaio | Ataque/falha tentada | Resultado observado agora |
|---|---|---|
| Q1 | Morte antes dos três tipos de POST; sete dias | Intenções permanecem inflight; nenhum novo efeito. |
| Q2 | Efeito aplicado, save falha e uncertain indisponível | Um único objeto; sucessor bloqueado. |
| Q3 | Replay com 20h ou 72h | Bloqueado antes de novo efeito. |
| Q4 | Recuperação concorrente, TTL e plano/email novos | Primeiro resolve parâmetros originais; concorrente sem efeito. |
| Q5 | Alvo de expire incerto passa a complete | Sem novo expire, create ou rotate. |
| Q6 | Reserva de ambiente divergente | Rejeitada antes de atingir o transporte. |
| Q7 | Legado sem metadata da tentativa | Bloqueado sem expiração por suposição. |
| Q8 | Worker antigo retoma após worker novo | **Dano reproduzido:** antigo expira sessão sucessora. |
| Q9 | Customer incorreto inserido em fixture privilegiada | **Risco reproduzido:** checkout utiliza customer salvo incorreto. |

Q8/Q9 são asserções que demonstram riscos, não aprovações dessas condições.
Q9 não demonstra que usuário comum possa modificar a tabela protegida. A
drenagem integral dos workers antigos e a validação do legado são portões
obrigatórios de futura ativação, mesmo que o código seja integrado.

## Migração e upgrade

Inspecionei o novo `scripts/test-checkout-upgrade-isolated.mjs` antes de executar
SQL. Ele verifica loopback, diretório temporário/data_directory e cria banco novo
com nome fixo; não adota ou limpa banco existente. Aplica 0000–0005, insere três
reservas sintéticas distintas e aplica 0006 em transação. As asserções comparam
todas as colunas antigas antes/depois, verificam os três novos campos nulos,
RLS/grants, quatro claims concorrentes sob pin após TTL e commit do resultado
somente pelo proprietário. Confirmei o JSON de cinco verificações aprovadas no
log `postgresql-upgrade/bootstrap.log`, executado pelo coordenador; essa execução
de upgrade não é atribuída à qualidade. A qualidade executou separadamente as
29 asserções SQL no bootstrap completo desta árvore.

O teste de descoberta usa `readMigrationFiles` real e compara sete hashes/ordem
com todos os SQLs lidos pelo bootstrap. Não conecta ao Drizzle hospedado nem
presume que a migração possa ser aplicada novamente em esquema já atualizado.

## Evidências finais do coordenador auditadas

Li os comandos, logs e JSONs finais sem atribuí-los a execução própria:

| Verificação | Resultado conferido |
|---|---|
| TypeScript | exit0 em `typescript__recovery.command.json`. |
| Direcionados do coordenador | 117/117, zero falhos/pulados. |
| SQL do coordenador em upgrade | 29/29, zero falhos/pulados. |
| Suíte completa `full-upgrade` | **187/187**, zero falhos/pulados. Inclui os 29 SQL reais. |
| Probe de upgrade no bootstrap final | **5/5**, zero falhos/pulados, três reservas legadas preservadas. É separado dos 187 Vitest. |
| Lint `lint__final` | 12 arquivos autorais: zero erros e um aviso preexistente de react-refresh no store, linha 675. |
| Vite/Nitro | Build exit0 em `build__recovery.command.json`. |
| Diff de arquivos rastreados | Executei `git diff --check`: exit0. O coordenador deve conferir também os novos arquivos após stage. |

A suíte completa usou PostgreSQL real no cluster exclusivo
`focli-premium-tests.3e2d9e5c2e9c16a720ad84e0`, porta 61685. O manifest final
confirma stop exit0, cleanup=true e nenhuma tentativa externa registrada.

O lint integral de `src/integrations/supabase/types.ts` **não está aprovado**.
Conferi `generated-types-lint-comparison.json`: base real cf7 e árvore atual têm
os mesmos 295 erros de prettier; não surgiram erros novos. O lint semântico tem
exit0 com override somente na CLI; a configuração do repositório não mudou.

Congelei independentemente quinze hashes, incluindo o script de upgrade depois
da formatação. Comparei com cf7 sete arquivos protegidos: AGENTS, package.json,
bun.lock, payments.functions, stripe.server, premium.functions e bootstrap
original. São idênticos. O lock é omitido pela materialização sparse: conferi o
flag skip-worktree e o blob do índice, sem alegar leitura de arquivo inexistente.
Também confirmei que o diretório do meu cluster já não existe.

Os três casos vermelhos do baseline são demonstração histórica da falha da
main nesta investigação, não uma execução final falha. Os demais casos não
selecionados pelo filtro do baseline não são o conjunto obrigatório. Os conjuntos
obrigatórios finais acima foram realmente executados sem falhas ou pulados.

## Limites que a recuperação não remove

- Intenção inflight de processo morto permanece bloqueada até reconciliação
  autorizada; não existe desbloqueio financeiro temporal automático.
- A migração 0006 é aditiva, mas não idempotente para reaplicação cega. Estado e
  histórico hospedados não foram consultados; qualquer execução futura requer
  conferência autorizada de esquema/hash e histórico, sem reaplicar por suposição.
- O banco seleciona ambiente; a RPC aceita userId somente na fronteira
  service_role. A autorização pública continua no middleware/handler autenticado.
  Dados privilegiados legados incorretos não ganham integridade por mera RLS.
- O bloqueador limita formas de rede do processo Node; não é firewall do sistema
  nem certificação do gateway real, JWT ou PostgREST hospedados.
- C11 verifica duas ordens determinísticas, sem alegar todas as permutações.
- A correção não evita que integração externa reintroduza snapshot antigo.
  Proteções de branch/CI precisam de autorização própria; nenhum ajuste foi feito.

O coordenador deve associar os mesmos hashes ao commit publicado, conferir o
diff completo com novos arquivos e reconferir a referência remota antes da
entrega. Se fontes, base ou interpretação comercial mudarem, este parecer
precisa ser reavaliado. Resultados 181 antigos não foram usados como prova da
recuperação; os totais 187/117/29 acima pertencem à árvore atual.

## Documentação final e prevenção

Reli `docs/recovery/README.md`, inventário/plano e a proposta de proteção da main.
Os pareceres e resultados recuperados do PR9 estão identificados como históricos;
o novo índice separa a evidência da recuperação. O plano preserva os quatro
opcionais legítimos e não presume estado hospedado ou autorização de reaplicação.

A proposta distingue fatos da inferência: protected=false na consulta resumida;
403 para detalhes administrativos/rulesets; falta de acesso à configuração
interna do Lovable. Propõe PR/revisão/checks sem bypass normal, manifesto de
arquivos e cenários críticos para impedir verde por remoção de testes, SQL real
sem skips, validação do SHA candidato e coordenação da branch ativa do sync.
Não instala CI, CODEOWNERS ou proteções e não modifica permissões, integrações
ou PRs existentes. Não identifiquei instrução de operação financeira automática
ou regra comercial nova nesses documentos. Sua aplicação futura continua sujeita
a autorização específica e verificação de disponibilidade administrativa.

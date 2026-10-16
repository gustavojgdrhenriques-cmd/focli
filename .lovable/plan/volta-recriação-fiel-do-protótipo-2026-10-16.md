# VOLTA — recriação fiel do protótipo

Consegui acessar o protótipo publicado (shared-roman-74394976.figma.site) e navegar por todas as telas no computador e no celular.

## Telas identificadas

Site público
- **Início (/)** — cabeçalho (logo volta., Como funciona, Seu companheiro, Planos, Entrar, Começar gratuitamente), destaque "Menos enrolação. Mais pequenas vitórias." com o Volti, balões e cartão "+10 XP"; faixa "Menos cobrança · Mais presença · Uma vitória de cada vez"; 3 passos (01–03); seção do companheiro; planos Grátis x Premium (R$ 19,90/mês, R$ 149,90/ano); perguntas frequentes; chamada final.
- **Cadastro (/cadastro)** — painel lateral "Todo recomeço merece um companheiro", formulário nome + e-mail, "Explorar como visitante", link Entrar.
- **Entrar (/entrar)** — "Vamos voltar ao seu caminho?".
- **Premium (/premium)** — alternância Mensal/Anual (Economize 37%), dois planos, perguntas.

Área do app (menu lateral no computador, menu adaptado no celular; topo com caminho, selo "Modo demonstração", sino e avatar; cartão "Seu foco pode ir além"; perfil Alex · Plano gratuito)
- **Hoje** — saudação com data, cartão "Não precisa fazer tudo. Só precisa começar." com Volti, cartão Nível/XP, 3 missões (+10, +25, +15 XP), resumo da semana, prévia de jornadas.
- **Hora do foco** — escolha 5/15/25/45 min, relógio grande, Iniciar foco, frase, "Simular conclusão".
- **Meu progresso** — Esta semana / Todo o período, 4 números, gráfico semanal, calendário do mês, 4 conquistas, resumo.
- **Meu mascote** — Volti grande, nome editável, cores (2 grátis + bloqueada), XP, evolução Broto (0) → Companheiro (100) → Guardião do Foco (300).
- **Jornadas** — filtros Todas/Gratuitas/Em andamento, 2 jornadas grátis e 3 Premium.

## Identidade visual
Fundo lavanda bem claro, roxo principal, toques de verde menta e dourado nas estrelinhas, títulos em fonte arredondada pesada (estilo Manrope) e texto em DM Sans, cartões brancos bem arredondados com borda suave, ícones finos.

## O que preciso de você
- **Mascote Volti**: vou tentar copiar a imagem direto do protótipo publicado. Se não der, peço o arquivo (PNG com fundo transparente) dos 3 estágios: Broto, Companheiro e Guardião do Foco. No protótipo os 3 parecem iguais; se tiverem visuais diferentes, me envie.
- Logo "volta." em arquivo, se tiver (senão recrio fielmente).

## Etapas
1. **Visual base**: cores, fontes, logo, mascote, botões e cartões; comparo com o protótipo.
2. **Site público**: Início, Cadastro, Entrar, Premium — computador e celular, comparando lado a lado.
3. **Área do app**: menu e topo, depois Hoje, Hora do foco, Progresso, Mascote, Jornadas.
4. **Funcionalidades reais** com Lovable Cloud: contas de verdade (e-mail e Google), progresso salvo (missões, sessões de foco, XP, nível, conquistas, nome/cor do mascote, jornadas), timer funcionando, modo visitante.
5. **Comparação final** com capturas lado a lado e ajustes.

Premium continua só demonstrativo (sem cobrança) até você decidir ativar pagamentos.

## Detalhes técnicos
- Rotas separadas: /, /cadastro, /entrar, /premium e área protegida /hoje, /foco, /progresso, /mascote, /jornadas.
- Tokens de cor em oklch em styles.css; fontes carregadas no cabeçalho raiz.
- Banco: perfis, missões do dia, sessões de foco, conquistas, estado do mascote, progresso de jornadas, com regras de acesso por usuário.
- XP e nível calculados a partir das sessões e missões concluídas.

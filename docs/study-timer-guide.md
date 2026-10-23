# Guia de timer de estudo — evidência editorial

Revisão: 22/10/2026. SHA base consultado: `3319c602465b20b55fe8a6ac0947efe68e1e27b6`.
Branch de edição isolada fornecida pelo ambiente: `edit/edt-a06b5fac-c9bd-4c84-bf4d-b131e8aa7ebe`.

## Demanda e intenção

Semrush, base Brasil, consulta nesta revisão:

| Termo | Volume mensal estimado | Dificuldade estimada |
| --- | --- | --- |
| timer de estudo | 110 | 14/100 |
| timer de estudo online | desconhecido | desconhecida |
| como usar timer para estudar | desconhecido | desconhecida |
| sessões de estudo | 20 | 0/100 |

Nenhum dado não significa ausência de buscas. Dificuldade baixa não garante ranking.
A homepage mantém a intenção de ferramenta para “timer de estudo”; o guia responde como usar sessões curtas, sem alegar demanda verificada para a expressão longa.

## Páginas dos resultados

O Semrush apresentou https://pomodorotimer.online/pt e https://athenify.io/pt/study-timer nas posições 1 e 2 para “timer de estudo”. Pesquisa delegada, somente leitura, conferiu seus resultados públicos: a primeira descreve timer, tarefas e pausas personalizáveis; a segunda descreve cronômetro/Pomodoro, registros e estatísticas. Não houve navegação interativa nos produtos concorrentes. Essas descrições não comprovam eficácia pedagógica.

Hipótese editorial: complementar a ferramenta existente com exemplos concretos de recorte de tarefas e escolhas de duração, não duplicar a homepage nem prometer aprendizagem ou aprovação.

## Contratos conferidos no produto

- `src/routes/_volta.foco.tsx`: opções 5/15/25/45, campo de tarefa apenas em estado local, pausar/continuar, conclusão ao chegar a zero e botão de conclusão antecipada; registra a duração selecionada mesmo ao concluir antes.
- `src/routes/_volta.progresso.tsx`: sessões, minutos registrados, missões, XP, gráfico semanal, calendário e conquistas; não mede domínio de conteúdo.
- `src/lib/volta-store.tsx`: progresso visitante no navegador; conta com registros por identidade; guia não consulta tabelas nem mostra dados pessoais.
- Não há ciclo automático de descanso no timer. Sugestões de pausas e tarefas são exemplos, não novas regras nem funcionalidades.

## Escopo e validação

Página pública `/guia-timer-de-estudo`, link na homepage, canonical próprio, Article JSON-LD, decisão explícita de sitemap e manutenção das exclusões privadas. Nenhuma mudança em cobrança, dados, consentimento ou permissões; nenhum anúncio autorizado pela nova página.

Validação concluída: 11 testes passaram em `src/test/seo-policy.test.ts` e `src/test/app-routing.test.tsx`. Navegador confirmou homepage → guia → demonstração de 5 minutos → tarefa sintética → iniciar → pausar → concluir → Progresso com 5 minutos registrados. Canonical, tipo Article, ausência de noindex e texto no HTML inicial verificados. Capturas desktop (1280×1800) e celular (390×844) inspecionadas; sem transbordamento horizontal nem erros de execução na verificação final. Estado do preview: build OK.

Não foi publicado; conteúdo e sitemap chegam ao domínio público na próxima publicação. PR em rascunho bloqueado por ausência de integração de repositório disponível; este ambiente não oferece ferramenta de PR e os comandos de escrita Git são gerenciados pela plataforma. Nenhum teste autenticado, pagamento ou resultado de ranking é alegado nesta tarefa.
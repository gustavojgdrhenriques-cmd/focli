# AdSense — carregamento global

O proprietário forneceu o ID público `ca-pub-1264583565053867` e solicitou o
carregamento do script AdSense no `<head>` de cada página. O `RootShell` em
`src/routes/__root.tsx` é compartilhado por páginas públicas, privadas, Free,
Premium, autenticação e erro. Depois da hidratação React, ele acrescenta uma
única tag de script assíncrona ao `<head>`, com o `client` fornecido e
`crossorigin="anonymous"`. O HTML inicial não carrega o script, pois o AdSense
pode modificar o DOM antes da hidratação e causar divergência entre servidor e
cliente. A metatag
`google-adsense-account` existente permanece para verificação do publisher.

A descrição dos planos não promete uma experiência sem anúncios no Premium nem
uma quantidade ou localização de anúncios no gratuito. A antiga função
`canRequestAds` nunca era usada pelo layout; foi removida para não sugerir que
ela controla o script global. A presença do loader permite que o Google faça
requisições ou exiba anúncios conforme as configurações externas do AdSense;
não confirma aprovação do site nem veiculação efetiva.

Antes de publicar esta mudança, revisar as configurações de anúncios automáticos,
exclusões de páginas e consentimento aplicável a usuários de cada região. Não há
controle de consentimento do AdSense neste código nem verificação, neste PR, do
comportamento remoto do Google. Essas decisões e validações são pendências de
publicação, inclusive para páginas privadas e fluxos de autenticação.

Validação local: `src/test/google-tag.test.tsx` confere a ausência do loader no
HTML inicial de páginas pública, Free e Premium, e
uma única tag no `<head>` após a montagem, inclusive em remount, com URL, ID,
`async` e `crossorigin` corretos. Os testes não carregam o serviço externo.

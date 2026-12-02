# AdSense — removido

O proprietário pediu a retirada do AdSense na Entrega 1. O `RootShell` em
`src/routes/__root.tsx` não carrega mais `adsbygoogle.js` nem a metatag
`google-adsense-account`. O arquivo `public/ads.txt` também foi removido, para
não continuar autorizando o publisher depois que o loader saiu do site.

Não recoloque o script no `<head>` compartilhado sem um pedido novo. A tag do
Google Analytics permanece e está descrita em [`google-tag.md`](google-tag.md).

Os planos e o texto público não foram alterados nesta entrega. Continua valendo
não prometer, na copy, uma experiência sem anúncios no Premium nem uma
quantidade fixa de anúncios no gratuito, a menos que essa mudança de texto seja
pedida à parte.

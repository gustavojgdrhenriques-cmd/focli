# Originais do ENEM e revisão das alternativas

O leitor usa os arquivos de `public/enem-original`. Cada ID no catálogo tem um manifesto vinculado à prova oficial por URL e SHA-256. O manifesto indica as páginas que contêm o item, sua continuação ou o texto compartilhado. As imagens são páginas completas; o texto selecionável vem da camada de texto do PDF e pode perder a ordem de colunas ou a notação de tabelas e fórmulas.

Rode `node scripts/check-enem-originals.mjs` depois de alterar originais ou comentários. Para exportar a fila editorial por questão, use `node scripts/check-enem-originals.mjs --queue /caminho/revisao.jsonl`. A fila identifica o caderno, a língua, o gabarito e as páginas do item para evitar misturar variantes.

Para adicionar uma resolução, compare a prova e o gabarito do **mesmo caderno**, confira as cinco alternativas no original e resolva o item. Registre em `src/lib/enem/option-feedback-data.json` um objeto com o ID exato, `answerIndex` de 0 a 4 e cinco justificativas na ordem A–E. Explique o raciocínio da correta e o erro específico em cada distrator. Não derive os comentários só da letra ou do resumo do Focli. Em caso de dúvida sobre a variante, deixe a questão na fila. Depois, rode `node scripts/check-enem-originals.mjs --write-index` para atualizar o índice público de IDs; ele nunca contém o texto dos comentários.

O servidor só entrega justificativas quando a correção confirma o Plus e o gabarito coincide com o item revisado, ou quando a leitura do Caderno de Erros passa pelas verificações existentes. A interface continua mostrando o gabarito e os comentários gerais que já existiam em itens ainda sem análise por alternativa. Nenhuma alteração de banco é necessária para adicionar novas justificativas.

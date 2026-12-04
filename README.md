# Laboratório de Circuitos Lógicos

Simulador em português com React, TypeScript, Vite e React Flow. A aplicação roda no navegador.

## Rodar localmente

Use Node.js 22.18+.

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Use `npm test` para testar a lógica e `npm run build` para gerar a aplicação estática em `dist`.

## Usar a demo

- O editor abre com um meio somador. Alterne A e B para observar Soma (XOR) e Vai-um (AND) ou aplique uma linha da tabela-verdade.
- Adicione componentes pela paleta e arraste-os na bancada. Conecte uma saída à esquerda do próximo componente, partindo do pino direito da origem. Para apagar um fio ou componente, selecione-o e clique em **Remover**.
- Os fios exibem `0`, `1` ou `?` (indefinido). A tabela é gerada para até quatro entradas.
- Em **Só NAND** e **Só NOR**, a tabela compara a saída do XOR convencional com a de um circuito equivalente feito com quatro NANDs ou cinco NORs. Em cada exemplo, as duas redes compartilham A e B.
- Use **Restaurar** para voltar ao exemplo original. Alterações do editor ficam na sessão atual da página.

## Publicar na Vercel

Envie o projeto ao GitHub e importe o repositório na Vercel. Escolha o preset **Vite**, com `npm run build` como comando de build e `dist` como diretório de saída.


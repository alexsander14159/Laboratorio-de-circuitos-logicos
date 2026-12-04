# Laboratório de Circuitos Lógicos

**O que acontece com a soma quando A e B valem 1?** Abra o laboratório, alterne as entradas do meio somador e veja os fios, os LEDs e a tabela-verdade mudarem na hora.

### [Abrir o laboratório no navegador](https://laboratorio-de-circuitos-logicos.vercel.app/)

[![Editor do laboratório com um meio somador, os sinais ao vivo e a tabela-verdade](docs/bancada.png)](https://laboratorio-de-circuitos-logicos.vercel.app/)

## Três experimentos para começar

| Modo | O que explorar |
| --- | --- |
| **Editor** | O meio somador combina uma porta XOR para a **Soma** e uma AND para o **Vai-um**. Experimente as quatro combinações de A e B. |
| **Só NAND** | Compare a saída do XOR convencional com a de um circuito de **quatro portas NAND**. |
| **Só NOR** | Repita a comparação com um circuito de **cinco portas NOR**. |

Nas duas comparações, as redes recebem os mesmos valores de A e B. A tabela mostra se as saídas coincidem em todas as combinações.

## Monte seu circuito

- Adicione entradas, LEDs e portas **AND, OR, NOT, XOR, NAND e NOR** pela paleta. Arraste os componentes pela bancada.
- Ligue o pino direito de um componente ao pino esquerdo do próximo. O editor bloqueia ciclos e conexões em pinos já ocupados.
- Acompanhe os sinais pelos fios e LEDs. Cada sinal mostra `0`, `1` ou `?` para indicar um valor indefinido.
- Com até quatro entradas, clique em qualquer linha da tabela-verdade para aplicar a combinação. Use **Restaurar** para voltar ao exemplo inicial.

## Rodar localmente

O projeto usa React, TypeScript, Vite e React Flow. A simulação roda no navegador.

Com Node.js 22.18 ou superior, execute na pasta do projeto:

```sh
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Execute `npm test` para validar a lógica e `npm run build` para gerar os arquivos estáticos em `dist`.

## Publicar uma cópia

Importe o repositório na Vercel e selecione o preset **Vite**. Use `npm run build` para gerar o site e `dist` como diretório de saída.

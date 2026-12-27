# A história de Vento Sul

Dez capítulos. A cidade principal é São Telmo; do capítulo 2 ao 9, cada um começa com uma viagem a outra cidade e termina de volta em casa. No último, a viagem vem depois.

## O fio da meada

A construtora Maré Nova quer os bairros à beira-mar de São Telmo. Para comprar barato, faz tocar alarmes falsos: o povo corre, volta assustado e encontra um contrato debaixo da porta. O comandante Amaral, pai de Téo, percebeu que o golpe tinha sido ensaiado em outras nove cidades. Em cada uma ele pousou, fez um amigo e deixou uma página do diário de bordo. Depois, o avião dele caiu.

Téo volta para o enterro com Nando, que um dia dirigiu para essa gente. Cada página que os dois encontram abre o próximo capítulo em São Telmo.

## Os capítulos

| | Na estrada | O que a página traz | Em São Telmo |
|---|---|---|---|
| 1 | | | Volta pra Casa |
| 2 | **Ouro Alto**: O Sino que Tocou Sozinho. Seu Tião, sineiro, a maria-fumaça e a mina velha | Sigam os meus pousos | Entrega Expressa |
| 3 | **Candangópolis**: Processo Não Some. Dona Lourdes, do protocolo, e um carro preto no Eixo | O cobrador sabe de quem é a mão | Cobrança Indevida |
| 4 | **São Garoa**: Entrega sem Pressa. Tati, entregadora, e um furgão no Minhocão | O sobrinho do sargento e o passe do porto | Quem Tem Pressa |
| 5 | **Santa Ladeira**: O Nome Embaixo da Tinta. Mestre Didi, o forte e o navio sem bandeira | Terça, no píer três | Maré de Contrabando |
| 6 | **Barra do Boto**: Onde o Boto Não Vai. Comandante Raimunda, a torre da mata e uma briga no palco do teatro | O receptor que acha o transmissor | Asa Quebrada |
| 7 | **Nova Neblina**: O Andar que Não Existe. Otto, arquiteto, o teleférico e a serra na neblina | A planta da torre | Arquivo Morto |
| 8 | **Juá do Sertão**: O Sertão Chama o Mar. Mestra Socorro, a poeta que falava com navios, a barragem e o rádio no alto da colina | A válvula do farol, e quem tem coragem de dizer bom dia | Carga Pesada |
| 9 | **Porto Tuiuiú**: A Comitiva do Ar. Chico Pantaneiro, o trem na ponte de ferro, a pista tomada e um voo em formação sobre a planície | A ordem de um aviso de verdade, e nove aviões na escuta | Olho da Tempestade |
| 10 | **Ponta dos Ventos**, depois de tudo: O Último Pouso. Dona Mundica, o farol, as dunas de bugre e um pouso na praia | A última página: por que eram nove pousos | Vento Sul |

As missões estão em `src/story`: `ato1.ts` a `ato3.ts` em São Telmo, `viagens/` nas outras cidades. A ordem fica em `missions.ts`.

## Escrever uma missão em outra cidade

1. Crie `src/story/viagens/<cidade>.ts` e exporte um `Def` com `cidade: '<id>'` e `at` com o nome de um lugar (`spots`) dessa cidade.
2. Cada etapa é uma função que diz o que fazer e espera acontecer. `comum.ts` já traz o encontro com alguém, a conversa filmada, a página do diário, o carro à espera e a perseguição.
3. Quem fala precisa estar em `src/story/cast.ts`; quem aparece, em `AMIGOS` (`comum.ts`), com o corpo e as cores da roupa.
4. Ponha a missão na lista de `missions.ts`. A anterior passa a abrir a nova.
5. `npx vitest run tests/viagens.test.ts` joga a missão do começo ao fim, falhando uma vez em cada etapa.
6. Os textos vão em português, inglês e espanhol no próprio código; os outros oito idiomas, em `public/i18n` (veja [IDIOMAS.md](IDIOMAS.md)). Falas sem gravação aparecem só na legenda até serem gravadas (veja [VOZES.md](VOZES.md)).

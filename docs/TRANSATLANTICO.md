# Música a bordo do Rainha do Atlântico

No Cais do Norte, embarque com Téo ou Nando. As duas apresentações ficam no convés 1, na Praça das Marés. Aproxime-se do instrumento e use `E`, `X` no controle ou o botão de interação na tela.

O jogo gera o som das dez partituras com o mesmo [piano sintetizado](../src/audio/sala.ts). A velocidade da execução e a duração dos ornamentos são escolhas para o jogo. O repertório é independente das rádios e dispensa o download de gravações.

## Karaokê do Bar Maré Alta

Escolha uma cantiga diante do microfone do bar. Após três tempos de contagem, o piano toca a melodia. A linha em destaque indica onde cantar e a seguinte antecipa a entrada do próximo verso. O destaque avança ao longo de cada linha. O botão **Ativar microfone** é opcional e serve para ver o volume da voz no aparelho. O jogo não grava, reproduz ou transmite a voz. A entrada é desligada ao sair da atividade ou ocultar a aba.

As melodias e letras vêm de *Cantigas das Creanças e do Povo e Danças Populares*, de Alexina de Magalhães Pinto, Livraria Francisco Alves. A autora registra a [impressão em 1916 na página 204](https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=208). A grafia foi atualizada. As versões do livro podem diferir das mais cantadas hoje.

| Cantiga | Páginas impressas e fac-símile da Biblioteca Brasiliana da USP | Versão no jogo |
| --- | --- | --- |
| Peixe Vivo | [134–135](https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=139) | Primeira estrofe e refrão, duas vezes |
| Terezinha de Jesus | [64–65](https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=69) | Três quadras |
| O Cravo e a Rosa | [69–70](https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=74) | Duas quadras |
| Sapo Jururu | [40–41](https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=45) | Duas quadras, com a variante da pauta |
| O Limão | [48–49](https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=53) | Uma volta para cada final da pauta |

As notas e as entradas dos versos estão em [cantigas.ts](../src/audio/cantigas.ts) e [roda.ts](../src/audio/roda.ts).

## Piano do saguão

Em **Piano livre**, toque nas 25 teclas de dó 4 a dó 6 ou use os atalhos indicados nelas. Ao escolher uma obra, acompanhe as luzes para tocar junto. O som conserva as oitavas da partitura. Para mostrar as notas que ficariam fora do teclado, a luz indica a nota de mesmo nome em uma das duas oitavas visíveis.

| Obra | Edição consultada | Parte tocada |
| --- | --- | --- |
| Ludwig van Beethoven · Für Elise, WoO 59 | [Neue Briefe Beethovens, Ludwig Nohl, J. G. Cotta, 1867, pp. 28–29](https://upload.wikimedia.org/wikipedia/commons/7/7c/IMSLP103834-PMLP14377-F%C3%BCr_Elise,_Beethoven-WoO.059,_1867.pdf) | Abertura até a volta do tema |
| Johann Sebastian Bach · Prelúdio em dó maior, BWV 846 | [Bach-Gesellschaft XIV, Franz Kroll, Breitkopf & Härtel, 1866, p. 3](https://vmirror.imslp.org/files/imglnks/usimg/9/96/IMSLP02206-BWV0846.pdf#page=3) | Compassos 1 a 19 |
| Wolfgang Amadeus Mozart · Ah, vous dirai-je, maman, K. 265 | [Mozarts Werke XXI, nº 6, Breitkopf & Härtel, 1878, p. 36](https://vmirror.imslp.org/files/imglnks/usimg/7/70/IMSLP24784-PMLP55775-Mozart_12_Variations_K.265.pdf) | Tema completo com repetições, antes das variações |
| Frédéric Chopin · Prelúdio em lá maior, op. 28 nº 7 | [Friedrich Chopin’s Werke VI, Breitkopf & Härtel, 1878, p. 7](https://vmirror.imslp.org/files/imglnks/usimg/3/3f/IMSLP254000-PMLP02344-39087013480829op28.pdf#page=9) | Prelúdio completo |
| Scott Joplin · The Entertainer | [John Stark & Son, 1902, pp. 2–3](https://vmirror.imslp.org/files/imglnks/usimg/8/80/IMSLP02607-Joplin_-_The_Entertainer.pdf#page=2) | Introdução e primeiro tema com repetição |

As cinco transcrições estão em [pianistas.ts](../src/audio/pianistas.ts).

## Fontes e direitos

As dez execuções usam partituras em domínio público publicadas entre 1866 e 1916. O jogo gera seu próprio áudio, sem incorporar gravações de terceiros ou arranjos modernos. A idade de 40 anos sozinha não estabelece o domínio público. No Brasil, o prazo geral dos direitos patrimoniais é de 70 anos a partir de 1º de janeiro do ano seguinte à morte do autor, com regras específicas para coautoria, autoria desconhecida e fonogramas. Consulte a [Lei nº 9.610/1998, arts. 41 a 45 e 96](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm).

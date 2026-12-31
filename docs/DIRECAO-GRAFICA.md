# Como dar profundidade às ruas de São Telmo

A avaliação usa três quadros públicos do [vídeo enviado como referência](https://www.youtube.com/watch?v=dlZeO00B3aU). O YouTube exigiu login para reproduzir o vídeo. Os quadros permitem comparar composição, luz e materiais. Para avaliar o movimento da câmera e a estabilidade dos reflexos, é preciso ver uma sequência em movimento.

## Primeiro teste na Praia do Coral

Posicione uma picape clara e um sedã escuro na avenida, com a câmera traseira na mesma altura e distância. Repita o percurso ao meio-dia, no fim da tarde e com céu encoberto. Grave a mesma curva e uma parada junto ao meio-fio, com os mesmos veículos estacionados. Assim dá para julgar cada ajuste isoladamente.

1. **Sombra e vegetação.** Na [rua arborizada](https://i.ytimg.com/vi/dlZeO00B3aU/hq1.jpg), as copas projetam sombras longas sobre a faixa de rodagem. O sol continua iluminando partes da carroceria e do chão. Começaria com grupos de palmeiras em alturas diferentes, cercas vivas recuadas e postes espaçados. No modo Alto, conferir a sombra das folhas na cascata próxima e a passagem para a distante em `src/gfx/pipeline.ts`. No celular, aproveitar o sombreamento do terreno calculado em `src/gfx/textures.ts`. Evitar folhagem na linha de visão dos cruzamentos.
2. **Piso, pintura e borda.** No [cruzamento](https://i.ytimg.com/vi/dlZeO00B3aU/hq2.jpg), dá para distinguir o concreto das calçadas, a grama, a faixa colorida e o asfalto. O material atual em `GROUND_FRAG` já marca a passagem dos pneus e o desgaste da tinta. Testaria variações de rugosidade em remendos, emendas de recapeamento e sujeira junto à sarjeta. Daria um perfil diferente ao asfalto de rodovia e ao de rua residencial. Reutilizar a textura de detalhe atual e suavizar o relevo à distância para evitar cintilação.
3. **Pintura automotiva.** Na rua arborizada, o teto e o vidro captam o ambiente enquanto a parte inferior permanece mais escura. O jogo já calcula um cubo de reflexão de 128 pixels por face nos modos Alto e Ultra. Ajustar primeiro o brilho em ângulos rasantes, a largura do reflexo no verniz e a sombra sob os pneus. Testar a atualização das faces durante a curva antes de aumentar a resolução do cubo. Nos perfis Baixo e Médio, manter o reflexo de céu já disponível.
4. **Rodovias e horizonte.** Na [estrada sob nuvens](https://i.ytimg.com/vi/dlZeO00B3aU/hq3.jpg), o contraste entre as nuvens e a faixa de luz sobre o horizonte dá profundidade à cena. Comparar a Rodovia Transversal com tempo aberto e fechado. Sincronizar a luz que chega ao solo com o deslocamento da cobertura de nuvens. Aumentar gradualmente a névoa com a distância, mantendo placas e saídas nítidas. Usar defensas e postes como referências de escala nos trechos elevados.

## Como decidir o que publicar

Meça o tempo dos quadros e o uso de memória com os quatro perfis de `src/core/settings.ts`. Nas mesmas condições, compare o tempo que 95% dos quadros levam para ficar prontos. Use como metas iniciais 16,7 ms para 60 quadros por segundo no computador e 33,3 ms para 30 no celular. São metas propostas, ainda sem medições em aparelhos reais.

O primeiro ensaio deve juntar sombra de copa, variação do piso e contato dos pneus com o chão. Isso permite avaliar a leitura da rua inteira antes de gastar mais memória em reflexos. Verifique o mesmo trecho em velocidade, inclusive a troca entre as versões dos carros próximas e distantes.

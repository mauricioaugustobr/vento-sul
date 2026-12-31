# Como dar profundidade às ruas de São Telmo

A avaliação usa três quadros públicos do [vídeo enviado como referência](https://www.youtube.com/watch?v=dlZeO00B3aU). O YouTube exigiu login para reproduzir o vídeo. Os quadros permitem comparar composição, luz e materiais. Para avaliar o movimento da câmera e a estabilidade dos reflexos, é preciso ver uma sequência em movimento.

## O que mudou no jogo

Na Praia do Coral, as avenidas do Coral e da Brisa ganharam 12 palmeiras e cinco canteiros com cercas vivas. O vento desloca as folhas e suas sombras com o mesmo cálculo. No perfil Baixo, o piso aproveita a sombra das copas já calculada para o terreno. A mudança de paisagismo fica em São Telmo.

O restante vale para todas as cidades. O asfalto varia conforme a via e recebe marcas de rodagem, sarjetas e juntas de meio-fio. Os remendos aparecem a partir do perfil Médio. A distância suaviza o relevo do piso. Nos veículos, a rugosidade do verniz regula o brilho do sol e o reflexo do ambiente. O vidro mantém a orientação do reflexo ao acionar as luzes. Nos carros com dois eixos definidos, a sombra de contato acompanha a posição dos pneus no modelo.

O céu e a luz direta usam a mesma camada de nuvens em movimento a partir do perfil Médio. O brilho do horizonte persiste ao entardecer sob céu nublado e diminui com a chuva. A névoa mantém mais contraste nos primeiros metros da rua.

## Como repetir a comparação

Com o Vite na porta 5199 e o Playwright disponível, estes comandos do PowerShell colocam o mesmo Vendaval branco em quatro cenas. O horário usa horas decimais. Para testar outros perfis, troque `alta` por `baixa`, `media` ou `ultra`.

```powershell
$env:Q='q=alta&car=vendaval&turn=21&distance=5.7'
node tools/shot.mjs assets-src/comparacao avenida:1519.9,1.65,-1244.9,-11.3,-7,16.45,limpo,52 brisa:1524.9,1.8,-1173.4,76.8,-8,12,limpo,54 litoral:1520,1.65,-1480,-111,-4,17.5,nublado,53 chuva:1504,1.7,-1150,168,-7,15,chuva,55
```

As capturas isolam os materiais, sem trânsito ou pedestres. O veículo de teste fica estacionado sobre piso plano. As imagens não medem desempenho em aparelhos reais.

## Critérios visuais da referência

Posicione uma picape clara e um sedã escuro na avenida, com a câmera traseira na mesma altura e distância. Repita o percurso ao meio-dia, no fim da tarde e com céu encoberto. Grave a mesma curva e uma parada junto ao meio-fio, com os mesmos veículos estacionados. Assim dá para julgar cada ajuste isoladamente.

1. **Sombra e vegetação.** Na [rua arborizada](https://i.ytimg.com/vi/dlZeO00B3aU/hq1.jpg), as copas projetam sombras longas sobre a faixa de rodagem. O sol continua iluminando partes da carroceria e do chão. Começaria com grupos de palmeiras em alturas diferentes, cercas vivas recuadas e postes espaçados. No modo Alto, conferir a sombra das folhas na cascata próxima e a passagem para a distante em `src/gfx/pipeline.ts`. No celular, aproveitar o sombreamento do terreno calculado em `src/gfx/textures.ts`. Evitar folhagem na linha de visão dos cruzamentos.
2. **Piso, pintura e borda.** No [cruzamento](https://i.ytimg.com/vi/dlZeO00B3aU/hq2.jpg), dá para distinguir o concreto das calçadas, a grama, a faixa colorida e o asfalto. O material atual em `GROUND_FRAG` já marca a passagem dos pneus e o desgaste da tinta. Testaria variações de rugosidade em remendos, emendas de recapeamento e sujeira junto à sarjeta. Daria um perfil diferente ao asfalto de rodovia e ao de rua residencial. Reutilizar a textura de detalhe atual e suavizar o relevo à distância para evitar cintilação.
3. **Pintura automotiva.** Na rua arborizada, o teto e o vidro captam o ambiente enquanto a parte inferior permanece mais escura. O jogo já calcula um cubo de reflexão de 128 pixels por face nos modos Alto e Ultra. Ajustar primeiro o brilho em ângulos rasantes, a largura do reflexo no verniz e a sombra sob os pneus. Testar a atualização das faces durante a curva antes de aumentar a resolução do cubo. Nos perfis Baixo e Médio, manter o reflexo de céu já disponível.
4. **Rodovias e horizonte.** Na [estrada sob nuvens](https://i.ytimg.com/vi/dlZeO00B3aU/hq3.jpg), o contraste entre as nuvens e a faixa de luz sobre o horizonte dá profundidade à cena. Comparar a Rodovia Transversal com tempo aberto e fechado. Sincronizar a luz que chega ao solo com o deslocamento da cobertura de nuvens. Aumentar gradualmente a névoa com a distância, mantendo placas e saídas nítidas. Usar defensas e postes como referências de escala nos trechos elevados.

## Como decidir o que publicar

Meça o tempo dos quadros e o uso de memória com os quatro perfis de `src/core/settings.ts`. Nas mesmas condições, compare o tempo que 95% dos quadros levam para ficar prontos. Use como metas iniciais 16,7 ms para 60 quadros por segundo no computador e 33,3 ms para 30 no celular. São metas propostas, ainda sem medições em aparelhos reais.

O primeiro ensaio deve juntar sombra de copa, variação do piso e contato dos pneus com o chão. Isso permite avaliar a leitura da rua inteira antes de gastar mais memória em reflexos. Verifique o mesmo trecho em velocidade, inclusive a troca entre as versões dos carros próximas e distantes.

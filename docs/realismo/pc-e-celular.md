# Imagem e controles no PC e no celular

## Escolha da qualidade

No computador, o modo automático parte do perfil escolhido para a placa de vídeo. Depois de ao menos 3,5 segundos de observação, reduz a resolução interna se os quadros levarem mais de 34 ms em média. Recupera nitidez quando o custo cai abaixo de 22 ms. As duas margens deixam a imagem estável num monitor de 30 Hz. A interface conserva a resolução da tela.

No baixo e médio, o PC pode usar amostras extras de cobertura para suavizar contornos. Ao reduzir a resolução por falta de desempenho, o modo automático passa a suavizar as bordas na imagem final. O alto e o ultra mantêm as amostras solicitadas pelo perfil, conforme o suporte da placa. A escolha manual no computador fixa a resolução do perfil.

Nos celulares, o limite inicial do lado menor da cena é de 400, 560, 720 ou 900 pixels, conforme o perfil e a densidade da tela. A resolução varia com o tempo de cada quadro. O jogo tenta manter 60 quadros por segundo e pode passar a 30 sob carga. Um aparelho que já demora mais de 40 ms para desenhar cada quadro pode passar direto à meta de 30. Ao voltar de outro aplicativo, o jogo volta a medir o custo e aplica a nova resolução à tela.

Os protagonistas conservam o modelo de perto. Os veículos de fundo usam cópias leves. O carro ocupado pode receber o modelo completo, com as peças do interior e as portas separadas. O gerador de cópias leves está em `tools/leves.ts`.

## Roteiro de verificação

1. Em São Telmo, comece na praça com o perfil automático. Observe o contorno do círculo da missão contra as fachadas e as árvores. Confira se o alto do cilindro fica transparente ao se aproximar.
2. No celular, toque no cenário, gire a tela e volte à posição original. Acelere usando o botão de toque. Alterne a câmera para dentro e para fora do carro. Em um PC com tela sensível ao toque, repita com o mouse físico.
3. Na chuva, passe para a câmera do motorista. Confira o trânsito refletido nos espelhos, a direção do limpador e a diferença de som entre carro aberto e fechado. Entre em outro aplicativo e volte. Confira se o tamanho da imagem acompanha a retomada e se é possível acelerar de novo.
4. Na VS-201 a caminho de Ouro Alto, passe pelo km 97,73. A câmera deve continuar atrás do carro e o mar deve aparecer sob o viaduto. Observe o mesmo ponto de cima. Confira os dois sentidos da alça de acesso.

Os testes de regressão ficam em `tests/ritmo.test.ts`, `tests/pipeline.test.ts`, `tests/contornos.test.ts`, `tests/mouse.test.ts`, `tests/shaders.test.ts` e `tests/horizonte.test.ts`. Para conferir a altura e as colisões nos 28 acessos salvos, execute `node tools/acessos.ts --check`.

A simulação de telas móveis no PC permite testar a interface, o carregamento dos modelos e a lógica do jogo. Temperatura, duração da bateria, limites de memória, qualidade dos alto-falantes e desempenho em uso prolongado precisam de medições nos aparelhos físicos.

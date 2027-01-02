# Imagem e controles no PC e no celular

## Escolha da qualidade

No computador, o modo automático parte do perfil escolhido para a placa de vídeo. Depois de ao menos 3,5 segundos de observação, reduz a resolução interna se os quadros levarem mais de 34 ms em média. Recupera nitidez quando o custo cai abaixo de 22 ms. As duas margens deixam a imagem estável num monitor de 30 Hz. A interface conserva a resolução da tela.

No baixo e médio, o PC pode usar amostras extras de cobertura para suavizar contornos. Ao reduzir a resolução por falta de desempenho, o modo automático passa a suavizar as bordas na imagem final. O alto e o ultra mantêm as amostras solicitadas pelo perfil, conforme o suporte da placa. A escolha manual no computador fixa a resolução do perfil.

### Android e iPhone

Em **Ajustes → Imagem → Qualidade**, a linha **Em uso** indica o perfil ativo. **Automática** usa a GPU, os núcleos e a memória que o navegador informa. Em aparelhos modernos reconhecidos, começa em Alta. Quando faltam informações no Android, começa em Média. O iOS pode informar apenas “Apple GPU”. Nesse caso, o jogo leva em conta os núcleos disponíveis. O jogador pode escolher outro perfil e tocar em **Recarregar agora**.

| Perfil | Lado menor da cena | Limite de pixels | Sombra próxima | Sombra distante |
| --- | ---: | ---: | ---: | ---: |
| Baixa | 512 | 620 mil | 768 | — |
| Média | 720 | 1,2 milhão | 1024 | 768 |
| Alta | 900 | 1,85 milhão | 1536 | 1024 |
| Ultra | 1080 | 2,55 milhões | 2048 | 1536 |

Os valores são tetos de renderização. A densidade da tela, o tamanho da janela e a proporção da imagem podem limitar a resolução inicial. O jogo refaz a conta ao girar a tela ou entrar em tela cheia. Os botões e os textos da interface mantêm a resolução do navegador.

A partir da Média entram reflexos do entorno, rodas detalhadas e vegetação com as folhas completas. Alta e Ultra usam materiais de perto, relevo, sombras de contato, reflexos em poças, fachadas detalhadas e placas de rua na resolução do PC. O carro ocupado pode receber a carroceria, as portas e o interior completos. A frota de fundo usa cópias compactas geradas por `tools/leves.ts`.

Os dois protagonistas usam camadas de 1024 × 1024 para cor e relevo em Alta e Ultra. Se o navegador não comportar a faixa de cinco mapas ou se o download falhar, o jogo usa a cópia de 512. Manter duas camadas extras custa cerca de 21 MiB com os níveis menores da textura. Elevar as 32 camadas de 512 para 1024 acrescentaria cerca de 256 MiB. Esses valores se referem às texturas dos personagens e excluem o restante da cena.

O controle de resolução busca 60 quadros por segundo e pode passar a 30 sob carga. Em um celular já limitado a 30 Hz, mantém a imagem inteira se o aparelho acompanhar essa taxa. Ao reduzir a resolução, também barateia nuvens, luz indireta e modelos distantes. A reconstrução da imagem usa apenas o quadro atual. A qualidade volta a subir quando sobra tempo entre quadros. Ao retornar de outro aplicativo, o jogo mede de novo.

### Proteção de memória

Se a abertura anterior foi interrompida, o jogo pode iniciar com 400 linhas, sem mapas de sombra. Uma única interrupção ativa essa proteção por até um dia. Interrupções repetidas podem estender a proteção por duas semanas. O jogador pode usar **Tentar a qualidade escolhida** em **Ajustes → Imagem**, salvo nos aparelhos que informam 2 GB de RAM ou menos. Atravessar uma divisa durante a abertura mantém o perfil e as texturas da sessão.

## Entrada em veículos

Use `F` no teclado, `Y` no controle ou **Entrar** no Android e no iPhone. Pode manter o direcional na posição em que estava ao dar o comando. Durante a aproximação, mudar de direção para se afastar do veículo interrompe a entrada.

Toques com menos de meio segundo de intervalo no mesmo veículo contam como um único pedido. Para desistir, aguarde meio segundo depois do último toque e pressione de novo enquanto o personagem ainda estiver entrando. No celular, o rótulo de acessibilidade muda de **Entrando** para **Cancelar** quando essa opção está disponível. Na saída, apertar de novo pode acelerar o desembarque.

Os testes em `tests/embarque.test.ts` cobrem o tempo até o assento, obstáculos, interrupções e o analógico mantido de 10 a 60 quadros por segundo.

## Enquadramentos a pé e em veículos

No teclado, `N` alterna os três níveis da câmera livre. O botão numerado no celular fica ao lado do ícone de câmera. O nível inicial é 2. As opções **Câmera a pé** e **Câmera em veículos** em **Ajustes → Jogo** são independentes e ficam salvas com as preferências do aparelho. A tecla `V` e o botão com o ícone de câmera continuam disponíveis para as oito vistas. O elevador sempre mantém a primeira pessoa.

| Nível | Raio a pé | Campo vertical a pé | Distância atrás da traseira de um carro de 1,84 m de largura | Campo vertical no carro |
| --- | ---: | ---: | ---: | ---: |
| 1 · Perto | 1,56 m | 50° | 2,66 m | 50° |
| 2 · Média | 2,47 m | 55° | 3,07 m | 54° |
| 3 · Longe | 3,16 m | 60° | 3,68 m | 58° |

Valores do Vento Sul em repouso, em tela horizontal, com o controle de campo de visão no padrão de 62°. O raio é medido desde o ponto de acompanhamento, deslocado para o lado do ombro. Para o carro, soma-se metade do comprimento ao recuo da tabela. O enquadramento também considera a altura do teto, o espaço para as rodas, a velocidade e a proximidade das paredes. Motos, barcos e aeronaves têm parâmetros próprios. O ajuste manual de abertura desloca os três ângulos juntos. Nos extremos do controle, o jogo mantém uma diferença entre os níveis e limita o deslocamento para preservar a visão da pista, das rodas e da popa dos barcos.

As três posições foram calibradas visualmente com o [comparativo em veículo](https://howtovideogame.com/gta-6-change-camera-view/) e a [descrição das posições a pé e dirigindo](https://gtadojo.com/guides/how-to-zoom-out-camera). Os guias não publicam as distâncias em metros nem os ângulos internos de jogo. A implementação e os valores são próprios.

Os testes em `tests/enquadramento.test.ts` e `tests/cameras.test.ts` conferem os perfis, a projeção real, a abertura personalizada, a separação das preferências e o uso de moto com garupa.

## Roteiro de verificação

1. Em São Telmo, comece na praça com o perfil automático. Observe o contorno do círculo da missão contra as fachadas e as árvores. Confira se o alto do cilindro fica transparente ao se aproximar.
2. No celular, toque no cenário, gire a tela e volte à posição original. Acelere usando o botão de toque. Alterne a câmera para dentro e para fora do carro. Em um PC com tela sensível ao toque, repita com o mouse físico.
3. Teste o celular na vertical e na horizontal, com e sem recorte de tela. Nos tamanhos 320 × 568, 390 × 844, 568 × 320 e 844 × 390, alterne os três níveis. Verifique o espaço entre relógio, botão numerado, retrato ao lado do minimapa e objetivo. Perto de uma missão, confira se o convite para iniciar deixa os botões de movimento livres.
4. Na chuva, passe para a câmera do motorista. Confira o trânsito refletido nos espelhos, a direção do limpador e a diferença de som entre carro aberto e fechado. Entre em outro aplicativo e volte. Confira se o tamanho da imagem acompanha a retomada e se é possível acelerar de novo.
5. Na VS-201 a caminho de Ouro Alto, passe pelo km 97,73. A câmera deve continuar atrás do carro e o mar deve aparecer sob o viaduto. Observe o mesmo ponto de cima. Confira os dois sentidos da alça de acesso.

Os testes de regressão ficam em `tests/qualidade-movel.test.ts`, `tests/texturas.test.ts`, `tests/ritmo.test.ts`, `tests/pipeline.test.ts`, `tests/contornos.test.ts`, `tests/mouse.test.ts`, `tests/shaders.test.ts` e `tests/horizonte.test.ts`. Para conferir a altura e as colisões nos 28 acessos salvos, execute `node tools/acessos.ts --check`.

A simulação de telas móveis no PC permite testar a interface, o carregamento dos modelos e a lógica do jogo. Temperatura, duração da bateria, limites de memória, qualidade dos alto-falantes e desempenho em uso prolongado precisam de medições nos aparelhos físicos.

# Veículos do Vento Sul

## Referências e decisões

O [segundo trailer oficial de Grand Theft Auto VI](https://www.youtube.com/watch?v=VQRLujxTm3c) reúne imagens de jogo e cenas dirigidas, segundo a Rockstar. Ele orientou a comparação entre a vista da rua e o interior dos carros, em especial a relação entre a luz externa, o vidro e os ocupantes. As malhas, os materiais e a animação usados aqui são do próprio projeto.

O guia [Beyond the Apex, de Gran Turismo 7](https://www.gran-turismo.com/gb/gt7/apex/photographing_cars/scapes/04), mostra como o ângulo dos reflexos revela as curvas da lataria, inclusive na pintura escura. Usamos esse critério para conferir a leitura do capô, das portas e das caixas de roda com céu aberto e nublado. A [especificação de verniz do Khronos](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_clearcoat/README.md) explica a separação entre a camada de acabamento e o pigmento. No jogo, o verniz reflete o entorno com uma nitidez própria e perde intensidade nas partes cobertas por sujeira.

A [apresentação técnica de Forza Motorsport](https://forza.net/news/forza-motorsport-developer-direct) discute cor, brilho, partículas metálicas e as marcas que o percurso deixa no carro. No Vento Sul a pintura é procedural. A lama se deposita conforme o solo sob cada roda, a velocidade e a umidade. As partes baixas ficam sujas antes das superfícies altas. A chuva remove o depósito de forma gradual. O cálculo independe da quantidade de partículas de poeira desenhadas.

## Em movimento

- O ângulo de cada roda dianteira segue o contato calculado pela direção. A pinça de freio acompanha o esterçamento e a suspensão, enquanto o disco gira com a roda. A pressão no solo afeta o flanco do pneu. Quando ele fura, a borracha se achata até o raio de apoio usado pela física.
- A luz do farol acompanha a inclinação da carroceria. Nos esportivos o feixe acompanha parte do esterçamento e na moto acompanha o garfo. A lente e a luz projetada usam a mesma tonalidade. As setas têm um relógio único. Embarcações com luzes de navegação recebem sinais de bordo nas posições do casco.
- A varredura dos limpadores acompanha a chuva e a velocidade do veículo ocupado. Ao parar de chover, as palhetas terminam o ciclo. Cada gota reaparece em função do tempo desde a passagem da palheta naquele ponto. O arco fica restrito ao para-brisa. Janelas laterais, tetos panorâmicos e lentes de faróis ficam fora da varredura.
- Nos modelos com retrovisores detalhados, os espelhos interno e laterais usam ângulos diferentes. O espelho da porta acompanha a abertura da própria porta.

## Custo e limites

As coordenadas do vidro e as peças da cabine são identificadas uma vez ao carregar cada malha. A marcação usa canais já presentes nos dados do material. As rodas aproveitam os contatos já calculados pela física. O sistema preserva os lotes da frota, a quantidade de focos de luz por perfil e a vaga detalhada do motorista no celular. A projeção das palhetas no vidro simplifica a geometria durante a varredura. Gotas e detalhes de pneu diminuem com a distância.

Com pelo menos três focos disponíveis, o carro do jogador pode usar duas projeções separadas. Com menos recursos, um feixe largo representa os dois faróis. A prioridade do jogador evita que o veículo que passa ao lado tome o foco. O tráfego usa o feixe combinado.

No Arpoador S e no Camburi Spyder, a moldura superior do para-brisa, a vedação de borracha e o suporte do retrovisor central pertencem ao vidro. Assim, a abertura da capota preserva as peças da cabine. As duas carrocerias abertas também deixam passar vento, som e chuva.

Na câmera interna de um carro, os três retrovisores usam recortes de uma vista traseira que acompanha a inclinação da carroceria e mostra a pista e o tráfego em movimento. O desenho começa depois do para-choque. Os perfis alto e ultra usam 336 × 112 pixels e até 24 atualizações por segundo. No médio são 216 × 72 e até 15. No baixo são 144 × 48 e até 10. O custo depende da cena e da cadência real de quadros.

O ponto de vista compartilhado simplifica a paralaxe dos espelhos. Pessoas e objetos fora dos lotes da pista, do cenário e do tráfego podem ser omitidos. A câmera traseira fica inativa em vista externa e na recuperação sem sombras. Nessas condições, os espelhos usam a reflexão do ambiente disponível. A deformação do pneu é visual e respeita os valores do simulador. A atualização preserva as colisões e as propriedades de condução.

## Como conferir

1. Na VS-201, compare o Ferro Negro e o Corisco Z na câmera do volante. Com chuva, confira respectivamente duas palhetas e uma. Ao limpar o tempo, acompanhe o retorno ao repouso.
2. Troque para a câmera externa, esterce parado e observe as rodas e as pinças. Passe do asfalto para a terra e observe a sujeira nas soleiras.
3. À noite, compare o feixe no perfil baixo e no alto próximos à faixa da pista. Confira a diferença de tonalidade entre modelos recentes e antigos, a seta e a luz de freio.
4. No celular, troque de veículo e aguarde o acabamento da cabine antes de comparar os vidros. A área de memória detalhada é reutilizada pelo veículo ocupado.
5. Enquanto outro veículo se aproxima por trás, confira sua posição nos retrovisores e acompanhe a ultrapassagem. Repita no perfil baixo e troque a câmera para fora e de volta ao volante.

Os testes em `tests/acabamento-veicular.test.ts` verificam o para-brisa das 155 carrocerias nos dois níveis próximos, a integridade das peças da cabine, o ciclo da chuva, a direção, os pneus e a seleção dos focos. Os testes de painel e frota continuam em `tests/painel-esportivo.test.ts`, `tests/esportivos.test.ts` e `tests/frota-br.test.ts`.

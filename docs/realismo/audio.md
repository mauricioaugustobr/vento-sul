# Áudio de condução e ambiente

A meta é reconhecer pelo ouvido quando o carro perde carga, uma roda sai da pista, a cabine se abre ou a margem dá lugar ao mar. Todos os efeitos novos são sínteses originais. As mudanças usam o Web Audio, a simulação e os controles de volume existentes. Não há arquivos de áudio adicionais, novas dependências ou alterações na trilha e nas estações.

## Referências e decisões

| Fonte | O que orientou o trabalho |
| --- | --- |
| Rockstar Games, [Vice City](https://www.rockstargames.com/VI/only-in-leonida/vice-city) e [Grassrivers](https://www.rockstargames.com/VI/only-in-leonida/grassrivers) | Referência estética de GTA VI para a transição entre orla urbana e áreas alagadas. A Rockstar apresenta os locais. Não se presume como o jogo gera, posiciona ou mistura sons. |
| Playground Games, [Forza Horizon 5, Road to Mexico](https://forza.net/news/forza-horizon-5-road-to-mexico-july-update) | A equipe descreve gravações em pista, inclusive de desaceleração, e medições da resposta da cabine. Aqui, a retirada de carga tem uma textura própria e a perspectiva da cabine usa filtros e ganhos. |
| Turn 10, [Forza Motorsport, In the Garage](https://forza.net/news/in-the-garage-audio-discord-ama) | A equipe explica a separação de fontes do carro e o uso de parâmetros físicos e da câmera. Em Vento Sul, admissão, escapamento, transmissão e rodagem respondem a sinais diferentes da simulação. |
| Naughty Dog, [Aural Immersion, The Last of Us](https://gdcvault.com/play/1021246/Aural-Immersion-Audio-Technology-in) | O resumo da apresentação de Jonathan Lanier trata de oclusão, mixagem dinâmica e inteligibilidade. Por isso, um obstáculo entre veículo e câmera reduz nível e agudos, e uma fala em reprodução recua o ambiente. |
| Sucker Punch, [Big World, Small Team, Ghost of Tsushima](https://www.gdcvault.com/play/1026976/Big-World-Small-Team-Designing) | O resumo descreve uma paisagem sonora adaptada à região, hora e clima. Aqui, terreno, tráfego, vento, chuva e umidade definem a atividade local. |

Os coeficientes, limiares, sínteses e limites de custo abaixo são escolhas deste projeto. Não foram extraídos dados, sons ou algoritmos desses jogos.

## Como o som acompanha a cena

O Ferro Negro e o Corisco Z ilustram a diferença entre dois V8. O primeiro agrupa pulsos na saída de cada bancada. O segundo alterna os lados. O comprimento e o ganho relativo das saídas introduzem uma segunda cadência no ronco e preservam a fase da admissão. O gerador de áudio calcula as duas contribuições ao preparar cada amostra. A quantidade de fontes de áudio em reprodução permanece a mesma.

Na troca de câmera, o filtro passa gradualmente pelas oitavas entre cabine e rua. Motor, vento, animais e chuva acompanham a mesma transição. A porta aberta deixa passar mais agudos. A classificação do teto é compartilhada entre o som e a umidade dos ocupantes. No Arpoador S e no Camburi Spyder, a cabine fica aberta ao som ambiente. A posição e a velocidade da palheta no vidro controlam o atrito da borracha em estéreo, inclusive na última passada após a chuva.

O mixer já cruzava três faixas de rotação, posicionava fontes em estéreo e diferenciava superfícies. Faltavam detalhes de transição. Por exemplo, o mesmo giro pode ocorrer com o pedal aberto ou com o carro desacelerando. Aves e sapos também repetiam sequências longas, e uma camada de pneu podia continuar tocando depois de sair do raio de interesse.

- **Motor.** Em `src/audio/conducao.ts`, a carga, a pressão do turbo e a abertura da admissão têm tempos de resposta distintos. A troca interrompe o fluxo. O engate ocorre uma vez, quando a transmissão volta a acoplar. Soltar o pedal pode produzir alívio do turbo e retenção. A cadência básica das texturas de combustão segue `rpm × cilindros / 120`, com limites de reprodução. O elétrico usa o giro do rotor, fica em silêncio na imobilidade e realça a regeneração.
- **Piso.** Cada contato existente informa material, carga normal, escorregamento, lado e pneu furado. Uma roda na terra e outra no asfalto podem ser ouvidas juntas. Piso molhado reduz o chiado de derrapagem e acrescenta gotas. Uma elevação brusca da carga aciona o impacto de suspensão, com intervalo mínimo entre disparos. O passo do jogador considera abrigo, material e profundidade da água.
- **Movimento.** O vento aparente usa a velocidade do corpo em relação ao ar. O sopro de uma passagem depende da velocidade relativa. O efeito Doppler usa a velocidade radial limitada a ±90 m/s e é neutro no veículo do jogador. A entrada na água distingue o primeiro impacto da esteira contínua do casco.
- **Paisagem.** Em `src/audio/paisagem.ts`, o gradiente da distância à margem aponta a água e a altura da onda modula a arrebentação. Mangue, cais e costa exposta têm proporções próprias de marolas e espuma. A posição das quedas vem dos emissores de névoa das cachoeiras, excluindo vapor. O fundo urbano acompanha o fluxo e a direção do tráfego. Aves e anfíbios chamam em intervalos irregulares a partir de pontos estáveis em células de 18 m. A atividade varia com a hora, chuva, proximidade da água e circulação de veículos.
- **Perspectiva.** A direção da câmera orienta o panorama. Na cabine fechada, abrir uma porta libera agudos do exterior. Cobertura reduz o vento e a chuva e interrompe o impacto direto no teto. Sob a água, o exterior passa por um filtro de 420 Hz, com bolhas e corrente moduladas pela natação. Durante a fala, o ganho dos efeitos do mundo recua para 76%.

## Integração e custo

`Audio.update(dt)` já recebe tudo de que precisa pelo estado de `Game`. O ciclo do jogo continua usando `step`, `stroke`, `levels`, `idle` e `sairDaCidade`. Não é preciso transmitir novos parâmetros, alterar a física ou preparar pacotes em ferramentas externas.

| Recurso | Celular ou aparelho fraco | Demais aparelhos |
| --- | ---: | ---: |
| Veículos selecionados a cada 220 ms | 4 | 7 |
| Detalhes de admissão e retenção | Jogador | Jogador e veículos a menos de 16 m |
| Intervalo mínimo entre sondagens de oclusão de veículos, compartilhado por todo o mixer | 105 ms | 57 ms |
| Amostragem do entorno, com até um raio vertical de abrigo | 380 ms | 280 ms |
| Perfis de motores das séries `br` e `sp` no cache | 9 | 16 |

O jogador tem prioridade e sirenes e buzinas recebem peso extra. As fontes que saem da seleção perdem ganho e são liberadas na seleção seguinte. Durante essa transição, ainda podem existir nós da seleção anterior. Camadas silenciosas do ambiente dispensam filtros e panoramas até serem necessárias. A leitura de pneus reutiliza os contatos da física.

Os geradores de `src/audio/detalhes.ts`, `loops.ts` e `bank.ts` usam o worker de síntese existente, com a alternativa local já disponível. Os oito sons contínuos novos ou revisados e todas as variantes dos quatro efeitos curtos somam **5.158.452 bytes de PCM** mono a 44,1 kHz, cerca de 4,92 MiB. Os quatro ciclos anteriores de mar, cidade, pássaros e sapos somavam cerca de 9,59 MiB quando todos carregados. A conta considera apenas as amostras desses grupos. Não estima a memória total do jogo, cópias temporárias, outros bancos, nós nem a convolução.

O mixer reutiliza os buffers, como permite a [API AudioBufferSourceNode](https://developer.mozilla.org/en-US/docs/Web/API/AudioBufferSourceNode). A maioria das transições usa [AudioParam.setTargetAtTime](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setTargetAtTime). Como o alvo exponencial se aproxima do zero gradualmente, zerar o volume geral ou de efeitos cancela a automação e grava zero no ganho correspondente, inclusive no desbloqueio inicial. A pausa atenua os canais externo e interno. A saída da cidade encerra as fontes locais e preserva o dispositivo já desbloqueado.

## Verificação

Para reproduzir os testes do código, na raiz do projeto execute

```sh
npm run typecheck
npm test -- tests/sons-realismo.test.ts tests/sons-mixer.test.ts tests/sons-motores.test.ts tests/sons-movimento.test.ts tests/dublagem.test.ts tests/fala.test.ts tests/radio.test.ts
```

- `sons-realismo` cobre respostas entre 20 e 120 Hz, superfícies, suspensão, direção da água, habitats, tamanho dos buffers, energia, pico, desvio médio e continuidade nas emendas dos ciclos.
- `sons-mixer` executa o mixer em um contexto simulado com o orçamento reduzido. Inclui aceleração e trocas de um carro no Rapier, elétrico, casco, passos, abrigo, oclusão, pausa, volume, velocidade relativa, reativação no lado correto, descarte, cache e limite de veículos.
- Em um ensaio adicional com `OfflineAudioContext` no Chrome, um carro `br007` a 4.210 rpm e 24 m/s foi renderizado em estéreo por 0,8 s, com atualizações a 30 Hz e os controles geral e de efeitos em 85% nos casos audíveis. Foram comparados exterior, cabine, retenção, chuva, imersão, volume geral zero e efeitos zero, a 44,1 e 48 kHz. Os quatro casos de silêncio tiveram pico zero. O maior pico das cenas audíveis foi 0,308 em escala unitária. O ensaio usou os geradores locais e a cadeia de Web Audio, sem carregar arquivos pela rede. Ele não mede o pior caso de uma cidade inteira.
- Em um ensaio separado no Chrome, o módulo de `src/audio/worker.ts` foi empacotado em memória e executado como Web Worker. As 11 solicitações de síntese voltaram com as variantes esperadas e amostras finitas. Esse ensaio verifica o transporte dos buffers, sem exercitar o carregamento por HTTP.

## Limites e escuta em aparelho

A espacialização é estéreo. O modelo aproxima a oclusão por uma linha contra geometria fixa e reaproveita a reverberação de rua existente. Não simula difração, reflexões por sala ou a resposta medida de uma cabine. A direção de cada chamada curta da fauna é calculada no disparo. Os animais são estilizados, sem pretensão de identificar espécies. O tipo de margem é uma estimativa baseada no mapa.

A validação em alto-falantes físicos e a medição de custo em celulares reais continuam em aberto. Para uma escuta comparável, manter o mesmo volume e percorrer o seguinte trajeto.

1. Acelerar um turbo, trocar de marcha e soltar o pedal. Repetir com um elétrico e conferir o silêncio em repouso.
2. Passar com duas rodas no acostamento, cruzar pista molhada e entrar em uma cobertura sob chuva. Abrir uma porta na câmera interna.
3. Ouvir um veículo cruzar uma esquina e reaparecer. Comparar com outro carro seguindo lado a lado na mesma velocidade.
4. Caminhar do centro à margem, virar a câmera, entrar na água e mergulhar. Repetir ao anoitecer em área de mangue.
5. Durante a chuva, pausar, retomar, zerar efeitos, restaurar o volume e trocar de cidade. Conferir também o primeiro toque após bloquear a tela do celular.

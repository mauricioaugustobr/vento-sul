# Luz, ruas e água no Vento Sul

As referências, escolhas de implementação, limites e roteiros para conferir o jogo estão organizados por tema. Consulte [céu e iluminação](realismo/ceu-e-luz.md), [pessoas e movimento](realismo/pessoas.md), [veículos e cabine](realismo/veiculos.md), [água e vegetação](realismo/natureza.md), [som ambiente e condução](realismo/audio.md) e [ajustes para PC e celular](realismo/pc-e-celular.md).

A avaliação da referência usa três quadros públicos do [vídeo enviado](https://www.youtube.com/watch?v=dlZeO00B3aU). O YouTube exigiu login para reproduzir o vídeo. Os quadros orientam a comparação da luz e dos materiais. A avaliação em movimento foi feita no próprio jogo.

## O que observar

- Na [rua arborizada](https://i.ytimg.com/vi/dlZeO00B3aU/hq1.jpg), as árvores projetam sombras sobre a pista. Na Praia do Coral, em São Telmo, o vento move folhas e sombras no mesmo ritmo. A sombra na base de uma árvore acompanha a inclinação do solo. Se um poste cair, a marca de contato deve sumir.
- No [cruzamento](https://i.ytimg.com/vi/dlZeO00B3aU/hq2.jpg), o contraste separa calçada, faixa e asfalto. No jogo, a via define o grão do piso, os remendos e as marcas de pneus. O relevo diminui à distância. Os vidros e o verniz refletem a rua. Na chuva, o asfalto devolve a luz da lanterna e do freio.
- Na [estrada sob nuvens](https://i.ytimg.com/vi/dlZeO00B3aU/hq3.jpg), o horizonte continua claro sob a cobertura de nuvens. Compare o mesmo trecho no sol da manhã, ao entardecer e na neblina. Observe o contraste das placas próximas, a luz nas fachadas e o brilho dos olhos e da pele dos personagens na sombra.

## Mar, rios e marinas

A física em `src/world/sea.ts` e os shaders em `src/gfx/glsl.ts` usam as mesmas seis ondas. A profundidade modula a altura sobre bancos de areia. Na praia, a espuma segue o contorno da costa e a areia molhada continua visível sob a água rasa. Lagos e rios mantêm as cores de cada cidade. A câmera submersa usa a transparência da água para atenuar a luz com a distância. Passar por um túnel abaixo do nível do mar não ativa esse efeito.

Em `src/gfx/mar.ts`, a projeção de raios sobre a areia gera as linhas de luz do fundo e o detalhe da espuma. Os dois padrões usam canais livres das texturas existentes. Até quatro cascos próximos alteram a superfície. O rastro se alarga com a velocidade, acompanha a curva e desaparece depois da passagem. Uma embarcação amarrada acompanha as ondas sem deslocar o ponto de embarque.

São Telmo tem cinco píeres públicos, separados do píer de missão. Nas outras 16 marinas, o ponto de saída respeita a direção do píer e as posições de entrega de veículos. Para testar, caminhe até uma lancha ou um jet ski, embarque, desembarque e confira se o personagem fica sobre a madeira. Volte a embarcar, acelere até passar o fim do píer e faça uma curva. Repita sob chuva e confira o rastro em velocidade.

## Orçamento gráfico por perfil

- **Baixo.** Um mapa de sombras de 512 × 512 guarda prédios e vegetação. Ele acompanha o deslocamento e a direção do sol. Carros e pedestres ficam fora da sombra estática. A grama reage aos passos e às rodas em um raio de dez metros. A recuperação após falha de abertura desativa esse mapa, os tufos, a vista traseira e o volume das nuvens. A água reutiliza a inclinação das ondas calculada nos vértices.
- **Médio.** Duas regiões de sombra acompanham a câmera. A luz do fundo aparece nos trechos rasos. A grama ganha mais hastes por tufo e a superfície da água recebe anéis de chuva.
- **Alto e Ultra.** O jogo usa a cor e a profundidade da cena para refletir objetos próximos na água e no asfalto molhado. Se o objeto sair da tela, o reflexo volta ao ambiente. O cubo de reflexão recebe seis faces no primeiro quadro e em mudanças bruscas de lugar, horário ou chuva. Durante a viagem normal, recebe uma face por quadro.

No celular, uma vaga de memória reutilizável recebe a carroceria detalhada do veículo do jogador, inclusive no perfil baixo. O restante do trânsito usa modelos mais leves. O jogo mantém os mesmos gestos e ações nos controles de toque, teclado e controle físico.

## Como repetir a comparação

Com o Vite na porta 5199 e o Playwright disponível, estes comandos do PowerShell colocam o mesmo Vendaval branco em quatro cenas. O horário usa horas decimais. Para testar outros perfis, troque `alta` por `baixa`, `media` ou `ultra`.

```powershell
$env:Q='q=alta&car=vendaval&turn=21&distance=5.7'
node tools/shot.mjs assets-src/comparacao avenida:1519.9,1.65,-1244.9,-11.3,-7,16.45,limpo,52 brisa:1524.9,1.8,-1173.4,76.8,-8,12,limpo,54 litoral:1520,1.65,-1480,-111,-4,17.5,nublado,53 chuva:1504,1.7,-1150,168,-7,15,chuva,55
```

Para comparar o litoral, tire a opção de veículo. O último parâmetro `abs` mede a altura da câmera em relação ao nível do mar.

```powershell
$env:Q='q=alta'
node tools/shot.mjs assets-src/comparacao praia:885,3.1,-13,5,-8,10.25,limpo,55,abs espuma:892.7,2.55,-13,72,-44,12.8,limpo,58,abs mar:859,5,280,110,-8,7.15,limpo,58,abs mergulho:939,-1.62,-78,-83,-8,13.5,limpo,59,abs
```

As capturas isolam os materiais e o terreno. Para observar as embarcações e o trânsito, abra uma partida. Verifique o tempo de GPU, o tempo total por quadro e o consumo de memória em cada perfil, no mesmo percurso e na mesma resolução. A emulação de toque no computador não mede o desempenho de um celular físico.

Na bateria de testes, `tests/cais.test.ts` cobre o embarque em São Telmo. Os testes de cidades verificam a profundidade e a folga para entregas nas demais marinas. Os testes gráficos cobrem as texturas, o ciclo de vida da espuma, os perfis de sombra e a troca entre as versões dos carros próximas e distantes.

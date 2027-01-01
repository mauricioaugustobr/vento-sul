# Pessoas, olhar e movimento em Vento Sul

A meta é que o jogador perceba para onde alguém está olhando, quem está com a palavra e onde o corpo se apoia. Os ajustes usam os modelos, as articulações e as animações de Vento Sul. Valem em qualquer cidade que use esses personagens.

## Referências e escolhas

- A [galeria de Grand Theft Auto VI da Rockstar](https://www.rockstargames.com/VI/media/screenshots) e o [segundo trailer](https://www.rockstargames.com/videos/cpys7u21) servem de referência visual para rostos sob luz oblíqua, conversas e pessoas dentro de veículos. O teste de cabine em Vento Sul revelou um passageiro com os braços suspensos sobre o painel. Agora as mãos descansam no colo, acompanhando o banco, a altura dos joelhos e a espessura das roupas. Não presumimos como a Rockstar implementa essas cenas.
- [Keith Paciello, da Naughty Dog, sobre The Last of Us Part II](https://blog.playstation.com/2020/08/28/the-story-behind-the-last-of-us-part-iis-staggeringly-realistic-in-game-character-facial-animation/) descreve a combinação de pequenos movimentos dos olhos, expressão, respiração e foco em um alvo. No nosso jogo, os dois olhos convergem para o interlocutor depois das correções do corpo. A cabeça acompanha com atraso. As pálpebras seguem a direção do olhar e fecham mais rápido do que abrem.
- [Bryan Collinsworth, na GDC, sobre os companheiros em movimento](https://media.gdcvault.com/GDC%2B2021/Bringing_Allies_To_Life_In_TLOU2.pdf#page=31) discute pontos de interesse dinâmicos. Nas rodas de conversa de Vento Sul, os personagens usam a posição dos olhos de quem está falando. A expressão de quem ouve reage com menor intensidade e volta ao repouso individual. Uma fala animada também pode acompanhar a caminhada.
- A Guerrilla mostra como [Fede Romero avalia pose e ritmo em Horizon Forbidden West](https://www.guerrilla-games.com/read/guerrilla-spotlight-fede-romero) e como [Michel Lefèvre refina o desempenho dos atores](https://www.guerrilla-games.com/read/guerrilla-spotlight-Michel-Lefevre). Aqui uma sílaba forte pode iniciar um gesto, com tempos diferentes para ombro, pulso e dedos. O intervalo mínimo entre acentos evita um movimento para cada som. Numa ligação, a mão ocupada permanece junto da orelha. Ao consultar o aparelho, o alvo acompanha a tela.
- O princípio de [alinhar os pés à inclinação do chão, descrito pela Epic](https://dev.epicgames.com/documentation/unreal-engine/pose-warping-in-unreal-engine?lang=en-US), orientou o apoio em rampas. A física do próprio jogo mede o piso sob o calcanhar ou o antepé. A rotação do tornozelo conserva o balanço do passo e o contato já calculado para cada pé.

## Acabamento e desempenho

Na água, os pulsos descrevem um oito logo abaixo da superfície. As pernas se alternam para sustentar o tronco. O esforço dá lugar às braçadas de deslocamento quando o jogador volta a nadar. Ao sair, a barra da roupa, o tronco, a pele e o cabelo secam em tempos diferentes. O nível atingido pela água, a chuva e as condições locais de secagem orientam a transição. Teto de carro fechado e marquise protegem da chuva. Nos conversíveis, a cabeça continua exposta.

A sombra recebe um filtro central e um anel de quatro amostras para a luz avançar pelas bochechas sem saltos. No pescoço, o material da parte de cima da roupa e o da cabeça convergem para o mesmo brilho e a mesma oclusão à medida que se aproximam da junção. Testa, nariz e lábios têm brilhos distintos. Ajustamos a textura que produzia faixas repetidas na testa, a sombra da pálpebra sobre a íris e o reflexo na borda inferior do olho. A chuva altera o brilho da pele exposta. A escala dos poros usa coordenadas relativas à câmera para conservar precisão em viagens longas.

As mudanças reutilizam o esqueleto de 45 ossos, as texturas e as chamadas de desenho existentes. O cálculo mais preciso do olhar e os gestos finos em pé ficam restritos a menos de 18 metros. Na caminhada o personagem controlado usa até duas consultas de piso por quadro. Para pedestres a menos de 7 metros, cada pé pode reaproveitar o plano por cerca de 100 ms ou até se deslocar 20 cm. O apoio adicional diminui entre 2,6 e 3,2 m/s, quando a corrida assume o movimento.

## Como conferir

1. Aproxime-se de duas pessoas conversando. Compare quem fala e quem ouve. Observe a direção dos olhos durante uma mudança de postura.
2. Ande com cada protagonista numa ladeira e pare de lado. Compare a inclinação dos tornozelos. Corra e pare para acompanhar a recuperação do fôlego.
3. Entre em um esportivo com passageiro, olhe para a direita e faça uma curva. O painel deve permanecer livre. Durante o diálogo, o carona pode olhar para o motorista e levantar uma mão, mantendo a outra apoiada. Quem dirige segue atento à pista.
4. Observe um rosto de perto sob luz lateral e na chuva. Compare também o perfil gráfico baixo, em especial os olhos e a testa.
5. Entre no mar até os joelhos e volte à areia. Depois mergulhe e deixe o personagem boiar. Compare a roupa e o cabelo ao sair e acompanhe a secagem dentro de um carro fechado.

Execute `npm test -- --maxWorkers=1 tests/gestos-naturais.test.ts tests/cabine.test.ts tests/umidade.test.ts` para verificar o olhar, a fala, as rampas, o telefone, o contato dos braços, a flutuação e a secagem. Os testes usam as malhas e os movimentos do jogo. As verificações visuais em perfil baixo via navegador de PC não medem o desempenho de um telefone físico.

O sistema continua combinando animações com correções procedurais. Os dedos compartilham parte das articulações e o contato das mãos com a roupa é aproximado. Tecidos volumosos, poses extremas e quinas de degraus podem exigir correções específicas.

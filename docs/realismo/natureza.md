# Água e vegetação no Vento Sul

## Referências e decisões

As vistas de Leonida Keys e Grassrivers em [Only in Leonida, da Rockstar Games](https://www.rockstargames.com/VI/only-in-leonida), orientaram o contraste entre águas costeiras claras, rios com sedimentos e vegetação à margem. As imagens de GTA VI serviram como referência visual. O jogo usa seus próprios cenários, texturas procedurais e código.

O estudo da Rare [The Technical Art of Sea of Thieves](https://history.siggraph.org/wp-content/uploads/2022/09/2018-Talks-Ang_The-Technical-Art-of-Sea-of-Thieves.pdf) relaciona profundidade, vento, cristas, espuma e a visão do céu durante o mergulho. Aqui a luz atravessa uma coluna de água cuja espessura muda entre o fundo, um casco e um braço. Essa diferença permite enxergar o nadador mesmo sobre águas profundas.

A Sucker Punch mostra como combina rajadas e a reação da vegetação ao contato em [How stunning visual effects bring Ghost of Tsushima to life](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/). A [apresentação de Eric Wohllaib na GDC](https://gdcvault.com/play/1027033/Advanced-Graphics-Summit-Procedural-Grass) também orientou a decisão de reservar o detalhe geométrico do capim à vizinhança da câmera.

## Como funciona

- As ondulações curtas seguem o vento por cima das ondas que já movem barcos e banhistas. Elas alteram a reflexão e a refração, mantendo a altura usada pela física. O reflexo solar se alarga à distância para reduzir cintilação. A chuva forma perturbações na superfície enquanto está caindo.
- A transparência varia com o caminho até o primeiro objeto opaco, a cor local da água e os sedimentos. A luz concentrada pelas ondas desenha linhas móveis de claridade no fundo. As pequenas marcas de areia permanecem no leito. A espuma da arrebentação segue os contornos rasos, se desfaz na volta e perde opacidade em contato com a areia.
- Abaixo da superfície, a direção do olhar e a inclinação de cada onda determinam se vemos o céu refratado ou o reflexo do que está submerso. Nos perfis alto e ultra, junto a um nadador na superfície, a água usa também a cor e a profundidade da cena visível para refletir o corpo. A imagem desaparece gradualmente entre 3,7 e 6 metros de distância. A passagem extra da atmosfera continua suspensa durante o mergulho.
- As copas, a grama e a cor do terreno respondem à mesma frente de vento. Galhos, pontas das folhas e hastes mais leves oscilam em ritmos diferentes. A iluminação usa os detalhes das folhas e da casca perto da câmera. A sombra da copa acompanha o movimento.
- A passagem de pessoas e veículos dobra o capim. Cada tufo guarda a direção e o instante de contato, se curva e retorna em cerca de um segundo. A suspensão informa quais pneus tocam o solo. Assim um carro pode deixar duas trilhas e uma moto empinada só marca o terreno com o pneu traseiro. O cálculo acompanha o trecho percorrido entre quadros, ignora saltos e separa o piso de uma ponte do gramado abaixo. As marcas acompanham o ponto do terreno quando a câmera muda de célula.

## Custo e limites

| Perfil | Mar | Capim |
| --- | --- | --- |
| Baixo | Refração, espuma e ondulação de chuva simplificada | 9 triângulos por tufo, com vento e contato |
| Médio | Acrescenta anéis de chuva, ondas finas e luz concentrada no fundo | 15 triângulos por tufo, com contato |
| Alto e ultra | Duas escalas de gotas e imagem do nadador vista de baixo | 21 triângulos por tufo, com contato e nervura próxima |

O detalhe da superfície reaproveita os canais de textura existentes. O espelho do nadador aproveita a mesma cópia de cor e profundidade usada na refração, sem redesenhar a geometria. Objetos ocultos ou fora da tela ficam de fora dessa aproximação. A espuma e as marcas na areia são efeitos visuais. O relevo, o nível do mar, as rotas navegáveis e o traçado das cidades foram preservados.

Os tufos usam uma única chamada de desenho. A inclinação do solo custa dois bytes por raiz. A dobra usa três valores de ponto flutuante por raiz. O cálculo dos contatos consulta as pequenas células ao redor de cada passo ou roda. O perfil baixo acompanha até 2.500 raízes, com alcance de dez metros. A recuperação após uma falha de inicialização dispensa essa geometria e mantém as variações no terreno.

Na abertura da cidade, cada piso rígido marca um bit para cada raiz que ele encobre. A máscara dispensa guardar a geometria de calçadas, escadas e ruas para a grama. Só os gramados elevados precisam dos planos de altura. As mesmas coordenadas determinam o bit e a posição da raiz no jogo.

## Água nas divisas

Ao sair da malha urbana, a altura da câmera, a física e o desenho do relevo usam os mesmos triângulos. A consulta segue os lados retos e os arcos nos quatro cantos. No mar aberto, o último valor de altitude da cidade deixa de influenciar a profundidade. Isso evita tanto a câmera acima de uma encosta invisível quanto a falta de água sob os viadutos.

Nas cidades com relevo distante, a última faixa desce até o fundo do mar. Nas cinco cidades em que o solo acabava acima da água sem uma faixa externa, uma margem de 180 m faz a ligação. Em São Telmo a malha já termina submersa e conserva a geometria original. Os eixos, as alturas do asfalto e os acessos das rodovias continuam nas posições gravadas.

## Como conferir

1. Em São Telmo, nade perto de um barco em água clara. Observe os braços na linha d’água e, ao mergulhar, compare o olhar para cima com a visão rasante da superfície. Afaste-se e confira se a imagem do corpo se dissolve.
2. Na praia, acompanhe o avanço e o recuo da espuma com a câmera perto da areia. Compare sol, temporal e o instante em que a chuva termina. Volte à noite para conferir o desaparecimento das linhas de sol no leito.
3. Atravesse um gramado a pé, de moto e de carro. Observe a recuperação das hastes depois da passagem e o movimento das copas em uma rajada. Compare os perfis baixo, médio e alto.
4. Entre em um túnel seco abaixo do nível do mar. A câmera deve conservar o ar limpo. As verificações de regressão estão em `tests/mar.test.ts`, `tests/mar-aberto.test.ts`, `tests/pipeline.test.ts`, `tests/grama.test.ts`, `tests/atmosfera.test.ts` e `tests/shaders.test.ts`.

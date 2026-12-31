# Modelos, texturas e sons

Tudo o que se vê e ouve foi feito para o jogo, quase sempre por código.

## Abrir os modelos em outro programa

Os modelos do jogo são compactados. Para gerar cópias comuns em GLB, que abrem em Blender, Unity, Unreal e Godot:

```bash
node tools/unpack.mjs modelos
```

A pasta `modelos` recebe veículos (`v`), pessoas (`p`) e prédios e objetos (`b`). Cada modelo tem três níveis de detalhe, com final `.0`, `.1` e `.2`.

Duas informações vão guardadas nos vértices, e não em imagens:

- `COLOR_0`: cor (sRGB) e, no alfa, a sombra de contato;
- `_PBR`: rugosidade, metal, tipo do material e um valor extra. Os tipos estão em `KIND`, no arquivo `tools/blender/vslib.py`. O tipo 1 é a pintura do carro, que o jogo colore na hora.

A exceção são as pessoas, que usam imagens em `public/assets/p/t1024`.

## Refazer ou criar modelos

Os modelos nascem de programas em Python que usam o Blender 5 como biblioteca (`pip install bpy`), com `numpy`, `scipy`, `pillow`, `fonttools` e `brotli`.

| Programa em `tools/blender` | O que faz |
| --- | --- |
| `cars.py`, `carlib.py`, `carkit.py` | carros |
| `craft.py`, `wings.py`, `boats.py`, `heavy.py`, `bike.py` | aeronaves, barcos, ônibus, caminhão, moto |
| `entrega.py` | caminhão Apressado, com o baú aberto e as pinturas do Mercado Liso e da Xepee |
| `build_vehicles.py` | exporta um veículo com os três níveis de detalhe |
| `builds.py`, `arch.py` | prédios |
| `amanha.py` | Museu do Amanhã, com píer, acessos, espelhos d’água, escultura, cobertura, salão e placa |
| `seal.py` | carroceria, vidros, óticas, interior e comandos do BYD Seal |
| `casa.py` | móveis e peças dos interiores: sofá, cozinha, filtro de barro, camas, portaria, escritório, elevador; e na rua o transformador e o poste de concreto |
| `navio.py` | o casco, os conveses, as sacadas, a piscina, a chaminé e a ponte do navio de cruzeiro; os ambientes de dentro são montados pelo jogo em `src/world/navio.ts`, com as mesmas medidas |
| `comum.py` | o que várias cidades do interior usam: casas térreas e sobrados de telha, pórtico verde de rodovia, rodoviária, coreto, cruzeiro, placa de obra e a oficina de estátuas (`tools/estatua.ts` põe um personagem do jogo em pose e entrega a malha) |
| `esculturas.py`, `cristo.py` | as estátuas do Brasil, esculpidas como campos de distância a partir de fotografias dos monumentos: Cristo Redentor, Padre Cícero, Os Candangos, anjos e evangelistas da Catedral de Brasília, Tiradentes, as virtudes do Museu da Inconfidência, a Abertura dos Portos de Manaus e os relevos do Obelisco |
| `ouroalto.py` | Ouro Alto: Casa da Câmara, igreja de torres redondas, capela, Grande Hotel Solar, chafariz, estação, locomotiva, vagão, mina e a coluna da praça |
| `candango.py` | Candangópolis: Congresso, torres gêmeas e a passarela entre elas, catedral de vitrais, ministérios, torre de TV, palácio, museu, teatro, blocos das superquadras e os candangos de bronze |
| `templos.py` | catedrais góticas em que se pode entrar (nave com abóbada, vitrais, rosácea, torres e bancos) e igrejas barrocas com talha dourada, azulejos, altares e forro pintado |
| `garoa.py` | São Garoa: museu suspenso, edifício em onda, torre com mirante, mercado municipal, auditório, obelisco, Monumento às Bandeiras, portal e luminárias da Liberdade, antenas, muros grafitados e o mar de prédios do horizonte |
| `ladeira.py` | Santa Ladeira: o elevador com a ponte, a igreja dourada e a azul, o farol no forte, o forte redondo no mar, o trio elétrico, o mercado do porto, o saveiro e as barracas de renda e de berimbau |
| `boto.py` | Barra do Boto: teatro com foyer, plateia, camarotes e pano de fundo, mercado de ferro, barcos regionais, casas, restaurante e posto flutuantes, maloca, torre da floresta, boto-cor-de-rosa e seu chafariz, monumento do largo, bancas de peixe e de ervas e os pedaços de copa do horizonte |
| `neblina.py` | Nova Neblina: catedral de pedra, casas enxaimel, hotel, palácio do cinema, café colonial, rua coberta, pórtico, cantina com pipas, parreiras, cascata de basalto, estação e cadeiras do teleférico, pedalinho de cisne, plátanos e hortênsias |
| `jua.py` | Juá do Sertão: casas de platibanda, estátua do Padre Cícero, casa dos milagres, igreja matriz, barragem de pedra talhada, pedra da galinha, dinossauro e pegadas, galpão da feira, bancas de cordel, redes e barro, palhoça, barracas juninas, fogueira, arco e estrelas do arraial, catavento, cisterna, bode, jegue e plantas da caatinga |
| `pantanal.py` | Porto Tuiuiú: casario do porto e casarão-museu, estação, ponte de ferro e trem a diesel, barco-hotel, chalana, guincho do cais, pousada e chalés sobre palafitas, torre de observação, sede da fazenda, galpão, cercas, porteira, carro de boi, monumento, ninho, ipês, carandás, aguapés e os bichos: tuiuiú, garça, colhereiro, arara, jacaré, onça, boi e cavalo |
| `lencois.py` | Ponta dos Ventos: sobrados de azulejo (o desenho é feito no material `azulejo`, com quatro padrões), Casa da Festa, Mercado das Tulhas, fonte das carrancas, ruína, pelourinho, farol, cata-vento gigante, casas de palha, rancho de barcos, canoa de vela, varais, restaurante, radiola, boi, tambores, jardineira, arco do casamento, bancas, salsa-da-praia e guarás |
| `guanabela.py` | Guanabela: aqueduto de dois andares, bonde, arquibancadas e arco da avenida do samba, três carros alegóricos, museu, confeitaria, estádio, Cristo Redentor (escultura própria, em `cristo.py`: corpo, manto, mangas, mãos e cabeça como campo de distância), mirante, estação e cabine do bondinho, escadaria de azulejos, pedalinho e sobrados da Lapinha |
| `mercado.py` | Supermercados Guanabelo, em Guanabela: loja aberta por dentro (sete caixas, cinco gôndolas com mais de mil produtos, hortifrúti, açougue, padaria, geladeiras, palco do locutor), estacionamento com vagas pintadas e abrigo de carrinhos, totem e carrinho de compras; o portão de aço, as mercadorias que caem no chão, o estande rosa da Semana da Beleza e a casa com sofá e TV onde os desafios começam |
| `arrecifes.py` | Arrecifes: galo gigante, quatro bonecos gigantes que dançam, sobrados estreitos do porto velho e casas de Linda Marim, Casa da Cultura, torre de barro, caranguejo de ferro, sombrinhas (na rua, na praça e na mão dos passistas), rosa dos ventos, catamarã e placa do tubarão |
| `nazarem.py` | Nazarém: mercado de ferro com quatro torres, teatro com foyer, forte com canhões, galpões das docas, guindaste, casas de cacos de azulejo ("raio que o parta"), barquinhos popopô, paneiros de açaí, berlinda, banca de ervas, mangueira e manga, búfalos (`pantanal.py` ganhou a raça) e sobrados de azulejo |
| `foz.py` | Foz do Pinhão: cinco lances de cataratas com a água caindo, o rio de cima com ilhotas, passarela, mirante, estação-tubo, ônibus biarticulado, estufa com jardim francês, ópera de arame, ponte de arame, museu em forma de olho, casas polonesas de tronco e de tábua com lambrequim, quati e bote |
| `blumen.py` | Blumenópolis: montanha-russa de 782 m com looping (o traçado sai de `montanha.py`, que também diz ao jogo por onde o trem anda), estação e carrinhos, roda-gigante com 24 gôndolas, portal do parque, castelinho, pavilhão da festa com barril, mesas e canecas, casas de enxaimel, mastro de fitas, figueira com escoras, varal de renda, golfinho, tarrafa e as lâmpadas da ponte |
| `serra.py` | A serra de Blumenópolis: Pedra Furada, a igreja de quatro abóbadas de Urubici, mirante, muretas das curvas, taipas de pedra, casas de tábua com lambrequim, barraca de pinhão, sapecada, macieiras e caixas de maçã, ovelhas, gralhas-azuis e a pinha que cai |
| `desbrava.py` | O Desbravador, de Chapecó (Paulo de Siqueira, 1981), medido em fotografia: poncho de chapas com as soldas aparentes, machado, ramo de louro, polainas e o pedestal de paredes inclinadas em lascas de pedra |
| `cristoluz.py` | O Cristo Luz, de Balneário Camboriú, medido numa fotografia de frente: manto, disco do sol com o canhão de luz no ombro esquerdo, base e os balaústres do terraço |
| `araucaria.py` | Araucária adulta, velha e jovem. O lugar de cada tufo da copa, dos nós do tronco e do galho solitário foi medido numa imagem de quatro vistas; `--folhas` desenha as folhas no Cycles e `leaves.py` as põe numa faixa própria do atlas |
| `goias.py` | Pequinópolis: estação art déco com murais, teatro, relógio, quatro prédios déco, Casa Velha da Ponte com a mesa da poeta e os tachos de cobre, toboágua (traçado em `montanha.py`), cavaleiros das cavalhadas e mascarado, camarotes, pedras do Vale da Lua, queda-d'água, carro de boi, o maior pequi do mundo e árvores do cerrado |
| `chapada.py` | Cuiabrasa: estádio (arquibancadas em dois anéis com cobertura, torres de luz e traves com rede), paredão de arenito com cachoeira, colunas de pedra vermelha, obelisco do centro geodésico, viola de cocho gigante, ocas (a grande com redes, cestos e fogo de chão), colheitadeira, soja, peixes e termômetro de rua |
| `capixaba.py` | Penha do Mar: convento com igreja, torre e celas, Pedra Azul com o lagarto, galpão das paneleiras, fogueiras de queima, moqueca gigante, capela soterrada, salão de forró, fábrica de bombons, casaca gigante, chalé de serra e navio cargueiro que navega |
| `potiguar.py` | Três Reis: forte em estrela (muralhas, guaritas, canhões, capela e poço), cajueiro gigante com passarela, caju de cinco metros, dromedários em pé e deitados, montes e tanques de sal, cata-vento, foguete, rampa de lançamento, casa de controle com antena, torre da aerobunda e prancha |
| `paraiba.py` | Ponta do Seixo: farol de três pontas, hotel em anel com jardim e piscinas, pirâmide do São João, fogueira, mastro de bandeirinhas, matacões e pedra do capacete, laje de granito, pedra riscada de Ingá, pegadas e dois dinossauros, Bode Rei, letreiro e placas |
| `corais.py` | Barra dos Corais: farol sobre pilares, cabeças de recife com corais, jangada de passeio, museu de janelas rosas, Estátua da Liberdade do Jaraguá, torre do relógio, galpão, casas de taipa, atalaias e paliçada do memorial, Zumbi em chapa de aço, falésias coloridas, Gogó da Ema, cadeira gigante, letreiro, varal de filé, chapéu do Guerreiro e placas |
| `cajuacu.py` | Cajuaçu: caranguejo gigante da Orla, arcos com fonte, farol xadrez, catedral de duas torres, convento e cruzeiro de São Francisco, igreja de Santo Antônio, Museu da Gente Sergipana, paredões e gruta do Xingó, barco, carranca e cais flutuante, Oceanário com tubarão-lixa, arraia, mero, sargentos e tartarugas, tototó, catamarã, bar da croa, bar do caranguejo, barco de fogo, mastros de bandeirinha, roupa e chapéu dos Parafusos, letreiro, lampião duplo e cruz do Angico |
| `deltapedras.py` | Delta das Pedras: Pedra Furada, paredões e toca com pinturas rupestres da Serra da Capivara, Museu da Natureza com preguiça-gigante e gliptodonte, mastro da ponte estaiada com mirante, Palácio de Karnak e espelho d’água, estação ferroviária, Cabeça de Cuia, Porto das Barcas com casa do arco, guindaste a vapor e ruínas, Monumento do Jenipapo e covas do Batalhão, pedras de Sete Cidades, troncos fósseis, barco do Delta, banca de cajuína, placa e guarás |
| `mato.py` | plantas dos outros biomas: retorcidas do cerrado, buriti, carnaúba, carandá, açaí, mandacaru, xique-xique, juazeiro, cajueiro, cipreste, plátano, hortênsia, samaúma e vitória-régia; cada cidade leva as suas |
| `mobilia.py` | móveis de lugares grandes: fliperama, sinuca, restaurante, cozinha, teatro, piano, academia, piscina, terminal de embarque |
| `voo.py` | velames com estampas, asa-delta e rampa, urubu, alvo, barraca da escola, caixa que cai do céu |
| `aero.py` | aeroporto: saguão, pontes de embarque, escada, caminhão-tanque, bagagem |
| `bebida.py` | bebidas geladas: o copinho Guaravila (branco, com ondas de cor, nome na diagonal e gotas d'água), a lata Guaraná Jesuíno com azulejos, o isopor do ambulante com guarda-sol e a geladeira de porta de bar. As letras são recortadas das fontes da página; `itens.py` faz os retratos para a loja e a mochila |
| `props.py`, `feira.py`, `escada.py` | objetos de rua, barracas de comida, a escada |
| `flora.py`, `leaves.py` | plantas |
| `detail.py` | texturas de detalhe do chão e das paredes |

Para ver um carro sem exportar (as imagens vão para a pasta `PV`):

```bash
PV=. VIEW=fq,rq,side python tools/blender/cars.py hum --preview
```

Para exportar um veículo e preparar os arquivos do jogo:

```bash
python tools/blender/build_vehicles.py hum
```

```bash
node tools/pack.mjs v
```

```bash
node tools/hulls.ts
```

Os arquivos intermediários ficam em `assets-src`, que não vai para o repositório porque é grande e pode ser refeito.

### Um veículo novo

1. Descreva o carro em `tools/blender/cars.py` (copie `pipoca` ou `hum`) e coloque o nome em `SPECS`.
2. Exporte, prepare e gere os cascos de colisão com os três comandos acima.
3. Acrescente o nome em `CARS` (`src/core/assets.ts`) e as medidas de direção em `SPEC` (`src/physics/specs.ts`).
4. Para ele aparecer na rua, inclua-o em `src/actors/looks.ts`; para ser vendido, em `src/game/shops.ts`.

### Um prédio novo

Cada prédio é uma função que recebe o nível de detalhe `L` e devolve um `Prefab` (`tools/blender/arch.py`). Além do desenho, ela diz ao jogo três coisas:

- **Onde se bate.** `P.solid(x, y, z, largura, fundo, altura)` é uma caixa. Para lados inclinados ou redondos (pirâmide, cúpula, farol), use `P.casco(pontos)`, o corpo convexo que passa pelos pontos: com caixas sobraria uma faixa em que a pessoa entra na parede.
- **De onde se olha por dentro.** Se dá para entrar, diga onde alguém pode ficar com `P.olho((x, y, 1.7), …)`, pelo menos um ponto por cômodo. O exportador vira para esses pontos o lado certo de cada parede e cria o segundo lado das que também são vistas de fora. Sem isso, a parede some para quem está lá dentro.
- **Onde ficam luzes e placas**, com `P.light` e `P.sign`.

O teste `tests/interiores.test.ts` anda em volta e por dentro dos prédios da lista `LUGARES` e acusa quem entra numa casca ou vê uma parede por trás. Acrescente ali o seu.

### O carrinho da firma

O nome do carro, o da companhia de luz e o lema ficam numa linha só, em `tools/blender/cars.py`:

```python
CARNAME, UTILITY, MOTTO = 'Hum Mil', 'ELEN', 'a luz vai, mas volta'
```

Depois de mudar, exporte `hum` e a escada (`python tools/blender/escada.py all --out assets-src/b/escada.glb`) e rode `node tools/pack.mjs v b`. O nome que aparece nos menus está em `src/physics/specs.ts`.

## Pessoas

Os programas estão em `tools/people`. Eles partem dos dados do MakeHuman e do MPFB2, que não ficam neste repositório (veja [CREDITS.md](../CREDITS.md)). Coloque-os em `tools/people/data/mh` e `tools/people/data/mpfb` e rode:

```bash
python tools/people/build.py
```

```bash
node tools/people/lod.mjs
node tools/people/costura.mjs                                  # fecha a fresta entre rosto e pescoço, uma vez por arquivo novo
```

### Figurino do Dico do Catete

Execute `node tools/people/dico.mjs` para montar `public/assets/p/dico.glb` a partir de `p_florida.glb` e `p_office.glb`. A malha conserva a cabeça, os braços, o relógio e os óculos do primeiro modelo. A camisa fica por dentro da calça do segundo, que mantém o cinto, os sapatos e as articulações das pernas. O gerador cria três níveis de detalhe. O Vite prepara a cópia leve do celular.

O figurino fixo **Baile do Catete** combina uma camisa de losangos vinho com calça canela de risca de giz. Os dois tecidos usam a terceira camada de textura, desenhada em [panos-dico.ts](../src/gfx/panos-dico.ts). Em `dev/people.html`, use o personagem `dico` para conferir o conjunto.

## Sons e música

- Efeitos novos são calculados em Python, com `tools/audio/sons.py` (a oficina de física do som está em `som.py`), e vão para `public/sons`. O que ainda não tem gravação é calculado pelo próprio jogo, em `src/audio`.
- `tools/audio/eleven.py` produz as 19 faixas de `tools/audio/musicas.json`. O catálogo do Sound reúne os três primeiros instrumentais em `tools/audio/sound.json` e as 71 faixas regionais em `src/audio/regionais.json`. O jogo lê este último arquivo em `src/audio/stations.ts` e acrescenta cada música à emissora indicada pelo campo `radio`. Consulte [MUSICAS.md](MUSICAS.md) para ver as origens, a programação e as alternativas abertas.

## Movimentos
`tools/mocap` baixa as gravações, passa cada uma para o esqueleto do jogo e grava tudo em `public/assets/mov.bin` (menos de meio megabyte). A lista do que é usado, com arquivo, início e fim, está em `tools/mocap/build.py`. As conversas são de duas pessoas gravadas juntas (18_08 e 19_08): quem fala usa os trechos `fala1` a `fala3`, quem escuta usa `ouve`. As poses paradas são colocadas no prumo (`plumb`), porque as marcas das gravações deixam todo mundo inclinado para a frente. `node tools/tetos.ts` mede a altura do teto de cada carro.

```bash
python tools/mocap/build.py
```

Precisa só de Python com NumPy. No jogo, `src/actors/clips.ts` lê o pacote e `src/actors/motion.ts` escolhe, mistura e prende os pés no chão.

## Museu do Amanhã

O conjunto `x_saotelmo` só é carregado em São Telmo. O [projeto de Santiago Calatrava](https://www.archdaily.com.br/br/785756/museu-do-amanha-santiago-calatrava) e as [medidas da cobertura e dos balanços](https://revistaoe.info/calatrava-desafia-engenharia-em-obra-de-museu/) serviram de referência para a modelagem. A implantação foi adaptada à praia do jogo. As instalações do salão são originais.

```sh
python tools/blender/amanha.py all --out assets-src/b/x_saotelmo.glb
node tools/pack.mjs b
```

O eixo X segue da praia para o mar. Ao mudar as dimensões, confira o piso e os destinos em `src/world/amanha.ts`, o contorno em `src/ui/chart.ts` e a posição do eixo das aletas em `src/gfx/glsl.ts`. O material 39 usa o quarto canal para identificar água, piso, estrutura, vidro, aço e abertura das aletas. A posição das aletas é calculada da mesma forma na imagem e na sombra.

## Frota brasileira e galeria

Os modelos `br001` a `br110` derivam de oito famílias de carroceria do jogo. Cada linha de `tools/blender/frota.csv` indica a referência de design, o nome fictício, dimensões em centímetros, entre-eixos, rodas, acabamento e parâmetros de jogo. O nome de referência fica restrito ao catálogo de produção e à galeria. As dimensões, preços, potências e velocidades são aproximações para o jogo.

O `br111` usa carroceria própria, inspirada no [BYD Seal AWD](https://www.byd.com/br/car/seal). O nome aparece na oferta e no painel. O modelo não tem logotipo. A roda `aero` faz parte do conjunto compartilhado de rodas. Para refazer esse conjunto, execute `python tools/blender/build_vehicles.py wheels` antes de empacotar os veículos.

Para exportar, use o ambiente do Blender descrito acima com NumPy, SciPy, FontTools, Brotli e Manifold3D disponíveis no Python do Blender. A variável `VS_SITE` aceita caminhos de módulos separados pelo delimitador do sistema. Use `VS_BLENDER_EXACT=1` para recortar com o Blender quando o Manifold3D não estiver disponível.

```sh
python tools/blender/catalogo_br.py
blender -b --factory-startup --python-exit-code 1 -P tools/blender/build_frota.py
node tools/pack.mjs v
node tools/hulls.ts
node tools/tetos.ts
node tools/classificados.ts
```

Para recriar só uma carroceria, acrescente `-- br001` ao comando do Blender. O Vite reúne as malhas distantes em `assets/frota.glb` e entrega os detalhes individuais sob demanda. O áudio nasce em tempo de execução a partir dos perfis de `src/audio/motores.ts`. Os MP3 de demonstração usam o mesmo sintetizador.

Com os arquivos intermediários ainda em `assets-src/v`, Node 22.18+ e FFmpeg com libmp3lame, gere as fotos de estúdio, as amostras de quatro segundos e a galeria offline. A galeria precisa das pastas `fotos` e `roncos` ao lado do HTML. A carta viária é gerada a partir do traçado atual de São Telmo.

```sh
node tools/fotos-br.mjs
node tools/audio/amostras-br.ts
node tools/galeria-br.ts
node tools/mapa-telmo.ts
```

## Portas dos carros
`tools/blender/doors.py` separa as duas portas da frente da lataria pronta: casca, vidro, espelho, maçaneta e forro. O tamanho e a dobradiça vão para `src/physics/models.json`, e a coreografia de entrar e sair fica em `src/actors/embarque.ts` e `motion.ts` (`getIn`).

## Rostos
Cada personagem tem uma receita de rosto em `LOOK`, dentro de `tools/people/cast.py`: uma lista de traços e a força de cada um (`nose-hump .5`, `chin-cleft .3`). `tools/people/face.py` transforma a receita em malha, acrescenta a pequena assimetria que todo rosto tem, dobra a malha da cabeça e pinta o que é fino demais para ela: linhas dos lábios, margem e dobra das pálpebras, rugas conforme a idade, pintas, sobrancelha e raiz do cabelo fio a fio. A frente do rosto tem uma textura própria, mais nítida que a da nuca. Os poros vêm de uma camada calculada ao abrir o jogo (`pores` em `src/gfx/textures.ts`).

O cabelo guarda na textura a direção de cada mecha, e o brilho corre por ela (`gT` em `src/gfx/glsl.ts`).

### Acabamento dos nove rostos no Blender

Para reproduzir o elenco atual, execute na raiz do projeto com Node 22 ou superior e Blender 5. A revisão `1e0307d` fornece as malhas e a textura anteriores à escultura. Usar os modelos já acabados como entrada aplica as alterações duas vezes.

```bash
node tools/people/rostos.mjs prepare 1e0307d
blender -b -t 4 -noaudio --factory-startup --python-exit-code 1 -P tools/people/rostos.py
node tools/people/rostos.mjs pack
```

Em uma geração do zero, execute `prepare` sem a revisão logo depois de `lod.mjs` e `dico.mjs`, antes de fechar as costuras. O comando `pack` já executa `costura.mjs` nos nove modelos do elenco.

Os valores de `PROFILES` em `rostos.py` estão em milímetros. A escultura usa as posições do nariz e da boca de cada personagem nos três níveis de detalhe. Só a malha de perto recebe subdivisões. Para inspecionar as malhas e os pesos, abra `tools/people/.cache/rostos/Rostos.blend`. O jogo ajusta os lábios e adiciona os incisivos ao carregar os modelos.

## A UPA 24h

O prédio inteiro, por fora e por dentro, sai de `tools/blender/upa.py` (grupo `upa`), conferido com fotos livres de UPAs do Gama (DF), de Campos Belos (GO), de Olinda (PE) e de Caetité (BA): pórtico azul-celeste, rodapé de azulejo, letreiro pintado com UPA em verde e 24h em azul. Dentro há salão com 52 cadeiras de plástico viradas para o painel, recepção com vidro, triagem, corredor com linhas coloridas no chão, dois consultórios (um fechado), observação com cinco macas, farmácia e a sala do raio X, com a máquina quebrada. As fotos serviram só de referência; nenhuma entra no jogo.

As placas, os cartazes, a tabela de cores e o aviso do raio X são desenhados em `src/gfx/prints.ts` (`upa`) numa folha própria de 1024 x 768 (`folhaUpa`, em `src/gfx/signs.ts`), porque a folha das placas da cidade está cheia. O painel de senhas é uma `Placas` pequena que se redesenha a cada número. `P.x['sombra']` diz até onde a sombra dos cantos alcança: em salas de três metros, 1,1 m, senão a parede branca sai cinza.

### Outdoors, telões e relógios de rua

Os três suportes saem de `tools/blender/midia.py` (grupo `midia`). Quem escolhe o lugar é `src/world/midia.ts`, depois que a cidade inteira está pronta: ao lado das pistas largas, virado para quem vem, longe dos cartões-postais e com a vista livre. O que aparece neles vem de `public/anuncios/lista.json` e é desenhado por `src/game/anuncios.ts`: papel, pôster aceso e tela de LED com um ponto de luz para cada ponto da imagem. A arte da casa sai de `tools/anuncios/casa.mjs`. Veja [ANUNCIOS.md](ANUNCIOS.md).

## O vira-lata caramelo

O corpo é uma escultura por fórmulas (`tools/people/caramelo.py`), conferida com fotos livres de cães de rua: lombo, peito fundo, pernas finas, orelha que dobra na ponta, rabo de três juntas, pelo caramelo com barriga, meias e ponta do rabo claras. Sai em três níveis de detalhe e usa os mesmos 45 ossos das pessoas, cada um no lugar de um osso de cachorro (a lista está no alto do arquivo), por isso é desenhado junto com a multidão.

```
python tools/people/caramelo.py saida/p/caramelo.glb
ASSETS=saida node tools/pack.mjs p
```

Nenhum movimento é gravado: `src/actors/cao.ts` põe as patas no chão na ordem em que um cachorro as põe (passo, trote e galope, com a passada crescendo conforme a velocidade) e o corpo, o pescoço e o rabo acompanham. As poses são listas de medidas na tabela `POSES`. O que ele resolve fazer está em `src/game/caramelo.ts`. O pelo é o material 40 (`pelagem` em `src/gfx/glsl.ts`); 41 é o que é molhado, como olho e focinho; 42, o resto.

## O Juvenal
### Roupas do casal

Téo e Nando trocam cada peça sozinha: blusa, calça, calçado e colete são arquivos separados (`public/assets/p/teo.xadrez.glb`), feitos no corpo de cada um. A lista está no fim de `tools/people/cast.py`: uma linha `roupa(camada, nome, partes)` por peça. Os sufixos querem dizer: `_c`, o calçado que vai debaixo da calça comprida, sem o cano que furaria o pano; `_g`, o colete cortado para passar por cima de uma jaqueta. As botas de cano alto e os coletes são modelados por fórmulas em `tools/people/gear.py`.

```
python tools/people/build.py --notex teo.xadrez nando.xadrez   # só a forma
node tools/people/lod.mjs teo.xadrez nando.xadrez               # níveis de detalhe
node tools/roupas.mjs teo xadrez                                # retratos para a loja e a mochila (com o vite aberto)
```

Nomes, cores, preços e o que combina com o quê ficam em `src/game/roupas.ts`. O jogo só baixa a peça quando alguém a veste.

O cavalo é esculpido por fórmulas (campos de distância) em `tools/people/cavalo.py`, em cima do mesmo esqueleto das pessoas. Por isso ele senta, pedala, cai e levanta como todo mundo. Para refazer só ele: `python tools/people/build.py cavalo`.

## As companhias aéreas
O Tuiuiú 72 (`tools/blender/wings.py`) sai em três pinturas: JACI, ARARA e BOITATÁ. O nome, o prefixo e o desenho da cauda de cada uma são peças `kit_…` do mesmo modelo; as cores ficam em `LINHAS`, no arquivo `src/game/frota.ts`.

## Os interiores
Os cômodos não são modelos prontos: `src/world/plantas.ts` desenha a planta de cada andar (portaria, corredor, apartamento, quarto de hotel, escritório, cobertura) e `src/world/obra.ts` levanta paredes, vãos, rodapés e luz na hora em que alguém chega perto. As medidas dos prédios ficam em `src/world/predios.ts`, e o teste `tests/predios.test.ts` confere se cada janela de dentro cai na janela do modelo de fora. Pisos e revestimentos (taco, ladrilho hidráulico, granilite, mármore, azulejo...) são pintados pela função `casa` em `src/gfx/glsl.ts`.

Para criar um móvel, acrescente uma função em `tools/blender/casa.py`, exporte com `python tools/blender/casa.py all --out assets-src/b/casa.glb`, rode `node tools/pack.mjs b` e use o nome dele em `plantas.ts`.

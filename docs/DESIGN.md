# Vento Sul: documento de design

Jogo de ação em mundo aberto para navegador, original, de código aberto (MIT). Cidade, personagens, marcas, veículos, música e história próprios.

## Mundo
Cidade litorânea fictícia de **São Telmo** (Costa do Salitre). Eixos: x = leste, y = cima, z = sul, metros. Praia a leste, serra a oeste.

| Distrito | Onde (x, z) | Caráter |
|---|---|---|
| Orla Dourada | x 620..860, z -350..420 | hotéis modernistas, calçadão, praia, quiosques |
| Centro Novo | 180..560, -160..230 | torres de vidro, Torre Maré Nova, delegacia, UPA 24h |
| Cidade Velha | -20..330, 260..470 | sobrados coloridos, igreja, praça, Bar da Zefa |
| Morro da Candeia | centro (-350,-100), r 330, h ~120 | comunidade na encosta, escadarias, caixas-d'água, campo |
| Cais do Norte (porto) | -320..420, 500..640 | contêineres, guindastes, galpões, marina |
| Campo dos Ventos | -200..720, -1010..-700 | aeroclube, pista de 900 m L-O, hangares |
| Mangue Velho | (-520,470) | palafitas, passarelas |
| Serra e Ponta do Farol | x < -700; farol (-926,904) | estrada de montanha, mirantes, farol |
| Ilha do Forte | (640,930) r 150 | mansão do Valadares, heliponto, píer |
| Vila das Dunas, Sertãozinho, Sopé, Marina | entre os distritos | casas, comércio, estradas de terra |
| Ponte da Candeia | (-100,620) a (-600,900) | ponte estaiada |

As ruas têm nomes de todos os estados e de datas nacionais (Av. São Paulo, Av. Bahia, Av. Goiás, Rua da Matriz, Beco das Rendeiras, BR-101...). Vinte e sete barracas, uma por unidade da federação, vendem um prato típico e contam uma curiosidade verdadeira. Tudo em `src/world/brasil.ts`.

## Elenco
- **Téo (Teodora) Amaral**, 31, ex-piloto de linha rural e mecânica. Jaqueta laranja. Protagonista.
- **Nando (Fernando) Siqueira**, 33, de Caruaru, motorista bom de mira. Jaqueta azul-petróleo. Protagonista, casal com a Téo. Já dirigiu para a Escudo e tem vergonha de contar.
- **Binho Falcão**, 24, motoboy e corredor de rua.
- **Dona Zefa Nogueira**, 67, dona do bar e voz da Rádio Maresia (pirata).
- **Kenji Tanabe**, 45, pescador, dono da traineira Boa Hora.
- **Capitã Iara Monteiro**, 39, meteorologista da Defesa Civil.
- **Octávio Valadares**, 58, dono do Grupo Maré Nova. Terno de linho branco.
- **Sargento Brito**, chefe da segurança privada Escudo.

## Trama
Téo e Nando chegam para a cerimônia do pai dela, piloto morto num "acidente". A Maré Nova manipula as sirenes de tempestade para esvaziar bairros e comprar tudo barato. A turma junta provas. A maior tempestade da história chega e as sirenes estão mudas. Téo voa para dentro dela para religar a torre, resgata gente e impede a fuga de Valadares. A queda do pai foi sabotagem. No meio do caminho, o passado do Nando com a Escudo aparece, os dois brigam, ele depõe no ar e pede a Téo em casamento antes da tempestade. Ela responde no píer, na última cena.

## Missões
1 Volta pra Casa · 2 Entrega Expressa · 3 Cobrança Indevida · 4 Quem Tem Pressa · 5 Maré de Contrabando · 6 Asa Quebrada · 7 Arquivo Morto · 8 Carga Pesada · 9 Olho da Tempestade · 10 Vento Sul · epílogo livre

## Sistemas
- **Casal** (`src/game/par.ts`): o jogador escolhe Téo ou Nando ao começar e troca quando quiser (tecla X). Quem não está sendo jogado anda junto, entra pela outra porta, atira de volta, espera quando pedem (tecla Z) e reaparece depois de um voo ou de uma queda. As cenas são as mesmas para os dois: `Run.put` coloca a Téo na marca e o Nando ao lado, fora da linha da câmera.
- **Aeroporto** (`src/game/frota.ts`, `voos.ts`): `Frota` cuida de tudo o que mora em um lugar (aeronaves no pátio, bicicletas nos bicicletários): aparece ao chegar perto, pode ser levado e volta depois de um tempo; missões limpam a vaga de que precisam. `Voos` desenha os trajetos de pouso, táxi, recuo e decolagem, e o avião segue o trilho parando se alguém entrar na frente.
- **Prédios por dentro** (`src/game/predios.ts`): ao chegar perto de uma porta, as caixas de colisão daquele prédio saem do mundo, a vitrine do saguão é recortada e o térreo é construído de verdade; nada de tela preta. O elevador é uma cabine que anda: o andar de destino é montado com a porta fechada, quem está dentro vai junto, a câmera enxerga através da parede de trás e o espelho mostra quem está ali. Dentro de casa a luz é própria, a chuva não entra e a rua fica abafada. Dá para tocar a campainha dos vizinhos, tomar café, beber água, dormir e pegar um paraquedas na cobertura.
- **Entregas** (`src/game/entregas.ts`): caminhões do Mercado Liso e da Xepee aparecem numa rua próxima, escolhem uma porta perto do jogador, param em fila dupla com o pisca-alerta e o ajudante desce, corre, toca a campainha sem parar, chuta a porta, conta até três, arremessa, fotografa e volta. Andando, ele joga pacotes nas portas que passam. As portas das casas vêm de `frente()` e `portaDe()`. Os pacotes são corpos físicos que podem ser abertos.
- **Falta de luz** (`src/game/apagao.ts`): oito áreas da cidade dependem cada uma dos seus transformadores (`ZONAS` em `src/world/map.ts`). O primeiro corte vem depois de uns minutos de jogo livre, os outros em dias e horas sorteados; bater o carro num poste com transformador também serve. Um retângulo no shader (`luz()` em `src/gfx/glsl.ts`) apaga lâmpadas, janelas, vitrines e letreiros de uma vez, `RoadNet.apagado` desliga os semáforos (quem chega primeiro passa primeiro) e o elevador para no andar seguinte; sobra a escada, a pé. A ligação (`Ligacao`) tem gravação, menu, fila que às vezes anda para trás, atendente e protocolo lido dígito por dígito; continua no viva-voz enquanto se anda. Ligar de novo só dá outro número. A equipe leva de dois a três minutos para sair e vem de uma rua fora da vista. Os dois usam a mesma escada do jogador (`Ladder.dono`); quem levar o carro ou a escada faz o Cleiton resolver no chute. Missões cancelam tudo.
- **Voo livre** (`src/game/voolivre.ts`): o corpo em queda e sob o velame é o mesmo de `Walker.fly`, agora com perfis (`VELAMES`), asas do macacão e ar que sobe: seis colunas de ar quente de dia, marcadas por urubus, e vento empurrado para cima pelas encostas. A pontuação soma queda livre, manobras, abertura baixa, voo rente e distância do alvo; cada ponto de salto guarda o melhor. O companheiro salta logo atrás e pousa por perto. As asas são uma malha esticada entre os ossos do esqueleto. Nos penhascos o paraquedas abre assim que se pula.
- **Câmeras** (`src/game/camera.ts`): `livre` e `olhos` seguem o mouse; `volante` fica nos olhos de quem dirige, com o volante girando junto das mãos, e a pé vira a livre; `traseira`, `perto`, `longe`, `cima` e `mapa` cuidam de si. A do mapa usa uma lente longa lá do alto, para os prédios não tombarem sobre as ruas, e `src/ui/sobrevoo.ts` desenha por cima a rota, os nomes e os símbolos. Mirar sempre usa a livre. Debaixo de um teto, a de cima vira a de longe.
- **Juvenal** (`src/game/juvenal.ts`): o cavalo ciclista surge a cada poucos minutos numa rua perto do jogador, anda rente ao meio-fio, respeita o sinal, toca a campainha, relincha, e quem está na calçada para, olha e filma. Se cair, levanta e volta para a bicicleta. Quem pedala ao lado dele ganha a amizade.
- **Vira-lata caramelo** (`src/game/caramelo.ts`): cada cidade tem umas seis camas de cachorro (`lay.caes`), e perto do jogador há sempre um ou outro passeando pela mesma rede de calçadas dos pedestres. Ele dorme, fareja, se coça, marca poste, corre atrás de moto, foge de tiro e sai da frente dos carros; nada o machuca. `[interagir]` faz carinho, com a mão indo da cabeça ao pescoço, e `[recarregar]` dá um pão de queijo. Três gentilezas e ele adota o casal: `save.flags.caramelo` liga a coleira, e daí em diante ele anda junto, vai no banco de trás e aparece em qualquer cidade.
- **UPA 24h** (`src/game/upa.ts`, falas em `src/game/plantao.ts`): uma por cidade, de entrar andando, no lugar do antigo hospital. A visita tem sete passos: senha, espera, triagem, espera, médica, raio X, médica. A cor da pulseira vem da vida que resta (menos de 27% vermelha, 55% amarela, ferido verde, inteiro azul) e decide quanto se espera: sentado, o relógio da cidade corre umas duas horas em 16 segundos; em pé, quatro vezes mais devagar; `[recarregar]` cochila até chamarem. Vermelha passa na frente e não faz raio X. A consulta cura tudo e não custa nada; quem não tinha nada leva um atestado de um dia. Sair a mais de 45 m perde a vez. Depois de uma derrota o casal acorda na sala de observação, cinco horas depois, e paga só o remédio que estava em falta (até R$ 300). Quem espera também é chamado, conversa, tosse, dorme e mexe no celular; tiro esvazia a sala. O prédio se assenta uma mão acima do ponto mais alto do lote (`Layout.pousa`), e os degraus e a rampa, enterrados no plano, aparecem na ladeira.
- **Ciclistas**: a bicicleta tem pedal, roda livre e equilíbrio próprios (`src/physics/bike.ts`); os carros abrem espaço para ultrapassar.
- **Conversas soltas** (`src/game/papo.ts`): falas fora das missões, como os comentários do casal e os avisos do aeroporto.
- **Polícia por testemunhas**: crime visto vira ligação; a patrulha busca a *descrição* (roupa, veículo). Trocar roupa ou carro, ou pintar, derruba a busca. 1 a 5 sirenes.
- **Clima que importa**: vento, chuva e tempestade mudam aderência, voo e mar.
- **Física**: passo fixo; carro com suspensão, pneus por escorregamento, câmbio e deformação; avião com superfícies aerodinâmicas; helicóptero com coletivo/cíclico; barco com flutuação em vários pontos; moto com equilíbrio, curva firme na cidade e progressiva em alta velocidade, montada pelos dois lados e com garupa; ragdoll.
- **Atividades**: entregas, táxi, corridas de carro, barco e avião, resgate, salto, 30 pipas para achar e soltar, 27 sabores, oficina, guarda-roupa em camadas (blusa, calça, calçado, colete), modo foto, repetir missão.
- **A escada da firma** (`src/game/escada.ts`): o Hum Mil da ELEN fica estacionado em sete pontos da cidade e, no trânsito, é sempre dirigido por um eletricista da firma, com a escada no teto. A escada de 9,60 m sai do teto, vai no ombro, estica de degrau em degrau (30 cm), encosta em qualquer parede ou poste ao alcance, leva a telhados, muros e sacadas, pode ser puxada para cima, recolhida, largada no chão ou derrubada por um carro. Com a escada no teto o carro puxa mais, como todo mundo sabe.
- **Pipas** (`src/game/empina.ts`): a pipa vive numa esfera em volta da mão; o vento empurra, a linha pesa e o nariz decide para onde ela vai. Um vizinho por vez vem disputar, e a linha que encosta e puxa gasta a outra.
- **Camisas de torcida** (`src/gfx/camisas.ts`): cada camisa é uma ficha de cores, listras, símbolo e nome, pintada na hora sobre o molde do tecido. Para criar outra, copie uma linha da lista.
- **Idiomas e vozes**: falas sempre em português do Brasil, menus e legendas em 11 idiomas.
- **Para qualquer pessoa**: três dificuldades, assistência de mira e voo, legendas, texto grande, teclas remapeáveis, gamepad, toque, qualidade automática.

## Convenções técnicas
- Modelos em eixos do jogo: +X esquerda, +Y cima, +Z frente; origem no chão.
- Vértice: `COLOR_0` = albedo sRGB com oclusão no alfa; `_PBR` = rugosidade, metal, tipo/255, extra.
- Tipos (`KIND`): ver `tools/blender/vslib.py`.

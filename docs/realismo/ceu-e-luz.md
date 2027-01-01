# Céu e luz no Vento Sul

## Referências e decisões

Nas [imagens oficiais de Grand Theft Auto VI](https://www.rockstargames.com/VI/media/screenshots), as vistas de Leonida Keys e Vice City serviram para comparar a claridade da linha do horizonte, o volume das nuvens e a separação entre prédios próximos e distantes. As imagens orientam a direção de arte. A implementação do Vento Sul é própria.

A Guerrilla explica como liga formação, movimento e luz de nuvens em [The Real-Time Volumetric Cloudscapes of Horizon Zero Dawn](https://www.guerrilla-games.com/read/the-real-time-volumetric-cloudscapes-of-horizon-zero-dawn) e [Nubis](https://www.guerrilla-games.com/read/nubis-authoring-real-time-volumetric-cloudscapes-with-the-decima-engine). Aqui, um campo de densidade bidimensional define onde o vapor se concentra. Nos quatro perfis, um segundo campo tridimensional recorta a superfície dos cúmulos. A luz atravessa sucessivas amostras de densidade até atingir a câmera.

A apresentação [Real-Time Samurai Cinema, sobre Ghost of Tsushima](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html), relaciona atmosfera, iluminação indireta e resposta da imagem. Adotamos o mesmo princípio de coerência entre sistemas. Céu, neblina, luz incidente, reflexos e sombra usam o mesmo relógio. Para a luz refletida de perto, levamos em conta o estudo da Activision sobre [oclusão da luz indireta](https://research.activision.com/publications/archives/practical-real-time-strategies-for-accurate-indirect-occlusion).

## Como funciona

- O sol continua descendo depois de cruzar o horizonte. Quando a luz direta se apaga, a lua assume a projeção das sombras. Sua fase depende do dia salvo. Numa noite de lua nova, as lâmpadas e a claridade do céu ainda permitem enxergar a rua.
- A camada baixa começa a 1.040 m e termina a 1.840 m. O perfil de densidade mantém a base mais plana que o topo. Cirros altos se deslocam com outra velocidade. A origem do mapa e o deslocamento acumulado do vento mantêm as nuvens estáveis durante a travessia de uma rodovia.
- A malha de cobertura ocupa o canal alfa livre de uma textura já existente. O terreno e o verniz dos carros usam essa malha para prever, respectivamente, sombra e reflexo. As gotas da chuva e a umidade acumulada seguem variáveis próprias. As poças podem continuar refletindo a rua quando as gotas param.
- A cor do céu e do piso varia com a direção de cada superfície. Nos perfis com cubo de reflexão, uma versão desfocada do ambiente também ilumina objetos próximos. A influência diminui entre 6 e 42 m da sonda. Um segundo cálculo usa luz e profundidade de superfícies vizinhas que aparecem na tela para dar cor às sombras de contato.
- Na chuva e na névoa, a luz dispersa dos faróis leva em conta a parte do feixe que passa entre a câmera e a primeira superfície opaca. Essa passagem dos perfis alto e ultra também considera as luzes da rua. Um muro à frente, por exemplo, limita o alcance visível do farol.
- Ao cruzar a divisa por terra, mar ou ar, a próxima região recebe o estado atual da frente de tempo e do vento. O relógio, a cobertura de nuvens e as superfícies molhadas podem continuar evoluindo durante o percurso.

## Custo e limites

O campo 3D ocupa 256 KiB e dura toda a sessão. A resolução do volume e o número de amostras variam por perfil. A câmera integra a luz em quatro raios vizinhos que visitam profundidades complementares. Dentro da nuvem, os passos são menores perto da câmera.

| Perfil | Amostras por raio | Fração de cada eixo | Limite do lado maior |
| --- | ---: | ---: | ---: |
| Baixo | 12 | 34% | 232 px |
| Médio | 16 | 40% | 416 px |
| Alto | 21 | 50% | 704 px |
| Ultra | 28 | 50% | 960 px |

Sol, lua e estrelas são desenhados na resolução interna da cena. A passagem volumétrica fica suspensa no mergulho. A sonda de reflexão e a recuperação em aparelhos com pouca memória usam só o campo de cobertura, com três amostras.

A iluminação é uma aproximação em tempo real para WebGL 2. A sonda representa os arredores de um ponto, e a oclusão de tela só dispõe da geometria visível. A sombra projetada por uma nuvem segue seu corpo maior e suaviza os recortes pequenos. O movimento orbital é uma aproximação artística, sem localização astronômica por latitude ou data real.

## Como conferir

1. Na orla de São Telmo, olhe para o mar entre 5h30 e 7h15 e para a cidade entre 17h30 e 19h. Confira o reflexo do sol e a luz que resta após o poente.
2. Repita o mesmo percurso de carro entre prédios. Observe a cor nas laterais do veículo, na pele e embaixo das marquises. À noite, passe sob os postes e confira se continua possível distinguir o bordo da pista.
3. Atravesse uma rodovia em voo e em terra. Observe a passagem das nuvens ao deslocar a origem do mapa. Na chuva, compare o momento das primeiras gotas com a secagem posterior do asfalto.
4. Alterne os perfis gráficos, mergulhe e volte à superfície. O céu deve manter a mesma orientação, inclusive nos reflexos.

Os testes de regressão ficam em `tests/luz-natural.test.ts`, `tests/pipeline.test.ts` e `tests/shaders.test.ts`. Eles verificam o ciclo de luz, a continuidade no mapa, os recursos por perfil e a segurança numérica das operações dos shaders.

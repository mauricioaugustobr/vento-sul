# Modelagem dos prédios de São Telmo

Na revisão da versão `c923294`, a prioridade mais alta é ligar as portas das casas da encosta ao terreno. Em seguida vêm as fachadas residenciais, os fundos dos hotéis e as vitrines. As propostas abaixo se baseiam em quatro vistas de oito modelos no jogo, além de uma contagem das soleiras e da inspeção dos arquivos 3D.

## Acesso às casas da comunidade

Das 1.302 casas da família `mor_*`, 1.235 têm a porta pelo menos 22 cm acima do terreno. O gerador criou o lance inferior em 773 delas. Das **462 que ficaram sem esse lance**, 332 têm desnível de pelo menos um metro. A casa amarela `mor_a` em X −170,75 e Z 47,54 ilustra o problema. A soleira da porta azul fica 1,28 m acima do solo.

Para reproduzir a contagem, crie o mapa de São Telmo com `RoadNet`, `Terrain` e `Layout`. Em [soleiras](../../src/world/escadaria.ts), meça a distância vertical entre a base da porta e o terreno em `(door, front)` para cada casa. Conte uma única vez cada casa que gera faces de degrau em `T.stairs`. Essa medida cobre o trecho do terreno até a entrada. As escadarias públicas e o lance que já faz parte do modelo da casa são estruturas independentes. A ausência do lance inferior, por si só, não comprova que a casa seja inacessível por todos os lados.

Hoje o gerador tenta descer ao longo da fachada e descarta a solução se faltar espaço, se houver conflito com a rua ou se o terreno cobrir os degraus. Vale testar primeiro um lance mais curto, depois outro sentido ou um patamar em L. Para cada opção, verificar onde os dois pés apoiam no topo e na base, se a escada invade outra construção e se ainda dá para cruzar o beco. Conferir o percurso a pé nos dois sentidos.

## O que muda a leitura de cada prédio

| Modelo | O que aparece no jogo | Intervenção recomendada |
| --- | --- | --- |
| Residencial `pre_a` | Sacadas com o mesmo desenho e pouca variação entre andares | Variar plantas, cadeiras e cortinas em parte das unidades. Preservar as lajes e a posição das janelas. |
| Hotel `hot_a` | A fachada curva contrasta com 120 janelas alinhadas numa parede plana nos fundos | Recuar grupos de janelas, projetar peitoris e acrescentar acesso de serviço no térreo. |
| Padaria `loj_a` | Por trás do toldo, o mobiliário lembra uma estante de livros | Colocar balcão e bandejas de pão junto ao vidro, com área livre diante da porta. |
| Torre `tor_a` | A cobertura tem uma caixa lisa e uma antena | Acrescentar bases, dutos e área de manutenção sem bloquear o elevador ou a circulação. |
| Sobrado `sob_a` | Os fundos têm poucos detalhes em comparação com os arcos e as venezianas da frente | Variar aberturas de serviço, calhas e descidas de água conforme o lote. |
| Casa `cas_a` | O gramado chega ao portão e à varanda sem caminho definido | Ligar os dois com placas de piso, ajustar a soleira e variar portões e numeração. |
| Galpão `gal_a` | O portão tem pouco recuo e as fachadas laterais são extensas | Modelar marquise de carga e porta de pedestres, preservando a área de manobra. |

## PC, Android e iPhone

O [gerador das cópias leves](../../tools/leves.ts) pode descartar o nível mais detalhado se existir um substituto. No residencial `pre_a`, a malha mais detalhada passa de 20.589 vértices no arquivo completo para 2.312 no compacto. No hotel `hot_a`, passa de 33.955 para 4.390. Já `mor_a` conserva 2.140 nos dois arquivos. Se uma alteração elevar a contagem da casa além do [limite de 2.500](../../src/gfx/inteiros.ts), verificar se o nível seguinte ainda mostra as peças essenciais.

Conservar os principais recuos, patamares, vãos e volumes nos dois arquivos. Reservar ferragens, mobiliário pequeno e tubulações finas para a câmera próxima. Ao mexer nos [modelos do Blender](../../tools/blender/builds.py), conferir as [plantas e janelas](../../src/world/predios.ts), percorrer os acessos e rodar os testes de prédios, interiores e escadarias. Comparar as vistas da calçada, dos fundos e do alto nos perfis de PC e celular.

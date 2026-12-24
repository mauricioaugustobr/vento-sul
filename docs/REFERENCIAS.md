# Referências usadas no projeto

Vento Sul é um jogo **original**: cidade, história, personagens, veículos, marcas, músicas e interface foram criados do zero. Este documento registra o que foi pesquisado sobre GTA 6 entre 1º e 22 de dezembro de 2026 e o que cada achado mudou no nosso projeto.

Um aviso honesto sobre o método: a pesquisa foi feita por buscas na web e se baseou nos **resumos dos resultados**, não na leitura integral de cada página. Use os links para conferir os detalhes. Nenhuma imagem, som, texto, modelo ou código de GTA foi usado.

## O que estava em discussão em dezembro de 2026

| Assunto | O que se dizia | O que fizemos no Vento Sul |
| --- | --- | --- |
| Polícia que depende de testemunhas e da descrição do suspeito | O nível de procurado só sobe quando alguém vê e avisa; trocar de roupa ou de carro ajuda a despistar | Crimes precisam de testemunha ou de um policial por perto, a polícia procura o carro e a roupa que viu por último e existe uma área de busca no mapa |
| Pedidos dos jogadores | Repetir missões, controles menos sensíveis, desligar a câmera automática, dirigir em primeira pessoa, trocar de aparência com facilidade | Todas as missões podem ser repetidas, há ajudas de direção e de voo ajustáveis, a câmera automática pode ser desligada, existe visão em primeira pessoa e as roupas trocam na hora |
| Mais neblina e tempestades | Parte do público queria clima mais presente | O clima é o tema da história: neblina, chuva e temporal mudam a direção, o voo e o mar |
| Clima que afeta barcos e aviões | Ondas e vento mudam a pilotagem | O vento empurra aviões, helicópteros e paraquedas; o mar cresce com a tempestade e balança os barcos |
| Atividades fora da história | Entregas, corridas, esportes e colecionáveis eram as mais citadas | Nove atividades (entregas, táxi, corridas, regata, voo por anéis, resgate, salto) e colecionáveis brasileiros |
| Combate e roda de armas | Críticas a comandos pesados | Mira assistida opcional, mochila (Tab) que desacelera o tempo e só troca com Enter, estantes por número e volta à arma anterior com uma tecla |
| Desempenho | Discussão sobre qualidade gráfica e quedas de quadros | Quatro níveis de qualidade, resolução automática e detalhes que diminuem com a distância |

## Fontes consultadas

Notícias e atualizações
- https://vgtimes.com/games/gta-6/news/
- https://www.tweaktown.com/hubs/gta-6/index.html
- https://gtarocks.com/en/news
- https://gta6times.com/gta-6/updates
- https://olhardigital.com.br/2026/11/30/games-e-consoles/gta-6-atualizacao-1-003-correcoes-patch-notes/

Polícia
- https://www.vice.com/en/article/gta-6-wanted-system-explained/
- https://gtacodex.com/guides/gta-6-hud-and-wanted-system-explained
- https://sixstarswanted.com/news-how-the-police-find-you-gta-6.html

Atividades
- https://www.gtabase.com/gta-6/articles/best-things-to-do-in-gta-6-outside-main-story
- https://www.svg.com/2323688/gta-6-best-side-activities-ranked/
- https://www.sportskeeda.com/gta/7-best-side-activities-gta-6

Pedidos e críticas dos jogadores
- https://enmnews.com/2026/12/07/gta-6-fans-push-fixes-rockstar-cant-ignore
- https://gamersextra.com/news/gta-6-fans-build-a-post-launch-wishlist-focused-on-everyday-improvements/
- https://fanboydestroy.com/games/grand-theft-auto-vi-review-rockstar-earns-its-long-wait/

Detalhes do mundo
- https://gamingbolt.com/gta-6-15-amazing-details-you-missed
- https://gulfnews.com/entertainment/ (reportagem "GTA 6 is here")

## O Brasil no jogo

A cidade de São Telmo é inventada, mas cada rua, prato e sotaque vem de um lugar real. As ruas levam nomes de todos os estados e das datas nacionais, e 27 barracas de comida, uma por unidade da federação, contam uma curiosidade verdadeira sobre o lugar de origem. A lista completa está em [`src/world/brasil.ts`](../src/world/brasil.ts).

GTA e Grand Theft Auto são marcas da Take-Two Interactive. Este projeto não tem vínculo com a Take-Two nem com a Rockstar Games.

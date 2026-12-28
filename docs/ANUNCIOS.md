# Anúncios nas cidades

Outdoors, telões de LED e relógios de rua mostram o que está em [`public/anuncios/lista.json`](../public/anuncios/lista.json). Para trocar um anúncio, mude esse arquivo. Não precisa mexer no código do jogo.

## Pôr um anúncio no ar pelo site do GitHub

1. Abra a pasta `public/anuncios` do repositório e clique em **Add file → Upload files**. Envie as imagens do anunciante e confirme.
2. Abra `lista.json`, clique no lápis e acrescente um bloco dentro de `anuncios`, com vírgula entre um bloco e outro:

```json
{ "id": "padaria-do-ze", "marca": "Padaria do Zé", "arte": "padaria.webp", "retrato": "padaria-em-pe.webp", "site": "https://exemplo.com.br", "cidades": ["saotelmo", "guanabela"], "de": "2027-01-10", "ate": "2027-02-10", "peso": 2 }
```

3. Confirme com **Commit changes**. O jogo é publicado de novo sozinho em cerca de dez minutos.

## O que cada campo faz

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `id` | sim | nome curto e único, sem espaço |
| `marca` | sim | nome do anunciante, como o jogador lê |
| `arte` | sim | imagem deitada, 2 por 1 (1024 × 512), para outdoors e telões |
| `retrato` | não | imagem em pé, 2 por 3 (512 × 768), para os relógios de rua. Sem ela, o jogo recorta a deitada |
| `video` | não | filme mudo em `.mp4` ou `.webm`, 2 por 1, até 30 segundos, para os telões. Arquivo pequeno: até 2 MB |
| `site` | não | página que o jogador pode abrir quando para na frente do anúncio e aperta o botão de ação. Só vale com `https` |
| `cidades` | não | em quais cidades aparece. Sem o campo, aparece em todas |
| `de` e `ate` | não | primeiro e último dia no ar, no formato ano-mês-dia |
| `peso` | não | quanto aparece em comparação com os outros. O normal é 1; com 2, aparece o dobro |
| `casa` | não | `true` só para os anúncios do próprio jogo e para as brincadeiras. **Quem paga não leva esse campo** |

Os nomes das cidades são os mesmos dos arquivos em [`src/world/cidades`](../src/world/cidades), mais `saotelmo`.

## Regras que o jogo já cumpre

- Todo anúncio pago leva a palavra **PUBLICIDADE** escrita na própria arte. O artigo 36 do Código de Defesa do Consumidor pede que a publicidade seja reconhecida na hora.
- Quem paga entra primeiro. Cada visita mostra até seis anúncios; os da casa ocupam as vagas que sobrarem.
- O jogo não envia dado nenhum do jogador ao anunciante. Ele conta quantos segundos cada anúncio ficou à vista e quantas vezes a página foi aberta. Se o site tiver Google Analytics, esses números chegam lá com o nome do anúncio e o da cidade, e mais nada.
- São Garoa não tem outdoor, porque São Paulo os proibiu na Lei Cidade Limpa. Lá os anúncios ficam nos telões e nos relógios.

## Antes de vender um espaço

Peça ao anunciante a confirmação por escrito de que a imagem é dele. O jogo é aberto a crianças e adolescentes: não ponha no ar apostas, bebida alcoólica, cigarro nem conteúdo adulto. Também não aceite anúncio que fale direto com criança: o artigo 37 do Código de Defesa do Consumidor trata isso como publicidade abusiva.

Os anúncios da casa são desenhados por [`tools/anuncios/casa.mjs`](../tools/anuncios/casa.mjs).

# As músicas

O jogo tem 13 músicas nas seis rádios e 6 trilhas de missão. As letras foram escritas para o Vento Sul, sempre em português do Brasil, e estão em `tools/audio/musicas.json` junto com o estilo, o andamento e a duração de cada parte. As gravações foram feitas na [ElevenLabs](https://elevenlabs.io) com o modelo `music_v2_5`.

| Rádio | Músicas |
| --- | --- |
| Rádio Maresia | bossa nova e choro do Rio |
| Batida FM | funk do Rio e tecnobrega de Belém |
| Sertão 98 | baião e banda de pífanos do Nordeste |
| Onda Dub | reggae de São Luís e mangue beat do Recife |
| Folia 101 | frevo, samba-reggae, carimbó e guitarrada |
| Estrada 95 | moda de viola e vanerão gaúcho |

## Licença das gravações

Os arquivos de `public/audio` seguem os [termos de música da ElevenLabs](https://elevenlabs.io/music-terms), e não a licença MIT do resto do projeto. Eles existem só para tocar dentro do Vento Sul. Os termos proíbem oferecer essas gravações como biblioteca de músicas, de graça ou não: não extraia, não redistribua e não use em outro projeto. As letras são MIT.

Se você for usar o jogo como base de outro, troque as gravações por um dos dois caminhos abaixo.

## Caminho 1: ElevenLabs

Você precisa de um plano pago, de `python3`, `curl` e `ffmpeg`. O programa não recebe a chave: o pedido precisa sair com o cabeçalho `xi-api-key`, posto pelo seu ambiente ou por um proxy. Nunca escreva a chave num arquivo do projeto. Os termos também proíbem citar artista, música, disco ou gravadora no pedido.

```bash
python3 tools/audio/eleven.py gravacoes --limite 2000
```

Cada segundo custa uns 12,5 créditos; as 19 músicas usam uns 16 mil. O programa só grava o que falta e para no limite. Para refazer uma, use `--refaz --so batida1`.

Depois, este comando iguala o volume, limpa o começo e o fim e procura o ponto onde cada trilha de missão pode recomeçar sem ninguém notar. Ele precisa do `numpy`:

```bash
python3 tools/audio/emenda.py gravacoes
```

## Caminho 2: trilha aberta, composta em código

As músicas da primeira versão são todas MIT: foram compostas em `tools/audio/musicas.py`, com os instrumentos de `tools/audio/orquestra.py`. Com `numpy` e `scipy` instalados, estes dois comandos geram as gravações e colocam no jogo, no lugar das outras:

```bash
python3 tools/audio/musicas.py all saida
```

```bash
tools/audio/exportar.sh saida
```

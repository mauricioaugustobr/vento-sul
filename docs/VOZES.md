# As vozes

O jogo tem 714 falas gravadas, sempre em português do Brasil. Elas foram geradas na [ElevenLabs](https://elevenlabs.io) com o modelo `eleven_v4` e vozes brasileiras da biblioteca deles. Nenhuma voz imita uma pessoa conhecida.

- **Quem fala com que voz**: `tools/voz/elenco.json`. O Nando tem voz de Alagoas, e as barracas de comida do Nordeste também usam essa voz.
- **O tom de cada fala**: no mesmo arquivo, em `direcao`. "Mataram o meu pai." sai com a voz embargada; "Eu prefiro o chão!" sai gritado e em pânico.
- **O que o jogo baixa**: pacotes em `public/vozes`, um por capítulo, só quando precisa.

O jogo não precisa de nada disto para rodar. Este guia serve para quem quer mudar ou acrescentar falas.

## Licença das gravações

Os arquivos de `public/vozes` seguem os termos da ElevenLabs, e não a licença MIT do resto do projeto. Se você for usar o jogo como base de outro, gere as suas próprias vozes por um dos dois caminhos abaixo.

## Caminho 1: ElevenLabs

Você precisa de uma conta, de `python3`, `curl` e `ffmpeg`. O programa não recebe a chave: o pedido precisa sair com o cabeçalho `xi-api-key`, posto pelo seu ambiente ou por um proxy. Nunca escreva a chave num arquivo do projeto.

```bash
node tools/voz/linhas.mjs > falas.json
```

```bash
python3 tools/voz/eleven.py falas.json gravacoes --limite 2000
```

O programa só grava o que falta e para quando chega ao limite de créditos. O jogo inteiro usa uns 14 mil. Para refazer uma fala, use `--refaz --so CHAVE --semente 21`.

Para conferir se a voz disse o texto certo, com um modelo Whisper na pasta apontada por `VOZ`:

```bash
VOZ=~/voz python tools/voz/confere.py falas.json gravacoes
```

## Caminho 2: modelo aberto, no seu computador

As vozes da primeira versão vieram do [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), e o caminho continua funcionando. Instale Python 3.10 ou mais novo com `onnxruntime`, `numpy`, `scipy`, `phonemizer` e `espeakng-loader`, além do `ffmpeg`. O modelo vem pronto neste arquivo:

`https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2`

Extraia numa pasta e aponte a variável `VOZ` para ela, com o modelo dentro de `kokoro/` e um Whisper em `whisper/`. O elenco deste caminho está em `tools/voz/voz.py`.

```bash
VOZ=~/voz python tools/voz/gravar.py falas.json gravacoes 0/1
```

## Montar os pacotes

Vale para os dois caminhos:

```bash
python tools/voz/pacotes.py falas.json gravacoes public/vozes
```

Uma fala sem gravação não quebra o jogo: aparece a legenda e uma voz murmurada no lugar.

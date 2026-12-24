# As vozes

As 501 falas do jogo foram geradas com o [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), um modelo aberto (Apache 2.0), sempre em português do Brasil. As vozes são sintéticas e não imitam ninguém. O elenco e o tom de cada personagem estão em `tools/voz/voz.py`.

O jogo não precisa de nada disto para rodar: os arquivos prontos ficam em `public/vozes`. Este guia serve para quem quer mudar ou acrescentar falas.

## O que instalar

Python 3.10 ou mais novo com `onnxruntime`, `numpy`, `scipy`, `phonemizer` e `espeakng-loader`, além do `ffmpeg`. O modelo vem pronto neste arquivo:

`https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2`

Extraia numa pasta e aponte a variável `VOZ` para ela, com o modelo dentro de `kokoro/`. Para o programa conferir sozinho se a fala saiu certa, coloque um modelo Whisper em `whisper/`.

## Refazer as falas

1. Junte as falas do jogo num arquivo:

   ```bash
   node tools/voz/linhas.mjs > falas.json
   ```

2. Grave (o que já está gravado é aproveitado; `0/1` é a parte e o total, para dividir o trabalho):

   ```bash
   VOZ=~/voz python tools/voz/gravar.py falas.json gravacoes 0/1
   ```

3. Monte os pacotes que o jogo baixa:

   ```bash
   python tools/voz/pacotes.py falas.json gravacoes public/vozes
   ```

Uma fala sem gravação não quebra o jogo: aparece a legenda e uma voz murmurada no lugar.

# As vozes

O jogo tem 1.093 falas gravadas em português do Brasil. As vozes são fictícias.

- A dublagem original de São Telmo usa vozes brasileiras da [ElevenLabs](https://elevenlabs.io).
- As cidades visitadas, os ambulantes, o Guanabelo e a UPA usam também o [VoxCPM2](https://github.com/OpenBMB/VoxCPM). Cada voz foi criada a partir de uma descrição.
- As 126 gravações complementares das viagens, dos desafios e da UPA foram geradas com o Sound do ChatGPT. As vozes da Téo, do Nando, da Zefa, do Kenji, da Iara e da plateia podem variar em relação às cenas originais.

- **Quem fala com que voz**: `tools/voz/elenco.json` (São Telmo) e `tools/voz/elenco-aberto.json` (as outras cidades). O Nando tem voz de Alagoas, e as barracas de comida do Nordeste também usam essa voz.
- **O tom de cada fala**: no mesmo arquivo, em `direcao`. "Mataram o meu pai." sai com a voz embargada; "Eu prefiro o chão!" sai gritado e em pânico.
- **O que o jogo baixa**: pacotes em `public/vozes`, um por capítulo e um por cidade, só quando precisa.
- Uma fala do Brito em Candangópolis aparece apenas em legenda. A chave fica em `semVoz` no catálogo. O teste de cobertura exige áudio para as demais falas.

O jogo não precisa de nada disto para rodar. Este guia serve para quem quer mudar ou acrescentar falas.

## Licença das gravações

Os pacotes podem combinar gravações de várias origens. A licença MIT do código não cobre automaticamente os áudios. Para redistribuir vozes, confira os termos da fonte de cada gravação ou gere suas próprias versões.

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

## Caminho 2: VoxCPM2, aberto e no seu computador

É o caminho das falas das outras cidades. O modelo ocupa uns 5 GB e roda melhor com placa de vídeo. Só com o processador ele também funciona, mas uma fala de cinco segundos leva perto de um minuto.

```bash
pip install voxcpm soundfile
```

```bash
python tools/voz/aberta.py falas.json gravacoes
```

O programa grava só quem está em `tools/voz/elenco-aberto.json`. Cada voz tem uma descrição, uma frase e uma gravação curta em `tools/voz/ref`, que mantém o timbre igual em todas as falas. Para refazer uma fala, use `--refaz --so CHAVE --semente 2`. Para inventar outra voz para um personagem, mude a descrição e use `--nova tiao`.

## Caminho 3: Kokoro, o mais leve

As vozes da primeira versão vieram do [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), e o caminho continua funcionando. Instale Python 3.10 ou mais novo com `onnxruntime`, `numpy`, `scipy`, `phonemizer` e `espeakng-loader`, além do `ffmpeg`. O modelo vem pronto neste arquivo:

`https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2`

Extraia numa pasta e aponte a variável `VOZ` para ela, com o modelo dentro de `kokoro/` e um Whisper em `whisper/`. O elenco deste caminho está em `tools/voz/voz.py`.

```bash
VOZ=~/voz python tools/voz/gravar.py falas.json gravacoes 0/1
```

## Montar os pacotes

Vale para todos os caminhos:

```bash
python tools/voz/pacotes.py falas.json gravacoes public/vozes
```

Uma fala sem gravação não quebra o jogo: aparece a legenda e uma voz murmurada no lugar.

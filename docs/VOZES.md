# As vozes

O jogo tem 924 falas gravadas, sempre em português do Brasil. Nenhuma voz imita uma pessoa conhecida.

- **São Telmo**: 714 falas geradas na [ElevenLabs](https://elevenlabs.io) com o modelo `eleven_v4` e vozes brasileiras da biblioteca deles.
- **As outras cidades e o supermercado**: 210 falas de Seu Tião, Dona Lourdes, Tati, Mestre Didi, Comandante Raimunda, Otto, Mestra Socorro, Chico Pantaneiro, Dona Mundica, dos capangas, dos ambulantes, do locutor, das caixas e da freguesia do Guanabelo, gravadas com o [VoxCPM2](https://github.com/OpenBMB/VoxCPM), um modelo aberto. Cada voz foi inventada a partir de uma descrição escrita.

- **Quem fala com que voz**: `tools/voz/elenco.json` (São Telmo) e `tools/voz/elenco-aberto.json` (as outras cidades). O Nando tem voz de Alagoas, e as barracas de comida do Nordeste também usam essa voz.
- **O tom de cada fala**: no mesmo arquivo, em `direcao`. "Mataram o meu pai." sai com a voz embargada; "Eu prefiro o chão!" sai gritado e em pânico.
- **O que o jogo baixa**: pacotes em `public/vozes`, um por capítulo e um por cidade, só quando precisa.
- **O que ainda não tem voz**: 125 falas da turma de São Telmo, nas viagens e nos desafios do Guanabelo. Nelas aparece só a legenda.

O jogo não precisa de nada disto para rodar. Este guia serve para quem quer mudar ou acrescentar falas.

## Licença das gravações

As gravações da turma de São Telmo seguem os termos da ElevenLabs, e não a licença MIT do resto do projeto. As dos amigos das outras cidades (pacotes `c_*.bin` e as oito falas do rádio no capítulo 9) saíram de um modelo com licença Apache 2.0, que libera o uso do que ele gera. Se você for usar o jogo como base de outro, gere as suas próprias vozes por um dos caminhos abaixo.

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

# Créditos e licenças de terceiros

**Vento Sul** é feito por [x.com/mauriciouser](https://x.com/mauriciouser).

O que não está nesta lista foi criado para o Vento Sul e está sob a [licença MIT](LICENSE): cidade, prédios, veículos, objetos, roupas, texturas, animações, interface, ícones, história, letras das músicas, efeitos sonoros e código. As gravações das vozes e das músicas são a exceção: veja a tabela "Usado só para produzir".

## Vai junto com o jogo

As cinco cantigas e as cinco peças para piano do *Rainha do Atlântico* usam [partituras históricas em domínio público](docs/TRANSATLANTICO.md). O jogo sintetiza as notas durante a apresentação. As cantigas preservam variantes de 1916, com a grafia atualizada.

| Componente | Uso | Licença |
| --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) | desenho 3D | MIT |
| [Rapier](https://github.com/dimforge/rapier.js) (`@dimforge/rapier3d-compat`) | física | Apache 2.0 |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) (decodificador incluído no three.js) | modelos compactos | MIT |
| Righteous, Barlow, Barlow Condensed, Lobster, Alfa Slab One, Pacifico, Anton, Bungee, Archivo Black, Fira Sans, Fira Sans Condensed, Russo One | letras da interface e das placas | SIL Open Font License 1.1, via [Fontsource](https://fontsource.org) |
| Malha base, proporções, algumas roupas, cabelos e texturas de pele do [MakeHuman](http://www.makehumancommunity.org) e do [MPFB2](https://github.com/makehumancommunity/mpfb2) | ponto de partida dos personagens | CC0 1.0 (domínio público) |
| Latidos de [nick121087](https://freesound.org/s/274471/) e ganido de filhote de [cognito perceptu](https://freesound.org/s/57596/), no Freesound, achados na coleção [FSD50K](https://zenodo.org/records/4060432) | a voz do vira-lata caramelo: os latidos foram recortados e limpos; o ganido foi cantado de novo por cima da gravação | CC0 1.0 (domínio público) |
| Tosses de [ActiveObjectX](https://freesound.org/s/325569/), [SoundsForHim](https://freesound.org/s/399627/) e [Clurky](https://freesound.org/s/426271/) e espirros de [JGrayArt](https://freesound.org/s/156844/), no Freesound, achados na coleção [FSD50K](https://zenodo.org/records/4060432) | a sala de espera da UPA: recortados, limpos e postos num salão de piso frio | CC0 1.0 (domínio público) |
| Movimentos dos personagens: [banco de captura de movimento da Carnegie Mellon University](http://mocap.cs.cmu.edu), em BVH por B. Hahne (cgspeed) | andar, correr, pular, cair, levantar, nadar, brigar, dançar, conversar e dezenas de outros gestos de pessoas reais | uso livre, inclusive comercial, sem restrição |

### Sobre o material do MakeHuman

Os corpos partem dos dados do MakeHuman e foram bastante modificados: proporções, esqueleto próprio, roupas, cabelos, pele e níveis de detalhe. Nenhum código do MakeHuman ou do MPFB foi copiado.

Os arquivos vieram de dois lugares: o pacote `makehuman-data` 1.1.1 do repositório oficial do Ubuntu e o repositório do MPFB2 no GitHub (commit `30c159e4632ce72a6c0c6ec9650987cf432608cc`). O pacote do Ubuntu, mais antigo, ainda traz o cabeçalho da licença AGPLv3. A licença atual do projeto (`LICENSE.md`, seção C) declara que a malha base, os alvos, as texturas, as roupas, os esqueletos e os dados associados foram liberados em CC0 1.0, e é nela que este projeto se apoia. Os dados originais não ficam neste repositório.

### Sobre os movimentos
As gravações foram feitas com pessoas de verdade no laboratório da Carnegie Mellon University. A universidade permite copiar, mudar e redistribuir. O texto que ela pede: *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.* O jogo leva só os trechos usados, adaptados ao esqueleto dos personagens (`public/assets/mov.bin`, feito por `tools/mocap`).

## Usado só para produzir

| Ferramenta | Uso | Licença |
| --- | --- | --- |
| [Blender](https://www.blender.org) | modelagem | GPL (não se aplica ao que é criado com ele) |
| [ElevenLabs](https://elevenlabs.io) (`eleven_v4` e vozes brasileiras da biblioteca) | gravações de `public/vozes` | [termos da ElevenLabs](https://elevenlabs.io/terms-of-use), fora da licença MIT |
| [VoxCPM2](https://github.com/OpenBMB/VoxCPM), da OpenBMB, modelo aberto de fala | falas em `public/vozes` dos amigos das outras cidades (Seu Tião, Dona Lourdes, Tati, Mestre Didi, Comandante Raimunda, Otto, Mestra Socorro, Chico Pantaneiro, Dona Mundica e os capangas). As vozes foram inventadas a partir de descrições, sem copiar ninguém | [Apache 2.0](https://github.com/OpenBMB/VoxCPM/blob/main/LICENSE) |
| [ElevenLabs Music](https://elevenlabs.io) (`music_v2_5`), com letras escritas para o jogo | 19 gravações de `public/audio` listadas em `tools/audio/musicas.json` | [termos de música da ElevenLabs](https://elevenlabs.io/music-terms), fora da licença MIT: só para jogar Vento Sul |
| Sound | 74 instrumentais de `public/audio` catalogados em [`tools/audio/sound.json`](tools/audio/sound.json) e [`src/audio/regionais.json`](src/audio/regionais.json) | O projeto não concede licença adicional para essas gravações. Veja [o aviso da pasta](public/audio/LICENCA.txt). |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) | caminho aberto para refazer as vozes | Apache 2.0 |
| [eSpeak NG](https://github.com/espeak-ng/espeak-ng) | pronúncia das falas | GPL 3.0 |
| [Whisper](https://github.com/openai/whisper) | conferência das falas | MIT |
| [glTF-Transform](https://github.com/donmccurdy/glTF-Transform), [sharp](https://github.com/lovell/sharp), [Vite](https://vite.dev), [Vitest](https://vitest.dev), [TypeScript](https://www.typescriptlang.org) | preparação, montagem e testes | MIT e Apache 2.0 |

## Aviso

Vento Sul é um jogo original, sem vínculo com a Rockstar Games ou a Take-Two Interactive. GTA e Grand Theft Auto são marcas da Take-Two Interactive. Pessoas, marcas e lugares do jogo são fictícios, e semelhanças com produtos reais são paródia.

As vozes são sintéticas e não imitam nenhuma pessoa real.

#!/bin/bash
# WAV files of musicas.py → public/audio/*.mp3 and the exact loop lengths for the game: tools/audio/exportar.sh <folder with the wav files>
cd "$(dirname "$0")/../.." && mkdir -p public/audio
ls "$1"/*.wav | xargs -P 4 -I{} sh -c 'n=$(basename {} .wav); q="-abr 1 -b:a 100k"; case $n in abertura|acao|corrida|tensao|voo|chefe) q="-b:a 96k";; esac; ffmpeg -v error -y -i {} -c:a libmp3lame $q -compression_level 2 -map_metadata -1 public/audio/$n.mp3'
node -e "const fs=require('fs'),d=process.argv[1],o={};for(const n of ['abertura','acao','corrida','tensao','voo','chefe'])o[n]=JSON.parse(fs.readFileSync(d+'/'+n+'.json')).loop;fs.writeFileSync('src/audio/loops.json',JSON.stringify(o,null,1)+'\n')" "$1"
du -ch public/audio/*.mp3 | tail -1; cat src/audio/loops.json

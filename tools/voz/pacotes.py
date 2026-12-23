"""Recorded takes (.npy, 24 kHz) → public/vozes: one pack of small mp3 files per chapter and index.json
   python pacotes.py lines.json takes-dir ../../public/vozes"""
import json, os, subprocess, sys, tempfile
import numpy as np
from concurrent.futures import ThreadPoolExecutor
L = json.load(open(sys.argv[1])); D, OUT = sys.argv[2], sys.argv[3]; os.makedirs(OUT, exist_ok=True); PACKS = ['ato1', 'ato2', 'ato3', 'atividades', 'sabores', 'rua']; SR = 24000

def level(a):
    """same loudness for every line: active parts at -20 dBFS, peaks softly limited"""
    f = 480; e = np.sqrt((a[:len(a) // f * f].reshape(-1, f) ** 2).mean(1) + 1e-12); on = e > e.max() * .12; g = .1 / np.sqrt((e[on] ** 2).mean()); a = a * g; return np.where(np.abs(a) > .6, np.sign(a) * (.6 + .32 * np.tanh((np.abs(a) - .6) / .32)), a)
def one(l):
    p = f"{D}/{l['k']}.npy"
    if not os.path.exists(p): return None
    a = level(np.load(p)); r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '1', '-id3v2_version', '0', '-map_metadata', '-1', '-f', 'mp3', '-'], input=a.astype(np.float32).tobytes(), capture_output=True, check=True); return r.stdout, round(len(a) / SR * 1000)
with ThreadPoolExecutor(4) as T: R = list(T.map(one, L))
ix, buf = {}, {p: bytearray() for p in PACKS}; miss = []
for l, r in zip(L, R):
    if r is None: miss.append(l['who'] + ': ' + l['text']); continue
    b = buf[l['pack']]; ix[l['k']] = [PACKS.index(l['pack']), len(b), len(r[0]), r[1]]; b += r[0]
for p in PACKS: open(f'{OUT}/{p}.bin', 'wb').write(buf[p])
json.dump({'packs': [p + '.bin' for p in PACKS], 'l': ix}, open(OUT + '/index.json', 'w'), separators=(',', ':'))
print(len(ix), 'clips', {p: f'{len(b) / 1024:.0f} KB' for p, b in buf.items()}, 'total s', round(sum(v[3] for v in ix.values()) / 1000)); print('missing', len(miss), miss[:20])

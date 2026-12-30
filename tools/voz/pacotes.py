"""Recorded takes (<key>.wav, <key>.mp3 from eleven.py, or <key>.npy at 24 kHz from gravar.py) → public/vozes: one pack of small mp3 files per chapter and index.json
   python pacotes.py lines.json takes-dir ../../public/vozes"""
import json, os, subprocess, sys, tempfile
import numpy as np
from concurrent.futures import ThreadPoolExecutor
L = json.load(open(sys.argv[1])); D, OUT = sys.argv[2], sys.argv[3]; os.makedirs(OUT, exist_ok=True); PACKS = ['ato1', 'ato2', 'ato3', 'atividades', 'sabores', 'rua', 'gelados']; SR = 24000; PACKS += [p for p in dict.fromkeys(l['pack'] for l in L) if p not in PACKS]  # the trips to the other cities: one pack each

def level(a, sr):
    """silence cut at both ends, then the same loudness for every line: active parts at -20 dBFS, peaks softly limited"""
    f = sr // 50; n = len(a) // f; e = np.sqrt((a[:n * f].reshape(-1, f) ** 2).mean(1) + 1e-12); on = np.nonzero(e > max(e.max() * .02, 1.2e-3))[0]; i, j = max(0, on[0] * f - int(.03 * sr)), min(len(a), (on[-1] + 1) * f + int(.11 * sr)); a = a[i:j].copy(); e = e[on[0]:on[-1] + 1]; q = e > e.max() * .12; g = .1 / np.sqrt((e[q] ** 2).mean()); a = a * g
    k = int(.012 * sr); a[:k] *= np.linspace(0, 1, k); k = int(.06 * sr); a[-k:] *= np.linspace(1, 0, k); return np.where(np.abs(a) > .6, np.sign(a) * (.6 + .32 * np.tanh((np.abs(a) - .6) / .32)), a)
# what is packed already stays as it is, byte for byte, unless its take is newer than the index: only new lines are encoded
FEITO = {}
if os.path.exists(OUT + '/index.json'):
    J = json.load(open(OUT + '/index.json')); BIN = [open(f'{OUT}/{p}', 'rb').read() for p in J['packs']]; QUANDO = os.path.getmtime(OUT + '/index.json'); FEITO = {k: (BIN[i][o:o + n], ms) for k, (i, o, n, ms) in J['l'].items()}
def one(l):
    stem = f"{D}/{l['k']}"; sr = 44100
    p = next((stem + ext for ext in ('.wav', '.mp3', '.npy') if os.path.exists(stem + ext)), None)
    if l['k'] in FEITO and (not p or os.path.getmtime(p) <= QUANDO): return FEITO[l['k']]
    if not p: return None
    if not p.endswith('.npy'): a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-af', 'highpass=f=60', '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout, np.float32)
    else: a = np.load(p); sr = SR
    a = level(a, sr); r = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k' if l['pack'] == 'rua' or sr < 30000 else '64k', '-compression_level', '2', '-write_xing', '1', '-id3v2_version', '0', '-map_metadata', '-1', '-f', 'mp3', '-'], input=a.astype(np.float32).tobytes(), capture_output=True, check=True); return r.stdout, round(len(a) / sr * 1000)
with ThreadPoolExecutor(4) as T: R = list(T.map(one, L))
PACKS = [p for p in PACKS if any(r and l['pack'] == p for l, r in zip(L, R))]
ix, buf = {}, {p: bytearray() for p in PACKS}; miss = []
for l, r in zip(L, R):
    if r is None: miss.append(l['who'] + ': ' + l['text']); continue
    b = buf[l['pack']]; ix[l['k']] = [PACKS.index(l['pack']), len(b), len(r[0]), r[1]]; b += r[0]
for p in PACKS: open(f'{OUT}/{p}.bin', 'wb').write(buf[p])
json.dump({'packs': [p + '.bin' for p in PACKS], 'l': ix}, open(OUT + '/index.json', 'w'), separators=(',', ':'))
print(len(ix), 'clips', {p: f'{len(b) / 1024:.0f} KB' for p, b in buf.items()}, 'total s', round(sum(v[3] for v in ix.values()) / 1000)); print('missing', len(miss), miss[:20])

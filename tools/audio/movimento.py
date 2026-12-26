"""Build the motion pack from the three original Sound Foley takes, in order:
python tools/audio/movimento.py shoes.wav beach-and-grass.wav swimming.wav
The shipped pack is self-contained. The source takes stay in the local workshop.
"""
from pathlib import Path
import json
import subprocess
import sys

import numpy as np
from scipy import signal
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'sons'
SR = 48000

def read(path, seconds):
    rate, x = wavfile.read(path)
    if rate != SR or len(x) != seconds * SR or x.dtype != np.int16:
        raise ValueError(f'Expected a {seconds} s PCM16 take at {SR} Hz')
    return x.mean(axis=1) / 32768 if x.ndim == 2 else x / 32768

def band(x, low, high):
    return signal.sosfilt(signal.butter(2, [low, high], fs=SR, btype='bandpass', output='sos'), x)

def fade(x, tail):
    a = min(int(SR * tail), len(x))
    x[:48] *= np.linspace(0, 1, 48)
    x[-a:] *= np.cos(np.linspace(0, np.pi/2, a)) ** 2
    return x

def level(x, power):
    # Match the energy of each contact, not the loudest speck of grit in a take.
    return x * (power * np.sqrt(SR) / np.linalg.norm(x))

def trim(source, start, length, tail, power):
    i, n = round(start * SR), round(length * SR)
    x = band(source[i:i+n], 65, 14800)
    # Move the initial contact to within 4 ms of the animation cue.
    rms = np.sqrt(np.maximum(0, signal.fftconvolve(x*x, np.ones(144)/144, 'same')))
    onset = np.argmax(rms[:4800] > rms.max() * .115)
    return level(fade(x[max(0, onset - 120):], tail), power)

def layer(base, grain, g, delay=0):
    y = base.copy()
    k = round(delay * SR)
    n = min(len(y) - k, len(grain))
    y[k:k+n] += grain[:n] * g
    return y

def bounce(x, tones, decay):
    # Short resonances excited by the sole, different for boards and steel.
    t = np.arange(round(SR*.16))/SR
    h = sum(np.sin(2*np.pi*f*t) / (i+1) for i, f in enumerate(tones)) * np.exp(-t/decay)
    return level(signal.fftconvolve(x, h)[:len(x)], .027)

def variants(shoes, soft, water):
    soles = [trim(shoes, t, .264, .09, .032) for t in [.515, 1.642, 2.821, 3.97, 5.153, 6.84, 7.58, 8.324, 9.036]]
    sand = [trim(soft, t, .32, .12, .029) for t in [.724, 1.174, 1.805, 2.38, 2.893, 4.713, 5.354]]
    grass = [trim(soft, t, .305, .085, .027) for t in [6.712, 7.291, 7.785, 8.345, 8.869, 9.518, 9.94]]
    pulls = [trim(water, t, .89, .31, .058) for t in [1.58, 3.055, 4.63, 6.015, 7.658]]
    spray = [trim(water, t, .282, .14, .031) for t in [.236, 1.585, 3.078, 4.65, 6.01, 7.68]]
    yield 'bracada', pulls
    yield 'passo_agua', [layer(x, band(soles[i], 70, 410), .43) for i,x in enumerate(spray)]
    yield 'passo_calcada', soles
    yield 'passo_concreto', [layer(x, band(x, 1100, 6900), .28) for x in soles[1:7]]
    yield 'passo_asfalto', [layer(band(x, 65, 6100), band(grass[i], 1400, 7600), .45, .009) for i,x in enumerate(soles[2:])]
    yield 'passo_areia', [layer(band(x, 80, 6800), band(soles[i], 78, 310), .34) for i,x in enumerate(sand)]
    yield 'passo_grama', [layer(x, band(soles[i], 72, 515), .35) for i,x in enumerate(grass)]
    yield 'passo_terra', [layer(x*.72, band(sand[i], 160, 4700), .64, .008) for i,x in enumerate(soles[:6])]
    yield 'passo_madeira', [layer(x*.82,bounce(x, [154, 318, 564, 870], .029), .54) for x in soles[:6]]
    yield 'passo_metal', [layer(x*.8,bounce(x, [416, 751, 1087, 1394, 2337], .041), .51) for x in soles[2:8]]

def encode(x):
    data = (.79 * np.tanh(fade(x, .025)/.79) * 32767).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1',
        '-i', '-', '-c:a', 'libmp3lame', '-b:a', '88k', '-map_metadata', '-1', '-f', 'mp3', '-'],
        input=data, capture_output=True, check=True).stdout

if __name__ == '__main__':
    from concurrent.futures import ThreadPoolExecutor
    pack = bytearray()
    path = OUT / 'index.json'
    ix = {k:v for k,v in json.loads(path.read_text()).items() if v[0] != 'movimento'}
    with ThreadPoolExecutor(4) as pool:
        for name, samples in variants(read(sys.argv[1],10), read(sys.argv[2],11), read(sys.argv[3],11)):
            chunks = []
            for data in pool.map(encode, samples):
                chunks.append([len(pack), len(data)])
                pack.extend(data)
            ix[name] = ['movimento', chunks]
            print(name, len(chunks))
    (OUT / 'movimento.bin').write_bytes(pack)
    path.write_text(json.dumps(ix, separators=(',',':')), encoding='utf8')
    print('bytes',len(pack))

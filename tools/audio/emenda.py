"""Songs from eleven.py → public/audio: even loudness, clean ends, and for the mission tracks a loop without a seam (src/audio/loops.json).
python tools/audio/emenda.py takes-dir [names…]"""
import json, os, subprocess, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(H, '../..'); M = json.load(open(os.path.join(H, 'musicas.json'), encoding='utf8')); D = sys.argv[1]; SO = sys.argv[2:] or list(M); SR = 44100; ALVO = {'abertura': -16.5, 'acao': -17., 'corrida': -17., 'chefe': -17., 'voo': -18., 'tensao': -20.}
def le(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
def lufs(x):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True); return float([l for l in r.stderr.decode().split('\n') if l.strip().startswith('I:')][-1].split()[1])
def feitio(x, hop=441):
    """What the ear hears every 10 ms: 36 bands, logarithmic."""
    m = x.mean(1); n = 2048; w = np.hanning(n); k = (len(m) - n) // hop; P = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(m, n)[::hop][:k] * w, axis=1)) ** 2; e = np.geomspace(60, 9000, 37) * n / SR; B = np.stack([P[:, int(a):max(int(a) + 1, int(b))].mean(1) for a, b in zip(e, e[1:])], 1); F = np.log(B + 1e-7); F -= F.mean(0); return F / (np.linalg.norm(F, axis=1, keepdims=True) + 1e-6), P.sum(1)
def laco(x, antes=60, depois=180):
    """Where the music can jump back without anybody noticing: two places that sound alike, before and after."""
    F, E = feitio(x); n = len(F); A = np.arange(antes + 20, min(1500, n // 3)); Z = np.arange(max(n * 2 // 3, n - 1500), n - depois - 5); S = F[A[0] - antes:A[-1] + depois] @ F[Z[0] - antes:Z[-1] + depois].T; w = antes + depois; C = np.zeros((S.shape[0] + 1, S.shape[1] + 1), np.float64); C[1:, 1:] = S
    for i in range(1, C.shape[0]): C[i, 1:] += C[i - 1, :-1]
    q = (C[w:-1, w:-1] - C[:-w - 1, :-w - 1])[:len(A), :len(Z)] / w; r = np.convolve(E, np.ones(80) / 80, 'same'); q = q - .25 * np.abs(np.log((r[A][:len(q), None] + 1e-9) / (r[Z][None, :q.shape[1]] + 1e-9))); q += .55 * (Z[None, :q.shape[1]] - A[:len(q), None]) / n; i, j = np.unravel_index(q.argmax(), q.shape); a, z = A[i] * 441 + 1024, Z[j] * 441 + 1024
    m = x.mean(1); L = 8820; p = m[a - L // 2:a + L // 2]; best = max(range(-882, 883, 3), key=lambda d: float(np.dot(p, m[z + d - L // 2:z + d + L // 2])) / (np.linalg.norm(m[z + d - L // 2:z + d + L // 2]) + 1e-6)); return a, z + best, float(q[i, j])
def uma(n):
    x = le(f'{D}/{n}.mp3'); e = np.sqrt((x ** 2).mean(1)); on = np.nonzero(np.convolve(e, np.ones(441) / 441, 'same') > .004)[0]; x = x[max(0, on[0] - 800):min(len(x), on[-1] + 6000)]; g = 10 ** ((ALVO.get(n, -16.) - lufs(x)) / 20); x = x * g; L = None
    if M[n].get('loop'):
        a, z, q = laco(x); c = int(.14 * SR); t = np.linspace(0, np.pi / 2, c)[:, None]; x[z - c:z] = x[z - c:z] * np.cos(t) + x[a - c:a] * np.sin(t); x = x[:z + SR // 2].copy(); x[z:] = x[a:a + len(x) - z]; # the jump happens a quarter of a second later, inside the copied part: decoders that add silence at the start do no harm
        L = [round(float(a) / SR + .25, 5), round(float(z) / SR + .25, 5)]; info = f'laço {L} semelhança {q:.2f}'
    else: k = int(.02 * SR); x[:k] *= np.linspace(0, 1, k)[:, None]; k = int(.35 * SR); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5; info = ''
    pk = np.abs(x).max(); x = np.where(np.abs(x) > .9, np.sign(x) * (.9 + .09 * np.tanh((np.abs(x) - .9) / .09)), x); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-abr', '1', '-b:a', '116k', '-compression_level', '2', '-map_metadata', '-1', f'{R}/public/audio/{n}.mp3'], input=x.astype(np.float32).tobytes(), check=True); return n, L, f'{n}: {len(x) / SR:.1f} s, pico {pk:.2f} {info}'
with ThreadPoolExecutor(3) as T: Q = list(T.map(uma, SO))
f = R + '/src/audio/loops.json'; J = {k: v for k, v in json.load(open(f)).items()}; J.update({n: L for n, L, _ in Q if L}); json.dump(J, open(f, 'w'), indent=1); print('\n'.join(q[2] for q in Q)); print(sum(os.path.getsize(f'{R}/public/audio/{n}.mp3') for n in M) // 1024, 'KB')

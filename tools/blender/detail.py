"""Tileable height maps for ground and wall detail, packed as a 4x4 greyscale atlas (assets-src/detail.png)."""
import sys, os
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from PIL import Image

N = 512
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N] / N
FX = np.fft.fftfreq(N)[None, :] * N
FY = np.fft.fftfreq(N)[:, None] * N
FR = np.hypot(FX, FY)

def norm(a, lo=.5, hi=99.5):
    p, q = np.percentile(a, [lo, hi]); return np.clip((a - p) / (q - p), 0, 1)
def spec(beta=2., f0=1, f1=256, ax=1., ay=1., seed=None):
    """Periodic noise with a power-law spectrum between two frequencies."""
    r = np.random.default_rng(seed) if seed is not None else rng
    w = np.fft.fft2(r.standard_normal((N, N))); f = np.hypot(FX * ax, FY * ay); m = np.where((f >= f0) & (f <= f1), np.maximum(f, 1e-6) ** (-beta / 2), 0); a = np.real(np.fft.ifft2(w * m)); return a / a.std()
def cells(n, jitter=1., aspect=1.):
    """Voronoi on a torus: returns F1, F2, id."""
    g = int(round(n ** .5)); p = np.stack(np.meshgrid(np.arange(g), np.arange(g)), -1).reshape(-1, 2) + .5; p = ((p + (rng.random(p.shape) - .5) * jitter) / g) % 1.; q = np.stack([xx, yy], -1).reshape(-1, 2)
    d, i = cKDTree(p, boxsize=1.).query(q, k=2); return d[:, 0].reshape(N, N) * g, d[:, 1].reshape(N, N) * g, i[:, 0].reshape(N, N)
def blur(a, s): return gaussian_filter(a, s, mode='wrap')
def hsh(i, k=0): return np.modf(np.abs(np.sin(i * 127.1 + k * 311.7) * 43758.5453))[0]
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def asphalt():
    f1, f2, i = cells(9000); st = np.clip(1 - f1 * 1.5, 0, 1) * (.45 + .55 * hsh(i)); a = .55 * st + .16 * norm(spec(1.2, 60, 256)) + .16 * norm(spec(2.2, 1, 24))
    w = spec(2.6, 1, 30); crack = np.exp(-(np.abs(w - .9) / .018) ** 2) * smooth(-.2, .9, spec(3, 1, 4)); return norm(a) * (1 - .75 * crack)
def concrete():
    a = .5 + .16 * spec(2.4, 1, 40) + .05 * spec(.8, 60, 256); p = spec(1., 40, 120); return np.clip(a, 0, 1) - .35 * smooth(2.3, 3.2, p)
def grass():
    out = np.zeros((N, N)); 
    for k in range(9):
        a = k * np.pi / 9 + .2; c, s = np.cos(a), np.sin(a); f = np.hypot((FX * c + FY * s) * .16, (-FX * s + FY * c)); w = np.fft.fft2(rng.standard_normal((N, N))); m = np.where(FR > 4, np.exp(-((f - 26) / 13.) ** 2), 0) * np.exp(-(np.abs(FX * c + FY * s) / 60) ** 2); n = np.real(np.fft.ifft2(w * m)); out = np.maximum(out, n / n.std() + .25 * rng.random())
    return norm(out * .8 + .35 * spec(2.2, 1, 12))
def sand():
    w = spec(3, 1, 6) * .35; r = np.sin(2 * np.pi * (yy * 11 + xx * 2 + w)); r = 1 - np.abs(r) ** .7; return norm(.30 * r * smooth(-1.2, .8, spec(3, 1, 3)) + .07 * spec(.4, 60, 256) + .12 * spec(2.4, 2, 30))
def rock():
    a = spec(2.8, 1, 200); b = 1 - np.abs(spec(2.6, 2, 120)); f1, f2, i = cells(70); e = smooth(.02, .30, f2 - f1); strat = np.sin(2 * np.pi * (yy * 7 + .35 * spec(3, 1, 5))); return norm(.5 * b + .3 * a + .8 * e + .22 * strat + .10 * spec(1., 60, 256))
def dirt():
    f1, f2, i = cells(900); peb = np.clip(1 - f1 * 2.1, 0, 1) ** .6 * (hsh(i) > .72) * (.5 + .5 * hsh(i, 3)); return norm(.16 * spec(2.2, 2, 128) + .5 * peb + .05 * spec(.5, 80, 256))
def plaster():
    return norm(.6 * spec(2.4, 3, 60) + .35 * spec(1.2, 40, 200) + .15 * spec(.3, 100, 256))
def brick():
    rows, cols = 14, 5; v = yy * rows; r = np.floor(v); u = xx * cols + .5 * (r % 2); c = np.floor(u) % cols; i = r * 31 + c; du = np.minimum(u % 1, 1 - u % 1) / cols * N; dv = np.minimum(v % 1, 1 - v % 1) / rows * N; e = np.minimum(du, dv) + .8 * spec(2, 8, 80); m = smooth(1.2, 4., e); return np.clip(m * (.62 + .25 * hsh(i) + .05 * spec(1.6, 8, 200)) + .05 * spec(1, 60, 256) * (1 - m) + .12, 0, 1)
def tile():
    rows, cols = 5, 8; u = xx * cols; v = yy * rows; r = np.floor(v); barrel = np.abs(np.sin(np.pi * u)) ** .8; lap = 1 - (v % 1); i = r * 17 + np.floor(u); return np.clip(.18 + .52 * barrel + .22 * lap * barrel + .08 * (hsh(i) - .5) + .025 * spec(1.5, 10, 200) - .3 * np.exp(-((v % 1) / .05) ** 2), 0, 1)
def wood():
    k = 6; u = xx * k; i = np.floor(u); gap = np.minimum(u % 1, 1 - u % 1) / k * N; g = np.sin(2 * np.pi * ((u % 1) * 5 + .5 * spec(2.6, 1, 24, .12, 1.) * .5 + hsh(i) * 7)); fine = spec(1., 20, 256, 1., .06)[:, :]; return np.clip((.55 + .13 * g + .07 * fine + .18 * (hsh(i, 5) - .5)) * smooth(.6, 3., gap), 0, 1)
def setts():
    rows = 11; v = yy * rows; r = np.floor(v); u = xx * 8 + .5 * (r % 2) + .0; c = np.floor(u) % 8; i = r * 13 + c; w = .9 * spec(2.4, 4, 40); du = np.minimum(u % 1, 1 - u % 1) / 8 * N + w; dv = np.minimum(v % 1, 1 - v % 1) / rows * N + w; e = np.minimum(du, dv); dome = smooth(1., 11., e); return np.clip(dome * (.68 + .24 * hsh(i)) + .05 * spec(1.5, 10, 200), 0, 1)
def calcada():
    f1, f2, i = cells(1100, .62); e = smooth(.03, .17, f2 - f1); return np.clip(e * (.66 + .3 * hsh(i)) + .035 * spec(1., 30, 256), 0, 1)
def pavers():
    n = 4; best = np.zeros((N, N)); idm = np.zeros((N, N)); u, v = xx * n, yy * n; s3 = 3 ** .5
    # hexagonal concrete tiles, n columns by n/2 rows of offset pairs
    U, V = u, v * 1.0; a = np.stack([((U + .5) % 1) - .5, ((V + .5) % 1) - .5]); b = np.stack([((U) % 1) - .5, ((V + .0) % 1) - .5]); da = np.maximum(np.abs(a[0]), np.abs(a[0]) * .5 + np.abs(a[1]) * .75); db = np.maximum(np.abs(b[0]), np.abs(b[0]) * .5 + np.abs(b[1]) * .75); inA = da < db; d = np.where(inA, da, db); i = np.where(inA, np.floor(U + .5) % n + 7 * (np.floor(V + .5) % n), 50 + np.floor(U) % n + 7 * (np.floor(V) % n)); lim = np.where(inA, db, da) - d
    return np.clip(smooth(.01, .05, lim) * (.72 + .16 * hsh(i)) + .04 * spec(1.2, 20, 256) + .03 * spec(2.4, 1, 20), 0, 1)
def water():
    out = np.zeros((N, N)); r = np.random.default_rng(3)
    for k in range(70):
        kx, ky = int(round(r.normal(3.5, 5))), int(round(r.normal(1, 6))); f = np.hypot(kx, ky)
        if f < 1.5 or f > 26: continue
        out += np.sin(2 * np.pi * (kx * xx + ky * yy) + r.random() * 6.28) * f ** -1.15
    out = norm(out, 0, 100); return out ** 1.25
def zinc():
    return np.clip(.5 + .42 * np.sin(2 * np.pi * xx * 9) + .03 * spec(2, 2, 60), 0, 1)
def weave():
    a = np.sin(2 * np.pi * xx * 42) * np.sign(np.sin(2 * np.pi * yy * 21)); b = np.sin(2 * np.pi * yy * 42) * np.sign(np.sin(2 * np.pi * xx * 21)); return norm(.5 * a + .5 * b + .35 * spec(1.6, 2, 120))

L = [asphalt, concrete, grass, sand, rock, dirt, plaster, brick, tile, wood, setts, calcada, pavers, water, zinc, weave]
if __name__ == '__main__':
    out = np.zeros((4 * N, 4 * N), np.uint8)
    for k, f in enumerate(L):
        a = np.clip(f(), 0, 1); out[k // 4 * N:(k // 4 + 1) * N, k % 4 * N:(k % 4 + 1) * N] = (a * 255 + .5).astype(np.uint8); print(f.__name__, round(float(a.mean()), 3), round(float(a.std()), 3), 'seam', round(float(np.abs(a[:, 0] - a[:, -1]).mean() / (np.abs(np.diff(a, axis=1)).mean() + 1e-9)), 2))
    here = os.path.dirname(os.path.abspath(__file__)); dst = os.path.join(here, '../../assets-src/detail.png'); os.makedirs(os.path.dirname(dst), exist_ok=True); Image.fromarray(out).save(dst); Image.fromarray(out).save(os.path.join(here, '../../public/assets/detail.webp'), quality=72, method=6); print(os.path.getsize(os.path.join(here, '../../public/assets/detail.webp')) // 1024, 'KB')

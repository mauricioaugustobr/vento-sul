"""Workshop for the sound effects: small physical models (ringing bodies, air, breath, friction, rooms) on plain numpy at 48 kHz."""
import numpy as np
from scipy import signal as sg

SR = 48000
RNG = np.random.default_rng(7)
def seed(k): global RNG; RNG = np.random.default_rng(k)
def rr(a, b, n=None): return RNG.uniform(a, b, n)
def sec(t): return max(1, int(round(t * SR)))
def tt(t): return np.arange(sec(t)) / SR
def white(t): return RNG.standard_normal(sec(t)) * .33
def pink(t):
    n = sec(t); X = np.fft.rfft(RNG.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[1:] /= np.sqrt(f[1:] / 50); X[0] = 0; x = np.fft.irfft(X, n); return x / x.std() * .33
def brown(t):
    n = sec(t); X = np.fft.rfft(RNG.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[1:] /= np.maximum(f[1:], 12) / 50; X[0] = 0; x = np.fft.irfft(X, n); return x / x.std() * .33
def drift(t, per, lo=0., hi=1., loop=False):
    """Slow random curve with about `per` turns a second."""
    n = sec(t); k = max(3, int(np.ceil(t * per)) + 1); p = RNG.random(k)
    if loop: p[-1] = p[0]
    x = np.linspace(0, k - 1, n); i = np.minimum(x.astype(int), k - 2); u = x - i; u = u * u * (3 - 2 * u); return lo + (hi - lo) * (p[i] * (1 - u) + p[i + 1] * u)


# ---- filters
def lp(x, f, o=2): return sg.sosfilt(sg.butter(o, min(f, SR * .47), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sg.sosfilt(sg.butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, f, q=1., o=1): a = f / (2 * q); return sg.sosfilt(sg.butter(o, [max(18, f - a if q > .5 else f / 2.2), min(SR * .47, f + a if q > .5 else f * 2.2)], 'band', fs=SR, output='sos'), x)
def peak(x, f, q, db): A = 10 ** (db / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return sg.lfilter(b / a[0], a / a[0], x)
def reson(x, f, q): r, a = sg.iirpeak(min(f, SR * .46), q, fs=SR); return sg.lfilter(r, a, x)
def ring(x, f): """Runs a filter over a loop until it repeats without a seam."""; return f(np.concatenate([x, x, x]))[len(x):2 * len(x)]
def moving(x, curves, block=256):
    """Bank of resonances that move: curves = [(freq curve, q, gain curve)], sampled per block with overlap-add."""
    n = len(x); w = np.hanning(2 * block + 1)[:-1]; o = np.zeros(n + 2 * block); pad = np.concatenate([np.zeros(block), x, np.zeros(2 * block)])
    for f, q, g in curves:
        f = np.broadcast_to(f, n); g = np.broadcast_to(g, n)
        for i in range(0, n + block, block):
            j = min(n - 1, max(0, i)); s = max(0, i - 1200); seg = pad[s:i + 2 * block]; y = reson(seg, max(30, f[j]), q)[-2 * block:]; m = min(2 * block, len(o) - i); o[i:i + m] += (y * w)[:m] * g[j]
    return o[block:block + n] if len(o) >= block + n else o[:n]


# ---- building blocks
def env(x, a=.002, d=.2, hold=0.): t = np.arange(len(x)) / SR; return x * np.minimum(1, t / max(a, 1e-5)) * np.exp(-np.maximum(0, t - a - hold) / d)
def fade(x, a=.002, b=.02): n = len(x); i, j = min(n, sec(a)), min(n, sec(b)); x = x.copy(); x[:i] *= np.linspace(0, 1, i); x[n - j:] *= np.linspace(1, 0, j) ** 2; return x
def modes(t, L, hit=.0004):
    """Ringing body: list of (frequency, level, decay seconds)."""
    T = tt(t); o = np.zeros(len(T))
    for f, g, d in L:
        if f < SR * .46: o += g * np.sin(2 * np.pi * f * T + rr(0, .4)) * np.exp(-T / d)
    return o * np.minimum(1, T / hit)
def plate(t, f0, n, d, spread=.9, bright=.6):
    """Sheet of metal: modes that get denser upwards and die faster."""
    return modes(t, [(f0 * (1 + i * spread + rr(-.2, .25)), rr(.4, 1) * bright ** (i * .35), d * rr(.6, 1.3) / (1 + i * .16)) for i in range(n)])
def sweep(t, f0, f1, k=20., d=.1): T = tt(t); f = f1 + (f0 - f1) * np.exp(-T * k); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-T / d)
def put(o, x, at=0., g=1.): i = int(round(at * SR)); m = min(len(x), len(o) - i); o[i:i + m] += x[:m] * g; return o
def mix(t, *l): o = np.zeros(sec(t)); [put(o, q[0], q[1] if len(q) > 1 else 0, q[2] if len(q) > 2 else 1) for q in l]; return o
def pulses(f, sharp=.35):
    """Glottal-like pulse train for a pitch curve in Hz."""
    p = np.cumsum(f) / SR; u = p % 1; return np.where(u < sharp, np.sin(np.pi * u / sharp) ** 2, 0) - np.where((u >= sharp) & (u < sharp + .12), .7 * np.sin(np.pi * (u - sharp) / .12), 0) - sharp / 2 + .05


# ---- space
def room(rt=.5, size=.02, bright=5000, n=9, wet_hp=120):
    """Impulse of a space: a few early walls, then a tail whose treble dies first."""
    x = np.zeros(sec(rt * 1.6 + size * 3)); T = np.arange(len(x)) / SR; tail = np.zeros(len(x))
    for f, k in ((220, 1.15), (900, 1.), (2800, .72), (7000, .42)): tail += bp(RNG.standard_normal(len(x)), f, .5) * np.exp(-T * 6.9 / (rt * k))
    tail *= np.minimum(1, np.maximum(0, T - size * .6) / (size * 1.5)); x += tail * .5
    for i in range(n): at = size * (1 + rr(.2, 1.) * i * .55); put(x, np.array([1.]), at, (-1) ** i * 3.2 / (1 + i * .7))
    x = hp(lp(x, bright), wet_hp); return x / np.sqrt((x ** 2).sum())
def wet(x, ir, k=.25, tail=None): n = len(x) + (sec(tail) if tail is not None else len(ir) - 1); y = sg.fftconvolve(x, ir)[:n]; o = np.zeros(n); o[:len(x)] = x * (1 - k * .5); o[:len(y)] += y * k * np.sqrt((x ** 2).sum() / max(1e-12, (y ** 2).sum())) * 1.0; return o
def sat(x, d=1.5): m = np.abs(x).max() + 1e-12; return np.tanh(x / m * d) / np.tanh(d)
def fin(x, level=.9, drive=0., tail=.02, low=28): x = hp(x, low); x = sat(x, drive) if drive else x / (np.abs(x).max() + 1e-12); return fade(x, .0008, tail) * level
def loop(x, cross=.4):
    """Makes the end run into the beginning."""
    c = sec(cross); n = len(x) - c; o = x[:n].copy(); u = np.linspace(0, 1, c); o[:c] = o[:c] * np.sqrt(u) + x[n:] * np.sqrt(1 - u); return o - o.mean()
def even(x, level): return x / (np.sqrt((x ** 2).mean()) * 3.2 + 1e-12) * level

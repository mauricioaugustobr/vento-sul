"""A small Brazilian orchestra in numpy: plucked strings, reeds, winds, basses, synthesizers and percussion, plus the mixing desk. Everything heard in the game's music is computed here; no samples."""
import re, numpy as np
from functools import lru_cache
from scipy.signal import lfilter, butter, sosfilt, fftconvolve

SR = 44100; TAU = 2 * np.pi
def mtof(m): return 440 * 2 ** ((m - 69) / 12)
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def nm(s): m = re.match(r'([A-G])([#b]*)(-?\d)$', s); return PC[m[1]] + m[2].count('#') - m[2].count('b') + 12 * (int(m[3]) + 1)
QUAL = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), '9': (0, 4, 7, 10, 14), 'm9': (0, 3, 7, 10, 14), 'maj9': (0, 4, 7, 11, 14), 'dim': (0, 3, 6, 9), 'm7b5': (0, 3, 6, 10), '7b9': (0, 4, 7, 10, 13), 'sus': (0, 5, 7), '7sus': (0, 5, 7, 10), '5': (0, 7), 'add9': (0, 4, 7, 14), '69': (0, 4, 7, 9, 14), '7b5': (0, 4, 6, 10), '13': (0, 4, 10, 14, 21), 'aug': (0, 4, 8)}
def chord(s):
    """(root pitch class, bass pitch class, intervals)"""
    s, _, b = s.partition('/'); m = re.match(r'([A-G][#b]?)(.*)$', s); r = nm(m[1] + '0') % 12; return r, (nm(b + '0') % 12 if b else r), QUAL[m[2]]
def voicing(s, centre=60, n=4, last=None):
    r, _, q = chord(s); pcs = [(r + i) % 12 for i in q]; pcs = pcs if len(pcs) <= n else [p for i, p in enumerate(pcs) if q[i] != 7][:n]; best = None
    for k in range(len(pcs)):
        o = pcs[k:] + pcs[:k]; v = []
        for p in o: b = (v[-1] if v else -99); x = p + 12 * round((centre - 5 - p) / 12) if not v else p + 12 * ((b - p) // 12 + 1); v.append(x)
        c = abs(np.mean(v) - centre) + (sum(abs(a - b) for a, b in zip(v, last)) * .4 if last and len(last) == len(v) else 0)
        if best is None or c < best[0]: best = (c, v)
    return best[1]
def bassnote(s, lo=28): _, b, _ = chord(s); return b + 12 * int(np.ceil((lo - b) / 12))

# ---- shapes
def T(n): return np.arange(n) / SR
def adsr(n, a, d, s, r, dur): t = T(n); e = np.minimum(t / a, 1) * (s + (1 - s) * np.exp(-np.maximum(t - a, 0) / d)); return e * np.where(t > dur, np.exp(-(t - dur) / r), 1)
def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * .45), 'low', fs=SR, output='sos'), x, axis=-1)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=-1)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, min(b, SR * .45)], 'band', fs=SR, output='sos'), x, axis=-1)
def peak(x, f, g, q=1.2):
    A = 10 ** (g / 40); w = TAU * f / SR; al = np.sin(w) / (2 * q); b = np.array([1 + al * A, -2 * np.cos(w), 1 - al * A]); a = np.array([1 + al / A, -2 * np.cos(w), 1 - al / A]); return lfilter(b / a[0], a / a[0], x, axis=-1)
def noise(n, seed): return np.random.default_rng(int(seed * 100)).standard_normal(n)
def soft(x, k): return np.tanh(x * k) / np.tanh(k)

# ---- plucked strings (Karplus-Strong with fractional tuning)
@lru_cache(4096)
def string(m, dur, bright, t60, pick, var=0, rel=.05):
    f = mtof(m); n = int((dur + min(t60 * .5, .5 if rel > .1 else rel * 5) + .02) * SR); P = SR / f; s = np.clip(.5 - bright * .45, .04, .5); D = P - s; N = int(D); fr = D - N; g = 10 ** (-3 * P / (SR * t60)); fir = np.convolve([1 - fr, fr], [1 - s, s]) * g
    rg = np.random.default_rng(int(1000 + m * 700 + var)); k = np.arange(1, min(int(P / 2), 70) + 1); u = np.arange(int(P) + 1); am = (np.abs(np.sin(np.pi * k * (pick + rg.uniform(-.012, .012)))) + .04) / k ** (1.3 - .85 * bright)   # shape of the plucked string, seen from the pick's place
    e = (am[:, None] * np.cos(TAU * k[:, None] * u / P + rg.uniform(-1.2, 1.2, len(k))[:, None])).sum(0); e -= e.mean(); e = e / (e.std() + 1e-9) * .3 + rg.standard_normal(len(u)) * .035 * bright; x = np.zeros(n); x[:len(e)] = e[:n]; a = np.zeros(N + 4); a[0] = 1; a[N:N + 3] -= fir; y = lfilter([1], a, x); t = T(n); return y * np.where(t > dur, np.exp(-(t - dur) / rel), 1) * .8
def violao(m, dur, v=.8, var=0): y = string(m, round(dur, 2), .42 + .2 * v, 3.2 if m < 55 else 2.1, .22, var); return peak(peak(y, 105, 5, 1.6), 225, 4, 1.4) * v
def viola(m, dur, v=.8, var=0): y = string(m, round(dur, 2), .74, 3.4, .13, var) + .8 * string(m + .06, round(dur, 2), .78, 3, .13, var + 1) + (.45 * string(m + 12, round(dur, 2), .8, 2.2, .13, var + 2) if m < 62 else 0); return peak(hp(y, 110), 1900, 3) * v * .62
def cavaco(m, dur, v=.8, var=0): return peak(hp(string(m, round(dur, 2), .8, 1.6, .12, var), 230), 1400, 4) * v * .9
def banjo(m, dur, v=.8, var=0): return peak(hp(string(m, round(dur, 2), .85, .9, .1, var), 260), 900, 6) * v
def baixo(m, dur, v=.8, var=0): t = T(int((dur + .27) * SR)); y = string(m, round(dur, 2), .3, 2.6, .3, var); n = min(len(y), len(t)); s = np.sin(TAU * mtof(m) * t[:n]) * np.minimum(t[:n] / .006, 1) * np.exp(-t[:n] / 1.1) * np.where(t[:n] > dur, np.exp(-(t[:n] - dur) / .05), 1); return lp(y[:n] * .75 + s * .75, 1900) * v
def guitarra(m, dur, v=.8, var=0): y = string(m, round(dur, 2), .66, 2.6, .17, var); return lp(peak(soft(y * 1.3, 1.1), 2300, 4), 5200) * v * .8
def suja(m, dur, v=.8, var=0):
    y = sum(string(m + i, round(dur, 2), .7, 4, .2, var + i) * a for i, a in ((0, 1), (7, .8), (12, .6))); t = T(len(y)); y = hp(y, 90); y = soft(lp(y, 3400) * 7, 1.6); return hp(peak(lp(lp(y, 4300, 3), 5200), 1100, 3), 80) * np.minimum(t / .002, 1) * np.where(t > dur, np.exp(-(t - dur) / .03), 1) * v * .42

# ---- sustained
def harm(f, n, amps, vib=None, ph=0.):
    p = (TAU * f * T(n) if vib is None else TAU * np.cumsum(f * vib) / SR); y = np.zeros(n)
    for k, a in enumerate(amps, 1):
        if a and f * k < 15000: y += a * np.sin(k * p + ph * k * k)
    return y
def vibr(n, rate, depth, delay, seed=0): t = T(n); return 2 ** (depth * np.sin(TAU * rate * t + seed) * np.clip((t - delay) / .25, 0, 1) / 12)
def flauta(m, dur, v=.8, var=0):
    n = int((dur + .14) * SR); t = T(n); f = mtof(m); e = adsr(n, .045, .3, .85, .035, dur); y = harm(f, n, [1, .32 + .25 * v, .14, .06, .025], vibr(n, 5.1 + .13 * (var % 4), .16, .22, var)); b = bp(noise(n, m + var), f * .9, f * 3.2) * (.05 + .22 * np.exp(-t / .035)); return (y * .5 + b * .8) * e * v
def pife(m, dur, v=.8, var=0): n = int((dur + .1) * SR); t = T(n); f = mtof(m) * 2 ** (np.where(t < .05, -.35 * (1 - t / .05), 0) / 12); return (harm(1, n, [1, .55, .3, .14, .06], f * vibr(n, 5.8, .22, .15, var)) * .42 + bp(noise(n, m), 1500, 7000) * (.03 + .16 * np.exp(-t / .02))) * adsr(n, .02, .2, .85, .025, dur) * v
def clarinete(m, dur, v=.8, var=0): n = int((dur + .1) * SR); return harm(mtof(m), n, [1, .06, .55, .08, .33, .07, .2, .05, .1, .03, .05], vibr(n, 5, .06, .35, var)) * adsr(n, .025, .25, .85, .03, dur) * v * .42
def sanfona(m, dur, v=.8, var=0):
    n = int((dur + .1) * SR); f = mtof(m); A = [1, .8, .72, .6, .55, .42, .4, .28, .22, .2, .13, .12, .08, .07, .05, .04]; y = harm(f, n, A) + .75 * harm(f * 2 ** (.11 / 12), n, A, ph=.7) + .6 * harm(f * 2 ** (-.09 / 12), n, A, ph=1.9) + .22 * harm(f / 2, n, A[:9], ph=.4); t = T(n); return peak(lp(y, 6500), 1500, 3) * adsr(n, .022, .5, .86, .025, dur) * (1 + .05 * np.sin(TAU * 3.1 * t + var)) * v * .115
def metal(m, dur, v=.8, var=0, n3=2):
    """trumpet or trombone section"""
    n = int((dur + .12) * SR); t = T(n); f = mtof(m); y = np.zeros(n); e = adsr(n, .03, .18, .78, .04, dur); br = (3 + 9 * v) * (e ** .7) * (1 + .7 * np.exp(-t / .07)); br = br * np.clip(700 / f, .5, 1.7) + 1e-3
    for j in range(n3):
        p = TAU * np.cumsum(f * 2 ** ((j - (n3 - 1) / 2) * .09 / 12) * vibr(n, 5.3 + .4 * j, .1, .25, var + j) * (1 - .012 * np.exp(-t / .03))) / SR
        for k in range(1, 22):
            if f * k > 13000: break
            y += np.sin(k * p + j) * np.exp(-k / br) * (1 if k > 1 else .75)
    return y * e * v * .36 / n3
def cordas(m, dur, v=.8, var=0, att=.18, rel=.28, cut=3200):
    n = int((dur + rel * 3) * SR); f = mtof(m); y = np.zeros(n)
    for j, d in enumerate((-.11, -.04, .05, .12)): y += harm(f * 2 ** (d / 12), n, [1 / k for k in range(1, 20)], vibr(n, 4.6 + j * .35, .09, .1, j + var), ph=j * 1.3)
    return lp(peak(y, 1100, 2), cut) * adsr(n, att, 1, .9, rel, dur) * v * .11
def spicc(m, dur, v=.8, var=0): return cordas(m, min(dur, .09), v * 1.5, var, .012, .07, 4200)
def coro(m, dur, v=.8, var=0, vogal='a'):
    n = int((dur + .8) * SR); y = np.zeros(n); f = mtof(m)
    for j, d in enumerate((-.14, -.05, .03, .1, .16)): y += harm(f * 2 ** (d / 12), n, [1 / k ** .8 for k in range(1, 26)], vibr(n, 4.8 + j * .27, .2, .2, j * 2 + var), ph=j)
    F = {'a': (780, 1200, 2700), 'o': (480, 860, 2500), 'u': (330, 750, 2300)}[vogal]; return sum(bp(y, c * .84, c * 1.19, 1) * g for c, g in zip(F, (1, .7, .25))) * adsr(n, .14, 1, .95, .25, dur) * v * .14
def rhodes(m, dur, v=.8, var=0): n = int((dur + .3) * SR); t = T(n); f = mtof(m); i = (1.5 * v) * np.exp(-t / .5); y = np.sin(TAU * f * t + i * np.sin(TAU * f * t)) + .22 * v * np.exp(-t / .07) * np.sin(TAU * f * 14 * t if f * 14 < 14000 else TAU * f * 7 * t); return y * np.exp(-t / (2.4 - .012 * m)) * np.minimum(t / .004, 1) * np.where(t > dur, np.exp(-(t - dur) / .07), 1) * v * .42
def piano(m, dur, v=.8, var=0):
    n = int((dur + .25) * SR); t = T(n); f = mtof(m); y = np.zeros(n)
    for k in range(1, 14):
        fk = f * k * np.sqrt(1 + .00035 * k * k)
        if fk < 12000: y += np.sin(TAU * fk * t + k) * np.exp(-t * (.5 + .32 * k) * (f / 260) ** .4) * (.9 / k ** 1.1) * (.4 + v * .6) ** (k * .3)
    return (y + bp(noise(n, m), 1200, 5000) * np.exp(-t / .008) * .15) * np.minimum(t / .002, 1) * np.where(t > dur, np.exp(-(t - dur) / .09), 1) * v * .42
def orgao(m, dur, v=.8, var=0): n = int((dur + .05) * SR); f = mtof(m); return harm(f, n, [.8, 1, .7, .5, 0, .35, 0, .25], vibr(n, 6.3, .1, 0, var)) * adsr(n, .006, .1, .9, .012, dur) * v * .26
def saw(f, n, ph=0.): return harm(f, n, [1 / k for k in range(1, 40)], ph=ph)
def lead(m, dur, v=.8, var=0, cut=3800): n = int((dur + .16) * SR); t = T(n); f = mtof(m); y = sum(harm(f * 2 ** (d / 12), n, [1 / k if k % 2 else .45 / k for k in range(1, 30)], vibr(n, 5.6, .16, .2, var), ph=j) for j, d in enumerate((-.08, .08))); return lp(y, cut) * adsr(n, .008, .2, .8, .05, dur) * v * .3
def arpej(m, dur, v=.8, var=0, cut=2600): n = int((dur + .2) * SR); t = T(n); y = saw(mtof(m), n) + saw(mtof(m + .1), n, 1.); return (lp(y, cut) * np.exp(-t / .12) + lp(y, cut * .35) * np.exp(-t / .25) * .7) * np.minimum(t / .003, 1) * v * .3
def sub(m, dur, v=.8, var=0): n = int((dur + .08) * SR); t = T(n); f = mtof(m) * (1 + .6 * np.exp(-t / .018)); p = TAU * np.cumsum(f) / SR; return soft(np.sin(p) + .18 * np.sin(2 * p), 1.4) * adsr(n, .004, .6, .8, .025, dur) * v * .85
def baixosint(m, dur, v=.8, var=0): n = int((dur + .1) * SR); t = T(n); y = saw(mtof(m), n) + .6 * saw(mtof(m) * 1.006, n, 2.); return (lp(y, 420) + .5 * lp(y, 1500) * np.exp(-t / .09) + .5 * np.sin(TAU * mtof(m) * t)) * adsr(n, .004, .4, .75, .03, dur) * v * .42
def almofada(m, dur, v=.8, var=0): return cordas(m, dur, v, var, .7, .8, 1500)

# ---- percussion: name -> sample; three variants each
def tone(n, f0, f1, tf, dec, ph=0.): t = T(n); return np.sin(TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-t / tf)) / SR + ph) * np.exp(-t / dec)
def bells(n, fs, decs, amps, seed=0): t = T(n); return sum(a * np.sin(TAU * f * t + i * 1.7 + seed) * np.exp(-t / d) for i, (f, d, a) in enumerate(zip(fs, decs, amps)))
def jing(n, s, d): t = T(n); return (bp(noise(n, s), 6500, 15000) * .6 + bells(n, (6100, 7450, 8800, 10300, 11900), (d,) * 5, (.2,) * 5, s)) * np.exp(-t / d)
@lru_cache(None)
def perc(k, var=0):
    S = lambda s: int(s * SR); q = 1 + (var - 1) * .012; sd = var * 31 + 5
    if k == 'bumbo': n = S(.42); t = T(n); return soft(tone(n, 150 * q, 47, .028, .16) * 1.25 + bp(noise(n, sd), 1500, 5500) * np.exp(-t / .004) * .35, 1.3)
    if k == 'bumbo808': n = S(.75); return soft(tone(n, 190, 43 * q, .03, .3) * 1.4, 1.7)
    if k == 'surdo': n = S(1.1); t = T(n); return tone(n, 74 * q, 58 * q, .06, .34) + .25 * tone(n, 150, 128, .05, .09) + lp(noise(n, sd), 900) * np.exp(-t / .012) * .4
    if k == 'surdo2': n = S(.8); t = T(n); return tone(n, 98 * q, 80 * q, .05, .24) + .2 * tone(n, 200, 175, .05, .07) + lp(noise(n, sd), 1100) * np.exp(-t / .01) * .4
    if k == 'surdoab': n = S(.2); t = T(n); return tone(n, 90, 66, .03, .05) + lp(noise(n, sd), 900) * np.exp(-t / .01) * .5
    if k == 'zabumba': n = S(.6); t = T(n); return tone(n, 105 * q, 63 * q, .035, .17) * 1.15 + lp(noise(n, sd), 1300) * np.exp(-t / .008) * .5
    if k == 'bacalhau': n = S(.12); t = T(n); return (bp(noise(n, sd), 900, 5200) * np.exp(-t / .013) + .35 * tone(n, 420, 330, .02, .025)) * .8
    if k == 'alfaia': n = S(1.0); t = T(n); return soft(tone(n, 98 * q, 55 * q, .05, .3) * 1.25 + bp(noise(n, sd), 700, 3200) * np.exp(-t / .007) * .6 + .2 * tone(n, 230, 190, .03, .05), 1.25)
    if k == 'caixa': n = S(.26); t = T(n); return (hp(noise(n, sd), 1500) * (.7 * np.exp(-t / .045) + .3 * np.exp(-t / .11)) + .55 * tone(n, 260 * q, 195, .02, .05)) * .7
    if k == 'caixaf': n = S(.13); t = T(n); return hp(noise(n, sd), 2200) * np.exp(-t / .022) * .34
    if k == 'virada': n = S(.34); t = T(n); return (bp(noise(n, sd), 900, 9000) * np.exp(-t / .075) * .8 + tone(n, 240 * q, 172, .025, .09) * .8) * .8
    if k == 'repique': n = S(.28); t = T(n); return tone(n, 520 * q, 330 * q, .02, .07) * .8 + bp(noise(n, sd), 1500, 6000) * np.exp(-t / .009) * .6
    if k == 'tamborim': n = S(.1); t = T(n); return tone(n, 1150 * q, 820 * q, .01, .02) * .7 + bp(noise(n, sd), 2000, 8000) * np.exp(-t / .006) * .5
    if k == 'curimbo': n = S(.5); t = T(n); return tone(n, 165 * q, 104 * q, .03, .15) + lp(noise(n, sd), 1500) * np.exp(-t / .007) * .4
    if k == 'curimboa': n = S(.3); t = T(n); return tone(n, 330 * q, 232 * q, .02, .08) * .8 + bp(noise(n, sd), 700, 3500) * np.exp(-t / .009) * .5
    if k == 'tapa': n = S(.16); t = T(n); return bp(noise(n, sd), 1100, 5200) * np.exp(-t / .016) * .9 + tone(n, 480, 390, .01, .035) * .4
    if k == 'pandeiro': n = S(.3); t = T(n); return tone(n, 150 * q, 98 * q, .03, .09) * .85 + jing(n, sd, .035) * .35
    if k == 'platinela': n = S(.12); return jing(n, sd, .028) * .5
    if k == 'pandtapa': n = S(.18); t = T(n); return bp(noise(n, sd), 900, 4200) * np.exp(-t / .013) * .7 + jing(n, sd, .045) * .5
    if k == 'triabre': n = S(.7); return bells(n, (3150 * q, 4710, 6630, 8920, 11300), (.32, .26, .2, .14, .09), (.34, .28, .22, .16, .1), var) * .55
    if k == 'trifecha': n = S(.08); return bells(n, (3150 * q, 4710, 6630, 8920, 11300), (.013,) * 5, (.3, .26, .24, .2, .14), var) * .55
    if k == 'agogo1' or k == 'agogo2' or k == 'gongue': f = {'agogo1': 890, 'agogo2': 665, 'gongue': 415}[k] * q; n = S(.45); return bells(n, (f, f * 1.506, f * 2.31, f * 3.62, f * 5.1), (.13, .09, .06, .035, .02), (.55, .4, .28, .2, .12), var) * .7
    if k == 'ganza': n = S(.1); t = T(n); return bp(noise(n, sd), 4500, 12500) * np.exp(-((t - .022) / .014) ** 2) * .42
    if k == 'ganzaf': n = S(.1); t = T(n); return bp(noise(n, sd), 5000, 13000) * np.exp(-((t - .026) / .016) ** 2) * .2
    if k == 'chimbal': n = S(.07); t = T(n); return hp(noise(n, sd) * .6 + np.sign(np.sin(TAU * 5400 * t)) * .3, 7200) * np.exp(-t / .016) * .42
    if k == 'chimbala': n = S(.35); t = T(n); return hp(noise(n, sd), 6800) * np.exp(-t / .11) * .36
    if k == 'prato': n = S(2.4); t = T(n); return hp(noise(n, sd), 3800) * (.35 * np.exp(-t / .6) + .4 * np.exp(-t / .08)) * .55
    if k == 'palma': n = S(.2); t = T(n); return bp(noise(n, sd), 900, 4200) * (sum(np.where(t >= d, np.exp(-(t - d) / .007), 0) for d in (0, .011, .021)) + .9 * np.where(t > .028, np.exp(-(t - .028) / .045), 0)) * .5
    if k == 'aro': n = S(.06); t = T(n); return (tone(n, 1750 * q, 1650, .005, .012) + bp(noise(n, sd), 1500, 6000) * np.exp(-t / .004)) * .6
    if k == 'reco': n = S(.22); t = T(n); return bp(noise(n, sd), 1800, 7500) * np.maximum(0, np.sin(TAU * 58 * t)) ** 3 * np.exp(-((t - .1) / .07) ** 2) * .5
    if k == 'bloco': n = S(.1); return tone(n, 1050 * q, 990, .004, .022) * .6
    if k == 'tique': n = S(.03); t = T(n); return bp(noise(n, sd), 3000, 9000) * np.exp(-t / .003) * .5
    if k == 'cuica1' or k == 'cuica2': n = S(.26); t = T(n); f = (420 + 260 * np.sin(np.pi * t / .26)) if k == 'cuica1' else (640 - 260 * t / .26); return bp(harm(1, n, [1, .6, .5, .35, .25, .2, .1], f * (1 + .02 * np.sin(TAU * 34 * t))), 300, 2600) * np.sin(np.pi * t / .26) ** .6 * .4
    if k == 'apito': n = S(.5); t = T(n); return (np.sin(TAU * 2150 * t) + .5 * np.sin(TAU * 2290 * t)) * (.6 + .4 * np.sign(np.sin(TAU * 23 * t))) * np.minimum(t / .01, 1) * np.where(t > .42, np.exp(-(t - .42) / .02), 1) * .22
    if k == 'tom1' or k == 'tom2' or k == 'tom3': f = {'tom1': 190, 'tom2': 140, 'tom3': 100}[k] * q; n = S(.5); t = T(n); return tone(n, f * 1.5, f, .04, .16) + bp(noise(n, sd), 800, 4000) * np.exp(-t / .008) * .35
    if k == 'taiko': n = S(1.6); t = T(n); return soft(tone(n, 88 * q, 46 * q, .06, .45) * 1.4 + lp(noise(n, sd), 1600) * np.exp(-t / .02) * .6, 1.4)
    if k == 'sobe': n = S(1.9); t = T(n) / 1.9; return hp(noise(n, sd), 2500) * t ** 3 * .35
    raise KeyError(k)

# ---- the desk
FEEL = {'samba': (0, -.03, -.13, -.09), 'baiao': (0, .02, -.05, -.02), 'reto': (0, 0, 0, 0), 'suingue': (0, .16, 0, .16), 'frevo': (0, .03, -.02, .03)}
class Musica:
    """bars of `beats` quarter notes; positions inside a bar in sixteenths"""
    def __init__(s, bpm, bars, beats=4, feel='reto', loop=False, tail=5., seed=1):
        s.bpm, s.bars, s.beats, s.feel, s.loop = bpm, bars, beats, FEEL[feel], loop; s.six = 15 / bpm; s.st = beats * 4; s.L = int(round(bars * s.st * s.six * SR)); s.n = s.L + int(tail * SR); s.bus = {}; s.r = np.random.default_rng(seed); s.fx = {}
    def desk(s, **k):
        """name=(gain dB, pan -1..1, reverb 0..1, delay 0..1)"""
        s.fx.update(k); return s
    def put(s, bus, t, y, v=1., pan=0.):
        i = int(t * SR); b = s.bus.setdefault(bus, np.zeros((2, s.n)))
        if i < 0: y = y[-i:]; i = 0
        if i >= s.n: return
        y = y[:s.n - i]; a = (pan + 1) * np.pi / 4; b[0, i:i + len(y)] += y * v * np.cos(a) * 1.414; b[1, i:i + len(y)] += y * v * np.sin(a) * 1.414
    def at(s, bar, st): i = int(np.floor(st)); f = st - i; return (bar * s.st + st + s.feel[i % 4] * (1 - f)) * s.six
    def hit(s, bus, what, pat, bars, v=1., pan=0., every=1):
        """pattern of sixteenths: X loud, x normal, o soft, . nothing; longer patterns span several bars"""
        pat = pat.replace(' ', '').replace('|', ''); m = len(pat) // s.st; assert len(pat) % s.st == 0, (what, len(pat), s.st)
        for bi, b in enumerate(bars):
            for i in range(s.st):
                c = pat[(bi % m) * s.st + i]
                if c != '.': s.put(bus, s.at(b, i) + s.r.normal(0, .0022), perc(what, int(s.r.integers(3))), v * {'X': 1.12, 'x': .82, 'o': .48}[c] * s.r.uniform(.92, 1.06), pan)
    def line(s, bus, inst, text, bar=0, v=.8, up=0, leg=.95, pan=0., orn=None, **k):
        """melody: 'A4.3 -.1 C5.4 |' = note.sixteenths, '-' rest, '|' checks that the bar is full, '!' after the length = accent, '~' = tied slide from below"""
        p = 0.
        for w in text.replace('|', ' | ').split():
            if w == '|': assert abs(p % s.st) < 1e-6, (bus, text[:40], p, s.st); continue
            n, d = w.split('.', 1); acc = '!' in d; d = float(d.replace('!', '').replace('~', ''))
            if n != '-':
                for q in n.split('+'): s.put(bus, s.at(bar, 0) + p * s.six + s.feel[int(p) % 4] * s.six * (p % 1 == 0) + s.r.normal(0, .003), inst(nm(q) + up, d * s.six * leg, min(1, v * (1.2 if acc else 1) * s.r.uniform(.93, 1.05)), int(s.r.integers(4)), **k), 1, pan)
            p += d
        assert abs(p % s.st) < 1e-6, (bus, text[-60:], p); return int(p // s.st)
    def comp(s, bus, inst, chords, pat, bar=0, centre=60, n=4, v=.7, strum=.012, leg=.9, pan=0., bass=None, times=1, **k):
        """chords, one entry per bar ('Dm7 G7' splits it), struck where the pattern says; with bass=low note the thumb plays roots on 'b' and fifths on 'q'"""
        pat = pat.replace(' ', '').replace('|', ''); m = len(pat) // s.st; last = None; assert len(pat) % s.st == 0
        for bi, c in enumerate(chords * times):
            cs = c.split(); w = pat[(bi % m) * s.st:(bi % m + 1) * s.st]; on = [i for i, x in enumerate(w) if x in 'Xxou']
            for i, x in enumerate(w):
                if x == '.': continue
                name = cs[min(len(cs) - 1, i * len(cs) // s.st)]
                if x in 'bqB' and bass: b = bassnote(name, bass) + (7 if x == 'q' else 0); b -= 12 if b > bass + 14 else 0; s.put(bus, s.at(bar + bi, i), inst(b, 3.4 * s.six, v * (1.15 if x == 'B' else 1), int(s.r.integers(4)), **k), 1, pan); continue
                nx = next((j for j in on if j > i), s.st); last = voicing(name, centre, n, last); u = x == 'u'; vv = v * {'X': 1.2, 'x': 1, 'o': .62, 'u': .8}[x]
                for j, q in enumerate(last[::-1] if u else last): s.put(bus, s.at(bar + bi, i) + j * strum + s.r.normal(0, .002), inst(q, max(.06, (nx - i) * s.six * leg), min(1, vv * s.r.uniform(.9, 1.05)), int(s.r.integers(4)), **k), 1, pan)
    def arp(s, bus, inst, chords, order, bar=0, centre=62, n=4, step=2, v=.6, leg=1.6, pan=0., times=1, **k):
        """broken chords; order = digits into the voicing, 'b' = bass"""
        last = None
        for bi, c in enumerate(chords * times):
            cs = c.split()
            for i in range(0, s.st, step):
                x = order[(i // step) % len(order)]; name = cs[min(len(cs) - 1, i * len(cs) // s.st)]
                if x == '.': continue
                last = voicing(name, centre, n, None); m = bassnote(name, 38) if x == 'b' else last[int(x) % len(last)] + 12 * (int(x) // len(last)); s.put(bus, s.at(bar + bi, i) + s.r.normal(0, .003), inst(m, step * s.six * leg, min(1, v * (1.12 if i % 8 == 0 else 1) * s.r.uniform(.88, 1.06)), int(s.r.integers(4)), **k), 1, pan)
    def bass(s, bus, inst, chords, pat, bar=0, lo=28, v=.85, leg=.92, times=1, **k):
        """one symbol per sixteenth: 1 root, 5 fifth, 8 octave, 3 third, 7 seventh, 6 sixth, 4 fourth, < chromatic approach to the next root, - hold, . silence"""
        pat = pat.replace(' ', '').replace('|', ''); m = len(pat) // s.st; ch = chords * times; seq = []; assert len(pat) % s.st == 0
        for bi, c in enumerate(ch):
            cs = c.split()
            for i in range(s.st): seq.append((bi, i, pat[(bi % m) * s.st + i], cs[min(len(cs) - 1, i * len(cs) // s.st)], ch[(bi + 1) % len(ch)].split()[0] if i >= s.st - 4 else cs[min(len(cs) - 1, (i // 4 + 1) * 4 * len(cs) // s.st)]))
        for j, (bi, i, x, c, nx) in enumerate(seq):
            if x in '.-': continue
            r = bassnote(c, lo); q = chord(c)[2]; d = {'1': 0, '8': 12, '5': next((z for z in q if z in (6, 7, 8)), 7), '3': next((z for z in q if z in (3, 4, 5)), 4), '7': next((z for z in q if z in (9, 10, 11)), 10), '6': 9, '4': 5, '2': 2}.get(x); m2 = bassnote(nx, lo) - 1 if x == '<' else r + d; e = j + 1
            while e < len(seq) and seq[e][2] == '-': e += 1
            s.put(bus, s.at(bar + bi, i) + s.r.normal(0, .002), inst(m2, (e - j) * s.six * leg, min(1, v * s.r.uniform(.93, 1.05)), int(s.r.integers(4)), **k))
    # -- finishing
    def mix(s, loud=-15., room=1.6, wet=.9, eco=3, drive=1.15, bright=0.):
        out = np.zeros((2, s.n)); rv = np.zeros((2, s.n)); dl = np.zeros((2, s.n)); lev = {}
        for k, b in s.bus.items():
            g, p, r, d = s.fx[k]; g = 10 ** ((g - 20 - loudest(b)) / 20); y = b * g   # the desk's gains are relative: every instrument first gets the same loudness
            if p: a = (p + 1) * np.pi / 4; y = np.stack([y[0] * np.cos(a) * 1.414, y[1] * np.sin(a) * 1.414])
            lev[k] = round(float(20 * np.log10(np.abs(y).max() + 1e-9)), 1); out += y; rv += y * r; dl += y * d
        n = int(room * 1.7 * SR); t = T(n); ir = np.stack([noise(n, 77), noise(n, 78)]) * np.exp(-t / (room / 5.2)) * np.clip(t / .012, 0, 1); ir = lp(hp(ir, 180), 6200); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); m = rv.mean(0); w = np.stack([fftconvolve(m, ir[i])[:s.n] for i in (0, 1)]); out += w * wet
        if np.any(dl):
            D = int(eco * s.six * SR); e = np.zeros((2, s.n)); x = bp(dl, 250, 3600); f = .5; sw = x.copy()
            for k in range(1, 9):
                if k * D >= s.n: break
                sw = lp(sw[::-1], 3000); e[:, k * D:] += sw[:, :s.n - k * D] * f ** (k - 1) * .7
            out += e
        if s.loop: h = s.n - s.L; out[:, :h] += out[:, s.L:]; out = out[:, :s.L]
        out = hp(np.tile(out, 2) if s.loop else out, 32)
        if bright: out = out + bright * hp(out, 5000, 1)
        e = np.sqrt(lp((out ** 2).mean(0), 9, 1).clip(1e-10)); r = np.sqrt((out ** 2).mean()); th = r * 1.05; out = out * np.where(e > th, (e / th) ** -.45, 1.); out *= 10 ** ((loud - lufs(out)) / 20); out = np.tanh(out * drive) / drive; out *= 10 ** ((loud - lufs(out)) / 20); pk = np.abs(out).max(); out = out if pk < .97 else np.where(np.abs(out) > .8, np.sign(out) * (.8 + .17 * np.tanh((np.abs(out) - .8) / .17)), out); s.lev = lev; return out[:, s.L:] if s.loop else out
def loudest(x):
    """loudness of the loud notes of one instrument, in dB"""
    y = hp(x, 38, 2); y = y + .585 * hp(y, 1500, 1); n = int(.1 * SR); m = y.shape[1] // n; p = (y[:, :m * n].reshape(2, m, n) ** 2).mean((0, 2)); p = p[p > p.max() * 1e-3]; return 10 * np.log10(np.quantile(p, .85) + 1e-12)
def lufs(x):
    y = hp(x, 38, 2); y = y + .585 * hp(y, 1500, 1); n = int(.4 * SR); p = np.array([(y[:, i:i + n] ** 2).mean(1).sum() for i in range(0, y.shape[1] - n, n // 2)]); p = p[p > 1e-7]; p = p[p > p.mean() * .1]; return -0.691 + 10 * np.log10(p.mean())

"""Sound effects of Vento Sul, calculated with numpy: python tools/audio/sons.py [names…]  → public/sons/*.bin and index.json
One-shots return a list of variants, loops one stretch that repeats without a seam. The game trims and loops them exactly."""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import som as S
from som import SR, bp, brown, drift, env, fade, fin, hp, loop, lp, mix, modes, moving, peak, pink, plate, pulses, put, room, rr, sat, sec, sweep, tt, wet, white, reson, even

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'); OUT = os.path.join(ROOT, 'public/sons'); CACHE = os.path.join(ROOT, 'assets-src/sons')
ONE, LOOP = {}, {}
def one(pack, br=80): return lambda f: ONE.__setitem__(f.__name__, (f, pack, br)) or f
def lap(pack, br=80): return lambda f: LOOP.__setitem__(f.__name__, (f, pack, br)) or f


# ------------------------------------------------------------------ the caramel mongrel
def _cao(n, pasta='cao'):
    """A recording given to everybody (CC0, freesound.org/s/<n>), resampled to our rate."""
    from scipy.io import wavfile
    f = os.path.join(ROOT, 'assets-src/fontes', pasta, f'{n}.wav')
    if not os.path.exists(f): raise SystemExit(f'Falta {f}: baixe em https://freesound.org/s/{n}/ (CC0)')
    r, x = wavfile.read(f); x = x.astype(float) / 32768; x = x.mean(1) if x.ndim > 1 else x
    from scipy.signal import resample_poly; from math import gcd; g = gcd(SR, r); return resample_poly(x, SR // g, r // g)


@one('bicho')
def latido():
    """Barks of one real dog of middle size, taken apart: five that differ enough to follow each other."""
    x = _cao(274471); o = []
    for at, up, T in ((1.56, 1., .42), (2.95, .97, .30), (3.3, 1.02, .42), (5.19, .98, .42), (16.92, 1., .42)):
        y = x[sec(at - .03):sec(at + T)].copy(); e = np.sqrt(np.convolve(y * y, np.ones(240) / 240, 'same')); k = max(0, int(np.argmax(e > e.max() * .12)) - 200); y = y[k:]; n = np.arange(int(len(y) / up)) * up; y = np.interp(n, np.arange(len(y)), y)
        t = np.arange(len(y)) / SR; y *= np.exp(-np.maximum(0, t - .19) * 13); y = lp(hp(y, 170), 9500) + .22 * bp(y, 1500, 1.2); o.append(fin(wet(y, room(.32, .012, 5200), .10), .92, 0, .05, 150))
    return o


@one('bicho')
def ganido():
    """A whine: pitch and strength of every partial are followed through a recorded one and sung again without the kennel around it."""
    x = _cao(57596); o = []
    for a, b, k in ((4.44, 4.72, .92), (5.0, 5.42, .88), (6.22, 6.66, .9)):
        N, H = 2048, 240; y = np.r_[np.zeros(N // 2), x[sec(a):sec(b)], np.zeros(N)]; w = np.hanning(N); F = np.abs([np.fft.rfft(y[i:i + N] * w, 8192) for i in range(0, len(y) - N, H)]); fr = np.fft.rfftfreq(8192, 1 / SR); m = (fr > 520) & (fr < 1350); f0 = fr[m][F[:, m].argmax(1)]; f0 = np.convolve(np.r_[f0[:1], f0, f0[-1:]], np.ones(3) / 3, 'valid')
        T = len(f0) * H / SR; t = tt(T); tk = np.arange(len(f0)) * H / SR; f = np.interp(t, tk, f0) * k; ph = 2 * np.pi * np.cumsum(f * (1 + .004 * drift(T, 30, -1, 1))) / SR; z = np.zeros(len(t))
        for h in range(1, 8): am = np.array([F[i, np.abs(fr - f0[i] * h) < 60].max() if f0[i] * h < 12000 else 0. for i in range(len(f0))]); fl = np.percentile(F[:, (fr > 3000) & (fr < 6000)], 60); z += np.interp(t, tk, np.maximum(0, am - fl)) * np.sin(ph * h + h * .7)
        z /= np.abs(z).max(); ar = bp(white(T), 2600, .8); z = z + .05 * ar / np.abs(ar).max() * np.abs(z); o.append(fin(wet(z, room(.3, .012, 6000), .12), .72, 0, .05, 260))
    return o


@one('bicho')
def ofego():
    """Panting: short breaths out and in, three a second, through an open mouth."""
    o = []
    for v in range(3):
        x = np.zeros(sec(1.9)); at = .02
        for i in range(10):
            fora = i % 2 == 0; T = rr(.12, .15) if fora else rr(.10, .13); t = tt(T); u = t / T; g = white(T); g = bp(g, rr(820, 980) if fora else rr(1350, 1600), 1.1) + .5 * bp(g, rr(2300, 2700), 1.4) + .22 * bp(g, 5200, 1); g *= np.sin(np.pi * u ** .7) ** 1.4; put(x, g / np.abs(g).max(), at, (1. if fora else .55) * rr(.85, 1.) * min(1, .5 + i * .2) * min(1, (10 - i) * .4)); at += T + rr(.03, .05)
        o.append(fin(x, .5, 0, .08, 200))
    return o


@one('bicho')
def mastiga():
    """A cheese bread in two bites: crust, a wet tongue, and it is gone."""
    o = []
    for v in range(2):
        x = np.zeros(sec(1.5)); at = .03
        for i in range(7):
            T = .09; g = bp(white(T), rr(1700, 2600), .9) * env(np.ones(sec(T)), .002, rr(.012, .022)) * rr(.6, 1.); put(x, g / np.abs(g).max(), at, rr(.5, 1.)); [put(x, env(hp(white(.01), 3000), .0003, .0012), at + rr(0, .05), rr(.2, .5)) for _ in range(5)]
            m = bp(white(.10), rr(520, 700), 2.2) * np.sin(np.pi * tt(.10) / .10) ** 2; put(x, m / np.abs(m).max(), at + .07, .45); at += rr(.15, .20)
        o.append(fin(x, .62, 1.1, .08, 160))
    return o


# ------------------------------------------------------------------ Juvenal and his bicycle
@one('bici')
def campainha():
    """Bicycle bell: a wheel of little hammers rattles inside a steel dome, twice."""
    o = []
    for v in range(2):
        M = [(2210, 1., .42), (2226, .8, .38), (3890, .55, .26), (5870, .5, .17), (5912, .3, .15), (8240, .3, .09), (11100, .16, .05)]; x = np.zeros(sec(1.5)); at = 0.
        for turn in (.0, .37 + .02 * v):
            for i in range(9): a = turn + i / 31 + rr(-.002, .002); g = (1 - abs(i - 3.4) / 7) * rr(.7, 1.1); put(x, modes(.9, [(f * rr(.999, 1.001), q * rr(.6, 1.2), d) for f, q, d in M], .0002), a, g); put(x, env(hp(white(.02), 3000), .0002, .002), a, g * .7)
            put(x, env(bp(white(.12), 1500, 1.2), .01, .03), turn - .0, .25)
        o.append(fin(wet(x, room(.35, .012, 9000), .12), .8, .8, .3, 400))
    return o


@one('bici')
def relincho():
    """Neigh: starts with a squeal, slides down shaking ten times a second and ends in a few low grunts."""
    o = []
    for v, (T, top) in enumerate(((2.05, 1.), (1.65, 1.1), (2.3, .93))):
        t = tt(T); u = t / T; n = len(t); f = np.interp(u, [0, .06, .20, .34, .62, .82, 1], np.array([620, 980, 1380, 1240, 860, 600, 470]) * top); shake = np.interp(u, [0, .22, .36, .8, 1], [.0, .012, .085, .13, .16]); rate = 11.5 + 1.8 * drift(T, 3, -1, 1)
        vib = np.sin(2 * np.pi * np.cumsum(rate) / SR); f = f * (1 + shake * vib + .006 * drift(T, 40, -1, 1)); a = np.interp(u, [0, .05, .2, .6, .86, 1], [0, .8, 1, .85, .5, 0]) * (1 - np.interp(u, [0, .3, .5, 1], [0, .05, .42, .75]) * (.5 - .5 * vib))
        src = pulses(f, .30) + .35 * pulses(f * .5, .22) * np.interp(u, [0, .5, .8, 1], [0, .1, .6, .9]); src += .30 * np.sin(2 * np.pi * np.cumsum(f * 2.63 + 180) / SR) * np.interp(u, [0, .1, .4, .6], [0, 1, .5, 0]); br = white(T) * (.10 + .22 * np.clip(-vib, 0, 1)) * np.interp(u, [0, .3, 1], [.5, .8, 1.4]); src = np.tanh(src * 1.6) + br
        op = np.interp(u, [0, .15, .5, 1], [.7, 1.1, 1., .75]); y = moving(src, [(880 * op, 4, .9), (1560 * op, 5, 1.1), (2700 * op, 6, .85), (3900, 6, .45), (5600, 5, .22)]) + .10 * lp(src, 5200); y *= a
        # the last breaths: chest grunts
        z = np.zeros(sec(T + .75)); put(z, y / np.abs(y).max())
        for i in range(4): k = tt(.13); g = pulses(np.full(len(k), 105. - i * 7), .3) * np.sin(np.pi * k / .13) ** 1.5; g = reson(g, 420, 4) * 2 + reson(g, 980, 5) + .5 * g + .3 * bp(white(.13), 1300, 1) * np.sin(np.pi * k / .13); put(z, g / np.abs(g).max(), T - .08 + i * .145, .42 * .74 ** i)
        o.append(fin(wet(z, room(.5, .02, 6000), .14), .92, 1.2, .1, 90))
    return o


@one('bici')
def bufa():
    """Snort: the lips flap in the stream of air."""
    o = []
    for v in range(3):
        T = rr(.75, 1.0); t = tt(T); u = t / T; rate = np.interp(u, [0, .15, 1], [34, 27, 17]) * rr(.93, 1.07); p = (np.cumsum(rate) / SR) % 1; flap = np.exp(-p * 5.5) * np.interp(u, [0, .1, .5, 1], [.1, 1, .9, .6]); air = white(T); a = np.interp(u, [0, .04, .3, 1], [0, 1, .8, 0]); x = (bp(air, 1500, .8) * 1.6 + hp(air, 3200) * .45 + bp(air, 520, 1) * 2) * (.24 + flap) * a; low = pulses(np.full(len(t), 74.), .4) * flap * a; o.append(fin(x + reson(low, 210, 2.5) * 1.2, .8, 1.3, .08, 60))
    return o


@lap('bici', 64)
def catraca():
    """Freewheel: two pawls clicking over a toothed ring, 24 times a second at normal speed."""
    T = 2.; x = np.zeros(sec(T)); n = 48
    for i in range(n):
        q = i % 2; c = mix(.03, (env(bp(white(.02), 4200 if q else 3500, 1.5), .0002, .0016), 0, 1.4), (modes(.03, [(2900 * rr(.98, 1.02), .8, .004), (5200, .5, .003), (7900, .3, .002)]), 0, .6), (env(bp(white(.02), 1200, 1), .0004, .003), .0006, .5)); s = i / n * T + rr(-.0006, .0006); k = int(s * SR) % len(x); m = len(c); idx = (k + np.arange(m)) % len(x); x[idx] += c * rr(.7, 1.1) * (1 if q else .82)
    return even(x, .55)


@lap('bici', 64)
def corrente():
    """Chain over the sprockets, tyre on the ground, a mudguard that is a little loose."""
    T = 3.; n = sec(T); t = np.arange(n) / SR; links = .5 + .5 * np.sin(2 * np.pi * 22 * t); turn = .5 + .5 * np.sin(2 * np.pi * 1 * t) ** 3; h = S.ring(white(T), lambda y: bp(y, 3100, 1.2)) * links ** 3 * (.5 + .5 * turn); tyre = S.ring(white(T), lambda y: lp(bp(y, 520, .6), 1500)); r = np.zeros(n)
    for i in range(3): c = plate(.08, 640, 6, .014, .7); k = int((i / 3 + .11) * n); idx = (k + np.arange(len(c))) % n; r[idx] += c * rr(.5, 1)
    return even(h * 1.3 + tyre * 1.1 + r * .10, .5)


@one('rua')
def bipe():
    """The scanner of a till: one short, dry beep."""
    n = sec(.16); t = np.arange(n) / SR; return [fin(np.tanh(1.6 * np.sin(2 * np.pi * f * t)) * np.interp(t, [0, .004, .085, .10, .16], [0, 1, 1, 0, 0]), .5, 0, 0, 24) for f in (1975., 1990.)]


def _falas(n, seed):
    """Takes of the open voices, cut out of their packs in public/vozes: the raw material of a crowd."""
    D = os.path.join(ROOT, 'public/vozes'); J = json.load(open(D + '/index.json')); R = np.random.default_rng(seed); L = sorted(q for q in J['l'].values() if J['packs'][q[0]].startswith('c_') and 1300 < q[3] < 6500); R.shuffle(L); o = []
    for p, at, size, _ in L[:n]:
        with open(f"{D}/{J['packs'][p]}", 'rb') as f: f.seek(at); x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=f.read(size), capture_output=True).stdout, np.float32).astype(float); o.append(x / (np.abs(x).max() + 1e-9))
    return o


@lap('mercado', 72)
def tumulto():
    """Forty people talking, laughing and shouting at the same time in a tiled hall: none of them can be understood."""
    T = 9.; R = np.random.default_rng(5); V = _falas(44, 3); x = np.zeros(sec(T + 1.2))
    for i, v in enumerate(V * 2):
        k = float(R.uniform(.86, 1.16)); m = np.interp(np.arange(0, len(v) - 1, k), np.arange(len(v)), v); d = float(R.uniform(.3, 1.)); m = lp(m, 900 + 4200 * d); at = float(R.uniform(0, T + .2)); put(x, m, at, .25 + .75 * d * d)
    y = wet(x, room(1.3, .03, 3200), .55)[:len(x)]; y = hp(peak(y, 900, .8, 3), 160); w = np.sqrt(sg_media(y ** 2, sec(.6))) + 1e-6; return even(np.tanh(loop(y / w * np.median(w), .9) * 1.4), .62)


def sg_media(x, n): c = np.cumsum(np.concatenate([np.zeros(n // 2 + 1), x, np.zeros(n - n // 2)])); return np.maximum(0, (c[n:n + len(x)] - c[:len(x)]) / n)


@one('mercado')
def empurrao():
    """Somebody runs into somebody: cloth, a shoulder, a plastic bag."""
    o = []
    for v in range(4):
        x = np.zeros(sec(.5)); put(x, env(lp(white(.3), 240), .004, .05), 0, 1.5); put(x, env(bp(white(.3), 1500 + 300 * v, .7), .01, .05), .012, .35); [put(x, env(bp(white(.05), rr(3200, 6500), 1.5), .001, rr(.004, .014)), rr(.02, .24), rr(.05, .2)) for _ in range(12)]; o.append(fin(x, .8, .5, .1, 50))
    return o


@one('mercado')
def porta_aco():
    """A rolling steel shutter goes up: the chain, slats that rattle over the drum, the stop at the top."""
    T = 2.9; x = np.zeros(sec(T + .7)); n = 46
    for i in range(n): a = .06 + 2.45 * (i / n) ** .92; put(x, mix(.16, (plate(.15, rr(210, 420), 9, .05, 1.1, .8), 0, .7), (env(bp(white(.1), rr(1800, 3600), .8), .0008, .018), .002, .5)), a, rr(.5, 1.) * (.6 + .4 * i / n))
    put(x, mix(.7, (plate(.6, 118, 8, .22, 1.2, .8), 0, 1.), (env(lp(white(.3), 180), .002, .07), 0, 1.4)), 2.55, 1.5); r = bp(white(T), 520, .6) * np.interp(tt(T), [0, .1, 2.4, 2.6, T], [0, 1, 1, .1, 0]) * .28; put(x, r); return [fin(wet(x, room(.9, .03, 4200), .28), .9, .9, .2, 60)]


@one('mercado')
def jingle():
    """The tune of the supermarket's commercials: brass, a tambourine and five notes one cannot get rid of."""
    B = 60 / 138; T = 24 * B; x = np.zeros(sec(T + 1.4)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def metal(m, d, g=1.): t = tt(d + .12); f = hz(m) * (1 + .0045 * np.sin(2 * np.pi * 5.4 * t) * np.minimum(1, t / .25)); a = np.minimum(1, t / .018) * np.interp(t, [0, d * .8, d + .1], [1, .8, 0]); y = pulses(np.full(len(t), 1.) * f, .24) + .6 * pulses(f * 1.004, .3); return moving(y, [(900 + 2400 * a, 1.2, 1.), (1500, 2, .5)]) * a * g
    M = [(0, 67, .5), (.5, 67, .5), (1, 72, 1), (2, 71, .5), (2.5, 72, .5), (3, 74, 1), (4, 76, 1.5), (5.5, 74, .5), (6, 72, 1.6), (8, 69, .5), (8.5, 69, .5), (9, 74, 1), (10, 72, .5), (10.5, 71, .5), (11, 72, 1), (12, 74, 1.5), (13.5, 71, .5), (14, 67, 1.6), (16, 67, .5), (16.5, 67, .5), (17, 72, 1), (18, 71, .5), (18.5, 72, .5), (19, 74, 1), (20, 76, .5), (20.5, 77, .5), (21, 79, 1), (22, 84, 2.)]
    for a, m, d in M: put(x, metal(m, d * B * .92), a * B, .30); put(x, metal(m - (3 if m % 12 in (4, 7, 11, 0) else 4) if m != 84 else 79, d * B * .92), a * B, .17)
    for i, c in enumerate(((48, 52, 55), (43, 47, 50), (53, 57, 60), (48, 52, 55), (53, 57, 60), (50, 53, 57), (43, 47, 53), (43, 47, 53), (48, 52, 55), (43, 47, 50), (43, 50, 53), (48, 55, 60))):
        b = i * 2 * B; put(x, env(np.sin(2 * np.pi * hz(c[0] - 12) * tt(.5)) + .3 * np.sin(4 * np.pi * hz(c[0] - 12) * tt(.5)), .004, .16), b, .42); put(x, env(np.sin(2 * np.pi * hz(c[2] - 12) * tt(.4)), .004, .12), b + B, .32)
        for k in (.5, 1.5): [put(x, env(pulses(np.full(sec(.16), hz(m + 12) * 1.), .4), .002, .035), b + k * B, .10) for m in c]
    for i in range(48): put(x, env(hp(white(.12), 6500), .001, .05 if i % 4 == 2 else .016), i * B / 2, .20 if i % 2 else .11)
    for i in range(24): put(x, env(np.sin(2 * np.pi * np.cumsum(np.interp(tt(.2), [0, .05, .2], [150, 62, 48])) / SR), .001, .07) if i % 2 == 0 else env(bp(white(.2), 1900, .6), .001, .05), i * B, .5 if i % 2 == 0 else .3)
    put(x, env(hp(white(1.4), 4200), .002, .4), 22 * B, .3); return [fin(wet(x, room(.5, .015, 8000), .14), .86, 1.1, .3, 40)]


# ------------------------------------------------------------------ the emergency clinic
def _tosses(L, v=.8):
    """Coughs and sneezes of people who gave them away: cut out, freed of the hum of their rooms, put into a hall with a stone floor."""
    o = []
    for n, a, b, up in L:
        y = _cao(n, 'upa')[sec(max(0, a - .03)):sec(b + .12)]; k = np.arange(int(len(y) / up)) * up; y = np.interp(k, np.arange(len(y)), y); y = lp(hp(y, 110), 9000); e = np.sqrt(np.convolve(y * y, np.ones(480) / 480, 'same')); y *= np.clip(e / (e.max() * .05), 0, 1) ** .6; o.append(fin(wet(y / np.abs(y).max(), room(.7, .02, 4200), .16), v, 0, .05, 160))
    return o


@one('upa')
def tosse(): return _tosses(((325569, 1.06, 2.02, 1.), (325569, 2.82, 3.14, .97), (399627, .94, 1.86, 1.)))


@one('upa')
def tossinha(): return _tosses(((426271, 1.02, 1.62, 1.), (426271, 1.42, 2.24, 1.04)))


@one('upa')
def espirro(): return _tosses(((156844, 1.34, 1.80, 1.), (156844, 3.32, 3.80, .94), (156844, 5.82, 6.30, 1.03)))


@one('upa')
def senha():
    """The board calls a number: two electronic notes from a small loudspeaker under the ceiling."""
    x = np.zeros(sec(1.25))
    for f, a, T in ((987.8, 0., .30), (784., .30, .62)):
        d = tt(T); y = np.sin(2 * np.pi * f * d) + .32 * np.sin(2 * np.pi * f * 3 * d) + .12 * np.sin(2 * np.pi * f * 5 * d); put(x, y * np.minimum(1, d / .006) * np.minimum(1, (T - d) / .05) * np.exp(-d * 1.6), a, .5)
    return [fin(wet(bp(x, 1300, .5), room(.9, .03, 3000), .24)[:sec(1.6)], .62, 0, .1, 60)]


@one('upa')
def impressora():
    """The ticket machine: a thermal printer moves its paper in small steps, then the blade."""
    o = []
    for v in range(2):
        x = np.zeros(sec(.8)); n = 13
        for i in range(n): t = tt(.022); put(x, bp(white(.022), 2100 + 90 * v, 2.2) * np.sin(2 * np.pi * 410 * t) * np.exp(-t * 90), .02 + i * .026, .8)
        t = tt(.36); put(x, bp(white(.36), 3400, 1.4) * (.5 + .5 * np.sin(2 * np.pi * 38.5 * t)) * np.sin(np.pi * t / .36) ** .4, .015, .22); put(x, env(bp(white(.09), 1500, 1.1), .002, .05), .44, 1.1); put(x, env(hp(white(.05), 4000), .001, .03), .455, .7); o.append(fin(wet(x, room(.6, .02, 5000), .14), .55, 0, .05, 90))
    return o


@one('rua')
def dingdong():
    """Ding, dong: the loudspeakers of a shop before somebody speaks."""
    x = np.zeros(sec(1.9))
    for f, a in ((784., 0.), (622.3, .46)):
        d = tt(1.3); put(x, sum(g * np.sin(2 * np.pi * f * k * d) * np.exp(-d * q) for k, g, q in ((1, 1., 3.4), (2, .28, 5.), (3.01, .12, 8.))) * np.minimum(1, d / .004), a, .5)
    return [fin(wet(bp(x, 900, .35), room(1.1, .02, 2600), .3)[:sec(2.2)], .7, 0, 0, 24)]


@one('rua')
def carrinho():
    """A shopping trolley: wires that rattle, small wheels, one of them squeaks."""
    o = []
    for v in range(3):
        T = 1.0; n = sec(T); t = np.arange(n) / SR; x = bp(white(T), 1900, .8) * (.35 + .65 * np.abs(np.sin(2 * np.pi * rr(8, 11) * t))) * .35 + lp(bp(white(T), 260, .7), 700) * .5
        for i in range(int(rr(16, 24))): k = int(rr(0, .92) * n); c = plate(.09, rr(1700, 4200), 5, .012, .8); m = min(len(c), n - k); x[k:k + m] += c[:m] * rr(.12, .5)
        x += np.sin(2 * np.pi * (rr(2100, 2500) + 160 * np.sin(2 * np.pi * 2.6 * t)) * t) * np.maximum(0, np.sin(2 * np.pi * 1.7 * t + v)) ** 6 * .10; o.append(fin(x * np.interp(t, [0, .03, T - .2, T], [0, 1, .8, 0]), .7, 0, 0, 24))
    return o


@one('tempo')
def raio():
    """Lightning that falls close by: a short tearing hiss, a whip crack made of many snaps, then a boom that breaks up and rolls away."""
    o = []
    for v in range(3):
        T = 4.4; x = np.zeros(sec(T + .5)); h = tt(.10); put(x, bp(white(.10), 5200, 1.1) * (h / .10) ** 2.2, 0, .30); a = .092
        for i in range(int(rr(11, 17))): d = rr(.006, .022); put(x, hp(env(white(d), .0002, d * .22), 700), a + rr(0, 1) ** 1.8 * .20, rr(.35, 1.))
        k = tt(.7); put(x, np.tanh(3.2 * env(bp(white(.7), 1500, .5), .0006, .060)) + .8 * env(lp(white(.7), 420), .002, .16), a, 1.1)
        for i, (t, g) in enumerate(((.05, 1.), (.34, .55), (.62, .42), (1.05, .34), (1.6, .22), (2.2, .14))): d = rr(.9, 1.5); q = tt(d) / d; put(x, (lp(brown(d), 170) / .3 + .35 * bp(white(d), 95, .9)) * np.interp(q, [0, .05, .25, 1], [0, 1, .6, 0]), a + t * rr(.9, 1.12), g * 1.0)
        o.append(fin(wet(x, room(1.6, .04, 3200), .20)[:sec(5.4)], .95, 1.4, 1.6, 24))
    return o


# ------------------------------------------------------------------ big jets and the airport
@lap('ar', 96)
def turbofan():
    """Airliner engine at mid power: fan tone, buzz of the blade tips, roar behind."""
    T = 5.; n = sec(T); t = np.arange(n) / SR; F = lambda f: round(f * T) / T; o = np.zeros(n); wob = 1 + .10 * np.sin(2 * np.pi * F(.6) * t) + .07 * np.sin(2 * np.pi * F(1.4) * t + 1)
    for f, g in ((1180, .5), (1192, .34), (2360, .30), (3540, .16), (4720, .08), (660, .16), (1730, .10)): o += g * np.sin(2 * np.pi * F(f) * t + .5 * np.sin(2 * np.pi * F(2.2) * t + f)) * wob
    for k in range(6, 30): o += .045 / (1 + k * .04) * rr(.4, 1) * np.sin(2 * np.pi * F(74 * k) * t + rr(0, 6))
    roar = S.ring(brown(T), lambda y: lp(y, 420)) * 1.5 + S.ring(pink(T), lambda y: bp(y, 900, .5)) * .8; hiss = S.ring(white(T), lambda y: bp(y, 4200, .7)) * .5; return even(o * .55 + (roar + hiss) * (1 + .12 * (drift(T, 5, -1, 1, True))), .62)


@lap('ar', 80)
def apu():
    """Whistle of the little turbine that feeds a parked airliner."""
    T = 4.; n = sec(T); t = np.arange(n) / SR; F = lambda f: round(f * T) / T; o = sum(g * np.sin(2 * np.pi * F(f) * t + .3 * np.sin(2 * np.pi * F(1.1) * t)) for f, g in ((820, .28), (1640, .18), (3270, .14), (6540, .05))); return even(o + S.ring(pink(T), lambda y: bp(y, 1500, .5)) * 1.1 + S.ring(brown(T), lambda y: lp(y, 260)) * .8, .5)


@one('ar')
def gongo():
    """Four notes before an announcement, in a tall hall."""
    x = np.zeros(sec(3.)); N = lambda m: 440 * 2 ** ((m - 69) / 12)
    for i, m in enumerate((79, 76, 72, 67)): f = N(m); put(x, modes(1.9, [(f, 1, .75), (f * 2.0, .28, .5), (f * 3.01, .16, .3), (f * 4.2, .07, .12)], .004), .02 + i * .34, .8)
    return [fin(lp(wet(x, room(1.7, .05, 4200), .42), 5200), .75, 0, .4, 180)]


# ------------------------------------------------------------------ buildings
def _liquid(T, f0, f1, dens=60, seed=0):
    """Pouring: bubbles that ring higher as the cup fills, over a soft hiss."""
    x = np.zeros(sec(T + .1)); n = int(T * dens)
    for i in range(n): a = T * (i + rr(0, 1)) / n; f = np.interp(a / T, [0, 1], [f0, f1]) * rr(.7, 1.6); k = rr(.012, .04); t = tt(k); put(x, np.sin(2 * np.pi * (f * t + f * 1.6 * t * t / k * .12)) * np.exp(-t / (k * .33)) * np.minimum(1, t / .001), a, rr(.2, 1))
    h = bp(white(T), 3200, .6) * .30 + moving(white(T), [(np.interp(np.linspace(0, 1, sec(T)), [0, 1], [f0 * 1.1, f1 * 1.5]), 7, 1.)]) * 1.1; e = np.interp(np.linspace(0, 1, len(h)), [0, .06, .9, 1], [0, 1, .9, 0]); put(x, h * e, 0, .8); return x


@one('predio')
def elev_ding():
    """Arrival of the lift: two soft bars, the second one lower."""
    x = np.zeros(sec(2.3))
    for a, f in ((0, 1318.5), (.34, 1046.5)): put(x, modes(1.9, [(f, 1, .62), (f * 2.76, .30, .22), (f * 5.40, .12, .08), (f * .5, .10, .3)], .0006), a, 1); put(x, env(bp(white(.02), 2600, 1), .0003, .004), a, .35)
    return [fin(wet(x, room(.5, .014, 7000), .16), .75, 0, .3, 200)]


@one('predio')
def elev_botao():
    return [fin(mix(.30, (env(bp(white(.03), 1900 * k, 1.2), .0003, .004), 0, 1), (modes(.05, [(740 * k, 1, .010), (1900 * k, .5, .006)]), 0, .7), (env(np.sin(2 * np.pi * 1480 * tt(.09)), .003, .05, .02), .012, .30), (env(bp(white(.03), 1300 * k, 1.2), .0003, .003), .085, .4)), .7, 0, .05, 150) for k in (1., 1.08)]


@one('predio')
def elev_porta():
    """Two leaves on rollers: the motor pulls, they run, they meet."""
    o = []
    for v in range(2):
        T = 1.25; t = tt(T); u = t / T; sp = np.sin(np.pi * np.clip(u, 0, 1)) ** .7; f = 62 + 74 * sp; m = (np.sin(2 * np.pi * np.cumsum(f) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(f * 3.02) / SR) + .25 * np.sin(2 * np.pi * np.cumsum(f * 7.1) / SR)) * sp * .30; r = (bp(pink(T), 480, .6) + .5 * bp(white(T), 1900, .7)) * sp * (.7 + .3 * drift(T, 26)); x = mix(T + .35, (m, 0), (r, 0, .9))
        for i in range(7): put(x, env(bp(white(.03), rr(700, 1500), 1.5), .0004, .005), .12 + i * .15 + rr(-.02, .02), rr(.10, .28))
        put(x, modes(.25, [(118, 1, .05), (236, .5, .035), (690, .25, .02)]), T - .06, .9); put(x, env(bp(white(.05), 900, 1), .0004, .012), T - .06, .5); put(x, env(bp(white(.05), 1500, 1), .0004, .006), 0, .4); o.append(fin(wet(x, room(.3, .012, 4500), .14), .62, .6, .1, 45))
    return o


@lap('predio', 64)
def elev_motor():
    """Riding: the hum of the motor far above, the rope and the air in the shaft."""
    T = 5.; t = tt(T); k = lambda f: round(f * T) / T; h = sum(g * np.sin(2 * np.pi * k(f) * t + p) for f, g, p in ((49, .9, 0), (98, 1, 1), (147, .5, 2), (196, .32, .5), (294, .15, 1.4), (392, .07, .3))) * (1 + .10 * np.sin(2 * np.pi * 2 / T * t) + .06 * np.sin(2 * np.pi * 7 / T * t)); a = loop(bp(brown(T + .4), 190, .5) + .35 * bp(pink(T + .4), 900, .5)); x = h * .35 + a * 1.1
    for i in range(10): c = env(bp(white(.06), rr(300, 800), 2), .001, .012) * rr(.15, .5); at = int(i / 10 * len(x)); idx = (at + np.arange(len(c))) % len(x); x[idx] += c
    return even(x, .5)


@lap('predio', 80)
def elev_musica():
    """Um Andar de Cada Vez: the bossa of every lift in São Telmo, from a small loudspeaker in the ceiling. Original."""
    from scipy.signal import resample
    import orquestra as O
    s = O.Musica(94, 8, feel='samba', loop=True, seed=12); C = 'Gmaj9|E7b9|Am9|D13|Bm7|E7b9|Am7 D7b9|G69'.split('|'); s.comp('vio', O.violao, C, 'x..x..x...x..x..|x..x..x..x..x...', centre=58, v=.6, strum=.008); s.bass('bx', O.baixo, C, '1......51.....5<', lo=28, v=.62); s.comp('ep', O.rhodes, C, 'x.........x.....', 0, 64, 4, .38)
    s.line('fl', O.flauta, '-.2 B4.2 D5.2 F#5.4 E5.2 D5.4 | C#5.6 B4.2 G#4.2 F4.6 | -.2 A4.2 C5.2 E5.4 D5.2 B4.4 | C5.3 B4.3 A4.2 E4.8 | -.2 D5.2 F#5.2 A5.4 G5.2 F#5.4 | F5.6 D5.2 B4.2 G#4.6 | A4.3 C5.3 E5.2 Eb5.3 C5.3 A4.2 | B4.10 -.6 |', 0, .62); s.line('rh', O.rhodes, '-.12 D5.2 B4.2 | -.16 | -.12 E5.2 C5.2 | -.8 F#5.2 E5.2 C5.4 | -.16 | -.12 D5.2 F5.2 | -.16 | -.4 D5.2 E5.2 G5.4 B5.4 |', 0, .5)
    s.hit('gz', 'ganza', 'xoxoxoxoxoxoxoxo', range(8), .6, 0); s.hit('aro', 'aro', 'x..x..x...x..x..', range(8), .45, 0); y = np.asarray(s.desk(vio=(-2, 0, .12, 0), bx=(-3, 0, .04, 0), ep=(-9, 0, .2, 0), fl=(-1, 0, .22, .05), rh=(-6, 0, .2, .1), gz=(-12, 0, .05, 0), aro=(-12, 0, .1, 0)).mix(-16, .8)); y = y.mean(0) if y.ndim == 2 else y; y = y[:s.L]; x = resample(y, int(round(len(y) * SR / O.SR))); return even(S.ring(x, lambda q: peak(lp(hp(q, 210), 5200), 1700, .8, 3)), .55)


@one('predio')
def porta_auto():
    """Glass door on a rail."""
    o = []
    for v in range(2): T = .95; t = tt(T); sp = np.sin(np.pi * t / T) ** .8; x = mix(T + .3, (env(bp(white(.03), 2300, 1.5), .0004, .003), 0, .4), ((bp(pink(T), 330, .5) * 1.1 + bp(white(T), 2600, .5) * .32 + hp(white(T), 6000) * .08) * sp, .03), (np.sin(2 * np.pi * np.cumsum(95 + 60 * sp) / SR) * sp, .03, .14), (modes(.2, [(142, 1, .04), (388, .4, .02)]), T - .05, .55)); o.append(fin(wet(x, room(.45, .02, 5000), .16), .55, .4, .1, 60))
    return o


@one('predio')
def porta_casa():
    """Wooden inside door: the handle, a complaint of the hinges."""
    o = []
    for v, (f0, f1) in enumerate(((310, 520), (420, 360), (260, 300))):
        x = np.zeros(sec(1.05)); put(x, env(bp(white(.03), 2100, 1.2), .0004, .004), 0, .8); put(x, modes(.12, [(520, .8, .012), (1240, .6, .008), (2650, .3, .005)]), .008, .8); put(x, env(bp(white(.04), 1200, 1), .0004, .006), .095, .6); T = .62; t = tt(T); f = np.interp(t / T, [0, .3, .7, 1], [f0, f1, (f0 + f1) / 2, f1 * 1.1]) * (1 + .05 * drift(T, 14, -1, 1)); q = pulses(f * .5, .12) * (.4 + .6 * drift(T, 22)); k = moving(q, [(np.full(sec(T), 1150. + 90 * v), 9, 1.), (np.full(sec(T), 2350.), 10, .7), (np.full(sec(T), 3700.), 9, .35)]) * np.sin(np.pi * t / T) ** .6; put(x, k / (np.abs(k).max() + 1e-9), .22, .30); put(x, bp(pink(.6), 300, .6) * np.sin(np.pi * tt(.6) / .6), .2, .5); o.append(fin(wet(x, room(.35, .012, 5000), .14), .55, 0, .1, 90))
    return o


@one('predio')
def campainha_casa():
    """Door bells: ding-dong, an electronic one, and the old buzzer everybody knows."""
    a = np.zeros(sec(2.6))
    for at, f in ((0, 659.3), (.52, 523.3)): put(a, modes(2., [(f, 1, .55), (f * 2.0, .10, .3), (f * 2.756, .30, .25), (f * 5.404, .14, .1)], .0008), at, 1); put(a, modes(.05, [(210, 1, .01), (900, .5, .006)]), at, .5)
    b = np.zeros(sec(1.6))
    for i, f in enumerate((784, 988, 1175, 1568)): t = tt(.5); put(b, (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t) + .12 * np.sin(2 * np.pi * 3 * f * t)) * np.exp(-t / .16) * np.minimum(1, t / .003), i * .15, .8)
    T = .62; t = tt(T); c = bp(np.sign(np.sin(2 * np.pi * 60 * t)) * (.8 + .2 * white(T)), 780, .8) * 2 + bp(np.sign(np.sin(2 * np.pi * 120 * t)), 2100, 1) * .8; c = np.concatenate([c * np.minimum(1, t / .004) * np.minimum(1, (T - t) / .01), np.zeros(sec(.3))]); ir = room(.4, .014, 4200)
    return [fin(lp(wet(a, ir, .2), 4800), .7, 0, .3, 180), fin(lp(wet(b, ir, .2), 5200), .6, 0, .2, 250), fin(lp(wet(c, ir, .22), 3600), .5, .4, .1, 180)]


@one('predio')
def cafe():
    """A small coffee: from the flask into the cup, a clink, a sip."""
    p = _liquid(1.05, 520, 1050, 70); x = np.zeros(sec(2.6)); put(x, p / np.abs(p).max(), .05, .7); put(x, modes(.25, [(2480, 1, .05), (4130, .6, .035), (6720, .35, .02)]), 1.32, .5); T = .42; t = tt(T); s_ = (bp(white(T), 2600, .8) + .7 * bp(white(T), 5200, .7)) * np.interp(t / T, [0, .15, .75, 1], [0, .6, 1, 0]) * (.55 + .45 * np.sin(2 * np.pi * 31 * t) ** 2); put(x, s_ / np.abs(s_).max(), 1.62, .55); g = env(np.sin(2 * np.pi * np.cumsum(np.interp(tt(.12) / .12, [0, 1], [210, 120])) / SR), .01, .04); put(x, g, 2.16, .5); return [fin(wet(x, room(.3, .01, 6000), .1), .65, 0, .15, 80)]


@one('predio')
def agua_copo():
    p = _liquid(1.25, 420, 1150, 55); x = np.zeros(sec(2.7)); put(x, p / np.abs(p).max(), 0, .75)
    for i in range(3): g = env(np.sin(2 * np.pi * np.cumsum(np.interp(tt(.13) / .13, [0, .4, 1], [170, 240, 120])) / SR), .012, .045); put(x, g, 1.5 + i * .33, .55); put(x, env(bp(white(.05), 1500, 1), .002, .01), 1.5 + i * .33, .2)
    return [fin(wet(x, room(.3, .01, 6000), .1), .62, 0, .15, 80)]


# ------------------------------------------------------------------ cold drinks
@one('bebida')
def lata_abre():
    """A can: the tab clicks, the lid gives way with a hiss, the tab folds back, the soda crackles."""
    o = []
    for v in range(2):
        T = 1.7; x = np.zeros(sec(T)); put(x, modes(.12, [(3150 + 120 * v, 1, .018), (5230, .6, .012), (7900, .35, .008)], .0002), .01, .5); at = .075 + .02 * v
        put(x, modes(.22, [(1420, 1, .03), (2380 + 90 * v, .9, .024), (4100, .5, .015)], .0002), at, .9); put(x, env(hp(white(.05), 1800), .0004, .008), at, 1.5); h = white(.5); t = tt(.5); put(x, moving(h, [(np.interp(t, [0, .1, .5], [6400, 4300, 3100]), 1.3, 1.)]) * np.exp(-t / .085) * 2.2 + hp(h, 6500) * np.exp(-t / .05) * .8, at + .002, .9)
        put(x, modes(.18, [(1760, 1, .028), (2920, .7, .02), (5100, .3, .01)], .0002), at + .19, .55)
        for i in range(150): d = rr(0, 1) ** 1.7 * 1.25; k = rr(.0012, .006); f = rr(3600, 10500); q = tt(k * 4); put(x, np.sin(2 * np.pi * f * q) * np.exp(-q / k), at + .1 + d, rr(.02, .12) * (1 - d / 1.4))
        put(x, hp(white(1.2), 5200) * np.exp(-tt(1.2) / .4), at + .1, .07); o.append(fin(wet(x, room(.25, .008, 9000), .08), .7, .5, .2, 180))
    return o


@one('bebida')
def canudo_fura():
    """The straw goes through the foil of a sealed cup: a pop, the foil creases, the straw rubs on its way down."""
    o = []
    for v in range(2):
        T = .95; x = np.zeros(sec(T)); put(x, sweep(.12, 520 - 40 * v, 170, 45, .022), .02, .9); put(x, env(bp(white(.05), 2100, .8), .0004, .006), .02, 1.3); put(x, modes(.1, [(640, 1, .016), (1480, .5, .01)], .0003), .021, .5)
        for i in range(16): put(x, env(hp(white(.02), rr(2600, 5200)), .0003, rr(.0015, .004)), .035 + rr(0, .24), rr(.12, .5))
        t = tt(.17); put(x, moving(white(.17), [(np.interp(t, [0, .17], [820, 1650 + 150 * v]), 9, 1.)]) * np.sin(np.pi * t / .17) ** .8 * (1 + .5 * np.sin(2 * np.pi * 74 * t)), .20, .9)
        for i in range(4): k = tt(.05); f = rr(420, 900); put(x, np.sin(2 * np.pi * (f * k + f * 3.2 * k * k)) * np.exp(-k / .012), .38 + i * .07 + rr(0, .03), rr(.12, .3))
        o.append(fin(wet(x, room(.2, .007, 9000), .07), .6, .4, .1, 110))
    return o


@one('bebida')
def gole():
    """Drinking: a draught through the lips, then three swallows and a small breath out."""
    o = []
    for v in range(2):
        T = 2.1; x = np.zeros(sec(T)); t = tt(.5); put(x, moving(white(.5), [(np.interp(t, [0, .2, .5], [1500, 2500, 1900]), 4, 1.), (np.interp(t, [0, .5], [760, 980]), 6, .8)]) * np.interp(t, [0, .08, .4, .5], [0, 1, .8, 0]) * (1 + .4 * np.sin(2 * np.pi * (31 + 3 * v) * t)), 0, .28)
        for i in range(3): n = .13 + .01 * i; g = env(np.sin(2 * np.pi * np.cumsum(np.interp(tt(n) / n, [0, .4, 1], [165 + 8 * v, 245, 118])) / SR), .012, .045); put(x, g, .46 + i * .37, .62); put(x, env(bp(white(.05), 1500, 1), .002, .009), .46 + i * .37, .22)
        t = tt(.42); put(x, bp(white(.42), 1100, .7) * np.sin(np.pi * t / .42) ** 1.4, 1.62, .10); o.append(fin(wet(x, room(.2, .008, 6000), .06), .5, 0, .15, 80))
    return o


# ------------------------------------------------------------------ the logbook
@one('caderno', 72)
def papel():
    """A page of a notebook: the fingers drag it, the sheet bends and crackles, and it lands on the others."""
    o = []
    for v in range(3):
        T = rr(.62, .78); x = np.zeros(sec(T + .25)); u = tt(T) / T; a = np.interp(u, [0, .12, .45, .62, .8, 1], [.05, .5, .8, 1, .35, 0]) * (1 + .5 * drift(T, 26, -1, 1))
        put(x, (.55 * bp(white(T), 3600, .6) + .35 * hp(white(T), 6200) + .25 * bp(white(T), 1300, .8)) * a, 0, .35)
        for i in range(90): put(x, env(bp(white(.012), rr(1800, 6800), rr(1.2, 3)), .0001, rr(.0006, .0026)), T * rr(.04, .82), 1.2 * rr(.1, 1) ** 2.4)   # the fibres give one by one
        k = tt(.16); put(x, lp(white(.16), 520) * np.exp(-k / .03) * np.minimum(1, k / .004), T * .80, 1.1); put(x, bp(white(.07), 2600, 1) * np.exp(-tt(.07) / .012), T * .81, .5)
        o.append(fin(wet(x, room(.22, .008, 8000), .08), .5, 0, .15, 140))
    return o


# ------------------------------------------------------------------ the audience
@one('plateia', 72)
def aplauso():
    """An audience in a theatre: seventy pairs of hands, each at its own pace and distance, a few whistles, the hall around them."""
    o = []
    for v in range(2):
        T = 7.4; x = np.zeros(sec(T)); fim = T - 1.3
        for i in range(70):
            d = rr(0, 1) ** .6; r = rr(3.1, 4.7); f = rr(820, 2500); q = rr(.0016, .0044); a = rr(0, .7) + .25 * (i % 5 == 0); out = fim - rr(0, 2.6) * (i % 3 != 0); g = (1 - .72 * d) * rr(.6, 1)
            while a < out:
                n = env(bp(white(.03), f * rr(.92, 1.09), rr(.7, 1.3)), .0002, q * rr(.7, 1.4)) + .5 * env(hp(white(.03), 3200), .0002, .0012); put(x, lp(n, 9000 - 5200 * d) * g, a, rr(.7, 1.15) * min(1, .45 + a)); a += rr(.9, 1.1) / r
        for i in range(3): t = tt(.62); w = np.sin(2 * np.pi * np.cumsum(np.interp(t / .62, [0, .25, .6, 1], np.array([1750, 2650, 2300, 1500]) * rr(.9, 1.1))) / SR) * np.sin(np.pi * t / .62) ** .7 + .2 * bp(white(.62), 2400, 3) * np.sin(np.pi * t / .62); put(x, w, 1.3 + 1.5 * i + rr(0, .5), .16)
        o.append(fin(wet(x, room(1.3, .02, 6500), .32), .55, 0, 1.2, 160))
    return o


@lap('predio', 56)
def interno():
    """Quiet of a room in the city: air conditioning somewhere, the street behind the panes."""
    T = 6.; t = tt(T); k = lambda f: round(f * T) / T; x = loop(bp(brown(T + .4), 120, .5) * 1.2 + bp(pink(T + .4), 420, .5) * .35 + hp(white(T + .4), 5000) * .012); x += .10 * np.sin(2 * np.pi * k(120) * t) + .05 * np.sin(2 * np.pi * k(180) * t + 1); return even(x, .45)


@lap('predio', 64)
def escritorio():
    """Office: keyboards near and far, a mouse, a phone that nobody answers."""
    T = 9.; x = np.zeros(sec(T)); L = len(x)
    def add(c, at, g): idx = (int(at * SR) + np.arange(len(c))) % L; x[idx] += c * g
    for who, (g, f) in enumerate(((1., 1.), (.5, 1.12), (.3, .9), (.22, 1.05))):
        at = rr(0, 1.5)
        while at < T:
            for _ in range(int(rr(3, 14))): c = mix(.05, (env(bp(white(.03), 2600 * f * rr(.8, 1.2), 1), .0003, .0035), 0, 1), (modes(.04, [(410 * f * rr(.9, 1.1), 1, .008), (980 * f, .5, .005)]), .001, .6)); add(c, at % T, g * rr(.45, 1)); at += rr(.07, .19)
            at += rr(.5, 2.2)
    for i in range(2): p = np.sin(2 * np.pi * 1420 * tt(.5)) * (np.sin(2 * np.pi * 21 * tt(.5)) > 0) * .5; add(lp(fade(p, .01, .05), 2600), 4.2 + i * 1.1, .10)
    y = S.ring(x, lambda q: q + .35 * lp(np.roll(q, sec(.021)), 2400) + .25 * lp(np.roll(q, sec(.047)), 1700)); return even(y, .28)


# ------------------------------------------------------------------ export
# ------------------------------------------------------------------ deliveries
def _box(big=1., seed=0):
    """Cardboard hitting the ground: a dull drum, the flaps, whatever is loose inside."""
    f = 118 / big; x = np.zeros(sec(.7)); put(x, modes(.22, [(f, 1, .030 * big), (f * 1.9, .55, .020), (f * 3.4, .25, .012)], .0012), 0, 1); put(x, env(lp(bp(white(.09), 900, .6), 2600), .0008, .012), 0, .9); put(x, env(bp(white(.12), 2400, .7), .002, .02), .012, .22)
    for k in range(3): put(x, env(bp(white(.03), rr(700, 1500), 1.5), .0006, .006), rr(.05, .22), rr(.08, .22)); put(x, modes(.05, [(rr(300, 520), 1, .010)]), rr(.05, .25), rr(.08, .2))
    return x


@one('entrega')
def pacote(): return [fin(wet(_box(rr(.85, 1.2)), room(.3, .012, 4200), .12), .8, 0, .1, 60) for _ in range(4)]


@one('entrega')
def pacote_quebra():
    """The same with something inside that used to be whole."""
    o = []
    for v in range(3):
        x = np.zeros(sec(1.25)); put(x, _box(1.15), 0, .9)
        for k in range(16 + 5 * v): f = rr(2300, 7600); at = .008 + abs(np.random.default_rng(90 + v * 31 + k).normal(0, .11)); put(x, modes(.24, [(f, 1, rr(.012, .05)), (f * 1.53, .5, .015), (f * 2.31, .25, .008)]), min(.85, at), rr(.05, .26))
        put(x, env(hp(white(.25), 5200), .001, .035), .006, .30); put(x, env(lp(hp(white(.4), 3000), 9000), .01, .10), .16, .07); o.append(fin(lp(wet(x, room(.3, .012, 6000), .14), 9500), .85, 0, .1, 60))
    return o


@one('entrega')
def pacote_abre():
    """Tape torn off, flaps pulled open."""
    T = .62; t = tt(T); g = np.interp(t / T, [0, .06, .5, 1], [0, 1, .7, .9]); r = bp(white(T), 3100, .8) * (.35 + .65 * (np.sin(2 * np.pi * np.cumsum(np.interp(t / T, [0, 1], [70, 150])) / SR) > .2)) + hp(white(T), 6200) * .4; x = np.zeros(sec(1.25)); put(x, r * g / np.abs(r).max(), 0, .8); put(x, _box(.8) * .7, .70, .6); put(x, env(bp(white(.2), 1300, .7), .02, .05), .66, .5); return [fin(wet(x, room(.3, .012, 6500), .1), .6, 0, .1, 90)]


@one('entrega')
def bate_porta():
    """Fist and foot on a door that stays shut."""
    o = []
    for v, n in enumerate((3, 4, 5)):
        x = np.zeros(sec(.32 * n + .5)); m = [(88, 1, .055), (171, .7, .04), (263, .5, .03), (412, .35, .02), (655, .2, .012)] if v < 2 else [(131, 1, .11), (287, .8, .09), (498, .6, .07), (921, .4, .05), (1610, .25, .03)]
        for k in range(n): at = k * rr(.17, .23) if v != 1 else k * .15; put(x, modes(.4, [(f * rr(.985, 1.015), a, d) for f, a, d in m], .0014), at, rr(.75, 1)); put(x, env(lp(bp(white(.05), 700, .6), 2200), .0006, .009), at, .7); put(x, modes(.06, [(rr(1700, 2300), 1, .008)]), at + .02, .12)
        o.append(fin(wet(x, room(.5, .02, 4000), .2), .85, 0, .1, 45))
    return o


@one('entrega')
def arremesso():
    """An arm, a sleeve and a parcel leaving in a hurry."""
    o = []
    for v in range(3): T = .34; t = tt(T); f = np.interp(t / T, [0, .55, 1], [420, 1500 + 200 * v, 700]); w = bp(white(T), 900, .5) * np.sin(np.pi * t / T) ** 2; k = moving(pink(T), [(f, 3., 1.)]) * np.sin(np.pi * t / T) ** 2; o.append(fin(w * .35 / (np.abs(w).max() + 1e-9) + k * .8 / (np.abs(k).max() + 1e-9), .5, 0, .05, 160))
    return o


@one('entrega')
def foto_clique():
    """The pretend shutter of a telephone."""
    x = np.zeros(sec(.32)); put(x, env(bp(white(.02), 3400, 1.2), .0003, .003), 0, 1); put(x, modes(.05, [(1900, 1, .006), (4200, .6, .004)]), .001, .5); put(x, env(bp(white(.03), 2300, 1), .001, .006), .085, .8); put(x, env(hp(white(.05), 5200), .004, .012), .03, .25); return [fin(x, .5, 0, .05, 500)]


# ------------------------------------------------------------------ the lights go out
def _arco(T, busy=1., seed=0):
    """An electric arc: it strikes a hundred and twenty times a second, unevenly, and spits."""
    t = tt(T); n = len(t); x = np.zeros(n); at = 0.
    while at < T:
        if drift(T, 9)[min(n - 1, int(at * SR))] > .75 - .55 * busy: put(x, env(hp(white(.012), rr(1500, 5200)), .0001, rr(.0006, .0035)), at, rr(.25, 1.) * busy)
        at += rr(.5, 1.3) / 120
    return x + .30 * np.tanh(3 * np.sin(2 * np.pi * 120 * t)) * bp(white(T), 2600, .6) * drift(T, 22) ** 2


@one('elen', 96)
def trafo():
    """The transformer on the pole gives up: a crack, a bang that rolls down the street, the hum that sinks, a rain of sparks."""
    o = []
    for v, (f0, tail) in enumerate(((74, 1.), (62, 1.25))):
        T = 3.6; t = tt(T); x = np.zeros(sec(T)); put(x, env(hp(white(.05), 1800), .00005, .004), 0, 2.2); put(x, env(white(.5), .0003, .035), .002, 1.6); b = np.sin(2 * np.pi * np.cumsum(f0 * (.55 + .9 * np.exp(-tt(.9) / .05))) / SR) * np.exp(-tt(.9) / .16); put(x, np.tanh(b * 2.6), .001, 1.5); put(x, env(lp(brown(1.6), 420), .002, .32 * tail), .004, 5.5)
        put(x, modes(.9, [(212, 1, .16), (347, .7, .12), (529, .5, .09), (861, .35, .06), (1410, .2, .04)]), .002, .55); z = _arco(1.5, .95); put(x, z * np.exp(-tt(1.5) / .42), .05, .85); put(x, _arco(.5, .7) * np.exp(-tt(.5) / .12), 1.35 + .25 * v, .4)
        f = np.interp(t, [0, .1, .9, T], [120, 118, 62, 30]); h = sum(g * np.sin(k * 2 * np.pi * np.cumsum(f) / SR) for k, g in ((1, 1), (2, .8), (3, .45), (5, .3), (8, .12))) * np.interp(t, [0, .05, .5, 1.1, T], [0, .30, .22, 0, 0]); x += h
        o.append(fin(np.tanh(wet(x, room(1.3, .045, 3800), .26) * 1.3), .98, 0, .6, 28))
    return o


@one('elen')
def faisca():
    """A short circuit on the pole: short, dry, bright."""
    o = []
    for v in range(4): T = rr(.16, .42); x = np.zeros(sec(T + .25)); put(x, _arco(T, 1.) * np.interp(tt(T) / T, [0, .06, .6, 1], [0, 1, .7, 0]), 0, 1); put(x, env(bp(white(.05), 1900, .8), .0001, .006), 0, 1.3); put(x, env(lp(white(.1), 500), .0004, .02), 0, 1.); o.append(fin(wet(x, room(.35, .02, 7000), .12), .85, 0, .1, 110))
    return o


def _boca(f, T, vog, sopro=.12):
    """One throat holding a vowel that moves: formants of ê, a, i, o."""
    V = dict(e=((390, 6, 1.), (2050, 9, .55), (2600, 9, .4), (3500, 8, .22)), E=((530, 6, 1.), (1840, 9, .6), (2550, 9, .4), (3500, 8, .22)), a=((760, 6, 1.), (1260, 8, .7), (2500, 9, .3), (3400, 8, .18)), o=((440, 6, 1.), (860, 7, .7), (2400, 9, .12), (3300, 8, .08)))
    n = sec(T); u = np.linspace(0, 1, n); src = pulses(f, .22) + sopro * white(T)[:n]; P = [V[k] for _, k in vog]; at = [a for a, _ in vog]; return moving(src, [(np.interp(u, at, [p[i][0] for p in P]), P[0][i][1], np.interp(u, at, [p[i][2] for p in P])) for i in range(4)])


@one('elen', 96)
def aeee():
    """The whole street when the light comes back: "aêêê!", whistles, clapping, a pan being hit out of a window."""
    o = []
    for v in range(2):
        T = 3.6; x = np.zeros(sec(T + .6))
        for i in range(26):
            d = rr(1.1, 2.3); s0 = abs(rr(-.05, .55)); mul = rr(0, 1) < .5; b = rr(205, 330) if mul else rr(118, 190); u = tt(d) / d; f = b * np.interp(u, [0, .12, .35, .8, 1], [.82, 1.18, 1.32, 1.22, .86]) * (1 + .012 * drift(d, 7, -1, 1)); w = 1.14 if mul else 1.
            y = _boca(f, d, ((0, 'a'), (.13, 'E'), (.3, 'e'), (1, 'e'))); y = np.tanh(y / (np.abs(y).max() + 1e-9) * 1.6) * np.interp(u, [0, .05, .3, .75, 1], [0, .8, 1, .7, 0]); put(x, y, s0, rr(.12, .42)); del w
        for i in range(3): d = rr(.5, .9); u = tt(d) / d; f = np.interp(u, [0, .25, .5, .8, 1], [1900, 2500, 1750, 2700, 2300]) * rr(.95, 1.05); put(x, (np.sin(2 * np.pi * np.cumsum(f) / SR) + .06 * bp(white(d), 2400, 2)) * np.sin(np.pi * u) ** .5, rr(.3, 1.6), rr(.06, .13))
        for i in range(120): a = rr(.35, 3.1); put(x, env(bp(white(.03), rr(900, 1900), 1.2), .0004, .006), a, rr(.05, .20) * np.interp(a, [.35, .8, 2.4, 3.1], [.4, 1, .8, .2]))
        for i in range(9): put(x, modes(.35, [(1130, 1, .06), (2780, .6, .05), (4210, .4, .03), (6300, .2, .02)], .0003), .7 + i * .19 + rr(-.02, .02), rr(.05, .12))
        o.append(fin(wet(x, room(.9, .03, 5200), .24), .9, 0, .5, 110))
    return o


@one('plateia', 96)
def torcida_gol():
    """A stadium when the ball goes in: a wall of voices that opens on a long "gôôôl", drums, a horn or two, clapping, and the echo of the concrete."""
    o = []
    for v in range(2):
        T = 6.2; x = np.zeros(sec(T + .8)); u = tt(T) / T; roar = sum(bp(white(T), f, q) * g for f, q, g in ((480, 1.1, 1.), (820, 1.3, .8), (1450, 1.6, .35), (2500, 1.5, .13))); put(x, roar / np.abs(roar).max() * np.interp(u, [0, .03, .10, .45, .8, 1], [0, .55, 1., .8, .4, 0]) * (1 + .12 * drift(T, 5, -1, 1)), 0, 1.0)
        for i in range(44):
            d = rr(2.2, 4.6); s0 = abs(rr(-.05, .5)); mul = rr(0, 1) < .3; b = rr(210, 320) if mul else rr(125, 215); w = tt(d) / d; f = b * np.interp(w, [0, .08, .3, .8, 1], [.8, 1.16, 1.24, 1.15, .85]) * (1 + .014 * drift(d, 6, -1, 1)); y = _boca(f, d, ((0, 'o'), (.2, 'o'), (.9, 'o'), (1, 'a')), .2); y = np.tanh(y / (np.abs(y).max() + 1e-9) * 1.8) * np.interp(w, [0, .04, .2, .7, 1], [0, .8, 1, .7, 0]); put(x, y, s0, rr(.05, .17))
        for i in range(22): put(x, modes(.4, [(88 * rr(.97, 1.03), 1, .11), (176, .4, .06), (310, .2, .03)], .001), .9 + i * .21 + rr(-.015, .015), .34 if i % 4 else .5)
        for i in range(2): d = rr(.8, 1.3); k = tt(d) / d; f = np.interp(k, [0, .1, .9, 1], [.94, 1, 1, .96]) * (311 if i else 370); put(x, np.tanh(3 * pulses(f, .3)) * np.interp(k, [0, .05, .9, 1], [0, 1, .9, 0]), rr(1.2, 3.4), .05)
        for i in range(260): a = rr(.5, 5.4); put(x, env(bp(white(.03), rr(900, 2100), 1.2), .0004, .006), a, rr(.03, .12) * np.interp(a, [.5, 1.2, 4, 5.4], [.3, 1, .7, .15]))
        o.append(fin(wet(x, room(1.7, .05, 3800), .30), .95, 0, .9, 70))
    return o


@one('plateia')
def apito_juiz():
    """The referee's whistle: a little ball that shakes the tone thirty times a second."""
    T = 1.05; k = tt(T); u = k / T; pea = .5 + .5 * np.sin(2 * np.pi * np.cumsum(31 + 3 * drift(T, 4, -1, 1)) / SR); f = 2780 * np.interp(u, [0, .04, .95, 1], [.9, 1, 1, .93]) * (1 + .012 * pea); y = (np.sin(2 * np.pi * np.cumsum(f) / SR) + .35 * np.sin(2 * np.pi * np.cumsum(f * 1.19) / SR) + .10 * bp(white(T), 3000, 1.5)) * (.35 + .65 * pea) * np.interp(u, [0, .03, .9, 1], [0, 1, .9, 0]); return [fin(wet(y, room(.8, .02, 6000), .15), .7, .4, .2, 700)]


@lap('elen', 64)
def fone_espera():
    """Hold music: Beethoven's little letter to Elise (1810), as every switchboard plays it, one thin voice down a telephone wire."""
    T8 = .17; N = 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4 A4 - C4 E4 A4 B4 B4 - E4 G#4 B4 C5 C5 - E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4 A4 - C4 E4 A4 B4 B4 - E4 C5 B4 A4 A4 A4 - B4 C5 D5 E5 E5 E5 G4 F5 E5 D5 D5 D5 F4 E5 D5 C5 C5 C5 E4 D5 C5 B4 B4 - E4 E5 - E5 E5 - D#5 E5 - D#5'.split(); K = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11); n = len(N); L = sec(n * T8); x = np.zeros(L + sec(1))
    m = lambda q: 440 * 2 ** ((K[q[0]] + ('#' in q) + 12 * (int(q[-1]) - 4) - 9) / 12); i = 0
    while i < n:
        j = i + 1
        if N[i] == '-': i = j; continue
        while j < n and N[j] == N[i] and N[i] in ('A4', 'B4', 'C5', 'D5', 'E5') and j - i < 3 and N[i] != 'E5': j += 1
        d = (j - i) * T8; t = tt(d + .25); f = m(N[i]) * (1 + .0025 * np.sin(2 * np.pi * 5.5 * t)); p = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(p) + .42 * np.sin(2 * p) + .30 * np.sin(3 * p) + .12 * np.sin(5 * p)) * np.minimum(1, t / .006) * np.exp(-t / .55) * np.interp(t, [0, d, d + .06, d + .25], [1, .9, .15, 0]); put(x, y, i * T8, .8); i = j
    y = x[:L].copy(); y[:sec(1)] += x[L:L + sec(1)]; y = np.tanh(peak(lp(hp(np.concatenate([y, y, y]), 420), 2900), 1500, .8, 4) * 1.5)[L:2 * L]; w = .012 * bp(np.concatenate([white(n * T8)] * 2)[:L], 1600, .6); return even(y + w, .5)


@lap('elen', 56)
def velame():
    """Under the canopy: cloth that trembles, thin lines that whistle."""
    T = 5.; n = sec(T); t = tt(T); f = np.interp(t, np.linspace(0, T, 11), [11, 13, 10, 12, 14, 11, 9, 12, 13, 10, 11]); ph = 2 * np.pi * np.cumsum(f) / SR; k = np.round(ph[-1] / (2 * np.pi)); ph *= k * 2 * np.pi / ph[-1]; am = (.35 + .65 * np.abs(np.sin(ph / 2)) ** 3) * (.6 + .4 * np.sin(2 * np.pi * 3 / T * t + 1)); a = loop(bp(pink(T + .4), 520, .6) + .5 * bp(white(T + .4), 1500, .7))[:n] * am; w = loop(bp(white(T + .4), 2350, 14) + .6 * bp(white(T + .4), 3120, 18))[:n] * (.5 + .5 * np.sin(2 * np.pi * 2 / T * t)); return even(a * 1.4 + w * .9, .5)


# ------------------------------------------------------------------ weapons
def _corta(x, db=-50): """Drops the end nobody can hear."""; e = np.convolve(np.abs(x), np.ones(480) / 480, 'same'); i = np.nonzero(e > e.max() * 10 ** (db / 20))[0]; return fade(x[:min(len(x), i[-1] + sec(.05))], .0005, .08)
def _tiro(T, onda, ar, estalo=0., grave=62., peso=1., brilho=9000, rua=.34, ferro=.05, em=.055, eco=(.105, .19)):
    """A gunshot: the crack of the bullet, the pressure wave with its reflection from the ground, burning gas, the thump in the chest, the action of the gun and the street that answers."""
    t = tt(T); x = np.zeros(len(t)); k = tt(onda * 7 / 1000); w = (1 - k / (onda / 1000)) * np.exp(-1.7 * k / (onda / 1000)); base = .0011 if estalo else 0.
    if estalo: c = tt(.0009); put(x, (1 - 2 * c / .0009) * np.hanning(len(c) * 2)[len(c) // 2:len(c) // 2 + len(c)], 0, estalo * 1.3); put(x, env(hp(white(.02), 3800), .00005, .0016), 0, estalo * 1.5)
    put(x, w, base, 1.6 * peso); put(x, lp(w, 3200), base + rr(.0045, .0075), .8 * peso); g = white(.5); put(x, env(lp(g, brilho), .0002, ar * .35), base, 1.7); put(x, env(bp(g, 1500, .5), .0004, ar), base, 1.9); put(x, env(lp(brown(.6), 420), .0008, ar * 2.4), base, 1.3 * peso)
    put(x, sweep(.4, grave * 2.6, grave, 38, .055 * peso), base, .95 * peso)
    if ferro: put(x, modes(.12, [(rr(2300, 2500), 1, .012), (3870, .7, .009), (6120, .5, .006), (1180, .5, .016)], .0003), em, ferro * 3); put(x, env(hp(white(.03), 2600), .0004, .005), em + rr(.018, .03), ferro * 2.4)
    y = sat(x, 2.6); s = np.zeros(len(y)); [put(s, lp(y, 2400 - 500 * i), at * rr(.95, 1.05), .17 * .62 ** i) for i, at in enumerate(eco)]; z = y + s; return _corta(fin(wet(z, room(1.15, .07, 3400, 11, 90), rua), .95, 1.35, .25, 34))
@one('armas', 96)
def pistola(): return [_tiro(1.25, .62, .021, grave=74, brilho=9800, peso=.85) for _ in range(4)]
@one('armas', 96)
def revolver(): return [_tiro(1.45, .95, .034, .35, 58, 1.15, 8200, .38, .02, .12) for _ in range(3)]
@one('armas', 96)
def smg(): return [_tiro(.85, .5, .015, grave=88, brilho=8800, peso=.7, rua=.24, ferro=.09, em=.038, eco=(.09,)) for _ in range(5)]
@one('armas', 96)
def fuzil(): return [_tiro(1.4, .85, .028, .95, 66, 1.05, 11500, .4, .06, .05) for _ in range(4)]
@one('armas', 96)
def longa(): return [_tiro(2.3, 1.25, .046, 1.25, 48, 1.4, 12500, .55, .03, .3, (.14, .27, .46)) for _ in range(2)]
@one('armas', 96)
def escopeta(): return [_tiro(1.6, 1.5, .06, 0, 44, 1.5, 6200, .42, .02, .1) for _ in range(3)]
def _click(f=2200, d=.008, n=.6): x = np.zeros(sec(.09)); put(x, modes(.08, [(f * rr(.97, 1.03), 1, d), (f * 1.73, .6, d * .7), (f * 2.61, .35, d * .5), (f * .46, .4, d * 1.6)], .0002)); put(x, env(hp(white(.03), 2200), .0002, .004), 0, n); return x
@one('armas')
def recarga():
    """Magazine out, magazine in with the heel of the hand, slide back and home."""
    o = []
    for v in range(3): x = np.zeros(sec(1.35)); put(x, _click(1700), 0, .6); put(x, env(bp(white(.16), 2300, 1.1), .03, .04), .03, .45); put(x, env(bp(white(.13), 1700, 1), .04, .02), .43, .4); put(x, _click(1150, .014, 1.2), .55 + .02 * v, 1.1); put(x, env(lp(white(.05), 700), .0005, .012), .55 + .02 * v, 1.3); put(x, env(bp(white(.1), 2900, 1.3), .03, .02), .84, .55); put(x, _click(2500, .009), .9, .7); put(x, _click(1900, .013, 1.4), 1.0 + .015 * v, 1.25); o.append(fin(wet(x, room(.28, .011, 6000), .1), .75, .8, .1, 110))
    return o
@one('armas')
def recarga12():
    """Three shells pushed into the tube and the pump."""
    o = []
    for v in range(2):
        x = np.zeros(sec(1.9))
        for i in range(3): a = .02 + i * .36 + rr(-.02, .02); put(x, env(bp(white(.1), 1500, .9), .03, .02), a, .5); put(x, _click(1350, .011, 1.), a + .09, .85); put(x, env(lp(white(.04), 900), .0005, .009), a + .09, .7)
        for a, f in ((1.24, 900), (1.42, 1250)): put(x, env(bp(white(.09), 1200, .7), .02, .03), a - .05, .8); put(x, _click(f, .018, 1.6), a, 1.3); put(x, env(lp(white(.06), 520), .0006, .016), a, 1.4)
        o.append(fin(wet(x, room(.3, .012, 5600), .12), .8, 1., .1, 80))
    return o
@one('armas')
def tambor():
    """Revolver: the cylinder swings out, brass falls, six rounds, a spin and the latch."""
    x = np.zeros(sec(2.2)); put(x, _click(1500, .012), 0, .8)
    for i in range(6): put(x, modes(.35, [(rr(3300, 5200), 1, .07), (rr(6000, 8200), .7, .05), (rr(9000, 11500), .4, .03)], .0002), .22 + i * .035 + rr(0, .02), .3); put(x, _click(2100, .006, .5), .72 + i * .12 + rr(-.015, .015), .45)
    for i in range(13): put(x, _click(2900, .004, .3), 1.55 + .30 * (i / 13) ** 1.35, .3)
    put(x, _click(1250, .016, 1.3), 1.98, 1.2); return [fin(wet(x, room(.3, .012, 6000), .1), .75, .8, .1, 110)]
@one('armas')
def quica():
    """A small heavy thing hits the ground."""
    o = []
    for v in range(4): x = np.zeros(sec(.4)); f = rr(1350, 1700); put(x, modes(.3, [(f, 1, .035), (f * 1.58, .7, .026), (f * 2.44, .5, .017), (f * 3.7, .3, .01), (240, .8, .012)], .0005)); put(x, env(bp(white(.06), 900, .6), .0004, .008), 0, 1.3); put(x, env(lp(white(.05), 380), .0008, .012), 0, 1.5); o.append(fin(wet(x, room(.25, .01, 5000), .12), .7, .7, .06, 90))
    return o
@one('armas')
def pino():
    """The ring, the pin and the spring lever."""
    x = np.zeros(sec(.75)); put(x, modes(.2, [(4300, 1, .03), (6900, .6, .02), (9800, .3, .012)], .0002), 0, .5); put(x, env(bp(white(.09), 5200, 1.4), .03, .015), .04, .6); put(x, _click(3400, .02, .7), .12, .9); put(x, modes(.5, [(2650, 1, .11), (2690, .8, .1), (5300, .5, .06), (7950, .25, .03)], .0003), .30, .8); put(x, env(hp(white(.05), 3000), .0004, .008), .30, .7); return [fin(wet(x, room(.25, .01, 7000), .08), .6, .3, .08, 300)]
@one('armas', 96)
def foguete():
    """A June rocket leaves the tube: a cough of powder, then a hiss that climbs and goes away."""
    o = []
    for v in range(2): T = 1.9; t = tt(T); u = t / T; n = white(T); f = np.interp(u, [0, .08, .35, 1], [900, 2600, 3900, 2200]); h = moving(n, [(f, 1.4, 1.), (f * 1.9, 2.2, .5)]); h = h / np.abs(h).max() * np.interp(u, [0, .03, .2, .55, 1], [0, 1, .8, .28, 0]); w = np.sin(2 * np.pi * np.cumsum(np.interp(u, [0, .5, 1], [1150, 2050, 1500]) * (1 + .03 * drift(T, 30, -1, 1))) / SR) * np.interp(u, [0, .1, .4, 1], [0, .5, .22, 0]); x = h * .9 + w * .22 + env(lp(brown(T), 300), .002, .12) * 1.5; put(x, _tiro(1.2, 1.1, .05, 0, 52, 1.1, 5200, .2, 0), 0, .75); o.append(fin(wet(x, room(1., .06, 3600, 9, 90), .25), .9, 1.2, .3, 40))
    return o
@one('armas', 96)
def lancador():
    """The hollow cough of a grenade launcher and the drum that turns."""
    o = []
    for v in range(3): x = np.zeros(sec(1.)); put(x, modes(.45, [(128, 1, .075), (263, .6, .05), (396, .35, .035), (670, .18, .02)], .0016), 0, 1.5); put(x, env(lp(white(.2), 900), .001, .022), 0, 1.6); put(x, env(bp(white(.25), 1500, .5), .003, .03), .002, .7); put(x, _click(1050, .015, 1.), .24, .5); put(x, _click(1600, .01, .7), .31, .4); o.append(fin(wet(x, room(.8, .05, 3000), .28), .9, 1.5, .15, 40))
    return o
@one('armas', 96)
def bombinha():
    """One firecracker: all crack, hardly any body."""
    o = []
    for v in range(5): x = _tiro(.8, rr(.28, .4), .008, .9, 160, .4, 13000, .3, 0, .05, (.075, .15)); o.append(fin(hp(x, 260), .9, .6, .15, 200))
    return o
@one('armas')
def fumaca():
    """Fuse pop and the smoke that hisses out."""
    T = 4.6; t = tt(T); u = t / T; n = pink(T) * .4 + white(T); h = moving(n, [(np.interp(u, [0, .1, 1], [5200, 3600, 2500]), .9, 1.), (np.full(len(t), 7400.), 1.6, .4)]); h = h / np.abs(h).max() * np.interp(u, [0, .015, .08, .5, 1], [0, 1, .8, .5, 0]) * (1 + .22 * drift(T, 14, -1, 1)); put(h, _tiro(.6, .5, .012, 0, 120, .5, 7000, .1, 0), 0, .55); return [fin(wet(h, room(.4, .03, 5000), .12), .7, .4, .5, 200)]
@one('armas')
def lamina():
    """A blade meets cloth."""
    o = []
    for v in range(3): x = np.zeros(sec(.55)); put(x, env(bp(white(.1), 5200, .8), .012, .018), 0, .7); put(x, modes(.5, [(3150, .5, .09), (5480, .4, .07), (7900, .25, .04)], .0004), .012, .22); put(x, env(lp(white(.12), 1300), .001, .02), .018, 1.5); put(x, env(lp(white(.09), 300), .001, .018), .018, 1.6); o.append(fin(wet(x, room(.25, .01, 6000), .08), .8, 1., .08, 70))
    return o
@one('armas')
def panela():
    """Cast iron on a head. Rings longer than it should."""
    o = []
    for v in range(3): f = 415 * rr(.97, 1.03); x = modes(1.7, [(f, 1, .5), (f * 1.012, .8, .47), (f * 2.13, .85, .36), (f * 3.51, .6, .22), (f * 5.2, .5, .14), (f * 7.4, .3, .08), (f * 10.1, .2, .05)], .0006); put(x, env(lp(white(.08), 700), .0006, .012), 0, 1.6); put(x, env(bp(white(.05), 2600, .7), .0003, .005), 0, 1.2); o.append(fin(wet(x, room(.4, .02, 6000), .14), .85, 1.1, .3, 80))
    return o
@one('armas')
def chinelada():
    """Rubber sole, flat hand speed. Every Brazilian child knows it."""
    o = []
    for v in range(4): x = np.zeros(sec(.42)); put(x, env(bp(white(.05), 1750 * rr(.92, 1.08), .55), .0002, .0055), 0, 2.4); put(x, env(hp(white(.03), 3600), .0001, .0024), 0, 1.3); put(x, modes(.2, [(310, 1, .022), (560, .7, .015), (905, .4, .01)], .0006), 0, .7); put(x, env(bp(white(.05), 1300, .6), .0004, .008), .021, .55); o.append(fin(wet(x, room(.35, .014, 6500), .2), .95, 1.7, .08, 120))
    return o
@one('armas')
def pegachinelo(): x = np.zeros(sec(.3)); put(x, env(bp(white(.05), 900, .6), .0005, .01), 0, 1.4); put(x, modes(.15, [(260, 1, .018), (520, .5, .012)], .0008), 0, .8); return [fin(x, .6, .4, .06, 100)]


@one('armas')
def linha():
    """Two cotton lines saw across each other far above: a dry singing."""
    o = []
    for v in range(3): T = 1.1; t = tt(T); u = t / T; f = 520 + 160 * v + 260 * np.abs(np.sin(2 * np.pi * (2.2 + .4 * v) * t)); x = moving(white(T), [(f, 9, 1.), (f * 2.02, 10, .5), (f * 3.1, 9, .25)]) * (.35 + .65 * np.abs(np.sin(2 * np.pi * (2.2 + .4 * v) * t))) * np.sin(np.pi * u) ** .6; o.append(fin(wet(x, room(.6, .05, 5200), .16), .5, .5, .15, 260))
    return o
@one('armas')
def linhaparte():
    """The line parts: a snap, the reel jumps, and the paper flutters away."""
    o = []
    for v in range(2): T = 1.7; t = tt(T); x = np.zeros(sec(T)); put(x, _tiro(.4, .22, .005, .8, 220, .3, 12000, .1, 0), 0, .8); put(x, modes(.5, [(1240 + 90 * v, 1, .06), (2480, .5, .035)], .0004), .004, .3); fl = bp(white(T), 1500, .7) * (.5 + .5 * np.sign(np.sin(2 * np.pi * np.cumsum(24 - 9 * t) / SR))) * np.exp(-t * 1.9) * np.minimum(1, t / .08); put(x, fl, .06, 1.1); o.append(fin(wet(x, room(.6, .05, 5200), .18), .75, .7, .25, 180))
    return o


def _render(job):
    kind, name = job; S.seed(sum(ord(c) * (i + 1) for i, c in enumerate(name))); f, pack, br = (ONE if kind == 'one' else LOOP)[name]; r = f(); L = r if kind == 'one' else [r]; L = [_corta(x) for x in L] if pack == 'armas' else L; d = os.path.join(CACHE, name); os.makedirs(d, exist_ok=True); [os.remove(os.path.join(d, q)) for q in os.listdir(d)]; secs = []
    for i, x in enumerate(L):
        assert np.isfinite(x).all(), name; secs.append(len(x) / SR)
        if kind == 'loop': e = sec(.12); x = np.concatenate([x[-e:], x, x[:e]])
        y = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-abr', '1', '-b:a', f'{br}k', '-compression_level', '2', '-map_metadata', '-1', os.path.join(d, f'{i}.mp3')], input=y, check=True)
    json.dump(dict(kind=kind, pack=pack, secs=secs), open(os.path.join(d, 'm.json'), 'w')); return name, [round(s, 2) for s in secs]


def pack():
    packs, ix = {}, {}
    for kind, D in (('one', ONE), ('loop', LOOP)):
        for name in D:
            d = os.path.join(CACHE, name); m = json.load(open(os.path.join(d, 'm.json'))); b = packs.setdefault(m['pack'], bytearray()); ix[name] = [m['pack'], [[len(b)] for _ in m['secs']], *([round(m['secs'][0], 6)] if kind == 'loop' else [])]
            for i in range(len(m['secs'])): q = open(os.path.join(d, f'{i}.mp3'), 'rb').read(); ix[name][1][i] = [len(b), len(q)]; b += q
    # movimento.py cuts the recorded Foley separately, without the synthesis cache.
    os.makedirs(OUT, exist_ok=True)
    index = os.path.join(OUT, 'index.json')
    if os.path.exists(index) and os.path.exists(os.path.join(OUT, 'movimento.bin')):
        with open(index, encoding='utf8') as source:
            ix.update({k: v for k, v in json.load(source).items() if v[0] == 'movimento'})
    for f in os.listdir(OUT):
        if f.endswith('.bin') and f != 'movimento.bin' and f[:-4] not in packs:
            os.remove(os.path.join(OUT, f))
    for k, b in packs.items(): open(os.path.join(OUT, k + '.bin'), 'wb').write(b)
    json.dump(ix, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':')); print({k: f'{len(b) / 1e3:.0f} KB' for k, b in packs.items()})


if __name__ == '__main__':
    a = sys.argv[1:]; J = [(k, n) for k, D in (('one', ONE), ('loop', LOOP)) for n in D if (n in a if a else True)]
    with ProcessPoolExecutor(4) as P:
        for r in P.map(_render, J): print(*r)
    pack()

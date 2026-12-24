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


# ------------------------------------------------------------------ export
def _render(job):
    kind, name = job; S.seed(sum(ord(c) * (i + 1) for i, c in enumerate(name))); f, pack, br = (ONE if kind == 'one' else LOOP)[name]; r = f(); L = r if kind == 'one' else [r]; d = os.path.join(CACHE, name); os.makedirs(d, exist_ok=True); [os.remove(os.path.join(d, q)) for q in os.listdir(d)]; secs = []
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
    os.makedirs(OUT, exist_ok=True); [os.remove(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.endswith('.bin')]
    for k, b in packs.items(): open(os.path.join(OUT, k + '.bin'), 'wb').write(b)
    json.dump(ix, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':')); print({k: f'{len(b) / 1e3:.0f} KB' for k, b in packs.items()})


if __name__ == '__main__':
    a = sys.argv[1:]; J = [(k, n) for k, D in (('one', ONE), ('loop', LOOP)) for n in D if (n in a if a else True)]
    with ProcessPoolExecutor(4) as P:
        for r in P.map(_render, J): print(*r)
    pack()

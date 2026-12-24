"""Builds public/assets/mov.bin, the movements of real people used by every character.
Source: Carnegie Mellon University motion capture database, mocap.cs.cmu.edu (free for any use; created with funding from NSF EIA-0196217), BVH conversion by B. Hahne.
Run: python build.py            the recordings are downloaded into the folder given by MOCAP (default: tools/mocap/.cache)"""
import gzip, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from extract import *

CACHE = os.environ.get('MOCAP', os.path.join(HERE, '.cache')); URL = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/%03d/%s.bvh'
OUT = os.path.join(HERE, '..', '..', 'public', 'assets', 'mov.bin')

# walks and runs: average cycle of a steady stretch
GAITS = dict(
    anda=('16_58', {}), anda2=('07_01', {}), anda_f=('113_25', {}), passeia=('142_13', {}), pressa=('07_12', {}), triste=('142_15', {}), idoso=('137_33', {}), manca=('139_19', dict(sym=0, turn=40)),
    trote=('35_18', {}), trote2=('16_36', {}), corre=('127_08', {}), corre2=('09_09', {}),
    tras=('143_39', dict(back=True)), agacha=('136_09', {}), agacha_tras=('136_11', dict(back=True)))
# sideways: the left foot leads towards the left; the other side is the mirrored recording
SIDE = dict(lado=('141_33', dict(back=True, sym=0, turn=22)), agacha_lado=('139_14', dict(back=True, sym=0, turn=45)))
# loops: source, from, to, options
LOOPS = dict(
    parado=('139_02', .2, 6.4, {}), parado2=('82_08', .8, 7.6, {}), parado3=('137_41', 2.5, 9.0, {}), parado_f=('113_21', 2.0, 10.0, {}), espera=('40_10', .8, 7.0, {}), espera2=('40_11', 1.5, 6.0, dict(search=.6)), espera_f=('111_28', .2, 7.0, {}), pronto=('140_06', 13.0, 18.0, {}), guarda=('14_01', 9.0, 12.5, {}), agachado=('139_01', 1.9, 3.1, dict(search=.2, blend=.35, slow=2.6)),
    crawl=('126_11', 1.7, 3.7, dict(swim=True, search=.35, blend=.3)), peito=('126_03', 2.0, 4.1, dict(swim=True, search=.35, blend=.3)),
    # two people really talking to each other, recorded together: while one speaks the other listens
    fala1=('19_08', 3.1, 7.6, dict(search=.8)), fala2=('18_08', 9.9, 13.4, dict(search=.6)), fala3=('19_08', 9.9, 12.9, dict(search=.4)), ouve=('18_08', 2.6, 9.4, {}),
    medo=('79_73', 1.0, 5.2, {}), chora=('79_72', 2.1, 7.0, {}), ri=('79_70', .9, 5.0, {}),
    lambada=('55_02', 1.0, 15.0, dict(blend=.4)), salsa=('60_08', 4.0, 19.0, dict(blend=.5)), twist=('141_12', 1.6, 7.6, {}), macarena=('143_35', 2.2, 18.6, dict(blend=.5)),
    pesca=('80_12', 4.6, 8.0, {}), martela=('62_07', 2.6, 7.0, {}), aperta=('62_01', 2.6, 7.6, {}), pinta=('79_43', 1.7, 7.0, {}), varre=('80_61', 1.2, 8.3, {}), acena=('143_25', 2.0, 5.4, {}), fuma=('80_28', 3.9, 9.0, {}),
    senta_chao=('82_05', 1.0, 11.0, {}), sentado=('143_18', 3.3, 4.6, dict(search=.2, blend=.3)))
for n in 'parado parado2 parado3 parado_f espera espera2 espera_f fala1 fala2 fala3 ouve acena fuma'.split(): LOOPS[n][3]['prumo'] = True
# single actions: source, from, to, options
SHOTS = dict(
    soco1=('14_02', 14.56, 15.30, dict(face=14.90)), soco2=('14_01', 13.58, 14.20, dict(face=13.80)), soco3=('14_01', 23.42, 24.10, dict(face=23.70)), chute=('135_04', 2.78, 3.62, {}), taco=('124_07', 2.35, 3.55, dict(face=2.90)), lanca=('143_20', 7.90, 8.75, dict(face=8.35)),
    pega=('143_10', 2.05, 3.95, {}), chuta_bola=('10_01', 4.35, 5.95, dict(face=5.0)), festeja=('79_69', .9, 5.4, {}), aponta=('139_25', 0, 3, {}), bebe=('13_07', 3.0, 7.4, {}), come=('79_15', .9, 6.1, {}),
    pula=('91_39', .95, 2.70, {}), salta=('127_25', .30, 1.50, {}), rola=('127_23', .28, 1.90, {}), pouso=('82_02', 10.30, 12.40, {}),
    levanta_f=('140_01', .95, 4.75, dict(end=True)), levanta_c=('140_08', 1.20, 5.40, dict(end=True)), senta=('143_18', 1.10, 3.30, {}), ergue=('143_18', 4.70, 6.20, {}))


def fetch(i):
    f = os.path.join(CACHE, i + '.bvh')
    if not os.path.exists(f): subprocess.run(['curl', '-sSfL', '--retry', '3', '-o', f, URL % (int(i.split('_')[0]), i)], check=True)
    return f


def pack(clips, out=OUT):
    """Header (json) + 16-bit numbers, stored as differences along time in two byte planes and compressed."""
    head, parts, at = {}, [], 0
    for n, c in clips.items():
        q = c['q'] * np.where(c['q'][..., 3:] < 0, -1, 1); N = len(q); a = np.concatenate([np.round(q[..., :3] * 32767).reshape(N, -1), np.round(c['h'] * 10000), (c['c'][0] * 1 + c['c'][1] * 2)[:, None]], 1).astype(np.int32); d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), np.int32)).T.reshape(-1).astype(np.int16)
        e = dict(n=N, at=at); at += len(d)
        if 'v' in c: e.update(v=round(c['v'], 3), t=round(c['T'], 3))
        else: e['fps'] = round(float(c['fps']), 3)
        if c.get('loop'): e['loop'] = 1
        head[n] = e; parts.append(d)
    d = np.concatenate(parts); u = ((d.astype(np.int32) << 1) ^ (d.astype(np.int32) >> 31)).astype(np.uint16); raw = (u & 255).astype(np.uint8).tobytes() + (u >> 8).astype(np.uint8).tobytes(); h = json.dumps(dict(bones=BONES, hip=round(float(J['hips'][1]), 4), leg=round(float(np.linalg.norm(J['shinL'] - J['thighL']) + np.linalg.norm(J['footL'] - J['shinL'])), 4), total=int(len(d)), clips=head), separators=(',', ':')).encode()
    z = gzip.compress(len(h).to_bytes(4, 'little') + h + raw, 9, mtime=0); open(out, 'wb').write(z); print('mov.bin %.0f KB, %d movements, %.0f s' % (len(z) / 1024, len(clips), sum(c['T'] if 'v' in c else len(c['q']) / c['fps'] for c in clips.values())))


def make(only=None):
    os.makedirs(CACHE, exist_ok=True); src = {v[0] for t in (GAITS, SIDE, LOOPS, SHOTS) for v in t.values()}
    with ThreadPoolExecutor(12) as ex: list(ex.map(fetch, src))
    p = lambda i: os.path.join(CACHE, i + '.bvh'); jobs = [(n, gait, (p(v[0]),), v[1]) for t in (GAITS, SIDE) for n, v in t.items()] + [(n, loop, (p(v[0]), v[1], v[2]), v[3]) for n, v in LOOPS.items()] + [(n, shot, (p(v[0]), v[1], v[2]), v[3]) for n, v in SHOTS.items()]; res = {}
    for n, f, a, k in jobs:
        if only and n not in only: continue
        log = []; k = dict(k); slow = k.pop('slow', 1); f is not shot and k.update(log=log.append); res[n] = f(*a, **k); 'fps' in res[n] and res[n].update(fps=res[n]['fps'] / slow); print('%-12s %-7s' % (n, os.path.basename(a[0])[:-4]), ' '.join(x.strip() for x in log), flush=True)
    return res


if __name__ == '__main__': pack(make())

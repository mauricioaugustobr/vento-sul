"""Texture layers of the characters. Garment pieces, skins, hair and small parts are cut out of their sources by uv island,
cleaned, and packed into square layers. A layer has colour (rgb) and grey planes: normal x, normal y, shade, tint mask, second tint."""
import glob, hashlib, json, os, sys, types
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import mh

S = 1024; PAD = 5
def lin(c): c = np.asarray(c, np.float32); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055).astype(np.float32)
def hexc(h): return np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255], np.float32) / 255
_img = {}
def load(path, size=2048, mode='RGB'):
    k = (path, size, mode)
    if k not in _img: im = Image.open(os.path.join(mh.D2, path)).convert(mode); _img[k] = np.asarray(im if im.size[0] == size else im.resize((size, size), Image.BOX if im.size[0] > size else Image.BICUBIC), np.float32) / 255
    return _img[k]
def lum(a): return a @ np.array([.2126, .7152, .0722], np.float32)

def comps(F, n):
    p = np.arange(n)
    def f(a):
        while p[a] != a: p[a] = p[p[a]]; a = p[a]
        return a
    for q in F:
        r = f(q[0])
        for k in q[1:]: p[f(k)] = r
    return np.array([f(i) for i in range(n)])

def cover(uv, tri, S):
    """Draws triangles (uv in pixels, x right, y down): triangle index per pixel (-1 = none) and barycentric weights."""
    H, W = S; I = np.full((H, W), -1, np.int32); BC = np.zeros((H, W, 3), np.float32); P = uv[tri]
    lo = np.maximum(np.floor(P.min(1) - 1).astype(int), 0); hi = np.ceil(P.max(1) + 1).astype(int); hi = np.minimum(hi, [W - 1, H - 1]); e1 = P[:, 1] - P[:, 0]; e2 = P[:, 2] - P[:, 0]; det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]; ok = (np.abs(det) > 1e-9) & (hi >= lo).all(1); order = np.nonzero(ok)[0]; w = hi - lo + 1; n = w[:, 0] * w[:, 1]
    for part in np.array_split(order, max(1, int(n[order].sum() // 3000000) + 1)): # all candidate pixels of many triangles at once
        if not len(part): continue
        c = n[part]; t = np.repeat(part, c); k = np.arange(c.sum()) - np.repeat(np.cumsum(c) - c, c); x = lo[t, 0] + k % w[t, 0]; y = lo[t, 1] + k // w[t, 0]; X = x + .5 - P[t, 0, 0]; Y = y + .5 - P[t, 0, 1]; b = (X * e2[t, 1] - Y * e2[t, 0]) / det[t]; g = (Y * e1[t, 0] - X * e1[t, 1]) / det[t]; f = 1 - b - g; m = (f >= -1e-4) & (b >= -1e-4) & (g >= -1e-4); x, y = x[m], y[m]; I[y, x] = t[m]; BC[y, x, 0] = f[m]; BC[y, x, 1] = b[m]; BC[y, x, 2] = g[m]
    return I, BC
def raster(uv, tri, S, attr=None):
    """Triangle index per pixel and, if given, interpolated per-vertex attributes."""
    I, BC = cover(uv, tri, S)
    if attr is None: return I
    return I, spray(I, BC, tri, attr)
def spray(I, BC, tri, attr): out = np.zeros(I.shape + (attr.shape[1],), np.float32); m = I >= 0; out[m] = np.einsum('ij,ijk->ik', BC[m], attr[tri[I[m]]].astype(np.float32)); return out
def tris(F): return np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
def spread(a, m, r=None):
    """Fills the pixels outside the mask with the nearest one inside."""
    if m.all(): return a
    if not m.any(): return a
    d, (y, x) = ndi.distance_transform_edt(~m, return_indices=True); b = a[y, x]
    return b if r is None else np.where((d <= r)[..., None] if a.ndim == 3 else d <= r, b, a)
def resize(a, w, h):
    a = np.asarray(a, np.float32); f = lambda c: np.asarray(Image.fromarray(c, 'F').resize((w, h), Image.BOX if w < c.shape[1] * .75 else Image.BICUBIC, reducing_gap=None), np.float32)
    return f(a) if a.ndim == 2 else np.stack([f(a[..., i]) for i in range(a.shape[2])], -1)

class Piece:
    """Faces of one garment (or of the body) that share a treatment. `make(ctx)` returns the maps at source resolution."""
    def __init__(self, name, F, FT, T, P, dens, make, src=2048, mirror=(), whole=False):
        self.name = name; self.F = F; self.FT = FT; self.T = T; self.P = P; self.make = make; self.src = src; c = np.zeros(len(T), int) if whole else comps(FT, len(T)); cf = c[FT[:, 0]]; self.isl = []; self.of = {}
        for a in np.unique(cf):
            f = np.nonzero(cf == a)[0]; t = T[np.unique(FT[f])]; lo, hi = t.min(0), t.max(0); same = next((i for i, k in enumerate(self.isl) if abs(k['lo'] - lo).max() < .004 and abs(k['hi'] - hi).max() < .004), None)
            if same is not None: self.of[int(a)] = (same, 0, 0., 0.); continue # several copies of one shape share their texels
            self.of[int(a)] = (len(self.isl), 0, 0., 0.); self.isl.append(dict(f=f, lo=lo, hi=hi, root=int(a)))
        for a, b in mirror: # island b is stored as the mirror image of island a
            A, B = self.isl[a], self.isl[b]; self.of[B['root']] = (a, 1, A['lo'][0] + B['hi'][0], A['lo'][1] - B['lo'][1]); B['skip'] = True
        for k in self.isl:
            q = P[F[k['f']]]; u = T[FT[k['f']]] * src; ar = lambda p: .5 * np.linalg.norm(np.cross(p[:, 2] - p[:, 0], p[:, 3] - p[:, 1]).reshape(len(p), -1), axis=1).sum(); k['m2'] = ar(q); k['px2'] = ar(np.concatenate([u, np.zeros(u.shape[:2] + (1,))], -1))
        live = [k for k in self.isl if not k.get('skip')]; d = np.sqrt(sum(k['px2'] for k in live) / max(1e-9, sum(k['m2'] for k in live))); self.k = min(1., dens / d) if dens > 2 else dens; self.comp = c; self.den = d
        for k in live: k['w'] = int(np.ceil((k['hi'][0] - k['lo'][0]) * src * self.k)) + 2 * PAD; k['h'] = int(np.ceil((k['hi'][1] - k['lo'][1]) * src * self.k)) + 2 * PAD
    def ras(self):
        if getattr(self, '_ras', None) is None: self._ras = cover(self.T * [self.src, -self.src] + [0, self.src], tris(self.FT), (self.src, self.src))
        return self._ras
    def pos(self, attr=None):
        """Position (or another per-vertex value) at every texel of the source map."""
        t = tris(self.FT); v = tris(self.F); n = len(self.T); A = np.zeros((n, 3 if attr is None else attr.shape[1])); A[t.ravel()] = (self.P if attr is None else attr)[v.ravel()]; I, BC = self.ras(); return I, spray(I, BC, t, A)
    def nrm(self):
        """Surface normal of the reference body at every texel."""
        t = tris(self.F); a, b, c = (self.P[t[:, i]] for i in range(3)); n = np.cross(b - a, c - a); N = np.zeros_like(self.P); [np.add.at(N, t[:, i], n) for i in range(3)]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); return self.pos(N)[1]
    def ids(self):
        """Island number of every source texel, -1 outside."""
        I = self.ras()[0]; f = np.full(len(self.FT) + 1, -1, np.int32)
        for i, k in enumerate(self.isl): f[k['f']] = i
        return f[np.where(I >= 0, I % len(self.FT), -1)]
    def map(self, FT, T):
        """New uv and layer for uv vertices of this piece."""
        out = np.zeros((len(T), 2)); lay = np.full(len(T), 255); ids = np.unique(FT); own = len(T) == len(self.T) and np.abs(T - self.T).max() < 1e-6 and all(int(self.comp[i]) in self.of for i in ids); of = {}
        if not own: # another garment with the same pattern: islands are matched by their outline
            c = comps(FT, len(T)); live = [i for i, k in enumerate(self.isl) if not k.get('skip')]
            for r in np.unique(c[ids]):
                t = T[ids[c[ids] == r]]; lo, hi = t.min(0), t.max(0); d = [np.abs(self.isl[i]['lo'] - lo).max() + np.abs(self.isl[i]['hi'] - hi).max() for i in live]; of[int(r)] = (live[int(np.argmin(d))], 0, 0., 0.)
                if min(d) > .05: print('!', self.name, 'no matching island', lo.round(3), hi.round(3), round(min(d), 3))
        else: c = self.comp; of = self.of
        for i in ids:
            j, mir, mx, dy = of[int(c[i])]; k = self.isl[j]; u, v = T[i]
            if mir: u = mx - u; v = v + dy
            x = (u - k['lo'][0]) * self.src * self.k + PAD; y = (k['hi'][1] - v) * self.src * self.k + PAD # image axes, y down
            if k['rot']: x, y = y, k['w'] - x
            out[i] = (k['x'] + x) / S, (k['y'] + y) / S; lay[i] = k['layer']
        return out, lay

def sig(o, seen=None):
    """Fingerprint of a painter: its code, constants, helpers and captured values. Same fingerprint, same texels."""
    seen = {} if seen is None else seen
    if o is None or isinstance(o, (str, int, float, bool, bytes, np.generic)): return repr(o).encode()
    if id(o) in seen: return b'#%d' % seen[id(o)]
    seen[id(o)] = len(seen); go = lambda q: b','.join(sig(x, seen) for x in q)
    if isinstance(o, np.ndarray): return hashlib.md5(np.ascontiguousarray(o).tobytes()).digest() + repr(o.shape).encode()
    if isinstance(o, (list, tuple)): return b'[' + go(o) + b']'
    if isinstance(o, dict): return b'{' + go(x for k in sorted(o, key=str) for x in (k, o[k])) + b'}'
    if isinstance(o, types.CodeType): return o.co_code + go([c for c in o.co_consts]) + repr(o.co_names).encode()
    if isinstance(o, types.FunctionType):
        names, todo = set(), [o.__code__]
        while todo: c = todo.pop(); names |= set(c.co_names); todo += [k for k in c.co_consts if isinstance(k, types.CodeType)]
        G = o.__globals__; M = {n: G[n] if n in G else sys.modules.get(n) if n in ('gear', 'pose', 'mh') else None for n in names if n != 'build'}; mods = [G] + [vars(M[n]) for n in sorted(M) if isinstance(M[n], types.ModuleType) and os.path.dirname(getattr(M[n], '__file__', '') or '') == os.path.dirname(os.path.abspath(__file__))]
        use = [(n, m[n]) for n in sorted(names) for m in mods if n in m and isinstance(m[n], (types.FunctionType, np.ndarray, str, int, float, tuple, list, dict)) and not (n[0] == '_' and isinstance(m[n], (list, dict, tuple)))]
        return b'(' + go([o.__code__, o.__defaults__, o.__kwdefaults__] + [c.cell_contents for c in o.__closure__ or ()] + [x for q in use for x in q]) + b')'
    if hasattr(o, '__dict__'): return type(o).__name__.encode() + sig({k: v for k, v in vars(o).items() if k not in ('_ras', 'isl', 'of', 'comp')}, seen)
    return type(o).__name__.encode()

class Atlas:
    def __init__(self): self.p = {}; self.layers = []
    def add(self, p): self.p[p.name] = p
    def pack(self):
        """Best short-side fit into maximal free rectangles."""
        free = []; rects = sorted(((k, p) for p in self.p.values() for k in p.isl if not k.get('skip')), key=lambda q: (getattr(q[1], 'late', 0), -max(q[0]['w'], q[0]['h']) * 10000 - min(q[0]['w'], q[0]['h']))) # late pieces go last, so that new clothes never move the old ones
        for k, p in rects:
            best = None
            for L, fr in enumerate(free):
                for (x, y, w, h) in fr:
                    for rot in (0, 1):
                        a, b = (k['h'], k['w']) if rot else (k['w'], k['h'])
                        if a <= w and b <= h: s = (L, min(w - a, h - b), max(w - a, h - b)); best = min(best, (s, x, y, a, b, rot)) if best else (s, x, y, a, b, rot)
                if best: break
            if not best:
                if max(k['w'], k['h']) > S: raise ValueError(f"{p.name}: island {k['w']}x{k['h']}")
                free.append([(0, 0, S, S)]); best = ((len(free) - 1, 0, 0), 0, 0, k['w'], k['h'], 0)
            (L, *_), x, y, a, b, rot = best; k.update(layer=L, x=x, y=y, rot=rot); out = []
            for (fx, fy, fw, fh) in free[L]:
                if x >= fx + fw or x + a <= fx or y >= fy + fh or y + b <= fy: out.append((fx, fy, fw, fh)); continue
                if x > fx: out.append((fx, fy, x - fx, fh))
                if x + a < fx + fw: out.append((x + a, fy, fx + fw - x - a, fh))
                if y > fy: out.append((fx, fy, fw, y - fy))
                if y + b < fy + fh: out.append((fx, y + b, fw, fy + fh - y - b))
            free[L] = [r for i, r in enumerate(out) if r[2] > 8 and r[3] > 8 and not any(j != i and q[0] <= r[0] and q[1] <= r[1] and q[0] + q[2] >= r[0] + r[2] and q[1] + q[3] >= r[1] + r[3] and (q != r or j < i) for j, q in enumerate(out))]
        self.n = len(free); used = sum(k['w'] * k['h'] for k, _ in rects) / (self.n * S * S); return self.n, used
    def key(self, name): p = self.p[name]; return hashlib.md5(sig([p, [(k.get('w', 0), k.get('h', 0), k['lo'], k['hi']) for k in p.isl]])).hexdigest()
    def patches(self, name, key=None, folder=None):
        """Finished texels of one piece, island by island. With a folder, unchanged pieces come from disk."""
        f = folder and f'{folder}/{name}.{key}.npz'
        if f and os.path.exists(f): z = np.load(f); return name, [{k: z[f'{i}{k}'].astype(np.float32) for k in ('rgb', 'n', 'ao', 'mask', 'acc')} for i in range(int(z['count']))]
        p = self.p[name]; out = []; M = p.make(p); p.strand = bool(M.get('strand')); p._ras = p.ras(); sz = p.src; full = lambda v, d: np.broadcast_to(np.float32(d), (sz, sz)) if v is None else v; rgb = M['rgb']; nn = M.get('n'); ao = full(M.get('ao'), 1); mask = full(M.get('mask'), 1); acc = full(M.get('acc'), 0); cut = M.get('cut', False); ids = p.ids()
        for num, k in enumerate(p.isl):
            if k.get('skip'): continue
            x0 = k['lo'][0] * sz - PAD / p.k; y0 = (1 - k['hi'][1]) * sz - PAD / p.k; X0, Y0 = int(np.floor(x0)), int(np.floor(y0)); X1, Y1 = int(np.ceil(x0 + k['w'] / p.k)), int(np.ceil(y0 + k['h'] / p.k)); w, h = X1 - X0, Y1 - Y0
            ys = np.clip(np.arange(Y0, Y1), 0, sz - 1); xs = np.clip(np.arange(X0, X1), 0, sz - 1); take = lambda a: a[np.ix_(ys, xs)]; I = take(ids) == num
            def go(a, fill=True): a = take(a); a = spread(a, I) if fill and not cut else a; return resize(a, k['w'], k['h']) if (w, h) != (k['w'], k['h']) else a
            c = go(rgb); c = enc(np.concatenate([lin(c[..., :1]), 1 - lin(c[..., 1:])], -1)) if M.get('strand') and k['rot'] else c # a turned island turns its strands
            out.append(dict(rgb=c, n=go(nn) if nn is not None else np.zeros((k['h'], k['w'], 2), np.float32), ao=go(ao), mask=go(mask), acc=go(acc)))
        p._ras = None
        if f:
            for q in glob.glob(f'{folder}/{name}.*.npz'): os.remove(q)
            np.savez(f, count=len(out), **{f'{i}{k}': v.astype(np.float16) for i, m in enumerate(out) for k, v in m.items()})
        return name, out
    def paint(self, patches=None):
        self.layers = [dict(rgb=np.full((S, S, 3), .5, np.float32), n=np.zeros((S, S, 2), np.float32), ao=np.ones((S, S), np.float32), mask=np.ones((S, S), np.float32), acc=np.zeros((S, S), np.float32), on=np.zeros((S, S), bool)) for _ in range(self.n)]
        for name, P in patches or map(self.patches, list(self.p)):
            for k, m in zip([k for k in self.p[name].isl if not k.get('skip')], P):
                L = self.layers[k['layer']]; y, x = k['y'], k['x']; H, W = (k['w'], k['h']) if k['rot'] else (k['h'], k['w']); L['on'][y:y + H, x:x + W] = True
                for q, v in m.items(): v = np.rot90(v, 1) if k['rot'] else v; L[q][y:y + H, x:x + W] = np.stack([v[..., 1], -v[..., 0]], -1) if q == 'n' and k['rot'] else v
        return self
    def save(self, folder):
        os.makedirs(folder, exist_ok=True); [os.remove(f) for f in glob.glob(f'{folder}/[0-9][0-9]_?.png') if int(os.path.basename(f)[:2]) >= len(self.layers)]; u8 = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8)
        for i, L in enumerate(self.layers):
            r = spread(L['rgb'], L['on']); Image.fromarray(u8(r)).save(f'{folder}/{i:02d}_c.png'); pl = [L['n'][..., 0] * .5 + .5, L['n'][..., 1] * .5 + .5, L['ao'], L['mask'], L['acc']]; Image.fromarray(u8(np.concatenate(pl, 0))).save(f'{folder}/{i:02d}_n.png')

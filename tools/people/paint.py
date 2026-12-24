"""Cloth, prints, shoes and faces painted on the texels of a piece. Positions are taken from the reference body, so a hem is a hem
and a pocket sits on the chest whatever the uv layout looks like. Colours are linear and relative to the dye (0.5 = the dye itself)."""
import glob, io, os
import numpy as np
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw, ImageFont
import mh, atlas, wardrobe as W
from atlas import lin, enc, load, lum, hexc, spread
from wardrobe import blur, mblur, bump, nmap, rnd, step

FONTS = os.path.join(mh.HERE, '../../node_modules/@fontsource')
def font(name, size, weight=400):
    """Free fonts of the game as TrueType for the image library."""
    f = os.path.join(mh.CACHE, f'{name}-{weight}.ttf')
    if not os.path.exists(f):
        from fontTools.ttLib import TTFont
        t = TTFont(os.path.join(FONTS, name, 'files', f'{name}-latin-{weight}-normal.woff2')); t.flavor = None; t.save(f'{f}.{os.getpid()}'); os.replace(f'{f}.{os.getpid()}', f)
    return ImageFont.truetype(f, size)

# ---------------------------------------------------------------- folds taken from the photographed suits
_H = {}
def relief(suit, size=1024):
    """Height field (metres) behind the normal map of a suit, with the positions of its texels."""
    if suit in _H: return _H[suit]
    n = load(f'clothes/{suit}/{suit}_normal.png', size) * 2 - 1; nz = np.maximum(n[..., 2], .25); gx, gy = -n[..., 0] / nz, n[..., 1] / nz # slope along x right and y down (green is up)
    g = mh.garment(f'clothes/{suit}/{suit}'); f = np.arange(len(g['F'])); I, BC = atlas.cover(g['T'] * [size, -size] + [0, size], atlas.tris(g['FT']), (size, size)); m = I >= 0; gx = np.where(m, gx, 0); gy = np.where(m, gy, 0); fx = np.fft.fftfreq(size)[None] * 2 * np.pi; fy = np.fft.fftfreq(size)[:, None] * 2 * np.pi; d = fx ** 2 + fy ** 2; d[0, 0] = 1; h = np.real(np.fft.ifft2((-1j * fx * np.fft.fft2(gx) - 1j * fy * np.fft.fft2(gy)) / d)); h -= mblur(h.astype(np.float32), m, size / 26); _H[suit] = (g, I, BC, h.astype(np.float32)); return _H[suit]
def folds(p, suit, V, amount=1., near=.05):
    """Normal map with the folds of another suit, carried over through the body both are made for."""
    g, I, BC, h = relief(suit); P = mh.fit(g, V); t, tt = atlas.tris(g['F']), atlas.tris(g['FT']); m = I >= 0; pos = atlas.spray(I, BC, np.arange(len(t) * 3).reshape(-1, 3), P[t].reshape(-1, 3))[m]; q = P[t]; u = g['T'][tt] * h.shape[0]; e = np.linalg.norm(q[:, 1] - q[:, 0], axis=1).sum() / np.linalg.norm(u[:, 1] - u[:, 0], axis=1).sum(); z = h[m] * e # metres
    J, X = p.pos(); k = J >= 0; s = 2; w = k[::s, ::s]; d, i = cKDTree(pos[::2]).query(X[::s, ::s][w], 3, workers=-1); c = 1 / np.maximum(d, 1e-4); c /= c.sum(1, keepdims=True); v = np.zeros(w.shape, np.float32); v[w] = ((z[::2][i]) * c).sum(1) * step(near, near * .4, d[:, 0]); v = spread(v, w); v = ndi.zoom(v, s, order=1)[:k.shape[0], :k.shape[1]]; v = blur(v, 2.); return bump(v * p.den, amount * 1.)

# ---------------------------------------------------------------- plain cloth with seams and hems
def border(p):
    """Distance (metres) of every texel to the open edges of the garment."""
    F = p.F; e = np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1); u, n = np.unique(e, axis=0, return_counts=True); b = u[n == 1]; b = b[b[:, 0] != b[:, 1]]
    if not len(b): return np.full((p.src, p.src), 9., np.float32)
    k = np.linspace(0, 1, 5)[:, None, None]; q = (p.P[b[:, 0]][None] * (1 - k) + p.P[b[:, 1]][None] * k).reshape(-1, 3); v = np.unique(F); d = np.full(len(p.P), 9.); d[v] = cKDTree(q).query(p.P[v])[0]; I, X = p.pos(); m = I >= 0; o = np.full(I.shape, 9., np.float32); o[m] = cKDTree(q).query(X[m], workers=-1)[0]; cd = getattr(p, 'cutd', None); return o if cd is None else np.where(m, np.minimum(o, np.abs(p.pos(cd[:, None])[1][..., 0])), 9.).astype(np.float32)
def dash(I, px): y, x = np.mgrid[0:I.shape[0], 0:I.shape[1]]; return (np.sin((x + y) * 2 * np.pi / px) > -.35).astype(np.float32)
def sew(p, r, seam=.8, hem=(.014,), edge=True, stitch=.22):
    """Adds the seams between pattern pieces and the hems along open edges."""
    I = p.ids(); m = I >= 0; q = p.den; H = np.zeros(I.shape, np.float32); L = np.ones(I.shape, np.float32); b = border(p); ds = dash(I, .0052 * q)
    if seam: e = ndi.distance_transform_edt(ndi.binary_erosion(m) & (I == ndi.minimum_filter(I, 3))) / q; e = np.where(b < .006, 9, e); L *= 1 - .38 * seam * np.exp(-(e / .0016) ** 2); H -= .0011 * seam * np.exp(-(e / .0022) ** 2); L *= 1 - stitch * .7 * seam * ds * np.exp(-((e - .0052) / .0008) ** 2)
    if edge: H += .0008 * step(.0032, .0010, b)
    for h in hem or (): L *= 1 - stitch * ds * np.exp(-((b - h) / .0008) ** 2); H -= .0009 * np.exp(-((b - h) / .0018) ** 2) - .0005 * step(h, h * .7, b)
    r['rgb'] = r['rgb'] * L[..., None]; n = r.get('n'); k = bump(H * q, 1.); r['n'] = k if n is None else n + k; return r
def maps(p, suit, r, ao=.8, normal=1.):
    d = f'clothes/{suit}/{suit}'; m = p.ids() >= 0
    if os.path.exists(os.path.join(mh.D2, d + '_ao.png')): o = lum(load(d + '_ao.png', p.src)); r['ao'] = np.clip(o / np.percentile(o[m], 88), .28, 1) ** ao
    if normal and os.path.exists(os.path.join(mh.D2, d + '_normal.png')): r['n'] = nmap(d + '_normal.png', normal, p.src)
    return r
def mottle(shape, amount=.05, seed=2, fine=1.2): g = ndi.gaussian_filter(rnd(seed).random(shape).astype(np.float32), fine); h = ndi.gaussian_filter(rnd(seed + 1).random(shape).astype(np.float32), 24); f = lambda a: (a - a.mean()) / a.std(); return 1 + amount * (.5 * f(g) + .5 * f(h))
def fabric(suit, fold=None, amount=1., V=None, seam=.8, hem=(.014,), paint=None, normal=1., tone=.06, ao=.8, src=2048):
    """Plain dyed cloth on the pattern of a suit; `fold` borrows the folds of another one. `paint(p, r)` adds a print."""
    def make(p):
        S = p.src; r = dict(rgb=np.repeat((.5 * mottle((S, S), tone))[..., None], 3, -1).astype(np.float32), mask=np.ones((S, S), np.float32), acc=np.zeros((S, S), np.float32)); maps(p, suit, r, ao, normal)
        if fold: n = folds(p, fold, W.Vm if V is None else V, amount); r['n'] = n + (r['n'] if r.get('n') is not None else 0)
        n = r.get('n')
        if n is not None: r['rgb'] *= (1 + .16 * np.clip(blur(n[..., 1], 2.), -1, 1))[..., None] # soft wear on the ridges of the folds
        if paint: paint(p, r)
        sew(p, r, seam, hem); r['rgb'] = enc(np.clip(r['rgb'], 0, 1.4)); return r
    return make
def denim(suit, fade=.85, sat=.12, amount=1.05, label=0x7a4a26):
    """Jeans: the wash of the photograph without its colour cast; the leather patch at the back loses its text."""
    def make(p):
        S = p.src; I = p.ids(); m = I >= 0; a = lin(load(f'clothes/{suit}/{suit}_diffuse.png', S)); L = lum(a); med = np.median(L[m]); c = np.clip(L / med, .05, 3) ** fade; tan = ndi.binary_opening((a[..., 0] > a[..., 2] * 1.35) & (L > .02) & m, iterations=5); lab, n = ndi.label(tan); patch = np.zeros(I.shape, bool)
        if n: sz = ndi.sum(tan, lab, np.arange(1, n + 1)); patch = lab == 1 + int(np.argmax(sz)); patch = ndi.binary_fill_holes(ndi.binary_closing(patch, iterations=9)); patch = ndi.binary_dilation(patch, iterations=4)
        k = ndi.gaussian_filter(patch.astype(np.float32), 1.2); hue = (a / np.maximum(L[..., None], 1e-4)); hue = hue / np.median(hue[m], 0); rgb = c[..., None] * .5 * (1 + (np.clip(hue, .5, 2) - 1) * sat); lt = lin(hexc(label)) * mottle((S, S), .12)[..., None]; rgb = rgb * (1 - k[..., None]) + lt * k[..., None]; r = dict(rgb=rgb.astype(np.float32), mask=(1 - k).astype(np.float32), acc=np.zeros((S, S), np.float32)); maps(p, suit, r, .8, amount); b = border(p); r['rgb'] *= (1 - .18 * np.exp(-((b - .010) / .003) ** 2))[..., None]; r['rgb'] = enc(np.clip(r['rgb'], 0, 1.4)); return r
    return make
def worn(suit, fade=1., amount=1., keep=None, src=2048):
    """Clothes whose photograph is worth keeping, without colour casts. `keep(rgb, I)` marks texels that stay undyed (belts, buckles)."""
    def make(p):
        S = p.src; I = p.ids(); m = I >= 0; a = lin(load(f'clothes/{suit}/{suit}_diffuse.png', S)); L = lum(a); lo = np.zeros_like(L)
        for i in np.unique(I[m]): q = I == i; lo[q] = np.median(L[q])
        c = np.clip(L / np.maximum(lo, 1e-4), .1, 2.4) ** fade; r = dict(rgb=np.repeat((c * .5)[..., None], 3, -1).astype(np.float32), mask=np.ones((S, S), np.float32), acc=np.zeros((S, S), np.float32))
        if keep: k = ndi.gaussian_filter((keep(a, I, p) & m).astype(np.float32), .8)[..., None]; r['rgb'] = (r['rgb'] * (1 - k) + a * k).astype(np.float32); r['mask'] = 1 - k[..., 0]
        maps(p, suit, r, .8, amount); r['rgb'] = enc(np.clip(r['rgb'], 0, 1.4)); return r
    return make

def uniform(suit='male_casualsuit01', legs=4):
    """Shirt and trousers in plain cloth. Pockets, seams and buttons come from the photograph with its wash filtered out; the belt is repainted."""
    def make(p):
        S = p.src; I = p.ids(); m = I >= 0; L = lum(lin(load(f'clothes/{suit}/{suit}_diffuse.png', S))); leg = I >= legs; lo = np.exp(mblur(np.log(np.maximum(L, 3e-3)), m, 16)); hi = np.clip(L / np.maximum(lo, 1e-4), .45, 1.9); c = np.where(leg, hi ** .7, hi ** .35); r = dict(rgb=np.repeat((.5 * c * mottle((S, S), .05))[..., None], 3, -1).astype(np.float32), mask=np.ones((S, S), np.float32), acc=np.zeros((S, S), np.float32)); maps(p, suit, r, .7, 1.1); r['ao'] = np.clip(r['ao'], .62, 1)
        Y = p.pos()[1][..., 1]; b = np.zeros((S, S), np.float32)
        for i in np.unique(I[leg]):
            q = I == i; e = q & ~ndi.binary_erosion(q); top = Y[q].max(); d = ndi.distance_transform_edt(~(e & (Y > top - .045))); near = q & (d < 52); dark = ndi.gaussian_filter(L, 1.5) < .034; k = ndi.binary_opening(ndi.binary_closing(near & dark, iterations=3), iterations=3); b = np.maximum(b, k)
        b = ndi.gaussian_filter(b.astype(np.float32), .8); r['rgb'] = (r['rgb'] * (1 - b[..., None]) + .022 * np.clip(hi, .7, 1.4)[..., None] * b[..., None]).astype(np.float32); r['mask'] = 1 - b; r['rgb'] = enc(np.clip(r['rgb'], 0, 1.4)); return r
    return make

# ---------------------------------------------------------------- prints
def canvas(w, h, bg=(0, 0, 0, 0)): im = Image.new('RGBA', (w, h), bg); return im, ImageDraw.Draw(im)
def decal(p, r, im, x0, x1, y0, y1, side=1, tint=None, z=None):
    """Lays a picture on the front (side 1) or the back (-1), readable from there. With `tint` 'acc' it takes the accent colour."""
    I, X = p.pos(); a = np.asarray(im.convert('RGBA'), np.float32) / 255; h, w = a.shape[:2]; mid = z if z is not None else np.median(X[I >= 0][:, 2]); x = X[..., 0]; u = (x - x0) / (x1 - x0); u = u if side > 0 else 1 - u; v = (y1 - X[..., 1]) / (y1 - y0); on = (I >= 0) & (u > 0) & (u < 1) & (v > 0) & (v < 1) & ((X[..., 2] - mid) * side > 0)
    ys, xs = np.nonzero(on); c = np.stack([ndi.map_coordinates(a[..., k], [v[on] * h - .5, u[on] * w - .5], order=1, mode='constant') for k in range(4)], 1); al = c[:, 3:]; rgb = r['rgb'].copy()
    if tint == 'acc': r['acc'][ys, xs] = np.maximum(r['acc'][ys, xs], al[:, 0]); return
    rgb[ys, xs] = rgb[ys, xs] * (1 - al) + lin(c[:, :3]) * al; r['rgb'] = rgb; r['mask'] = r['mask'].copy(); r['mask'][ys, xs] *= 1 - al[:, 0]
def words(lines, w, h, colour, gap=0): # lines: (text, font, weight, size, y)
    im, d = canvas(w, h)
    for t, f, wt, s, y in lines: d.text((w / 2, y), t, font=font(f, s, wt), fill=colour, anchor='mm')
    return im
def scatter(p, n, seed, gap):
    """Even random points on the pattern pieces: (x, y, angle)."""
    m = p.ids() >= 0; ys, xs = np.nonzero(m); g = rnd(seed); i = g.permutation(len(ys))[:n * 14]; out = []; T = {}
    for k in i:
        y, x = ys[k], xs[k]; c = (int(y // gap), int(x // gap))
        if any((y - q[1]) ** 2 + (x - q[0]) ** 2 < gap * gap for a in (-1, 0, 1) for b in (-1, 0, 1) for q in T.get((c[0] + a, c[1] + b), ())): continue
        T.setdefault(c, []).append((x, y)); out.append((x, y, g.random() * 2 * np.pi))
        if len(out) >= n: break
    return out
def _petal(x, y, a, l, w, k=9): t = np.linspace(0, np.pi, k); u = l * (1 - np.cos(t)) / 2; v = w * np.sin(t) ** .8; c, s = np.cos(a), np.sin(a); pt = np.concatenate([np.stack([u, v], 1), np.stack([u, -v], 1)[::-1]]); return [(x + c * q[0] - s * q[1], y + s * q[0] + c * q[1]) for q in pt]
def floral(size=.055, density=95, seed=3, petals=(0xf6efe2, 0xf2b63c), leaf=0x2f7a57, accent=True, big=1.):
    """Tropical print: hibiscus flowers and long leaves. Flowers take the accent colour of the outfit."""
    def paint(p, r):
        S = p.src; q = p.den; K = 1; im, d = canvas(S, S); ac = Image.new('L', (S, S), 0); da = ImageDraw.Draw(ac); s = size * q; m2 = (p.ids() >= 0).sum() / q ** 2; g = rnd(seed)
        for x, y, a in scatter(p, int(m2 * density * 1.5), seed + 1, s * .62):
            for t in (-.5, 0, .55): d.polygon(_petal(x, y, a + t, s * (.95 - .3 * abs(t)), s * .13), fill=tuple(int(v * 255 * (.8 + .35 * g.random())) for v in np.minimum(hexc(leaf), .76)) + (255,))
        for x, y, a in scatter(p, int(m2 * density), seed + 2, s * 1.05):
            k = big * (.75 + .5 * g.random()); kind = g.random(); R = s * .52 * k; c = petals[int(kind * len(petals))] if not accent or kind > .45 else None
            for i in range(5): f = _petal(x, y, a + i * 2 * np.pi / 5, R, R * .36); d.polygon(f, fill=(tuple(int(v * 255) for v in hexc(c)) if c is not None else (128, 128, 128)) + (255,)); da.polygon(f, fill=0 if c is not None else 255)
            e = R * .2; d.ellipse([x - e, y - e, x + e, y + e], fill=(196, 60, 52, 255)); da.ellipse([x - e, y - e, x + e, y + e], fill=0); d.line([(x, y), (x + np.cos(a + .6) * R * .62, y + np.sin(a + .6) * R * .62)], fill=(250, 214, 110, 255), width=max(1, int(R * .09)))
        a = np.asarray(im, np.float32) / 255; al = a[..., 3:]; f = np.asarray(ac, np.float32)[..., None] / 255; col = lin(a[..., :3]); sh = r['rgb'][..., :1] * 2; r['rgb'] = (r['rgb'] * (1 - al) + (col * (1 - f) * sh + .5 * f * sh) * al).astype(np.float32); r['mask'] = 1 - al[..., 0] * (1 - f[..., 0]); r['acc'] = al[..., 0] * f[..., 0]
    return paint
def plaid(step_=.052, seed=1):
    """Woven checks: wide bands of the accent colour with thin light lines."""
    def paint(p, r):
        y, x = np.mgrid[0:p.src, 0:p.src] / p.den; band = lambda t, w: step(w, w * .8, np.abs((t / step_ + .5) % 1 - .5) * step_); tw = (np.sin((x + y) * 2 * np.pi / .0022) > 0) * 1.; a = .5 * band(x, .013) + .5 * band(y, .013); r['acc'] = np.clip(a, 0, 1).astype(np.float32) * .92; l = np.maximum(band(x + step_ / 2, .0022), band(y + step_ / 2, .0022)); r['rgb'] = (r['rgb'] * (1 - .20 * np.maximum(band(x, .013), band(y, .013))[..., None]) * (1 + .7 * l[..., None])).astype(np.float32)
    return paint
def stripes(gap=.014, w=.0016, along=0):
    def paint(p, r): y, x = np.mgrid[0:p.src, 0:p.src] / p.den; t = y if along else x; r['acc'] = step(w, w * .6, np.abs((t / gap + .5) % 1 - .5) * gap).astype(np.float32)
    return paint
def hoops(y0, y1, gap=.052, w=.5):
    """Horizontal bands around the trunk, by height."""
    def paint(p, r): Y = p.pos()[1][..., 1]; r['acc'] = (step(-.03, .03, (Y % gap) / gap - (1 - w) / 2 - .0) * step(-.03, .03, (1 + w) / 2 - (Y % gap) / gap) * ((Y > y0) & (Y < y1))).astype(np.float32)
    return paint
def many(*f): return lambda p, r: [q(p, r) for q in f] and None
def dots(gap=.02, rad=.0026):
    def paint(p, r): y, x = np.mgrid[0:p.src, 0:p.src] / p.den; j = np.floor(y / gap); u = (x / gap + .5 * (j % 2)) % 1 - .5; v = (y / gap) % 1 - .5; r['acc'] = step(rad * 1.2, rad * .8, np.hypot(u, v) * gap).astype(np.float32)
    return paint
def logo_onda(col=0xf4e8d0, sub='SÃO TELMO'):
    """Beach club print: sun over three waves."""
    im, d = canvas(600, 600); c = tuple(int(v * 255) for v in hexc(col)) + (255,); s = (255, 138, 61, 255); d.pieslice([170, 60, 430, 320], 180, 360, fill=s)
    for i in range(3):
        y = 222 + i * 46; pts = [(60 + t * 480 / 60, y + 15 * np.sin(t / 60 * 6 * np.pi + i)) for t in range(61)]; d.line(pts, fill=c, width=20, joint='curve')
    d.text((300, 440), sub, font=font('righteous', 84), fill=c, anchor='mm'); d.text((300, 520), 'LITORAL SUL', font=font('barlow-condensed', 46, 600), fill=c, anchor='mm'); return im
def number(n, name, col=0xf4e8d0):
    im, d = canvas(600, 700); c = tuple(int(v * 255) for v in hexc(col)) + (255,); d.text((300, 90), name, font=font('barlow-condensed', 110, 700), fill=c, anchor='mm'); d.text((300, 400), n, font=font('anton', 430), fill=c, anchor='mm'); return im
def crest_shape(kind, n=40):
    """Outline of a badge in half sizes, counter-clockwise from the right."""
    if kind not in ('policia', 'escudo'): a = np.arange(n) / n * 2 * np.pi; return np.stack([np.cos(a) * .9, np.sin(a) * .818], 1)
    q = np.array([(372, 62), (200, 12), (28, 62), (40, 250), (100, 350), (200, 426), (300, 350), (360, 250)], float); q = np.stack([(q[:, 0] - 200) / 200, (220 - q[:, 1]) / 220], 1); return np.concatenate([q[i] + (q[(i + 1) % 8] - q[i]) * np.linspace(0, 1, n // 8, endpoint=False)[:, None] for i in range(8)])
def crest(kind):
    """Badges of the city's services."""
    im, d = canvas(400, 440); sh = [(200, 12), (372, 62), (360, 250), (300, 350), (200, 426), (100, 350), (40, 250), (28, 62)]; k = lambda a, b: [(200 + (x - 200) * a, 215 + (y - 215) * b) for x, y in sh]
    if kind == 'policia':
        d.polygon(sh, fill=(214, 178, 88, 255)); d.polygon(k(.90, .905), fill=(120, 92, 36, 255)); d.polygon(k(.86, .87), fill=(22, 38, 62, 255)); d.rectangle([62, 84, 338, 158], fill=(214, 178, 88, 255)); d.text((200, 119), 'POLÍCIA', font=font('barlow-condensed', 80, 700), fill=(22, 38, 62, 255), anchor='mm')
        for i in range(3): d.line([(92 + t * 216 / 40, 212 + i * 42 + 13 * np.sin(t / 40 * 4 * np.pi)) for t in range(41)], fill=(132, 200, 208, 255), width=17, joint='curve')
        d.ellipse([178, 334, 222, 378], fill=(214, 178, 88, 255))
    elif kind == 'escudo': d.polygon(sh, fill=(205, 205, 205, 255)); d.polygon(k(.84, .85), fill=(18, 18, 20, 255)); d.polygon([(200, 90), (300, 250), (200, 340), (100, 250)], fill=(200, 48, 42, 255)); d.polygon([(200, 150), (252, 246), (200, 294), (148, 246)], fill=(18, 18, 20, 255))
    elif kind == 'asa': # the family's flying workshop
        d.ellipse([20, 40, 380, 400], fill=(244, 232, 208, 255)); d.ellipse([34, 54, 366, 386], fill=(24, 48, 72, 255)); d.polygon([(70, 236), (330, 150), (232, 262), (214, 318), (190, 262)], fill=(255, 138, 61, 255)); d.text((200, 110), 'AMARAL', font=font('barlow-condensed', 62, 700), fill=(244, 232, 208, 255), anchor='mm')
    elif kind == 'raio': # power company
        d.ellipse([20, 40, 380, 400], fill=(246, 244, 236, 255)); d.ellipse([34, 54, 366, 386], fill=(91, 42, 134, 255)); d.polygon([(224, 84), (120, 236), (190, 236), (164, 356), (286, 190), (212, 190)], fill=(243, 182, 31, 255))
    elif kind == 'caixa': # a parcel in a hurry
        d.ellipse([20, 40, 380, 400], fill=(250, 249, 244, 255)); d.ellipse([34, 54, 366, 386], fill=(34, 38, 52, 255)); parcel_icon(d, 214, 222, 92)
    else: d.ellipse([20, 40, 380, 400], fill=(244, 240, 230, 255)); d.ellipse([32, 52, 368, 388], fill=(244, 130, 40, 255)); d.polygon([(200, 92), (312, 286), (88, 286)], fill=(24, 48, 92, 255)); d.text((200, 326), 'SÃO TELMO', font=font('barlow-condensed', 52, 700), fill=(24, 48, 92, 255), anchor='mm')
    return im
def parcel_icon(d, x, y, s, ink=(250, 249, 244, 255), low=(196, 198, 206, 255), dark=(120, 124, 138, 255)):
    """Cardboard box seen from a corner, with lines of speed behind it."""
    a, b = s * .86, s * .5; d.polygon([(x, y - s), (x + a, y - b), (x, y), (x - a, y - b)], fill=ink); d.polygon([(x - a, y - b), (x, y), (x, y + s), (x - a, y + b)], fill=low); d.polygon([(x + a, y - b), (x, y), (x, y + s), (x + a, y + b)], fill=dark); d.polygon([(x - a * .58, y - s * .79), (x - a * .30, y - s * .65), (x + a * .56, y - s * .16), (x + a * .56, y + s * .16), (x + a * .28, y + s * .02) if 0 else (x + a * .30, y + s * .02), (x + a * .30, y - s * .16)], fill=low)
    for i, w in enumerate((.55, .85, .40)): yy = y - s * .35 + i * s * .42; d.line([(x - a * 1.12 - s * w, yy), (x - a * 1.12, yy)], fill=ink, width=max(3, int(s * .10)))
def caixa():
    """Back of the delivery shirt."""
    im, d = canvas(840, 760); parcel_icon(d, 470, 270, 230, (250, 249, 244, 255), (30, 34, 48, 255), (30, 34, 48, 160)); d.text((420, 620), 'ENTREGAS', font=font('barlow-condensed', 200, 700), fill=(30, 34, 48, 255), anchor='mm'); return im
def elen():
    """Back of the vest of the power company."""
    im = label([('energia  que vai e volta', .17, .84)], 1150, 560, 0xf4f1e8, 0x26282c); d = ImageDraw.Draw(im); f = font('archivo-black', 320); a, b = d.textlength('EL', font=f), d.textlength('EN', font=f); x = (1150 - a - b) / 2; d.text((x, 250), 'EL', font=f, fill=(91, 42, 134, 255), anchor='lm'); d.text((x + a, 250), 'EN', font=f, fill=(238, 125, 26, 255), anchor='lm'); return im
def label(lines, w, h, ground, ink, frame=True, weight=700):
    """Sewn or rubber strip with one or more lines of text."""
    im = Image.new('RGBA', (w, h), tuple(int(v * 255) for v in hexc(ground)) + (255,)); d = ImageDraw.Draw(im); c = tuple(int(v * 255) for v in hexc(ink)) + (255,); m = int(h * .045)
    if frame: d.rounded_rectangle([m, m, w - 1 - m, h - 1 - m], int(h * .06), outline=tuple(int(.62 * v * 255 + .38 * u * 255) for v, u in zip(hexc(ground), hexc(ink))) + (255,), width=max(2, int(h * .018)))
    for t, size, y in lines: d.text((w / 2, y * h), t, font=font('barlow-condensed', int(size * h), weight), fill=c, anchor='mm')
    return im
def patch(im, fx, fy, relief_=.35, cut=False):
    """Fills a badge with a picture; light and dark parts stand at different heights, as in embroidery."""
    def make(p):
        S = p.src; w, h = max(1, round(S * fx)), max(1, round(S * fy)); a = np.asarray(im.convert('RGBA').resize((w, h), Image.LANCZOS), np.float32) / 255; c = lin(a[..., :3]); on = a[..., 3] > .5; c = spread(c, on); g = lum(enc(c)); H = blur(g, 1.) + (np.sin(np.arange(w) * 2.2)[None] * .05 if cut else 0); rgb = np.zeros((S, S, 3), np.float32); al = np.zeros((S, S), np.float32); n = np.zeros((S, S, 2), np.float32); rgb[S - h:, :w] = c; al[S - h:, :w] = a[..., 3]; n[S - h:, :w] = bump(H.astype(np.float32), relief_ * 4); r = dict(rgb=enc(rgb), n=n, mask=al if cut else np.zeros((S, S), np.float32))
        if cut: r['cut'] = True
        return r
    return make

# ---------------------------------------------------------------- trousers, jackets, vests
def line(p, r, d, on=1., stitches=(.0045,), deep=1.):
    """Seam along d = 0 (distance in metres on the texels) with rows of stitches beside it."""
    ds = dash(d, .0052 * p.den); g = 1 - .36 * deep * np.exp(-(d / .0013) ** 2) * on; H = -.0011 * deep * np.exp(-(d / .0020) ** 2) * on
    for s in stitches: g = g * (1 - .20 * ds * np.exp(-((d - s) / .0008) ** 2) * on)
    r['rgb'] = (r['rgb'] * np.asarray(g)[..., None]).astype(np.float32); n = bump(np.asarray(H, np.float32) * p.den, 1.); r['n'] = n if r.get('n') is None else r['n'] + n
def trousers(p, r):
    """Work trousers: fly, slanted front pockets, back pockets with flaps, darts at the knees."""
    I, X = p.pos(); V = W.Vm; x, y = np.abs(X[..., 0]), X[..., 1]; m = I >= 0; hip = mh.cube(V, 'pelvis')[1]; knee = mh.cube(V, 'l-knee')[1]; fr = X[..., 2] > mh.cube(V, 'pelvis')[2] + .01; top = hip + .052
    line(p, r, y - (top - .042), 1.); q = X[..., 0]; line(p, r, q - (.036 - .036 * step(-.085, -.135, y - top)), fr * (y < top - .042) * (y > top - .135), (-.005,), .6)
    u = np.clip((top - .045 - y) / .125, 0, 1); line(p, r, x - (.092 + .062 * u ** .75), fr * (y < top - .042) * (y > top - .172), (-.0045, -.0105), .9)
    b = ~fr; bx = np.abs(x - .092) - .050; by = np.abs(y - (top - .150)) - .062; box = np.maximum(bx, by); line(p, r, box, b, (-.0045,)); line(p, r, y - (top - .128), b * (bx < 0), (.0045,), .8)
    for k in (.105, -.115): line(p, r, y - (knee + k), fr * (x > .02), (.0045, -.0045), .7)

def windbreaker(p, r):
    """Zip, chest panel and sleeve stripes of a light sports jacket."""
    I, X = p.pos(); Y = X[..., 1]; x = X[..., 0]; mid = np.median(X[I >= 0][:, 2]); front = X[..., 2] > mid; yt = X[I >= 0][:, 1].max(); arm = np.abs(x) > .235; ch = step(yt - .235, yt - .230, Y) * ~arm; r['acc'] = np.maximum(r['acc'], ch.astype(np.float32)); ln = step(.004, .0028, np.abs(Y - yt + .240)) * ~arm; r['rgb'] = r['rgb'] * (1 + 1.0 * ln)[..., None]; z = step(.0062, .0048, np.abs(x)) * front; tt = .5 + .5 * np.sin(Y * 2 * np.pi / .0032); r['rgb'] = (r['rgb'] * (1 - z[..., None]) + (.02 + .10 * tt * step(.0032, .002, np.abs(x)))[..., None] * z[..., None]).astype(np.float32); r['mask'] = (r['mask'] * (1 - z)).astype(np.float32); h = .0012 * step(.012, .008, np.abs(x)) * front; r['n'] = r.get('n', 0) + bump(h * p.den, 1.)
def sleeve_stripes(V, w=.011, n=2, gap=.022):
    """Stripes along the outside of the arms, from the shoulder to the cuff."""
    def paint(p, r):
        I, X = p.pos(); N = p.nrm()
        for g in (1, -1):
            a, b, h = (mh.cube(V, ('l-' if g > 0 else 'r-') + k) for k in ('shoulder', 'elbow', 'hand')); best = np.full(I.shape, 9.); ang = np.zeros(I.shape); up = np.zeros(I.shape, bool)
            for q0, q1 in ((a, b), (b, h)):
                d = (q1 - q0) / np.linalg.norm(q1 - q0); t = (X - q0) @ d; L = np.linalg.norm(q1 - q0); c = q0 + np.clip(t, -.03 if q0 is a else 0, L)[..., None] * d; e = X - c; dist = np.linalg.norm(e, axis=-1); out = np.array([g, .9, 0.]); out = out - d * (out @ d); out /= np.linalg.norm(out); side = np.cross(d, out); k = dist < best; best = np.where(k, dist, best); ang = np.where(k, e @ side, ang); up = np.where(k, (e @ out > 0) & (N @ out > .1) & (t > -.03), up)
            on = up & (np.sign(X[..., 0]) == g) & (best < .12)
            for i in range(n): r['acc'] = np.maximum(r['acc'], (step(w / 2 + .001, w / 2 - .001, np.abs(ang - (i - (n - 1) / 2) * gap)) * on).astype(np.float32))
    return paint
def molle(p, r):
    """Tactical vest: rows of webbing with their stitches and a bound edge."""
    I, X = p.pos(); Y, x = X[..., 1], X[..., 0]; b = border(p); u = Y % .0375; row = step(.0132, .0122, np.abs(u - .0188)) * step(.017, .021, b); st = (np.abs((x + .019) % .038 - .019) < .0014) * row; H = .0021 * row * (1 - .75 * st); edge = step(.0125, .0115, b); H += .0012 * edge; g = 1 + .16 * row - .45 * st - .20 * edge; g *= 1 - .35 * dash(I, .0045 * p.den) * np.exp(-((b - .0095) / .0007) ** 2); g *= 1 - .30 * np.exp(-((u - .0188 - .0142) / .0016) ** 2) * (row < .5) - .30 * np.exp(-((u - .0188 + .0142) / .0016) ** 2) * (row < .5); r['rgb'] = (r['rgb'] * g[..., None]).astype(np.float32); r['n'] = r.get('n', 0) * .20 + bump(blur(H.astype(np.float32), .8) * p.den, 1.)
def hivis():
    """Safety vest with silver bands."""
    def paint(p, r):
        I, X = p.pos(); Y, x = X[..., 1], X[..., 0]; m = (I >= 0) & (p.pos(p.cutd[:, None])[1][..., 0] > 0); yt = X[m][:, 1].max(); y0 = X[m][:, 1].min(); mid = np.median(X[m][:, 2]); fr = X[..., 2] > mid; b = np.zeros(I.shape, np.float32); e = np.zeros(I.shape, np.float32)
        for c in (y0 + .075, y0 + .185): b = np.maximum(b, step(.0262, .0252, np.abs(Y - c))); e = np.maximum(e, step(.0325, .0315, np.abs(Y - c)))
        v = step(.0262, .0252, np.abs(np.abs(x) - .098)) * (Y > y0 + .2); b = np.maximum(b, v); e = np.maximum(e, step(.0325, .0315, np.abs(np.abs(x) - .098)) * (Y > y0 + .2)); hx = .5 + .5 * np.sin(x * 2 * np.pi / .004) * np.sin(Y * 2 * np.pi / .004); r['acc'] = np.maximum(r['acc'], 0); e = np.clip(e - b, 0, 1); silver = lin(hexc(0xc9ced2)) * (.86 + .18 * hx)[..., None]; edge = np.full(3, .72) * lin(hexc(0xe8e24a)); r['rgb'] = r['rgb'] * (1 - e[..., None]) + edge * e[..., None]; r['rgb'] = (r['rgb'] * (1 - b[..., None]) + silver * b[..., None]).astype(np.float32); r['mask'] = (r['mask'] * (1 - np.maximum(b, e))).astype(np.float32); z = step(.0055, .004, np.abs(x)) * fr; r['rgb'] = (r['rgb'] * (1 - .75 * z)[..., None]).astype(np.float32); r['n'] = r.get('n', 0) + bump((b * .0006).astype(np.float32) * p.den, 1.)
    return paint

# ---------------------------------------------------------------- shoes
def trainers(style='runner'):
    """Sneakers: rubber sole, stitched panels, laces. Upper in the colour of the shoes, trims in the accent colour."""
    def make(p):
        I, X = p.pos(); m = I >= 0; S = p.src; Q = X[m]; y0 = Q[:, 1].min(); L = np.sign(X[..., 0]); o = np.zeros(I.shape + (3,), np.float32); q = X.copy()
        for s in np.unique(L[m]): k = m & (L == s); xc = (X[k][:, 0].min() + X[k][:, 0].max()) / 2; q[k, 0] = (X[k][:, 0] - xc) * s
        z1, z0 = Q[:, 2].max(), Q[:, 2].min(); l = z1 - z0; x, y, z = q[..., 0], X[..., 1] - y0, (X[..., 2] - z0) / l; rgb = np.full(I.shape + (3,), .5, np.float32) * mottle((S, S), .05)[..., None]; mask = np.ones((S, S), np.float32); acc = np.zeros((S, S), np.float32); H = np.zeros((S, S), np.float32); ao = np.ones((S, S), np.float32)
        sole = step(.0285, .0275, y + .006 * step(.75, 1, z) - .004 * step(.3, 0, z)); wh = np.float32(.80) * (1 - .10 * (np.sin(y * 2 * np.pi / .0052) > .55))[..., None]; put = lambda k, c: (rgb * (1 - k[..., None]) + np.asarray(c, np.float32) * k[..., None])
        toe = step(.80, .81, z - .03 * np.cos(x * 40)); heel = step(.17, .16, z) * (y > .03); H += .0012 * toe + .0012 * heel; rgb *= (1 - .10 * toe)[..., None]; acc = np.maximum(acc, heel * .9)
        mid = step(.020, .018, np.abs(x)); ton = mid * (z > .40) * (z < .79) * (y > .045); rgb *= (1 - .42 * ton)[..., None]; lace = ton * (np.abs((z - .42) % .058 - .029) < .0105); rgb = put(lace.astype(np.float32), .82); mask = mask * (1 - lace); H += .0022 * lace
        side = (np.abs(y - .050 - .10 * (z - .3)) < .0042) * (z > .18) * (z < .62) * (np.abs(x) > .018); acc = np.maximum(acc, side * 1.); st = lambda d, w=.0009: np.exp(-(d / w) ** 2); ed = np.abs(z - .80 + .03 * np.cos(x * 40)) * l; ln = np.maximum(st(ed - .004), st(np.abs(z - .165) * l - .003)) * dash(I, .005 * p.den); rgb *= (1 + .35 * ln)[..., None]
        rgb = put(sole, 1.) * (np.where(sole[..., None] > .5, wh, 1.)); mask = mask * (1 - sole); acc = acc * (1 - sole); line = st(y - .0285, .0012); rgb *= (1 - .55 * line)[..., None]; H += .0020 * sole; low = step(.006, .003, y); rgb *= (1 - .55 * low)[..., None]; nb = border(p); inside = step(.004, .001, nb); rgb *= (1 - .4 * inside)[..., None]
        return dict(rgb=enc(np.clip(rgb, 0, 1.2)).astype(np.float32), mask=mask.astype(np.float32), acc=acc.astype(np.float32), ao=ao, n=bump(blur(H, 1.) * p.den, 1.))
    return make
def socks(colour=None):
    """Ribbed socks."""
    def make(p): I, X = p.pos(); S = p.src; a = np.arctan2(X[..., 0] - np.sign(X[..., 0]) * .18, X[..., 2]); rib = np.sin(a * 60); rgb = np.full((S, S, 3), .78, np.float32) * (1 + .05 * rib)[..., None]; return dict(rgb=enc(rgb).astype(np.float32), mask=np.zeros((S, S), np.float32), n=bump(blur((rib * .0004).astype(np.float32), 1.) * p.den, 1.))
    return make
def leather(suit, tint=True, gain=1.):
    """Leather shoes from a photograph, relative to their own tone."""
    def make(p):
        S = p.src; I = p.ids(); m = I >= 0; a = lin(load(f'clothes/{suit}/{suit}_diffuse.png', S)); L = lum(a); c = np.clip(L / max(np.median(L[m]), 1e-4), .08, 2.6) ** .8 * .5 * gain; r = dict(rgb=np.repeat(c[..., None], 3, -1).astype(np.float32), mask=np.ones((S, S), np.float32), acc=np.zeros((S, S), np.float32)); maps(p, suit, r); X = p.pos()[1]; y0 = X[m][:, 1].min(); so = step(.014, .012, X[..., 1] - y0); r['rgb'] = enc(np.clip(r['rgb'] * (1 - so[..., None]) + .035 * so[..., None], 0, 1.3)); r['mask'] = (1 - so).astype(np.float32); return r
    return make

def western(p):
    """Cowboy boot on its own unwrapping (across = round the leg from the heel, down = from the top of the shaft to the toe): grained leather, side piping and rows of stitches."""
    S = p.src; y, x = np.mgrid[0:S, 0:S]; u = (x + .5) / S / .62; v = 1 - (1 - (y + .5) / S); r = dict(rgb=np.repeat((.5 * mottle((S, S), .11, 5, 1.6))[..., None], 3, -1).astype(np.float32), mask=np.ones((S, S), np.float32), acc=np.zeros((S, S), np.float32)); a = u * 2 * np.pi; H = np.zeros((S, S), np.float32); W_, L_ = .37, .62 # metres across and down
    grain = ndi.gaussian_filter(rnd(9).random((S, S)).astype(np.float32), 2.2); grain = (grain - grain.mean()) / grain.std(); H += .00022 * grain; sh = lambda k: np.clip(1 - np.abs(((v - .41) * L_ + .010 * np.sin(a + k) * (1 if k else -1)) / .0045), 0, 1) * step(-.2, .5, np.cos(a - np.pi)); cre = np.clip(sh(0) + .8 * np.roll(sh(1), int(S * .022), 0) + .7 * np.roll(sh(2), -int(S * .02), 0), 0, 1); r['rgb'] *= (1 - .16 * cre)[..., None]; H -= .0010 * cre
    def fio(d, w=.0011, dash_=.0075, s=None): # a row of stitches along d = 0 (metres)
        m = step(w, w * .45, np.abs(d)); q = .62 + .38 * (np.sin((s if s is not None else (u * W_ + v * L_)) * 2 * np.pi / dash_) > -.55); return m * q
    st = np.zeros((S, S), np.float32); side = np.abs(np.abs(((u - .25) % .5) - .25) - 0.25); t = v / .40 # t: 0 at the top edge, 1 where the shaft meets the ankle
    for k in range(4): # flames on both faces of the shaft
        c = np.cos(2 * a); f = .30 + .17 * k + (.20 - .025 * k) * np.sign(c) * np.abs(c) ** .75 * np.cos(4 * a) ** 2 + .05 * np.cos(6 * a); g = np.abs(np.gradient(f, axis=1)) * S * .62 * .40 * L_ / W_; st = np.maximum(st, fio((t - f) * .40 * L_ / np.sqrt(1 + g ** 2)) * (t < .97) * (t > .05))
    for d in (.006, .0095): st = np.maximum(st, fio(v * L_ - d - .0))
    pipe = step(.0030, .0018, np.abs(side) * W_) * (v < .52); H += .0016 * pipe; r['rgb'] *= (1 - .25 * step(.0050, .0030, np.abs(np.abs(side) * W_ - .0044)) * (v < .52))[..., None]
    b = v - .56 - .035 * np.cos(a - np.pi) * (np.cos(a - np.pi) > 0); st = np.maximum(st, fio(b * L_)); st = np.maximum(st, fio(b * L_ - .004)); H += .0009 * step(-.001, .001, b * L_) # vamp seam
    q = (a - np.pi + np.pi) % (2 * np.pi) - np.pi; X = q * W_ / (2 * np.pi); Y = (v - .80) * L_
    for k, z in enumerate((.013, .020, .027)): st = np.maximum(st, fio(np.hypot(X * (1 + .5 * np.sign(Y)), Y) - z) * (np.abs(X) < .036) * (Y > -.028))
    st = np.maximum(st, fio(X, s=v * L_) * (np.abs(Y) < .034)); r['rgb'] = r['rgb'] * (1 - st[..., None]) + lin(hexc(0xe6d6b0)) * st[..., None]; r['mask'] = (1 - st).astype(np.float32); H += .0006 * st; r['n'] = bump(blur(H, .8) * p.den, 1.); r['rgb'] = enc(np.clip(r['rgb'], 0, 1.3)); return r

# ---------------------------------------------------------------- hats
def capcloth(emblem=None, mesh=False, peak=None):
    """Six panels with seams, eyelets, a stitched peak and the badge at the front."""
    def make(p):
        S = p.src; y, x = np.mgrid[0:S, 0:S].astype(np.float32); u = (x + .5) / S; v = 1 - (y + .5) / S; crown = v < .61; t = v / .6; a = u; rgb = np.full((S, S, 3), .5, np.float32) * mottle((S, S), .05)[..., None]; mask = np.ones((S, S), np.float32); acc = np.zeros((S, S), np.float32); w = .55 * np.maximum(np.cos(np.clip(t, 0, 1) * np.pi / 2), .04); d = np.abs((a * 6 + .5) % 1 - .5) / 6 * w; se = np.exp(-(d / .0012) ** 2) * crown; tw = np.exp(-((d - .0042) / .0009) ** 2) * crown * dash(rgb[..., 0], 5); rgb *= (1 - .32 * se - .16 * tw)[..., None]; H = -.0010 * se - .0004 * tw; band = np.exp(-((t - .10) / .006) ** 2) * crown; rgb *= (1 - .15 * band)[..., None]; ey = np.hypot((((a * 6) % 1) - .5) / 6 * w, (t - .62) * .10); e = step(.0040, .0032, ey) * crown; rgb *= (1 - .75 * step(.0022, .0016, ey) * crown)[..., None]; H = H + .0008 * e
        pk = (v - .64) / .34; st = np.exp(-(((pk * 7) % 1 - .5) / .09) ** 2) * (v > .63) * dash(rgb[..., 0], 5); rgb *= (1 - .17 * st)[..., None]; H = H - .0004 * st
        if peak == 'acc': acc = np.where(v > .63, 1., acc)
        r = dict(rgb=rgb.astype(np.float32), mask=mask, acc=acc.astype(np.float32))
        if emblem is not None:
            im = np.asarray((emblem() if callable(emblem) else emblem).convert('RGBA'), np.float32) / 255; h, wd = im.shape[:2]; hh = .30; ww = hh * .105 / .60 * wd / h * 1.02; q = (u + .5) % 1 - .5; U = q / ww + .5; Z = 1 - (t - .24) / hh / 1.; on = (U > 0) & (U < 1) & (Z > 0) & (Z < 1) & crown; c = np.stack([ndi.map_coordinates(im[..., k], [Z[on] * h - .5, U[on] * wd - .5], order=1) for k in range(4)], 1); al = c[:, 3:]; r['rgb'][on] = r['rgb'][on] * (1 - al) + lin(c[:, :3]) * al; r['mask'][on] *= 1 - al[:, 0]
        r['n'] = bump(blur(H.astype(np.float32), .7) * p.den, 1.); r['rgb'] = enc(r['rgb']); return r
    return make
def helmetpaint(p):
    """Shell with stripes, a dark visor with a rubber lip, vents and the plates that hold the visor."""
    import gear
    S = p.src; y, x = np.mgrid[0:S, 0:S].astype(np.float32); u = (x + .5) / S; v = 1 - (y + .5) / S; t = v * 1.03 - .03; az = ((u * 360 + 180) % 360) - 180; low = gear.helmet_low(np.radians(az)); el = low + (90 - low) * np.clip(t, 0, 1); f = gear.helmet_visor(az, el); vis = step(1.04, .97, f); lip = step(1.75, 1.6, f) * (1 - vis); rgb = np.full((S, S, 3), .5, np.float32); mask = np.ones((S, S), np.float32); w0 = np.abs(az) * np.cos(np.radians(el)); band = lambda c, h, d: step(h + .35, h - .35, np.abs(d - c))
    top = el > 14; s1 = band(17, 5.0, w0) * top; s2 = band(25.5, 1.1, w0) * top; sw = band(0, 3.6, el + 24 - (np.abs(az) - 50) * .16) * (np.abs(az) > 48) + band(0, .9, el + 31 - (np.abs(az) - 50) * .16) * (np.abs(az) > 48); w = np.clip(np.maximum(np.maximum(s1, s2), sw), 0, 1) * (lip + vis < .01); rgb = rgb * (1 - w[..., None]) + .80 * w[..., None]; mask = mask * (1 - w)
    vent = sum(step(1.1, .9, (np.abs(az - s * 15) / 5.5) ** 3 + (np.abs(el - 47) / 2.2) ** 3) + step(1.1, .9, (np.abs(az - s * 24) / 7) ** 3 + (np.abs(el + 33) / 1.6) ** 3) for s in (1, -1)); disc = sum(step(1.05, .98, np.hypot((az - s * 90) / 9, (el - 3) / 9)) for s in (1, -1)); ring = disc * step(.62, .70, np.hypot((np.abs(az) - 90) / 9, (el - 3) / 9)) ; dark = np.clip(vis + lip + vent + (t < .004), 0, 1); rgb = rgb * (1 - .72 * disc * (1 - vis))[..., None] * (1 - .25 * ring)[..., None]; rgb = rgb * (1 - dark[..., None]) + np.where(vis[..., None] > .5, .010, .020) * dark[..., None]; mask = mask * (1 - dark) * (1 - .8 * disc); H = .0016 * lip - .0014 * vent; return dict(rgb=enc(rgb).astype(np.float32), mask=mask.astype(np.float32), n=bump(blur(H.astype(np.float32), 1.) * p.den, .8))
def straw(band=0x1d1b1a):
    """Fine straw plait with a dark ribbon."""
    def make(p):
        I, X = p.pos(); m = I >= 0; S = p.src; Q = X[m]; y0, y1 = np.percentile(Q[:, 1], [2, 100]); r = np.hypot(X[..., 0], X[..., 2] - np.median(Q[:, 2])); we = np.sin(X[..., 0] * 2 * np.pi / .0042) * np.sin(X[..., 2] * 2 * np.pi / .0042); we2 = np.sin(np.arctan2(X[..., 0], X[..., 2] - np.median(Q[:, 2])) * 150) * np.sin(X[..., 1] * 2 * np.pi / .0042); side = np.abs(p.nrm()[..., 1]) < .55; w = np.where(side, we2, we); b = step(y0 + .012, y0 + .014, X[..., 1]) * step(y0 + .044, y0 + .042, X[..., 1]) * side; rgb = (.5 * (1 + .14 * w))[..., None] * np.ones(3); c = lin(hexc(band)); rgb = rgb * (1 - b[..., None]) + c * b[..., None]; return dict(rgb=enc(rgb).astype(np.float32), mask=(1 - b).astype(np.float32), n=bump(((w * .0003 * (1 - b)) + .0010 * b).astype(np.float32) * p.den, 1.))
    return make

# ---------------------------------------------------------------- hair
def afro(path='hair/afro01', seed=9):
    """Tight curls. One shell carries the height of every coil (the copies made by gear.curls show only what is higher than they are), the other is the dark mass
    behind it; the loose cards keep the tips of their photographed tufts."""
    def make(p):
        from scipy.spatial import cKDTree
        S = p.src; o = 3; g = mh.garment(f'{path}/afro01'); part = np.full(len(g['F']), 2)
        for i, f in enumerate(W.geo_parts(g)[:2]): part[f] = i
        I, X = p.pos(); zone = np.where(I >= 0, part[np.where(I >= 0, I % len(p.FT), 0)], -1); a = load(f'{path}/afro_diffuse.png', S, 'RGBA'); r = rnd(seed); wide = ndi.gaussian_filter(r.random((S, S)).astype(np.float32), 7); wide = (wide - wide.mean()) / wide.std(); fine = ndi.gaussian_filter(r.random((S, S)).astype(np.float32), 2.2); fine = (fine - fine.mean()) / fine.std(); rim = np.ones((S, S), np.float32)
        for j in (0, 1):
            F = g['F'][part == j]; e, k = np.unique(np.sort(np.stack([F, np.roll(F, -1, 1)], -1).reshape(-1, 2), 1), axis=0, return_counts=True); b = p.P[e[k == 1]]; q = np.concatenate([b[:, 0] * (1 - u) + b[:, 1] * u for u in np.linspace(0, 1, 8)]); m = zone == j; rim[m] = cKDTree(q).query(X[m])[0]
        edge = np.clip((rim + .0022 * fine - .001) / .013, 0, 1); im = Image.new('L', (S * o, S * o), 40); D = ImageDraw.Draw(im)
        for z, n in ((0, 15000), (1, 19000)):
            ys, xs = np.nonzero(ndi.binary_dilation(zone == z, iterations=8)); i = r.integers(0, len(ys), n); u = np.clip(r.random(n) + .13 * wide[ys[i], xs[i]], 0, 1); order = np.argsort(u); R = r.uniform(2.7, 5.6, n) * o; t0 = r.uniform(0, 360, n); ex = r.uniform(200, 350, n); sq = r.uniform(.6, 1., n)
            for k in order: x, y = xs[i[k]] * o, ys[i[k]] * o; D.arc([x - R[k], y - R[k] * sq[k], x + R[k], y + R[k] * sq[k]], t0[k], t0[k] + ex[k], fill=int(255 * (.44 + .56 * u[k])), width=5)
        h = np.asarray(im.resize((S, S), Image.BOX), np.float32) / 255; up = np.clip((h - .30) / .70, 0, 1); cards = zone == 2; L = lum(lin(a[..., :3])); lo = np.median(L[cards & (a[..., 3] > .3)]); row = np.arange(S)[:, None] * 1024 / S; t = np.where(row < 696, (row - 545) / 145, (row - 702) / 322); tip = step(.60, .30, t)
        v = np.where(cards, np.clip(.72 * np.clip(L / lo, .3, 3.) ** .4, .45, 1.05), np.where(zone == 1, .20 + .95 * up ** 1.3, .16 + .42 * up)); mask = np.where(cards, a[..., 3] * tip, np.where(zone == 1, h * edge ** .6, np.clip(edge * 1.6, 0, 1) * .98)); far = ndi.distance_transform_edt(zone < 0, return_distances=False, return_indices=True); v = v[far[0], far[1]]; mask = np.where(ndi.binary_dilation(zone >= 0, iterations=3), mask[far[0], far[1]], 0)
        return dict(rgb=enc(np.repeat((.5 * v)[..., None], 3, -1)).astype(np.float32), mask=mask.astype(np.float32), n=bump(blur((up * 1.5).astype(np.float32), .7), 2.2), cut=True)
    return make
# ---------------------------------------------------------------- faces
def strokes(p, zone, flow, per_cm2, long, wide=1., seed=1, curl=.35, over=2):
    """Draws single hairs on the texels of a piece. `zone` = density on the texels, `flow(X)` = wanted direction in space. Returns opacity and the tone of the hair on top."""
    I, X = p.pos(); S = p.src; g = rnd(seed); u = np.stack([ndi.sobel(X[..., k], 1) / 8 for k in range(3)], -1); v = np.stack([ndi.sobel(X[..., k], 0) / 8 for k in range(3)], -1); inner = ndi.binary_erosion(I >= 0, iterations=3); w = zone * inner; area = np.linalg.norm(np.cross(u, v), axis=-1) * 1e4 # cm2 per texel
    q = (w * area * per_cm2).ravel(); n = int(q.sum()); 
    if n < 1: return np.zeros((S, S), np.float32), np.ones((S, S), np.float32)
    i = np.searchsorted(np.cumsum(q), g.random(n) * q.sum()); ys, xs = np.unravel_index(np.minimum(i, S * S - 1), (S, S)); U, V_ = u[ys, xs], v[ys, xs]; W_ = flow(X[ys, xs]); W_ = W_ / np.maximum(np.linalg.norm(W_, axis=1, keepdims=True), 1e-9); a, b, c = (U * U).sum(1), (U * V_).sum(1), (V_ * V_).sum(1); det = np.maximum(a * c - b * b, 1e-16); e, f = (U * W_).sum(1), (V_ * W_).sum(1); d = np.stack([(c * e - b * f) / det, (a * f - b * e) / det], 1); l = np.linalg.norm(d, axis=1, keepdims=True); d = d / np.maximum(l, 1e-9); px = 1 / np.sqrt(np.maximum(np.sqrt(a * c), 1e-14)); L = np.minimum(long * px * (.6 + .8 * g.random(n)), 160); t = g.normal(0, curl, n); d = np.stack([d[:, 0] * np.cos(t) - d[:, 1] * np.sin(t), d[:, 0] * np.sin(t) + d[:, 1] * np.cos(t)], 1); bend = g.normal(0, curl * .8, n); o = over; bx, by = np.nonzero(w.any(0))[0], np.nonzero(w.any(1))[0]; cx, cy = max(0, bx[0] - 60), max(0, by[0] - 60); cw, ch = min(S, bx[-1] + 61) - cx, min(S, by[-1] + 61) - cy; im = Image.new('L', (cw * o, ch * o), 0); tone = Image.new('L', (cw * o, ch * o), 128); D, T = ImageDraw.Draw(im), ImageDraw.Draw(tone); r0 = np.stack([xs - cx + g.random(n), ys - cy + g.random(n)], 1); nrm = np.stack([-d[:, 1], d[:, 0]], 1); m = r0 + d * (L * .5)[:, None]; end = r0 + (d + nrm * bend[:, None] * .5) * L[:, None]; al = (150 + 105 * g.random(n)).astype(int); to = np.clip(128 + g.normal(0, 34, n), 40, 235).astype(int); ww = max(1, int(round(wide * o)))
    for k in range(n): z = [tuple(r0[k] * o), tuple(m[k] * o), tuple(end[k] * o)]; D.line(z, fill=int(al[k]), width=ww); T.line(z, fill=int(to[k]), width=ww + 1)
    def f(j, d): a = np.full((S, S), d, np.float32); a[cy:cy + ch, cx:cx + cw] = np.asarray(j.resize((cw, ch), Image.BOX), np.float32); return a
    al, to = f(im, 0) / 255, f(tone, 128) / 128
    if inner.any(): k = (I >= 0) & ~inner; d, (yy, xx) = ndi.distance_transform_edt(~inner, return_indices=True); k &= d < 7; al[k] = np.maximum(al[k], al[yy[k], xx[k]]); to[k] = to[yy[k], xx[k]] # up to the very edge of the piece: the next one goes on from there
    return al, to
def _lay(r, al, tone, gloss=.10):
    """Hair over skin: colour of the hair, small relief."""
    r['rgb'] = (r['rgb'] * (1 - al[..., None]) + (tone * al)[..., None]).astype(np.float32); r['acc'] = np.maximum(r['acc'], al).astype(np.float32); r['n'] = r['n'] * (1 - .5 * al[..., None]) + bump(al * tone, gloss)
def soft(p, v, s):
    """A value of the vertices on the texels, blurred without fading at the border of the piece."""
    I, a = p.pos(np.asarray(v, float)[:, None]); return mblur(a[..., 0], I >= 0, s)
def _face(V): P = V[:mh.NBODY]; return P, (mh.cube(V, 'l-eye') + mh.cube(V, 'r-eye')) / 2
def beard(kind='cheia', dense=1., tone=.9, V=None, seed=11, long=None):
    """Beard drawn hair by hair: down the cheeks, forward on the chin, outwards on the upper lip."""
    def paint(r):
        import gear
        p = r['p']; v = W.Vm if V is None else V; P, e = _face(v); z = gear.beard_zone(v, kind); z[gear.EARC] = 0; k = np.clip(soft(p, z, 4), 0, 1); mo = e[1] - .066
        def flow(X): s = np.sign(X[:, 0]); lip = np.exp(-((X[:, 1] - mo - .010) / .010) ** 2) * (np.abs(X[:, 0]) < .042) * (X[:, 2] > e[2] - .02); return np.stack([s * (1.1 * lip - .10), -np.ones(len(X)) * (1 - .35 * lip), .25 - .3 * lip], 1)
        al, t = strokes(p, k ** 1.3, flow, 95 * dense, (.0085 if kind != 'bigode' else .0075) if long is None else long, 1.1, seed); b = step(.25, 1., k) * min(dense, 1.) * .55; a = np.clip(1 - (1 - al) * (1 - b), 0, 1) * step(.02, .10, k); _lay(r, a, tone * t)
    return paint
def stubble(amount=.5, seed=21, kind='cheia'):
    """Shaved skin a day or two later: fine short hairs over a faint shadow."""
    def paint(r):
        import gear
        p = r['p']; z = gear.beard_zone(W.Vm, kind); z[gear.EARC] = 0; k = np.clip(soft(p, z, 9), 0, 1); al, t = strokes(p, k, lambda X: np.stack([np.zeros(len(X)), -np.ones(len(X)), np.zeros(len(X)) + .2], 1), 70, .0015 + .0012 * amount, .8, seed, .6); b = k * .20 * amount; r['rgb'] = (r['rgb'] * (1 - b[..., None] * np.array([1.05, .88, .70], np.float32))).astype(np.float32); a = al * (.25 + .45 * amount); r['rgb'] = (r['rgb'] * (1 - a[..., None]) + (.95 * t * a)[..., None]).astype(np.float32); r['acc'] = np.maximum(r['acc'], a).astype(np.float32)
    return paint
def buzz(tone=.9, line=.010, seed=31, amount=1., long=.0032, sides=1.):
    """Hair cut down to a few millimetres, stroke by stroke from the crown outwards, with a natural hairline and sideburns."""
    def paint(r):
        import gear
        p = r['p']; V = W.Vm if p.P[:, 1].max() > W.Vf[:mh.NBODY, 1].max() + .02 else W.Vf; P, e = _face(V); y = P[:, 1] - e[1]; ax = np.abs(P[:, 0]); zf = P[(ax < .02) & (y > .02) & (y < .06)][:, 2].max(); az = P[:, 2] - zf; ears = np.zeros(mh.NBODY); ears[gear.EARC] = 1; ed = ndi.gaussian_filter1d(np.interp(np.linspace(-.24, .02, 200), [-.24, -.20, -.150, -.120, -.105, -.088, -.070, -.058, -.040, -.020, .02], [-.085, -.085, -.070, -.030, .000, -.012, -.030, .012, .040, .058 + line, .062 + line]), 3); lim = np.interp(az, np.linspace(-.24, .02, 200), ed); wide = np.interp(az, [-.2, -.09, -.06, 0], [.030, .020, .010, .010]); k = step(-.3, 1., (y - lim) / wide); skull = np.unique(np.r_[np.nonzero((y > .030) | (az < -.10))[0]]); keep = np.zeros(mh.NBODY); keep[skull] = 1; tip = np.zeros(mh.NBODY); lob = P[gear.EARS]; k = np.where((ears > 0) & (y < .034) & (ax > np.interp(az, [-.13, -.08], [.066, .070])), 0, k) # the ears themselves stay bare
        k = np.clip(soft(p, k, 5), 0, 1) * amount; top = np.array([0, P[:, 1].max(), e[2] - .125]); flow = lambda X: (X - top) * [1., .8, 1.] + [0, 0, .02]; al, t = strokes(p, k, flow, 120, long, 1., seed, .3); b = step(.1, 1., k) * .62; a = np.clip(1 - (1 - al * .85) * (1 - b), 0, 1) * step(.02, .15, k) * .96; _lay(r, a, tone * t, .07)
    return paint
def makeup(lips=None, amount=.5, shadow=0., liner=.0, V=None):
    """Lipstick (multiplied over the lips) and eye shadow."""
    def paint(r):
        p = r['p']; v = W.Vf if V is None else V; P = v[:mh.NBODY]; e = (mh.cube(v, 'l-eye') + mh.cube(v, 'r-eye')) / 2
        if lips is not None: i, d = mh.target('mouth/mouth-lowerlip-volume-incr'); j, f = mh.target('mouth/mouth-upperlip-volume-incr'); w = np.zeros(mh.NV); w[i] = np.linalg.norm(d, axis=1) / np.linalg.norm(d, axis=1).max(); q = np.zeros(mh.NV); q[j] = np.linalg.norm(f, axis=1) / np.linalg.norm(f, axis=1).max(); k = np.clip(np.maximum(w, q)[:mh.NBODY], 0, 1); k = blur(p.pos(k[:, None])[1][..., 0], 3); L = lum(r['rgb']); red = r['rgb'][..., 0] / np.maximum(r['rgb'][..., 1], .02); a = (step(.25, .6, k) * step(1.02, 1.28, red) * amount)[..., None]; r['rgb'] = (r['rgb'] * (1 - a) + a * r['rgb'] * (np.array(lips, np.float32))).astype(np.float32)
        if shadow: ex, ey = np.abs(P[:, 0]) - .031, P[:, 1] - e[1]; k = step(1.3, .6, np.hypot(ex / .021, (ey - .010) / .010)); k = blur(p.pos(k[:, None])[1][..., 0], 4)[..., None]; r['rgb'] = (r['rgb'] * (1 - k * shadow * np.array([.45, .55, .5], np.float32))).astype(np.float32)
    return paint
def freckles(n=230, seed=5, strength=.17):
    def paint(r):
        p = r['p']; I, X = p.pos(); V = W.Vf; e = (mh.cube(V, 'l-eye') + mh.cube(V, 'r-eye')) / 2; k = step(1.3, .5, np.hypot(X[..., 0] / .052, (X[..., 1] - e[1] + .022) / .020)) * (X[..., 2] > e[2] - .02) * (I >= 0); ys, xs = np.nonzero(k > .05); g = rnd(seed)
        if len(ys) < n: return
        i = g.choice(len(ys), n * 6, p=k[ys, xs] / k[ys, xs].sum()); a = np.zeros(I.shape, np.float32)
        for j in i[:n]: a[ys[j], xs[j]] += .4 + g.random()
        a = np.clip(ndi.gaussian_filter(a, 1.05) * 6.5, 0, 1) * strength; r['rgb'] = (r['rgb'] * (1 - a[..., None] * np.array([.7, 1., 1.15], np.float32))).astype(np.float32)
    return paint
def scar(a, b, width=.0011, V=None):
    """Thin pale scar between two points given from the eye line (x left, y up)."""
    def paint(r):
        p = r['p']; I, X = p.pos(); v = W.Vm if V is None else V; e = (mh.cube(v, 'l-eye') + mh.cube(v, 'r-eye')) / 2; q = np.stack([X[..., 0], X[..., 1] - e[1]], -1); A_, B_ = np.array(a), np.array(b); t = np.clip(((q - A_) @ (B_ - A_)) / ((B_ - A_) @ (B_ - A_)), 0, 1); d = np.linalg.norm(q - A_ - t[..., None] * (B_ - A_), axis=-1); k = np.exp(-(d / width) ** 2) * (X[..., 2] > e[2] - .04) * (I >= 0); r['rgb'] = (r['rgb'] * (1 + k[..., None] * np.array([.22, .10, .08], np.float32))).astype(np.float32); r['acc'] = (r['acc'] * (1 - k)).astype(np.float32); r['n'] = r['n'] + bump(blur(k.astype(np.float32), .8), -.5)
    return paint

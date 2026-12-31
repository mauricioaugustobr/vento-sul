"""3D-aligned 1024x1024 multi-layer PBR texture baker for all 9 cast members (layers 23..31).

Reads:
  - Clean 1e0307d source sheets in tools/people/.cache/rostos/src/
  - Sculpted geometry bake packets (.npz) exported by herois.py
Writes:
  - public/assets/p/t{1024,512,256}/{23..31}{c,n}.webp

Channel packing (read by src/gfx/textures.ts & src/gfx/glsl.ts):
  {id}c.webp (sRGB RGB): delighted 3-zone biological albedo (matched to bodyF/bodyM neck tone)
  {id}n.webp (5 stacked 1024x1024 greyscale strips):
    strip 0 (tn.r): tangent normal X (-dH/du)
    strip 1 (tn.g): tangent normal Y (+dH/dv)
    strip 2 (tn.b): baked 3D raytraced AO + anatomical crevice AO + pore micro-cavity!
    strip 3 (tc.a): skin tint mask (1 = takes character skin slot color, 0 = literal albedo)
    strip 4 (tn.a): hair / brow / buzz / beard / mustache follicle mask (takes hair slot color)
"""
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

from herois import HERO_LAYER, FACE_SRC_LAYER, SKULL_SRC_LAYER, FACE_REMAP, SKULL_REMAP, EYE_CX

ROOT = Path(__file__).resolve().parents[2]
CACHE = Path(__file__).resolve().parent / '.cache' / 'rostos'
SRC = CACHE / 'src'
OUT_BASE = ROOT / 'public' / 'assets' / 'p'

S = 1024

# Per-character photographic PBR & grooming specifications.
# Téo (23) and Nando (24) retain their exact approved v5 settings.
CAST_SPEC = {
    'teo': dict(
        female=True, dark=False, age=31, seed=2301, epicanthus=False, legacy_v5=True,
        brow_x=[10.5, 18.0, 28.0, 38.0, 44.5, 53.0],
        brow_y=[10.0, 11.9, 14.1, 15.6, 15.5, 12.6],
        brow_w=[ 2.9,  3.1,  2.7,  2.3,  1.8,  1.0],
        brow_count=3400, brow_len=3.8, brow_stroke_w=0.17, brow_max=0.86,
        hair_style='teo', beard_style=None, freckles=110, moles=[(33.5, -35.0)],
    ),
    'nando': dict(
        female=False, dark=False, age=33, seed=2409, epicanthus=False, legacy_v5=True,
        brow_x=[ 9.5, 18.0, 28.0, 37.5, 45.0, 53.0],
        brow_y=[ 7.4,  8.9, 10.2, 10.4,  9.6,  7.4],
        brow_w=[ 3.9,  4.1,  3.8,  3.4,  2.7,  1.6],
        brow_count=4200, brow_len=4.3, brow_stroke_w=0.20, brow_max=0.92,
        hair_style='nando', beard_style='nando', freckles=55, moles=[(-36.0, -28.0)],
    ),
    'binho': dict(
        female=False, dark=True, age=24, seed=2503, epicanthus=False, legacy_v5=False,
        brow_x=[10.0, 18.5, 28.5, 38.0, 46.0, 54.0],
        brow_y=[ 7.2,  8.6, 10.4,  9.8,  8.8,  6.8],
        brow_w=[ 3.5,  3.7,  3.4,  3.0,  2.4,  1.4],
        brow_count=3900, brow_len=4.0, brow_stroke_w=0.19, brow_max=0.90,
        hair_style='afro_fade', beard_style='goatee', freckles=0, moles=[(29.0, -32.0)],
        nostril_x=9.6,
    ),
    'zefa': dict(
        female=True, dark=True, age=67, seed=2607, epicanthus=False, legacy_v5=False,
        brow_x=[14.5, 22.0, 30.0, 38.5, 46.5, 55.0],
        brow_y=[10.4, 13.6, 17.4, 18.2, 15.6, 11.6],
        brow_w=[ 2.4,  2.6,  2.3,  1.9,  1.5,  0.9],
        brow_count=3100, brow_len=3.6, brow_stroke_w=0.16, brow_max=0.78,
        hair_style='coque', beard_style=None, freckles=0, moles=[(-28.0, -38.0), (36.0, -26.0)],
        nostril_x=9.5,
    ),
    'kenji': dict(
        female=False, dark=False, age=45, seed=2711, epicanthus=True, legacy_v5=False,
        brow_x=[10.0, 19.0, 29.0, 38.0, 46.5, 54.5],
        brow_y=[ 5.8,  8.6, 11.2, 12.5, 13.1, 12.0],
        brow_w=[ 3.2,  3.4,  3.1,  2.7,  2.2,  1.3],
        brow_count=3700, brow_len=4.0, brow_stroke_w=0.18, brow_max=0.88,
        hair_style='short_sideburn', beard_style='light_stubble', freckles=18, moles=[(38.0, -34.0)],
        nostril_x=9.1,
    ),
    'iara': dict(
        female=True, dark=True, age=39, seed=2819, epicanthus=False, legacy_v5=False,
        brow_x=[ 9.5, 18.0, 28.5, 38.0, 46.0, 54.5],
        brow_y=[ 9.8, 12.4, 15.5, 16.5, 14.8,  9.2],
        brow_w=[ 2.8,  3.0,  2.6,  2.2,  1.7,  1.0],
        brow_count=3500, brow_len=3.8, brow_stroke_w=0.17, brow_max=0.86,
        hair_style='coque', beard_style=None, freckles=24, moles=[(-31.5, -24.0)],
        nostril_x=8.7,
    ),
    'valadares': dict(
        female=False, dark=False, age=58, seed=2927, epicanthus=False, legacy_v5=False,
        brow_x=[ 9.0, 18.0, 28.5, 38.0, 46.5, 54.5],
        brow_y=[ 7.2,  9.8, 11.2, 11.8, 11.4,  8.0],
        brow_w=[ 3.4,  3.6,  3.4,  3.0,  2.3,  1.4],
        brow_count=3700, brow_len=4.2, brow_stroke_w=0.19, brow_max=0.86,
        hair_style='short_sideburn', beard_style='mustache', freckles=32, moles=[(41.0, -30.0)],
        nostril_x=8.4,
    ),
    'brito': dict(
        female=False, dark=False, age=42, seed=3037, epicanthus=False, legacy_v5=False,
        brow_x=[ 7.0, 16.5, 27.5, 37.5, 46.0, 54.5],
        brow_y=[ 4.8,  6.8,  8.2,  7.6,  8.0,  7.6],
        brow_w=[ 4.1,  4.3,  4.0,  3.6,  2.9,  1.8],
        brow_count=4400, brow_len=4.4, brow_stroke_w=0.21, brow_max=0.92,
        hair_style='buzz', beard_style='full_heavy', freckles=22, moles=[],
        scar=((-52.0, 32.0), (-36.0, -12.0)),
        nostril_x=9.5,
    ),
    'dico': dict(
        female=False, dark=False, age=51, seed=3149, epicanthus=False, legacy_v5=False,
        brow_x=[ 9.0, 18.0, 28.5, 38.0, 46.5, 55.0],
        brow_y=[ 7.2,  9.4, 11.1, 12.2, 12.8, 10.4],
        brow_w=[ 3.3,  3.5,  3.2,  2.8,  2.2,  1.3],
        brow_count=3600, brow_len=4.1, brow_stroke_w=0.19, brow_max=0.88,
        hair_style='short_sideburn', beard_style='mustache_stubble', freckles=40, moles=[(-34.0, -36.0)],
        nostril_x=9.3,
    ),
}


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def bell(x, y=0.0):
    return np.exp(-(x * x + y * y))


def blur(img, sigma):
    if img.ndim == 3:
        return np.stack([ndi.gaussian_filter(img[..., c], sigma, mode='nearest') for c in range(img.shape[2])], -1)
    return ndi.gaussian_filter(img, sigma, mode='nearest')


def dilate_island(arr, valid):
    """Fill outside UV islands by nearest-pixel bleed so mipmaps never pull dark border texels."""
    _, idx = ndi.distance_transform_edt(~valid, return_indices=True)
    if arr.ndim == 3:
        return arr[idx[0], idx[1], :]
    return arr[idx[0], idx[1]]


def bump_tangent(height_mm, px_per_mm, strength=1.0):
    """Convert a height field (mm) to tangent-space normal XY matching glsl.ts nmap() & wardrobe.py."""
    h_px = height_mm * px_per_mm
    gx = ndi.sobel(h_px, axis=1) / 8.0
    gy = ndi.sobel(h_px, axis=0) / 8.0
    nx = -gx * strength
    ny = gy * strength
    inv = 1.0 / np.sqrt(1.0 + nx * nx + ny * ny)
    return nx * inv, ny * inv


def rasterize_head(pkt):
    """Vectorized barycentric rasterization of 3D pos(mm), normal, AO, and face/skull flags onto 1024x1024."""
    pos = pkt['pos']
    nor = pkt['nor']
    uv = pkt['uv']
    occ = pkt['occ']
    tris = pkt['tris']
    is_face_tri = pkt['is_face_tri']

    pos_map = np.zeros((S, S, 3), np.float32)
    nor_map = np.zeros((S, S, 3), np.float32)
    occ_map = np.ones((S, S), np.float32)
    face_map = np.zeros((S, S), np.float32)
    valid = np.zeros((S, S), bool)

    u_px = uv[:, 0] * S - 0.5
    v_px = uv[:, 1] * S - 0.5

    for ti in range(len(tris)):
        i0, i1, i2 = tris[ti]
        x0, y0 = u_px[i0], v_px[i0]
        x1, y1 = u_px[i1], v_px[i1]
        x2, y2 = u_px[i2], v_px[i2]
        minx = max(0, int(np.floor(min(x0, x1, x2))))
        maxx = min(S - 1, int(np.ceil(max(x0, x1, x2))))
        miny = max(0, int(np.floor(min(y0, y1, y2))))
        maxy = min(S - 1, int(np.ceil(max(y0, y1, y2))))
        if minx > maxx or miny > maxy:
            continue
        det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(det) < 1e-7:
            continue
        inv_det = 1.0 / det
        xs = np.arange(minx, maxx + 1, dtype=np.float32)[None, :]
        ys = np.arange(miny, maxy + 1, dtype=np.float32)[:, None]
        w0 = ((y1 - y2) * (xs - x2) + (x2 - x1) * (ys - y2)) * inv_det
        w1 = ((y2 - y0) * (xs - x2) + (x0 - x2) * (ys - y2)) * inv_det
        w2 = 1.0 - w0 - w1
        inside = (w0 >= -1e-3) & (w1 >= -1e-3) & (w2 >= -1e-3)
        if not inside.any():
            continue
        ry, rx = np.nonzero(inside)
        py = miny + ry
        px = minx + rx
        a, b, c = w0[ry, rx], w1[ry, rx], w2[ry, rx]
        pos_map[py, px] = a[:, None] * pos[i0] + b[:, None] * pos[i1] + c[:, None] * pos[i2]
        nn = a[:, None] * nor[i0] + b[:, None] * nor[i1] + c[:, None] * nor[i2]
        nn /= np.maximum(1e-6, np.linalg.norm(nn, axis=1, keepdims=True))
        nor_map[py, px] = nn
        occ_map[py, px] = a * occ[i0] + b * occ[i1] + c * occ[i2]
        face_map[py, px] = 1.0 if is_face_tri[ti] else 0.0
        valid[py, px] = True

    return pos_map, nor_map, occ_map, face_map, valid


def resample_from_source(src_img, remap):
    """Inverse-map destination (u', v') pixels back into clean 1e0307d source sheet coordinates."""
    u0, v0, scale, du0, dv0 = remap
    gy, gx = np.mgrid[0:S, 0:S].astype(np.float32)
    u_dst = (gx + 0.5) / S
    v_dst = (gy + 0.5) / S
    u_src = (u_dst - du0) / scale + u0
    v_src = (v_dst - dv0) / scale + v0
    sx = np.clip(u_src * S - 0.5, 0.0, S - 1.001)
    sy = np.clip(v_src * S - 0.5, 0.0, S - 1.001)
    if src_img.ndim == 3:
        return np.stack([ndi.map_coordinates(src_img[..., c].astype(np.float32), [sy, sx], order=1, mode='nearest') for c in range(src_img.shape[2])], -1)
    return ndi.map_coordinates(src_img.astype(np.float32), [sy, sx], order=1, mode='nearest')


def load_5strip(path):
    raw = np.asarray(Image.open(path).convert('L'), np.float32) / 255.0
    return [raw[i * S:(i + 1) * S, :] for i in range(5)]


def fbm_2d(shape, sigmas, weights, seed):
    rng = np.random.default_rng(seed)
    out = np.zeros(shape, np.float32)
    for sig, w in zip(sigmas, weights):
        n = ndi.gaussian_filter(rng.standard_normal(shape).astype(np.float32), sig, mode='wrap')
        out += w * (n / max(1e-5, float(n.std())))
    return out


def voronoi_pores(shape, cell_px, seed):
    """Fast tiled cellular pore & fine micro-line heightfield (0..1, pits near 0, ridges near 1)."""
    h, w = shape
    rng = np.random.default_rng(seed)
    gy, gx = max(4, int(round(h / cell_px))), max(4, int(round(w / cell_px)))
    cy, cx = np.mgrid[0:gy, 0:gx].astype(np.float32)
    py = (cy + 0.15 + 0.70 * rng.random((gy, gx)).astype(np.float32)) * (h / gy)
    px = (cx + 0.15 + 0.70 * rng.random((gy, gx)).astype(np.float32)) * (w / gx)
    depth = np.where(rng.random((gy, gx)) < 0.58, 0.45 + 0.55 * rng.random((gy, gx)), 0.12).astype(np.float32)

    pts = np.column_stack([py.ravel(), px.ravel()])
    tree = cKDTree(pts)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    q = np.column_stack([yy.ravel(), xx.ravel()])
    dists, idxs = tree.query(q, k=2, workers=-1)
    d1 = (dists[:, 0] / cell_px).reshape(h, w)
    d2 = (dists[:, 1] / cell_px).reshape(h, w)
    dp = depth.ravel()[idxs[:, 0]].reshape(h, w)

    micro_groove = smooth(0.0, 0.24, d2 - d1)
    pore_pit = dp * np.exp(-((d1 / 0.22) ** 2))
    height = 0.58 + 0.28 * micro_groove - 0.58 * pore_pit
    cavity = np.clip(1.0 - 0.36 * pore_pit - 0.08 * (1.0 - micro_groove), 0.55, 1.0)
    return height.astype(np.float32), cavity.astype(np.float32)


def paint_hair_strokes(X, valid, mask_fn, flow_fn, count, length_mm, width_mm, seed, px_per_mm=3.7):
    """Paint crisp individual hair strokes (brows, beards, mustaches, buzz) directly in 3D-mapped UV space."""
    rng = np.random.default_rng(seed)
    mask_map = mask_fn(X) * valid
    ys, xs = np.nonzero(mask_map > 0.08)
    if not len(ys):
        return np.zeros((S, S), np.float32), np.zeros((S, S), np.float32)

    probs = mask_map[ys, xs].astype(np.float64)
    probs /= probs.sum()
    chosen = rng.choice(len(ys), size=count, replace=True, p=probs)

    y0, y1 = max(0, int(ys.min()) - 20), min(S, int(ys.max()) + 20)
    x0, x1 = max(0, int(xs.min()) - 20), min(S, int(xs.max()) + 20)
    sub_v = valid[y0:y1, x0:x1]
    sy, sx = np.nonzero(sub_v)
    sub_pts = X[y0 + sy, x0 + sx]
    tree = cKDTree(sub_pts)

    alpha = np.zeros((S, S), np.float32)
    relief = np.zeros((S, S), np.float32)

    n_steps = 8
    starts = X[ys[chosen], xs[chosen]]
    strengths = mask_map[ys[chosen], xs[chosen]]
    lengths = length_mm * rng.uniform(0.55, 1.25, count) * (0.55 + 0.45 * strengths)
    widths = np.maximum(0.62, width_mm * px_per_mm * rng.uniform(0.7, 1.25, count))
    shades = rng.uniform(0.55, 1.0, count) * np.clip(strengths * 1.35, 0.25, 1.0)
    curl = rng.normal(0.0, 0.16, (count, 3)).astype(np.float32)

    pts_3d = np.empty((count, n_steps, 3), np.float32)
    cur = starts.copy()
    for step_i in range(n_steps):
        pts_3d[:, step_i, :] = cur
        if step_i + 1 < n_steps:
            fl = flow_fn(cur)
            fl = fl + curl * (step_i / n_steps)
            fl /= np.maximum(1e-6, np.linalg.norm(fl, axis=1, keepdims=True))
            cur = cur + fl * (lengths[:, None] / (n_steps - 1))

    dists, idxs = tree.query(pts_3d.reshape(-1, 3), distance_upper_bound=3.5, workers=-1)
    ok = np.isfinite(dists).reshape(count, n_steps)
    idxs = np.minimum(idxs, len(sy) - 1).reshape(count, n_steps)
    uv_y = (y0 + sy[idxs]).astype(np.float32)
    uv_x = (x0 + sx[idxs]).astype(np.float32)

    for i in range(count):
        if ok[i].sum() < 3:
            continue
        rad = float(widths[i])
        sh = float(shades[i])
        for k in range(n_steps - 1):
            if not (ok[i, k] and ok[i, k + 1]):
                continue
            ay, ax = uv_y[i, k], uv_x[i, k]
            by, bx = uv_y[i, k + 1], uv_x[i, k + 1]
            if (by - ay) ** 2 + (bx - ax) ** 2 > 144.0:
                continue
            t_mid = (k + 0.5) / (n_steps - 1)
            taper = math.sin(math.pi * (0.08 + 0.84 * t_mid)) ** 0.55
            r_cur = max(0.55, rad * taper)
            seg_len = max(1, int(np.ceil(math.hypot(bx - ax, by - ay) * 1.4)))
            ts = np.linspace(0.0, 1.0, seg_len + 1)
            cy_s = ay + (by - ay) * ts
            cx_s = ax + (bx - ax) * ts
            r_int = int(math.ceil(r_cur + 1.0))
            for py_f, px_f in zip(cy_s, cx_s):
                iy0, iy1 = max(0, int(py_f) - r_int), min(S, int(py_f) + r_int + 1)
                ix0, ix1 = max(0, int(px_f) - r_int), min(S, int(px_f) + r_int + 1)
                dy = np.arange(iy0, iy1, dtype=np.float32)[:, None] - py_f
                dx = np.arange(ix0, ix1, dtype=np.float32)[None, :] - px_f
                w_p = np.exp(-((dx * dx + dy * dy) / (r_cur * r_cur))) * sh * taper
                alpha[iy0:iy1, ix0:ix1] = np.maximum(alpha[iy0:iy1, ix0:ix1], w_p)
                relief[iy0:iy1, ix0:ix1] = np.maximum(relief[iy0:iy1, ix0:ix1], w_p * 0.85)
    return np.clip(alpha, 0.0, 1.0), relief


def bake_hero(name):
    spec = CAST_SPEC[name]
    pkt = np.load(CACHE / f'{name}-bake.npz')
    pos_map, nor_map, occ_map, face_map, valid = rasterize_head(pkt)
    mouth, nose = float(pkt['marks'][0]), float(pkt['marks'][1])
    female = spec['female']
    dark = spec['dark']
    age = spec['age']
    s0 = spec['seed']
    layer = HERO_LAYER[name]
    eye_cx = EYE_CX[name]
    nostril_x = spec.get('nostril_x', 8.2 if female else 8.8)

    # 1) Resample clean 1e0307d source diffuse and 5-strip normal/mask sheets
    face_id = f'{FACE_SRC_LAYER[name]:02d}'
    skull_id = f'{SKULL_SRC_LAYER[name]:02d}'
    src_face_c = np.asarray(Image.open(SRC / f'{face_id}c.webp').convert('RGB'), np.float32) / 255.0
    src_face_n = load_5strip(SRC / f'{face_id}n.webp')
    src_skull_c = np.asarray(Image.open(SRC / f'{skull_id}c.webp').convert('RGB'), np.float32) / 255.0
    src_skull_n = load_5strip(SRC / f'{skull_id}n.webp')

    is_face = face_map > 0.5
    base_c = np.where(is_face[..., None], resample_from_source(src_face_c, FACE_REMAP[name]), resample_from_source(src_skull_c, SKULL_REMAP[name]))
    base_nx = np.where(is_face, resample_from_source(src_face_n[0], FACE_REMAP[name]), resample_from_source(src_skull_n[0], SKULL_REMAP[name])) * 2.0 - 1.0
    base_ny = np.where(is_face, resample_from_source(src_face_n[1], FACE_REMAP[name]), resample_from_source(src_skull_n[1], SKULL_REMAP[name])) * 2.0 - 1.0
    base_tint = np.where(is_face, resample_from_source(src_face_n[3], FACE_REMAP[name]), resample_from_source(src_skull_n[3], SKULL_REMAP[name]))
    base_hair = np.where(is_face, resample_from_source(src_face_n[4], FACE_REMAP[name]), resample_from_source(src_skull_n[4], SKULL_REMAP[name]))

    X = pos_map
    x, y, z = X[..., 0], X[..., 1], X[..., 2]
    ax = np.abs(x)
    front = smooth(-12.0, 12.0, z)

    # Target neutral skin diffuse matching bodyF (02c) / bodyM (03c) neck tone identically!
    target_skin = np.array([191.0, 195.0, 196.0], np.float32) / 255.0 if female else np.array([192.0, 197.0, 200.0], np.float32) / 255.0

    # Strict 3D ear protection (guarantees ZERO hair bleed inside ear concha/helix on every character!)
    ear_zone = valid & (ax > 63.0) & (y > -48.0) & (y < 28.0) & (z > -128.0) & (z < -48.0)
    ear_strict = np.maximum(
        smooth(67.2, 70.0, ax),
        smooth(63.8, 66.5, ax) * smooth(-118.0, -104.0, z) * smooth(-39.0, -47.0, z)
    ) * smooth(-44.0, -34.0, y) * smooth(24.5, 16.0, y)
    not_ear_map = 1.0 - np.clip(ear_strict, 0.0, 1.0)

    # 2) Clean & Delight the Base Albedo (erase face-vs-skull seams, blotchy shadows, old coral lips & ear hair bleed!)
    hair_orig = np.clip(base_hair, 0.0, 1.0) * not_ear_map
    base_c = base_c * not_ear_map[..., None] + (target_skin * np.array([1.01, 0.96, 0.95], np.float32))[None, None, :] * (1.0 - not_ear_map[..., None])

    fine_c = blur(base_c, 1.6)
    broad_c = blur(base_c, 18.0)
    hf_detail = base_c - fine_c

    eye_excl = bell((ax - eye_cx) / 14.5, y / 7.5) * front
    lip_u_d = np.hypot(ax / 24.5, (y - mouth) / 9.2)
    lip_excl = smooth(1.28, 0.72, lip_u_d) * smooth(10.0, 22.0, z)

    # Scalp hairline mask from source (for coque/ponytail/short01/short04 caps; buzz cut is generated fresh in 3D!)
    if spec['hair_style'] == 'buzz':
        scalp_w = np.zeros((S, S), np.float32)
    else:
        scalp_w = smooth(46.0, 72.0, y) * (1.0 - smooth(-18.0, 12.0, z) * smooth(66.0, 44.0, y))
        scalp_w = np.maximum(scalp_w, smooth(-24.0, -52.0, z) * smooth(-68.0, -35.0, y) * not_ear_map)
        if spec['hair_style'] in ('nando', 'short_sideburn'):
            temple_fade = smooth(42.0, 56.0, ax) * smooth(-36.0, 10.0, y) * smooth(68.0, 45.0, y) * smooth(-12.0, -32.0, z) * not_ear_map
            scalp_w = np.maximum(scalp_w, temple_fade * 0.90)
        scalp_w = np.clip(scalp_w, 0.0, 1.0)

    if spec['legacy_v5']:
        # Exact approved v5 delighting for Téo & Nando
        skin_clean_w = valid * (1.0 - 0.96 * eye_excl) * (1.0 - 0.95 * lip_excl) * (1.0 - 0.90 * np.clip(hair_orig * scalp_w, 0.0, 1.0))
        if not female:
            old_beard_region = smooth(-8.0, -24.0, y) * smooth(-58.0, -20.0, z) * (1.0 - ear_zone.astype(np.float32))
            skin_clean_w = np.maximum(skin_clean_w, valid * old_beard_region * (1.0 - 0.95 * eye_excl))
            skin_clean_w = np.maximum(skin_clean_w, valid * lip_excl)
        keep_broad = 0.24 * (1.0 - 0.85 * bell((ax - eye_cx) / 22.0, (y + 6.0) / 14.0) * front)
        if not female:
            keep_broad *= (1.0 - 0.92 * smooth(-6.0, -24.0, y) * smooth(-55.0, -10.0, z))
        delighted = target_skin[None, None, :] + (broad_c - broad_c[valid].mean(0)[None, None, :]) * keep_broad[..., None] + hf_detail * 0.72
        clean_base = np.where(valid[..., None], base_c * (1.0 - skin_clean_w[..., None]) + delighted * skin_clean_w[..., None], target_skin[None, None, :])
        if not female:
            old_lip_wipe = smooth(1.45, 0.75, np.hypot(ax / 25.0, (y - mouth) / 10.5)) * smooth(8.0, 20.0, z)
            clean_base = clean_base * (1.0 - old_lip_wipe[..., None]) + (target_skin[None, None, :] + hf_detail * 0.35) * old_lip_wipe[..., None]
    else:
        # Supporting cast (25..31): completely clean, delighted skin free of legacy blotches, coral lips & old cartoon wrinkles!
        # Keep subtle micro-grain from source only outside old beard/lip/wrinkle blotch areas.
        grain_k = 0.32 * (1.0 - 0.85 * lip_excl) * (1.0 - 0.70 * smooth(24.0, 52.0, y) * front)
        if spec['beard_style'] is not None:
            grain_k *= (1.0 - 0.85 * smooth(-4.0, -22.0, y) * smooth(-58.0, -18.0, z))
        # Preserve only subtle eye-socket lash margin from source; rebuild entire face & skull skin evenly on target_skin!
        keep_eye_rim = 0.35 * bell((ax - eye_cx) / 11.5, y / 4.2) * front
        delighted = target_skin[None, None, :] + hf_detail * grain_k[..., None]
        clean_base = np.where(valid[..., None], delighted * (1.0 - keep_eye_rim[..., None]) + base_c * keep_eye_rim[..., None], target_skin[None, None, :])

    albedo = clean_base.copy()

    # 3) AAA 3-Zone Biological Facial Color Theory (calibrated for melanin & age!)
    g3 = lambda cx, cy, cz, sx, sy, sz: np.exp(-((ax - cx) / sx) ** 2 - ((y - cy) / sy) ** 2 - ((z - cz) / sz) ** 2)

    mel = fbm_2d((S, S), (3.5, 11.0, 28.0), (0.008, 0.010, 0.009), s0 + 1)
    hemo = np.maximum(0.0, fbm_2d((S, S), (6.0, 18.0, 36.0), (0.007, 0.008, 0.006), s0 + 2))
    face_skin_only = valid * (1.0 - scalp_w * 0.85)
    albedo *= 1.0 + (mel * face_skin_only)[..., None] * np.array([0.92, 0.98, 1.02], np.float32)
    hemo_amp = 0.55 if dark else 1.0
    albedo *= 1.0 + (hemo * face_skin_only * hemo_amp)[..., None] * np.array([0.42, -0.26, -0.28], np.float32)

    # Zone 1: Forehead (gentle warm golden-ochre over frontal bone)
    forehead_z = smooth(18.0, 48.0, y) * smooth(82.0, 56.0, y) * front * (1.0 - scalp_w)
    albedo *= 1.0 + forehead_z[..., None] * np.array([0.014, 0.008, -0.014], np.float32)

    # Zone 2: Mid-face vascular vitality (melanin-calibrated: subtle warm bronze on dark skin, healthy flush on fair skin)
    cheek_blush = g3(36.0, -23.0, 14.0, 24.0, 18.0, 28.0) * front
    nose_warm = g3(0.0, nose + 2.0, 36.0, 14.0, 14.0, 20.0) * front
    wing_cap = g3(13.5, nose - 3.5, 28.0, 7.5, 7.5, 16.0) * front
    ear_warm = ear_zone.astype(np.float32) * smooth(70.0, 82.0, ax)
    mid_warm = np.clip(0.65 * cheek_blush + 0.58 * nose_warm + 0.42 * wing_cap + 0.55 * ear_warm, 0.0, 1.0)
    if dark:
        # On melanin-rich skin: warm golden-umber luminosity on cheekbones/nose bridge, subtle deepening at orbital rim
        albedo *= 1.0 + (cheek_blush * 0.65 + nose_warm * 0.45)[..., None] * np.array([0.022, 0.010, -0.006], np.float32)
        orbit_mel = g3(eye_cx, 1.0, 12.0, 18.0, 13.0, 20.0) * front
        albedo *= 1.0 - (orbit_mel * 0.048)[..., None] * np.array([0.45, 0.62, 0.60], np.float32)
    else:
        rosy_k = 1.0 if female else (0.58 if age >= 50 else 0.70)
        albedo *= 1.0 + (mid_warm * rosy_k)[..., None] * np.array([0.026, -0.015, -0.017], np.float32)

    # Zone 3: Lower face (ultra-subtle cool undertone, ZERO cyan!)
    jaw_cool = smooth(-45.0, -82.0, y) * smooth(-125.0, -95.0, y) * smooth(-32.0, 12.0, z)
    albedo *= 1.0 + jaw_cool[..., None] * np.array([-0.005, 0.001, 0.004], np.float32)

    # Subtle realistic under-eye tone (gently scales with age)
    age_f = float(np.clip((age - 28.0) / 38.0, 0.0, 1.05))
    under_eye = g3(eye_cx - 2.0, -10.5, 14.0, 13.5, 5.4, 16.0) * front
    ue_str = (0.032 if female else 0.045) + 0.045 * age_f
    albedo *= 1.0 - (under_eye * ue_str)[..., None] * np.array([0.45, 0.72, 0.58], np.float32)

    # Inner canthus warmth
    canthus_pink = g3(eye_cx - 12.0, -2.0, 11.0, 4.2, 3.5, 8.0) * front
    albedo *= 1.0 + canthus_pink[..., None] * np.array([0.050, -0.042, -0.042], np.float32)

    # Subtle sun-kissed micro-freckles / age sunspots (authentic, never noisy!)
    n_freck = spec.get('freckles', 0)
    if n_freck > 0:
        rng_f = np.random.default_rng(s0 + 17)
        freck_zone = is_face & (y > nose - 10.0) & (y < 6.0) & (ax < 52.0) & (z > 4.0) & (eye_excl < 0.25)
        f_ys, f_xs = np.nonzero(freck_zone)
        if len(f_ys):
            pick = rng_f.choice(len(f_ys), size=min(n_freck, len(f_ys)), replace=False)
            for idx_p in pick:
                fy, fx = int(f_ys[idx_p]), int(f_xs[idx_p])
                if rng_f.random() > 0.35 + 0.65 * math.exp(-((ax[fy, fx] - 18.0) / 26.0) ** 2 - ((y[fy, fx] + 18.0) / 16.0) ** 2):
                    continue
                rad = rng_f.uniform(0.65, 1.55)
                dep = rng_f.uniform(0.035, 0.085) if female else rng_f.uniform(0.03, 0.065)
                r_i = int(math.ceil(rad * 2.5))
                y0_, y1_ = max(0, fy - r_i), min(S, fy + r_i + 1)
                x0_, x1_ = max(0, fx - r_i), min(S, fx + r_i + 1)
                dy = np.arange(y0_, y1_, dtype=np.float32)[:, None] - fy
                dx = np.arange(x0_, x1_, dtype=np.float32)[None, :] - fx
                w_f = np.exp(-((dx * dx + dy * dy) / (rad * rad))) * dep
                albedo[y0_:y1_, x0_:x1_] *= 1.0 - w_f[..., None] * np.array([0.45, 0.85, 1.0], np.float32)

    # Signature moles
    mole_h = np.zeros((S, S), np.float32)
    for mx, my in spec.get('moles', ()):
        d_m = np.hypot(x - mx, y - my)
        k_m = smooth(0.95, 0.35, d_m) * (z > 4.0) * is_face
        albedo *= 1.0 - (k_m * 0.32)[..., None] * np.array([0.52, 0.74, 0.84], np.float32)
        mole_h += k_m * 0.09

    # 4) Photorealistic Melanin-Accurate Lips (ZERO coral lipstick on males!)
    mw = 23.2 if female else (25.0 if name == 'binho' else 24.2)
    a_lip = np.clip(ax / mw, 0.0, 1.35)
    seam_y = mouth + 0.9 * (a_lip ** 2) * (1.0 - 0.35 * a_lip)
    dy_lip = y - seam_y
    full_k = 1.15 if name == 'binho' else (0.88 if age >= 55 else 1.0)
    h_upper = (5.9 + 1.15 * np.exp(-((a_lip - 0.24) / 0.14) ** 2) - 0.75 * np.exp(-((a_lip / 0.10) ** 2))) * np.clip(1.0 - a_lip ** 2.6, 0.0, 1.0) ** 0.65 * full_k
    h_lower = (7.9 if female else 7.2) * np.clip(1.0 - a_lip ** 2.3, 0.0, 1.0) ** 0.58 * full_k
    if not female and name != 'binho':
        h_upper *= 0.82
    h_lim = np.where(dy_lip >= 0.0, h_upper, h_lower)
    dist_lip = np.abs(dy_lip) / np.maximum(h_lim, 0.15)
    lip_mask = smooth(1.20, 0.56, dist_lip) * smooth(1.08, 0.88, a_lip) * smooth(8.0, 20.0, z) * is_face
    lip_wave = np.sin((x + fbm_2d((S, S), (5.0,), (0.45,), s0 + 5)) * 2.0 * math.pi / 1.45 + 1.3 * np.sin(x * 0.52))
    vermilion_rim = np.exp(-((dist_lip - 1.02) / 0.18) ** 2) * (dy_lip > 0.0) * smooth(0.85, 0.35, a_lip) * smooth(10.0, 22.0, z) * is_face
    albedo *= 1.0 + (vermilion_rim * (0.026 if female else 0.015))[..., None]

    if dark:
        # Authentic melanin-rich lip pigmentation: upper lip slightly richer warm cocoa-plum, lower lip soft hydrated rose-brown!
        up_blend = smooth(-0.6, 1.2, dy_lip)[..., None]
        lip_lo = np.array([1.00, 0.85, 0.85], np.float32) if female else np.array([0.98, 0.86, 0.86], np.float32)
        lip_hi = np.array([0.91, 0.78, 0.80], np.float32) if female else np.array([0.89, 0.80, 0.81], np.float32)
        lip_tint_map = lip_lo[None, None, :] * (1.0 - up_blend) + lip_hi[None, None, :] * up_blend
    else:
        if female:
            lip_tint_map = np.array([1.02, 0.83, 0.84], np.float32)[None, None, :]
        else:
            # Restrained, photographic desaturated male lips (slightly cooler/paler for 58yo Valadares)
            lip_tint_map = (np.array([0.98, 0.90, 0.91], np.float32) if age >= 55 else np.array([0.99, 0.88, 0.89], np.float32))[None, None, :]
    lip_var = 1.0 + 0.015 * lip_wave[..., None] * smooth(0.18, 0.60, dist_lip)[..., None]
    albedo = albedo * (1.0 - lip_mask[..., None]) + (albedo * lip_tint_map * lip_var) * lip_mask[..., None]
    lip_seal = np.exp(-((dy_lip / 0.90) ** 2)) * smooth(1.02, 0.86, a_lip) * smooth(10.0, 22.0, z) * is_face
    albedo *= 1.0 - (lip_seal * 0.36)[..., None] * np.array([0.62, 0.80, 0.82], np.float32)
    corner_sh = bell((ax - (mw + 0.6)) / 3.2, (y - (mouth + 0.8)) / 3.0) * smooth(6.0, 18.0, z) * is_face
    albedo *= 1.0 - (corner_sh * 0.22)[..., None] * np.array([0.55, 0.72, 0.74], np.float32)

    # 5) Regional 3-Frequency Micro-Normal Map, Photographic Age Creases & Pore Micro-Cavity!
    h_pore_med, cav_med = voronoi_pores((S, S), 4.6, s0 + 31)
    h_pore_fine, cav_fine = voronoi_pores((S, S), 2.7, s0 + 32)
    w_nose_pore = (bell(ax / 15.0, (y - (nose + 4.0)) / 18.0) + 0.75 * bell((ax - 22.0) / 14.0, (y + 24.0) / 14.0)) * front * is_face
    w_nose_pore = np.clip(w_nose_pore, 0.0, 1.0) * (1.0 - lip_mask) * (1.0 - eye_excl)
    w_forehead = smooth(18.0, 38.0, y) * smooth(78.0, 58.0, y) * front * is_face * (1.0 - scalp_w)
    w_eyelid = bell((ax - eye_cx) / 16.0, (y - 1.0) / 11.0) * front * is_face
    w_skin_gen = valid * (1.0 - scalp_w * 0.9) * (1.0 - lip_mask) * (1.0 - 0.82 * w_eyelid)

    pore_scale = (0.098 if name == 'iara' else (0.085 if female else 0.115)) * (1.0 + 0.18 * age_f)
    H_mm = np.zeros((S, S), np.float32)
    H_mm += (h_pore_med - 0.5) * pore_scale * w_nose_pore
    H_mm += (h_pore_fine - 0.5) * ((0.046 if name in ('iara', 'kenji') else (0.038 if female else 0.048)) * (1.0 + 0.16 * age_f)) * w_skin_gen
    H_mm += np.sin(y * 2.2 + 0.8 * np.sin(x * 0.14 + s0)) * (0.018 + 0.012 * age_f) * w_forehead
    H_mm += (0.095 * lip_wave * smooth(0.08, 0.45, dist_lip) + 0.14 * vermilion_rim - 0.24 * lip_seal) * np.maximum(lip_mask, vermilion_rim)

    # Eyelid creases (gentle subtle fold on Kenji preserving his epicanthus!)
    u_eye = np.clip((ax - (eye_cx - 11.5)) / 23.0, 0.0, 1.0)
    lid_arch_y = (6.8 if female else 5.2) * (np.maximum(0.0, np.sin(math.pi * np.clip(u_eye * 0.94 + 0.03, 0.0, 1.0))) ** 0.55) + (1.2 if female else 0.4)
    in_eye_x = (ax > eye_cx - 12.5) & (ax < eye_cx + 12.5) & (z > 2.0) & is_face
    sin_eye = np.maximum(0.0, np.sin(math.pi * u_eye))
    upper_crease = np.exp(-(((y - lid_arch_y) / 1.35) ** 2)) * (sin_eye ** 0.5) * in_eye_x
    lower_crease = np.exp(-(((y - (-6.8 - 1.6 * sin_eye)) / 1.55) ** 2)) * (sin_eye ** 0.5) * in_eye_x
    up_depth = 0.09 if spec['epicanthus'] else 0.25
    H_mm -= up_depth * upper_crease + (0.11 + 0.09 * age_f) * lower_crease

    # Anatomical creases: alar groove, philtrum, nasolabial, plus photographic age lines for 39..67yo cast!
    alar_g = bell((ax - (nostril_x + 7.2)) / 2.2, (y - (nose - 1.5)) / 7.5) * front * is_face
    phil_r = (bell((ax - 4.4) / 2.0, (y - (mouth + 12.5)) / 5.5) - 0.55 * bell(ax / 2.2, (y - (mouth + 12.5)) / 5.5)) * front * is_face
    nl_x = (nostril_x + 9.2) + 0.45 * np.maximum(0.0, (nose - 1.0) - y)
    nasolab = np.exp(-(((ax - nl_x) / (2.5 + 0.6 * age_f)) ** 2)) * smooth(nose + 2.0, nose - 5.0, y) * smooth(mouth - 14.0, mouth + 2.0, y) * front * is_face
    nl_depth = (0.09 if female else 0.14) + 0.20 * age_f
    H_mm += -0.22 * alar_g + 0.16 * phil_r - nl_depth * nasolab + mole_h

    age_ao = np.zeros((S, S), np.float32)
    if age >= 38:
        # Photographic soft age lines (recessed micro-grooves + delicate AO, NEVER white painted stripes!)
        # 1) Soft horizontal forehead creases (gentle organic wave, stronger on Zefa 67 & Valadares 58)
        fh_amp = 0.14 * (age_f ** 1.15)
        if name == 'iara':
            fh_amp *= 0.40  # keep athletic 39yo forehead smooth & refined
        fh_lines_y = (32.0, 41.5, 51.0) if age >= 50 else (35.0, 45.0)
        for idx_l, ly in enumerate(fh_lines_y):
            w_span = 34.0 - 3.5 * idx_l
            wave_y = ly + 1.6 * np.cos(ax * 0.09) + 0.6 * np.sin(x * 0.17 + s0 + idx_l)
            l_env = np.exp(-(((y - wave_y) / 1.55) ** 2)) * smooth(w_span + 6.0, w_span - 8.0, ax) * front * is_face * (1.0 - scalp_w)
            H_mm -= fh_amp * (1.0 - 0.16 * idx_l) * l_env
            age_ao += 0.08 * age_f * (1.0 - 0.16 * idx_l) * l_env

        # 2) Crow's feet radiating delicately from outer eye corners
        cf_amp = 0.15 * age_f
        cf_dx = ax - (eye_cx + 12.5)
        cf_dy = y + 1.5
        cf_r = np.hypot(cf_dx, cf_dy)
        cf_env = smooth(-1.0, 2.5, cf_dx) * smooth(16.0, 4.0, cf_r) * smooth(11.0, 2.0, np.abs(cf_dy)) * front * is_face
        for ang_deg in (-26.0, 0.0, 24.0):
            rad_a = math.radians(ang_deg)
            perp = -cf_dx * math.sin(rad_a) + cf_dy * math.cos(rad_a)
            ray_l = np.exp(-((perp / 1.15) ** 2)) * cf_env
            H_mm -= cf_amp * ray_l
            age_ao += 0.065 * age_f * ray_l

        # 3) Subtle under-eye / tear-trough fold (50+ especially Zefa & Valadares)
        if age >= 48:
            tt_y = -13.5 - 3.2 * sin_eye
            tt_env = np.exp(-(((y - tt_y) / 2.2) ** 2)) * smooth(eye_cx - 14.0, eye_cx - 5.0, ax) * smooth(eye_cx + 17.0, eye_cx + 6.0, ax) * front * is_face
            H_mm -= (0.14 * age_f) * tt_env
            age_ao += (0.09 * age_f) * tt_env

        # 4) Soft marionette lines from mouth corners down toward chin (58+ Zefa & Valadares)
        if age >= 56:
            mar_x = (mw + 1.5) + 0.18 * np.maximum(0.0, mouth - y)
            mar = np.exp(-(((ax - mar_x) / 2.1) ** 2)) * smooth(mouth + 1.0, mouth - 4.0, y) * smooth(mouth - 26.0, mouth - 14.0, y) * front * is_face
            H_mm -= 0.14 * age_f * mar
            age_ao += 0.09 * age_f * mar

        # 5) Subtle stern glabella "11" on Brito (42M tactical boss) & light mature glabella on Valadares
        if name in ('brito', 'valadares'):
            gl_amp = 0.16 if name == 'brito' else 0.11
            gl = np.exp(-(((ax - 6.2) / 1.5) ** 2)) * smooth(5.0, 10.0, y) * smooth(24.0, 18.0, y) * front * is_face
            H_mm -= gl_amp * gl
            age_ao += 0.09 * gl

    # 6) Signature Healed Facial Scar (Brito: (-52, 32) -> (-36, -12), splitting his right eyebrow!)
    scar_mask = np.zeros((S, S), np.float32)
    if spec.get('scar') is not None:
        (ax0, ay0), (bx0, by0) = spec['scar']
        vx, vy = bx0 - ax0, by0 - ay0
        v2 = vx * vx + vy * vy
        t_s = np.clip(((x - ax0) * vx + (y - ay0) * vy) / v2, 0.0, 1.0)
        # Tiny natural organic wobble along the healed scar path
        wob = 0.85 * np.sin(t_s * 9.5) + 0.45 * np.cos(t_s * 17.0)
        px_s = ax0 + t_s * vx - wob * (vy / math.sqrt(v2))
        py_s = ay0 + t_s * vy + wob * (vx / math.sqrt(v2))
        d_s = np.hypot(x - px_s, y - py_s)
        taper_s = smooth(0.0, 0.12, t_s) * smooth(1.0, 0.86, t_s)
        in_scar = taper_s * smooth(-12.0, 8.0, z) * is_face
        scar_core = np.exp(-((d_s / 1.25) ** 2)) * in_scar
        scar_rim = np.exp(-(((d_s - 1.85) / 0.95) ** 2)) * in_scar
        # Pale pink-ivory healed collagen core + subtle raised edges + fine recessed center furrow!
        albedo *= 1.0 + scar_core[..., None] * np.array([0.16, 0.09, 0.07], np.float32)
        albedo *= 1.0 - (scar_rim * 0.07)[..., None] * np.array([0.18, 0.58, 0.68], np.float32)
        H_mm += -0.32 * scar_core + 0.11 * scar_rim
        scar_mask = np.clip(np.exp(-((d_s / 1.85) ** 2)) * in_scar, 0.0, 1.0)

    # 7) True Baked 3D AO + Anatomical Crevice AO + Pore Micro-Cavity -> Strip 2 (tn.b)!
    ao_tex = np.clip(0.62 + 0.38 * occ_map, 0.32, 1.0)
    nostril_cav = bell((ax - nostril_x) / 4.3, (y - (nose - 5.3)) / 2.7) * smooth(14.0, 26.0, z) * is_face
    ao_tex *= 1.0 - 0.72 * nostril_cav
    lash_root = np.exp(-(((y - (3.1 if female else 1.5)) / 1.5) ** 2)) * (sin_eye ** 0.4) * in_eye_x
    ao_tex *= 1.0 - 0.34 * lash_root - (0.07 if spec['epicanthus'] else 0.16) * upper_crease - 0.18 * alar_g - 0.42 * lip_seal - 0.22 * corner_sh
    ao_tex *= 1.0 - np.clip(age_ao + 0.12 * age_f * nasolab, 0.0, 0.24)
    ear_concha_ao = ear_zone.astype(np.float32) * bell((ax - 73.0) / 5.5, (y + 14.0) / 10.5) * smooth(-98.0, -76.0, z)
    ao_tex *= 1.0 - 0.36 * ear_concha_ao
    pore_cav = 1.0 - (1.0 - cav_med) * 0.55 * w_nose_pore - (1.0 - cav_fine) * 0.30 * w_skin_gen
    lip_cav = 1.0 - 0.14 * np.maximum(0.0, -lip_wave) * lip_mask
    ao_tex = np.clip(ao_tex * pore_cav * lip_cav, 0.18, 1.0)

    # 8) Scalp Hairline / Buzz Cut / Golden-Ratio Eyebrows / Groomed Facial Hair -> Strip 4 (tn.a)!
    hair_mask = np.clip(hair_orig * scalp_w, 0.0, 1.0) * not_ear_map
    hair_mask = np.where(is_face, blur(hair_mask, 1.8), hair_mask)

    # A) Golden-Ratio Anatomical Eyebrows with Real 3-Zone Hair Spine Convergence!
    bx_kn = np.array(spec['brow_x'], np.float32)
    by_kn = np.array(spec['brow_y'], np.float32)
    bw_kn = np.array(spec['brow_w'], np.float32)
    brow_lo, brow_hi = float(bx_kn[0]), float(bx_kn[-1])

    def brow_center_y(pax_arr):
        return np.interp(pax_arr, bx_kn, by_kn)

    def brow_half_w(pax_arr):
        return np.interp(pax_arr, bx_kn, bw_kn)

    def brow_mask_fn(P):
        px_, py_, pz_ = P[..., 0], P[..., 1], P[..., 2]
        pax = np.abs(px_)
        by = brow_center_y(pax)
        bw = brow_half_w(pax)
        dy = py_ - by
        w_eff = np.where(dy < 0.0, bw * 0.90, bw * 1.12)
        vert = np.exp(-((np.abs(dy) / np.maximum(w_eff, 0.8)) ** 2.3))
        horiz = smooth(brow_lo - 1.5, brow_lo + 6.5, pax) * smooth(brow_hi + 1.5, brow_hi - 5.5, pax)
        return vert * horiz * smooth(0.0, 10.0, pz_)

    def brow_flow_fn(P):
        pax = np.abs(P[:, 0])
        sgn = np.where(P[:, 0] >= 0.0, 1.0, -1.0)
        u_b = np.clip((pax - brow_lo) / (brow_hi - brow_lo), 0.0, 1.0)
        dy = P[:, 1] - brow_center_y(pax)
        head_up = (1.0 - smooth(0.08, 0.30, u_b)) * 1.25
        spine_conv = -np.tanh(dy / 2.2) * 0.62 * smooth(0.14, 0.34, u_b) * (1.0 - 0.55 * smooth(0.68, 0.95, u_b))
        tail_dn = -0.58 * smooth(0.58, 0.95, u_b)
        fx = sgn * (0.28 + 0.95 * smooth(0.05, 0.45, u_b))
        fy = head_up + spine_conv + tail_dn
        fz = -0.32 * u_b
        return np.column_stack([fx, fy, fz]).astype(np.float32)

    brow_al, brow_rel = paint_hair_strokes(
        X, is_face, brow_mask_fn, brow_flow_fn,
        count=spec['brow_count'], length_mm=spec['brow_len'], width_mm=spec['brow_stroke_w'],
        seed=s0 + 41,
    )
    brow_base = brow_mask_fn(X) * is_face
    brow_soft = 0.62 * brow_al + 0.38 * blur(brow_al, 0.65)
    brow_comb = np.clip(
        brow_soft * (0.72 if female else 0.84) + (brow_base ** 1.5) * (0.24 if female else 0.34),
        0.0, spec['brow_max'],
    )
    # Scar cleanly parts hair on Brito's right eyebrow!
    if spec.get('scar') is not None:
        brow_comb *= (1.0 - 0.92 * scar_mask)
        brow_rel *= (1.0 - 0.92 * scar_mask)
    hair_mask = np.maximum(hair_mask, brow_comb)
    H_mm += brow_rel * 0.065
    ao_tex *= 1.0 - (0.11 if female else 0.14) * brow_base * (1.0 - scar_mask)

    # B) Barbershop Taper Fades / Sideburns / Buzz Cut (100% continuous in 3D mm, ZERO ear bleed!)
    buzz_grain = 0.72 + 0.28 * np.clip(fbm_2d((S, S), (0.8, 1.9), (0.65, 0.35), s0 + 71) * 0.5 + 0.5, 0.0, 1.0)
    hstyle = spec['hair_style']

    if hstyle == 'nando':
        above_ear = smooth(44.0, 55.0, ax) * smooth(12.0, 38.0, y) * smooth(96.0, 74.0, y) * smooth(-145.0, -110.0, z) * smooth(-14.0, -32.0, z)
        taper_strength = above_ear * (0.42 + 0.50 * smooth(18.0, 44.0, y)) * not_ear_map
        sb_strip = smooth(48.0, 56.0, ax) * smooth(-36.0, -12.0, y) * smooth(62.0, 36.0, y) * smooth(-52.0, -38.0, z) * smooth(-12.0, -24.0, z) * not_ear_map
        fade_mask = np.clip(np.maximum(taper_strength, sb_strip * 0.78) * buzz_grain, 0.0, 0.86)
        hair_mask = np.maximum(hair_mask, fade_mask)
        albedo *= 1.0 - (fade_mask * 0.06)[..., None]

    elif hstyle == 'afro_fade':
        # Binho: clean barbershop temple taper fade melting seamlessly into afro01 around temples & ears!
        sb_strip = smooth(45.0, 54.0, ax) * smooth(-32.0, -8.0, y) * smooth(78.0, 46.0, y) * smooth(-64.0, -40.0, z) * smooth(-8.0, -24.0, z) * not_ear_map
        above_ear = smooth(44.0, 55.0, ax) * smooth(8.0, 42.0, y) * smooth(106.0, 80.0, y) * smooth(-165.0, -110.0, z) * smooth(-10.0, -30.0, z) * not_ear_map
        fade_mask = np.clip(np.maximum(above_ear * (0.48 + 0.44 * smooth(14.0, 44.0, y)), sb_strip * (0.42 + 0.46 * smooth(-26.0, 14.0, y))) * buzz_grain, 0.0, 0.86)
        hair_mask = np.maximum(hair_mask, fade_mask)
        albedo *= 1.0 - (fade_mask * 0.05)[..., None]

    elif hstyle == 'short_sideburn':
        # Kenji, Valadares, Dico: clean groomed sideburn taper connecting short04 cleanly in front of ear!
        sb_bot = -26.0 if name == 'kenji' else -22.0
        sb_strip = smooth(46.0, 55.0, ax) * smooth(sb_bot - 10.0, sb_bot + 10.0, y) * smooth(62.0, 34.0, y) * smooth(-54.0, -38.0, z) * smooth(-12.0, -26.0, z) * not_ear_map
        above_ear = smooth(44.0, 55.0, ax) * smooth(12.0, 36.0, y) * smooth(92.0, 70.0, y) * smooth(-150.0, -110.0, z) * smooth(-14.0, -32.0, z) * not_ear_map
        fade_mask = np.clip(np.maximum(above_ear * 0.72, sb_strip * (0.40 + 0.42 * smooth(sb_bot, 14.0, y))) * buzz_grain, 0.0, 0.82)
        hair_mask = np.maximum(hair_mask, fade_mask)
        albedo *= 1.0 - (fade_mask * 0.04)[..., None]

    elif hstyle == 'buzz':
        # Brito: seamless 3D barbershop buzz cut uniting face forehead + skull top/sides/nape with gradual skin fade & follicle texture!
        z_kn = np.array([-200.0, -155.0, -120.0, -98.0, -76.0, -56.0, -38.0, -20.0, 0.0, 30.0], np.float32)
        y_kn = np.array([ -74.0,  -66.0,  -38.0,  -8.0,   4.0, -20.0,  18.0,  48.0, 56.0, 58.0], np.float32)
        hair_lim_y = np.interp(z, z_kn, y_kn)
        hair_lim_y += 7.5 * np.exp(-((ax - 44.0) / 11.0) ** 2) * smooth(-30.0, -10.0, z) * smooth(18.0, 0.0, z)
        # Wide soft natural hairline feather (never a painted helmet border!)
        buzz_base = smooth(hair_lim_y - 10.0, hair_lim_y + 13.0, y) * valid * not_ear_map
        # Smooth continuous barbershop mid-fade gradient up the sides (zero sharp horizontal line above ear!)
        side_zone = smooth(42.0, 60.0, ax) * smooth(-145.0, -75.0, z) * smooth(56.0, 30.0, y)
        grad_fade = smooth(-8.0, 52.0, y)
        buzz_dens = buzz_base * (1.0 - side_zone * (0.68 * (1.0 - grad_fade)))
        # Continuous sideburn strip in front of ear connecting buzz smoothly into full beard!
        sb_strip = smooth(48.0, 56.0, ax) * smooth(-40.0, -14.0, y) * smooth(44.0, 16.0, y) * smooth(-54.0, -38.0, z) * smooth(-14.0, -26.0, z) * not_ear_map
        # High-frequency micro-follicle stipple so the buzz cut reads as real clipped short hairs, not smooth velvet!
        buzz_stipple = np.clip(0.55 + 0.45 * (fbm_2d((S, S), (0.55, 1.25), (0.72, 0.28), s0 + 79) * 0.55 + 0.5), 0.35, 1.0)
        buzz_comb = np.clip(np.maximum(buzz_dens, sb_strip * 0.78) * buzz_stipple, 0.0, 0.84)
        hair_mask = np.maximum(hair_mask, buzz_comb)
        albedo *= 1.0 - (buzz_comb * 0.06)[..., None]
        H_mm += buzz_stipple * buzz_comb * 0.062

    # C) Groomed Facial Hair Styles (Beards, Goatee, Mustaches, Clean Light Stubble)
    bstyle = spec['beard_style']
    if bstyle in ('nando', 'full_heavy'):
        heavy = bstyle == 'full_heavy'
        lift_c = 2.5 if heavy else 0.0
        def beard_mask_fn(P):
            px_, py_, pz_ = P[..., 0], P[..., 1], P[..., 2]
            pax = np.abs(px_)
            cheek_top = np.minimum(-12.0 + lift_c, -64.5 + lift_c + 0.0085 * (pax ** 2) + 0.17 * pax)
            neck_bot = -112.0 + 0.0052 * (pax ** 2) + 0.24 * np.maximum(0.0, -pz_ - 8.0)
            stache = smooth(nose - 4.5, nose - 12.0, py_) * smooth(mouth + 3.2, mouth + 9.2, py_) * smooth(31.0, 17.0, pax) * smooth(12.0, 22.0, pz_)
            jaw_body = smooth(cheek_top + 13.0, cheek_top - 10.0, py_) * smooth(neck_bot - 7.0, neck_bot + 8.0, py_) * smooth(-68.0, -34.0, pz_)
            sb = smooth(50.0, 58.0, pax) * smooth(32.0, 6.0, py_) * smooth(-42.0, -20.0, py_) * smooth(-50.0, -38.0, pz_) * smooth(-14.0, -25.0, pz_)
            lip_cut = 1.0 - smooth(1.10, 0.72, np.hypot(pax / 24.5, (py_ - mouth) / 8.8))
            not_ear = 1.0 - np.clip(smooth(66.5, 69.5, pax) * smooth(-44.0, -34.0, py_) * smooth(24.5, 16.0, py_), 0.0, 1.0)
            return np.clip(np.maximum(np.maximum(jaw_body * lip_cut, stache * lip_cut), sb * 0.85) * not_ear, 0.0, 1.0)

        def beard_flow_fn(P):
            sgn = np.where(P[:, 0] >= 0.0, 1.0, -1.0)
            is_st = (P[:, 1] > mouth + 3.0) & (np.abs(P[:, 0]) < 29.5) & (P[:, 2] > 12.0)
            fx = np.where(is_st, sgn * 0.52, -sgn * 0.14 * smooth(18.0, 58.0, np.abs(P[:, 0])))
            fy = np.where(is_st, -0.82, -0.94)
            fz = np.where(is_st, 0.10, -0.24)
            return np.column_stack([fx, fy, fz]).astype(np.float32)

        beard_zone = beard_mask_fn(X) * valid * not_ear_map
        albedo *= 1.0 - (beard_zone * (0.09 if heavy else 0.08))[..., None] * np.array([0.96, 0.91, 0.86], np.float32)
        beard_al, beard_rel = paint_hair_strokes(
            X, valid, beard_mask_fn, beard_flow_fn,
            count=9400 if heavy else 8200, length_mm=3.3 if heavy else 3.0, width_mm=0.23 if heavy else 0.22, seed=s0 + 67,
        )
        beard_soft = 0.60 * beard_al + 0.40 * blur(beard_al, 0.72)
        cap_b = 0.86 if heavy else 0.78
        beard_comb = np.clip((beard_soft * (0.40 + 0.46 * beard_zone) + (beard_zone ** 1.55) * (0.42 if heavy else 0.36)) * not_ear_map, 0.0, cap_b)
        hair_mask = np.maximum(hair_mask, beard_comb)
        H_mm += beard_rel * (0.085 if heavy else 0.075) * not_ear_map
        ao_tex *= 1.0 - (0.15 if heavy else 0.13) * (beard_zone ** 1.6)

    elif bstyle == 'goatee':
        # Binho: organic contoured chin goatee + smooth feathered soul patch (no harsh horizontal bar!)
        def goatee_mask_fn(P):
            px_, py_, pz_ = P[..., 0], P[..., 1], P[..., 2]
            pax = np.abs(px_)
            # Curved natural top chin contour dipping softly below lower lip center and sloping smoothly down the chin sides
            top_curve = (mouth - 11.5) - 0.011 * (pax ** 2)
            chin_g = smooth(33.0, 18.0, pax) * smooth(top_curve + 6.5, top_curve - 7.5, py_) * smooth(-118.0, -101.0, py_) * smooth(-8.0, 12.0, pz_)
            soul = smooth(9.5, 3.2, pax) * smooth(mouth - 3.5, mouth - 10.0, py_) * smooth(mouth - 22.0, mouth - 13.0, py_) * smooth(12.0, 22.0, pz_)
            lip_cut = 1.0 - smooth(1.08, 0.72, np.hypot(pax / 25.0, (py_ - mouth) / 8.8))
            return np.clip(np.maximum(chin_g, soul * 0.74) * lip_cut, 0.0, 1.0)

        def goatee_flow_fn(P):
            sgn = np.where(P[:, 0] >= 0.0, 1.0, -1.0)
            return np.column_stack([-sgn * 0.08, np.full(len(P), -0.96), np.full(len(P), -0.18)]).astype(np.float32)

        g_zone = goatee_mask_fn(X) * valid
        albedo *= 1.0 - (g_zone * 0.07)[..., None] * np.array([0.96, 0.92, 0.88], np.float32)
        g_al, g_rel = paint_hair_strokes(X, valid, goatee_mask_fn, goatee_flow_fn, count=4200, length_mm=2.9, width_mm=0.22, seed=s0 + 67)
        g_soft = 0.62 * g_al + 0.38 * blur(g_al, 0.68)
        g_comb = np.clip(g_soft * (0.42 + 0.46 * g_zone) + (g_zone ** 1.65) * 0.38, 0.0, 0.82)
        hair_mask = np.maximum(hair_mask, g_comb)
        H_mm += g_rel * 0.072
        ao_tex *= 1.0 - 0.12 * (g_zone ** 1.5)

    elif bstyle in ('mustache', 'mustache_stubble'):
        # Valadares (distinguished silver mustache) & Dico (classic brown mustache + subtle clean jaw stubble)
        st_top = nose - (2.8 if name == 'valadares' else 3.8)
        st_bot = mouth + 2.4
        def stache_mask_fn(P):
            px_, py_, pz_ = P[..., 0], P[..., 1], P[..., 2]
            pax = np.abs(px_)
            # Natural arched mustache sweeping gracefully around mouth corners with feathered upper border & snug lip hug!
            arch_drop = 0.0054 * (pax ** 2)
            top_m = smooth(st_top + 3.4 - arch_drop, st_top - 5.2 - arch_drop, py_)
            bot_m = smooth(st_bot - 1.6 - arch_drop * 0.78, st_bot + 3.6 - arch_drop * 0.78, py_)
            phil_dip = 1.0 - 0.16 * np.exp(-((pax / 3.8) ** 2)) * smooth(st_top - 4.5, st_top + 1.2, py_)
            side_m = smooth(35.5, 21.0, pax) * smooth(9.0, 19.0, pz_)
            lip_cut = 1.0 - smooth(1.00, 0.68, np.hypot(pax / 24.0, (py_ - mouth) / 7.8))
            return np.clip(top_m * bot_m * side_m * phil_dip * lip_cut, 0.0, 1.0)

        def stache_flow_fn(P):
            sgn = np.where(P[:, 0] >= 0.0, 1.0, -1.0)
            pax = np.abs(P[:, 0])
            # Individual combed hairs sweeping gracefully outward and downward from center philtrum!
            fx = sgn * (0.45 + 0.50 * smooth(2.0, 22.0, pax))
            fy = -0.82 - 0.12 * smooth(16.0, 30.0, pax)
            fz = np.full(len(P), 0.12)
            return np.column_stack([fx, fy, fz]).astype(np.float32)

        st_zone = stache_mask_fn(X) * is_face
        st_al, st_rel = paint_hair_strokes(X, is_face, stache_mask_fn, stache_flow_fn, count=3800, length_mm=3.6, width_mm=0.20, seed=s0 + 67)
        st_soft = 0.65 * st_al + 0.35 * blur(st_al, 0.62)
        st_comb = np.clip(st_soft * (0.50 + 0.44 * st_zone) + (st_zone ** 1.55) * 0.36, 0.0, 0.86)
        hair_mask = np.maximum(hair_mask, st_comb)
        H_mm += st_rel * 0.075
        ao_tex *= 1.0 - 0.12 * (st_zone ** 1.5)

        if bstyle == 'mustache_stubble':
            # Dico: clean subtle 1-day coastal stubble strictly along lower jaw & chin (ZERO upper-cheek blotches!)
            def dico_stub_fn(P):
                px_, py_, pz_ = P[..., 0], P[..., 1], P[..., 2]
                pax = np.abs(px_)
                cheek_top = np.minimum(-22.0, -70.0 + 0.0080 * (pax ** 2) + 0.14 * pax)
                neck_bot = -114.0 + 0.0050 * (pax ** 2) + 0.24 * np.maximum(0.0, -pz_ - 8.0)
                jaw_b = smooth(cheek_top + 10.0, cheek_top - 10.0, py_) * smooth(neck_bot - 6.0, neck_bot + 8.0, py_) * smooth(-60.0, -28.0, pz_)
                lip_cut = 1.0 - smooth(1.12, 0.72, np.hypot(pax / 24.5, (py_ - mouth) / 8.8))
                return np.clip(jaw_b * lip_cut, 0.0, 1.0)
            def dico_stub_flow(P):
                sgn = np.where(P[:, 0] >= 0.0, 1.0, -1.0)
                return np.column_stack([-sgn * 0.10, np.full(len(P), -0.95), np.full(len(P), -0.20)]).astype(np.float32)
            ds_zone = dico_stub_fn(X) * valid * not_ear_map
            ds_al, ds_rel = paint_hair_strokes(X, valid, dico_stub_fn, dico_stub_flow, count=3600, length_mm=1.6, width_mm=0.17, seed=s0 + 73)
            ds_comb = np.clip((ds_al * 0.32 + (ds_zone ** 1.8) * 0.10) * not_ear_map, 0.0, 0.34)
            hair_mask = np.maximum(hair_mask, ds_comb)
            albedo *= 1.0 - (ds_zone * 0.04)[..., None] * np.array([0.96, 0.92, 0.88], np.float32)
            H_mm += ds_rel * 0.030 * not_ear_map

    elif bstyle == 'light_stubble':
        # Kenji: crisp, super-clean 1-2 day stubble strictly confined below the cheekbone line (ZERO cheek dirt!)
        def kenji_stub_fn(P):
            px_, py_, pz_ = P[..., 0], P[..., 1], P[..., 2]
            pax = np.abs(px_)
            cheek_top = np.minimum(-26.0, -73.0 + 0.0080 * (pax ** 2) + 0.14 * pax)
            neck_bot = -116.0 + 0.0052 * (pax ** 2) + 0.24 * np.maximum(0.0, -pz_ - 8.0)
            stache = smooth(nose - 5.5, nose - 12.5, py_) * smooth(mouth + 3.5, mouth + 9.0, py_) * smooth(28.0, 16.0, pax) * smooth(10.0, 20.0, pz_)
            jaw_b = smooth(cheek_top + 10.0, cheek_top - 10.0, py_) * smooth(neck_bot - 6.0, neck_bot + 8.0, py_) * smooth(-58.0, -28.0, pz_)
            lip_cut = 1.0 - smooth(1.12, 0.72, np.hypot(pax / 24.5, (py_ - mouth) / 8.8))
            return np.clip(np.maximum(jaw_b, stache * 0.78) * lip_cut, 0.0, 1.0)
        def kenji_stub_flow(P):
            sgn = np.where(P[:, 0] >= 0.0, 1.0, -1.0)
            return np.column_stack([-sgn * 0.10, np.full(len(P), -0.95), np.full(len(P), -0.20)]).astype(np.float32)
        ks_zone = kenji_stub_fn(X) * valid * not_ear_map
        ks_al, ks_rel = paint_hair_strokes(X, valid, kenji_stub_fn, kenji_stub_flow, count=4200, length_mm=1.6, width_mm=0.17, seed=s0 + 67)
        ks_comb = np.clip((ks_al * 0.36 + (ks_zone ** 1.8) * 0.12) * not_ear_map, 0.0, 0.38)
        hair_mask = np.maximum(hair_mask, ks_comb)
        albedo *= 1.0 - (ks_zone * 0.045)[..., None] * np.array([0.96, 0.92, 0.88], np.float32)
        H_mm += ks_rel * 0.032 * not_ear_map

    # 9) Combine Tangent Normal Map (subtle base relief + our crisp 3-frequency regional heightfield!)
    add_nx, add_ny = bump_tangent(H_mm, px_per_mm=3.7, strength=0.85)
    if spec['legacy_v5']:
        orig_k = 0.35 if female else 0.25 * (1.0 - smooth(-8.0, -24.0, y))
    else:
        # Keep only ultra-subtle clean original normal outside old forehead/beard artifacts!
        orig_k = 0.08 * (1.0 - smooth(20.0, 44.0, y)) * (1.0 - lip_excl)
    final_nx = np.clip(base_nx * orig_k + add_nx, -0.95, 0.95)
    final_ny = np.clip(base_ny * orig_k + add_ny, -0.95, 0.95)

    # Tint mask (tc.a): keep 1.0 across skin/hair so character skin & hair color slots work identically!
    tint_mask = np.clip(np.where(valid, np.maximum(base_tint, 0.96), 1.0), 0.0, 1.0)

    # 10) Bleed outside UV islands cleanly so mipmaps never pull dark seams!
    albedo = dilate_island(np.clip(albedo, 0.0, 1.0), valid)
    final_nx = dilate_island(final_nx, valid)
    final_ny = dilate_island(final_ny, valid)
    ao_tex = dilate_island(np.clip(ao_tex, 0.0, 1.0), valid)
    tint_mask = dilate_island(tint_mask, valid)
    hair_mask = dilate_island(np.clip(hair_mask, 0.0, 1.0), valid)

    # Guard: never allow NaN/Inf in any baked texture map!
    for label_arr, arr in (('albedo', albedo), ('nx', final_nx), ('ny', final_ny), ('ao', ao_tex), ('tint', tint_mask), ('hair', hair_mask)):
        if not np.isfinite(arr).all():
            raise ValueError(f'{name}: non-finite values in {label_arr}')

    # 11) Save {layer}c.webp and {layer}n.webp at 1024, 512, and 256!
    rgb_u8 = np.clip(np.rint(albedo * 255.0), 0, 255).astype(np.uint8)
    strips_u8 = [
        np.clip(np.rint((final_nx * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8),
        np.clip(np.rint((final_ny * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8),
        np.clip(np.rint(ao_tex * 255.0), 0, 255).astype(np.uint8),
        np.clip(np.rint(tint_mask * 255.0), 0, 255).astype(np.uint8),
        np.clip(np.rint(hair_mask * 255.0), 0, 255).astype(np.uint8),
    ]
    img_c = Image.fromarray(rgb_u8, 'RGB')
    imgs_n = [Image.fromarray(st, 'L') for st in strips_u8]

    for sz in (1024, 512, 256):
        folder = OUT_BASE / f't{sz}'
        c_out = img_c if sz == 1024 else img_c.resize((sz, sz), Image.Resampling.LANCZOS)
        c_out.save(folder / f'{layer:02d}c.webp', 'WEBP', quality=94, method=5)
        strip_stack = Image.new('L', (sz, sz * 5))
        for k, im in enumerate(imgs_n):
            sub = im if sz == 1024 else im.resize((sz, sz), Image.Resampling.LANCZOS)
            strip_stack.paste(sub, (0, k * sz))
        strip_stack.save(folder / f'{layer:02d}n.webp', 'WEBP', quality=95 if sz == 1024 else 92, method=5)
    print(f'Baked cast PBR sheet layer {layer:02d} ({name}): albedo med={np.median(rgb_u8[valid], 0).astype(int)}, ao med={int(np.median(strips_u8[2][valid]))}, hair_px={(strips_u8[4][valid]>40).sum()}')


if __name__ == '__main__':
    targets = sys.argv[1:] if len(sys.argv) > 1 else list(CAST_SPEC.keys())
    for hero in targets:
        bake_hero(hero)

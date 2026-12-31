"""Hero-tier (AAA) facial geometry pass for all 9 main & supporting cast members inside Blender.

Runs in millimetres with origin at `lids` (between the eyes), Y-up, +Z forward.
Produces for every cast member (layers 23..31):
  - Refined primary/secondary anatomy tailored to age, ethnicity, and accessories (glasses/hats)
  - Dedicated 1024x1024 UV layout uniting face + skull/ears on layers 23..31
  - Two-pass adaptive focal-zone PN-triangle subdivision + seamless face<->skull normal welding
  - 5-layer eye complex: smooth dual-curvature cornea, waterline margin, lacrimal caruncle,
    wet lower tear meniscus (kind=49), and natural resting eyelid drape
  - Complete mouth interior (kind=42): lower dental arch (jaw-skinned), upper canines/gums, moist tongue
  - Hairline breakup + BVH-skinned 3D volumetric beards / goatees / mustaches
  - Exports a compact `.npz` bake packet so `textura_herois.py` bakes 3D-aligned 1024x1024 PBR maps
"""
import math
from pathlib import Path
import numpy as np
try:
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from mathutils.kdtree import KDTree
except ImportError:
    Vector = BVHTree = KDTree = None

HERO_LAYER = {
    'teo': 23, 'nando': 24,
    'binho': 25, 'zefa': 26, 'kenji': 27, 'iara': 28,
    'valadares': 29, 'brito': 30, 'dico': 31,
}
FACE_SRC_LAYER = {
    'teo': 15, 'nando': 15, 'binho': 15, 'zefa': 15,
    'kenji': 16, 'iara': 16, 'valadares': 16, 'brito': 16,
    'dico': 19,
}
SKULL_SRC_LAYER = {
    'teo': 2, 'nando': 6, 'binho': 3, 'zefa': 6,
    'kenji': 6, 'iara': 7, 'valadares': 7, 'brito': 7,
    'dico': 11,
}
# For characters whose skull shares a sheet with bodyM/bodyF (u <= 0.63 is body, u > 0.63 is skull)
SKULL_MIN_U = {'binho': 0.63}

EYE_CX = {
    'teo': 30.88, 'nando': 28.74, 'binho': 28.24, 'zefa': 31.19,
    'kenji': 31.24, 'iara': 30.66, 'valadares': 28.87, 'brito': 28.87,
    'dico': 30.16,
}
LID_DRAPE = {
    'teo': 0.72, 'nando': 0.52, 'binho': 0.48, 'zefa': 0.56,
    'kenji': 0.36, 'iara': 0.62, 'valadares': 0.60, 'brito': 0.68,
    'dico': 0.48,
}

FIELDS = dict(pos=3, nor=3, uv=2, col=4, pbr=4, weights=4, joints=4, idx=3)

# Uniform positive affine UV remaps onto each dedicated 1024x1024 cast sheet.
# Uniform scale preserves tangent-space normal directions (T, B) identically.
# Every face lands cleanly inside u in [0.010, 0.718] and every skull inside u in [0.728, 0.988].
FACE_REMAP = {
    'teo':       (0.004, 0.004, 1.44, 0.010, 0.010),
    'nando':     (0.503, 0.004, 1.44, 0.010, 0.010),
    'binho':     (0.004, 0.528, 1.78, 0.010, 0.010),
    'zefa':      (0.405, 0.528, 1.78, 0.010, 0.010),
    'kenji':     (0.004, 0.004, 1.78, 0.010, 0.010),
    'iara':      (0.004, 0.425, 1.78, 0.010, 0.010),
    'valadares': (0.405, 0.005, 1.68, 0.010, 0.010),
    'brito':     (0.405, 0.405, 1.78, 0.010, 0.010),
    'dico':      (0.573, 0.004, 2.44, 0.010, 0.010),
}
SKULL_REMAP = {
    'teo':       (0.638, 0.004, 0.80, 0.728, 0.010),
    'nando':     (0.004, 0.004, 0.80, 0.728, 0.010),
    'binho':     (0.638, 0.004, 0.80, 0.728, 0.010),
    'zefa':      (0.337, 0.004, 0.80, 0.728, 0.010),
    'kenji':     (0.670, 0.004, 0.80, 0.728, 0.010),
    'iara':      (0.004, 0.004, 0.80, 0.728, 0.010),
    'valadares': (0.337, 0.004, 0.80, 0.728, 0.010),
    'brito':     (0.670, 0.004, 0.80, 0.728, 0.010),
    'dico':      (0.004, 0.004, 0.80, 0.728, 0.010),
}


def face_mask_of(data, name):
    pb = data['pbr']
    return (pb[:, 2] == 10) & (pb[:, 3] == FACE_SRC_LAYER[name])


def skull_mask_of(data, name):
    pb, uv = data['pbr'], data['uv']
    m = (pb[:, 2] == 10) & (pb[:, 3] == SKULL_SRC_LAYER[name])
    min_u = SKULL_MIN_U.get(name)
    if min_u is not None:
        m = m & (uv[:, 0] > min_u)
    return m


def unit(v):
    return v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def bell(x, y=0.0):
    return np.exp(-(x * x + y * y))


# ------------------------------------------------------------------ 1. Sculpt
# Per-cast anatomical sculpt parameters (in mm), respecting age, ethnicity, glasses & hats.
# Keys: cheek, hollow, jaw, chin, cleft, brow, brow_lift, bridge, tip, nose_up, wing_x,
#       nostril_x, nostril_z0, lip_l, lip_u, corner_l, corner_r, hat_cap_y, glasses_safe
CAST_SCULPT = {
    'binho': dict(
        cheek=2.1, hollow=1.1, jaw=-0.95, chin=1.65, cleft=0.0,
        brow=1.25, brow_lift=0.65, bridge=0.25, tip=0.45, nose_up=0.40,
        wing_x=13.4, nostril_x=9.6, nostril_z0=22.0,
        lip_l=0.92, lip_u=0.72, corner_l=1.35, corner_r=1.85,
        hat_cap_y=None, glasses_safe=False,
    ),
    'zefa': dict(
        cheek=2.25, hollow=-0.35, jaw=0.55, chin=0.95, cleft=0.0,
        brow=0.80, brow_lift=0.85, bridge=-0.20, tip=0.25, nose_up=0.30,
        wing_x=13.6, nostril_x=9.5, nostril_z0=26.0,
        lip_l=0.72, lip_u=0.52, corner_l=1.55, corner_r=1.05,
        hat_cap_y=None, glasses_safe=True,
    ),
    'kenji': dict(
        cheek=2.25, hollow=0.75, jaw=0.65, chin=2.15, cleft=0.0,
        brow=1.40, brow_lift=0.55, bridge=0.30, tip=0.75, nose_up=0.35,
        wing_x=13.0, nostril_x=9.1, nostril_z0=18.0,
        lip_l=0.48, lip_u=0.28, corner_l=0.45, corner_r=0.90,
        hat_cap_y=40.0, glasses_safe=False, epicanthus=True,
    ),
    'iara': dict(
        cheek=2.75, hollow=1.05, jaw=-1.55, chin=2.05, cleft=0.0,
        brow=1.55, brow_lift=1.45, bridge=0.65, tip=-0.35, nose_up=0.65,
        wing_x=12.4, nostril_x=8.7, nostril_z0=24.0,
        lip_l=0.82, lip_u=0.64, corner_l=0.65, corner_r=0.15,
        hat_cap_y=None, glasses_safe=False,
    ),
    'valadares': dict(
        cheek=1.55, hollow=1.65, jaw=1.60, chin=2.35, cleft=1.05,
        brow=2.10, brow_lift=0.35, bridge=1.35, tip=-0.95, nose_up=0.15,
        wing_x=11.8, nostril_x=8.4, nostril_z0=24.0,
        lip_l=0.32, lip_u=0.18, corner_l=-0.45, corner_r=0.20,
        hat_cap_y=42.0, glasses_safe=False,
    ),
    'brito': dict(
        cheek=1.95, hollow=0.95, jaw=3.05, chin=2.75, cleft=0.0,
        brow=2.85, brow_lift=-0.25, bridge=0.85, tip=0.75, nose_up=0.20,
        wing_x=13.2, nostril_x=9.5, nostril_z0=20.0,
        lip_l=0.34, lip_u=0.20, corner_l=-0.65, corner_r=-0.30,
        hat_cap_y=None, glasses_safe=False,
    ),
    'dico': dict(
        cheek=1.80, hollow=0.85, jaw=1.10, chin=1.75, cleft=0.0,
        brow=1.60, brow_lift=0.55, bridge=0.25, tip=0.25, nose_up=0.30,
        wing_x=13.2, nostril_x=9.3, nostril_z0=22.0,
        lip_l=0.52, lip_u=0.30, corner_l=1.75, corner_r=0.40,
        hat_cap_y=None, glasses_safe=True,
    ),
}


def sculpt_hero(p, name, marks):
    """Anatomical primary + secondary facial sculpt in millimetres."""
    mouth, nose = marks
    x, y, z = p.T
    u = np.abs(x)
    g = lambda cx, cy, sx, sy: np.exp(-((u - cx) / sx) ** 2 - ((y - cy) / sy) ** 2)

    mask = smooth(-50.0, 6.0, z) * smooth(-136.0, -106.0, y)
    dx = np.zeros_like(x)
    dy = np.zeros_like(y)
    dz = np.zeros_like(z)

    if name == 'teo':
        ridge = g(38.0, -22.0 + 0.22 * (u - 38.0), 25.0, 16.0)
        dx += 0.36 * 2.5 * ridge - 1.35 * g(55.0, mouth - 6.0, 22.0, 30.0) - 0.32 * g(50.0, mouth + 18.0, 20.0, 20.0)
        dz += 2.35 * ridge - 0.55 * g(44.0, mouth + 17.0, 21.0, 19.0)
        dz += 1.9 * g(0.0, mouth - 29.0, 19.0, 13.0) - 1.15 * g(0.0, mouth - 15.5, 15.0, 5.2)

        orbit = smooth(5.2, 10.5, np.hypot((u - 30.8) * 0.38, y))
        arch = 18.5 + 3.2 * g(41.5, 18.0, 13.0, 22.0)
        dz += orbit * (1.25 * g(28.0, arch, 22.0, 9.0) - 0.95 * g(30.8, 9.5, 17.0, 4.8)
                       + 0.65 * g(30.8, -9.2, 15.0, 3.8) - 0.45 * g(25.0, -14.0, 13.0, 4.2))
        dy += 1.55 * g(42.5, 19.0, 14.0, 8.0) + 0.45 * np.tanh(x / 12.0) * g(30.0, 20.0, 22.0, 10.0)

        dz += -0.75 * g(0.0, nose * 0.46, 7.5, 14.0) - 1.55 * g(0.0, nose, 10.0, 9.0)
        dz += 0.85 * g(11.8, nose - 2.6, 4.8, 5.5) - 1.05 * g(17.2, nose - 1.8, 3.8, 7.2)
        dx -= 1.05 * g(9.8, nose * 0.48, 5.8, 15.0)
        dy += 1.20 * g(0.0, nose, 8.8, 7.5)
        nostril = g(8.2, nose - 5.2, 4.2, 2.7) * smooth(24.0, 36.0, z)
        dz -= 2.9 * nostril
        dy += 1.85 * nostril

        dz += 0.72 * g(4.3, mouth + 12.5, 2.7, 5.8) - 0.36 * g(0.0, mouth + 12.5, 2.4, 5.8)
        dz += 0.85 * g(0.0, mouth - 4.8, 14.5, 4.3) + 0.68 * g(5.8, mouth + 4.4, 9.5, 3.6)
        corners = g(23.5, mouth + 0.8, 9.5, 7.5)
        dy += corners * np.where(x > 0, 1.15, 0.55)
        dz -= 1.25 * g(25.0, mouth + 0.8, 4.6, 5.2)
    elif name == 'nando':
        ridge = g(39.0, -23.0 + 0.20 * (u - 39.0), 25.0, 16.0)
        dx += 0.42 * 2.5 * ridge + 2.65 * g(56.0, mouth - 6.0, 21.0, 29.0) - 0.36 * 1.4 * g(52.0, mouth + 18.0, 21.0, 20.0)
        dz += 2.45 * ridge - 1.35 * g(44.0, mouth + 18.0, 21.0, 20.0)
        dz += 2.85 * g(0.0, mouth - 29.5, 21.0, 14.0) - 1.25 * g(0.0, mouth - 16.0, 16.0, 5.2)
        dz -= 1.15 * g(0.0, mouth - 30.5, 3.8, 7.8)

        orbit = smooth(5.2, 10.5, np.hypot((u - 28.8) * 0.38, y))
        arch = 17.5 + 2.2 * g(40.0, 17.0, 13.0, 22.0)
        dz += orbit * (2.45 * g(26.5, arch, 23.0, 9.0) - 1.05 * g(29.0, 9.0, 17.0, 4.8)
                       + 0.72 * g(29.0, -9.5, 15.0, 3.8) - 0.55 * g(24.0, -14.5, 13.0, 4.2))
        dy += 0.55 * g(41.0, 18.0, 14.0, 8.0) + 0.45 * np.tanh(x / 12.0) * g(29.0, 19.0, 22.0, 10.0)

        dz += 1.25 * g(0.0, nose * 0.45, 8.0, 15.0) - 0.45 * g(0.0, nose, 10.5, 9.5)
        dz += 0.95 * g(12.2, nose - 2.8, 5.0, 5.8) - 1.05 * g(18.0, nose - 2.0, 4.0, 7.8)
        dx -= 0.95 * g(10.0, nose * 0.48, 6.0, 15.5)
        dy += 0.35 * g(0.0, nose, 8.5, 7.5)
        nostril = g(8.8, nose - 5.4, 4.4, 2.8) * smooth(18.0, 30.0, z)
        dz -= 3.2 * nostril
        dy += 2.0 * nostril

        dz += 0.65 * g(4.5, mouth + 12.5, 2.9, 5.8) - 0.30 * g(0.0, mouth + 12.5, 2.5, 5.8)
        dz += 0.55 * g(0.0, mouth - 5.2, 15.0, 4.4) + 0.32 * g(6.0, mouth + 4.4, 9.8, 3.6)
        corners = g(24.0, mouth + 0.8, 9.5, 7.5)
        dy += corners * np.where(x > 0, 0.55, 1.15)
        dz -= 1.25 * g(25.5, mouth + 0.8, 4.6, 5.2)
    else:
        s = CAST_SCULPT[name]
        ex = EYE_CX[name]
        glasses_k = 0.45 if s['glasses_safe'] else 1.0
        hat_mask = smooth(s['hat_cap_y'] + 16.0, s['hat_cap_y'] - 4.0, y) if s['hat_cap_y'] is not None else 1.0

        # Cheekbones, cheek hollow, jawline & chin (smooth broad Gaussians, never pinched)
        ridge = g(38.5, -23.0 + 0.21 * (u - 38.5), 25.0, 16.0)
        dx += 0.38 * s['cheek'] * ridge + s['jaw'] * g(56.0, mouth - 5.0, 21.0, 29.0) - 0.38 * max(0.0, s['hollow']) * g(52.0, mouth + 18.0, 21.0, 20.0)
        dz += s['cheek'] * (0.72 if s['glasses_safe'] else 1.0) * ridge - s['hollow'] * 0.65 * g(44.0, mouth + 18.0, 21.0, 20.0)
        dz += s['chin'] * g(0.0, mouth - 29.0, 21.0, 14.0) - 1.15 * g(0.0, mouth - 16.0, 15.5, 5.2)
        if s['cleft'] > 0.0:
            dz -= s['cleft'] * g(0.0, mouth - 30.0, 3.8, 7.8)

        # Orbital rim & supraorbital brow ridge (preserve Kenji's epicanthus & glasses clearance)
        orbit = smooth(5.4, 10.8, np.hypot((u - ex) * 0.38, y))
        arch = 17.8 + 2.4 * g(ex + 11.0, 17.5, 13.0, 22.0)
        upper_hollow = 0.45 if s.get('epicanthus') else 0.95
        dz += hat_mask * glasses_k * orbit * (
            s['brow'] * g(ex - 2.0, arch, 22.5, 9.0)
            - upper_hollow * g(ex, 9.2, 17.0, 4.8)
            + 0.62 * g(ex, -9.5, 15.0, 3.8)
            - 0.45 * g(ex - 5.0, -14.2, 13.0, 4.2)
        )
        dy += hat_mask * (s['brow_lift'] * g(ex + 11.5, 18.5, 14.0, 8.0) + 0.40 * np.tanh(x / 12.0) * g(ex, 19.5, 22.0, 10.0))

        # Nose bridge, tip, alar wings & deeply carved recessed nostrils
        dz += (s['bridge'] * glasses_k) * g(0.0, nose * 0.46, 8.0, 14.5) + s['tip'] * g(0.0, nose, 10.5, 9.5)
        dz += 0.85 * g(s['wing_x'], nose - 2.6, 5.0, 5.8) - 1.00 * g(s['wing_x'] + 5.6, nose - 1.8, 4.0, 7.6)
        dx -= 0.85 * g(s['wing_x'] - 2.0, nose * 0.48, 6.0, 15.0)
        dy += s['nose_up'] * g(0.0, nose, 8.8, 7.5)
        nostril = g(s['nostril_x'], nose - 5.2, 4.3, 2.7) * smooth(s['nostril_z0'] - 6.0, s['nostril_z0'] + 6.0, z)
        dz -= 2.95 * nostril
        dy += 1.85 * nostril

        # Philtrum, Cupid's bow, restrained natural lips, tucked mouth corners
        dz += 0.65 * g(4.4, mouth + 12.5, 2.8, 5.8) - 0.30 * g(0.0, mouth + 12.5, 2.5, 5.8)
        dz += s['lip_l'] * g(0.0, mouth - 5.0, 15.0, 4.4) + s['lip_u'] * g(5.8, mouth + 4.4, 9.6, 3.6)
        corners = g(24.0, mouth + 0.8, 9.5, 7.5)
        dy += corners * np.where(x > 0, s['corner_l'], s['corner_r'])
        dz -= 1.15 * g(25.5, mouth + 0.8, 4.6, 5.2)

    # Subtle ear anatomy refinement (concha depth & outer helix definition)
    ear_mask = smooth(66.0, 75.0, u) * smooth(-44.0, -30.0, y) * smooth(24.0, 12.0, y) * smooth(-125.0, -95.0, z) * smooth(-52.0, -68.0, z)
    concha = g(73.0, -14.0, 6.5, 11.0) * smooth(-95.0, -78.0, z) * smooth(-60.0, -72.0, z)
    dx += ear_mask * (-1.3 * concha)

    return np.column_stack((dx * np.tanh(x / 4.0), dy, dz)) * mask[:, None]


def normals_after_sculpt(p, n, name, marks):
    J = np.stack([sculpt_hero(p + d, name, marks) - sculpt_hero(p - d, name, marks) for d in np.eye(3) * 0.5], axis=-1)
    return unit(np.linalg.solve((np.eye(3) + J).transpose(0, 2, 1), n[..., None])[..., 0])


# ------------------------------------------------------------------ 2. Adaptive Focal Refinement
def refine_pass(data, eligible, max_edge_fn):
    """PN-triangle curved edge split on eligible triangles, preserving open boundaries and rig weights."""
    f, p, n = data['idx'], data['pos'], data['nor']
    edges = np.sort(np.stack((f, np.roll(f, -1, 1)), axis=-1).reshape(-1, 2), axis=1)
    unique, inv, counts = np.unique(edges, axis=0, return_inverse=True, return_counts=True)
    a, b = unique.T
    d = p[b] - p[a]
    mid = (p[a] + p[b]) * 0.5
    size = max_edge_fn(mid)
    split = eligible[a] & eligible[b] & (counts == 2) & (np.linalg.norm(d, axis=1) > size) & ((n[a] * n[b]).sum(1) > 0.55)
    if not split.any():
        return
    mids = np.full(len(a), -1)
    mids[split] = len(p) + np.arange(split.sum())
    a, b = unique[split].T
    d = p[b] - p[a]
    disp = ((n[b] * d).sum(1)[:, None] * n[b] - (n[a] * d).sum(1)[:, None] * n[a]) / 8.0
    for k in ('pos', 'nor', 'uv', 'col', 'pbr'):
        attr = data[k]
        new = (attr[a] + attr[b]) * 0.5
        if k == 'pos':
            new = new + disp
        elif k == 'nor':
            new = unit(new)
        elif k == 'pbr':
            new[:, 2:] = attr[a, 2:]
        data[k] = np.concatenate((attr, new))
    joints = np.zeros((len(a), 4), dtype=int)
    weights = np.zeros_like(joints)
    for t, (i, j) in enumerate(zip(a, b)):
        inf = {}
        for v in (i, j):
            for key, w in zip(data['joints'][v], data['weights'][v]):
                if w:
                    inf[int(key)] = inf.get(int(key), 0) + int(w)
        keys = sorted(inf, key=inf.get, reverse=True)[:4]
        tot = sum(inf[k] for k in keys) or 1
        joints[t, :len(keys)] = keys
        weights[t, :len(keys)] = np.rint(np.array([inf[k] for k in keys]) * 255.0 / tot)
        weights[t, 0] += 255 - weights[t].sum()
    data['joints'] = np.concatenate((data['joints'], joints))
    data['weights'] = np.concatenate((data['weights'], weights))
    tris = []
    for tri, mid_i in zip(f, mids[inv].reshape(-1, 3)):
        va, vb, vc = tri
        mx, my, mz = mid_i
        if mx + my + mz == -3:
            tris.append(tri)
            continue
        if min(mid_i) >= 0:
            tris.extend(((va, mx, mz), (vb, my, mx), (vc, mz, my), (mx, my, mz)))
            continue
        while mx < 0 or mz >= 0:
            va, vb, vc = vb, vc, va
            mx, my, mz = my, mz, mx
        tris.append((va, mx, vc))
        if my < 0:
            tris.append((mx, vb, vc))
        else:
            tris.extend(((vb, my, mx), (vc, mx, my)))
    data['idx'] = np.array(tris, dtype=int)


def refine_hero(data, name, marks):
    """Two-pass adaptive refinement: silky silhouettes + crisp eyelids, nostrils, lips, and ears."""
    mouth, nose = marks
    p = data['pos']
    face = face_mask_of(data, name) & (p[:, 1] > -135.0)
    ears = skull_mask_of(data, name) & (np.abs(p[:, 0]) > 62.0) & (p[:, 1] > -50.0) & (p[:, 1] < 32.0)
    def size1(mid):
        u, y = np.abs(mid[:, 0]), mid[:, 1]
        focal = ((u < 46) & (y > -16) & (y < 20)) | ((u < 30) & (y > mouth - 18) & (y < nose + 14))
        return np.where(focal, 3.6, 5.2)
    refine_pass(data, face | ears, size1)
    p = data['pos']
    face = face_mask_of(data, name) & (p[:, 1] > -135.0)
    def size2(mid):
        u, y, z = np.abs(mid[:, 0]), mid[:, 1], mid[:, 2]
        eyes = (u > 14) & (u < 46) & (y > -11) & (y < 12) & (z > 0)
        nose_lip = (u < 28) & (y > mouth - 12) & (y < nose + 6) & (z > 8)
        return np.where(eyes | nose_lip, 2.55, 99.0)
    refine_pass(data, face, size2)


def _nearest_points(ref_pts, query_pts, max_dist=None):
    """Nearest point lookup using Blender's built-in KDTree (zero external deps)."""
    kd = KDTree(len(ref_pts))
    for idx, pt in enumerate(ref_pts):
        kd.insert(Vector(pt), idx)
    kd.balance()
    dists = np.full(len(query_pts), np.inf, dtype=float)
    idxs = np.zeros(len(query_pts), dtype=int)
    for k, pt in enumerate(query_pts):
        _co, i, d = kd.find(Vector(pt))
        if max_dist is None or d <= max_dist:
            dists[k] = d
            idxs[k] = i
    return dists, idxs


def weld_face_skull_seam(data, name):
    """Ensure split normals and vertex AO match identically along the face <-> skull seam."""
    p, n, col = data['pos'], data['nor'], data['col']
    face_i = np.flatnonzero(face_mask_of(data, name))
    skull_i = np.flatnonzero(skull_mask_of(data, name))
    if not len(face_i) or not len(skull_i):
        return
    dist, idx = _nearest_points(p[skull_i], p[face_i], max_dist=0.9)
    ok = np.isfinite(dist)
    fi = face_i[ok]
    si = skull_i[idx[ok]]
    avg_n = unit(n[fi] + n[si])
    n[fi] = avg_n
    n[si] = avg_n
    avg_ao = 0.5 * (col[fi, 3] + col[si, 3])
    col[fi, 3] = avg_ao
    col[si, 3] = avg_ao


# ------------------------------------------------------------------ 3. Natural Resting Eyelids & 5-Layer Eye Complex
def _append_verts(data, extra):
    if not extra['pos']:
        return
    for k in FIELDS:
        arr = np.asarray(extra[k], dtype=int if k in ('idx', 'weights', 'joints') else float)
        data[k] = np.concatenate((data[k], arr))


def build_eyes_hero(data, name, bones):
    """AAA 5-layer eye complex:
      1. Smooth high-res dual-curvature eyeball with protruding cornea dome (kind=16)
      2. Relaxed natural resting upper-lid drape + moist pink lower waterline on socket (10:5)
      3. Sculpted 3D lacrimal caruncle at each inner canthus (kind=49)
      4. Delicate wet tear meniscus ribbon along each lower lid-globe contact line (kind=49)
      5. Tightly rooted eyelashes following the refined eyelid curve
    """
    p, n, uv, col, pb = data['pos'], data['nor'], data['uv'], data['col'], data['pbr']

    # --- A. Natural resting upper-lid drape (keeps blinks 100% intact)
    lid_bone = bones.index('lids')
    lid_w = (data['weights'] * (data['joints'] == lid_bone)).sum(1) / 255.0
    drape_amt = LID_DRAPE[name]
    eye_cx = EYE_CX[name]
    in_lid = ((pb[:, 2] == 10) | (pb[:, 2] == 31)) & (lid_w > 0.08) & (p[:, 1] > -4.0) & (p[:, 1] < 12.0)
    if in_lid.any():
        ux = np.abs(p[in_lid, 0]) - eye_cx
        span = np.clip(1.0 - (ux / 11.5) ** 2, 0.0, 1.0) ** 0.8
        p[in_lid, 1] -= drape_amt * lid_w[in_lid] * span

    # --- B. Smooth 2-pass subdivision of eyeballs (kind=16) + analytical dual-curvature cornea
    eye_mask = pb[:, 2] == 16
    eye_centers = {}
    eye_radii = {}
    for side in (-1, 1):
        ev = np.flatnonzero(eye_mask & (p[:, 0] * side > 0))
        if len(ev) < 6:
            continue
        ball = p[ev]
        c = np.linalg.lstsq(np.column_stack((2.0 * ball, np.ones(len(ball)))), (ball * ball).sum(1), rcond=None)[0][:3]
        eye_centers[side] = c
        eye_radii[side] = float(np.median(np.linalg.norm(ball - c, axis=1)))

    for _ in range(2):
        eb_mask = data['pbr'][:, 2] == 16
        refine_pass(data, eb_mask, lambda mid: np.full(len(mid), 1.4))

    p, n, uv, col, pb = data['pos'], data['nor'], data['uv'], data['col'], data['pbr']
    CI = np.array([0.0864, 0.4034])
    RI = 0.0345
    for side in (-1, 1):
        ev = np.flatnonzero((pb[:, 2] == 16) & (p[:, 0] * side > 0))
        if len(ev) < 6 or side not in eye_centers:
            continue
        c = eye_centers[side]
        ball = p[ev]
        vec = ball - c
        r_curr = np.linalg.norm(vec, axis=1, keepdims=True)
        rad_dir = vec / np.maximum(r_curr, 1e-6)
        q = ((CI - uv[ev])[:, ::-1]) / RI
        radius = np.linalg.norm(q, axis=1)
        bulge = 0.48 * np.exp(-(radius / 0.85) ** 2) * smooth(1.25, 0.72, radius)
        p[ev] = ball + rad_dir * bulge[:, None]
        inside = radius < 1.1
        normal = rad_dir
        if inside.sum() >= 5:
            basis = np.column_stack((q[inside], np.ones(inside.sum())))
            iris_center = np.linalg.lstsq(basis, p[ev][inside], rcond=None)[0][2]
            cornea_center = iris_center - np.array([0.0, 0.0, 9.2])
            k = smooth(1.38, 0.62, radius)[:, None]
            normal = unit(rad_dir * (1.0 - k) + unit(p[ev] - cornea_center) * k)
        n[ev] = normal
        eye_bone = bones.index('eyeL' if side > 0 else 'eyeR')
        data['joints'][ev] = [eye_bone, 0, 0, 0]
        data['weights'][ev] = [255, 0, 0, 0]

    # --- C. Moist waterline shading on inner eyelid socket rim (10:5)
    face_mask = face_mask_of(data, name)
    sock_mask = (pb[:, 2] == 10) & (pb[:, 3] == 5)
    face_idx = np.flatnonzero(face_mask)
    sock_idx = np.flatnonzero(sock_mask)
    if len(sock_idx) and len(face_idx):
        sp = p[sock_idx]
        d_face, _ = _nearest_points(p[face_idx], sp)
        near_rim = smooth(3.6, 0.4, d_face)
        lower_wl = near_rim * smooth(0.5, -1.8, sp[:, 1]) * smooth(4.0, 9.5, sp[:, 2])
        upper_wl = near_rim * smooth(-0.2, 1.8, sp[:, 1]) * smooth(4.0, 9.5, sp[:, 2])
        col[sock_idx, 0] *= 1.0 - 0.04 * lower_wl - 0.36 * upper_wl
        col[sock_idx, 1] *= 1.0 - 0.24 * lower_wl - 0.42 * upper_wl
        col[sock_idx, 2] *= 1.0 - 0.22 * lower_wl - 0.42 * upper_wl
        pb[sock_idx, 0] = pb[sock_idx, 0] * (1.0 - 0.55 * lower_wl) + 46.0 * (0.55 * lower_wl)

    # --- D. Lacrimal Caruncle (inner canthus) + Wet Lower Tear Meniscus Ribbon (kind=49)
    extra = {k: [] for k in FIELDS}
    head_bone = bones.index('head')
    if len(sock_idx) and len(face_idx):
        d_sock, _ = _nearest_points(p[sock_idx], p[face_idx])
        rim_all = face_idx[d_sock < 0.65]
        for side in (-1, 1):
            rim_s = rim_all[p[rim_all, 0] * side > 0]
            if len(rim_s) < 6 or side not in eye_centers:
                continue
            rp = p[rim_s]
            c_eye = eye_centers[side]
            ic = rp[np.argmin(np.abs(rp[:, 0]))]
            oc = rp[np.argmax(np.abs(rp[:, 0]))]

            # 1) Sculpted Lacrimal Caruncle nestled in the inner eye corner
            car_center = ic + np.array([side * 1.15, 0.15, -0.75])
            rx, ry, rz = 1.65, 1.35, 1.15
            nu, nv = 8, 5
            base = len(data['pos']) + len(extra['pos'])
            for j in range(nv + 1):
                phi = -0.45 * math.pi + (j / nv) * 0.90 * math.pi
                cp, sp_ = math.cos(phi), math.sin(phi)
                for i in range(nu + 1):
                    th = -0.48 * math.pi + (i / nu) * 0.96 * math.pi
                    ct, st_ = math.cos(th), math.sin(th)
                    nx_, ny_, nz_ = side * st_ * cp, sp_, ct * cp
                    pt = car_center + np.array([nx_ * rx, ny_ * ry, nz_ * rz])
                    extra['pos'].append(pt.tolist())
                    extra['nor'].append(unit(np.array([nx_, ny_, nz_])).tolist())
                    extra['uv'].append([0.5, 0.5])
                    shade = 0.78 + 0.22 * ct
                    extra['col'].append([204 * shade, 122 * shade, 118 * shade, 185])
                    extra['pbr'].append([24, 0, 49, 0])
                    extra['joints'].append([head_bone, 0, 0, 0])
                    extra['weights'].append([255, 0, 0, 0])
                    if i and j:
                        a0 = base + (j - 1) * (nu + 1) + (i - 1)
                        a1 = a0 + 1
                        b0 = base + j * (nu + 1) + (i - 1)
                        b1 = b0 + 1
                        if side > 0:
                            extra['idx'].extend(((a0, b0, a1), (a1, b0, b1)))
                        else:
                            extra['idx'].extend(((a0, a1, b0), (a1, b1, b0)))

            # 2) Wet Tear Meniscus Ribbon along the lower eyelid contact line
            mid_y = 0.5 * (ic[1] + oc[1])
            lower_pts = rp[rp[:, 1] <= mid_y + 0.6]
            if len(lower_pts) >= 4:
                order = np.argsort(np.abs(lower_pts[:, 0]))
                lower_pts = lower_pts[order]
                xs = np.abs(lower_pts[:, 0])
                t_raw = (xs - xs[0]) / max(1e-5, xs[-1] - xs[0])
                _, uniq = np.unique(np.round(t_raw, 4), return_index=True)
                t_raw = t_raw[uniq]
                lower_pts = lower_pts[uniq]
                if len(lower_pts) >= 3:
                    ts = np.linspace(0.08, 0.93, 15)
                    curve = np.column_stack([np.interp(ts, t_raw, lower_pts[:, k]) for k in range(3)])
                    for _ in range(2):
                        curve[1:-1] = 0.25 * curve[:-2] + 0.5 * curve[1:-1] + 0.25 * curve[2:]
                    base = len(data['pos']) + len(extra['pos'])
                    for idx_c, pt in enumerate(curve):
                        u_t = idx_c / (len(curve) - 1)
                        taper = math.sin(math.pi * u_t) ** 0.55
                        z_tuck = -0.55 if name == 'kenji' else 0.0
                        out_dir = unit(pt - c_eye)
                        p_bot = pt + np.array([0.0, -0.10, -0.35 + z_tuck])
                        p_top = pt + np.array([0.0, (0.40 if name == 'kenji' else 0.58) * taper, -0.62 + z_tuck])
                        n_bot = unit(out_dir + np.array([0.0, 0.45, 0.55]))
                        n_top = unit(out_dir + np.array([0.0, 0.25, 0.70]))
                        for qq, nn_, ao_ in ((p_bot, n_bot, 170), (p_top, n_top, 225)):
                            extra['pos'].append(qq.tolist())
                            extra['nor'].append(nn_.tolist())
                            extra['uv'].append([0.5, 0.5])
                            extra['col'].append([218, 172, 166, ao_])
                            extra['pbr'].append([18, 0, 49, 0])
                            extra['joints'].append([head_bone, 0, 0, 0])
                            extra['weights'].append([255, 0, 0, 0])
                        if idx_c:
                            v0 = base + (idx_c - 1) * 2
                            v1 = v0 + 1
                            v2 = v0 + 2
                            v3 = v0 + 3
                            if side > 0:
                                extra['idx'].extend(((v0, v2, v1), (v1, v2, v3)))
                            else:
                                extra['idx'].extend(((v0, v1, v2), (v1, v3, v2)))
    _append_verts(data, extra)


# ------------------------------------------------------------------ 4. Full Mouth Interior & Lower Teeth
def build_mouth_hero(data, name, bones, marks):
    """Complete mouth interior on LOD 0 (kind=42): upper canines/gums, lower dental arch (jaw), tongue."""
    p = data['pos']
    j, w = data['joints'], data['weights']
    lipu_b = bones.index('lipU')
    head_b = bones.index('head')
    jaw_b = bones.index('jaw')

    face = face_mask_of(data, name)
    upper_lip = face & (np.abs(p[:, 0]) < 8.0) & ((w * (j == lipu_b)).sum(1) > 20)
    if not upper_lip.any():
        return
    u_idx = np.flatnonzero(upper_lip)
    k_low = u_idx[np.argmin(p[u_idx, 1])]
    edge_y = float(p[k_low, 1])
    depth_z = float(p[k_low, 2])

    extra = {k: [] for k in FIELDS}

    def add_grid(nu, nv, fn, bone_ids, bone_ws, rough=185):
        base = len(data['pos']) + len(extra['pos'])
        for r in range(nv + 1):
            v = r / nv
            for c in range(nu + 1):
                u = c / nu
                pt, nor, rgb, ao = fn(u, v)
                extra['pos'].append(pt)
                extra['nor'].append(unit(np.asarray(nor, float)).tolist())
                extra['uv'].append([0.5, 0.5])
                extra['col'].append([rgb[0], rgb[1], rgb[2], ao])
                extra['pbr'].append([rough, 0, 42, 0])
                extra['joints'].append(bone_ids)
                extra['weights'].append(bone_ws)
                if r and c:
                    a0 = base + (r - 1) * (nu + 1) + (c - 1)
                    a1 = a0 + 1
                    b0 = base + r * (nu + 1) + (c - 1)
                    b1 = b0 + 1
                    extra['idx'].extend(((a0, a1, b0), (a1, b1, b0)))

    # Subtle realistic enamel warmth (slightly warmer ivory for elder characters)
    enamel = np.array([186.0, 174.0, 152.0]) if name in ('zefa', 'valadares', 'dico') else np.array([196.0, 184.0, 165.0])
    gum = np.array([142.0, 74.0, 74.0])
    tongue_col = np.array([124.0, 56.0, 60.0])

    # Keep mouth interior cleanly behind resting lip seal on all cast profiles
    z_back = 0.0 if name in ('teo', 'nando') else 2.5
    arch_k = 0.024 if name in ('teo', 'nando') else 0.032

    for side in (-1, 1):
        for t_idx, (x0, x1) in enumerate(((13.8, 19.6), (19.6, 24.4))):
            def upper_lat(u, v, s=side, a=x0, b=x1, ti=t_idx):
                an = 2.0 * u - 1.0
                end = abs(an) ** 4
                x = s * (0.5 * (a + b) + 0.5 * (b - a) * an * (0.98 - 0.08 * (1.0 - v) ** 3))
                y = edge_y + (-0.5 + 0.45 * end + 0.35 * ti + 5.2 * v)
                z = depth_z - (2.1 + z_back) - arch_k * x * x - 0.45 * end - 0.35 * (1.0 - v) ** 4 - 0.4 * v * v
                nor = [x * 0.036 + s * 0.42 * an ** 3, -0.45 * (1.0 - v) ** 3, 1.0]
                shade = (0.76 - 0.10 * ti) * (1.0 - 0.38 * end) * (1.0 - 0.48 * v)
                return [x, y, z], nor, enamel * shade, int(145 * (1.0 - 0.45 * v))
            add_grid(4, 3, upper_lat, [head_b, 0, 0, 0], [255, 0, 0, 0], rough=150)

    def upper_gum(u, v):
        x = (2.0 * u - 1.0) * 23.5
        y = edge_y + 3.4 + 5.2 * v
        z = depth_z - (2.3 + z_back) - arch_k * x * x - 0.8 * v
        nor = [x * 0.035, -0.25, 1.0]
        shade = (0.85 - 0.25 * abs(2.0 * u - 1.0)) * (1.0 - 0.35 * v)
        return [x, y, z], nor, gum * shade, int(125 * (1.0 - 0.4 * v))
    add_grid(12, 3, upper_gum, [head_b, 0, 0, 0], [255, 0, 0, 0], rough=115)

    lower_cuts = [-18.0, -12.4, -6.2, 0.0, 6.2, 12.4, 18.0]
    for ti in range(len(lower_cuts) - 1):
        x0, x1 = lower_cuts[ti], lower_cuts[ti + 1]
        mid_x = 0.5 * (x0 + x1)
        def lower_tooth(u, v, a=x0, b=x1, mx=mid_x):
            an = 2.0 * u - 1.0
            end = abs(an) ** 4
            x = 0.5 * (a + b) + 0.5 * (b - a) * an * (0.97 - 0.07 * v ** 3)
            y = edge_y - 2.6 - 5.4 * (1.0 - v) - 0.35 * end
            z = depth_z - (3.6 + z_back) - (arch_k + 0.004) * x * x - 0.4 * end - 0.35 * (1.0 - v) ** 2
            nor = [x * 0.04 + 0.35 * an ** 3, 0.35 * v ** 3, 1.0]
            dist_c = abs(mx) / 18.0
            shade = (0.76 - 0.14 * dist_c) * (1.0 - 0.42 * end) * (0.62 + 0.38 * v)
            return [x, y, z], nor, enamel * shade, int(125 * (0.55 + 0.45 * v))
        add_grid(4, 3, lower_tooth, [jaw_b, 0, 0, 0], [255, 0, 0, 0], rough=155)

    def lower_gum(u, v):
        x = (2.0 * u - 1.0) * 19.0
        y = edge_y - 12.5 + 4.8 * v
        z = depth_z - (4.0 + z_back) - (arch_k + 0.004) * x * x - 0.5 * (1.0 - v)
        nor = [x * 0.04, 0.25, 1.0]
        shade = 0.72 * (0.7 + 0.3 * v)
        return [x, y, z], nor, gum * shade, int(105 * (0.6 + 0.4 * v))
    add_grid(10, 3, lower_gum, [jaw_b, 0, 0, 0], [255, 0, 0, 0], rough=120)

    def tongue_fn(u, v):
        s = 2.0 * u - 1.0
        w_t = 15.5 * (0.55 + 0.45 * math.sin(math.pi * (0.2 + 0.75 * v)))
        x = s * w_t
        arch_y = 2.6 * (1.0 - s * s) * math.sin(math.pi * v) ** 0.7 - 0.45 * math.exp(-(s / 0.18) ** 2)
        y = edge_y - 8.8 + arch_y + 1.4 * v
        z = depth_z - (8.5 + z_back) - 22.0 * v - 2.4 * s * s
        nor = [s * 0.45, 0.92, 0.32 * (1.0 - v)]
        shade = (0.85 - 0.55 * v) * (0.85 + 0.15 * (1.0 - s * s))
        return [x, y, z], nor, tongue_col * shade, int(115 * (1.0 - 0.65 * v))
    add_grid(8, 6, tongue_fn, [jaw_b, head_b, 0, 0], [216, 39, 0, 0], rough=95)

    _append_verts(data, extra)


# ------------------------------------------------------------------ 5. Hairline Grooming & 3D Volumetric Facial Hair
def groom_hero(data, name, bones, marks):
    """Volumetric crown breakup (where appropriate) + BVH-skinned 3D volumetric facial hair."""
    p, pb = data['pos'], data['pbr']
    f = data['idx']
    head_b = bones.index('head')
    mouth, nose = marks

    if name == 'nando':
        hair_cap = (pb[:, 2] == 11) & (pb[:, 3] == 4)
        hp = p[hair_cap]
        front_edge = smooth(32.0, 58.0, hp[:, 1]) * smooth(90.0, 68.0, hp[:, 1]) * smooth(-12.0, 14.0, hp[:, 2]) * smooth(58.0, 32.0, np.abs(hp[:, 0]))
        p[hair_cap, 2] -= 2.0 * front_edge
        p[hair_cap, 1] -= 0.7 * front_edge

    skin_surf = (pb[:, 2] == 10) & (p[:, 1] > -135.0)
    skin_tris = f[skin_surf[f].all(1)]
    skin_tree = BVHTree.FromPolygons(p.tolist(), skin_tris.tolist(), all_triangles=True)

    hair_surf = (pb[:, 2] == 11) & (pb[:, 0] < 155) & (data['joints'][:, 0] == head_b)
    hair_tris = f[hair_surf[f].all(1)]
    hair_tree = BVHTree.FromPolygons(p.tolist(), hair_tris.tolist(), all_triangles=True) if len(hair_tris) else None

    seeds = dict(teo=704, nando=1103, binho=2501, zefa=2602, kenji=2703, iara=2804, valadares=2905, brito=3006, dico=3107)
    rng = np.random.default_rng(seeds[name])
    extra = {k: [] for k in FIELDS}
    center = np.array([0.0, 17.0, -73.0])

    # Hair texture layer for added strands (kind=11 always tints with the character's hair slot color!)
    hair_layer = dict(teo=1, nando=4, binho=4, zefa=1, kenji=5, iara=1, valadares=5, brito=4, dico=5)[name]

    def add_strand(curve, width, shade, j_list=None, w_list=None, ao_root=155, ao_tip=238, layer=hair_layer):
        if len(curve) < 4:
            return
        radial = unit(curve - center)
        t = np.linspace(0.0, 1.0, len(curve))
        arch = np.sin(np.pi * t)
        tangent = unit(np.gradient(curve, axis=0))
        side = unit(np.cross(radial, tangent))
        bad = np.linalg.norm(np.cross(radial, tangent), axis=1) < 1e-4
        if bad.any():
            side[bad] = np.array([1.0, 0.0, 0.0])
        normal = unit(np.cross(tangent, side))
        wave = rng.uniform(-0.75, 0.75)
        u0 = rng.uniform(0.115, 0.165)
        v0 = rng.uniform(0.105, 0.195)
        for a, pt in enumerate(curve):
            idx_v = len(data['pos']) + len(extra['pos'])
            if a:
                extra['idx'].extend(((idx_v - 2, idx_v, idx_v - 1), (idx_v - 1, idx_v, idx_v + 1)))
            ao_val = ao_root + (ao_tip - ao_root) * (arch[a] ** 0.7)
            j_row = j_list[a] if j_list is not None else [head_b, 0, 0, 0]
            w_row = w_list[a] if w_list is not None else [255, 0, 0, 0]
            for sign in (-1, 1):
                strand_w = width * max(0.07, arch[a] ** 0.55) * (1.20 - 0.55 * t[a])
                extra['pos'].append((pt + side[a] * (sign * strand_w * 0.5 + wave * 0.35 * math.sin(6.0 * t[a]))).tolist())
                extra['nor'].append(unit(normal[a] + side[a] * 0.25 * sign).tolist())
                extra['uv'].append([u0 + 0.138 * t[a], v0 + 0.100 * t[a] + 0.0016 * sign])
                extra['pbr'].append([126, 0, 11, layer])
                extra['col'].append([shade, shade * 0.98, shade * 0.95, ao_val])
                extra['joints'].append(j_row)
                extra['weights'].append(w_row)

    def cast_tuft(directions, width, rise, shade, tree=hair_tree, sink=1.3):
        if tree is None:
            return
        pts, radial = [], unit(directions)
        for vec in radial:
            hit = tree.ray_cast(Vector(center + vec * 165.0), Vector(-vec), 115.0)[0]
            if hit is None:
                continue
            if pts and np.linalg.norm(pts[-1] - np.array(hit)) > 26.0:
                break
            pts.append(np.array(hit))
        if len(pts) < 5:
            return
        curve = np.asarray(pts)
        for _ in range(2):
            curve[1:-1] = 0.25 * curve[:-2] + 0.5 * curve[1:-1] + 0.25 * curve[2:]
        rad = unit(curve - center)
        t = np.linspace(0.0, 1.0, len(curve))
        arch = np.sin(np.pi * t)
        curve = curve + rad * ((rise + sink) * (arch ** 0.65) - sink)[:, None]
        add_strand(curve, width, shade)

    # --- A. Crown & hairline breakup on characters with unhatted sculpted hair caps
    if name in ('teo', 'nando'):
        female = name == 'teo'
        for a in range(110):
            x = rng.uniform(-0.80, 0.80)
            wide = a < 28
            sweep = (0.08 if female else 0.28) * rng.uniform(0.5, 1.45)
            t = np.linspace(0.0, 1.0, 12)
            angle = rng.uniform(0.32, 0.66) + t * rng.uniform(0.95, 1.72)
            across = x * (1.0 - t * (0.42 if female else 0.14)) + np.sin(t * np.pi) * sweep
            height = rng.uniform(0.9, 3.3) if female else rng.uniform(2.0, 5.4)
            width = rng.uniform(0.68, 1.35) if wide else rng.uniform(0.24, 0.65)
            cast_tuft(np.column_stack((across, np.sin(angle), np.cos(angle))), width, height, rng.uniform(192, 250))
        for sign in (-1, 1):
            for _ in range(52):
                t = np.linspace(0.0, 1.0, 11)
                angle = rng.uniform(0.62, 1.12) + t * rng.uniform(1.10, 1.72)
                yy = rng.uniform(-0.14, 0.72) + (0.18 if female else 0.28) * np.sin(t * math.pi)
                cast_tuft(np.column_stack((sign * np.sin(angle), yy, np.cos(angle))), rng.uniform(0.22, 0.82), rng.uniform(0.65, 2.15), rng.uniform(190, 250))
        for _ in range(44 if female else 64):
            x0 = rng.uniform(-0.62, 0.62)
            t = np.linspace(0.0, 1.0, 8)
            if female:
                ang0 = rng.uniform(0.50, 0.68) + 0.08 * (x0 * x0)
                ang = ang0 + t * rng.uniform(0.28, 0.55)
                xx = x0 * (1.0 - 0.18 * t) + rng.uniform(-0.03, 0.03) * np.sin(t * math.pi)
                w_hair, h_hair = rng.uniform(0.22, 0.48), rng.uniform(0.55, 1.45)
            else:
                ang0 = rng.uniform(0.46, 0.66) + 0.08 * (x0 * x0)
                ang = ang0 + t * rng.uniform(0.32, 0.62)
                xx = x0 + 0.12 * t + rng.uniform(-0.04, 0.04) * np.sin(t * math.pi)
                w_hair, h_hair = rng.uniform(0.30, 0.72), rng.uniform(1.1, 2.8)
            cast_tuft(np.column_stack((xx, np.sin(ang), np.cos(ang))), w_hair, h_hair, rng.uniform(185, 240), tree=hair_tree, sink=1.1)
    elif name in ('zefa', 'iara', 'dico') and hair_tree is not None:
        # Subtle swept strands breaking up the cap silhouette cleanly without touching glasses
        n_crown = 65 if name == 'dico' else 58
        for a in range(n_crown):
            x = rng.uniform(-0.75, 0.75)
            t = np.linspace(0.0, 1.0, 11)
            angle = rng.uniform(0.38, 0.68) + t * rng.uniform(0.85, 1.55)
            across = x * (1.0 - t * 0.35) + np.sin(t * np.pi) * (0.14 if name == 'dico' else 0.06)
            cast_tuft(np.column_stack((across, np.sin(angle), np.cos(angle))), rng.uniform(0.26, 0.68), rng.uniform(0.6, 1.85), rng.uniform(192, 248))
        for sign in (-1, 1):
            for _ in range(28):
                t = np.linspace(0.0, 1.0, 10)
                angle = rng.uniform(0.66, 1.10) + t * rng.uniform(0.95, 1.55)
                yy = rng.uniform(0.05, 0.68) + 0.14 * np.sin(t * math.pi)
                cast_tuft(np.column_stack((sign * np.sin(angle), yy, np.cos(angle))), rng.uniform(0.22, 0.62), rng.uniform(0.5, 1.45), rng.uniform(192, 248))

    # --- B. BVH-skinned 3D Volumetric Facial Hair (Beards, Goatee, Mustaches)
    if name in ('nando', 'brito', 'binho', 'valadares', 'dico'):
        def transfer_skin(pt_vec):
            loc, _nor, tri_i, _dist = skin_tree.find_nearest(Vector(pt_vec))
            if tri_i is None:
                return [head_b, 0, 0, 0], [255, 0, 0, 0]
            tri_v = skin_tris[tri_i]
            A, B, C = p[tri_v[0]], p[tri_v[1]], p[tri_v[2]]
            v0, v1, v2 = B - A, C - A, np.array(loc) - A
            d00, d01, d11 = float(v0 @ v0), float(v0 @ v1), float(v1 @ v1)
            d20, d21 = float(v2 @ v0), float(v2 @ v1)
            denom = d00 * d11 - d01 * d01
            if abs(denom) > 1e-8:
                vb = np.clip((d11 * d20 - d01 * d21) / denom, 0.0, 1.0)
                vc = np.clip((d00 * d21 - d01 * d20) / denom, 0.0, 1.0)
                va = max(0.0, 1.0 - vb - vc)
                bc = (va, vb, vc)
            else:
                bc = (1.0, 0.0, 0.0)
            inf = {}
            for vi, bw in zip(tri_v, bc):
                if bw <= 0:
                    continue
                for jb, wb in zip(data['joints'][vi], data['weights'][vi]):
                    if wb:
                        inf[int(jb)] = inf.get(int(jb), 0.0) + bw * int(wb)
            if not inf:
                return [head_b, 0, 0, 0], [255, 0, 0, 0]
            keys = sorted(inf, key=inf.get, reverse=True)[:4]
            tot = sum(inf[k] for k in keys)
            ws = [int(round(255.0 * inf[k] / tot)) for k in keys]
            ws[0] += 255 - sum(ws)
            while len(keys) < 4:
                keys.append(0)
                ws.append(0)
            return keys, ws

        def fh_density(pt):
            x_, y_, z_ = pt
            ax = abs(x_)
            lip_cut = 1.0 - smooth(1.05, 0.0, np.hypot(ax / 24.5, (y_ - mouth) / 8.8))
            not_ear = 1.0 - smooth(63.0, 68.0, ax) * smooth(-46.0, -34.0, y_) * smooth(24.0, 12.0, y_)
            if name in ('nando', 'brito'):
                # Groomed full beard + mustache (Brito slightly fuller & denser)
                lift_c = 2.5 if name == 'brito' else 0.0
                cheek_top = min(-15.0 + lift_c, -63.0 + lift_c + 0.0085 * (ax ** 2) + 0.16 * ax)
                neck_bot = -112.0 + 0.0052 * (ax ** 2) + 0.24 * max(0.0, -z_ - 8.0)
                stache = smooth(nose - 4.0, nose - 12.0, y_) * smooth(mouth + 3.5, mouth + 9.5, y_) * smooth(30.5, 17.0, ax) * smooth(12.0, 22.0, z_)
                jaw_body = smooth(cheek_top + 10.0, cheek_top - 10.0, y_) * smooth(neck_bot - 6.0, neck_bot + 7.0, y_) * smooth(-60.0, -32.0, z_)
                sideburn = smooth(50.0, 58.0, ax) * smooth(20.0, 4.0, y_) * smooth(-62.0, -42.0, z_) * smooth(-22.0, -34.0, z_)
                return float(np.clip(max(jaw_body * lip_cut, stache * lip_cut, sideburn * 0.75) * not_ear, 0.0, 1.0))
            elif name == 'binho':
                # Clean sculpted chin goatee (`queixo`) + subtle soul patch
                chin_w = smooth(30.0, 17.0, ax) * smooth(mouth - 9.0, mouth - 18.0, y_) * smooth(-118.0, -104.0, y_) * smooth(-2.0, 14.0, z_)
                soul = smooth(9.0, 3.5, ax) * smooth(mouth - 4.5, mouth - 9.5, y_) * smooth(mouth - 20.0, mouth - 13.0, y_) * smooth(12.0, 22.0, z_)
                return float(np.clip(max(chin_w, soul * 0.75) * lip_cut, 0.0, 1.0))
            else:
                # Valadares / Dico: fuller, graceful natural classic mustache (`bigode`) curving gently past corners
                st_top = nose - (2.8 if name == 'valadares' else 3.8)
                st_bot = mouth + 2.4
                arch_drop = 0.0054 * (ax ** 2)
                stache = smooth(st_top + 3.0 - arch_drop, st_top - 5.2 - arch_drop, y_) * smooth(st_bot - 1.6 - arch_drop * 0.75, st_bot + 3.6 - arch_drop * 0.75, y_) * smooth(35.5, 21.0, ax) * smooth(10.0, 20.0, z_)
                return float(np.clip(stache * lip_cut, 0.0, 1.0))

        cand = np.flatnonzero(skin_surf & (p[:, 1] < 8.0) & (p[:, 1] > -120.0) & (p[:, 2] > -62.0))
        weights_c = np.array([fh_density(p[i]) for i in cand])
        valid = cand[weights_c > 0.35]
        w_val = weights_c[weights_c > 0.35] ** 1.5
        n_strands = dict(nando=290, brito=330, binho=115, valadares=95, dico=90)[name]
        if len(valid):
            probs = w_val / w_val.sum()
            chosen = rng.choice(valid, size=n_strands, replace=True, p=probs)
            for vi in chosen:
                base_pt = p[vi] + rng.normal(0.0, 1.3, 3)
                loc, nor_v, _, _ = skin_tree.find_nearest(Vector(base_pt))
                if loc is None:
                    continue
                root = np.array(loc)
                s_nor = unit(np.array(nor_v))
                dens = fh_density(root)
                if dens < 0.40:
                    continue
                is_stache = (name in ('valadares', 'dico')) or ((root[1] > mouth + 3.0) and (abs(root[0]) < 29.5) and (root[2] > 14.0))
                if is_stache:
                    part_x = 0.68 if name in ('valadares', 'dico') else 0.55
                    grow = np.array([math.copysign(part_x, root[0] + 1e-4), -0.78, 0.12])
                    length = rng.uniform(2.8, 4.6) * (0.65 + 0.35 * dens)
                    width = rng.uniform(0.24, 0.46)
                    lift = rng.uniform(0.45, 1.05) * dens
                elif name == 'binho':
                    grow = np.array([-0.08 * math.copysign(1.0, root[0]), -0.96, -0.15])
                    length = rng.uniform(2.6, 4.4) * dens
                    width = rng.uniform(0.26, 0.50) * (0.65 + 0.35 * dens)
                    lift = rng.uniform(0.45, 1.15) * dens
                else:
                    grow = np.array([-0.14 * math.copysign(1.0, root[0]) * smooth(20.0, 58.0, abs(root[0])), -0.94, -0.22])
                    chin_boost = 0.55 + 0.52 * smooth(-52.0, -88.0, root[1])
                    b_scale = 1.12 if name == 'brito' else 1.0
                    length = rng.uniform(3.0, 5.2) * dens * chin_boost * b_scale
                    width = rng.uniform(0.28, 0.58) * (0.60 + 0.40 * dens) * b_scale
                    lift = rng.uniform(0.50, 1.38) * dens * chin_boost * b_scale
                tang = unit(grow - s_nor * float(grow @ s_nor))
                n_pts = 5
                curve = np.zeros((n_pts, 3))
                j_list, w_list = [], []
                for k in range(n_pts):
                    tk = k / (n_pts - 1)
                    probe = root + tang * (length * tk) + s_nor * 1.3
                    l2, n2, _, _ = skin_tree.find_nearest(Vector(probe))
                    surf_p = np.array(l2) if l2 is not None else (root + tang * (length * tk))
                    surf_n = unit(np.array(n2)) if n2 is not None else s_nor
                    off = -0.35 * (1.0 - tk) + lift * (math.sin(math.pi * (0.12 + 0.78 * tk)) ** 0.75)
                    curve[k] = surf_p + surf_n * off
                    jb, wb = transfer_skin(surf_p)
                    j_list.append(jb)
                    w_list.append(wb)
                shade = rng.uniform(175.0, 232.0) if name == 'valadares' else rng.uniform(162.0, 218.0)
                add_strand(curve, width, shade, j_list=j_list, w_list=w_list, ao_root=152, ao_tip=232)

    _append_verts(data, extra)


# ------------------------------------------------------------------ 6. UV Remapping & Bake Packet Export
def remap_hero_uvs(data, name):
    """Move cast face AND skull/ears onto dedicated layer 23..31 without touching body skin."""
    pb, uv = data['pbr'], data['uv']
    target_layer = HERO_LAYER[name]

    face = face_mask_of(data, name)
    skull = skull_mask_of(data, name)

    u0, v0, s, du0, dv0 = FACE_REMAP[name]
    uv[face, 0] = np.clip((uv[face, 0] - u0) * s + du0, 0.002, 0.998)
    uv[face, 1] = np.clip((uv[face, 1] - v0) * s + dv0, 0.002, 0.998)
    pb[face, 3] = target_layer

    u0, v0, s, du0, dv0 = SKULL_REMAP[name]
    uv[skull, 0] = np.clip((uv[skull, 0] - u0) * s + du0, 0.002, 0.998)
    uv[skull, 1] = np.clip((uv[skull, 1] - v0) * s + dv0, 0.002, 0.998)
    pb[skull, 3] = target_layer


def export_bake_packet(data, name, marks, occ_full, out_path):
    """Save sculpted head triangles (pos mm, normal, remapped UV, baked AO, brow anchors) for 1024x1024 PBR baking."""
    pb, p, n, uv, f = data['pbr'], data['pos'], data['nor'], data['uv'], data['idx']
    layer = HERO_LAYER[name]
    head_v = (pb[:, 2] == 10) & (pb[:, 3] == layer)
    tri_mask = head_v[f].all(1)
    htris = f[tri_mask]
    tri_u = uv[htris, 0].mean(1)
    is_face_tri = tri_u < 0.722
    brow_v = (pb[:, 2] == 11) & (pb[:, 0] > 155) & (pb[:, 0] < 195)
    brow_pts = p[brow_v] if brow_v.any() else np.zeros((0, 3), np.float32)
    np.savez_compressed(
        out_path,
        pos=p.astype(np.float32),
        nor=n.astype(np.float32),
        uv=uv.astype(np.float32),
        occ=occ_full.astype(np.float32),
        tris=htris.astype(np.int32),
        is_face_tri=is_face_tri,
        marks=np.array(marks, dtype=np.float32),
        brow_pts=brow_pts.astype(np.float32),
    )


def apply_hero_vertex_complexion(p, n, col, pb, name, marks):
    """Anatomically calibrated vertex roughness & minimal nostril-interior backstop."""
    mouth, nose = marks
    layer = HERO_LAYER[name]
    skin = (pb[:, 2] == 10) & (pb[:, 3] == layer)
    x, y, z = p[skin].T
    u = np.abs(x)
    g = lambda cx, cy, sx, sy: np.exp(-((u - cx) / sx) ** 2 - ((y - cy) / sy) ** 2) * smooth(-8.0, 12.0, z)

    # Elder skin slightly drier/softer specular, youthful & dark skin crisp natural sheen
    is_female = name in ('teo', 'zefa', 'iara')
    is_elder = name in ('zefa', 'valadares', 'dico')
    base_val = 154.0 if is_elder else (142.0 if name in ('binho', 'iara') else 146.0)
    base_r = np.full(len(x), base_val)
    t_forehead = g(0.0, 44.0, 28.0, 20.0)
    t_nose = g(0.0, nose + 5.0, 11.0, 18.0)
    cheek_sheen = g(36.0, -20.0, 18.0, 14.0)
    dry_neck = smooth(-82.0, -112.0, y)
    dry_side = smooth(48.0, 74.0, u)
    lip_moist = g(0.0, mouth - 4.0, 15.0, 3.8)
    lip_drop = 44.0 if name == 'teo' else (36.0 if is_female else 24.0)
    t_gain = 0.78 if is_elder else 1.0
    rough = base_r - (24.0 * t_forehead + 28.0 * t_nose + 12.0 * cheek_sheen) * t_gain - lip_drop * lip_moist + 14.0 * dry_neck + 12.0 * dry_side
    pb[skin, 0] = np.clip(rough, 86.0, 178.0)

    nx_c = CAST_SCULPT.get(name, {}).get('nostril_x', 8.5)
    wing_dark = g(nx_c, nose - 5.2, 4.4, 3.0) * smooth(0.15, -0.55, n[skin, 1])
    col[skin, 0] = np.clip(col[skin, 0] * (1.0 - 0.32 * wing_dark), 0.0, 255.0)
    col[skin, 1] = np.clip(col[skin, 1] * (1.0 - 0.38 * wing_dark), 0.0, 255.0)
    col[skin, 2] = np.clip(col[skin, 2] * (1.0 - 0.38 * wing_dark), 0.0, 255.0)

"""Leaf atlas (2x2): broad leaves, palm frond, blossoms, grass. White pixels are tinted by the vertex colour."""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = 512; Q = 3; R = np.random.default_rng(4)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets-src', 'leaves.png')
os.makedirs(os.path.dirname(OUT), exist_ok=True)


def leaf(d, x, y, a, l, w, g):
    """A pointed leaf with a lighter rib."""
    c, s = math.cos(a), math.sin(a); L, Rr = [], []
    for i in range(13):
        t = i / 12; h = w * math.sin(math.pi * t ** .8) ** .9; L.append((x + c * l * t - s * h, y + s * l * t + c * h)); Rr.append((x + c * l * t + s * h, y + s * l * t - c * h))
    d.polygon(L + Rr[::-1], fill=(g, g, int(g * .96), 255)); g2 = int(g * .86); d.polygon(L + [(x + c * l * t / 12, y + s * l * t / 12) for t in range(12, -1, -1)], fill=(g2, g2, int(g2 * .95), 255)); d.line([(x, y), (x + c * l, y + s * l)], fill=(min(255, g + 22),) * 3 + (255,), width=Q)


def tile(fn):
    n = S * Q; im = Image.new('RGBA', (n, n), (150, 150, 145, 0)); fn(ImageDraw.Draw(im), n); a = np.asarray(im).astype(float); al = a[..., 3:] / 255
    # bleed colour outwards so mip levels do not darken the edges
    rgb = a[..., :3] * al; w = al.copy(); im2 = im
    for r in (4, 12, 40):
        b = np.asarray(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float); bw = np.asarray(Image.fromarray((w[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float)[..., None] / 255; f = np.where(bw > .004, b / np.maximum(bw, .004), 0); rgb = np.where(w > .5, rgb, f * (bw > .004)); w = np.maximum(w, (bw > .004) * 1.)
    o = np.dstack([np.clip(np.where(w > 0, rgb, 150), 0, 255), a[..., 3]]).astype(np.uint8); return Image.fromarray(o, 'RGBA').resize((S, S), Image.LANCZOS)


def broad(d, n):
    c = n / 2
    for k in range(7): a = k / 7 * 6.28 + .3; d.line([(c, c), (c + math.cos(a) * n * .36, c + math.sin(a) * n * .36)], fill=(92, 78, 60, 255), width=5)
    P = []
    for i in range(210):
        r = n * .405 * math.sqrt(R.random()); a = R.random() * 6.28; P.append((r, a))
    for r, a in sorted(P, reverse=True): leaf(d, c + r * math.cos(a), c + r * math.sin(a), a + R.normal(0, .7), n * R.uniform(.095, .15), n * R.uniform(.024, .036), int(R.uniform(150, 245)))


def frond(d, n):
    """Palm frond: base at the bottom, tip at the top."""
    m = 46
    for i in range(m):
        t = i / m; y = n * (.985 - .93 * t); l = n * .46 * math.sin(math.pi * min(1, t * .86 + .16)) ** .7 * (1.02 - .35 * t)
        for s in (-1, 1):
            a = -math.pi / 2 + s * (1.18 - .62 * t); g = int(R.uniform(165, 240)); x0 = n / 2; x1, y1 = x0 + math.cos(a) * l, y + math.sin(a) * l + n * .035 * (1 - t); w = n * .0095; mx, my = (x0 + x1) / 2, (y + y1) / 2 - n * .012; d.polygon([(x0, y + w), (mx, my + w * 1.1), (x1, y1), (mx, my - w * 1.0), (x0, y - w)], fill=(g, g, int(g * .92), 255))
    d.polygon([(n / 2 - n * .012, n), (n / 2 + n * .012, n), (n / 2 + 2, n * .05), (n / 2 - 2, n * .05)], fill=(205, 200, 150, 255))


def bloom(d, n):
    c = n / 2
    for i in range(170):
        r = n * .43 * math.sqrt(R.random()); a = R.random() * 6.28; x, y = c + r * math.cos(a), c + r * math.sin(a); g = int(R.uniform(195, 255)); q = n * R.uniform(.016, .028); o = R.random() * 6
        for k in range(5): b = o + k * 1.2566; d.ellipse([x + math.cos(b) * q - q * .8, y + math.sin(b) * q - q * .8, x + math.cos(b) * q + q * .8, y + math.sin(b) * q + q * .8], fill=(g, g, int(g * .97), 255))
        d.ellipse([x - q * .35, y - q * .35, x + q * .35, y + q * .35], fill=(255, 240, 170, 255))


def grass(d, n):
    for i in range(70):
        x = n * R.uniform(.12, .88); h = n * R.uniform(.45, .97) * (1 - abs(x / n - .5) * .8); b = R.normal(0, .13) + (x / n - .5) * .5; w = n * R.uniform(.006, .012); g = int(R.uniform(140, 245)); L, Rr = [], []
        for k in range(9): t = k / 8; X = x + b * n * t * t * .8; Y = n - h * t; ww = w * (1 - t) ** .8; L.append((X - ww, Y)); Rr.append((X + ww, Y))
        d.polygon(L + Rr[::-1], fill=(g, g, int(g * .9), 255))


if __name__ == '__main__':
    A = Image.new('RGBA', (S * 2, S * 2)); [A.paste(tile(f), p) for f, p in ((broad, (0, 0)), (frond, (S, 0)), (bloom, (0, S)), (grass, (S, S)))]; A.paste((255, 255, 255, 255), (0, 0, 4, 4)); A.save(OUT); print(A.size, os.path.getsize(OUT) // 1024, 'KB')

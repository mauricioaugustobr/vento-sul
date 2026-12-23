// Textures derived at load time from the compact assets and from the generated world.
import { ClampToEdgeWrapping, DataArrayTexture, DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, RepeatWrapping, RGBAFormat, Texture, UnsignedByteType, type WebGLRenderer } from 'three';
import { clamp, fbm2, inPoly, sat, smooth } from '../core/math.ts';
import { CELL, N, SIZE, X0, Z0 } from '../world/map.ts';
import { PITCH, PREFABS, type Layout } from '../world/layout.ts';
import type { Terrain } from '../world/terrain.ts';
import { url } from '../core/assets.ts';
import { U } from './materials.ts';
import ATLAS from './atlas.json' with { type: 'json' };

async function pixels(url: string): Promise<ImageData> { const b = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0); b.close(); return x.getImageData(0, 0, c.width, c.height); }

/** 16 tiling height maps -> array texture with a normal in rg and the height in b. */
export async function detailTexture(url: string, aniso: number, half: boolean): Promise<DataArrayTexture> {
  const im = await pixels(url), S = 512, R = half ? 256 : 512, k = S / R, out = new Uint8Array(R * R * 4 * 16), W = im.width, src = im.data, h = new Float32Array(R * R), gain = [1.6, 1.4, 2.0, 1.3, 2.6, 1.8, 1.2, 2.6, 2.6, 2.0, 2.4, 1.8, 2.2, 1.0, 3.0, 2.2];
  for (let l = 0; l < 16; l++) {
    const ox = (l % 4) * S, oy = (l >> 2) * S; for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { let s = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) s += src[((oy + y * k + b) * W + ox + x * k + a) * 4]; h[y * R + x] = s / (k * k * 255); }
    const g = gain[l] * 0.5 * (R / 512), o0 = l * R * R * 4; for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const i = y * R + x, dx = h[y * R + ((x + R - 1) % R)] - h[y * R + ((x + 1) % R)], dy = h[((y + R - 1) % R) * R + x] - h[((y + 1) % R) * R + x], o = o0 + i * 4; out[o] = clamp((dx * g * 4 + 0.5) * 255, 0, 255); out[o + 1] = clamp((dy * g * 4 + 0.5) * 255, 0, 255); out[o + 2] = h[i] * 255; out[o + 3] = 255; }
  }
  const t = new DataArrayTexture(out, R, R, 16); t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = NoColorSpace; t.needsUpdate = true; t.onUpdate = () => { (t.image as { data: unknown }).data = null; t.onUpdate = null; }; return t;
}
/** Skin, clothes and hair of all characters: two array textures filled layer by layer, so that only one decoded image is in memory at a time. */
export async function peopleTextures(r: WebGLRenderer, size: 1024 | 512, aniso: number, progress: (f: number) => void = () => {}): Promise<void> {
  const gl = r.getContext() as WebGL2RenderingContext, n = ATLAS.layers, mips = Math.log2(size) + 1, A = gl.createTexture()!, B = gl.createTexture()!, ext = gl.getExtension('EXT_texture_filter_anisotropic'), T = gl.TEXTURE_2D_ARRAY; let done = 0;
  const bind = (t: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); }, reset = () => { gl.bindTexture(T, null); r.resetState(); };
  for (const [t, f] of [[A, gl.SRGB8_ALPHA8], [B, gl.RGBA8]] as [WebGLTexture, number][]) { bind(t); gl.texStorage3D(T, mips, f, size, size, n); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (ext) gl.texParameterf(T, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } reset();
  const N = size * size, one = async (l: number) => {
    const q = `p/t${size}/${String(l).padStart(2, '0')}`, [c, p] = await Promise.all([pixels(url(q + 'c.webp')), pixels(url(q + 'n.webp'))]), a = new Uint8Array(c.data.buffer), s = p.data, b = new Uint8Array(N * 4); for (let i = 0, o = 0; i < N; i++, o += 4) { b[o] = s[o]; b[o + 1] = s[o + N * 4]; b[o + 2] = s[o + N * 8]; b[o + 3] = s[o + N * 16]; a[o + 3] = s[o + N * 12]; }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const [t, d] of [[A, a], [B, b]] as [WebGLTexture, Uint8Array][]) { bind(t); gl.texSubImage3D(T, 0, 0, 0, l, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, d); } reset(); progress(++done / n);
  }; let next = 0; await Promise.all([0, 1, 2].map(async () => { while (next < n) await one(next++); })); for (const t of [A, B]) { bind(t); gl.generateMipmap(T); } reset();
  for (const [u, t] of [[U.uTA, A], [U.uTB, B]] as const) { const x = new DataArrayTexture(null, size, size, n); (x as unknown as { isExternalTexture: boolean; sourceTexture: WebGLTexture }).isExternalTexture = true; (x as unknown as { sourceTexture: WebGLTexture }).sourceTexture = t; u.value = x; }
}
/** Leaf atlas with alpha rescaled per mip so that distant foliage keeps its density. */
export async function leafTexture(url: string, aniso: number): Promise<Texture> {
  let im = await pixels(url), w = im.width, h = im.height, d = new Uint8Array(im.data.buffer.slice(0)); const levels: { data: Uint8Array; width: number; height: number }[] = [{ data: d, width: w, height: h }], cover = (a: Uint8Array, k: number) => { let c = 0; for (let i = 3; i < a.length; i += 4) if (a[i] * k > 107) c++; return c / (a.length / 4); }, base = cover(d, 1);
  while (w > 1 || h > 1) { const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), o = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0, a = 0; for (let k = 0; k < 4; k++) { const i = (Math.min(h - 1, y * 2 + (k >> 1)) * w + Math.min(w - 1, x * 2 + (k & 1))) * 4, q = d[i + 3] + 1; r += d[i] * q; g += d[i + 1] * q; b += d[i + 2] * q; a += q; } const p = (y * W + x) * 4; o[p] = r / a; o[p + 1] = g / a; o[p + 2] = b / a; o[p + 3] = a / 4 - 1; } d = o; w = W; h = H; let lo = 1, hi = 6; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (cover(o, m) < base) lo = m; else hi = m; } const e = o.slice(); for (let i = 3; i < e.length; i += 4) e[i] = Math.min(255, e[i] * hi); levels.push({ data: w > 2 ? e : o, width: w, height: h }); }
  const t = new DataTexture(levels[0].data, levels[0].width, levels[0].height, RGBAFormat); t.mipmaps = levels as never; t.generateMipmaps = false; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.colorSpace = NoColorSpace; t.needsUpdate = true; return t;
}

/** Terrain heights as a filterable float texture (water depth, grass and weather occlusion). */
export function heightTexture(ter: Terrain): DataTexture { const M = N + 1, a = new Uint16Array(M * M); for (let i = 0; i < a.length; i++) a[i] = DataUtils.toHalfFloat(clamp(ter.h[i], -16, 400)); const t = new DataTexture(a, M, M, RedFormat, HalfFloatType); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; }

/** Biomes: sand, dirt, grass density, canopy shade. */
export function biomeMap(ter: Terrain, lay: Layout): Uint8Array {
  const M = N + 1, o = new Uint8Array(M * M * 4), shade = new Float32Array(M * M);
  for (const p of lay.plants) { const m = PREFABS[p.n], r = (Math.max(m.w, m.d) * p.s) / 2; if (m.h * p.s < 3) continue; const R = r + 3, i0 = Math.max(0, Math.floor((p.x - R - X0) / CELL)), i1 = Math.min(N, Math.ceil((p.x + R - X0) / CELL)), j0 = Math.max(0, Math.floor((p.z - R - Z0) / CELL)), j1 = Math.min(N, Math.ceil((p.z + R - Z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * CELL - p.x, Z0 + j * CELL - p.z), k = j * M + i; shade[k] = Math.min(1, shade[k] + 0.55 * smooth(R + 1, r * 0.35, d)); } }
  // 1 = paved block or building, 2 = tended lawn
  const inCity = new Uint8Array(M * M); for (const b of lay.blocks) { const X = b.poly.map((p) => p[0]), Z = b.poly.map((p) => p[1]), lawn = b.zone === 'vila' || b.zone === 'parque'; for (let j = Math.floor((Math.min(...Z) - Z0) / CELL); j <= Math.ceil((Math.max(...Z) - Z0) / CELL); j++) for (let i = Math.floor((Math.min(...X) - X0) / CELL); i <= Math.ceil((Math.max(...X) - X0) / CELL); i++) { const x = X0 + i * CELL, z = Z0 + j * CELL; if (inPoly(b.poly, x, z)) inCity[j * M + i] = lawn && inPoly(b.inner, x, z) ? 2 : 1; } } for (const s of lay.strips) for (let q = 0; q + 1 < s.p.length; q++) { const a = s.p[q], b = s.p[q + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 0; u <= L; u += CELL / 2) for (let v = -s.w / 2; v <= s.w / 2; v += CELL / 2) { const x = a[0] + ((b[0] - a[0]) * u - (b[1] - a[1]) * v) / L, z = a[1] + ((b[1] - a[1]) * u + (b[0] - a[0]) * v) / L; inCity[Math.round((z - Z0) / CELL) * M + Math.round((x - X0) / CELL)] = 1; } }
  for (const p of lay.inst) { const m = PREFABS[p.n]; const stall = p.n.startsWith('sab_') || p.n === 'barraca'; if (m.w * m.d < 24 && !stall) continue; const c = Math.cos(p.r), s = Math.sin(p.r); for (let a = -m.w / 2 - 1; a <= m.w / 2 + 1; a += 2.4) for (let b = -m.d / 2 - 1; b <= m.d / 2 + 1; b += 2.4) { const i = Math.round((p.x + a * c + b * s - X0) / CELL), j = Math.round((p.z - a * s + b * c - Z0) / CELL); if (i >= 0 && j >= 0 && i < M && j < M) inCity[j * M + i] = 1; } }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i, x = X0 + i * CELL, z = Z0 + j * CELL, h = ter.h[k], d = ter.d[k], kd = ter.kind[k], n = fbm2(x / 46, z / 46, 3), n2 = fbm2(x / 13 + 40, z / 13, 2), sx = i > 0 && i < N ? (ter.h[k + 1] - ter.h[k - 1]) / (2 * CELL) : 0, sz = j > 0 && j < N ? (ter.h[k + M] - ter.h[k - M]) / (2 * CELL) : 0, sl = Math.hypot(sx, sz);
    let sand = kd === 0 && d < 75 ? smooth(4.9, 3.5, h + (n - 0.5) * 2.6) : kd === 4 ? smooth(2.4, 1.4, h + (n - 0.5) * 1.2) : 0; if (d < 0) sand = kd === 3 ? 0.2 : Math.max(sand, 0.85); let dirt = smooth(0.56, 0.74, n * 0.7 + n2 * 0.36); if (kd === 3 && h < 1.5) dirt = 1; if (x > -260 && x < 510 && z > 480 && h > 2.8) dirt = Math.max(dirt, 0.7); const sh = shade[k]; dirt = Math.max(dirt, sh * 0.75 * smooth(0.35, 0.6, n2)); const pit = Math.max(Math.abs(x - PITCH.x) - PITCH.l, Math.abs(z - PITCH.z) - PITCH.w), worn = smooth(9, 2, pit + n2 * 3); dirt = Math.max(dirt, worn * 0.96); const Q = lay.spots.quadra, yard = Q && Math.abs(x - Q.x) < 13 && Math.abs(z - Q.z) < 19 ? 0 : x > 5 && x < 508 && z > 492 && h > 2.8 ? 0 : x > -260 && x < 780 && z > 492 && h > 2.8 && h < 4.5 ? 0.3 : 1, grass = (1 - worn) * yard * sat((1 - sand * 1.6) * (1 - dirt * 0.8) * smooth(0.62, 0.36, sl)) * (h > 1 ? 1 : 0) * (ter.mask[k] || inCity[k] === 1 ? 0 : lay.roadDist(x, z) < 3.6 ? 0 : 1) * (inCity[k] === 2 ? 0.42 : 1) * (kd === 0 && d < 80 ? 0.35 : 1) * (Math.abs(x - 645) < 48 && Math.abs(z - 902) < 46 ? 0.12 : 1);
    o[k * 4] = sand * 255; o[k * 4 + 1] = dirt * 255; o[k * 4 + 2] = grass * 255; o[k * 4 + 3] = sh * 255;
  }
  return o;
}
export function rgba(a: Uint8Array, n: number): DataTexture { const t = new DataTexture(a, n, n, RGBAFormat); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; }

export interface Lamp { x: number; y: number; z: number; c: number; r: number; src: number }
/** Street lighting baked into a map: rgb = square root of the light, a = ground height. */
export function lampMap(ter: Terrain, lay: Layout, R = 1024): { tex: DataTexture; lamps: Lamp[] } {
  const f = new Float32Array(R * R * 3), lamps: Lamp[] = [], px = SIZE / R;
  lay.inst.forEach((i, src) => { const L = PREFABS[i.n].lights; if (!L) return; const c = Math.cos(i.r) * i.s, s = Math.sin(i.r) * i.s; for (const l of L) { const a = l[0] as number, b = l[2] as number; lamps.push({ x: i.x + a * c + b * s, y: i.y + (l[1] as number) * i.s, z: i.z - a * s + b * c, c: parseInt(l[3] as string, 16), r: (l[4] as number) * i.s, src }); } });
  const lin = (v: number) => Math.pow(v / 255, 2.2);
  for (const l of lamps) { const rr = l.r * 1.5, h = Math.max(1.5, l.y - ter.y(l.x, l.z)), i0 = Math.max(0, Math.floor((l.x - rr - X0) / px)), i1 = Math.min(R - 1, Math.ceil((l.x + rr - X0) / px)), j0 = Math.max(0, Math.floor((l.z - rr - Z0) / px)), j1 = Math.min(R - 1, Math.ceil((l.z + rr - Z0) / px)), low = Math.min(1, 0.35 + h * 0.1), cr = low * lin((l.c >> 16) & 255), cg = low * lin((l.c >> 8) & 255), cb = low * lin(l.c & 255); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = X0 + (i + 0.5) * px - l.x, dz = Z0 + (j + 0.5) * px - l.z, d2 = dx * dx + dz * dz; if (d2 > rr * rr) continue; const q = 1 - d2 / (rr * rr), e = (q * q * h * h) / (d2 * 0.55 + h * h), o = (j * R + i) * 3; f[o] += cr * e; f[o + 1] += cg * e; f[o + 2] += cb * e; } }
  const a = new Uint8Array(R * R * 4); for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const k = j * R + i, o = k * 4; for (let c = 0; c < 3; c++) a[o + c] = Math.min(255, Math.sqrt(f[k * 3 + c] / 2.2) * 255); a[o + 3] = clamp(ter.y(X0 + (i + 0.5) * px, Z0 + (j + 0.5) * px), 0, 255); }
  return { tex: rgba(a, R), lamps };
}

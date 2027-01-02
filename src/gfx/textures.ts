// Textures derived at load time from the compact assets and from the generated world.
import { ClampToEdgeWrapping, DataArrayTexture, DataTexture, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RedFormat, RepeatWrapping, RGBAFormat, Texture, UnsignedByteType, type WebGLRenderer } from 'three';
import { clamp, fbm2, inPoly, sat, smooth } from '../core/math.ts';
import { CELL, CIDADE, N, SIZE, X0, Z0 } from '../world/map.ts';
import { PITCH, PREFABS, type Layout } from '../world/layout.ts';
import type { Terrain } from '../world/terrain.ts';
import { url } from '../core/assets.ts';
import { APARELHO } from '../core/aparelho.ts';
import { U } from './materials.ts';
import { waterDetail } from './mar.ts';
import { cobertura } from './nuvens.ts';
import ATLAS from './atlas.json' with { type: 'json' };

/** The canvas is emptied at once: Safari counts every one that is still about. */
async function pixels(url: string): Promise<ImageData> { const b = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), c = document.createElement('canvas'), w = (c.width = b.width), h = (c.height = b.height), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0); b.close(); const d = x.getImageData(0, 0, w, h); c.width = c.height = 0; return d; }

/** Skin under a magnifying glass, 24 mm across: a net of fine lines, pores where they meet, and in the alpha channel the slow blotches of blood and melanin. */
function pores(out: Uint8Array, R: number, o0: number): void {
  const G = 34, n = G * G, px = new Float32Array(n), py = new Float32Array(n), dp = new Float32Array(n), h = new Float32Array(R * R); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) & 0xffffff) / 0xffffff; for (let i = 0; i < n; i++) { px[i] = rnd(); py[i] = rnd(); dp[i] = rnd() < 0.42 ? 0.5 + 0.5 * rnd() : 0; }
  for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const u = ((x + 0.5) / R) * G, v = ((y + 0.5) / R) * G, i0 = Math.floor(u), j0 = Math.floor(v); let a = 9, b = 9, k = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = ((j0 + j + G) % G) * G + ((i0 + i + G) % G), dx = i0 + i + px[q] - u, dy = j0 + j + py[q] - v, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; k = q; } else if (d < b) b = d; } h[y * R + x] = 0.34 + 0.5 * smooth(0, 0.34, b - a) - 0.62 * dp[k] * Math.exp(-(a * a) / 0.028); }
  const g = 1.15 * (R / 512); for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const i = y * R + x, dx = h[y * R + ((x + R - 1) % R)] - h[y * R + ((x + 1) % R)], dy = h[((y + R - 1) % R) * R + x] - h[((y + 1) % R) * R + x], o = o0 + i * 4, T = (6.2831853 * x) / R, U = (6.2831853 * y) / R; out[o] = clamp((dx * g + 0.5) * 255, 0, 255); out[o + 1] = clamp((dy * g + 0.5) * 255, 0, 255); out[o + 2] = clamp(h[i], 0, 1) * 255; out[o + 3] = 127.5 + 30 * (Math.sin(T * 2 + 1.3 * Math.sin(U)) * Math.sin(U * 2 + 1.1 * Math.sin(T * 2 + 1)) + 0.8 * Math.sin(T * 3 + U * 2 + 1.7 * Math.sin(U * 3)) + 0.7 * Math.sin(U * 5 - T * 3 + 1.4 * Math.sin(T * 4)) + 0.5 * Math.sin(T * 7 + 2 * Math.sin(U * 4)) * Math.sin(U * 6)); }
}
/** 16 tiling height maps -> array texture with a normal in rg and the height in b, plus one layer of skin. */
export async function detailTexture(url: string, aniso: number, half: boolean): Promise<DataArrayTexture> {
  const im = await pixels(url), S = im.width / 4, R = Math.min(S, half ? 256 : 512), k = S / R, out = new Uint8Array(R * R * 4 * 17), W = im.width, src = im.data, h = new Float32Array(R * R), gain = [1.6, 1.4, 2.0, 1.3, 2.6, 1.8, 1.2, 2.6, 2.6, 2.0, 2.4, 1.8, 2.2, 1.0, 3.0, 2.2];
  for (let l = 0; l < 16; l++) {
    const ox = (l % 4) * S, oy = (l >> 2) * S; for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { let s = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) s += src[((oy + y * k + b) * W + ox + x * k + a) * 4]; h[y * R + x] = s / (k * k * 255); }
    const g = gain[l] * 0.5 * (R / 512), o0 = l * R * R * 4; for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const i = y * R + x, dx = h[y * R + ((x + R - 1) % R)] - h[y * R + ((x + 1) % R)], dy = h[((y + R - 1) % R) * R + x] - h[((y + 1) % R) * R + x], o = o0 + i * 4; out[o] = clamp((dx * g * 4 + 0.5) * 255, 0, 255); out[o + 1] = clamp((dy * g * 4 + 0.5) * 255, 0, 255); out[o + 2] = h[i] * 255; out[o + 3] = 255; }
  }
  pores(out, R, R * R * 4 * 16);
  waterDetail(out, R);
  cobertura(out, R);
  const t = new DataArrayTexture(out, R, R, 17); t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.colorSpace = NoColorSpace; t.needsUpdate = true; t.onUpdate = () => { (t.image as { data: unknown }).data = null; t.onUpdate = null; }; return t;
}
const JUNTA_V = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`, JUNTA_F = `#version 300 es
precision highp float; uniform highp sampler2D c,n; uniform int S; layout(location=0) out vec4 a; layout(location=1) out vec4 b;
float f(ivec2 p,int k){ return texelFetch(n,p+ivec2(0,k*S),0).r; }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); a=vec4(texelFetch(c,p,0).rgb,f(p,3)); b=vec4(f(p,0),f(p,1),f(p,2),f(p,4)); }`;
/** Skin, clothes and hair of all characters: two array textures. Every sheet comes as a colour picture and a strip of five grey ones; the graphics card puts them together itself, so that nothing has to be read back into memory. */
export async function peopleTextures(r: WebGLRenderer, size: 1024 | 512 | 256, aniso: number, prefeito = false, progress: (f: number) => void = () => {}, rostos = false): Promise<void> {
  const hd = rostos && size < 1024 && r.capabilities.maxTextureSize >= 5120;
  const base = ATLAS.layers + Number(prefeito);
  const total = base + (hd ? 2 : 0);
  await carregarFolhas(r, size, aniso, 0, base, U.uTA, U.uTB, n => progress(n / total));
  // The normal sheet consists of five vertical strips. Small WebGL devices
  // which cannot upload 5120 rows can still use the complete 512 atlas.
  if (hd) {
    try {
      await carregarFolhas(r, 1024, aniso, 23, 2, U.uFaceA, U.uFaceB, n => progress((base + n) / total));
    } catch (e) {
      console.warn('Rostos em alta resolução indisponíveis', e);
      progress(1);
    }
  } else {
    U.uFaceA.value?.dispose(); U.uFaceB.value?.dispose();
    U.uFaceA.value = U.uFaceB.value = null;
  }
}

async function carregarFolhas(r: WebGLRenderer, size: number, aniso: number, inicio: number, n: number, cor: typeof U.uTA, normal: typeof U.uTB, progress: (n: number) => void) {
  const atual = cor.value;
  if (atual instanceof DataArrayTexture && normal.value && atual.image.width === size && atual.image.depth >= n) { progress(n); return; }
  cor.value?.dispose(); normal.value?.dispose();
  cor.value = normal.value = null;
  const gl = r.getContext() as WebGL2RenderingContext, mips = Math.log2(size) + 1, A = gl.createTexture()!, B = gl.createTexture()!, ext = gl.getExtension('EXT_texture_filter_anisotropic'), T = gl.TEXTURE_2D_ARRAY;
  const bind = (t: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); }, reset = () => { gl.bindTexture(T, null); r.resetState(); };
  for (const [t, f] of [[A, gl.SRGB8_ALPHA8], [B, gl.RGBA8]] as [WebGLTexture, number][]) { bind(t); gl.texStorage3D(T, mips, f, size, size, n); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (ext) gl.texParameterf(T, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } reset();
  const prog = gl.createProgram()!, sh = [[gl.VERTEX_SHADER, JUNTA_V], [gl.FRAGMENT_SHADER, JUNTA_F]].map(([k, s]) => { const q = gl.createShader(k as number)!; gl.shaderSource(q, s as string); gl.compileShader(q); gl.attachShader(prog, q); return q; }); gl.linkProgram(prog);
  const fb = gl.createFramebuffer(), vao = gl.createVertexArray(), C = gl.createTexture()!, G = gl.createTexture()!;
  const foto = async (u: string) => {
    const res = await fetch(url(u));
    if (!res.ok) throw new Error(u + ' ' + res.status);
    return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  };
  const one = async (l: number) => {
    const i = inicio + l;
    const q = `p/t${size}/${i === ATLAS.layers ? 'prefeito' : String(i).padStart(2, '0')}`;
    const [c, p] = await Promise.allSettled([foto(q + 'c.webp'), foto(q + 'n.webp')]);
    if (c.status === 'rejected') {
      if (p.status === 'fulfilled') p.value.close();
      throw c.reason;
    }
    if (p.status === 'rejected') {
      c.value.close();
      throw p.reason;
    }
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    try {
      for (const [k, t, f, im] of [[0, C, gl.SRGB8_ALPHA8, c.value], [1, G, gl.RGBA8, p.value]] as const) {
        gl.activeTexture(gl.TEXTURE0 + k);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D, 0, f, gl.RGBA, gl.UNSIGNED_BYTE, im);
      }
    } finally {
      c.value.close();
      p.value.close();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, A, 0, l); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, B, 0, l); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    if (l === 0 && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('people: framebuffer');
    gl.viewport(0, 0, size, size); for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true);
    gl.useProgram(prog); gl.uniform1i(gl.getUniformLocation(prog, 'c'), 0); gl.uniform1i(gl.getUniformLocation(prog, 'n'), 1); gl.uniform1i(gl.getUniformLocation(prog, 'S'), size); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); for (const k of [1, 0]) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, null); } reset();
  };
  let next = 0, done = 0;
  try {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('people: ' + gl.getProgramInfoLog(prog) + sh.map(q => gl.getShaderInfoLog(q)).join());
    // Let all uploads finish before recycling the shared framebuffer, even
    // when the optional close-up copy fails during a network interruption.
    const jobs = Array.from({ length: Math.min(n, APARELHO.movel ? 2 : 4) }, async () => {
      while (next < n) { await one(next++); progress(++done); }
    });
    const result = await Promise.allSettled(jobs);
    for (const job of result) if (job.status === 'rejected') throw job.reason;
    for (const t of [A, B]) { bind(t); gl.generateMipmap(T); }
  } catch (e) {
    gl.deleteTexture(A); gl.deleteTexture(B);
    throw e;
  } finally {
    gl.deleteTexture(C); gl.deleteTexture(G); gl.deleteFramebuffer(fb); gl.deleteVertexArray(vao);
    gl.deleteProgram(prog); for (const q of sh) gl.deleteShader(q);
    reset();
  }
  for (const [u, t] of [[cor, A], [normal, B]] as const) { const x = new DataArrayTexture(null, size, size, n); (x as unknown as { isExternalTexture: boolean; sourceTexture: WebGLTexture }).isExternalTexture = true; (x as unknown as { sourceTexture: WebGLTexture }).sourceTexture = t;
    // Both array textures were allocated here, outside the renderer.
    x.addEventListener('dispose', () => gl.deleteTexture(t));
    u.value = x; }
}
/** Leaf atlas with alpha rescaled per mip so that distant foliage keeps its density. */
export async function leafTexture(url: string, aniso: number): Promise<Texture> {
  let im = await pixels(url), w = im.width, h = im.height, d = new Uint8Array(im.data.buffer.slice(0)); const levels: { data: Uint8Array; width: number; height: number }[] = [{ data: d, width: w, height: h }], cover = (a: Uint8Array, k: number) => { let c = 0; for (let i = 3; i < a.length; i += 4) if (a[i] * k > 107) c++; return c / (a.length / 4); }, base = cover(d, 1);
  while (w > 1 || h > 1) { const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), o = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let r = 0, g = 0, b = 0, a = 0; for (let k = 0; k < 4; k++) { const i = (Math.min(h - 1, y * 2 + (k >> 1)) * w + Math.min(w - 1, x * 2 + (k & 1))) * 4, q = d[i + 3] + 1; r += d[i] * q; g += d[i + 1] * q; b += d[i + 2] * q; a += q; } const p = (y * W + x) * 4; o[p] = r / a; o[p + 1] = g / a; o[p + 2] = b / a; o[p + 3] = a / 4 - 1; } d = o; w = W; h = H; let lo = 1, hi = 6; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (cover(o, m) < base) lo = m; else hi = m; } const e = o.slice(); for (let i = 3; i < e.length; i += 4) e[i] = Math.min(255, e[i] * hi); levels.push({ data: w > 2 ? e : o, width: w, height: h }); }
  const t = new DataTexture(levels[0].data, levels[0].width, levels[0].height, RGBAFormat); t.mipmaps = levels as never; t.generateMipmaps = false; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.colorSpace = NoColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.mipmaps = []; (t.image as { data: unknown }).data = null; t.onUpdate = null; }; return t;
}

/** Terrain heights as a filterable float texture (water depth, grass and weather occlusion). */
export function heightTexture(ter: Terrain): DataTexture { const M = N + 1, a = new Uint16Array(M * M); for (let i = 0; i < a.length; i++) a[i] = DataUtils.toHalfFloat(clamp(ter.h[i], -16, 400)); const t = new DataTexture(a, M, M, RedFormat, HalfFloatType); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; }

/** Biomes: sand, dirt, grass density, canopy shade. */
export function biomeMap(ter: Terrain, lay: Layout): Uint8Array {
  const M = N + 1, o = new Uint8Array(M * M * 4), shade = new Float32Array(M * M), margem = CIDADE.margem ?? 1.5;
  for (const p of lay.plants) { const m = PREFABS[p.n], r = (Math.max(m.w, m.d) * p.s) / 2; if (m.h * p.s < 3) continue; const R = r + 3, i0 = Math.max(0, Math.floor((p.x - R - X0) / CELL)), i1 = Math.min(N, Math.ceil((p.x + R - X0) / CELL)), j0 = Math.max(0, Math.floor((p.z - R - Z0) / CELL)), j1 = Math.min(N, Math.ceil((p.z + R - Z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * CELL - p.x, Z0 + j * CELL - p.z), k = j * M + i; shade[k] = Math.min(1, shade[k] + 0.55 * smooth(R + 1, r * 0.35, d)); } }
  // 1 = paved block or building, 2 = tended lawn
  const inCity = new Uint8Array(M * M); for (const b of lay.blocks) { const X = b.poly.map((p) => p[0]), Z = b.poly.map((p) => p[1]), lawn = b.zone === 'vila' || b.zone === 'parque'; for (let j = Math.floor((Math.min(...Z) - Z0) / CELL); j <= Math.ceil((Math.max(...Z) - Z0) / CELL); j++) for (let i = Math.floor((Math.min(...X) - X0) / CELL); i <= Math.ceil((Math.max(...X) - X0) / CELL); i++) { const x = X0 + i * CELL, z = Z0 + j * CELL; if (inPoly(b.poly, x, z)) inCity[j * M + i] = lawn && inPoly(b.inner, x, z) ? 2 : 1; } }
  // A five-metre biome cell can cover two houses and the entire alley
  // between them. Grass checks the exact footprints of these meshes.
  for (const s of lay.strips) if (s.kind !== 'escada') for (let q = 0; q + 1 < s.p.length; q++) { const a = s.p[q], b = s.p[q + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 0; u <= L; u += CELL / 2) for (let v = -s.w / 2; v <= s.w / 2; v += CELL / 2) { const x = a[0] + ((b[0] - a[0]) * u - (b[1] - a[1]) * v) / L, z = a[1] + ((b[1] - a[1]) * u + (b[0] - a[0]) * v) / L; inCity[Math.round((z - Z0) / CELL) * M + Math.round((x - X0) / CELL)] = 1; } }
  for (const [x0, z0, x1, z1] of CIDADE.lajes ?? []) for (let j = Math.floor((z0 - 1 - Z0) / CELL); j <= Math.ceil((z1 + 1 - Z0) / CELL); j++) for (let i = Math.floor((x0 - 1 - X0) / CELL); i <= Math.ceil((x1 + 1 - X0) / CELL); i++) if (i >= 0 && j >= 0 && i < M && j < M) inCity[j * M + i] = 1; { const E = CIDADE.estadio; if (E) { /* the turf of a stadium is kept short */ const c = Math.cos(E.r), s = Math.sin(E.r), q = E.l + 8; for (let j = Math.floor((E.z - q - Z0) / CELL); j <= Math.ceil((E.z + q - Z0) / CELL); j++) for (let i = Math.floor((E.x - q - X0) / CELL); i <= Math.ceil((E.x + q - X0) / CELL); i++) { const a = X0 + i * CELL - E.x, b = Z0 + j * CELL - E.z; if (Math.abs(a * c + b * s) < E.l + 7 && Math.abs(-a * s + b * c) < E.w + 7) inCity[j * M + i] = 1; } } } const mar = CIDADE.costa.length > 0; // the port of the coast has bare ground behind it
  for (const p of lay.inst) { if (p.n.startsWith('mor_')) continue; const m = PREFABS[p.n]; const stall = p.n.startsWith('sab_') || p.n === 'barraca'; if (m.w * m.d < 24 && !stall) continue; const c = Math.cos(p.r), s = Math.sin(p.r); for (let a = -m.w / 2 - 1; a <= m.w / 2 + 1; a += 2.4) for (let b = -m.d / 2 - 1; b <= m.d / 2 + 1; b += 2.4) { const i = Math.round((p.x + a * c + b * s - X0) / CELL), j = Math.round((p.z - a * s + b * c - Z0) / CELL); if (i >= 0 && j >= 0 && i < M && j < M) inCity[j * M + i] = 1; } }
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
    const k = j * M + i, x = X0 + i * CELL, z = Z0 + j * CELL, h = ter.h[k], d = ter.d[k], kd = ter.kind[k], n = fbm2(x / 46, z / 46, 3), n2 = fbm2(x / 13 + 40, z / 13, 2), sx = i > 0 && i < N ? (ter.h[k + 1] - ter.h[k - 1]) / (2 * CELL) : 0, sz = j > 0 && j < N ? (ter.h[k + M] - ter.h[k - M]) / (2 * CELL) : 0, sl = Math.hypot(sx, sz);
    let sand = kd === 0 && d < 75 ? smooth(4.9, 3.5, h + (n - 0.5) * 2.6) : kd === 4 ? smooth(2.4, 1.4, h + (n - 0.5) * 1.2) : 0; if (d < 0) sand = kd === 3 ? 0.2 : Math.max(sand, 0.85); let dirt = smooth(0.56, 0.74, n * 0.7 + n2 * 0.36); if (kd === 3 && h < margem) dirt = 1; { const q = CIDADE.chao?.(x, z, h); if (q) { sand = Math.max(sand, q[0]); dirt = Math.max(dirt * (1 - (q[2] ?? 0)), q[1]); } } if (mar && x > -260 && x < 510 && z > 480 && h > 2.8) dirt = Math.max(dirt, 0.7); const sh = shade[k]; dirt = Math.max(dirt, sh * 0.75 * smooth(0.35, 0.6, n2)); const pit = Math.max(Math.abs(x - PITCH.x) - PITCH.l, Math.abs(z - PITCH.z) - PITCH.w), worn = smooth(9, 2, pit + n2 * 3); dirt = Math.max(dirt, worn * 0.96); const Q = lay.spots.quadra, yard = Q && Math.abs(x - Q.x) < 13 && Math.abs(z - Q.z) < 19 ? 0 : mar && x > 5 && x < 508 && z > 492 && h > 2.8 ? 0 : mar && x > -260 && x < 780 && z > 492 && h > 2.8 && h < 4.5 ? 0.3 : 1;
    const edge = ter.mask[k] || inCity[k] === 1 ? -1 : lay.roadDist(x, z);
    const grass = (1 - worn) * yard * sat((1 - sand * 1.6) * (1 - dirt * 0.8) * smooth(0.78, 0.36, sl)) * (h > (kd === 3 ? Math.min(1, margem) : 1) ? 1 : 0) * smooth(2.4, 5.9 + (n2 - .5) * 2, edge) * (inCity[k] === 2 ? 0.42 : 1) * (kd === 0 && d < 80 ? 0.35 : 1) * (Math.abs(x - 645) < 48 && Math.abs(z - 902) < 46 ? 0.12 : 1);
    // Exposed soil follows unpaved verges. The existing biome grid
    // interpolates across the seam between asphalt and the terrain.
    if (!inCity[k] && h > 1 && !ter.mask[k] && grass < .12 && sand < .32) {
      dirt = Math.max(dirt, (.54 + .27 * n2) * (1 - smooth(.6, 3.25, edge)));
    }
    o[k * 4] = sand * 255; o[k * 4 + 1] = dirt * 255; o[k * 4 + 2] = grass * 255; o[k * 4 + 3] = sh * 255;
  }
  return o;
}
export function rgba(a: Uint8Array, n: number): DataTexture { const t = new DataTexture(a, n, n, RGBAFormat); t.minFilter = t.magFilter = LinearFilter; t.needsUpdate = true; return t; }

export interface Lamp { x: number; y: number; z: number; c: number; r: number; src: number; /** no halo */ nua?: boolean }
/** Street lighting baked into a map: rgb = square root of the light, a = ground height. */
export function lampMap(ter: Terrain, lay: Layout, R = 1024): { tex: DataTexture; lamps: Lamp[] } {
  const f = new Float32Array(R * R * 3), lamps: Lamp[] = [], px = SIZE / R;
  lay.inst.forEach((i, src) => { const L = PREFABS[i.n].lights; if (!L) return; const c = Math.cos(i.r) * i.s, s = Math.sin(i.r) * i.s; for (const l of L) { const a = l[0] as number, b = l[2] as number; lamps.push({ x: i.x + a * c + b * s, y: i.y + (l[1] as number) * i.s, z: i.z - a * s + b * c, c: parseInt(l[3] as string, 16), r: Math.abs(l[4] as number) * i.s, nua: (l[4] as number) < 0, src }); } });
  const lin = (v: number) => Math.pow(v / 255, 2.2);
  for (const l of lamps) { const rr = l.r * 1.5, h = Math.max(1.5, l.y - ter.y(l.x, l.z)), i0 = Math.max(0, Math.floor((l.x - rr - X0) / px)), i1 = Math.min(R - 1, Math.ceil((l.x + rr - X0) / px)), j0 = Math.max(0, Math.floor((l.z - rr - Z0) / px)), j1 = Math.min(R - 1, Math.ceil((l.z + rr - Z0) / px)), low = Math.min(1, 0.35 + h * 0.1), cr = low * lin((l.c >> 16) & 255), cg = low * lin((l.c >> 8) & 255), cb = low * lin(l.c & 255); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = X0 + (i + 0.5) * px - l.x, dz = Z0 + (j + 0.5) * px - l.z, d2 = dx * dx + dz * dz; if (d2 > rr * rr) continue; const q = 1 - d2 / (rr * rr), e = (q * q * h * h) / (d2 * 0.55 + h * h), o = (j * R + i) * 3; f[o] += cr * e; f[o + 1] += cg * e; f[o + 2] += cb * e; } }
  const a = new Uint8Array(R * R * 4); for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const k = j * R + i, o = k * 4; for (let c = 0; c < 3; c++) a[o + c] = Math.min(255, Math.sqrt(f[k * 3 + c] / 2.2) * 255); a[o + 3] = clamp(ter.y(X0 + (i + 0.5) * px, Z0 + (j + 0.5) * px), 0, 255); }
  return { tex: rgba(a, R), lamps };
}

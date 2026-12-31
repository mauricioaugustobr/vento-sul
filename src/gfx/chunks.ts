// Large static surfaces (terrain, roads) split into chunks that are culled individually and drawn with one multi-draw.
import { BufferAttribute, BufferGeometry, type Camera, type Material } from 'three';
import { BatchBase, PASS, planes, STATS, type GeoPool } from './batch.ts';
import { CELL, N, X0, Z0 } from '../world/map.ts';
import type { Chunk } from '../world/ground.ts';
import type { Terrain } from '../world/terrain.ts';

interface Range { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; s: number[]; c: number[]; d: number }
export class ChunkBatch extends BatchBase {
  ranges: Range[]; lod: number[]; far: number; private list: Range[] = [];
  constructor(geometry: BufferGeometry, material: Material, ranges: Range[], lod: number[], far = 1e9) { super({ geometry } as GeoPool, material, 1, ranges.length); this.ranges = ranges; this.lod = lod; this.far = far; }
  protected override cull(cam: Camera) {
    const F = planes(cam), S = this._multiDrawStarts, C = this._multiDrawCounts, L = this.list; L.length = 0; let n = 0, tris = 0;
    for (const c of this.ranges) { const dx = Math.max(c.x0 - PASS.x, 0, PASS.x - c.x1), dz = Math.max(c.z0 - PASS.z, 0, PASS.z - c.z1), d = Math.sqrt(dx * dx + dz * dz); if (d > this.far || (PASS.id === 3 && d > 500)) continue; let out = false; for (let i = 0; i < 24 && !out; i += 4) if (F[i] * (F[i] > 0 ? c.x1 : c.x0) + F[i + 1] * (F[i + 1] > 0 ? c.y1 : c.y0) + F[i + 2] * (F[i + 2] > 0 ? c.z1 : c.z0) + F[i + 3] < 0) out = true; if (out) continue; c.d = d; L.push(c); }
    if (PASS.id === 0) L.sort((a, b) => a.d - b.d); for (const c of L) { let l = 0; while (l < c.s.length - 1 && c.d > this.lod[l]) l++; if (PASS.id > 1) l = c.s.length - 1; S[n] = c.s[l]; C[n] = c.c[l]; tris += c.c[l]; n++; }
    this._multiDrawCount = n; if (PASS.id === 0) STATS.tris += tris / 3;
  }
}

/** Once the graphics card has a surface its arrays are only in the way. */
function larga(g: BufferGeometry): BufferGeometry { for (const a of [...Object.values(g.attributes), g.index!]) (a as BufferAttribute).onUpload(function (this: BufferAttribute) { (this as { array: unknown }).array = null as never; } as never); return g; }

export function groundBatch(chunks: Iterable<Chunk>, material: Material): ChunkBatch {
  const list = [...chunks]; let nv = 0, ni = 0; for (const c of list) { nv += c.m.pos.length / 3; ni += c.m.idx.length; } const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), g = new Float32Array(nv * 4), col = new Uint8Array(nv * 4), idx = new Uint32Array(ni), R: Range[] = []; let v = 0, k = 0;
  for (const { m } of list) { pos.set(m.pos, v * 3); nor.set(m.nor, v * 4); g.set(m.g, v * 4); col.set(m.col, v * 4); for (let i = 0; i < m.idx.length; i++) idx[k + i] = m.idx[i] + v; const r: Range = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9, s: [k * 4], c: [m.idx.length], d: 0 }; for (let i = 0; i < m.pos.length; i += 3) { r.x0 = Math.min(r.x0, m.pos[i]); r.x1 = Math.max(r.x1, m.pos[i]); r.y0 = Math.min(r.y0, m.pos[i + 1]); r.y1 = Math.max(r.y1, m.pos[i + 1]); r.z0 = Math.min(r.z0, m.pos[i + 2]); r.z1 = Math.max(r.z1, m.pos[i + 2]); } R.push(r); v += m.pos.length / 3; k += m.idx.length; }
  const b = new BufferGeometry(); b.setAttribute('position', new BufferAttribute(pos, 3)); b.setAttribute('normal', new BufferAttribute(nor, 4, true)); b.setAttribute('aG', new BufferAttribute(g, 4)); b.setAttribute('acol', new BufferAttribute(col, 4, true)); b.setIndex(new BufferAttribute(idx, 1)); return new ChunkBatch(larga(b), material, R, []);
}

/** Terrain surface; it dips under roads and blocks so that the two never fight for the same depth. */
export function terrainBatch(ter: Terrain, material: Material): ChunkBatch {
  // Both LODs must tile the entire active grid in even-sized sections.
  const C = N % 26 === 0 ? 26 : 30, K = N / C, M = N + 1, W = C + 1, per = W * W + 4 * W, por = (C * C * 6 * 5) / 4 + (4 * C * 6 * 3) / 2, pos = new Float32Array(K * K * per * 3), nor = new Int8Array(K * K * per * 4), idx = new Uint32Array(K * K * por), R: Range[] = [], H = (i: number, j: number) => ter.h[Math.min(N, Math.max(0, j)) * M + Math.min(N, Math.max(0, i))];
  let base = 0, nv = 0, ni = 0; for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) {
    const i0 = a * C, j0 = b * C; let y0 = 1e9, y1 = -1e9; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const h = H(i0 + i, j0 + j); y0 = Math.min(y0, h); y1 = Math.max(y1, h); } if (y1 < -9) continue;
    const put = (i: number, j: number, dy: number) => { const u = i0 + i, v = j0 + j, k = v * M + u, sx = (H(u + 1, v) - H(u - 1, v)) / (2 * CELL), sz = (H(u, v + 1) - H(u, v - 1)) / (2 * CELL), l = Math.hypot(sx, 1, sz); pos[nv * 3] = X0 + u * CELL; pos[nv * 3 + 1] = ter.h[k] - (ter.mask[k] ? 0.14 : 0) - dy; pos[nv * 3 + 2] = Z0 + v * CELL; nor[nv * 4] = (-sx / l) * 127; nor[nv * 4 + 1] = 127 / l; nor[nv * 4 + 2] = (-sz / l) * 127; nv++; }, tri = (a: number, b: number, c: number) => { idx[ni++] = a; idx[ni++] = b; idx[ni++] = c; };
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) put(i, j, 0); for (let i = 0; i < W; i++) put(i, 0, 3); for (let i = 0; i < W; i++) put(i, C, 3); for (let j = 0; j < W; j++) put(0, j, 3); for (let j = 0; j < W; j++) put(C, j, 3);
    const s: number[] = [], c: number[] = []; for (const q of [1, 2]) { s.push(ni * 4); const n0 = ni, V = (i: number, j: number) => base + j * W + i; for (let j = 0; j < C; j += q) for (let i = 0; i < C; i += q) { const A = V(i, j), B = V(i + q, j), D = V(i, j + q), E = V(i + q, j + q); tri(A, E, B); tri(A, D, E); }
      const sk = (n: number, f: (i: number) => number, flip: boolean) => { for (let i = 0; i < C; i += q) { const p = f(i), r = f(i + q), t = base + W * W + n * W + i, u = t + q; if (flip) { tri(p, r, t); tri(r, u, t); } else { tri(p, t, r); tri(r, t, u); } } }; sk(0, (i) => V(i, 0), false); sk(1, (i) => V(i, C), true); sk(2, (j) => V(0, j), true); sk(3, (j) => V(C, j), false); c.push(ni - n0); }
    R.push({ x0: X0 + i0 * CELL, z0: Z0 + j0 * CELL, x1: X0 + (i0 + C) * CELL, z1: Z0 + (j0 + C) * CELL, y0: y0 - 3, y1, s, c, d: 0 }); base += per;
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(pos.subarray(0, nv * 3), 3)); g.setAttribute('normal', new BufferAttribute(nor.subarray(0, nv * 4), 4, true)); g.setIndex(new BufferAttribute(idx.subarray(0, ni), 1)); return new ChunkBatch(larga(g), material, R, [420]);
}

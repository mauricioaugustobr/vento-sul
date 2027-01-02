// GPU batches: thousands of objects of many shapes in one multi-draw call, culled and LOD-selected per pass on the CPU.
import { INTEIROS, PALMEIRAS } from './inteiros.ts';
import { BufferAttribute, BufferGeometry, DataTexture, FloatType, GLBufferAttribute, Mesh, RedIntegerFormat, RGBAFormat, UnsignedIntType, type Camera, type Material, type Matrix4 } from 'three';
import type { Dados, Geo, Malha } from './glb.ts';

/** Global level-of-detail settings, changed by the quality presets. */
export const LOD = { scale: 1, plants: 1, detail: 0 };
/** Which pass is being drawn: 0 main, 1 near shadow, 2 far shadow, 3 reflection probe. */
export const PASS = { id: 0, x: 0, y: 0, z: 0 };
export const STATS = { tris: 0, inst: 0 };
/** How many times each model of the batch now being drawn appears; the renderer's last step looks here (see `juntaIguais`). */
export const LOTE: { n: Int32Array | null; m: number; k: number } = { n: null, m: 1, k: 0 };
/** three draws a batch as a list of single models, thousands of them. Equal models are far cheaper together, above all on phones, so the last step is taken over: one draw for every kind of model, as many times as it is seen. */
export function juntaIguais(gl: WebGL2RenderingContext) {
  type X = { multiDrawElementsWEBGL(m: number, c: Int32Array, co: number, t: number, s: Int32Array, so: number, n: number): void; multiDrawElementsInstancedWEBGL(m: number, c: Int32Array, co: number, t: number, s: Int32Array, so: number, i: Int32Array, io: number, n: number): void };
  const x = gl.getExtension('WEBGL_multi_draw') as X | null; if (x) { const um = x.multiDrawElementsWEBGL.bind(x); x.multiDrawElementsWEBGL = (m, c, co, t, s, so, n) => { if (LOTE.n) x.multiDrawElementsInstancedWEBGL(m, c, co, t, s, so, LOTE.n, 0, n); else um(m, c, co, t, s, so, n); }; return; }
  const um = gl.drawElements.bind(gl); gl.drawElements = (m, c, t, o) => { if (LOTE.n) gl.drawElementsInstanced(m, c, t, o, LOTE.n[LOTE.k++ % LOTE.m]); else um(m, c, t, o); };
}
/** Most models drawn at once from one batch; the farthest are left out beyond that. */
const TETO = 16384;

/** The graphics card, once there is a picture; and, on phones, which models do without their finest level. */
export const PLACA: { gl: WebGL2RenderingContext | null; /** tells the renderer that somebody else has touched the card */ mexeu: () => void; simples: ((g: Geo, key: string) => boolean) | null } = { gl: null, mexeu: () => {}, simples: null };
type Lista = Float32Array | Int8Array | Uint8Array | Uint16Array | Uint32Array;
/** Attribute, where it is in a model, GL type, numbers per vertex, bytes per number, whether it is a fraction, its array. */
const CAMPOS: [string, 'pos' | 'nor' | 'col' | 'pbr' | 'joints' | 'weights' | 'uv', number, number, number, boolean, new (n: number) => Lista][] = [['position', 'pos', 5126, 3, 4, false, Float32Array], ['normal', 'nor', 5120, 4, 1, true, Int8Array], ['acol', 'col', 5121, 4, 1, true, Uint8Array], ['_pbr', 'pbr', 5121, 4, 1, true, Uint8Array], ['skinIndex', 'joints', 5121, 4, 1, false, Uint8Array], ['skinWeight', 'weights', 5121, 4, 1, true, Uint8Array], ['uv', 'uv', 5123, 2, 2, true, Uint16Array]];
/** Room for vertices and indices. With a graphics card every model goes straight there and leaves nothing behind in memory; without one (the tests) everything stays in arrays. */
export class Cofre {
  geometry = new BufferGeometry(); private ix = new Uint32Array(0); private n: number; private gl = PLACA.gl; private b: (WebGLBuffer | null)[] = []; private a: Lista[] = [];
  constructor(nv: number, ni: number, pele: boolean) {
    const gl = this.gl, g = this.geometry; this.n = pele ? 7 : 4; /* what a buffer is first bound to says for good whether it may hold indices */ const cria = (bytes: number, alvo: 34962 | 34963 = 34962) => { const b = gl!.createBuffer(); gl!.bindBuffer(alvo, b); gl!.bufferData(alvo, Math.max(4, bytes), gl!.STATIC_DRAW); gl!.bindBuffer(alvo, null); this.b.push(b); return b!; }; if (gl) gl.bindVertexArray(null);
    for (let k = 0; k < this.n; k++) { const [nome, , t, s, e, f, A] = CAMPOS[k]; if (gl) g.setAttribute(nome, new GLBufferAttribute(cria(nv * s * e), t as 5126, s, e as 4, nv, f) as unknown as BufferAttribute); else { const a = new A(nv * s); this.a.push(a); g.setAttribute(nome, new BufferAttribute(a, s, f)); } }
    if (gl) {
      // Some streamed batches can leave a region without ever having been
      // drawn. Three only owns those buffers after their first draw.
      g.addEventListener('dispose', () => {
        for (const b of this.b) if (b && gl.isBuffer(b)) gl.deleteBuffer(b);
        this.gl = null;
      });
      g.index = new GLBufferAttribute(cria(ni * 4, gl.ELEMENT_ARRAY_BUFFER), 5125, 1, 4, ni) as unknown as BufferAttribute; PLACA.mexeu(); } else { const a = new Uint32Array(ni); this.a.push(a); g.setIndex(new BufferAttribute(a, 1)); }
  }
  /** Writes a model: its vertices from number v on, its indices from number i on. */
  poe(g: Dados, v: number, i: number) {
    if (!this.gl && this.b.length) return; // a detail arrived after leaving the region
    const gl = this.gl, ix = g.idx; if (gl && this.ix.length < ix.length) this.ix = new Uint32Array(Math.ceil(ix.length * 1.3)); const q = gl ? this.ix.subarray(0, ix.length) : (this.a[this.n] as Uint32Array).subarray(i, i + ix.length); for (let k = 0; k < ix.length; k++) q[k] = ix[k] + v;
    for (let k = 0; k <= this.n; k++) { const d = k < this.n ? g[CAMPOS[k][1]] : q; if (!d) continue; const o = k < this.n ? v * CAMPOS[k][3] : i; if (!gl) { if (k < this.n) this.a[k].set(d, o); continue; } gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.b[k]); gl.bufferSubData(gl.COPY_WRITE_BUFFER, o * d.BYTES_PER_ELEMENT, d as Float32Array<ArrayBuffer>); } if (gl) gl.bindBuffer(gl.COPY_WRITE_BUFFER, null);
  }
}

export interface SlotSize { nv: number; ni: number; n: number }
/** Equal traffic slots followed, optionally, by one larger slot for the driver. */
export interface Slots extends SlotSize { capacity: number; driver?: SlotSize }
/** Runs only on upload, while the decoder still owns its scratch arrays. */
export interface PoolItem { key: string; g: Geo; prepare?: (d: Dados) => void }
export class GeoPool {
  geometry: BufferGeometry; start: number[] = []; count: number[] = []; rad: number[] = []; mid: number[] = []; ids = new Map<string, number>();
  /** Each streaming slot holds a group of parts. Rebind its instances
   * after replacement, before submitting the next frame. */
  replace?: (slot: number, parts: PoolItem[]) => void;
  constructor(list: PoolItem[], pele = false, slots?: Slots) {
    // where a simpler level has to do, it answers to both names
    const tem = new Set(list.map((q) => q.key)), troca: [string, string][] = [], L = list.filter(({ key, g }) => { const b = key.replace(/\.0$/, '.1'); if (b === key || !tem.has(b) || !PLACA.simples?.(g, key) || INTEIROS.has(key)) return true; troca.push([key, b]); return false; });
    let nv = 0, ni = 0;
    for (const { g } of L) { nv += g.nv; ni += g.ni; }
    const reserved = (field: keyof SlotSize) => slots ? slots[field] * slots.capacity + (slots.driver?.[field] ?? 0) : 0;
    const c = new Cofre(nv + reserved('nv'), ni + reserved('ni'), pele);
    this.geometry = c.geometry;
    const put = (items: PoolItem[], i: number, v: number, k: number) => {
      let prepare: PoolItem['prepare'];
      const poe = (d: Dados) => { prepare?.(d); c.poe(d, v, k); this.rad[i] = d.r; this.mid[i * 3] = d.cx; this.mid[i * 3 + 1] = d.cy; this.mid[i * 3 + 2] = d.cz; };
      for (const { key, g, prepare: fn } of items) {
        prepare = fn;
        const m = g as Partial<Malha>;
        if (m.mostra && PLACA.gl) (g as Malha).mostra(poe); else poe(g);
        this.ids.set(key, i); this.start[i] = k * 4; this.count[i] = g.ni;
        v += g.nv; k += g.ni; i++; m.solta?.();
      }
    };
    put(L, 0, 0, 0);
    for (const [a, b] of troca) this.ids.set(a, this.ids.get(b)!);
    for (const [k, i] of [...this.ids]) if (k.endsWith('.1')) { const z = k.slice(0, -1) + '0'; if (!this.ids.has(z)) this.ids.set(z, i); }
    if (!slots) return;
    const first = L.length, keys: string[][] = [];
    // DynBatch sizes its indirect arrays once, when it is constructed.
    this.start.length += reserved('n');
    this.replace = (slot, items) => {
      const limit = slot === slots.capacity ? slots.driver : slots;
      if (!limit || slot < 0 || slot > slots.capacity || items.length > limit.n ||
          items.reduce((v, p) => v + p.g.nv, 0) > limit.nv || items.reduce((i, p) => i + p.g.ni, 0) > limit.ni) throw new Error('GPU slot overflow');
      for (const k of keys[slot] ?? []) this.ids.delete(k);
      keys[slot] = items.map(p => p.key);
      put(items, first + slot * slots.n, nv + slot * slots.nv, ni + slot * slots.ni);
      // On mobile .1 serves both near and medium distances.
      for (const { key } of items) if (key.endsWith('.1')) {
        const z = key.slice(0, -1) + '0';
        if (!this.ids.has(z)) { this.ids.set(z, this.ids.get(key)!); keys[slot].push(z); }
      }
    };
  }
}

const P = new Float32Array(24);
/** Frustum planes (pointing inwards) from a view-projection matrix. */
export function planes(c: Camera) {
  const a = c.projectionMatrix.elements, b = c.matrixWorldInverse.elements, m = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[i * 4 + j] = a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3];
  for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, r = i >> 1; let x = m[3] + s * m[r], y = m[7] + s * m[4 + r], z = m[11] + s * m[8 + r], w = m[15] + s * m[12 + r]; const l = Math.hypot(x, y, z) || 1; P[i * 4] = x / l; P[i * 4 + 1] = y / l; P[i * 4 + 2] = z / l; P[i * 4 + 3] = w / l; } return P;
}

export class BatchBase extends Mesh {
  isBatchedMesh = true; _multiDrawInstances = null; _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount = 0; _matricesTexture: DataTexture; _indirectTexture: DataTexture; _colorsTexture: DataTexture;
  pool: GeoPool; cap: number; mat: Float32Array; /** what is drawn: for every draw the place in this list where its models begin, then the models */ ind: Uint32Array; col: Float32Array; /** how often each draw is repeated; null when every draw is one model */ private vezes: Int32Array | null = null; private vg!: Uint16Array; private vi!: Uint32Array; private conta!: Int32Array; private ordem!: Uint16Array; /** how many fit */ protected cabem: number;
  constructor(pool: GeoPool, material: Material, cap: number, drawCap = cap, junta = false) {
    super(pool.geometry, material); this.pool = pool; this.cap = cap; this.frustumCulled = false; this.matrixAutoUpdate = false;
    const nd = junta ? Math.min(cap, TETO) : drawCap, ng = junta ? pool.start.length : drawCap, s = Math.ceil(Math.ceil(Math.sqrt(cap * 4)) / 4) * 4, q = Math.ceil(Math.sqrt(nd + ng)), c = Math.ceil(Math.sqrt(cap)); this.cabem = nd; if (junta) { this.vezes = new Int32Array(ng); this.vg = new Uint16Array(nd); this.vi = new Uint32Array(nd); this.conta = new Int32Array(ng); this.ordem = new Uint16Array(ng); }
    this.mat = new Float32Array(s * s * 4); this.ind = new Uint32Array(q * q); this.col = new Float32Array(c * c * 4); this._matricesTexture = new DataTexture(this.mat, s, s, RGBAFormat, FloatType); this._indirectTexture = new DataTexture(this.ind, q, q, RedIntegerFormat, UnsignedIntType); this._indirectTexture.internalFormat = 'R32UI'; this._colorsTexture = new DataTexture(this.col, c, c, RGBAFormat, FloatType);
    for (const t of [this._matricesTexture, this._indirectTexture, this._colorsTexture]) t.needsUpdate = true; this._multiDrawStarts = new Int32Array(ng); this._multiDrawCounts = new Int32Array(ng);
  }
  liberaTexturas() {
    this._matricesTexture.dispose();
    this._indirectTexture.dispose();
    this._colorsTexture.dispose();
  }
  /** Colours: c1 and c2 are sRGB integers, state is an 8-bit payload. */
  colour(i: number, c1: number, c2: number, state: number) { const f = (v: number) => { v /= 255; return v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878); }, o = i * 4; this.col[o] = f((c1 >> 16) & 255); this.col[o + 1] = f((c1 >> 8) & 255); this.col[o + 2] = f(c1 & 255); this.col[o + 3] = (((c2 >> 19) & 31) << 11) + (((c2 >> 10) & 63) << 5) + ((c2 >> 3) & 31) + Math.floor(state) * 65536; }
  protected cull(_c: Camera): void {}
  /** For batches that join equal models: number `n` of those seen is instance `i`, drawn with model `g` of the pool. */
  protected ve(n: number, g: number, i: number) { this.vg[n] = g; this.vi[n] = i; }
  /** One draw for every model among the `n` that were seen, in the order in which they first appeared: nearest first. */
  protected fecha(n: number) {
    const G = this.vg, I = this.vi, c = this.conta, O = this.ordem, N = this.vezes!, S = this._multiDrawStarts, C = this._multiDrawCounts, L = this.ind, gs = this.pool.start, gc = this.pool.count; let m = 0; for (let k = 0; k < n; k++) if (!c[G[k]]++) O[m++] = G[k];
    let o = m; for (let k = 0; k < m; k++) { const g = O[k]; S[k] = gs[g]; C[k] = gc[g]; N[k] = c[g]; L[k] = o; o += c[g]; c[g] = L[k]; } for (let k = 0; k < n; k++) L[c[G[k]]++] = I[k]; for (let k = 0; k < m; k++) c[O[k]] = 0; this._multiDrawCount = m;
  }
  override onBeforeRender = (_r: unknown, _s: unknown, camera: Camera) => {
    this.cull(camera); const n = this._multiDrawCount, L = this.ind; if (!this.vezes) for (let k = n - 1; k >= 0; k--) L[n + k] = L[k]; if (!this.vezes) for (let k = 0; k < n; k++) L[k] = n + k; this._indirectTexture.needsUpdate = true; LOTE.n = this.vezes; LOTE.m = Math.max(1, n); LOTE.k = 0;
  };
  override onAfterRender = () => { LOTE.n = null; };
}

export interface Shape { lods: number[]; r: number; my: number; mx: number; mz: number; max: number; l0: number; l1: number; shadow: number }

/** Never-moving scenery, stored cell by cell. */
export class StaticBatch extends BatchBase {
  shapes: Shape[] = []; private byName = new Map<string, number>(); private cells: { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; a: number; b: number; big: number; d: number }[] = [];
  private px!: Float32Array; private sh!: Uint16Array; hidden!: Uint8Array; plants: boolean; private order: number[] = []; cell = 72;
  constructor(pool: GeoPool, material: Material, cap: number, plants: boolean) { super(pool, material, cap, cap, true); this.plants = plants; }
  shape(name: string): number {
    let k = this.byName.get(name); if (k !== undefined) return k; const p = this.pool, lods: number[] = []; for (let l = 0; l < 3; l++) { const g = p.ids.get(name + '.' + l); if (g !== undefined) lods.push(g); } if (!lods.length) throw new Error('missing model ' + name); const g = lods[0], r = p.rad[g], tree = this.plants && r > 2.2;
    // Palms have an open silhouette. Eight flat fronds read as disconnected
    // triangles well before the trunks become small on the screen.
    const fronds = this.plants && PALMEIRAS.test(name);
    const l0 = fronds ? 25 + r * 5 : 13 + r * 3;
    const l1 = fronds ? 65 + r * 16 : 40 + r * 9;
    const s: Shape = { lods, r, mx: p.mid[g * 3], my: p.mid[g * 3 + 1], mz: p.mid[g * 3 + 2], max: this.plants ? (tree ? 920 : Math.min(170, 46 + r * 42)) : Math.min(4200, 42 + r * 92), l0: this.plants ? l0 : Math.min(72, 9 + r * 6), l1: this.plants ? l1 : Math.min(330, 26 + r * 22), shadow: r }; this.shapes.push(s); this.byName.set(name, this.shapes.length - 1); return this.shapes.length - 1;
  }
  fill(list: { n: string; x: number; y: number; z: number; r: number; s: number; c1: number; c2: number; seed: number; gx?: number; gz?: number }[]) {
    const n = list.length, key = list.map((i) => Math.floor((i.x + 2000) / this.cell) * 4096 + Math.floor((i.z + 2000) / this.cell)), ord = [...key.keys()].sort((a, b) => key[a] - key[b]); this.px = new Float32Array(n * 4); this.sh = new Uint16Array(n); this.hidden = new Uint8Array(n); const slot = new Int32Array(n); let cur = -1, c = this.cells[0];
    ord.forEach((o, i) => {
      const q = list[o], k = this.shape(q.n), s = this.shapes[k], co = Math.cos(q.r) * q.s, si = Math.sin(q.r) * q.s, m = i * 16, x = q.x + s.mx * co + s.mz * si, y = q.y + s.my * q.s, z = q.z - s.mx * si + s.mz * co, r = s.r * q.s; slot[o] = i;
      this.mat.set([co, 0, -si, s.max, 0, q.s, 0, q.seed, si, 0, co, 0, q.x, q.y, q.z, 1], m); if (q.gx || q.gz) this.lean(m, q.gx ?? 0, q.gz ?? 0, q.s); this.colour(i, q.c1, q.c2, q.seed * 255); this.px.set([x, y, z, r], i * 4); this.sh[i] = k;
      if (key[o] !== cur) { cur = key[o]; c = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9, a: i, b: i, big: 0, d: 0 }; this.cells.push(c); } c.b = i + 1; c.x0 = Math.min(c.x0, x - r); c.x1 = Math.max(c.x1, x + r); c.y0 = Math.min(c.y0, y - r); c.y1 = Math.max(c.y1, y + r); c.z0 = Math.min(c.z0, z - r); c.z1 = Math.max(c.z1, z + r); c.big = Math.max(c.big, s.max);
    });
    this._matricesTexture.needsUpdate = this._colorsTexture.needsUpdate = true; return slot;
  }
  /** Tilts an instance so that its upright is square to a slope. */
  private lean(m: number, gx: number, gz: number, s: number) { const M = this.mat, l = Math.hypot(gx, 1, gz), u = [-gx / l, 1 / l, -gz / l], f = [M[m + 8] / s, 0, M[m + 10] / s], d = f[0] * u[0] + f[2] * u[2], F = [f[0] - u[0] * d, -u[1] * d, f[2] - u[2] * d], k = Math.hypot(F[0], F[1], F[2]); for (let i = 0; i < 3; i++) F[i] /= k; const X = [u[1] * F[2] - u[2] * F[1], u[2] * F[0] - u[0] * F[2], u[0] * F[1] - u[1] * F[0]]; for (let i = 0; i < 3; i++) { M[m + i] = X[i] * s; M[m + 4 + i] = u[i] * s; M[m + 8 + i] = F[i] * s; } }
  protected override cull(cam: Camera) {
    const F = planes(cam), pass = PASS.id, cx = PASS.x, cy = PASS.y, cz = PASS.z, gc = this.pool.count, cabem = this.cabem, q = LOD.scale * (this.plants ? LOD.plants : 1); let n = 0, tris = 0; const near = this.order; near.length = 0;
    for (let k = 0; k < this.cells.length; k++) { const c = this.cells[k], dx = Math.max(c.x0 - cx, 0, cx - c.x1), dy = Math.max(c.y0 - cy, 0, cy - c.y1), dz = Math.max(c.z0 - cz, 0, cz - c.z1), d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > c.big * (this.plants ? 1 : q) || (pass === 3 && d > 260)) continue; let out = false; for (let i = 0; i < 6 && !out; i++) { const o = i * 4, x = F[o] > 0 ? c.x1 : c.x0, y = F[o + 1] > 0 ? c.y1 : c.y0, z = F[o + 2] > 0 ? c.z1 : c.z0; if (F[o] * x + F[o + 1] * y + F[o + 2] * z + F[o + 3] < 0) out = true; } if (out) continue; c.d = d; near.push(k); }
    if (pass === 0) near.sort((a, b) => this.cells[a].d - this.cells[b].d); const px = this.px, bias = pass === 0 ? 0 : pass === 1 ? 1 : 2, small = pass === 2 ? 1.9 : pass === 3 ? 3 : pass === 1 ? 0.25 : 0;
    for (const k of near) { const c = this.cells[k]; for (let i = c.a; i < c.b; i++) {
      if (this.hidden[i]) continue; const o = i * 4, x = px[o], y = px[o + 1], z = px[o + 2], r = px[o + 3], s = this.shapes[this.sh[i]]; if (r < small) continue; const dx = x - cx, dy = y - cy, dz = z - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - r; if (d > s.max * (this.plants ? 1 : q)) continue; let out = false; for (let f = 0; f < 24; f += 4) if (F[f] * x + F[f + 1] * y + F[f + 2] * z + F[f + 3] < -r) { out = true; break; } if (out) continue;
      // Keep the close mesh and the full skyline. Under GPU pressure,
      // change only the detail transition distances outside the first 12 m.
      const dist = d + Math.max(0, d - 12) * LOD.detail;
      let l = dist < s.l0 * q ? 0 : dist < s.l1 * q ? 1 : 2; l += bias; if (l >= s.lods.length) l = s.lods.length - 1; const g = s.lods[l]; if (n >= cabem) break; tris += gc[g]; this.ve(n++, g, i);
    } }
    this.fecha(n); if (pass === 0) { STATS.tris += tris / 3; STATS.inst += n; }
  }
}

/** Moving parts: vehicles, wheels, knocked-over props. */
export class DynBatch extends BatchBase {
  private free: number[] = []; private lods: (number[] | null)[]; private rad: Float32Array; private maxD: Float32Array; private l0: Float32Array; private l1: Float32Array; private top = 0; vis: Uint8Array;
  constructor(pool: GeoPool, material: Material, cap: number) { super(pool, material, cap, cap, true); this.lods = new Array(cap).fill(null); this.rad = new Float32Array(cap); this.maxD = new Float32Array(cap); this.l0 = new Float32Array(cap); this.l1 = new Float32Array(cap); this.vis = new Uint8Array(cap); for (let i = cap - 1; i >= 0; i--) this.free.push(i); }
  /** Reserves an instance; names are looked up as name.0, name.1, name.2. */
  alloc(name: string, max = 420, l0 = 14, l1 = 55, minLod = 0): number { const i = this.free.pop(); if (i === undefined) return -1; const L: number[] = []; for (let l = 0; l < 3; l++) { const g = this.pool.ids.get(name + '.' + l); if (g !== undefined && l >= minLod) L.push(g); } if (!L.length) { this.free.push(i); return -1; } this.lods[i] = L; const g = L[0]; this.rad[i] = this.pool.rad[g] + Math.hypot(this.pool.mid[g * 3], this.pool.mid[g * 3 + 1], this.pool.mid[g * 3 + 2]); this.maxD[i] = max; this.l0[i] = l0; this.l1[i] = l1; this.vis[i] = 1; this.mat.fill(0, i * 16, i * 16 + 15); this.mat[i * 16 + 15] = 1; /* nothing to see until it is placed */ this.top = Math.max(this.top, i + 1); return i; }
  release(i: number) { if (i < 0 || !this.lods[i]) return; this.lods[i] = null; this.vis[i] = 0; this.free.push(i); }
  place(i: number, m: Matrix4) { const e = m.elements, o = i * 16; for (let k = 0; k < 16; k++) this.mat[o + k] = e[k]; this.mat[o + 3] = this.mat[o + 7] = this.mat[o + 11] = 0; }
  touch() { this._matricesTexture.needsUpdate = true; } paint() { this._colorsTexture.needsUpdate = true; }
  protected override cull(cam: Camera) {
    const F = planes(cam), pass = PASS.id, gc = this.pool.count, q = LOD.scale; let n = 0, tris = 0;
    for (let i = 0; i < this.top; i++) { const L = this.lods[i]; if (!L || !this.vis[i]) continue; const o = i * 16 + 12, x = this.mat[o], y = this.mat[o + 1], z = this.mat[o + 2], r = this.rad[i], d = Math.hypot(x - PASS.x, y - PASS.y, z - PASS.z); if (d > this.maxD[i] * q || (pass === 2 && r < 1) || (pass === 1 && d > 70)) continue; let out = false; for (let f = 0; f < 24; f += 4) if (F[f] * x + F[f + 1] * y + F[f + 2] * z + F[f + 3] < -r) { out = true; break; } if (out) continue; let l = d < this.l0[i] * q ? 0 : d < this.l1[i] * q ? 1 : 2; if (pass) l = Math.max(l, pass === 1 ? 1 : 2); if (l >= L.length) l = L.length - 1; const g = L[l]; tris += gc[g]; this.ve(n++, g, i); }
    this.fecha(n); if (pass === 0) { STATS.tris += tris / 3; STATS.inst += n; }
  }
}

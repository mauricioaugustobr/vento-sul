// All characters in one multi-draw: bone dual quaternions and outfit colours come from a float texture with one row per person.
import { DataTexture, FloatType, NearestFilter, RGBAFormat, type Camera, type Material } from 'three';
import { COLS, FILM, ROW, RigDef, type Rig } from '../actors/rig.ts';
import type { Umidade } from '../actors/umidade.ts';
import { BatchBase, GeoPool, LOD, PASS, STATS, planes } from './batch.ts';
import type { Geo, Malha } from './glb.ts';
import { U } from './materials.ts';

export type Outfit = Record<number, number>;
const lin = (v: number) => Math.pow(v, 2.2);

export class Crowd extends BatchBase {
  tex: DataTexture; data: Float32Array; /** the three levels of detail of every person; the heroes wear their clothes on top (guarda.ts) */ private lods: (number[] | null)[]; private free: number[] = []; private pos: Float32Array; vis: Uint8Array; defs = new Map<string, RigDef>(); top = 0; /** always drawn with the most detailed model */ hero = -1; /** rows that are mirror images, and of whom */ espelhos = new Map<number, number>();
  constructor(people: Map<string, Geo>, material: Material, cap: number) {
    const list: { key: string; g: Geo }[] = []; for (const [key, g] of people) list.push({ key, g }); super(new GeoPool(list, true), material, cap, cap + 40); for (const [key, g] of people) { const id = key.split('/')[0]; if (this.defs.has(id) || !g.ex.bones) continue; this.defs.set(id, new RigDef(id, g)); (g as Partial<Malha>).solta?.(); }
    this.data = new Float32Array(ROW * cap * 4); this.tex = new DataTexture(this.data, ROW, cap, RGBAFormat, FloatType); this.tex.minFilter = this.tex.magFilter = NearestFilter; this.tex.needsUpdate = true; U.uBones.value = this.tex; this.lods = new Array(cap).fill(null); this.pos = new Float32Array(cap * 3); this.vis = new Uint8Array(cap); for (let i = cap - 1; i >= 0; i--) this.free.push(i);
  }
  get left() { return this.free.length; }
  alloc(id: string): number {
    const i = this.free.pop();
    if (i === undefined) return -1;
    const I = this.pool.ids;
    this.lods[i] = [0, 1, 2].map((l) => I.get(id + '/body.' + l) ?? I.get(id + '/body.1')).filter((g): g is number => g !== undefined);
    this.vis[i] = 1;
    this.top = Math.max(this.top, i + 1);
    const offset = (i * ROW + FILM) * 4;
    this.data.fill(0, offset, offset + 4);
    this.dress(i, this.defs.get(id)!);
    return i;
  }
  /** Which painted shirt the top shows: a layer of the shirt texture, or none. Call it after dress(). */
  estampa(i: number, camada: number) { this.data[(i * ROW + COLS + 2) * 4 + 3] = 2 + camada; }
  /** The spare alpha of hair / eyes selects a hairstyle and enamel without
   * changing the texture layout used by garments, reflections and animation. */
  salao(i: number, id: string, corte: number, esmalte: number) {
    if (i < 0 || (id !== 'teo' && id !== 'nando')) return;
    const k = (i * ROW + COLS) * 4;
    this.data[k + 7] = corte > 0 ? corte + (id === 'teo' ? 1 : 4) : 1;
    this.data[k + 27] = id === 'teo' ? 1 + esmalte : 1;
  }
  /** told when a row becomes free */ solta: (i: number) => void = () => {};
  // Independent of the seven outfit alphas used by expression, nail polish
  // and shirt prints. Mirrors copy this texel along with the skeleton.
  filme(i: number, wet: Umidade) {
    const k = (i * ROW + FILM) * 4;
    this.data[k] = wet.barra;
    this.data[k + 1] = wet.tronco;
    this.data[k + 2] = wet.rosto;
    this.data[k + 3] = wet.cabelo;
  }
  release(i: number) { if (i < 0 || !this.lods[i]) return; this.solta(i); this.lods[i] = null; this.vis[i] = 0; this.free.push(i); }
  /** Colours of skin, hair, top, bottom, shoes, accessories and eyes (kinds 10..16); `o` overrides the model's own as 0xRRGGBB. */
  dress(i: number, d: RigDef, o: Outfit = {}) { for (let s = 0; s < 7; s++) { const c = o[s + 10], k = (i * ROW + COLS + s) * 4, v = c === undefined ? d.slots[s] : [(c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]; for (let j = 0; j < 3; j++) this.data[k + j] = lin(v[j]); this.data[k + 3] = 1; } }
  put(i: number, r: Rig, expr?: readonly [number, number, number, number]) {
    if (i < 0) return;
    r.write(this.data, i * ROW * 4);
    if (expr) {
      // Four spare outfit-slot alphas (skin 90, bottom 93, shoes 94, acc 95) carry live facial expression weights.
      const k = (i * ROW + COLS) * 4;
      this.data[k + 3] = 1 + expr[0];
      this.data[k + 15] = 1 + expr[1];
      this.data[k + 19] = 1 + expr[2];
      this.data[k + 23] = 1 + expr[3];
    }
    this.pos[i * 3] = r.root.x; this.pos[i * 3 + 1] = r.root.y + r.P[1]; this.pos[i * 3 + 2] = r.root.z;
  }
  private esp: number[] = [];
  /** People seen in a mirror: copies of their rows that the shader turns around on the plane U.uEsp. */
  espelha(src: number[]) {
    const E = this.esp; while (E.length < src.length) { const i = this.free.pop(); if (i === undefined) break; E.push(i); this.top = Math.max(this.top, i + 1); } while (E.length > src.length) { const i = E.pop()!; this.lods[i] = null; this.vis[i] = 0; this.free.push(i); }
    this.espelhos.clear(); E.forEach((i, n) => this.espelhos.set(i, src[n])); const e = U.uEsp.value; E.forEach((i, n) => { const s = src[n], k = (i * ROW + 97) * 4 + 3; this.lods[i] = this.lods[s]; this.vis[i] = 1; this.data.copyWithin(i * ROW * 4, s * ROW * 4, (s + 1) * ROW * 4); this.data[k] = -Math.abs(this.data[k]); const x = this.pos[s * 3], y = this.pos[s * 3 + 1], z = this.pos[s * 3 + 2], d = 2 * (x * e.x + y * e.y + z * e.z - e.w); this.pos[i * 3] = x - d * e.x; this.pos[i * 3 + 1] = y - d * e.y; this.pos[i * 3 + 2] = z - d * e.z; });
  }
  touch() { this.tex.needsUpdate = true; }
  /** Level of detail of a person in the current pass, or -1 when there is nothing to draw. */
  nivel(i: number, F: Float32Array): number {
    const L = this.lods[i], pass = PASS.id, q = LOD.scale; if (!L || !this.vis[i] || (pass && this.data[(i * ROW + 97) * 4 + 3] < 0)) return -1; const x = this.pos[i * 3], y = this.pos[i * 3 + 1], z = this.pos[i * 3 + 2], d = Math.hypot(x - PASS.x, y - PASS.y, z - PASS.z), r = 1.6; if (pass === 0 && i !== this.hero && d < 1.4 && Math.hypot(x - PASS.x, z - PASS.z) < 0.5) return -1; /* nobody wants to see the inside of a head */ if (d > (pass === 1 ? 45 : pass === 2 ? 0 : 170 * q)) return -1;
    for (let f = 0; f < 24; f += 4) if (F[f] * x + F[f + 1] * y + F[f + 2] * z + F[f + 3] < -r) return -1; let l = d < (i === this.hero ? 10 : 6.5) * q ? 0 : d < 19 * q ? 1 : 2; if (pass === 1) l = Math.max(l, d < 9 ? 1 : 2); return Math.min(l, L.length - 1);
  }
  protected override cull(cam: Camera) {
    const F = planes(cam), S = this._multiDrawStarts, C = this._multiDrawCounts, gs = this.pool.start, gc = this.pool.count; let n = 0, tris = 0; for (let i = 0; i < this.top; i++) { const l = this.nivel(i, F); if (l < 0) continue; const g = this.lods[i]![l]; S[n] = gs[g]; C[n] = gc[g]; tris += gc[g]; this.ind[n++] = i; } this._multiDrawCount = n; if (PASS.id === 0) { STATS.tris += tris / 3; STATS.inst += n; }
  }
}

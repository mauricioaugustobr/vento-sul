// The clothes of the two heroes. Every garment is a file of its own (`teo.xadrez`) that is fetched when somebody puts it on; it is drawn with the bones and colours of whoever wears it.
import { BufferAttribute, BufferGeometry, type Camera, type Material } from 'three';
import { url } from '../core/assets.ts';
import { BatchBase, PASS, STATS, planes, type GeoPool } from './batch.ts';
import type { Crowd } from './crowd.ts';
import { parseGLB, type Geo } from './glb.ts';

/** Room of one garment with its three levels of detail, and how many garments fit at once: four layers for each of the two, and what they are changing into. */
export const VAGA = { v: 11600, i: 56000, n: 12 };
interface Vaga { id: string; start: number[]; count: number[]; uso: number }
interface Fila { quer: string[]; tem: number[] }

export class Guarda extends BatchBase {
  crowd: Crowd; vagas: Vaga[] = []; /** what every row of the crowd wears: names wanted, and the places that are drawn until all of them have arrived */ filas = new Map<number, Fila>(); private geos = new Map<string, Geo[] | Promise<void>>(); private falta = 0; private livre: (() => void)[] = [];
  /** Where garments come from; the tests have no screen and need none. */ busca: ((id: string) => Promise<Geo[]>) | null = typeof document === 'undefined' ? null : async (id) => { const r = await fetch(url(`p/${id}.glb`)); if (!r.ok) throw new Error(`${id}: ${r.status}`); return parseGLB(await r.arrayBuffer()); };
  constructor(crowd: Crowd, material: Material) {
    const n = VAGA.v * VAGA.n, b = new BufferGeometry(), a = (name: string, t: Float32Array | Int8Array | Uint8Array | Uint16Array, s: number, norm = false) => b.setAttribute(name, new BufferAttribute(t, s, norm)); a('position', new Float32Array(n * 3), 3); a('normal', new Int8Array(n * 4), 4, true); a('acol', new Uint8Array(n * 4), 4, true); a('_pbr', new Uint8Array(n * 4), 4, true); a('skinIndex', new Uint8Array(n * 4), 4); a('skinWeight', new Uint8Array(n * 4), 4, true); a('uv', new Uint16Array(n * 2), 2, true); b.setIndex(new BufferAttribute(new Uint32Array(VAGA.i * VAGA.n), 1));
    super({ geometry: b, start: [], count: [], rad: [], mid: [], ids: new Map() } as unknown as GeoPool, material, 64); this.crowd = crowd; crowd.solta = (i) => this.tira(i); for (let k = 0; k < VAGA.n; k++) this.vagas.push({ id: '', start: [], count: [], uso: 0 });
  }
  /** Puts garments on the person of a row. The old ones stay until every new one is there, so that nobody is ever seen without. */
  veste(row: number, pecas: string[]) { const F = this.filas.get(row); if (F && F.quer.join() === pecas.join()) return; if (F) F.quer = pecas; else this.filas.set(row, { quer: pecas, tem: [] }); this.troca(row); }
  tira(row: number) { const F = this.filas.get(row); if (!F) return; for (const k of F.tem) this.vagas[k].uso--; this.filas.delete(row); }
  /** Everything wanted has arrived (or cannot be had). */
  pronto(): Promise<void> { return this.falta ? new Promise((r) => this.livre.push(r)) : Promise.resolve(); }
  /** Fetches a garment ahead of time. */
  traz(id: string): Geo[] | null {
    const g = this.geos.get(id); if (Array.isArray(g)) { this.geos.delete(id); this.geos.set(id, g); return g; } if (g || !this.busca) return null; this.falta++;
    this.geos.set(id, this.busca(id).then((l) => { this.geos.set(id, l); for (const [k, v] of this.geos) { if (this.geos.size <= 40) break; if (Array.isArray(v) && k !== id && !this.vagas.some((q) => q.uso && q.id === k)) this.geos.delete(k); } }, (e) => { console.warn('roupa', id, e); this.geos.set(id, []); }).then(() => { this.falta--; for (const r of [...this.filas.keys()]) this.troca(r); if (!this.falta) for (const f of this.livre.splice(0)) f(); })); return null;
  }
  private troca(row: number) {
    const F = this.filas.get(row); if (!F || !this.busca) return; const G = F.quer.map((id) => this.traz(id)); if (G.some((g) => !g)) return; const novo: number[] = []; for (let n = 0; n < F.quer.length; n++) { const k = this.guarda(F.quer[n], G[n]!); if (k >= 0) { this.vagas[k].uso++; novo.push(k); } } for (const k of F.tem) this.vagas[k].uso--; F.tem = novo;
  }
  /** Copies a garment into a free place of the shared buffers. */
  private guarda(id: string, L: Geo[]): number {
    let k = this.vagas.findIndex((v) => v.id === id); if (k >= 0) return k; k = this.vagas.findIndex((v) => !v.uso); if (k < 0 || !L.length) return -1; const S = this.vagas[k], b = this.pool.geometry, A = b.attributes as Record<string, BufferAttribute>, ix = b.index!; S.id = id; S.start = []; S.count = []; let v = k * VAGA.v, i = k * VAGA.i; const v0 = v, i0 = i;
    for (const g of [...L].sort((p, q) => p.lod - q.lod)) { const n = g.pos.length / 3; if (v + n > v0 + VAGA.v || i + g.idx.length > i0 + VAGA.i) { console.warn('roupa grande demais', id, g.lod); break; } A.position.array.set(g.pos, v * 3); A.normal.array.set(g.nor, v * 4); A.acol.array.set(g.col, v * 4); A._pbr.array.set(g.pbr, v * 4); A.skinIndex.array.set(g.joints!, v * 4); A.skinWeight.array.set(g.weights!, v * 4); A.uv.array.set(g.uv!, v * 2); for (let q = 0; q < g.idx.length; q++) ix.array[i + q] = g.idx[q] + v; S.start.push(i * 4); S.count.push(g.idx.length); v += n; i += g.idx.length; }
    for (const a of Object.values(A)) { a.addUpdateRange(v0 * a.itemSize, (v - v0) * a.itemSize); a.needsUpdate = true; } ix.addUpdateRange(i0, i - i0); ix.needsUpdate = true; return k;
  }
  protected override cull(cam: Camera) {
    const F = planes(cam), C = this.crowd, S = this._multiDrawStarts, N = this._multiDrawCounts; let n = 0, tris = 0; const poe = (row: number, tem: number[]) => { const l = C.nivel(row, F); if (l < 0) return; for (const k of tem) { const v = this.vagas[k], q = Math.min(l, v.start.length - 1); if (q < 0 || n >= S.length) continue; S[n] = v.start[q]; N[n] = v.count[q]; tris += v.count[q]; this.ind[n++] = row; } };
    for (const [row, f] of this.filas) { poe(row, f.tem); for (const [copia, de] of C.espelhos) if (de === row) poe(copia, f.tem); } this._multiDrawCount = n; if (PASS.id === 0) { STATS.tris += tris / 3; STATS.inst += n; }
  }
}

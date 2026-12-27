// Loose objects drawn one by one: knocked-over furniture, guns in hands, parachutes, packages, the cable cars.
import { Matrix4, Quaternion, Vector3, type ShaderMaterial } from 'three';
import type { Debris } from '../physics/debris.ts';
import { PREFABS } from '../world/layout.ts';
import { DynBatch, GeoPool } from './batch.ts';
import type { Geo } from './glb.ts';
import { mats } from './materials.ts';
import type { Pipeline } from './pipeline.ts';

const M = new Matrix4(), V = new Vector3(), Q = new Quaternion(), Q2 = new Quaternion(), S = new Vector3(1, 1, 1);
export class Props {
  b: DynBatch; dirty = false; /** models asked for that are not in the pool: they would be drawn as nothing at all */ readonly faltou = new Set<string>(); private nomes: Set<string>;
  constructor(lib: Map<string, Geo>, names: Set<string>, cap: number, mat: ShaderMaterial = mats.dyn()) { this.nomes = names; const l: { key: string; g: Geo }[] = []; for (const [key, g] of lib) if (names.has(g.name)) l.push({ key, g }); this.b = new DynBatch(new GeoPool(l), mat, cap); }
  attach(p: Pipeline) { p.add(this.b, { depth: mats.depth('PLACED') }); }
  alloc(n: string, c1 = 0xffffff, c2 = 0x808080, max = 160): number { if (!this.nomes.has(n) && !this.faltou.has(n)) { this.faltou.add(n); console.warn('moving model outside the pool:', n); } const i = this.b.alloc(n, max, 10, 34); if (i >= 0) { this.b.colour(i, c1, c2, 0); this.b.vis[i] = 0; this.dirty = true; } return i; }
  tint(i: number, c1: number, c2: number, state = 0) { if (i < 0) return; this.b.colour(i, c1, c2, state); this.dirty = true; }
  put(i: number, m: Matrix4) { if (i < 0) return; this.b.place(i, m); this.b.vis[i] = 1; }
  set(i: number, x: number, y: number, z: number, yaw = 0, s = 1) { if (i < 0) return; M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S.set(s, s, s)); S.set(1, 1, 1); this.put(i, M); }
  hide(i: number) { if (i >= 0) this.b.vis[i] = 0; }
  free(i: number) { this.b.release(i); }
  /** Draws the knocked-over pieces at their interpolated position. */
  sync(d: Debris, a: number) { for (const p of d.pieces) { if (p.draw < 0) p.draw = this.alloc(p.n, p.inst.c1, p.inst.c2, 40 + Math.max(PREFABS[p.n].h, PREFABS[p.n].w) * 60); const b = p.b, s = p.inst.s; V.set(b.p0.x + (b.p.x - b.p0.x) * a, b.p0.y + (b.p.y - b.p0.y) * a, b.p0.z + (b.p.z - b.p0.z) * a); Q.set(b.q0.x, b.q0.y, b.q0.z, b.q0.w).slerp(Q2.set(b.q.x, b.q.y, b.q.z, b.q.w), a); M.compose(V, Q, S.set(s, s, s)); S.set(1, 1, 1); this.put(p.draw, M); } }
  touch() { this.b.touch(); if (this.dirty) { this.b.paint(); this.dirty = false; } }
}
const UP = new Vector3(0, 1, 0);

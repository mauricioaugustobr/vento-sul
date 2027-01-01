// Fixed-step Rapier world shared by vehicles, people and loose objects. Runs in the browser and in Node.
import RAPIER from '@dimforge/rapier3d-compat';
import { Buckets } from '../core/math.ts';
import { Atmosfera } from '../world/atmosfera.ts';
import { horizonte } from '../world/horizonte.ts';
import type { Ground } from '../world/ground.ts';
import { PREFABS, type Inst, type Layout } from '../world/layout.ts';
import { CELL, N, SIZE, X0, Z0 } from '../world/map.ts';
import { PREDIOS } from '../world/predios.ts';
import type { Terrain } from '../world/terrain.ts';

export { RAPIER };
export const GRAV = 9.81;
/** Collision layers. */
export const LAYER = { world: 1, car: 2, body: 4, prop: 8, rag: 16, loose: 32, /** only the camera feels it */ lente: 64, /** trunks and posts: as solid as the rest of the world, but too thin to hide anything for long */ tronco: 128, /** walls above the railings of the ship, which only people on foot feel */ guarda: 256 };
export const mask = (member: number, filter: number) => ((member << 16) | filter) >>> 0;
export type SurfName = 'asfalto' | 'calcada' | 'pedra' | 'grama' | 'areia' | 'terra' | 'madeira' | 'metal';
/** Grip (dry), grip lost when wet, rolling resistance and roughness per kind of ground. */
export const SURF: Record<SurfName, { mu: number; wet: number; roll: number; bump: number; dust: number }> = {
  asfalto: { mu: 1, wet: 0.24, roll: 0.012, bump: 0, dust: 0 }, calcada: { mu: 0.97, wet: 0.26, roll: 0.014, bump: 0.15, dust: 0 }, pedra: { mu: 0.9, wet: 0.3, roll: 0.02, bump: 0.6, dust: 0 }, madeira: { mu: 0.85, wet: 0.3, roll: 0.016, bump: 0.35, dust: 0 }, metal: { mu: 0.8, wet: 0.3, roll: 0.012, bump: 0, dust: 0 },
  terra: { mu: 0.76, wet: 0.16, roll: 0.035, bump: 0.8, dust: 1 }, grama: { mu: 0.7, wet: 0.2, roll: 0.05, bump: 0.7, dust: 0.25 }, areia: { mu: 0.62, wet: 0, roll: 0.085, bump: 0.4, dust: 0.9 },
};
/** Ground shader ids (see T in world/ground.ts) to physical surfaces. */
const BY_TYPE: SurfName[] = ['calcada', 'asfalto', 'asfalto', 'asfalto', 'asfalto', 'asfalto', 'asfalto', 'asfalto', 'asfalto', 'calcada', 'calcada', 'calcada', 'calcada', 'pedra', 'grama', 'calcada', 'calcada', 'madeira', 'calcada', 'calcada', 'asfalto', 'terra', 'terra', 'grama', 'calcada'];
export const SAND = 0, V0 = { x: 0, y: 0, z: 0 }, Q0 = { x: 0, y: 0, z: 0, w: 1 };
export interface Vec { x: number; y: number; z: number }
export interface Hit { t: number; x: number; y: number; z: number; nx: number; ny: number; nz: number; col: RAPIER.Collider; tri: number }
/** Anything that takes part in the fixed step. */
export interface Sim { pre?(h: number): void; post?(h: number): void; contact?(force: number, other: Sim | null, p: Vec, dir: Vec, col: RAPIER.Collider): void; kind?: string }
/** A piece of street furniture that can be knocked over. */
export interface Loose { i: number; inst: Inst; cell: Cell; r: number; h: number; down: boolean }
/** The hollow inside of a building, turned by the angle with cosine c and sine s. */
export interface Oco { x: number; y: number; z: number; c: number; s: number; hx: number; hy: number; hz: number }
interface Parte { o: Cell; s: RAPIER.Shape[]; p: RAPIER.Vector[]; q: RAPIER.Rotation[] }
interface Cell { s: RAPIER.Shape[]; p: RAPIER.Vector[]; q: RAPIER.Rotation[]; l: Loose[]; col: RAPIER.Collider | null }

/** Cached state of a rigid body: position, rotation, velocities and world axes (l = left, u = up, f = forward). */
export class Body {
  b: RAPIER.RigidBody; p = { x: 0, y: 0, z: 0 }; q = { x: 0, y: 0, z: 0, w: 1 }; v = { x: 0, y: 0, z: 0 }; w = { x: 0, y: 0, z: 0 }; c = { x: 0, y: 0, z: 0 };
  l = { x: 1, y: 0, z: 0 }; u = { x: 0, y: 1, z: 0 }; f = { x: 0, y: 0, z: 1 };
  /** Previous state, for render interpolation. */
  p0 = { x: 0, y: 0, z: 0 }; q0 = { x: 0, y: 0, z: 0, w: 1 };
  private imp = { x: 0, y: 0, z: 0 }; private tor = { x: 0, y: 0, z: 0 };
  constructor(b: RAPIER.RigidBody) { this.b = b; this.read(); this.keep(); }
  read() {
    const b = this.b, q = this.q; b.translation(this.p); b.rotation(q); b.linvel(this.v); b.angvel(this.w); b.worldCom(this.c); const { x, y, z, w } = q;
    this.l.x = 1 - 2 * (y * y + z * z); this.l.y = 2 * (x * y + z * w); this.l.z = 2 * (x * z - y * w); this.u.x = 2 * (x * y - z * w); this.u.y = 1 - 2 * (x * x + z * z); this.u.z = 2 * (y * z + x * w); this.f.x = 2 * (x * z + y * w); this.f.y = 2 * (y * z - x * w); this.f.z = 1 - 2 * (x * x + y * y);
  }
  keep() { Object.assign(this.p0, this.p); Object.assign(this.q0, this.q); }
  /** Local point to world. */
  at(x: number, y: number, z: number, o: Vec): Vec { const { p, l, u, f } = this; o.x = p.x + l.x * x + u.x * y + f.x * z; o.y = p.y + l.y * x + u.y * y + f.y * z; o.z = p.z + l.z * x + u.z * y + f.z * z; return o; }
  /** World direction expressed on the body axes. */
  loc(v: Vec, o: Vec): Vec { const { l, u, f } = this, a = v.x * l.x + v.y * l.y + v.z * l.z, b = v.x * u.x + v.y * u.y + v.z * u.z, c = v.x * f.x + v.y * f.y + v.z * f.z; o.x = a; o.y = b; o.z = c; return o; }
  /** Velocity of a world point that moves with the body. */
  vel(q: Vec, o: Vec): Vec { const { v, w, c } = this, x = q.x - c.x, y = q.y - c.y, z = q.z - c.z; o.x = v.x + w.y * z - w.z * y; o.y = v.y + w.z * x - w.x * z; o.z = v.z + w.x * y - w.y * x; return o; }
  /** Accumulate a force (N) at a world point; `flush` turns the sum into one impulse. */
  force(fx: number, fy: number, fz: number, q?: Vec) { const i = this.imp, t = this.tor; i.x += fx; i.y += fy; i.z += fz; if (q) { const x = q.x - this.c.x, y = q.y - this.c.y, z = q.z - this.c.z; t.x += y * fz - z * fy; t.y += z * fx - x * fz; t.z += x * fy - y * fx; } }
  torque(x: number, y: number, z: number) { this.tor.x += x; this.tor.y += y; this.tor.z += z; }
  flush(h: number, wake: boolean) { const i = this.imp, t = this.tor; i.x *= h; i.y *= h; i.z *= h; t.x *= h; t.y *= h; t.z *= h; this.b.applyImpulse(i, wake); this.b.applyTorqueImpulse(t, wake); i.x = i.y = i.z = t.x = t.y = t.z = 0; }
  yaw() { return Math.atan2(this.f.x, this.f.z); }
}
export const yawQ = (r: number) => ({ x: 0, y: Math.sin(r / 2), z: 0, w: Math.cos(r / 2) });

export class Phys {
  ar = new Atmosfera();
  w: RAPIER.World; ev: RAPIER.EventQueue; h = 1 / 120; private acc = 0; sims = new Set<Sim>(); owner = new Map<number, Sim>(); loose: (Loose | null)[] = []; looseGrid = new Buckets<Loose>(12);
  ter: Terrain; gnd: Ground; private ray0 = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); field!: RAPIER.Collider; /** The floor of the test world. */ solid!: RAPIER.Collider; /** What the ground meshes are made of, by collider. */ kinds = new Map<number, SurfName>(); wet = 0; wind = { x: 0, y: 0, z: 0 }; hit: Hit = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, col: null as unknown as RAPIER.Collider, tri: 0 };
  /** boxes of the buildings one can enter */ private partes = new Map<Inst, Parte>(); private terra = new Set<number>(); /** set while the player is about to enter or inside */ oco: Oco | null = null; private semTerra = (c: RAPIER.Collider) => !this.terra.has(c.handle);
  /** Fraction of a step left over: used to interpolate what is drawn. */
  alpha = 0; steps = 0;
  private constructor(ter: Terrain, gnd: Ground) { this.ter = ter; this.gnd = gnd; this.w = new RAPIER.World({ x: 0, y: -GRAV, z: 0 }); this.w.timestep = this.h; this.ev = new RAPIER.EventQueue(true);
    // after every step the library looks through all shapes twice for ones that soft bodies made or broke: there are none here, and what the game itself adds or takes away is noted at once
    if (!Phys.revisa) (this.w as unknown as { mapNewSoftBodies: () => void }).mapNewSoftBodies = () => {}; } /** for a comparison only */ static revisa = false;

  static async create(ter: Terrain, gnd: Ground, lay: Layout, looseNames: Set<string>): Promise<Phys> {
    await RAPIER.init(); const P = new Phys(ter, gnd), w = P.w, D = RAPIER.ColliderDesc, G = mask(LAYER.world, 0xffff), M = N + 1, hs = new Float32Array(M * M);
    // under roads the field drops so that only the road mesh is felt; turned by 90 degrees so that both share the same cell diagonal
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) hs[i + (N - j) * M] = ter.h[j * M + i] - (ter.mask[j * M + i] ? 0.14 : 0);
    P.field = w.createCollider(D.heightfield(N, N, hs, { x: SIZE, y: 1, z: SIZE }, RAPIER.HeightFieldFlags.FIX_INTERNAL_EDGES).setTranslation(X0 + SIZE / 2, 0, Z0 + SIZE / 2).setRotation(yawQ(Math.PI / 2)).setCollisionGroups(G).setFriction(0.8));
    // one mesh per kind of surface: the engine does not say which triangle was touched, so the collider itself has to tell what one stands on
    const parts = new Map<SurfName, { pos: number[]; idx: number[]; seen: Map<number, number> }>(), S = gnd.solid; S.typ.forEach((t, i) => { const n = BY_TYPE[t] ?? 'asfalto'; let q = parts.get(n); if (!q) parts.set(n, (q = { pos: [], idx: [], seen: new Map() })); for (let k = 0; k < 3; k++) { const o = S.idx[i * 3 + k]; let v = q.seen.get(o); if (v === undefined) { v = q.pos.length / 3; q.pos.push(S.pos[o * 3], S.pos[o * 3 + 1], S.pos[o * 3 + 2]); q.seen.set(o, v); } q.idx.push(v); } });
    for (const [n, q] of parts) P.kinds.set(w.createCollider(D.trimesh(new Float32Array(q.pos), new Uint32Array(q.idx), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES).setCollisionGroups(G).setFriction(0.8)).handle, n);
    // thousands of boxes, grouped by city block: the broad phase then sees a few hundred shapes instead of 21 000
    const cells = new Map<number, Cell>(), mato = new Map<number, Cell>(), free = new Map<number, Cell>(), at = (m: Map<number, Cell>, x: number, z: number) => { const k = (Math.floor(x / 90) + 64) * 128 + Math.floor(z / 90) + 64; let c = m.get(k); if (!c) m.set(k, (c = { s: [], p: [], q: [], l: [], col: null })); return c; };
    for (const [x, y, z, a, b, c, r] of gnd.boxes) { const o = at(cells, x, z); o.s.push(new RAPIER.Cuboid(a, b, c)); o.p.push({ x, y, z }); o.q.push(yawQ(r)); }
    const add = (p: Inst, o: Cell, l: Loose | null) => { const m = PREFABS[p.n], c = Math.cos(p.r), s = Math.sin(p.r), k = p.s; for (const [cx, cy, cz, hx, hy, hz, yaw] of m.col ?? []) { const round = hx === hz && hx < 0.6 && hy > hx; o.s.push(round ? new RAPIER.Cylinder(hy * k, hx * k) : new RAPIER.Cuboid(hx * k, hy * k, hz * k)); o.p.push({ x: p.x + (cx * c + cz * s) * k, y: p.y + cy * k, z: p.z + (-cx * s + cz * c) * k }); o.q.push(yawQ(p.r + (yaw ?? 0))); if (l) o.l.push(l); } /* sloping and round sides */ for (const h of m.hul ?? []) { o.s.push(new RAPIER.ConvexPolyhedron(new Float32Array(h.map((v) => v * k)), null)); o.p.push({ x: p.x, y: p.y, z: p.z }); o.q.push(yawQ(p.r)); if (l) o.l.push(l); } };
    // A lona de um ponto de venda ou de uma missão continua presa à sua estrutura.
    const ativos = [...Object.values(lay.spots), ...lay.sabores];
    const casas = new Set(lay.lares.map(l => l.i));
    const ancorada = (p: Inst) => p.n.startsWith('barraca') && ativos.some((a) => a && Math.hypot(a.x - p.x, a.z - p.z) < 3.6);
    lay.inst.forEach((p, i) => { if (looseNames.has(p.n) && !p.firme && !ancorada(p) && PREFABS[p.n].col?.length) { const m = PREFABS[p.n], o = at(free, p.x, p.z), l: Loose = { i, inst: p, cell: o, r: Math.max(m.w, m.d) * 0.5 * p.s, h: m.h * p.s, down: false }; P.loose[i] = l; P.looseGrid.add(p.x, p.z, l); add(p, o, l); } else { const fino = !(p.n in PREDIOS) && !!PREFABS[p.n].col?.length && PREFABS[p.n].col!.every((b) => b[3] === b[5] && b[3] < 0.6 && b[4] > b[3]), o = at(fino ? mato : cells, p.x, p.z), n = o.s.length; add(p, o, null); if (p.n in PREDIOS || casas.has(p)) P.partes.set(p, { o, s: o.s.slice(n), p: o.p.slice(n), q: o.q.slice(n) }); } });
    for (const p of lay.plants) add(p, at(mato, p.x, p.z), null); for (const o of mato.values()) if (o.s.length) o.col = w.createCollider(D.compound(o.s, o.p, o.q).setCollisionGroups(mask(LAYER.world | LAYER.tronco, 0xffff)).setFriction(0.7));
    for (const o of cells.values()) if (o.s.length) o.col = w.createCollider(D.compound(o.s, o.p, o.q).setCollisionGroups(G).setFriction(0.7)); for (const o of free.values()) P.bake(o); for (const k of P.kinds.keys()) P.terra.add(k); P.terra.add(P.field.handle); const hz = horizonte(ter); if (hz) P.terra.add(w.createCollider(D.trimesh(hz.pos, hz.idx).setCollisionGroups(G).setFriction(0.8)).handle); w.step(P.ev); return P;
  }
  /** Takes the boxes of a building out of the static world, or puts them back. */
  abre(i: Inst, on: boolean) {
    const e = this.partes.get(i); if (!e) return; const o = e.o, out = new Set(e.s); for (let k = o.s.length - 1; k >= 0; k--) if (out.has(o.s[k])) { o.s.splice(k, 1); o.p.splice(k, 1); o.q.splice(k, 1); } if (!on) { o.s.push(...e.s); o.p.push(...e.p); o.q.push(...e.q); }
    if (o.col) this.w.removeCollider(o.col, false); o.col = o.s.length ? this.w.createCollider(RAPIER.ColliderDesc.compound(o.s, o.p, o.q).setCollisionGroups(mask(LAYER.world, 0xffff)).setFriction(0.7)) : null;
  }
  /** Boxes [x, y, z, half sizes, yaw] as one solid. */
  bloco(B: number[][], body?: RAPIER.RigidBody, layer: number = LAYER.world, feels = 0xffff): RAPIER.Collider { return this.w.createCollider(RAPIER.ColliderDesc.compound(B.map((b) => new RAPIER.Cuboid(b[3], b[4], b[5])), B.map((b) => ({ x: b[0], y: b[1], z: b[2] })), B.map((b) => yawQ(b[6] ?? 0))).setCollisionGroups(mask(layer, feels)).setFriction(0.7), body); }
  /** Natural ground, roads and pavements. */
  solo(c: RAPIER.Collider) { return this.terra.has(c.handle); }
  /** A streamed strip behaves like an urban street under tyres, on foot and
   * for contact shadows. Drop both indexes before Rapier can reuse a handle. */
  pisoTemporario(pos: number[], idx: number[], tipo: SurfName) {
    const shape = RAPIER.ColliderDesc.trimesh(new Float32Array(pos), new Uint32Array(idx), RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES);
    const piso = this.w.createCollider(shape.setCollisionGroups(mask(LAYER.world, 0xffff)).setFriction(.8));
    const id = piso.handle;
    this.kinds.set(id, tipo);
    this.terra.add(id);
    return () => {
      this.kinds.delete(id);
      this.terra.delete(id);
      this.w.removeCollider(piso, false);
    };
  }
  /** Whether a point is in the hollow of the open building. */
  noOco(x: number, y: number, z: number): boolean { const o = this.oco; if (!o) return false; const a = x - o.x, b = z - o.z; return Math.abs(a * o.c - b * o.s) < o.hx && Math.abs(a * o.s + b * o.c) < o.hz && Math.abs(y - o.y) < o.hy; }
  /** (Re)builds the shared shape of the loose furniture of one cell. */
  private bake(o: Cell) { if (o.col) this.w.removeCollider(o.col, false); o.col = o.s.length ? this.w.createCollider(RAPIER.ColliderDesc.compound(o.s, o.p, o.q).setCollisionGroups(mask(LAYER.loose, 0xffff & ~LAYER.car)).setFriction(0.7)) : null; }
  /** Takes a piece of furniture out of the static world (it was hit) or puts it back. */
  setLoose(l: Loose, down: boolean, shapes?: { s: RAPIER.Shape[]; p: RAPIER.Vector[]; q: RAPIER.Rotation[] }) {
    if (l.down === down) return shapes; const o = l.cell, out = { s: [] as RAPIER.Shape[], p: [] as RAPIER.Vector[], q: [] as RAPIER.Rotation[] }; l.down = down;
    if (down) { for (let i = o.l.length - 1; i >= 0; i--) if (o.l[i] === l) { out.s.push(...o.s.splice(i, 1)); out.p.push(...o.p.splice(i, 1)); out.q.push(...o.q.splice(i, 1)); o.l.splice(i, 1); } } else if (shapes) { o.s.push(...shapes.s); o.p.push(...shapes.p); o.q.push(...shapes.q); for (const _ of shapes.s) o.l.push(l); } this.bake(o); return out;
  }

  /** Endless plane for tests and for the vehicle showroom. */
  static async flat(type = 1): Promise<Phys> {
    await RAPIER.init(); const P = new Phys({ y: () => 0, kindAt: () => 1, h: [], mask: [] } as unknown as Terrain, { solid: { pos: [], idx: [], typ: [type] }, boxes: [] } as unknown as Ground), D = RAPIER.ColliderDesc, G = mask(LAYER.world, 0xffff);
    P.solid = P.w.createCollider(D.cuboid(20000, 1, 20000).setTranslation(0, -1, 0).setCollisionGroups(G).setFriction(0.8)); P.kinds.set(P.solid.handle, BY_TYPE[type]); P.field = P.w.createCollider(D.cuboid(1, 1, 1).setTranslation(0, -500, 0).setCollisionGroups(G)); P.w.step(P.ev); return P;
  }

  private read(r: RAPIER.RayColliderIntersection, x: number, y: number, z: number, dx: number, dy: number, dz: number): Hit { const o = this.hit, t = r.timeOfImpact, n = r.normal; o.t = t; o.x = x + dx * t; o.y = y + dy * t; o.z = z + dz * t; o.nx = n.x; o.ny = n.y; o.nz = n.z; o.col = r.collider; o.tri = r.featureId ?? 0; return o; }
  /** Closest hit along a unit direction. The returned object is reused by the next call. */
  ray(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number, groups = mask(0xffff, LAYER.world), body?: RAPIER.RigidBody, col?: RAPIER.Collider): Hit | null {
    const r = this.ray0; r.origin.x = x; r.origin.y = y; r.origin.z = z; r.dir.x = dx; r.dir.y = dy; r.dir.z = dz; const c = this.w.castRayAndGetNormal(r, max, true, undefined, groups, col, body, this.oco && this.noOco(x, y, z) ? this.semTerra : undefined); return c ? this.read(c, x, y, z, dx, dy, dz) : null;
  }
  /** Is there room for a box standing on (x, y, z)? Half sizes across, up and along; `menos` is the body that may be there. */
  livre(x: number, y: number, z: number, yaw: number, hx: number, hy: number, hz: number, groups: number, menos?: RAPIER.RigidBody): boolean { const h = Math.max(0.2, hy - 0.2); return !this.w.intersectionWithShape({ x, y: y + 0.4 + h, z }, yawQ(yaw), new RAPIER.Cuboid(hx, h, hz), undefined, groups, undefined, menos); }
  /** Height of the first walkable thing under (x, z), searching down from `from`. */
  floor(x: number, z: number, from = 400, groups = mask(0xffff, LAYER.world)): number { const c = this.ray(x, from, z, 0, -1, 0, from + 60, groups); return c ? c.y : this.ter.y(x, z); }
  surface(c: Hit): SurfName {
    const kind = this.kinds.get(c.col.handle); if (kind) return kind; if (c.col.handle !== this.field.handle) return this.owner.has(c.col.handle) ? 'metal' : 'calcada';
    const h = c.y, k = this.ter.kindAt(c.x, c.z); return (k === 0 || k === 3) && h < 4 ? 'areia' : c.ny < 0.8 ? 'terra' : 'grama';
  }

  add(s: Sim, cols: RAPIER.Collider[] = []) { this.sims.add(s); for (const c of cols) this.owner.set(c.handle, s); }
  drop(s: Sim, b?: RAPIER.RigidBody) { this.sims.delete(s); if (b) { for (let i = 0; i < b.numColliders(); i++) this.owner.delete(b.collider(i).handle); this.w.removeRigidBody(b); } }

  one() {
    const h = this.h; for (const s of this.sims) s.pre?.(h); this.w.step(this.ev); this.steps++;
    this.ev.drainContactForceEvents((e) => {
      const a = this.w.getCollider(e.collider1()), b = this.w.getCollider(e.collider2()), sa = this.owner.get(e.collider1()) ?? null, sb = this.owner.get(e.collider2()) ?? null, f = e.maxForceMagnitude(), d = e.maxForceDirection(); if (!a || !b || (!sa && !sb)) return;
      let x = 0, y = 0, z = 0, n = 0; this.w.contactPair(a, b, (m) => { const k = m.numSolverContacts(); for (let i = 0; i < k; i++) { const p = m.solverContactPoint(i); if (p) { x += p.x; y += p.y; z += p.z; n++; } } }); if (!n) { const t = (sa ? a : b).translation(); x = t.x; y = t.y; z = t.z; n = 1; } const p = { x: x / n, y: y / n, z: z / n };
      sa?.contact?.(f, sb, p, d, b); sb?.contact?.(f, sa, p, { x: -d.x, y: -d.y, z: -d.z }, a);
    });
    for (const s of this.sims) s.post?.(h);
  }
  /** Advance by a frame; at most `cap` steps so that slow machines slow down instead of spiralling. */
  step(dt: number, cap = 8): number { this.acc += dt; let n = 0; while (this.acc >= this.h && n < cap) { this.one(); this.acc -= this.h; n++; } if (n === cap) this.acc = Math.min(this.acc, this.h); this.alpha = this.acc / this.h; return n; }
  setRate(hz: number) { this.h = 1 / hz; this.w.timestep = this.h; }
  /** Steps between two looks for the road under the cars of others: 0 looks every time. */ folga = 0;
}

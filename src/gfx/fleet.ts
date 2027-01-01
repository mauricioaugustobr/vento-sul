// Vehicle looks: body, glass, wheels and moving parts as instances of two multi-draw batches, plus crash dents and lamp states.
import { DataTexture, FloatType, Matrix4, NearestFilter, Quaternion, RGBAFormat, Vector3 } from 'three';
import type { Car } from '../physics/car.ts';
import type { Wheel } from '../physics/wheel.ts';
import type { Settings } from '../core/settings.ts';
import { COR_PINCA } from '../physics/esportivos.ts';
import { MODEL } from '../physics/specs.ts';
import { DynBatch, GeoPool, type PoolItem } from './batch.ts';
import { CarDetails } from './carros.ts';
import { projetor } from './farois.ts';
import { prepararCabines } from './parabrisa.ts';
import type { Geo } from './glb.ts';
import { U, mats } from './materials.ts';
import type { Pipeline } from './pipeline.ts';
import { APARELHO } from '../core/aparelho.ts';

export const LIGHTS = { head: 1, brake: 2, left: 4, right: 8, rev: 16, siren: 32, dirt: 64 };

// Clockwise from the top, then the middle. All 21 bits fit in a single
// highp float, including on mobile GPUs. The first digit is at the right.
const SEGMENTS = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
export function speedReading(ms: number, units: Settings['units']) {
  return Math.round(ms * (units === 'mph' ? 2.23694 : 3.6));
}

/** Light only the occupied car's display, even when a similar car is parked nearby. */
export function painel(car: Car | null, units: Settings['units']) {
  const d = U.uPainel.value;
  if (!car || car.dead) { d.w = 0; return; }
  const v = Math.min(999, speedReading(car.speedAbs, units));
  let digits = SEGMENTS[v % 10];
  if (v >= 10) digits |= SEGMENTS[Math.floor(v / 10) % 10] << 7;
  if (v >= 100) digits |= SEGMENTS[Math.floor(v / 100)] << 14;
  // Legend, km/h, mph, D, R, regenerative braking. See seal.py.
  const gear = car.box.gear;
  let lamps = 1 | (units === 'mph' ? 4 : 2) | (gear ? 8 : 16) | (car.regenerating ? 32 : 0);
  if (car.spec?.esportivo) {
    // Keep the Seal's six lamps intact. Bits 6–9 hold the bar count and
    // bits 10–16 the gear segments, small enough for an exact float32.
    const bars = Math.max(0, Math.min(12, Math.round(12 * car.rpm / car.spec.red)));
    lamps |= bars << 6;
    if (gear > 0) lamps |= SEGMENTS[gear] << 10;
  }
  d.set(car.b.p.x, car.b.p.z, digits, lamps);
}

/** Angles that move parts: all in radians, `rotor` in turns of the shaft. */
export interface Pose { wipe?: number; rodas?: readonly Rodagem[]; dirt?: number; steer: number; spin: number | number[]; hubs: number[] | null; bars: number; /** steering wheel, as far as the hands turn it, and how far its column is pulled out, metres */ volante?: number; puxa?: number; /** cranks of a bicycle */ crank?: number; rotor: number; ctl?: { elev?: number; ail?: number; rud?: number; flap?: number }; gear?: boolean; /** how far the left and the right front door are open, radians */ doors?: number[] }
interface Part { i: number; b: DynBatch; role: string; piv: Vector3; axis: Vector3; n: string }
interface WheelLook { i: number; pinca: number; x: number; y: number; z: number; r: number; w: number; front: boolean; right: boolean }
// The solver already did the four individual contact and steering tests.
// Share the same data with the visual rig rather than casting new rays.
type Rodagem = Pick<Wheel, 'steer' | 'touch' | 'flat' | 'fz' | 'd' | 'om'>;
export function deformacao(w?: Rodagem) {
  if (!w?.touch) return 0;
  // The punctured radius is 82% in Wheel.probe. Loaded tyres spread
  // slightly into a patch without moving the hard rim or hub.
  return w.flat ? .18 : Math.min(.043, .022 * w.fz / (w.d.load * 9.81));
}
const M = new Matrix4(), A = new Matrix4(), T = new Matrix4(), PV = new Vector3(), Qn = new Quaternion(), S1 = new Vector3(1, 1, 1), Y = new Vector3(0, 1, 0), ROWS = 48;

export class Fleet {
  body: DynBatch; glass: DynBatch; geo: Map<string, Geo>; dentTex: DataTexture; dentData = new Float32Array(6 * ROWS * 4); rows: number[] = []; dirty = true;
  details: CarDetails;
  constructor(cars: Map<string, Geo>, vehicles: number, details = new CarDetails(cars)) {
    this.geo = cars; this.details = details;
    // Mesmo sem sombras, mantenha a cabine e os encaixes da carroceria do
    // jogador. Só há uma vaga detalhada no celular, reutilizada ao trocar de carro.
    if (APARELHO.movel) details.reserveDriver(cars);
    const solid: PoolItem[] = [], clear: PoolItem[] = [];
    for (const [key, g] of cars) {
      if (APARELHO.movel && key.includes('/door')) continue;
      (key.includes('glass') ? clear : solid).push({ key, g });
    }
    prepararCabines(solid, clear);
    this.body = new DynBatch(new GeoPool(solid, false, details.solid.n ? details.solid : undefined), mats.dyn(), vehicles * 13);
    this.glass = new DynBatch(new GeoPool(clear, false, details.clear.n ? details.clear : undefined), mats.glass(), vehicles * 3);
    this.dentTex = new DataTexture(this.dentData, 6, ROWS, RGBAFormat, FloatType); this.dentTex.minFilter = this.dentTex.magFilter = NearestFilter; this.dentTex.needsUpdate = true; U.uDent.value = this.dentTex; for (let i = ROWS - 1; i >= 0; i--) this.rows.push(i);
  }
  attach(p: Pipeline) {
    p.add(this.body, { depth: mats.depth('PLACED'), traffic: true });
    p.add(this.glass, { traffic: true }, 2);
  }
  touch() { this.details.update(this); this.body.touch(); this.glass.touch(); if (this.dirty) { this.body.paint(); this.glass.paint(); this.dirty = false; } }
}

export class Look {
  f: Fleet; id: string; parts: Part[] = []; wheels: WheelLook[] = []; c1: number; c2: number; state = 0; private shown = -1; private row = -1; private ver = 0; visible = true; spin = 0; /** the straps and the flag that go with the ladder on the roof */ loaded = true;
  distance = Infinity; hero: boolean;
  readonly projetor: boolean;
  private lastMatrix?: Matrix4; private lastPose?: Pose;
  private options: { hero?: boolean; kit?: string; box?: boolean };
  constructor(f: Fleet, id: string, c1: number, c2: number, o: { hero?: boolean; kit?: string; box?: boolean } = {}) {
    this.f = f; this.id = id; this.c1 = c1; this.c2 = c2; this.hero = !!o.hero;
    this.projetor = projetor(id);
    f.details.track(this, f.geo);
    this.options = o;
    this.assemble();
    const m = MODEL[id], hero = this.hero;
    if (m.wheel) {
      const cor = COR_PINCA[m.wheel];
      const list = m.axles ? [[m.track!, m.wr!, m.axles[0]], [-m.track!, m.wr!, m.axles[0]], [m.track!, m.wr!, m.axles[1]], [-m.track!, m.wr!, m.axles[1]]] : m.wheels!;
      list.forEach((w, k) => {
        const i = f.body.alloc('w_' + m.wheel, 150, hero ? 9 : 5, 26);
        if (i < 0) return;
        const pinca = cor !== undefined ? f.body.alloc('w_pinca', 12, 6, 12) : -1;
        if (pinca >= 0) f.body.colour(pinca, cor!, 0x202022, 0);
        this.wheels.push({ i, pinca, x:w[0], y:w[1], z:w[2], r:m.wheelr?.[k] ?? m.wr!, w:m.ww!, front:m.axles ? k < 2 : k === 0, right:w[0] < 0 });
      });
    }
    this.paint(c1, c2);
  }
  private assemble() {
    const { f, hero, options: o } = this, m = MODEL[this.id], big = m.L > 6;
    const id = f.details.modelKey(this.id, hero);
    const near = hero ? 13 : big ? 9 : 7, far = hero ? 45 : big ? 40 : 28;
    const part = (n: string, b: DynBatch, role: string, max: number, l0: number, l1: number, min = 0) => { const i = b.alloc(`${id}/${n}`, max, l0, l1, min); if (i < 0) return; const g = f.geo.get(`${id}/${n}.0`) ?? f.geo.get(`${id}/${n}.1`) ?? f.geo.get(`${id}/${n}.2`)!, p = g.ex.pivot ?? [0, 0, 0], a = g.ex.axis ?? [1, 0, 0]; this.parts.push({ i, b, role, n, piv: new Vector3(...(p as [number, number, number])), axis: new Vector3(...(a as [number, number, number])) }); };
    for (const n of m.parts) { if (n.startsWith('kit_') ? n !== 'kit_' + o.kit : n === 'box' ? !o.box : n === 'carga' ? o.kit !== 'escada' : false) continue; const cl = /glass/.test(n), main = n === 'body'; if (n === 'volante') { part(n, f.body, n, near + 0.4, near + 0.4, near + 0.4); const q = this.parts[this.parts.length - 1], t = m.helm?.[1] ?? 0.454; if (q?.n === n) q.axis.set(0, -Math.sin(t), Math.cos(t)); continue; } if (n.startsWith('door')) { /* the doors belong to the detailed body only: simpler models have them built in */ part(n, cl ? f.glass : f.body, n.slice(0, 5), near + 0.4, near + 0.4, near + 0.4); continue; } if (cl) part(n, f.glass, n.replace(/glass$/, '') || 'body', far, near, 1e6); else part(n, f.body, main || n.startsWith('kit_') || n === 'box' || n === 'carga' ? 'body' : n, main ? (big ? 700 : 460) : 260, main ? near : 18, main ? far : hero ? 45 : 60); }
  }
  /** The same car and wheel instances, now with a different set of LODs. */
  rebuild() {
    for (const p of this.parts) p.b.release(p.i);
    this.parts.length = 0;
    this.assemble();
    if (!this.visible) for (const p of this.parts) p.b.vis[p.i] = 0;
    this.load(this.loaded);
    this.shown = -1;
    if (this.lastMatrix && this.lastPose) this.pose(this.lastMatrix, this.lastPose);
    else this.lamps();
  }
  paint(c1: number, c2: number) { this.c1 = c1; this.c2 = c2; this.shown = -1; this.lamps(); }
  private lamps() { if (this.state === this.shown) return; this.shown = this.state; for (const p of this.parts) p.b.colour(p.i, this.c1, this.c2, this.state); for (const w of this.wheels) this.f.body.colour(w.i, 0x9a9a9a, 0x222222, this.state & 192); this.f.dirty = true; }
  show(on: boolean) { if (on === this.visible) return; this.visible = on; for (const p of this.parts) p.b.vis[p.i] = on ? 1 : 0; for (const w of this.wheels) {
      this.f.body.vis[w.i] = on ? 1 : 0;
      if (w.pinca >= 0) this.f.body.vis[w.pinca] = on ? 1 : 0;
    } this.load(this.loaded); }
  load(on: boolean) { this.loaded = on; for (const p of this.parts) if (p.n === 'carga') p.b.vis[p.i] = on && this.visible ? 1 : 0; }
  /** Copies the dents of a vehicle when they changed. */
  dents(d: number[][], ver: number) { if (ver === this.ver) return; this.ver = ver; const f = this.f; if (this.row < 0 && d.length) { const r = f.rows.pop(); if (r === undefined) return; this.row = r; } if (this.row < 0) return; const o = this.row * 24; f.dentData.fill(0, o, o + 24); d.slice(0, 6).forEach((q, i) => f.dentData.set(q, o + i * 4)); f.dentTex.needsUpdate = true; }
  pose(m: Matrix4, p: Pose) {
    this.lastMatrix = m; this.lastPose = p;
    this.lamps(); const b = this.f.body, dr = this.row + 1; for (const q of this.parts) {
      if (q.role.startsWith('gear')) q.b.vis[q.i] = this.visible && p.gear !== false ? 1 : 0;
      if (q.role === 'body') M.copy(m); else {
        let a = 0; const c = p.ctl; switch (q.role) { case 'prop': a = p.rotor * 6.2832; break; case 'rotor': a = p.rotor * 6.2832; break; case 'tailrotor': a = p.rotor * 31; break; case 'steer': q.axis.set(0, 0.971, -0.238); a = p.bars; break; case 'crank': a = p.crank ?? 0; break; case 'volante': a = -(p.volante ?? 0); break; case 'elev': a = c?.elev ?? 0; break; case 'rudder': a = c?.rud ?? 0; break; case 'ailL': a = c?.ail ?? 0; break; case 'ailR': a = -(c?.ail ?? 0); break; case 'flapL': case 'flapR': a = c?.flap ?? 0; break; case 'doorL': a = -(p.doors?.[0] ?? 0); break; case 'doorR': a = p.doors?.[1] ?? 0; }
        M.multiplyMatrices(m, A.compose(q.role === 'volante' && p.puxa ? PV.copy(q.piv).addScaledVector(q.axis, -p.puxa) : q.piv, Qn.setFromAxisAngle(q.axis, a), S1));
      }
      q.b.place(q.i, M);
      // The unused bottom row of each affine transform is scratch data.
      // Zero means generic prop, positive means body, negative means wheel.
      const o = q.i * 16;
      q.b.mat[o + 3] = 1 + (p.dirt ?? (this.state >> 6)) / 3;
      q.b.mat[o + 7] = q.role === 'volante' ? 0 : dr; /* a crash bends the body, not the wheel in the driver's hands */
      // Glass projects the swept blade. Hide its parked mesh only while
      // the articulated replacement is close enough to see.
      q.b.mat[o + 11] = q.b === this.f.glass ? (p.wipe === undefined ? 0 : 2 + p.wipe) :
        q.role.startsWith('door') ? -q.piv.y :
        (this.projetor ? 1 : 0) + (q.n === 'body' && p.wipe !== undefined ? 2 : 0);
    }
    for (let k = 0; k < this.wheels.length; k++) {
      const w = this.wheels[k], contact = p.rodas?.[k], y = p.hubs ? p.hubs[k] : w.y, ang = typeof p.spin === 'number' ? p.spin : p.spin[k], st = w.front ? (contact?.steer ?? p.steer) : 0; if (k === 0 && MODEL[this.id].rake) { M.makeTranslation(0, 0.86, 0.42); T.makeRotationAxis(Y.set(0, 0.971, -0.238), p.bars); M.multiply(T); T.makeTranslation(0, y - 0.86, w.z - 0.42); M.multiply(T).multiply(T.makeRotationX(ang)); Y.set(0, 1, 0); } else { M.makeRotationY(st + (w.right ? Math.PI : 0)); M.setPosition(w.x, y, w.z); M.multiply(T.makeRotationX(w.right ? -ang : ang)); }
      M.multiply(T.makeScale(w.w, w.r, w.r)); M.premultiply(m); b.place(w.i, M); if (p.gear === false) b.vis[w.i] = 0; else if (this.visible) b.vis[w.i] = 1;
      b.mat[w.i * 16 + 3] = -1 - deformacao(contact);
      b.mat[w.i * 16 + 11] = contact ? Math.abs(contact.om) : 0;
      if (w.pinca >= 0) {
        // The caliper is bolted to the upright. It follows steering and
        // suspension but stays behind the disc as the rim spins.
        M.makeRotationY(st + (w.right ? Math.PI : 0));
        M.setPosition(w.x, y, w.z);
        if (w.right) M.multiply(T.makeRotationX(Math.PI));
        M.multiply(T.makeScale(w.w, w.r, w.r)).premultiply(m);
        b.place(w.pinca, M);
        b.vis[w.pinca] = b.vis[w.i];
      }
    }
  }
  free() { this.f.details.looks.delete(this); for (const p of this.parts) p.b.release(p.i); for (const w of this.wheels) { this.f.body.release(w.i); if (w.pinca >= 0) this.f.body.release(w.pinca); } if (this.row >= 0) { this.f.dentData.fill(0, this.row * 24, this.row * 24 + 24); this.f.dentTex.needsUpdate = true; this.f.rows.push(this.row); this.row = -1; } this.parts.length = this.wheels.length = 0; }
}

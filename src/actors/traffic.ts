// Keeps the streets around the player alive: moving cars with drivers, parked cars, and their reactions to what the player does.
import { Buckets, clamp } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import type { Car } from '../physics/car.ts';
import { MODEL } from '../physics/specs.ts';
import { district } from '../world/map.ts';
import type { Auto } from './auto.ts';
import { Driver, Junctions, cyclist } from './driver.ts';
import { FIRM, model, outfit, paint, someone, zoneOf } from './looks.ts';
import type { Person } from './person.ts';

type Pt = { lane: number; s: number; x: number; y: number; z: number; w: number; cls: string };
const DENS: Record<string, number> = { av: 1.3, rua: 0.75, rod: 0.8, est: 0.2, terra: 0.08 };
export class Traffic {
  g: Game; J: Junctions; pts = new Buckets<Pt>(64); lots = new Buckets<number>(48); /** cars standing at a parking spot, by spot index */ stood = new Map<number, Auto>(); used = new Map<number, number>(); /** multiplies how many cars drive around */ density = 1; parking = 1; private t = 0; private near: Pt[] = []; cars: Auto[] = []; paused = false;
  constructor(g: Game) {
    this.g = g; const n = g.net; this.J = new Junctions(n); const o = [0, 0, 0, 0, 0]; for (const l of n.lanes) { if (l.edge < 0) continue; const cls = n.edges[l.edge].cls as string; for (let s = 6; s < l.len - 8; s += 13) { n.laneAt(l.id, s, o); this.pts.add(o[0], o[2], { lane: l.id, s, x: o[0], y: o[1], z: o[2], w: DENS[cls] ?? 0.5, cls }); } } g.lay.parked.forEach((p, i) => this.lots.add(p.x, p.z, i));
  }
  private want() { const h = this.g.env.time, rush = h > 6.5 && h < 9.5 ? 1.15 : h > 16.5 && h < 20 ? 1.15 : h > 22.5 || h < 5 ? 0.45 : 0.9; return Math.round(this.g.preset.cars * rush * this.density * (this.g.env.weather === 'temporal' ? 0.7 : 1)); }
  update(dt: number) {
    const g = this.g, P = g.player.pos, v = g.player.auto?.v.b.v ?? g.player.walker.v; this.t += dt; if (this.paused) return; const fast = Math.hypot(v.x, v.z) > 14, high = P.y - Math.max(0, g.ter.y(P.x, P.z)) > 45;
    if (this.t > (fast ? 0.12 : 0.25)) {
      this.t = 0; this.cars = this.cars.filter((a) => !a.gone && a.role === 'transito'); const R1 = high ? 330 : 205; for (const a of [...this.cars]) { if (a.keep) continue; const b = a.v.b.p, d = Math.hypot(b.x - P.x, b.z - P.z), D = a.brain as Driver | null, bad = a.v.dead || a.v.broken || (D && (D.stuckT > 24 || D.lost > 6)) || !a.brain; if (d > R1 || (bad && d > 55 && !g.onScreen(b.x, b.y, b.z, 3)) || (d > 150 && !g.onScreen(b.x, b.y, b.z, 3) && (b.x - P.x) * v.x + (b.z - P.z) * v.z < 0 && fast)) { this.drop(a); } }
      const n = this.want(); for (let k = 0; k < (this.cars.length < n * 0.6 ? 3 : 1) && this.cars.length < n; k++) this.spawn(P, v, fast, high);
      this.crew(); this.park(P, high);
    }
  }
  /** Keeps a parking spot free for somebody who always parks there. */
  reserve(i: number) { this.used.set(i, 1e9); }
  private drop(a: Auto) { this.J.free(a.n); const i = this.cars.indexOf(a); if (i >= 0) this.cars.splice(i, 1); this.g.scrap(a); }
  /** On an open road leave time to accelerate between encounters, even when
   * the entire neighbourhood's traffic budget would fit on this one road. */
  private roadGap(q: Pt, v: { x: number; z: number }) {
    const net = this.g.net, lane = net.lanes[q.lane], [, , , tx, tz] = net.laneAt(q.lane, q.s);
    const speed = tx * v.x + tz * v.z;
    const gap = Math.max(7.5 * lane.speed, 5.5 * speed) / Math.sqrt(clamp(this.density, .25, 1));
    for (const a of this.cars) {
      const d = a.brain;
      if (a.gone || !(d instanceof Driver)) continue;
      if (d.lane === q.lane && Math.abs(d.s - q.s) < gap) return false;
      const other = net.lanes[d.lane];
      if (!other || other.edge < 0 || other.edge === lane.edge) continue;
      const cls = net.edges[other.edge].cls;
      if (cls !== 'rod' && cls !== 'est') continue;
      // Preserve the gap across road segments and leave oncoming traffic independent.
      const b = a.v.b, dx = b.p.x - q.x, dz = b.p.z - q.z;
      if (tx * b.f.x + tz * b.f.z > .75 && dx * dx + dz * dz < gap * gap && Math.abs(dx * tz - dz * tx) < 8) return false;
    }
    return true;
  }
  /** Empty stretch of street, out of sight. */
  private spawn(P: { x: number; z: number }, v: { x: number; z: number }, fast: boolean, high: boolean) {
    const g = this.g, L = this.near, r0 = high ? 190 : 72, r1 = high ? 300 : 185; L.length = 0; let sum = 0; this.pts.near(P.x, P.z, r1, (q) => { const dx = q.x - P.x, dz = q.z - P.z, d = Math.hypot(dx, dz); if (d < r0 || d > r1) return; if (fast && dx * v.x + dz * v.z < 0) return; L.push(q); sum += q.w; }); if (!L.length) return;
    for (let t = 0; t < 7; t++) {
      let u = g.rnd() * sum, q = L[0]; for (const c of L) if ((u -= c.w) <= 0) { q = c; break; } const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < 165 && !g.unseen(q.x, q.y + 0.4, q.z, 4)) continue; if (g.autos.some((a) => !a.gone && Math.abs(a.v.b.p.x - q.x) < 13 && Math.abs(a.v.b.p.z - q.z) < 13 && Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z) < 7 + a.v.model.L * 0.6)) continue;
      // Skip this arrival instead of redirecting it onto nearby streets.
      if ((q.cls === 'rod' || q.cls === 'est') && !this.roadGap(q, v)) return;
      const zone = zoneOf(district(q.x, q.z)); let id = model(zone, q.cls, g.rnd), kit = ''; if (id === 'taxi') { id = 'marujo'; kit = 'taxi'; } if (id === 'hum') kit = 'escada'; if (MODEL[id].L > 7 && g.net.lanes[q.lane].len < 40) continue; this.put(id, kit, q.lane, q.s); return;
    }
  }
  /** Places a moving car on a lane. */
  put(id: string, kit: string, lane: number, s: number, speed = 0.7): Auto {
    const g = this.g, o = g.net.laneAt(lane, s), [c1, c2] = kit === 'taxi' ? [0xf1c232, 0x1d3f72] : kit === 'escada' ? FIRM : paint(id, g.rnd), a = g.auto(id, o[0], o[1] + 0.12, o[2], Math.atan2(o[3], o[4]), { c1, c2, role: 'transito', kit, tag: 'transito' }); const D = new Driver(g, a, this.J); D.lane = lane; D.s = s; if (kit === 'escada') { D.pace = 1.34; D.lat = 4.6; D.acc = 3.1; } const legs = !!a.v.model.crank; if (legs) { cyclist(D, a, 4.2 + g.rnd() * 2); a.v.place(o[0] + o[4] * D.side, o[1] + 0.05, o[2] - o[3] * D.side, Math.atan2(o[3], o[4])); } a.brain = D; a.v.occupied = true; a.v.engineOn = true; let sp = legs ? D.top * 0.9 : g.net.lanes[lane].speed * speed; for (const q of g.autos) { if (q === a || q.gone) continue; const dx = q.v.b.p.x - o[0], dz = q.v.b.p.z - o[2], d = Math.hypot(dx, dz); if (d < 60 && (dx * o[3] + dz * o[4]) / (d || 1) > 0.94) sp = Math.min(sp, Math.max(0, q.v.b.v.x * o[3] + q.v.b.v.z * o[4]) + Math.sqrt(5 * Math.max(0, d - 11))); } a.v.b.b.setLinvel({ x: o[3] * sp, y: 0, z: o[4] * sp }, true); if (a.kind === 'carro' || a.kind === 'moto') for (const w of (a.v as Car).wheels) w.om = sp / w.d.r; a.dirt = g.rnd() * 0.5; this.cars.push(a); return a;
  }
  /** Drivers become real people only where they can be seen. */
  private crew() {
    const g = this.g, e = g.eye; for (const a of g.autos) { if (a.gone || a.v.dead || !(a.brain instanceof Driver) || (a.role !== 'transito' && a.role !== 'corrida')) continue; const p = a.v.b.p, d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z), lim = a.kind === 'moto' ? 105 : 46; const q = a.driver; if (!q && d < lim && g.crowd.left > 6) this.driver(a); else if (q && d > lim + 14 && q.tag === 'civil') { a.who[0] = null; q.auto = null; g.dismiss(q); a.v.occupied = true; a.v.engineOn = true; } }
  }
  driver(a: Auto): Person { const g = this.g, zone = zoneOf(district(a.v.b.p.x, a.v.b.p.z)); let id = a.kind === 'moto' && !a.v.model.crank ? 'p_moto' : a.id === 'circular' || a.id === 'estradeiro' || a.id === 'carreto' ? 'p_worker' : a.kit === 'escada' ? 'p_eletrica' : a.kit === 'taxi' ? 'p_florida' : someone(zone === 'orla' ? 'vila' : zone, g.rnd); if (id === 'p_beach') id = 'p_tee'; const q = g.person(id, a.v.b.p.x, a.v.b.p.y, a.v.b.p.z, 0, outfit(id, g.rnd)); const on = a.brain; a.board(q, 0); a.brain = on; q.an.ease(0); return q; }

  private park(P: { x: number; z: number }, high: boolean) {
    const g = this.g, cap = Math.round((g.preset.cars * 0.9 + 4) * this.parking), R = high ? 60 : 92; for (const [i, a] of this.stood) { const p = g.lay.parked[i], b = a.v.b.p; if (a.gone) { this.stood.delete(i); continue; } if (a.role !== 'parado' || Math.hypot(b.x - p.x, b.z - p.z) > 2.5) { this.stood.delete(i); this.used.set(i, g.time + 240); if (a.role === 'parado') this.loose.add(a); continue; } if (Math.hypot(p.x - P.x, p.z - P.z) > R + 28) { this.stood.delete(i); g.scrap(a); } }
    for (const a of this.loose) { if (a.gone || a.role !== 'parado') { this.loose.delete(a); continue; } if (Math.hypot(a.v.b.p.x - P.x, a.v.b.p.z - P.z) > 130 && a !== g.player.lastAuto) { this.loose.delete(a); g.scrap(a); } }
    let made = 0; if (this.stood.size >= cap) return; const list: [number, number][] = []; this.lots.near(P.x, P.z, R, (i) => { if (this.stood.has(i) || (this.used.get(i) ?? 0) > g.time) return; const p = g.lay.parked[i], d = Math.hypot(p.x - P.x, p.z - P.z); if (d > R || (i * 7919) % 100 > 62) return; list.push([d, i]); }); list.sort((a, b) => a[0] - b[0]);
    for (const [d, i] of list) { if (this.stood.size >= cap || made >= 2) return; const p = g.lay.parked[i]; if (d < 70 && g.time > 4 && g.onScreen(p.x, p.y + 1, p.z, 3) && d < 60) continue; if (g.autos.some((a) => Math.hypot(a.v.b.p.x - p.x, a.v.b.p.z - p.z) < 4.6) || g.people.some((q) => Math.hypot(q.p.x - p.x, q.p.z - p.z) < 2.6)) continue; const zone = zoneOf(district(p.x, p.z)); let r = ((i * 2654435761) >>> 0) / 4294967296; const rnd = () => (r = (r * 9301.17 + 0.4927) % 1); let id = model(zone, 'rua', rnd); if (id === 'taxi' || id === 'hum' || MODEL[id].L > 6) id = 'marujo'; const tx = p.k === 'taxi'; if (tx) id = 'marujo'; const bus = p.k === 'onibus'; if (bus) id = 'circular'; if (p.k && p.k in MODEL) id = p.k; const [c1, c2] = bus ? [0xf3ead8, 0x1f6f78] : tx ? [0xf1c232, 0x1d3f72] : paint(id, rnd); const a = g.auto(id, p.x, p.y + 0.05, p.z, p.r + (p.k === 'rua' || tx || bus ? 0 : rnd() < 0.5 ? Math.PI : 0), { c1, c2, kit: tx ? 'taxi' : '', role: 'parado', asleep: true }); a.dirt = rnd() * 0.8; this.stood.set(i, a); made++; }
  }
  loose = new Set<Auto>();
  /** Somebody shot at this car. */
  scare(a: Auto, by: Person) { const D = a.brain; if (!(D instanceof Driver) || a.role !== 'transito') return; if (a.driver && this.g.rnd() < 0.25 && a.v.speedAbs < 4) { this.bail(a, by); return; } D.set('fugir'); D.scareT = 14 + this.g.rnd() * 10; }
  /** Everyone within earshot of gunfire hurries away. */
  panic(x: number, z: number, r: number) { for (const a of this.cars) { const p = a.v.b.p; if (Math.hypot(p.x - x, p.z - z) < r && a.brain instanceof Driver && a.brain.mode === 'transito') { a.brain.set('fugir'); a.brain.scareT = 6 + this.g.rnd() * 9; } } }
  /** The driver leaves the car behind and runs. */
  bail(a: Auto, by: Person | null) { const g = this.g, q = a.driver; if (!q) return; a.empty(q); a.brain = null; a.role = 'parado'; this.loose.add(a); this.J.free(a.n); const d = a.door(0); q.place(d.x, g.phys.floor(d.x, d.z, d.y + 1.4), d.z, a.v.b.yaw()); q.an.ease(0.4); if (by) g.peds?.adopt(q, by); }
  /** A driver gets back in and drives on. */
  resume(a: Auto, q: Person) { if (a.gone || a.v.dead) return; this.loose.delete(a); a.role = 'transito'; a.board(q, 0); const D = new Driver(this.g, a, this.J); a.brain = D; if (!this.cars.includes(a)) this.cars.push(a); }
  /** Reaction to being hit by the player's car. */
  bumped(a: Auto, dv: number) { const D = a.brain, g = this.g; if (!(D instanceof Driver) || a.role !== 'transito') return; D.hornT = 0.5 + g.rnd() * 0.8; if (dv > 7 && g.rnd() < 0.5) { D.set('fugir'); D.scareT = 9; } else if (dv > 1.6) { D.stopT = 2.5 + g.rnd() * 3; if (a.driver && D.temper > 0.55 && dv > 2.4 && g.time - this.lastFight > 25) { this.lastFight = g.time; g.combat.after(1.4, () => { if (!a.gone && a.driver && a.v.speedAbs < 2 && Math.hypot(a.v.b.p.x - g.player.x, a.v.b.p.z - g.player.z) < 25) { const q = a.driver; this.bail(a, null); g.peds?.confront(q, a); } }); } } }
  private lastFight = -99;
  /** Removes everything around a place, for cutscenes and mission set-ups. */
  /** Removes cars around a place; `moving` spares the parked ones. */
  clear(x: number, z: number, r: number, moving = false) { for (const a of [...this.cars]) if (Math.hypot(a.v.b.p.x - x, a.v.b.p.z - z) < r && !a.keep) this.drop(a); if (!moving) for (const [i, a] of [...this.stood]) if (Math.hypot(a.v.b.p.x - x, a.v.b.p.z - z) < r) { this.stood.delete(i); this.used.set(i, this.g.time + 120); if (a !== this.g.player.auto) this.g.scrap(a); } }
  reset() { for (const a of [...this.cars]) this.drop(a); for (const a of this.stood.values()) this.g.scrap(a); this.stood.clear(); this.used.clear(); void clamp; }
}

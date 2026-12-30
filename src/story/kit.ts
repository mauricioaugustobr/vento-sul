// Pieces the mission scripts share: positions relative to places, street corners, people who board vehicles and cars that hunt the player.
import { clamp } from '../core/math.ts';
import { tr, type Txt } from '../core/i18n.ts';
import type { Auto } from '../actors/auto.ts';
import { Driver, Skipper } from '../actors/driver.ts';
import { Fighter } from '../actors/fighter.ts';
import type { Person } from '../actors/person.ts';
import type { Gun } from '../game/weapons.ts';
import type { Vec } from '../physics/world.ts';
import type { Actor, Flow, Run, Wait } from './run.ts';

export type P2 = [number, number];
export const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
/** Point beside a spot, in metres to its left and ahead of it. */
export const rel = (s: { x: number; z: number; r: number }, left: number, fwd: number): P2 => [s.x + left * Math.cos(s.r) + fwd * Math.sin(s.r), s.z - left * Math.sin(s.r) + fwd * Math.cos(s.r)];
export const head = (x0: number, z0: number, x1: number, z1: number) => Math.atan2(x1 - x0, z1 - z0);
export const GO: Txt = ['Vá até o local marcado', 'Go to the marked place', 'Ve al lugar marcado'];

export interface Kerb { x: number; y: number; z: number; r: number; lane: number; s: number }
/** Place in the traffic lane closest to a point; `to` picks the side of the street that leads there. */
export function street(m: Run, x: number, z: number, to?: P2, right = 0): Kerb { const n = m.g.net, l = to ? Math.hypot(to[0] - x, to[1] - z) || 1 : 1, q = n.nearestLane(x, z, to ? [(to[0] - x) / l, (to[1] - z) / l] : undefined, 400)!, p = n.laneAt(q.lane, q.s); return { x: p[0] - p[4] * right, y: p[1], z: p[2] + p[3] * right, r: Math.atan2(p[3], p[4]), lane: q.lane, s: q.s }; }
/** Spot on the pavement next to a point, looking at the street. */
export function pavement(m: Run, x: number, z: number, to?: P2, out = 1.6): Kerb { const n = m.g.net, k = street(m, x, z, to), L = n.lanes[k.lane], e = n.edges[L.edge], c = e.hw - (L.idx + 0.5) * e.c.lane + out, px = k.x - Math.cos(k.r) * c, pz = k.z + Math.sin(k.r) * c; return { ...k, x: px, y: m.g.lay.ground(px, pz), z: pz, r: k.r + Math.PI / 2 }; }

/** Somebody walks to a vehicle and gets in. */
export function* embark(m: Run, key: string, a: Auto, seat: number, secs = 9): Flow {
  const c = m.cast.get(key); if (!c || c.p.auto === a) return; let t = 0; const d = V(0, 0, 0); c.follow = null; while (c.p.auto !== a) { t += m.dt; a.door(seat, d); const l = Math.hypot(c.p.p.x - d.x, c.p.p.z - d.z); if (l < 1.3 || t > secs) { m.aboard(key, a, seat); break; } if (a.v.speedAbs < 2) c.go(d.x, d.z, l > 6 ? 4.6 : 2.2); yield 0; }
}
/** Everybody leaves the vehicle on their side. */
export function alight(m: Run, a: Auto, ...keys: string[]) { for (const k of keys) { const c = m.cast.get(k); if (!c || c.p.auto !== a) continue; const s = c.p.seat, d = a.door(s); a.empty(c.p); c.p.place(d.x, m.g.phys.floor(d.x, d.z, d.y + 1.5), d.z, a.v.b.yaw()); c.p.an.ease(0.35); } }
export function* sleep(s: number): Flow { yield s; }
/** Until a vehicle stands still. */
export const still = (a: Auto) => () => a.v.speedAbs < 0.8;

/** Where the player is and how fast they move, for pursuers. */
export const quarry = (m: Run) => () => { const P = m.g.player, a = P.auto, v = a ? a.v.b.v : P.walker.v; return { x: P.x, y: P.y, z: P.z, vx: v.x, vz: v.z, car: !!a }; };

interface Hunter { a: Auto; men: Fighter[]; shot: number; halt: number; far: number; out: boolean }
export interface HuntOpts { id?: string[]; c1?: number; c2?: number; n: number; /** how many may come in total */ total?: number; every?: number; gun?: Gun; aim?: number; boat?: P2[]; delay?: number }
/** Hostile vehicles that chase the player while the stage lasts. */
export class Hunt {
  m: Run; o: HuntOpts; cars: Hunter[] = []; sent = 0; down = 0; private t: number; on = true;
  constructor(m: Run, o: HuntOpts) { this.m = m; this.o = o; this.t = o.delay ?? 0; m.each((dt) => this.tick(dt)); }
  private man(a: Auto, seat: number): Fighter { const g = this.m.g, q = a.v.b.p, p = g.person('guard', q.x, q.y, q.z, 0, {}, 'inimigo'); a.board(p, seat); p.an.ease(0); const f = new Fighter(g, p, this.o.gun ?? 'pistola', 'inimigo', this.m.squad('carros')); this.m.foes.push(f); g.fighters.push(f); return f; }
  private send() {
    const m = this.m, g = m.g, P = g.player, o = this.o; let at: { x: number; y: number; z: number; r: number } | null = null; if (o.boat) { let bd = 1e9; for (const [x, z] of o.boat) { const d = Math.hypot(x - P.x, z - P.z); if (d > 45 && d < bd) { bd = d; at = { x, y: 0.2, z, r: head(x, z, P.x, P.z) }; } } }
    else { let bw = 1e9; const v = P.auto?.v.b.v ?? { x: 0, z: 0 }, sp = Math.hypot(v.x, v.z); g.traffic!.pts.near(P.x, P.z, 170, (q) => { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < 55 || g.autos.some((a) => Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z) < 9)) return; const l = g.net.laneAt(q.lane, q.s), to = ((P.x - q.x) * l[3] + (P.z - q.z) * l[4]) / d, back = sp > 5 ? ((q.x - P.x) * v.x + (q.z - P.z) * v.z) / (d * sp) : 0, w = Math.abs(d - 85) + (to < 0.3 ? 90 : 0) + Math.max(0, back) * 70 + (g.unseen(q.x, q.y + 1, q.z, 3) ? 0 : 60); if (w < bw) { bw = w; at = { x: q.x, y: q.y, z: q.z, r: Math.atan2(l[3], l[4]) }; } }); }
    if (!at) return; const id = o.id ? o.id[this.sent % o.id.length] : 'jangada', a = m.car('caca' + this.sent, id, at.x, at.z, at.r, { y: o.boat ? 0.2 : at.y + 0.25, c1: o.c1 ?? 0x1b2026, c2: o.c2 ?? 0xb23a2e, must: false }); this.sent++; const men = [this.man(a, 0), this.man(a, 1)]; a.v.engineOn = true;
    if (o.boat) { const S = new Skipper(g, a, [], 21, false); S.prey = quarry(m); a.brain = S; } else { const D = new Driver(g, a, g.traffic!.J, 'perseguir'); D.prey = quarry(m); a.brain = D; a.v.b.b.setLinvel({ x: Math.sin(at.r) * 12, y: 0, z: Math.cos(at.r) * 12 }, true); } this.cars.push({ a, men, shot: 2 + g.rnd() * 2, halt: 0, far: 0, out: false });
  }
  private tick(dt: number) {
    const m = this.m, g = m.g, P = g.player; if (m.film) return; const alive = this.cars.filter((c) => !c.a.gone && !c.a.v.dead && !c.a.v.broken && !c.out && c.men.some((f) => !f.p.dead)); if (this.on && alive.length < this.o.n && this.sent < (this.o.total ?? 99) && (this.t -= dt) <= 0) { this.t = this.o.every ?? 7; this.send(); }
    for (const c of this.cars) {
      const b = c.a.v.b.p, d = Math.hypot(b.x - P.x, b.z - P.z); if (!alive.includes(c)) { if (!c.out) { c.out = true; this.down++; if (!c.a.gone && !c.a.v.dead && c.a.kind !== 'barco') this.unload(c, d < 40); } continue; }
      c.far = d > 190 ? c.far + dt : 0; if (c.far > 5 && !g.onScreen(b.x, b.y, b.z, 3)) { for (const f of c.men) g.dismiss(f.p); g.scrap(c.a); c.out = true; this.sent--; continue; }
      c.halt = d < 17 && c.a.v.speedAbs < 2.2 && (!P.auto || P.auto.v.speedAbs < 2.2) && c.a.kind !== 'barco' ? c.halt + dt : 0; if (c.halt > 1.4) { c.out = true; this.unload(c, true); continue; }
      const f = c.men[1]; if ((c.shot -= dt) < 0 && d < 46 && !f.p.dead && !P.me.dead) { c.shot = c.shot < -0.6 ? 1.3 + g.rnd() * 1.7 : c.shot; if (c.shot < 0) { if (g.rnd() < dt * 9) { const k = g.set.level === 'historia' ? 0.35 : g.set.level === 'dificil' ? 0.95 : 0.6, e = (this.o.aim ?? 1) * (0.7 + d * 0.035), q = P.auto?.v.b.p ?? P.pos, from = c.a.v.b.at(-Math.sign(c.a.seats[0].p[0] || 1) * (c.a.v.model.W / 2 + 0.25), c.a.seats[1].p[1] + 0.35, c.a.seats[1].p[2] + 0.3, V(0, 0, 0)); g.combat.shoot(f.p, this.o.gun ?? 'pistola', V(q.x + (g.rnd() - 0.5) * 2 * e, q.y + 0.9 + (g.rnd() - 0.5) * e, q.z + (g.rnd() - 0.5) * 2 * e), { from, mul: k }); } } }
    }
  }
  /** The crew goes on by foot. */
  private unload(c: Hunter, fight: boolean) { const g = this.m.g; c.a.brain = null; for (const f of c.men) { if (f.p.dead || f.p.gone || f.p.auto !== c.a) continue; const d = c.a.door(f.p.seat); c.a.empty(f.p); f.p.place(d.x, g.phys.floor(d.x, d.z, d.y + 1.5), d.z, c.a.v.b.yaw()); f.p.an.ease(0.3); f.post = { ...f.p.p }; if (fight) f.engage(g.player.me); } }
  /** Nobody else comes; whoever is left gives up. */
  stop() { this.on = false; for (const c of this.cars) if (!c.a.gone && c.a.brain && !c.out) { const D = c.a.brain; if (D instanceof Driver) D.set('transito'); else if (D instanceof Skipper) D.stopped = true; } }
}

/** A friend in the passenger seat who shoots at whoever hunts the player. */
export function gunner(m: Run, p: Person, h: Hunt, gun: Gun = 'smg') { let t = 0, n = 0; m.each((dt) => { const g = m.g, a = p.auto; if (!a || m.film || (t -= dt) > 0) return; let best: Hunter | null = null, bd = 48; for (const c of h.cars) if (!c.out && !c.a.gone && !c.a.v.dead) { const q = c.a.v.b.p, d = Math.hypot(q.x - p.p.x, q.z - p.p.z); if (d < bd) { bd = d; best = c; } } if (!best) return; if (n <= 0) n = 5; n--; t = n ? 0.11 : 1.1; const q = best.a.v.b.p, s = p.seat, from = a.v.b.at(-(a.v.model.W / 2 + 0.3), a.seats[s].p[1] + 0.4, a.seats[s].p[2] + 0.2, V(0, 0, 0)); g.combat.shoot(p, gun, V(q.x + (g.rnd() - 0.5) * 1.2, q.y + 0.6 + g.rnd() * 0.5, q.z + (g.rnd() - 0.5) * 1.2), { from, mul: 1.2 }); }); }

/** Two cars across the road and men behind them. */
export function roadblock(m: Run, x: number, z: number, to: P2, key: string, men = 2, gun: Gun = 'pistola') { const k = street(m, x, z, to), g = m.g, e = g.net.edges[g.net.lanes[k.lane].edge], L = g.net.lanes[k.lane], c = (L.idx + 0.5) * e.c.lane, cx = k.x + Math.cos(k.r) * c, cz = k.z - Math.sin(k.r) * c; for (const s of [-1, 1]) m.car(key + s, 'jangada', cx + Math.cos(k.r) * 2.5 * s, cz - Math.sin(k.r) * 2.5 * s, k.r + Math.PI / 2 + s * 0.25, { y: k.y + 0.2, c1: 0x1b2026, c2: 0xb23a2e, must: false, role: 'parado' }); for (let i = 0; i < men; i++) { const s = i % 2 ? 1 : -1, x1 = cx + Math.sin(k.r) * 5 + Math.cos(k.r) * (1.2 + i) * s, z1 = cz + Math.cos(k.r) * 5 - Math.sin(k.r) * (1.2 + i) * s; m.foe(x1, z1, k.r + Math.PI, gun, { squad: 'bloqueio', y: k.y, view: 60, leash: 14 }); } }

/** Text such as "3/6" next to a goal without repeating the call when nothing changed. */
export const tally = (t: Txt, a: number, b: number): Txt => { const s = `${tr(t)} (${a}/${b})`; return [s, s, s]; };
export const pct = (x: number) => Math.round(clamp(x, 0, 1) * 100);
export type { Actor };

/** Shows control tips one after the other; `{acao}` turns into the key in use. */
export function tips(m: Run, l: [after: number, text: Txt, secs?: number][]) { let t = 0, i = 0; m.each((dt) => { if (m.film) return; t += dt; if (i < l.length && t > l[i][0]) { m.hint(l[i][1], l[i][2] ?? 8); i++; t = 0; } }); }

/** Hands something over to somebody who waits on the pavement. */
export function* deliver(m: Run, key: string, id: string, at: Kerb, car: Auto | null, secs: number, text: Txt, why: Txt): Generator<Wait, number, void> {
  const c = m.actor(key, at.x, at.z, at.r, { id, y: at.y, loop: 'acena' }); if (secs) m.timer(secs, ['Tempo', 'Time', 'Tiempo'], why); yield* m.reach(V(at.x, at.y, at.z), 9, text, { car: car ?? undefined, slow: true, kind: 'entrega' }); const left = m.clock?.left ?? 0;
  m.clock = null; if (m.g.player.auto) { m.hint(['Desça com {veiculo} e entregue a pé.', 'Get off with {veiculo} and hand it over on foot.', 'Baja con {veiculo} y entrégalo a pie.'], 6); }
  c.eyes = m.me; yield* m.press(() => c.p.p, 2.4, ['Entregue a encomenda', 'Hand over the order', 'Entrega el pedido'], ['Entregar', 'Hand over', 'Entregar'], 'pessoa'); m.face('teo', key); m.me.an.play('entrega'); c.loop = ''; c.p.an.play('entrega'); m.g.audio?.ui('caixa'); yield 0.7;
  return left;
}

/** Waits until somebody has walked where they were sent. */
export const there = (m: Run, ...keys: string[]) => () => keys.every((k) => !m.cast.get(k)?.goal);
/** Point on a circle around another, for groups of people. */
export const around = (x: number, z: number, r: number, a: number): P2 => [x + Math.sin(a) * r, z + Math.cos(a) * r];

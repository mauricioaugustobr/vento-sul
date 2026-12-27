// Races on the street, at sea and in the air: gates, rivals who keep it close, standings and the countdown. Used by the story and by the side races.
import { clamp } from '../core/math.ts';
import { fmt, type Txt } from '../core/i18n.ts';
import type { Auto } from '../actors/auto.ts';
import { Driver, Skipper } from '../actors/driver.ts';
import type { Game } from '../game/game.ts';
import { head, V, type P2 } from './kit.ts';
import { NA_AGUA, type Flow, type Run } from './run.ts';

export interface Gate { x: number; y: number; z: number; r: number; lane: number; /** half width of the opening */ w: number; tilt?: number }
export interface Rival { car: string; c1: number; c2: number; name: string; /** how fast they are, around 1 */ skill: number; /** character at the wheel */ key?: string; id?: string }
export interface RaceOpts { laps: number; rivals: Rival[]; win: number; kind: 'rua' | 'mar' | 'ar'; /** start line, when it is not the last gate */ start?: Gate; /** seconds before the race is lost, for time trials */ limit?: number; lost?: Txt }

/** Gates every so many metres along the streets that link the given points; the course closes on itself when `loop` is set. */
export function streetGates(g: Game, pts: P2[], every = 145, loop = true): Gate[] {
  const n = g.net, o: Gate[] = [], L = pts.length, ls = pts.map(([x, z], i) => { const q = pts[i + 1 < L ? i + 1 : loop ? 0 : i], p = i + 1 < L || loop ? [q[0] - x, q[1] - z] : [x - pts[i - 1][0], z - pts[i - 1][1]], l = Math.hypot(p[0], p[1]) || 1; return n.nearestLane(x, z, [p[0] / l, p[1] / l], 260)!; }); let run = every * 0.35; const path: { lane: number; s0: number; s1: number }[] = [];
  for (let i = 0; i < (loop ? L : L - 1); i++) { const a = ls[i], b = ls[(i + 1) % L], r = n.route(a.lane, b.lane); r.forEach((k, j) => { const N = n.lanes[k], nx = n.lanes[r[j + 1]]; if (N.edge >= 0 && nx && nx.edge >= 0 && nx.he === N.he) return; path.push({ lane: k, s0: j === 0 ? a.s : 0, s1: j === r.length - 1 ? b.s : N.len }); }); }
  for (const p of path) { const N = n.lanes[p.lane]; if (p.s1 <= p.s0) continue; if (N.edge < 0) { run += p.s1 - p.s0; continue; } let s = p.s0; for (;;) { const need = every - run; if (s + need > p.s1) { run += p.s1 - s; break; } s += need; run = 0; if (s > N.len - 9 || s < 7) { run = every - 8; s += 0; if (s + 8 > p.s1) { run = every - 0.1; break; } continue; } const q = n.laneAt(p.lane, s), e = n.edges[N.edge]; o.push({ x: q[0], y: q[1], z: q[2], r: Math.atan2(q[3], q[4]), lane: p.lane, w: Math.max(7, e.hw * 1.15) }); } } return o;
}
/** Start line of a course that does not close on itself. */
export function lineAt(g: Game, a: P2, b: P2): Gate { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = g.net.nearestLane(a[0], a[1], [(b[0] - a[0]) / l, (b[1] - a[1]) / l], 260)!, s = Math.max(k.s, 26), q = g.net.laneAt(k.lane, s); return { x: q[0], y: q[1], z: q[2], r: Math.atan2(q[3], q[4]), lane: k.lane, w: 8 }; }
/** Gates through points on the water or in the air, turned along the course. */
export function openGates(pts: [number, number, number][], w: number, loop: boolean): Gate[] { return pts.map(([x, y, z], i) => { const a = pts[i > 0 ? i - 1 : loop ? pts.length - 1 : 0], b = pts[i + 1 < pts.length ? i + 1 : loop ? 0 : i]; return { x, y, z, r: head(a[0], a[2], b[0], b[2]), lane: -1, w, tilt: 0 }; }); }

interface Racer { a: Auto; D: Driver | Skipper; n: number; fin: number; v: Rival; slow: number; /** gates already behind when the driver got its course */ base: number }
const D2 = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Runs the whole race. Afterwards `m.bag.pos` holds the place and `m.bag.time` the seconds. */
export function* race(m: Run, me: Auto, gates: Gate[], o: RaceOpts): Flow {
  const g = m.g, P = g.player, all: Gate[] = []; for (let i = 0; i < o.laps; i++) all.push(...gates); const N = all.length, G = gates.length, st = o.start ?? gates[G - 1], fl = [Math.sin(st.r), Math.cos(st.r)], rs: Racer[] = [];
  // the grid: two columns behind the line, the player last
  const slot = (i: number): [number, number] => { const back = 7 + Math.floor(i / 2) * 8.5, s = (i % 2 ? 1 : -1) * (o.kind === 'mar' ? 4.5 : 1.75); return [st.x - fl[0] * back + fl[1] * s, st.z - fl[1] * back - fl[0] * s]; }, sea = o.kind === 'mar';
  if (o.rivals.length) { g.traffic?.clear(st.x, st.z, 60); const [x, z] = slot(o.rivals.length), y = sea ? me.v.b.p.y : g.phys.floor(x, z, st.y + 3) + 0.2; me.v.place(x, y, z, st.r); g.cam.snap(st.r); }
  o.rivals.forEach((v, i) => { const [x, z] = slot(i), a = m.car('rival' + i, v.car, x, z, st.r, { y: sea ? 0.2 : g.phys.floor(x, z, st.y + 3) + 0.2, c1: v.c1, c2: v.c2, must: false, role: 'corrida' }); if (!a.driver) m.aboard(v.key ?? 'piloto' + i, a, 0, { id: v.id ?? 'p_moto' }); let D: Driver | Skipper; if (sea) { D = new Skipper(g, a, all.map((q) => V(q.x + (g.rnd() - 0.5) * 6, 0, q.z + (g.rnd() - 0.5) * 6)), 20, false); D.stopped = true; } else { D = new Driver(g, a, g.traffic!.J, 'corrida'); D.set('parar'); D.lineOff = i % 2 ? 1.4 : -1.4; } a.brain = D; a.v.engineOn = true; a.v.frail = 0.2; rs.push({ a, D, n: 0, fin: 0, v, slow: 0, base: 0 }); }); const frail = me.v.frail; me.v.frail = 0.45; if (!sea && g.traffic) { g.traffic.density = 0; g.traffic.clear(st.x, st.z, 700, true); }
  // countdown
  P.locked = true; m.goal(['Prepare-se', 'Get ready', 'Prepárate']); yield 0.8; for (const n of ['3', '2', '1']) { g.hud?.banner([n, n, n], '', 'contagem'); g.audio?.ui('contagem'); yield 0.9; } g.hud?.banner(['Vai!', 'Go!', '¡Ya!'], '', 'contagem'); g.audio?.ui('largada'); P.locked = false; for (const r of rs) if (r.D instanceof Driver) r.D.course(all.map((q) => q.lane)); else r.D.stopped = false;
  let n = 0, t = 0, out = 0, k = 0; const board = (m.board = { pos: rs.length + 1, of: rs.length + 1, gate: 0, gates: N, lap: 1, laps: o.laps, t: 0, names: [] as string[] }), at = (i: number) => all[Math.min(i, N - 1)], prog = (i: number, p: { x: number; z: number }) => i + 1 - clamp(D2(p, at(i)) / (i ? Math.max(30, D2(at(i), at(i - 1))) : 160), 0, 1), kind = o.kind === 'ar' ? 'anel' as const : 'corrida' as const, mk = () => { m.unmark(); const q = at(n), a = m.mark(V(q.x, q.y, q.z), kind, q.w, false); a.yaw = q.r; a.tilt = q.tilt; if (n + 1 < N) { const w = at(n + 1), b = m.mark(V(w.x, w.y, w.z), kind, w.w, false); b.yaw = w.r; b.tilt = w.tilt; b.next = true; } }; mk();
  m.goal(o.win > 1 ? ['Termine entre os {n} primeiros', 'Finish in the top {n}', 'Termina entre los {n} primeros'] : rs.length ? ['Termine em primeiro', 'Finish first', 'Termina primero'] : ['Passe por todos os portões', 'Go through every gate', 'Pasa por todas las puertas'], { n: o.win }); m.never(() => out > 14, ['Você abandonou a corrida.', 'You left the race.', 'Abandonaste la carrera.']); m.never(() => me.v.dead || me.v.broken, ['O veículo não aguentou.', 'The vehicle did not make it.', 'El vehículo no aguantó.']);
  for (;;) {
    const dt = m.dt; t += dt; out = P.auto === me ? 0 : out + dt; const q = at(n), p = me.v.b.p, near = o.kind === 'ar' ? Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < q.w : D2(p, q) < q.w + 2.5 && Math.abs(p.y - q.y) < 9; if (near && P.auto === me) { n++; g.audio?.ui(n >= N ? 'chegada' : 'portao'); if (n >= N) break; mk(); }
    const mine = prog(n, p); let pos = 1; for (const r of rs) {
      if (r.fin) { pos++; continue; } const b = r.a.v.b.p, e = at(r.n); if (D2(b, e) < e.w + 6) { r.n++; if (r.D instanceof Driver) r.D.gate = Math.min(r.n, N - 1) - r.base; if (r.n >= N) { r.fin = t; pos++; if (r.D instanceof Driver) r.D.set('transito'); continue; } } const his = prog(r.n, b); if (his > mine) pos++;
      // whoever gets stuck goes on from the last gate as soon as nobody is looking
      r.slow = r.a.v.speedAbs < 2.5 || r.a.v.b.u.y < 0.3 ? r.slow + dt : Math.max(0, r.slow - dt * 2); if (r.a.v.hp < 420) r.a.v.hp = 420; if (r.slow > 3.2 && (r.slow > 9 || (D2(b, p) > 45 && !g.onScreen(b.x, b.y + 1, b.z, 3)))) { const c = r.n ? at(r.n - 1) : st, d = c.lane >= 0 ? g.net.laneAt(c.lane, g.net.nearestLane(c.x, c.z, [Math.sin(c.r), Math.cos(c.r)], 40)?.s ?? 0) : null; if (D2(c, p) > 14) { r.a.v.place(d ? d[0] : c.x, sea ? 0.25 : g.phys.floor(c.x, c.z, c.y + 3) + 0.3, d ? d[2] : c.z, c.r); r.a.v.b.b.setLinvel({ x: Math.sin(c.r) * 11, y: 0, z: Math.cos(c.r) * 11 }, true); r.slow = 0; if (r.D instanceof Driver) { r.D.course(all.slice(r.n).map((q) => q.lane)); r.D.gate = 0; r.base = r.n; } } }
      // rivals ease off when far ahead and push when far behind
      const lead = (his - mine) * (N ? 145 : 0), band = clamp(1 - lead / 420, 0.74, 1.2), base = (sea ? 19.5 : 33) * r.v.skill * (g.set.level === 'historia' ? 0.86 : g.set.level === 'dificil' ? 1.06 : 0.96) * band; if (r.D instanceof Driver) { r.D.top = base; r.D.pace = 3.4; r.D.lat = 7.4 * r.v.skill * clamp(band, 0.85, 1.12); } else r.D.speed = base;
    }
    if ((k -= dt) <= 0) { k = 0.2; board.pos = pos; board.gate = n; board.lap = Math.min(o.laps, Math.floor(n / G) + 1); board.t = t; } if (o.limit && t > o.limit) { m.fail(o.lost ?? ['O tempo acabou.', 'Out of time.', 'Se acabó el tiempo.']); return; } yield 0;
  }
  me.v.frail = frail; const pos = 1 + rs.filter((r) => r.fin).length; m.bag.pos = pos; m.bag.time = t; m.unmark(); board.pos = pos; board.gate = N; for (const r of rs) if (!r.fin && r.D instanceof Driver) { r.D.via = []; r.D.set('transito'); } if (pos > o.win) m.fail(o.lost ?? fmt(['Você chegou em {n}º.', 'You finished in position {n}.', 'Llegaste en el puesto {n}.'], { n: pos }));
}

/** Rings in the sky, one after the other. Missing one only costs the bonus. */
export function* rings(m: Run, a: Auto, pts: [number, number, number][], r: number, text: Txt, back?: Txt): Flow {
  const G = openGates(pts, r, false), P = m.g.player; m.bag.aneis = 0; m.never(() => a.v.flood > 0.25, NA_AGUA); for (let i = 0; i < G.length; i++) { const q = G[i], show = () => { m.unmark(); if (P.auto !== a) { m.mark(() => a.v.b.p, 'carro', 2, false); m.goal(back ?? ['Volte para a aeronave', 'Get back in the aircraft', 'Vuelve a la aeronave']); return; } m.goal(text); const k = m.mark(V(q.x, q.y, q.z), 'anel', r, false); k.yaw = q.r; if (i + 1 < G.length) { const w = G[i + 1], n = m.mark(V(w.x, w.y, w.z), 'anel', r, false); n.yaw = w.r; n.next = true; } }; let was: Auto | null | undefined; for (;;) { if (P.auto !== was) { was = P.auto; show(); } const p = a.v.b.p, dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, d = Math.hypot(dx, dy, dz), past = dx * Math.sin(q.r) + dz * Math.cos(q.r); if (P.auto === a) { if (d < r * 1.12) { m.bag.aneis++; m.g.audio?.ui('portao'); break; } if (past > r * 0.7 && d < r * 9) break; } yield 0; } } m.unmark();
}
/** Stays around a place in the air until a reading is complete. */
export function* survey(m: Run, a: Auto, at: { x: number; y: number; z: number }, r: number, secs: number, text: Txt, verb: Txt): Flow {
  const k = m.mark(V(at.x, at.y, at.z), 'foto', r, true); let f = 0; m.goal(text); for (;;) { const p = a.v.b.p, on = m.g.player.auto === a && Math.hypot(p.x - at.x, p.z - at.z) < r && p.y > at.y - 60; if (on) { f += m.dt / secs; m.progress = { text: verb, f: clamp(f, 0, 1) }; if (f >= 1) break; } else m.progress = null; yield 0; } m.progress = null; m.unmark(k); m.g.audio?.ui('chegada');
}

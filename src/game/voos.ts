// Flight plan of São Telmo's airport: jets come in over the sea, land, taxi to their gate, and others are pushed back, roll to the runway and leave.
// They follow drawn paths; only what the player flies obeys the air.
import type { Auto } from '../actors/auto.ts';
import { clamp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import type { Plane } from '../physics/air.ts';
import { RAPIER } from '../physics/world.ts';
import { RUNWAY } from '../world/map.ts';
import { LINHAS, PORTOES, STAND_Z } from './frota.ts';
import type { Line } from '../story/run.ts';
import type { Game } from './game.ts';

/** A point of a path: place, heading, nose up, top speed there. */
interface Pt { x: number; y: number; z: number; yaw: number; up: number; v: number; s: number }
const Y = RUNWAY.y + 0.02, ZR = RUNWAY.z, ZT = -802, GATE = 80, CENTRE = { x: 270, z: -820 };

/** Draws a path: straight pieces and arcs, a point every couple of metres. back: the aircraft moves tail first. */
class Risco {
  p: Pt[] = []; x: number; z: number; yaw: number; back: boolean;
  constructor(x: number, z: number, yaw: number, back = false) { this.x = x; this.z = z; this.yaw = yaw; this.back = back; this.put(0, 5); }
  put(up = 0, v = 9, y = Y) { const q = this.p[this.p.length - 1], s = q ? q.s + Math.hypot(this.x - q.x, this.z - q.z, y - q.y) : 0; this.p.push({ x: this.x, y, z: this.z, yaw: this.yaw, up, v, s }); }
  /** Straight on for l metres. */
  go(l: number, v: number, h?: (k: number) => [y: number, up: number, v: number]) { const n = Math.max(1, Math.ceil(l / (l > 400 ? 12 : 3))), k = this.back ? -1 : 1, x0 = this.x, z0 = this.z; for (let i = 1; i <= n; i++) { const t = i / n, e = h?.(t); this.x = x0 + Math.sin(this.yaw) * l * t * k; this.z = z0 + Math.cos(this.yaw) * l * t * k; if (e) this.put(e[1], e[2], e[0]); else this.put(0, v); } return this; }
  /** Turns to a heading on a radius. */
  turn(yaw: number, r: number, v: number) { const d = wrapPi(yaw - this.yaw), n = Math.max(2, Math.ceil(Math.abs(d) / 0.09)), k = this.back ? -1 : 1, a0 = this.yaw; for (let i = 0; i < n; i++) { const step = (d / n), a = this.yaw + step / 2, l = 2 * r * Math.sin(Math.abs(step) / 2); this.x += Math.sin(a) * l * k; this.z += Math.cos(a) * l * k; this.yaw = a0 + d * ((i + 1) / n); this.put(0, v); } return this; }
}
/** In from the sea on the runway's eastern end, roll out, leave it at the far taxiway and along to the gate. */
export function chegada(x: number): Pt[] {
  const far = 2300, td = 600, slope = 0.052, R = new Risco(RUNWAY.x1 + far, ZR, -Math.PI / 2), h0 = Y + (far + RUNWAY.x1 - td) * slope; R.p.length = 0; R.put(0.03, 72, h0); R.go(far + RUNWAY.x1 - td - 150, 72, (k) => [lerp(h0, Y + 150 * slope, k), 0.035, lerp(72, 66, k)]); R.go(150, 62, (k) => { const u = 1 - k; return [Y + 150 * slope * (u * u * 0.85 + u * 0.15), lerp(0.035, 0.085, smooth(0, 0.7, k)), lerp(66, 60, k)]; });
  R.go(110, 57, (k) => [Y, 0.085 * (1 - smooth(0.1, 0.9, k)), lerp(60, 50, k)]); R.go(R.x - GATE - 26, 14, (k) => [Y, 0, Math.sqrt(lerp(50 * 50, 11 * 11, k))]); R.turn(0, 26, 7); R.go(ZT - R.z - 22, 7); R.turn(Math.PI / 2, 22, 5); R.go(x - 24 - R.x, 11); R.turn(0, 24, 4.2); R.go(STAND_Z - R.z, 2.4); return R.p;
}
/** Pushed back from the gate onto the taxiway, tail to the east. */
export function recuo(x: number): Pt[] { const R = new Risco(x, STAND_Z, 0, true); R.go(STAND_Z - (ZT + 20) , 1.7); R.turn(-Math.PI / 2, 20, 1.5); R.go(6, 1.2); return R.p; }
/** Down the taxiway, onto the runway, back to its end, around, and away over the sea. */
export function partida(x: number, z: number): Pt[] {
  const R = new Risco(x, z, -Math.PI / 2); R.go(R.x - GATE - 22, 11); R.turn(-Math.PI, 22, 5); R.go(R.z - ZR - 24, 6); R.turn(-Math.PI / 2, 24, 5); R.go(R.x - RUNWAY.x0 - 44, 13); /* a swing to the left edge makes room for the turn */ R.turn(-Math.PI / 2 + 0.55, 24, 5); R.turn(-Math.PI / 2, 24, 5); R.turn(-Math.PI, 9.6, 4); R.turn(Math.PI / 2, 9.6, 4); const dz = ZR - R.z; { const x0 = R.x, z0 = R.z; for (let i = 1; i <= 14; i++) { const k = i / 14; R.x = x0 + 42 * k; R.z = z0 + dz * smooth(0, 1, k); R.yaw = Math.PI / 2 - Math.atan2(dz * 6 * k * (1 - k), 42); R.put(0, 5); } R.yaw = Math.PI / 2; }
  R.go(18, 3); const roll = 640; R.go(roll, 70, (k) => [Y, 0.14 * smooth(0.86, 1, k), Math.sqrt(3 * 3 + (68 * 68 - 9) * k)]); const y0 = Y; R.go(2600, 96, (k) => { const l = 2600 * k; return [y0 + (l * l) / (l + 420) * 0.17, lerp(0.15, 0.17, sat(k * 6)) - 0.05 * smooth(0.5, 1, k), lerp(70, 98, k)]; }); return R.p;
}

/** What the loudspeakers in the hall have to say. */
const AVISOS: Line[] = [
  ['aeroporto', 'Atenção, passageiros do voo Jaci dezessete vinte, com destino a Belém: embarque imediato pelo portão três.', 'Attention, passengers on Jaci flight 1720 to Belém: now boarding at gate three.', 'Atención, pasajeros del vuelo Jaci 1720 con destino a Belém: embarque inmediato por la puerta tres.'],
  ['aeroporto', 'Última chamada para o voo Arara trinta e três noventa, com destino a Recife.', 'Last call for Arara flight 3390 to Recife.', 'Última llamada para el vuelo Arara 3390 con destino a Recife.'],
  ['aeroporto', 'Informamos que o pão de queijo do saguão acabou. Pedimos desculpas pelo transtorno.', 'We regret to announce that the lounge has run out of cheese bread. We apologise for the inconvenience.', 'Informamos que se acabó el pan de queso de la sala. Disculpen las molestias.'],
  ['aeroporto', 'O passageiro que esqueceu uma cuíca na esteira dois, favor comparecer ao balcão.', 'Would the passenger who left a cuíca drum on belt two please come to the desk.', 'El pasajero que olvidó una cuíca en la cinta dos, por favor acérquese al mostrador.'],
  ['aeroporto', 'Por favor, não alimentem o cavalo de bicicleta na área de desembarque.', 'Please do not feed the horse on the bicycle in the arrivals area.', 'Por favor, no alimenten al caballo de la bicicleta en la zona de llegadas.'],
  ['aeroporto', 'O voo para Florianópolis está atrasado por causa do vento sul. A culpa não é nossa, é do vento.', 'The flight to Florianópolis is delayed by the south wind. It is not our fault, it is the wind’s.', 'El vuelo a Florianópolis está retrasado por el viento sur. La culpa no es nuestra, es del viento.'],
];

type Fase = 'chega' | 'recua' | 'espera' | 'parte';
class Voo {
  g: Game; a: Auto; key: string; p: Pt[]; fase: Fase; s = 0; v: number; i = 0; t = 0; done = false; private held = 0; private roll = 0; private touched = false; private x = 0;
  constructor(g: Game, a: Auto, key: string, p: Pt[], fase: Fase, v: number, x: number) { this.g = g; this.a = a; this.key = key; this.p = p; this.fase = fase; this.v = v; this.x = x; const V = a.v as Plane, B = V.b.b; a.locked = true; a.keep = true; V.occupied = true; V.engineOn = true; V.rpm = fase === 'chega' ? V.spec.red * 0.62 : V.spec.idle; B.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); V.rail = (h) => this.move(h); this.pose(0); B.setTranslation(V.b.p, true); }
  private path(p: Pt[], f: Fase) { this.p = p; this.fase = f; this.s = 0; this.i = 0; this.t = 0; }
  /** Is somebody or something in the way on the ground? */
  private blocked(): boolean { const g = this.g, b = this.a.v.b, dir = this.fase === 'recua' ? -1 : 1, L = this.a.v.model.L / 2; if (b.p.y > Y + 3 || this.v > 30) return false; const hit = (x: number, z: number, r: number) => { const dx = x - b.p.x, dz = z - b.p.z, f = (dx * b.f.x + dz * b.f.z) * dir, l = Math.abs(dx * b.l.x + dz * b.l.z); return f > L - 4 && f < L + 7 + this.v * 1.6 && l < 3.2 + r; }; if (!g.player.auto && hit(g.player.x, g.player.z, 0.4)) return true; for (const o of g.autos) if (o !== this.a && !o.gone && o.v.b.p.y < Y + 3 && hit(o.v.b.p.x, o.v.b.p.z, Math.min(o.v.model.W, 3.6) / 2)) return true; return false; }
  private move(h: number) {
    const V = this.a.v as Plane, P = this.p, end = P[P.length - 1].s; this.t += h; if (this.fase === 'espera') { V.throttle = 0.12; V.rpm += (V.spec.idle * 1.15 - V.rpm) * h; if (this.t > 5) { const b = V.b; this.path(partida(b.p.x, b.p.z), 'parte'); this.v = 0; } this.pose(h, true); return; }
    // speed: what the next stretch allows, reached with a comfortable push or brake
    let q = P[Math.min(this.i + 1, P.length - 1)]; const air = V.b.p.y > Y + 1; let goal = q.v; for (let j = this.i + 1; j < P.length && P[j].s - this.s < 60 + this.v * 4; j++) { const w = P[j], d = Math.max(0, w.s - this.s); goal = Math.min(goal, Math.sqrt(w.v * w.v + 2 * (air ? 1.2 : w.v < 20 && this.v < 22 ? 1.5 : 3) * d)); } if (this.fase !== 'parte' && end - this.s < 60) goal = Math.min(goal, Math.sqrt(2 * 0.55 * Math.max(0, end - this.s)) + 0.05); if (((this.held -= h) < -0.25)) this.held = this.blocked() ? 1.2 : 0; if (this.held > 0) goal = 0; const up = this.fase === 'parte' && q.v > 20 ? 3.4 : this.fase === 'recua' ? 0.35 : 0.9; this.v += clamp(goal - this.v, -(this.held > 0 ? 4.5 : air ? 1.6 : 3.4) * h, up * h); if (this.v < 0) this.v = 0;
    this.s += this.v * h; while (this.i + 2 < P.length && P[this.i + 1].s < this.s) this.i++; q = P[this.i + 1];
    const hard = this.fase === 'parte' && q.v > 20, T = hard ? 1 : this.fase === 'chega' && air ? 0.38 : this.fase === 'recua' ? 0.05 : 0.14 + clamp(goal - this.v, 0, 3) * 0.06; V.throttle += (T - V.throttle) * Math.min(1, h * 0.8); V.rpm += (V.spec.idle + (V.spec.red - V.spec.idle) * V.throttle - V.rpm) * Math.min(1, h * 0.55); V.load = V.throttle; V.flaps += ((this.fase === 'recua' ? 0 : this.fase === 'chega' && !air && this.v < 14 ? 0 : air && this.fase === 'parte' && V.b.p.y > Y + 90 ? 0 : 1) - V.flaps) * h * 0.4; V.gearOut = this.fase === 'parte' && V.b.p.y > Y + 28 ? Math.max(0, V.gearOut - h * 0.5) : 1; V.airspeed = this.v;
    if (this.fase === 'chega' && !this.touched && V.b.p.y < Y + 0.12) { this.touched = true; const b = V.b, g = this.g; for (const w of V.wheels.slice(1)) { const c = b.at(w.d.x, 0.1, w.d.z, { x: 0, y: 0, z: 0 }); g.fx.puff(c.x, c.y + 0.2, c.z, 12, 1.4, [0.85, 0.85, 0.87], 0.5, 1.6, 1.6, 3); } g.audio?.at('pneu', b.p.x, b.p.y, b.p.z, 1, 0.8, 420); }
    this.pose(h); if (this.s >= end - 0.02 || (this.v < 0.03 && end - this.s < 0.3)) this.next();
  }
  private pose(h: number, still = false) {
    const V = this.a.v as Plane, P = this.p, a = P[this.i], b = P[Math.min(this.i + 1, P.length - 1)], k = still ? 1 : sat((this.s - a.s) / Math.max(1e-3, b.s - a.s)), B = V.b.b, yaw = a.yaw + wrapPi(b.yaw - a.yaw) * k, up = lerp(a.up, b.up, k), cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(-up / 2), sp = Math.sin(-up / 2), p = still ? V.b.p : { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) + (up > 0.001 ? Math.sin(up) * 1.2 * sat((lerp(a.y, b.y, k) - Y) / 4) : 0), z: lerp(a.z, b.z, k) }; B.setNextKinematicTranslation({ x: p.x, y: p.y, z: p.z }); B.setNextKinematicRotation({ x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp });
    const bend = wrapPi(b.yaw - a.yaw) / Math.max(0.5, b.s - a.s), dir = this.fase === 'recua' ? -1 : 1; V.wheels[0].steer += (clamp(Math.atan(bend * 11.6) * dir, -1.1, 1.1) - V.wheels[0].steer) * Math.min(1, h * 3); this.roll = still ? 0 : this.v * dir; const gnd = p.y < Y + 0.3; for (const w of V.wheels) { w.ang += (gnd ? this.roll : 0) * h / w.d.r; } V.ground = gnd ? 3 : 0; V.de = up * 1.6 * (this.fase === 'parte' && gnd ? 1.5 : 0.3); V.da = 0; V.dr = clamp(bend * 8, -1, 1);
  }
  private next() {
    const g = this.g, a = this.a; if (this.fase === 'recua') { this.fase = 'espera'; this.t = 0; this.v = 0; return; } if (this.fase === 'chega') { this.park(); this.done = true; return; } this.done = true; g.scrap(a);
  }
  /** At the gate: an ordinary parked aircraft from now on. */
  park() { const a = this.a, V = a.v as Plane, l = this.g.frota.lot(this.key); V.rail = null; V.throttle = 0; V.flaps = 0; V.occupied = false; V.engineOn = false; V.b.b.setBodyType(RAPIER.RigidBodyType.Dynamic, true); V.place(this.x, Y, STAND_Z, 0); V.b.b.sleep(); a.locked = false; a.role = 'parado'; a.tag = 'patio'; if (l) { l.a = a; l.t = this.g.time + 75; } }
}

export class Voos {
  g: Game; ar: Voo[] = []; private t = 7; private n = 0; private sayT = 9; private said = 0;
  constructor(g: Game) { this.g = g; }
  private gate(key: string) { return PORTOES[+key.slice(1) - 1]; }
  /** The flights keep going while somebody is close enough to see them. */
  update(dt: number) {
    const g = this.g, P = g.player.pos, d = Math.hypot(P.x - CENTRE.x, P.z - CENTRE.z); for (let i = this.ar.length - 1; i >= 0; i--) { const v = this.ar[i]; if (v.done || v.a.gone) { this.ar.splice(i, 1); continue; } const b = v.a.v.b.p; if (v.a.v.dead || (Math.hypot(b.x - P.x, b.z - P.z) > 2600 && d > 1500)) { this.ar.splice(i, 1); g.scrap(v.a); } }
    if (Math.abs(P.x - 207) < 115 && Math.abs(P.z + 738) < 46 && P.y < 30 && !g.dir?.run && !g.dir?.quiet && !g.papo.talking && !g.police?.level && (this.sayT -= dt) <= 0) { this.sayT = 48 + g.rnd() * 40; const l = AVISOS[this.said++ % AVISOS.length]; g.audio?.at('gongo', P.x, P.y + 5, P.z - 2, 1, 1, 90); g.combat.after(1.9, () => g.papo.say([l], { aeroporto: null })); }
    const away = d > 1150; if (away) this.t = Math.min(this.t, 9); if (away || g.dir?.quiet || g.dir?.run) return; const L = g.frota.lots.filter((l) => l.v.voo); for (const l of L) if (!l.a && !this.ar.some((v) => v.key === l.v.key) && this.n === 0 && l.v.key === 'p3') { const a = g.frota.make(l); if (a) { this.n = 1; l.t = 0; } }
    if ((this.t -= dt) > 0 || this.ar.length >= 2) return; this.t = 6; const busy = (f: Fase[]) => this.ar.some((v) => f.includes(v.fase)); if (busy(['recua', 'espera'])) return;
    const out = L.find((l) => l.a && !l.a.gone && g.time >= l.t && l.a !== g.player.auto && !l.a.people.length && !l.a.v.dead && Math.hypot(P.x - l.a.p.x, P.z - l.a.p.z) > (g.player.auto ? 17 : 9)), land = this.ar.find((v) => v.fase === 'chega'); if (out && !(land && land.s > 900)) { this.leave(out.v.key); this.t = 55; return; }
    const free = L.find((l) => !l.a && g.time >= l.t && !this.ar.some((v) => v.key === l.v.key)); if (free && !busy(['parte'])) { this.arrive(free.v.key); this.t = 40; }
  }
  leave(key: string): Voo | null { const g = this.g, l = g.frota.lot(key), a = l?.a; if (!l || !a) return null; l.a = null; l.t = g.time + 50; a.role = 'figura'; const v = new Voo(g, a, key, recuo(this.gate(key)), 'recua', 0, this.gate(key)); this.ar.push(v); return v; }
  arrive(key: string): Voo { const g = this.g, line = ['arara', 'jaci', 'boitata'][this.n++ % 3], [c1, c2] = LINHAS[line], x = this.gate(key), p = chegada(x), a = g.auto('tuiuiu', p[0].x, p[0].y, p[0].z, p[0].yaw, { c1, c2, kit: line, role: 'figura', tag: 'voo' }), v = new Voo(g, a, key, p, 'chega', 72, x); this.ar.push(v); return v; }
  /** Out of the way at once: a mission needs the runway. */
  clear() { for (const v of this.ar) if (!v.a.gone && v.a !== this.g.player.auto) this.g.scrap(v.a); this.ar.length = 0; this.t = 20; }
}

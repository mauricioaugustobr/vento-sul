// The square dance of June: couples in two lines, a caller with a hoarse voice, rain that turns out to be a lie and a snake that is already dead. Whoever joins leads the first couple.
import { clamp, hypot, wrapPi } from '../core/math.ts';
import type { Txt } from '../core/i18n.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Loop } from '../actors/motion.ts';
import type { Person } from '../actors/person.ts';
import type { Game } from './game.ts';

/** The floor: its middle and which way the lines run, the spot where one joins, how many couples. */
export interface Arraial { x: number; y: number; z: number; r: number; em: string; pares: number }
interface Passo { d: number; diz: Txt; sub: Txt; /** place of dancer i (couple) and g (-1 he, 1 she) after t seconds, and the way to look when standing still */ onde: (i: number, g: -1 | 1, t: number, n: number) => [number, number, number]; loop?: Loop; v?: number }
const T = (a: string, b: string, c: string): Txt => [a, b, c], TAU = Math.PI * 2, RODA = 6.6;
const linha = (i: number, g: number, n: number, u: number): [number, number, number] => [g * u, (i - (n - 1) / 2) * 1.55, g > 0 ? -Math.PI / 2 : Math.PI / 2];
const roca = (i: number, g: number, a: number, n: number): [number, number, number] => { const e = a - (i * TAU) / n, R = RODA + g * 0.42; return [Math.cos(e) * R, Math.sin(e) * R, 0]; };
/** On the walk through the fields everything turns about when it rains: how far round they are after t seconds of the whole walk. */
const W = 0.36, VOLTA = (t: number): number => { const p = [9, 4.2, 5, 4.2, 6]; let a = 0; p.forEach((d, k) => { const q = clamp(t, 0, d); a += q * W * (k % 2 ? -1 : 1); t -= d; }); return a; };
const PASSOS: Passo[] = [
  { d: 5.5, diz: T('Anarriê!', 'Places, everybody!', '¡A sus lugares!'), sub: T('Cavalheiros de um lado, damas do outro.', 'Gentlemen on one side, ladies on the other.', 'Caballeros de un lado, damas del otro.'), onde: (i, g, _t, n) => linha(i, g, n, 2.3) },
  { d: 5, diz: T('Cumprimento às damas!', 'Greet the ladies!', '¡Saludo a las damas!'), sub: T('Eles vão, elas esperam.', 'They walk up, the ladies wait.', 'Ellos van, ellas esperan.'), onde: (i, g, t, n) => linha(i, g, n, 2.3).map((q, k) => (k === 0 && g < 0 && t < 2.6 ? 1.3 : q)) as [number, number, number] },
  { d: 5, diz: T('Cumprimento aos cavalheiros!', 'Greet the gentlemen!', '¡Saludo a los caballeros!'), sub: T('Agora elas vão, eles esperam.', 'Now the ladies walk up.', 'Ahora van ellas, ellos esperan.'), onde: (i, g, t, n) => linha(i, g, n, 2.3).map((q, k) => (k === 0 && g > 0 && t < 2.6 ? -1.3 : q)) as [number, number, number] },
  { d: 8, diz: T('Balancê!', 'Swing your partner!', '¡Balancé!'), sub: T('Cada um com o seu par.', 'Everybody with their partner.', 'Cada uno con su pareja.'), onde: (i, g, t, n) => { const a = t * 2.1 + i * 0.4, [, v] = linha(i, g, n, 0); return [Math.cos(a) * 0.42 * g, v + Math.sin(a) * 0.42 * g, Math.atan2(-Math.cos(a) * g, -Math.sin(a) * g)]; }, loop: 'lambada' },
  { d: 9, diz: T('Caminho da roça!', 'Off to the fields!', '¡Camino del campo!'), sub: T('Em pares, dando a volta.', 'In couples, round we go.', 'En parejas, dando la vuelta.'), onde: (i, g, t, n) => roca(i, g, VOLTA(t), n) },
  { d: 4.2, diz: T('Olha a chuva!', 'Look out, rain!', '¡Miren, la lluvia!'), sub: T('Todo mundo volta correndo!', 'Everybody run back!', '¡Todos vuelven corriendo!'), onde: (i, g, t, n) => roca(i, g, VOLTA(9 + t), n), v: 4 },
  { d: 5, diz: T('É mentira!', 'It’s a lie!', '¡Es mentira!'), sub: T('Pode seguir para a roça.', 'On to the fields again.', 'Pueden seguir al campo.'), onde: (i, g, t, n) => roca(i, g, VOLTA(13.2 + t), n) },
  { d: 4.2, diz: T('Olha a cobra!', 'Look out, a snake!', '¡Miren, la culebra!'), sub: T('Corre que é das grandes!', 'Run, it’s a big one!', '¡Corran, que es grande!'), onde: (i, g, t, n) => roca(i, g, VOLTA(18.2 + t), n), v: 4 },
  { d: 6, diz: T('Já mataram!', 'It’s dead already!', '¡Ya la mataron!'), sub: T('Ufa. Segue o baile.', 'Phew. The dance goes on.', 'Uf. Sigue el baile.'), onde: (i, g, t, n) => roca(i, g, VOLTA(22.4 + t), n) },
  { d: 12, diz: T('Caracol!', 'The snail!', '¡El caracol!'), sub: T('Todo mundo em fila, enrolando.', 'All in one line, winding in.', 'Todos en fila, enrollándose.'), onde: (i, g, t, n) => { const k = i * 2 + (g > 0 ? 1 : 0), s = t * 2.5 - k * 0.86, u = clamp(s < 14 ? s / 14 : 2 - s / 14, -1.2, 1), R = RODA * (1 - 0.66 * Math.max(0, u)), e = VOLTA(28.4) + s / (RODA * 0.72); return [Math.cos(e) * R, Math.sin(e) * R, 0]; }, v: 3.4 },
  { d: 8, diz: T('Grande roda!', 'The big ring!', '¡La gran rueda!'), sub: T('Mãos dadas, girando.', 'Hand in hand, turning.', 'De la mano, girando.'), onde: (i, g, t, n) => { const e = ((i * 2 + (g > 0 ? 1 : 0)) * TAU) / (n * 2) - t * 0.22, R = Math.max(4.2, n * 0.34 + 1.4); return [Math.cos(e) * R, Math.sin(e) * R, Math.atan2(-Math.cos(e), -Math.sin(e))]; } },
  { d: 6, diz: T('Viva São João!', 'Long live Saint John!', '¡Viva San Juan!'), sub: T('E viva quem dançou!', 'And long live the dancers!', '¡Y viva quien bailó!'), onde: (i, g, _t, n) => linha(i, g, n, 1.5), loop: 'acena' },
];
interface Danca { p: Person | null; i: number; g: -1 | 1; x: number; z: number; yaw: number; vx: number; vz: number }

export class Quadrilha {
  g: Game; A: Arraial; roda: Danca[] = []; k = 0; t = 0; /** the player leads the first couple */ dentro = false; private c: number; private s: number; private entrou = 0;
  constructor(g: Game, A: Arraial) { this.g = g; this.A = A; this.c = Math.cos(A.r); this.s = Math.sin(A.r); }
  private mundo(u: number, v: number): [number, number] { return [this.A.x + u * this.c + v * this.s, this.A.z - u * this.s + v * this.c]; }
  get passo() { return PASSOS[this.k]; }
  private desfaz() { for (const q of this.roda) if (q.p) this.g.dismiss(q.p); this.roda.length = 0; }
  private forma() {
    const g = this.g, A = this.A, total = g.crowd.left + g.people.length, n = Math.min(A.pares, Math.max(4, Math.floor((total - 18) / 2))); /* a dance needs room: strollers far away make it */ for (let falta = n * 2 + 4 - g.crowd.left; falta > 0; falta--) { const k = g.people.filter((p) => p.tag === 'civil' && !p.auto && hypot(p.p.x - A.x, p.p.z - A.z) > 24 && p !== g.par?.p).sort((a, b) => b.dist - a.dist)[0]; if (!k) break; g.dismiss(k); }
    for (let i = 0; i < n; i++) for (const e of [-1, 1] as const) { const [u, v, a] = PASSOS[0].onde(i, e, 0, n), [x, z] = this.mundo(u, v), q: Danca = { p: null, i, g: e, x, z, yaw: a + this.A.r, vx: 0, vz: 0 }; if (i > 0) { let id = someone('velha', g.rnd); for (let k = 0; k < 9 && (id === 'p_old' || id === 'p_lady'); k++) id = someone('velha', g.rnd); q.p = g.person(id, x, this.A.y, z, q.yaw, outfit(id, g.rnd), 'quadrilha'); q.p.andar = this.A.y; } this.roda.push(q); }
  }
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (this.dentro) return g.time - this.entrou > 1.5 ? { name: ['Sair da quadrilha', 'Leave the dance', 'Salir de la cuadrilla'], use: () => this.sai(), alt: null } : null; const S = g.lay.spots[this.A.em];
    if (!S || !this.roda.length || hypot(P.x - S.x, P.z - S.z) > 4 || Math.abs(P.y - S.y) > 1.5 || P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run || g.police?.level) return null; return { name: ['Entrar na quadrilha', 'Join the square dance', 'Entrar en la cuadrilla'], use: () => this.entra(), alt: null };
  }
  entra() {
    const g = this.g, P = g.player; g.hud?.fade(1, 0.25); P.locked = true; g.combat.after(0.3, () => { const W = P.walker; W.enable(false); W.mode = 'preso'; P.me.an.crouch = 0; this.dentro = true; this.entrou = g.time; this.k = 0; this.t = 0; for (const q of this.roda) { const [u, v, a] = PASSOS[0].onde(q.i, q.g, 0, this.roda.length / 2), [x, z] = this.mundo(u, v); q.x = x; q.z = z; q.yaw = a + this.A.r; } const c = g.par; if (c && !c.away && !c.p.down && !c.p.auto) { c.solta(); c.stay = true; } g.hud?.fade(0, 0.5); this.grita(); });
  }
  sai() { const g = this.g, P = g.player, c = g.par; this.dentro = false; P.locked = false; P.me.an.loop = ''; P.me.v.x = P.me.v.z = 0; P.warp(P.x, g.phys.floor(P.x, P.z, this.A.y + 1) + 0.03, P.z, P.me.yaw); if (c) { c.stay = false; c.p.an.loop = ''; c.solta(); } }
  private grita() { const p = this.passo, g = this.g; if (this.dentro) g.hud?.toast(p.diz, p.sub, 'lugar'); g.audio?.at(this.k === PASSOS.length - 1 ? 'aeee' : 'aplauso', this.A.x, this.A.y + 2, this.A.z, this.dentro ? 0.4 : 0.22, 1.05, 80); }
  /** Which of the two is the player: Nando leads on his side, Téo on hers. */
  private lado(): -1 | 1 { return this.g.player.me.id === 'nando' ? -1 : 1; }
  update(dt: number) {
    const g = this.g, A = this.A, P = g.player, d = hypot(P.x - A.x, P.z - A.z); if (!this.dentro && (d > 95 || (g.dir?.run?.film ?? false))) { if (this.roda.length) this.desfaz(); return; } if (!this.roda.length) { if (d > 85) return; this.forma(); } if (this.dentro && (P.me.down || g.police?.level)) this.sai();
    const n = this.roda.length / 2, S = this.passo, m = this.dentro ? g.input.move() : null; if (m && g.time - this.entrou > 1.5 && Math.hypot(m.x, m.y) > 0.6) { this.sai(); return; }
    if ((this.t += dt) >= S.d) { this.t = 0; this.k = (this.k + 1) % PASSOS.length; if (this.k === 0 && this.dentro) { P.me.hp = Math.min(P.me.max, P.me.hp + 40); g.hud?.toast(['Quadrilha completa!', 'You danced it to the end!', '¡Cuadrilla completa!'], ['Fôlego recuperado e um milho assado na mão.', 'Breath back, and roast corn in hand.', 'Aliento recuperado y un maíz asado en la mano.'], 'lugar'); this.sai(); } this.grita(); }
    const Q = this.passo, vm = Q.v ?? 2.9; for (const q of this.roda) {
      const eu = q.i === 0 && this.dentro && q.g === this.lado(), par = q.i === 0 && this.dentro && q.g !== this.lado(); if (q.i === 0 && !this.dentro) continue; if (q.p && (q.p.down || q.p.gone)) { if (q.p.gone) q.p = null; continue; }
      const [u, v, a] = Q.onde(q.i, q.g, this.t, n), [x, z] = this.mundo(u, v), dx = x - q.x, dz = z - q.z, l = hypot(dx, dz), e = Math.min(1, (vm * dt) / (l || 1)), nx = q.x + dx * e, nz = q.z + dz * e, vx = (nx - q.x) / Math.max(dt, 1e-4), vz = (nz - q.z) / Math.max(dt, 1e-4), k = Math.min(1, dt * 9); q.vx += (vx - q.vx) * k; q.vz += (vz - q.vz) * k; q.x = nx; q.z = nz; const anda = hypot(q.vx, q.vz), quer = anda > 0.55 && !Q.loop ? Math.atan2(q.vx, q.vz) : a + A.r; q.yaw += wrapPi(quer - q.yaw) * Math.min(1, dt * (Q.loop ? 14 : 8));
      const p = eu ? P.me : par ? (g.par && !g.par.away ? g.par.p : null) : q.p; if (!p) continue; p.v.x = q.vx; p.v.z = q.vz; p.an.loop = Q.loop && anda < 1.6 ? Q.loop : anda < 0.35 ? (this.k === 0 || this.k > 9 ? 'cintura' : '') : ''; if (Q.loop === 'lambada') { p.v.x = p.v.z = 0; p.an.loop = 'lambada'; }
      if (eu) { const w = P.walker; Object.assign(w.p, { x: q.x, y: A.y, z: q.z }); Object.assign(w.p0, w.p); w.yaw = q.yaw; w.mode = 'preso'; w.v.x = p.v.x; w.v.z = p.v.z; P.me.yaw = q.yaw; if (g.cam.idle > 1.2) { const c = Math.atan2(A.x - q.x, A.z - q.z); g.cam.yaw += wrapPi(c - g.cam.yaw) * Math.min(1, dt * 1.1); } } else { p.p.x = q.x; p.p.y = A.y; p.p.z = q.z; p.yaw = q.yaw; p.andar = A.y; }
    }
  }
}

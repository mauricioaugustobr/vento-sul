// Things that fly from hands and launchers, the smoke they leave, and the weapons that lie on the ground.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { clamp, sat } from '../core/math.ts';
import { fmt, type Txt } from '../core/i18n.ts';
import type { Game } from '../game/game.ts';
import { GUNS, type Gun } from '../game/weapons.ts';
import type { Vec } from '../physics/world.ts';
import type { Person } from './person.ts';

type Arremesso = 'granada' | 'fumaca' | 'bombinha' | 'chinelo';
type Voo = 'granada' | 'fumaca' | 'bombinha' | 'jaca' | 'rojao' | 'chinelo';
interface Def { /** what is drawn while it flies */ prop: string; escala: number; /** seconds until it goes off */ pavio: number; peso: number; quica: number; atrito: number; /** goes off when it touches people and vehicles, or anything at all */ toca: '' | 'alvo' | 'tudo'; gira: number }
const DEF: Record<Voo, Def> = {
  granada: { prop: 'w_granada', escala: 1, pavio: 3, peso: 9.8, quica: 0.3, atrito: 0.36, toca: '', gira: 9 }, fumaca: { prop: 'w_fumaca', escala: 1, pavio: 1.5, peso: 9.8, quica: 0.28, atrito: 0.34, toca: '', gira: 8 }, bombinha: { prop: 'w_bombinha', escala: 1, pavio: 1.2, peso: 9.8, quica: 0.12, atrito: 0.25, toca: '', gira: 7 },
  jaca: { prop: 'w_granada', escala: 1.25, pavio: 2.2, peso: 9.8, quica: 0.4, atrito: 0.7, toca: 'alvo', gira: 14 }, rojao: { prop: 'w_rojao', escala: 0.42, pavio: 4.2, peso: 0.7, quica: 0, atrito: 0, toca: 'tudo', gira: 3 }, chinelo: { prop: 'w_chinelo', escala: 1, pavio: 9, peso: 1.6, quica: 0, atrito: 0, toca: 'tudo', gira: 22 },
};
interface Bomba { k: Voo; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; by: Person | null; prop: number; a: number; eixo: Vector3; parada: boolean; toques: number; volta: boolean; estalos: number; rastro: number }
interface Nuvem { x: number; y: number; z: number; r: number; t: number; dur: number; e: number }
export interface Caida { k: Gun; n: number; x: number; y: number; z: number; prop: number; t: number; m: Matrix4 }
const M = new Matrix4(), Q = new Quaternion(), P = new Vector3(), S = new Vector3(), R = new Vector3(), O: Vec = { x: 0, y: 0, z: 0 }, T = (a: string, b: string, c: string): Txt => [a, b, c];
const FESTA = [[9, 1.6, 0.9], [9, 6.2, 0.9], [1, 7.5, 1.6], [1.2, 3.4, 10], [9, 2.2, 7], [8, 8, 8]];

export class Arsenal {
  g: Game; voando: Bomba[] = []; nuvens: Nuvem[] = []; chao: Caida[] = [];
  constructor(g: Game) { this.g = g; }

  /** Lets something fly from a point with a velocity. */
  solta(k: Voo, by: Person | null, x: number, y: number, z: number, vx: number, vy: number, vz: number): Bomba {
    const g = this.g, D = DEF[k], G = GUNS[k === 'jaca' ? 'granada' : k], c = by?.pinta, b: Bomba = { k, x, y, z, vx, vy, vz, t: 0, by, prop: g.props.alloc(D.prop, c && c.c1 >= 0 && k !== 'jaca' ? c.c1 : G.c1, c && c.c2 >= 0 && k !== 'jaca' ? c.c2 : G.c2, 120), a: 0, eixo: new Vector3(g.rnd() - 0.5, g.rnd() - 0.5, g.rnd() - 0.5).normalize(), parada: false, toques: 0, volta: false, estalos: 0, rastro: 0 }; if (k === 'rojao') b.eixo.set(0, 0, 1); this.voando.push(b); return b;
  }
  /** Speed of a throw that comes down where somebody looks, as far as an arm can throw. */
  impulso(k: Arremesso, a: Vec, to: Vec, o: Vec): Vec { const dx = to.x - a.x, dy = to.y - a.y, dz = to.z - a.z, d = Math.hypot(dx, dz) || 0.01; if (k === 'chinelo') { const l = Math.hypot(dx, dy, dz) || 1; o.x = (dx / l) * 19; o.y = (dy / l) * 19 + 0.4; o.z = (dz / l) * 19; return o; } const q = Math.min(1, (k === 'bombinha' ? 20 : 27) / d), T = clamp(0.34 + d * q * 0.044, 0.4, 1.55); o.x = (dx * q) / T; o.z = (dz * q) / T; o.y = (dy * q) / T + 0.5 * DEF[k].peso * T; const v = Math.hypot(o.x, o.y, o.z), m = 21; if (v > m) { o.x *= m / v; o.y *= m / v; o.z *= m / v; } return o; }
  private mao(by: Person): Vec { const o = by.chest(O), s = Math.sin(by.yaw), c = Math.cos(by.yaw); return { x: o.x + s * 0.32 - c * 0.24, y: o.y + 0.42, z: o.z + c * 0.32 + s * 0.24 }; }
  /** The arm lets go. */
  lanca(by: Person, k: Arremesso, to: Vec): Bomba { const h = this.mao(by); this.impulso(k, h, to, O); this.g.audio?.at('arremesso', h.x, h.y, h.z, 0.55, k === 'chinelo' ? 1.25 : 1, 30); return this.solta(k, by, h.x, h.y, h.z, O.x, O.y, O.z); }
  /** The dotted path a throw is going to take, with a ring where it comes down. */
  previa(by: Person, k: Arremesso, to: Vec) {
    const g = this.g, a = this.mao(by); let { x, y, z } = a; this.impulso(k, a, to, O); let vx = O.x, vy = O.y, vz = O.z; const h = 0.045; for (let i = 0; i < 60; i++) { vy -= DEF[k].peso * h; const l = Math.hypot(vx, vy, vz), q = g.phys.ray(x, y, z, vx / l, vy / l, vz / l, l * h + 0.05); if (q) { for (let j = 0; j < 12; j++) { const e = j * 0.5236 + g.time * 1.5; g.fx.glow(q.x + Math.cos(e) * 0.55, q.y + 0.06, q.z + Math.sin(e) * 0.55, 0.11, 5, 2, 0.6, 0.8); } return; } x += vx * h; y += vy * h; z += vz * h; if (i % 2) g.fx.glow(x, y, z, 0.075, 4, 3.6, 3, 0.75 * (1 - i / 70)); }
  }
  /** Whether smoke hides one point from another. */
  encobre(a: Vec, b: Vec): boolean { for (const n of this.nuvens) { if (n.e < 0.35) continue; const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l2 = dx * dx + dy * dy + dz * dz || 1, u = clamp(((n.x - a.x) * dx + (n.y + 1 - a.y) * dy + (n.z - a.z) * dz) / l2, 0, 1), r = n.r * n.e * 0.86; if ((a.x + dx * u - n.x) ** 2 + ((a.y + dy * u - n.y - 1) * 0.8) ** 2 + (a.z + dz * u - n.z) ** 2 < r * r) return true; } return false; }

  tick(dt: number) {
    for (let i = this.voando.length - 1; i >= 0; i--) if (this.voa(this.voando[i], dt)) { const b = this.voando[i]; this.g.props.free(b.prop); this.voando.splice(i, 1); }
    this.fumaca(dt); this.pega(dt); this.lanterna();
  }
  /** The torch: from the hand when it is held, from the shoulder strap when the hands are full. */
  private lanterna() { const g = this.g, p = g.player; if (!p?.luz || p.me.down || p.me.hidden || p.auto || p.walker.mode === 'agua') return; const m = p.me, d = g.cam.dir, solo = m.an.hold === 'lanterna', o = solo ? m.muzzle(O, 0.16) : m.chest(O), dentro = Math.max(0.35, g.env.night); if (solo) { const q = g.cam.yaw - m.yaw; m.an.aim[0] = Math.sin(q) * Math.cos(g.cam.pitch); m.an.aim[1] = clamp(d.y, -0.7, 0.7); m.an.aim[2] = Math.max(0.25, Math.cos(q) * Math.cos(g.cam.pitch)); } g.fx.spot(o.x, o.y, o.z, d.x, clamp(d.y, -0.7, 0.7), d.z, 34, 0.9, 15 * dentro, 13.5 * dentro, 10.5 * dentro, 5); g.fx.glow(o.x + d.x * 0.03, o.y, o.z + d.z * 0.03, 0.2, 7, 6.4, 5, 0.8); }
  /** Moves one flying thing. True when it is over. */
  private voa(b: Bomba, dt: number): boolean {
    const g = this.g, D = DEF[b.k]; b.t += dt; if (b.k === 'chinelo') return this.chinelo(b, dt);
    if (b.k === 'rojao') { const v = Math.hypot(b.vx, b.vy, b.vz), q = Math.min(88, v + 95 * dt) / v, w = Math.sin(b.t * 31) * 0.35 * dt; b.vx = b.vx * q + w * b.vz; b.vz = b.vz * q - w * b.vx; b.vy *= q; g.fx.light(b.x, b.y, b.z, 16, 26, 14, 5, 2); g.fx.glow(b.x, b.y, b.z, 1.1, 9, 5, 1.6, 1); if ((b.rastro += dt) > 0.012) { b.rastro = 0; g.fx.smoke.add({ x: b.x, y: b.y, z: b.z, vy: 0.4, life: 1.7, s0: 0.16, s1: 0.95, r: 0.86, g: 0.84, b: 0.86, a: 0.4, wind: 0.5 }); const c = g.pick(FESTA); g.fx.spark.add({ x: b.x, y: b.y, z: b.z, vx: (g.rnd() - 0.5) * 3 - b.vx * 0.08, vy: (g.rnd() - 0.5) * 3, vz: (g.rnd() - 0.5) * 3 - b.vz * 0.08, life: 0.5, s0: 0.05, s1: 0.01, r: c[0], g: c[1], b: c[2], a: 1, grav: 5 }); } }
    if (D.toca && b.t > 0.09) for (const p of g.people) { /* passing close is close enough */ if (p === b.by || p.gone || p.dead || p.hidden) continue; const c = p.chest(O); if (Math.hypot(c.x - b.x, c.y - b.y, c.z - b.z) < 1.25) return this.estoura(b); }
    if (!b.parada) {
      b.vy -= D.peso * dt; const l = Math.hypot(b.vx, b.vy, b.vz) || 1e-4, d = l * dt, h = g.combat.cast(b.x, b.y, b.z, b.vx / l, b.vy / l, b.vz / l, d + 0.05, b.by, b.t < 0.4 ? b.by?.auto ?? null : null);
      if (h.kind !== 'nada') { if (D.toca === 'tudo' || (D.toca === 'alvo' && h.kind !== 'mundo')) { b.x = h.x + h.nx * 0.12; b.y = h.y + h.ny * 0.12; b.z = h.z + h.nz * 0.12; return this.estoura(b); }
        const vn = b.vx * h.nx + b.vy * h.ny + b.vz * h.nz, e = D.quica, f = D.atrito; b.x = h.x + h.nx * 0.055; b.y = h.y + h.ny * 0.055; b.z = h.z + h.nz * 0.055; b.vx = (b.vx - vn * h.nx) * f - vn * h.nx * e; b.vy = (b.vy - vn * h.ny) * f - vn * h.ny * e; b.vz = (b.vz - vn * h.nz) * f - vn * h.nz * e; if (-vn > 0.9) g.audio?.at('quica', b.x, b.y, b.z, sat(-vn / 9) * 0.7, b.k === 'bombinha' ? 1.5 : 0.92 + g.rnd() * 0.16, 40); if (b.toques++ > 1 && h.ny > 0.6 && Math.hypot(b.vx, b.vy, b.vz) < 0.8) b.parada = true; if (b.k === 'jaca' && b.toques === 1) b.t = Math.max(b.t, D.pavio - 0.9); if (h.ny > 0.5 && b.y < 0.35 && g.sea.isWater(b.x, b.z)) { g.fx.splash(b.x, 0.05, b.z, 1.6); return true; }
      } else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < g.sea.height(b.x, b.z) - 0.1 && g.sea.isWater(b.x, b.z)) { if (b.k === 'rojao') return this.estoura(b); g.fx.splash(b.x, 0.05, b.z, 1.6); g.audio?.at('mergulho', b.x, 0, b.z, 0.25, 1.6, 40); return true; } }
    }
    if (b.k === 'granada' && b.t > D.pavio - 1.4) { const q = 1 - (D.pavio - b.t) / 1.4; if (Math.sin(b.t * (14 + q * 30)) > 0) g.fx.glow(b.x, b.y + 0.05, b.z, 0.16, 9, 0.6, 0.4, 0.9); }
    this.desenha(b, dt, D); if (b.k === 'bombinha' && b.t > D.pavio) return this.estala(b, dt); return b.t > D.pavio && this.estoura(b);
  }
  private desenha(b: Bomba, dt: number, D: Def) {
    if (!b.parada) b.a += D.gira * dt * (b.toques ? 0.6 : 1); if (b.k === 'rojao') { const l = Math.hypot(b.vx, b.vy, b.vz) || 1; Q.setFromUnitVectors(R.set(0, 0, 1), P.set(b.vx / l, b.vy / l, b.vz / l)); } else if (b.k === 'chinelo') Q.setFromEuler(new Euler(0, b.a, 0.25)); else Q.setFromAxisAngle(b.eixo, b.a); this.g.props.put(b.prop, M.compose(P.set(b.x, b.y, b.z), Q, S.set(D.escala, D.escala, D.escala)));
  }
  private estoura(b: Bomba): boolean {
    const g = this.g; if (b.k === 'fumaca') { this.nuvens.push({ x: b.x, y: b.y, z: b.z, r: 5.2, t: 0, dur: 17, e: 0 }); g.audio?.at('fumaca', b.x, b.y, b.z, 0.8, 1, 60); g.fx.puff(b.x, b.y + 0.2, b.z, 10, 1.6, [0.86, 0.9, 0.9], 0.55, 1.4, 1.8, 3); return true; }
    if (b.k === 'rojao') { g.explosion(b.x, b.y, b.z, 0.8, b.by, null); this.festa(b.x, b.y, b.z); return true; } g.explosion(b.x, b.y, b.z, b.k === 'jaca' ? 0.52 : 0.64, b.by, null); return true;
  }
  /** Coloured stars of a June festival rocket. */
  festa(x: number, y: number, z: number, n = 110) { const g = this.g, f = g.fx, A = g.pick(FESTA), B = g.pick(FESTA), C = g.pick(FESTA); f.flash(x, y + 1, z, 46, A[0] * 9, A[1] * 9, A[2] * 9, 0.7); for (let i = 0; i < n * f.detail; i++) { const a = g.rnd() * 6.283, e = Math.asin(g.rnd() * 1.5 - 0.5), v = 9 + g.rnd() * 10, c = i % 3 ? (i % 3 === 1 ? A : B) : C; f.spark.add({ x, y: y + 0.5, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 3, vz: Math.sin(a) * Math.cos(e) * v, life: 0.9 + g.rnd() * 1.1, s0: 0.1, s1: 0.03, r: c[0], g: c[1], b: c[2], a: 1, drag: 1.5, grav: 4.5, streak: 0.045, fade: 0 }); } for (let i = 1; i < 4; i++) g.combat.after(0.12 + i * 0.16 + g.rnd() * 0.08, () => g.audio?.at('bombinha', x, y + 2, z, 0.9, 0.7 + g.rnd() * 0.5, 200)); }
  /** A string of crackers: one bang after the other, and everybody looks. */
  private estala(b: Bomba, dt: number): boolean {
    const g = this.g; if (!b.estalos) { g.peds?.noise(b.x, b.z, 20, null); for (const f of g.fighters) if (!f.ally && !f.p.dead && Math.hypot(f.p.p.x - b.x, f.p.p.z - b.z) < 48) f.alert(b.x, b.y, b.z); } b.rastro -= dt; if (b.rastro <= 0) { b.rastro = 0.07 + g.rnd() * 0.13; b.estalos++; const x = b.x + (g.rnd() - 0.5) * 0.7, z = b.z + (g.rnd() - 0.5) * 0.7, c = g.pick(FESTA); g.fx.flash(x, b.y + 0.3, z, 7, 16, 9, 4, 0.06); g.fx.sparks(x, b.y + 0.1, z, 7, 4); g.fx.spark.add({ x, y: b.y + 0.15, z, vx: 0, vy: 1, vz: 0, life: 0.12, s0: 0.35, s1: 0.1, r: c[0], g: c[1], b: c[2], a: 1 }); g.fx.puff(x, b.y + 0.1, z, 1, 0.3, [0.8, 0.8, 0.82], 0.4, 0.6, 0.8, 0.5); g.audio?.at('bombinha', x, b.y, z, 0.8, 0.85 + g.rnd() * 0.4, 130); for (const p of g.people) if (!p.gone && !p.down && !p.dead && Math.hypot(p.p.x - x, p.p.y - b.y, p.p.z - z) < 1.3) p.hurt(3, b.by, 'fogo'); } return b.estalos > 12;
  }
  /** The flip-flop flies out, slaps and comes back to the hand. */
  private chinelo(b: Bomba, dt: number): boolean {
    const g = this.g, by = b.by!; if (by.gone || by.down || b.t > 6) return true; if (!b.volta) { b.vy -= 1.6 * dt; const l = Math.hypot(b.vx, b.vy, b.vz), h = g.combat.cast(b.x, b.y, b.z, b.vx / l, b.vy / l, b.vz / l, l * dt + 0.1, by, by.auto); if (h.kind !== 'nada' || b.t > 0.95) { b.volta = true; b.x = h.x; b.y = h.y; b.z = h.z; if (h.kind !== 'nada') g.audio?.at('chinelada', h.x, h.y, h.z, 1, 0.95 + g.rnd() * 0.15, 70); if (h.who) { const dead = h.who.hurt(GUNS.chinelo.dmg, by, 'soco', b.vx / l, b.vz / l); if (!dead && !h.who.down && !h.who.auto) h.who.fall((b.vx / l) * 2.4, 1.2, (b.vz / l) * 2.4, 2, 0.8); if (by === g.player.me) { g.player.hitmark(dead, h.part === 'cabeca'); g.crime('agressao', by); } } else if (h.auto) h.auto.v.damage(4); } else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } }
    else { const c = by.chest(O), dx = c.x - b.x, dy = c.y - 0.1 - b.y, dz = c.z - b.z, l = Math.hypot(dx, dy, dz); if (l < 0.75) { g.audio?.at('pegachinelo', c.x, c.y, c.z, 0.6, 1.1, 20); return true; } const v = Math.min(24, 12 + b.t * 8) * dt; b.x += (dx / l) * v; b.y += (dy / l) * v + Math.sin(Math.min(1, l / 9) * 3) * dt * 1.2; b.z += (dz / l) * v; } this.desenha(b, dt, DEF.chinelo); return false;
  }
  /** Is somebody's flip-flop still in the air? */
  fora(p: Person): boolean { return this.voando.some((b) => b.k === 'chinelo' && b.by === p); }
  private fumaca(dt: number) {
    const g = this.g; for (let i = this.nuvens.length - 1; i >= 0; i--) { const n = this.nuvens[i]; n.t += dt; n.e = Math.min(sat(n.t / 1.6), sat((n.dur - n.t) / 3.5)); if (n.t > n.dur) { this.nuvens.splice(i, 1); continue; } const k = n.t < n.dur - 3 ? 17 : 5; let m = k * dt * g.fx.detail; while (m > 0) { if (g.rnd() < m) { const a = g.rnd() * 6.283, r = Math.sqrt(g.rnd()) * n.r * n.e * 0.8; g.fx.smoke.add({ x: n.x + Math.cos(a) * r, y: n.y + 0.3 + g.rnd() * 1.4, z: n.z + Math.sin(a) * r, vx: Math.cos(a) * 0.25, vy: 0.16 + g.rnd() * 0.2, vz: Math.sin(a) * 0.25, life: 3 + g.rnd() * 1.4, s0: 1.5, s1: 3.4, r: 0.82, g: 0.86, b: 0.87, a: 0.52, drag: 0.4, wind: 0.12, fade: 0.25 }); } m -= 1; } }
  }

  // ---- weapons on the ground
  /** Somebody who falls lets go of the weapon. */
  cai(p: Person) { const g = this.g, k = p.leva; if (!k || GUNS[k].modo === 'soco' || p === g.player?.me) return; p.leva = ''; const c = p.chest(O), a = g.rnd() * 6.283; this.larga(k, Math.max(1, Math.round(GUNS[k].mag * (0.7 + g.rnd() * 0.8))), c.x + Math.cos(a) * 0.7, c.y, c.z + Math.sin(a) * 0.7, a); }
  larga(k: Gun, n: number, x: number, y: number, z: number, yaw = 0): Caida | null {
    const g = this.g; if (this.chao.length > 11) this.some(this.chao[0]); const f = g.phys.floor(x, z, y + 0.4), G = GUNS[k]; if (g.sea.isWater(x, z) && f < 0.1) return null; Q.setFromEuler(new Euler(0, yaw, Math.PI / 2, 'YXZ')); const d: Caida = { k, n, x, y: f, z, prop: g.props.alloc(G.prop, G.c1, G.c2, 70), t: 0, m: new Matrix4().compose(P.set(x, f + 0.045, z), Q, S.set(1, 1, 1)).clone() }; g.props.put(d.prop, d.m); this.chao.push(d); g.audio?.at('quica', x, f, z, 0.5, 0.75, 35); return d;
  }
  private some(d: Caida) { this.g.props.free(d.prop); const i = this.chao.indexOf(d); if (i >= 0) this.chao.splice(i, 1); }
  private perto: Caida | null = null;
  private pega(dt: number) {
    const g = this.g, p = g.player; this.perto = null; if (!p) return; let bd = 1.5; for (let i = this.chao.length - 1; i >= 0; i--) { const d = this.chao[i]; d.t += dt; const l = Math.hypot(d.x - p.x, d.z - p.z), dy = Math.abs(d.y - p.y); if (d.t > 150 || l > 160) { this.some(d); continue; } if (l < 28) { const k = 0.5 + 0.5 * Math.sin(g.time * 3 + d.x); g.fx.glow(d.x, d.y + 0.1, d.z, 0.16 + k * 0.1, 3, 2.6, 1.6, 0.25 + k * 0.3); } if (p.auto || p.me.down || p.me.dead || dy > 1.6) continue; if (l < 1.25 && p.guns.has(d.k)) { const o = p.guns.get(d.k)!, G = GUNS[d.k]; if (!G.mag) { if (d.t > 1) this.some(d); continue; } if (o.ammo >= G.max) continue; o.ammo = Math.min(G.max, o.ammo + d.n); g.audio?.ui('arma'); g.hud?.toast(G.name, fmt(T('+{n} munições', '+{n} rounds', '+{n} balas'), { n: d.n }), 'arma'); g.hud?.weapon(); this.some(d); } else if (l < bd) { bd = l; this.perto = d; } }
  }
  /** What the action button offers next to a weapon on the ground. */
  offer(): { name: Txt; use: () => void; alt: null } | null { const d = this.perto; if (!d) return null; const G = GUNS[d.k]; return { alt: null, name: fmt(T('Pegar: {n}', 'Pick up: {n}', 'Coger: {n}'), { n: G.name }), use: () => { const p = this.g.player; p.me.an.play('pega'); p.give(d.k, d.n); this.some(d); this.g.hud?.toast(G.name, G.desc, 'arma'); this.g.combat.after(0.5, () => p.pick(d.k)); } }; }
  clear() { for (const b of this.voando) this.g.props.free(b.prop); this.voando = []; this.nuvens = []; while (this.chao.length) this.some(this.chao[0]); }
}

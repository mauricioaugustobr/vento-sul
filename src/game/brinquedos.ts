// The rides of an amusement park: a roller coaster that runs on its own weight and a great wheel that never stops.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { clamp, hypot } from '../core/math.ts';
import { fmt, money, type Txt } from '../core/i18n.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Assento } from '../actors/motion.ts';
import type { Person } from '../actors/person.ts';
import type { Game } from './game.ts';
import { pay } from './shops.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** The way of a coaster, one point (x, y, z and the turn of the train) every `passo` metres: tools/blender/montanha.py writes it and builds the rails along it. */
export interface Pista { passo: number; /** where the nose stands at the station, where the chain takes hold and lets go, where the brakes begin */ estacao: number; corrente: number[]; freio: number; p: number[][] }
export interface Montanha { tipo: 'montanha'; x: number; y: number; z: number; pista: Pista; /** the first carriage and the others */ carros: [string, string]; vagoes: number; sai: string; preco: number; nome: Txt }
export interface Roda { tipo: 'roda'; /** the hub */ x: number; y: number; z: number; /** the way the gondolas look */ r: number; R: number; n: number; /** metres a second along the rim */ v: number; aro: string; gondola: string; sai: string; preco: number; nome: Txt }
export interface Toboga { tipo: 'toboga'; x: number; y: number; z: number; /** the lowest line of the flume, from the top of the tower to the water */ pista: { passo: number; p: number[][] }; /** where one buys the ride and climbs, and where one comes out */ sai: string; cai: string; preco: number; nome: Txt; /** down a dune on a board, with sand instead of spray; its model */ areia?: string; /** hanging from a strap under a rope */ corda?: boolean; /** what is said at the start */ avisa?: [Txt, Txt] }
export type Brinquedo = Montanha | Roda | Toboga;
interface Passageiro { p: Person; k: number; i: number; lado: number }
const M = new Matrix4(), UM = new Vector3(1, 1, 1), A = new Vector3(), B = new Vector3(), qa = new Quaternion(), qb = new Quaternion(), Z = new Vector3(0, 0, 1), Y = new Vector3(0, 1, 0);
/** A hard seat with a bar over the knees; the bench of a gondola. */
const DURO: Assento = { y: 0.475, z: 0.01, tras: 0.06 }, CARRO = 2.9, GIRO = 9.8;

/** What both rides share: somebody pays, sits down, is carried along and set down again. */
abstract class Passeio {
  g: Game; h: number[] = []; gente: Passageiro[] = []; vou: { k: number; i: number; t: number } | null = null; protected saindo = false;
  constructor(g: Game) { this.g = g; }
  abstract get sai(): string; abstract get preco(): number; abstract assento(k: number, i: number, lado: number, p: Vector3, q: Quaternion): void; abstract livre(): { k: number; i: number }; abstract avisa(): [Txt, Txt]; abstract tomba: boolean;
  /** where one is set down again */ get chega() { return this.sai; }
  protected pode(d: number): boolean { const g = this.g, P = g.player, S = g.lay.spots[this.sai]; return !(this.vou || this.saindo || P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run || g.police?.level) && !!S && hypot(P.x - S.x, P.z - S.z) < d && Math.abs(P.y - S.y) < 2.5; }
  protected poe(p: Person, k: number, i: number, lado: number) { this.assento(k, i, lado, A, qa); p.p.x = A.x; p.p.y = A.y; p.p.z = A.z; p.andar = A.y; p.an.loop = 'sentado'; p.an.assento = DURO; if (this.tomba) (p.giro ??= { x: 0, y: 0, z: 0, w: 1 }, p.giro.x = qa.x, p.giro.y = qa.y, p.giro.z = qa.z, p.giro.w = qa.w); else { B.copy(Z).applyQuaternion(qa); p.yaw = Math.atan2(B.x, B.z); } }
  protected solta(p: Person) { p.an.loop = ''; p.an.assento = null; p.giro = null; }
  sobe(gratis = false) {
    const g = this.g, P = g.player; if (!gratis && !pay(g, this.preco)) return; g.hud?.fade(1, 0.35); P.locked = true; g.combat.after(0.45, () => {
      const q = this.livre(); for (const o of this.gente.filter((e) => e.k === q.k && e.i === q.i)) g.dismiss(o.p); this.gente = this.gente.filter((e) => e.k !== q.k || e.i !== q.i); this.vou = { ...q, t: 0 }; P.me.an.crouch = 0; P.walker.enable(false); P.walker.mode = 'preso'; if (g.par) { g.par.solta(); g.par.stay = true; } this.leva(); this.comeca(); g.hud?.fade(0, 0.6); g.hud?.toast(...this.avisa(), 'lugar');
    });
  }
  desce() {
    const g = this.g, P = g.player; if (!this.vou || this.saindo) return; this.saindo = true; g.hud?.fade(1, 0.3); g.combat.after(0.4, () => { const S = g.lay.spots[this.chega]; this.fim(); P.warp(S.x, g.phys.floor(S.x, S.z, S.y + 1.7) + 0.04, S.z, S.r); if (g.par) { g.par.stay = false; g.par.join(); } g.cam.snap(S.r); g.hud?.fade(0, 0.6); });
  }
  protected comeca() { /* where the picture starts */ }
  private fim() { const g = this.g; this.vou = null; this.saindo = false; g.cam.montado = null; g.player.locked = false; this.solta(g.player.me); if (g.par) this.solta(g.par.p); }
  protected leva() {
    const g = this.g, P = g.player, w = this.vou!, W = P.walker; if (P.me.down) { this.fim(); return; } this.poe(P.me, w.k, w.i, -1); Object.assign(W.p, { x: P.me.p.x, y: P.me.p.y, z: P.me.p.z }); Object.assign(W.p0, W.p); W.yaw = P.me.yaw; W.mode = 'preso'; const q = g.par?.p; if (q && !q.gone && !q.down) this.poe(q, w.k, w.i, 1);
  }
  protected lota(perto: number, vagas: [number, number, number][]) {
    const g = this.g; if (perto > 210 || (g.dir?.quiet && !this.vou)) { for (const q of this.gente) g.dismiss(q.p); this.gente.length = 0; return; }
    if (!this.gente.length && perto < 170 && g.crowd.left > 16) for (const [k, i, l] of vagas) { if (this.vou?.k === k && this.vou.i === i) continue; const id = someone('praia', g.rnd), S = g.lay.spots[this.sai]; this.gente.push({ p: g.person(id, S.x, S.y, S.z, 0, outfit(id, g.rnd), 'civil'), k, i, lado: l }); }
    this.gente = this.gente.filter((q) => { if (q.p.gone) return false; if (!q.p.down) this.poe(q.p, q.k, q.i, q.lado); return true; });
  }
  protected veste(on: boolean, nomes: () => string[], max: number) { const g = this.g; if (on === !!this.h.length) return; if (on) for (const n of nomes()) this.h.push(g.props.alloc(n, 0xffffff, 0xffffff, max)); else { for (const i of this.h) g.props.free(i); this.h.length = 0; } }
}

export class MontanhaRussa extends Passeio {
  L: Montanha; s: number; v = 0; fase: 'parada' | 'anda' = 'parada'; t = 9; tomba = true; /** most speed of this ride, km/h */ maxima = 0; private clac = 0; private gritou = 0; /** where this round began */ private partiu = 0;
  constructor(g: Game, L: Montanha) { super(g); this.L = L; this.s = L.pista.estacao; }
  get sai() { return this.L.sai; } get preco() { return this.L.preco; } get volta() { return this.L.pista.p.length * this.L.pista.passo; }
  avisa(): [Txt, Txt] { return [T('Montanha-russa', 'Roller coaster', 'Montaña rusa'), T('Mãos para cima! Olhe em volta com o mouse.', 'Hands up! Look around with the mouse.', '¡Manos arriba! Mira alrededor con el ratón.')]; }
  /** Point of the way and the turn of the train there. */
  em(s: number, p: Vector3, q: Quaternion) { const W = this.L.pista, n = W.p.length, u = (((s / W.passo) % n) + n) % n, i = Math.floor(u) % n, a = W.p[i], b = W.p[(i + 1) % n], t = u - Math.floor(u); p.set(this.L.x + a[0] + (b[0] - a[0]) * t, this.L.y + a[1] + (b[1] - a[1]) * t, this.L.z + a[2] + (b[2] - a[2]) * t); q.set(a[3], a[4], a[5], a[6]); qb.set(b[3], b[4], b[5], b[6]); q.slerp(qb, t); }
  private carro(k: number, p: Vector3, q: Quaternion) { this.em(this.s - 1.4 - CARRO * k, p, q); }
  assento(k: number, i: number, lado: number, p: Vector3, q: Quaternion) { this.carro(k, p, q); p.add(B.set(lado * 0.37, 0.2, i ? -0.62 : 0.52).applyQuaternion(q)); }
  livre() { return { k: 0, i: 0 }; }
  offer(): { name: Txt; use: () => void; alt: null } | null { return this.fase === 'parada' && this.t > 1 && this.pode(5.5) ? { name: fmt(this.L.nome, { n: money(this.L.preco) }), use: () => this.sobe(), alt: null } : null; }
  update(dt: number) {
    const g = this.g, W = this.L.pista, c = g.cam.pos, longe = hypot(c.x - this.L.x, c.z - this.L.z), n = this.volta; if (longe > 900 && !this.vou) { this.veste(false, () => [], 0); this.lota(1e9, []); return; }
    if (this.fase === 'parada') { this.v = 0; if (this.vou) this.vou.t += dt; if ((this.t -= dt) <= 0 && !(this.vou && this.vou.t < 2)) { this.fase = 'anda'; this.partiu = this.s; this.maxima = 0; this.gritou = 0; g.audio?.at('trava', this.L.x + W.p[0][0], this.L.y + 2, this.L.z + W.p[0][2], 0.9, 0.6, 90); } } else {
      // it is pulled out of the station and up the chain; from there on only its weight runs it, until the brakes
      let puxa = 0; for (let k = 0; k < this.L.vagoes; k++) { this.carro(k, A, qa); puxa += B.copy(Z).applyQuaternion(qa).y / this.L.vagoes; } const q = ((this.s % n) + n) % n, falta = (((W.estacao - this.s) % n) + n) % n, sai = q >= W.estacao - 1 && q < W.corrente[0], sobe = q >= W.corrente[0] && q < W.corrente[1] + 3;
      if (sai) this.v += clamp(6 - this.v, -2 * dt, 1.8 * dt); else if (sobe && this.v < 5) this.v = Math.min(5, this.v + 1.5 * dt); else this.v = Math.max(3, this.v + (-GIRO * puxa - 0.0016 * this.v * this.v - 0.1) * dt);
      const volta = this.s - this.partiu > n / 2; if (volta && (q > W.freio || falta < 14)) this.v = Math.min(this.v, Math.max(0.7, Math.sqrt(2 * 2.6 * Math.max(0, falta - 0.2)))); this.s += this.v * dt; this.maxima = Math.max(this.maxima, this.v * 3.6);
      this.carro(0, A, qa); if (sobe && (this.clac -= dt * this.v) < 0) { this.clac = 1.1; g.audio?.at('trava', A.x, A.y, A.z, 0.5, 1.5, 120); } if (!sobe && this.v > 14 && B.copy(Z).applyQuaternion(qa).y < -0.5 && this.s - this.gritou > 70) { this.gritou = this.s; for (const e of [...this.gente.slice(0, 3).map((o) => o.p), ...(this.vou && g.par ? [g.par.p] : [])]) g.audio?.voice(e, 'grito'); }
      const f1 = (((W.estacao - this.s) % n) + n) % n; if (volta && falta < 6 && (f1 > falta || f1 < 0.05)) { this.s = W.estacao; this.v = 0; this.fase = 'parada'; this.t = this.vou ? 30 : 15; if (this.vou) { g.hud?.toast(T('Que passeio!', 'What a ride!', '¡Qué viaje!'), fmt(T('Velocidade máxima: {n} km/h', 'Top speed: {n} km/h', 'Velocidad máxima: {n} km/h'), { n: String(Math.round(this.maxima)) }), 'lugar'); g.combat.after(1.2, () => this.desce()); } }
    }
    this.veste(longe < 900, () => Array.from({ length: this.L.vagoes }, (_, k) => this.L.carros[k ? 1 : 0]), 900); this.h.forEach((h, k) => { this.carro(k, A, qa); g.props.put(h, M.compose(A, qa, UM)); });
    this.lota(hypot(g.player.x - this.L.x, g.player.z - this.L.z), [[0, 1, -1], [0, 1, 1], [1, 0, -1], [1, 0, 1], [1, 1, 1], [2, 0, -1], [2, 1, -1], [2, 1, 1], [3, 0, 1]].filter(([k]) => k < this.L.vagoes) as [number, number, number][]);
    if (this.vou) { this.leva(); if (this.vou && !this.saindo) this.filma(); }
  }
  /** The picture runs along the rails behind the train, so that it dives and turns over with it. */
  private filma() { const m = (this.g.cam.montado ??= { p: new Vector3(), d: new Vector3(0, 0, 1), u: new Vector3(0, 1, 0), fov: 72 }); this.em(this.s - 6.4, A, qa); m.p.copy(A).add(B.set(0, 3.0, 0).applyQuaternion(qa)); m.u.copy(Y).applyQuaternion(qa); this.em(this.s + 4.5, A, qa); A.add(B.set(0, 1.1, 0).applyQuaternion(qa)); m.d.copy(A).sub(m.p).normalize(); m.fov = 70 + clamp(this.v - 8, 0, 18) * 0.7; }
}

export class RodaGigante extends Passeio {
  L: Roda; a = 0; tomba = false;
  constructor(g: Game, L: Roda) { super(g); this.L = L; }
  get sai() { return this.L.sai; } get preco() { return this.L.preco; }
  avisa(): [Txt, Txt] { return [T('Roda-gigante', 'Great wheel', 'Noria gigante'), T('Uma volta inteira, sem pressa.', 'One whole turn, no hurry.', 'Una vuelta entera, sin prisa.')]; }
  /** The picture starts in front of the two, with everything that lies behind the wheel rising at their backs. */
  protected comeca() { this.g.cam.snap(this.L.r + Math.PI + 0.35); }
  /** Angle of a gondola, 0 at the bottom. */
  private fi(k: number) { return this.a + (k * Math.PI * 2) / this.L.n; }
  private lugar(k: number, p: Vector3) { const L = this.L, f = this.fi(k), s = Math.sin(f) * L.R; p.set(L.x + Math.cos(L.r) * s, L.y - Math.cos(f) * L.R, L.z - Math.sin(L.r) * s); }
  assento(k: number, _i: number, lado: number, p: Vector3, q: Quaternion) { this.lugar(k, p); q.setFromAxisAngle(Y, this.L.r); p.add(B.set(lado * 0.46, -2.34, -0.5).applyQuaternion(q)); }
  livre() { let k = 0, m = 1e9; for (let i = 0; i < this.L.n; i++) { const f = Math.abs(((this.fi(i) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); if (f < m) { m = f; k = i; } } return { k, i: 0 }; }
  offer(): { name: Txt; use: () => void; alt: null } | null { return this.pode(5) ? { name: fmt(this.L.nome, { n: money(this.L.preco) }), use: () => this.sobe(), alt: null } : null; }
  update(dt: number) {
    const g = this.g, L = this.L, c = g.cam.pos, longe = hypot(c.x - L.x, c.z - L.z), w = (L.v / L.R) * dt; this.a = (this.a + w) % (Math.PI * 2); this.veste(longe < 1600 || !!this.vou, () => [L.aro, ...Array.from({ length: L.n }, () => L.gondola)], 1600);
    if (this.h.length) { M.compose(A.set(L.x, L.y, L.z), qa.setFromAxisAngle(Y, L.r).multiply(qb.setFromAxisAngle(Z, this.a)), UM); g.props.put(this.h[0], M); qa.setFromAxisAngle(Y, L.r); for (let k = 0; k < L.n; k++) { this.lugar(k, A); g.props.put(this.h[k + 1], M.compose(A, qa, UM)); } }
    this.lota(hypot(g.player.x - L.x, g.player.z - L.z), [[1, 0, -1], [1, 0, 1], [3, 0, -1], [6, 0, -1], [6, 0, 1], [9, 0, 1]].filter(([k]) => k < L.n) as [number, number, number][]); const v = this.vou; if (v) { v.t += w; this.leva(); if (this.vou && v.t > Math.PI * 2 - 0.12) this.desce(); }
  }
}

/** Down the flume, sitting in the water: whoever is heavier or luckier is not faster, everybody arrives with a splash. */
export class Toboagua extends Passeio {
  L: Toboga; s = 0; v = 0; tomba = true; /** the others who slide: how far each has come, how fast, seconds until the next turn */ private fila: { p: Person; s: number; v: number; t: number }[] = []; private pingo = 0;
  constructor(g: Game, L: Toboga) { super(g); this.L = L; }
  get sai() { return this.L.sai; } get chega() { return this.L.cai; } get preco() { return this.L.preco; } get fimS() { return (this.L.pista.p.length - 1) * this.L.pista.passo; }
  avisa(): [Txt, Txt] { return this.L.avisa ?? [T('Toboágua', 'Water slide', 'Tobogán'), T('Segura a respiração lá embaixo!', 'Hold your breath at the bottom!', '¡Aguanta la respiración abajo!')]; }
  livre() { this.s = 0; this.v = 1.2; return { k: 0, i: 0 }; }
  private em(s: number, p: Vector3, q: Quaternion) { const W = this.L.pista, u = clamp(s / W.passo, 0, W.p.length - 1.001), i = Math.floor(u), a = W.p[i], b = W.p[i + 1], t = u - i; p.set(this.L.x + a[0] + (b[0] - a[0]) * t, this.L.y + a[1] + (b[1] - a[1]) * t, this.L.z + a[2] + (b[2] - a[2]) * t); q.set(a[3], a[4], a[5], a[6]); qb.set(b[3], b[4], b[5], b[6]); q.slerp(qb, t); }
  assento(k: number, _i: number, lado: number, p: Vector3, q: Quaternion) { this.em(k ? this.fila[k - 1].s : lado > 0 ? this.s - 2.6 : this.s, p, q); if (this.L.corda) { /* hangs straight down, swinging a little */ const y = Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)), b = 0.10 * Math.sin(this.g.time * 3.1 + k); q.set(0, Math.sin(y / 2), 0, Math.cos(y / 2)); q.multiply(qb.set(Math.sin(b / 2), 0, 0, Math.cos(b / 2))); p.y -= 2.15; return; } p.add(B.set(0, this.L.areia ? -0.37 : -0.40, 0).applyQuaternion(q)); }
  offer(): { name: Txt; use: () => void; alt: null } | null { return this.pode(3.5) ? { name: fmt(this.L.nome, { n: money(this.L.preco) }), use: () => this.sobe(), alt: null } : null; }
  private corre(s: number, v: number, dt: number): number { this.em(s, A, qa); const d = B.copy(Z).applyQuaternion(qa).y; return Math.max(1.6, v + (-GIRO * d - 0.28 - 0.011 * v * v) * dt); }
  private respinga(s: number, k: number) { this.em(s, A, qa); const g = this.g; if (this.L.corda && k < 3) return; if (this.L.areia && k < 3) { g.fx.puff(A.x, A.y + 0.1, A.z, 1, 0.5 + k * 0.5, [0.86, 0.76, 0.58], 0.4, 0.7, 0.9, 1.6); return; } g.fx.splash(A.x, A.y + 0.25, A.z, k); }
  /** The boards under those who ride on sand: the player, the other half, the rest. */
  private tabuas: number[] = [];
  private tabua(i: number, on: boolean, k: number, lado: number) { if (!this.L.areia) return; const P = this.g.props; if (!on) { if (this.tabuas[i] !== undefined && this.tabuas[i] >= 0) P.hide(this.tabuas[i]); return; } if (this.tabuas[i] === undefined) this.tabuas[i] = P.alloc(this.L.areia, 0xffffff, 0xffffff, 160); if (this.tabuas[i] < 0) return; this.em(k ? this.fila[k - 1].s : lado > 0 ? this.s - 2.6 : this.s, A, qa); P.put(this.tabuas[i], M.compose(A.add(B.set(0, 0.03, 0)), qa, UM)); }
  update(dt: number) {
    const g = this.g, c = g.cam.pos, longe = hypot(c.x - this.L.x, c.z - this.L.z), F = this.fimS; if (longe > 190 && !this.vou) { for (const q of this.fila) g.dismiss(q.p); this.fila.length = 0; return; }
    if (!this.fila.length && longe < 160 && g.crowd.left > 16 && !g.dir?.quiet) { const S = g.lay.spots[this.sai]; for (let i = 0; i < 3; i++) { const id = someone('praia', g.rnd); this.fila.push({ p: g.person(id, S.x, S.y, S.z, 0, outfit(id, g.rnd), 'civil'), s: 0, v: 1.5, t: i * 7 }); } }
    this.fila = this.fila.filter((q) => !q.p.gone); this.fila.forEach((q, i) => { if (q.t > 0) { q.t -= dt; q.p.show(false); if (q.t <= 0) { q.s = 0; q.v = 1.5; if (this.vou && this.s < 16) q.t = 5; } return; } q.p.show(true); q.v = this.corre(q.s, q.v, dt); q.s += q.v * dt; if (q.s >= F) { this.respinga(F, 5); g.audio?.at('mergulho', A.x, A.y, A.z, 0.6, 1, 80); q.t = 5 + g.rnd() * 9; q.p.show(false); return; } this.poe(q.p, i + 1, 0, 0); }); this.fila.forEach((q, i) => this.tabua(i + 2, q.t <= 0, i + 1, 0));
    const w = this.vou; for (const l of [0, 1]) this.tabua(l, !!w && !this.saindo, 0, l); if (!w || this.saindo) return; w.t += dt; if (w.t > 0.5) { this.v = this.corre(this.s, this.v, dt); this.s += this.v * dt; } if ((this.pingo -= dt) < 0) { this.pingo = 0.09; this.respinga(this.s + 0.5, 0.35 + this.v * 0.06); }
    if (this.s >= F) { this.s = F; this.respinga(F + 1, 7); g.audio?.at('mergulho', A.x, A.y, A.z, 0.9, 0.9, 90); this.leva(); this.desce(); return; } this.leva(); const m = (g.cam.montado ??= { p: new Vector3(), d: new Vector3(0, 0, 1), u: new Vector3(0, 1, 0), fov: 76 }); this.em(this.s - 4.6, A, qa); m.p.copy(A).add(B.set(0, 1.75, 0).applyQuaternion(qa)); m.u.copy(Y).applyQuaternion(qa); this.em(this.s + 2.2, A, qa); A.add(B.set(0, 0.55, 0).applyQuaternion(qa)); m.d.copy(A).sub(m.p).normalize();
  }
}

export class Brinquedos {
  l: (MontanhaRussa | RodaGigante | Toboagua)[];
  constructor(g: Game, L: Brinquedo[]) { this.l = L.map((q) => (q.tipo === 'montanha' ? new MontanhaRussa(g, q) : q.tipo === 'roda' ? new RodaGigante(g, q) : new Toboagua(g, q))); }
  get vou() { return this.l.some((q) => !!q.vou); }
  /** Wind in the ears, 0 to 1. */
  get vento() { for (const q of this.l) if (q.vou && !(q instanceof RodaGigante)) return clamp(q.v / 26, 0, 1); return 0; }
  offer() { for (const q of this.l) { const o = q.offer(); if (o) return o; } return null; }
  update(dt: number) { for (const q of this.l) q.update(dt); }
}

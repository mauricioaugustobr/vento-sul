// The steam train: engine, tender and three open carriages between two stops. It runs by itself, whistles, smokes, and takes passengers along.
import { clamp, hypot, lerp, type V2 } from '../core/math.ts';
import { money, fmt, type Txt } from '../core/i18n.ts';
import type RAPIER_ from '@dimforge/rapier3d-compat';
import RAPIER from '@dimforge/rapier3d-compat';
import { yawQ } from '../physics/world.ts';
import { PREFABS } from '../world/layout.ts';
import type { Assento } from '../actors/motion.ts';
import type { Person } from '../actors/person.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Game } from './game.ts';
import { pay } from './shops.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export interface Linha { /** the way of the engine, first stop first */ p: V2[]; y: number; /** where the nose of the engine stands at each stop, metres along the line */ paradas: [number, number]; nomes: [Txt, Txt]; /** where passengers get off at each stop */ sai: [string, string]; preco: number; /** another engine and other carriages than the steam train: names of their models, and what the button says */ carros?: [string, string]; nome?: Txt; /** how many carriages (3), and how far behind the nose of the engine the first one begins (13.3) */ vagoes?: number; engate?: number; /** a boat: its way is a ring that ends where it begins, it always goes forward, and the engine has no name */ barco?: boolean; /** a bus on its own lane: a ring as well */ onibus?: boolean; /** rows of benches, when there are fewer than six */ bancos?: number; /** what the button for getting off says */ desce?: Txt; /** another speed than that of the trains, m/s, and chaff flying out behind: a machine at work in a field */ v?: number; palha?: boolean }
interface Carro { n: string; off: number; h: number; b: RAPIER_.RigidBody; x: number; y: number; z: number; yaw: number }
const V = 8.6, BANCOS = 6, PASSO = 10.9;
/** Wooden benches with a straight back. */
const BANCO: Assento = { y: 0.475, z: 0.01, tras: 0.06 };
export class Trem {
  g: Game; s: number; v = 0; alvo = 0; fase: 'parado' | 'anda' = 'parado'; t = 14; carros: Carro[] = []; private c: number[] = [0]; private L: Linha; private chuf = 0; /** steam, or the hum of a diesel */ private vapor = true; private gente: { p: Person; k: number; i: number; lado: number }[] = []; /** seat of the player: carriage, bench, side */ vou: { k: number; i: number; lado: number; desce: boolean } | null = null; private vivo = false; /** drops of the falls on whoever rides below them */ private molhou = 0; private fumo = 0; /** the story brings somebody along, in a hurry */ amigo: Person | null = null; pressa = 1;
  constructor(g: Game, L: Linha) {
    this.g = g; this.L = L; for (let i = 0; i + 1 < L.p.length; i++) this.c.push(this.c[i] + hypot(L.p[i + 1][0] - L.p[i][0], L.p[i + 1][1] - L.p[i][1])); this.s = L.paradas[0];
    const [loco, vag] = L.carros ?? ['maria_f', 'vagao']; this.vapor = loco === 'maria_f'; const m0 = L.engate ?? 13.3; [loco, ...Array.from({ length: L.vagoes ?? 3 }, () => vag)].forEach((n, k) => { const b = g.phys.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0)), m = n ? PREFABS[n] : null; if (m?.col?.length) g.phys.bloco(m.col.map((q) => [...q]), b); this.carros.push({ n, off: k ? m0 + PASSO * (k - 1) + PASSO / 2 : 6.9, h: -1, b, x: 0, y: 0, z: 0, yaw: 0 }); }); this.poe(0);
  }
  /** Point and heading of the line, `s` metres from its beginning. */
  em(s: number): [number, number, number] { const c = this.c, P = this.L.p, l = c[c.length - 1]; if (this.anel) s = ((s % l) + l) % l; let i = 0; while (i < P.length - 2 && c[i + 1] < s) i++; const t = (s - c[i]) / (c[i + 1] - c[i]), a = P[i], b = P[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1])]; }
  private poe(_dt: number) { for (const q of this.carros) { const e = q.off < 7 ? 4 : 3.3, A = this.em(this.s - q.off + e), B = this.em(this.s - q.off - e); q.x = (A[0] + B[0]) / 2; q.z = (A[1] + B[1]) / 2; q.y = this.L.y + 0.28; q.yaw = Math.atan2(A[0] - B[0], A[1] - B[1]); q.b.setNextKinematicTranslation({ x: q.x, y: q.y, z: q.z }); q.b.setNextKinematicRotation(yawQ(q.yaw)); } }
  /** Seat in the world. */
  private banco(k: number, i: number, lado: number) { const q = this.carros[k + 1], a = lado * 0.72, b = 3.85 - i * 1.5 + 0.04, c = Math.cos(q.yaw), s = Math.sin(q.yaw); return { x: q.x + a * c + b * s, y: q.y + 1.11, z: q.z - a * s + b * c, yaw: q.yaw }; }
  get parada() { return this.longe(0) < this.longe(1) ? 0 : 1; }
  /** The way is a ring: it always goes forward. */
  private get anel() { return !!(this.L.barco || this.L.onibus); }
  private longe(k: number) { const d = Math.abs(this.s - this.L.paradas[k]), l = this.c[this.c.length - 1]; return this.anel ? Math.min(d % l, l - (d % l)) : d; }
  /** Way to the next stop: a boat never goes backwards. */
  private falta() { const d = this.L.paradas[this.alvo] - this.s, l = this.c[this.c.length - 1]; if (!this.anel) return d; const e = ((d % l) + l) % l; return e > l - 2 ? e - l : e; }
  /** What the player could do here. */
  offer(): { name: Txt | null; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (this.vou) return this.fase === 'parado' ? { name: this.L.desce ?? T('Descer do trem', 'Get off the train', 'Bajar del tren'), use: () => this.desce(), alt: null } : null;
    if (this.fase !== 'parado' || this.t < 1.5 || P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run || g.police?.level) return null; let d = 9; for (const q of this.carros.slice(1)) d = Math.min(d, Math.max(0, Math.abs((P.x - q.x) * Math.sin(q.yaw) + (P.z - q.z) * Math.cos(q.yaw)) - 4.6) + Math.abs((P.x - q.x) * Math.cos(q.yaw) - (P.z - q.z) * Math.sin(q.yaw))); if (d > (this.L.barco ? 6.6 : 4.2)) return null;
    return { name: fmt(this.L.nome ?? T('Embarcar na maria-fumaça · {n}', 'Board the steam train · {n}', 'Subir al tren de vapor · {n}'), { n: money(this.L.preco) }), use: () => this.sobe(), alt: null };
  }
  /** For the story: waits at a stop until told to go. */
  chama(parada: number) { if (this.vou) return; this.s = this.L.paradas[parada]; this.v = 0; this.fase = 'parado'; this.t = 1e9; this.poe(0); }
  /** Where one boards: beside the first carriage, on the platform. */
  get porta() { const q = this.carros[1], S = this.g.lay.spots[this.L.sai[this.parada]], a = Math.sign((S.x - q.x) * Math.cos(q.yaw) - (S.z - q.z) * Math.sin(q.yaw)) * 2.2; return { x: q.x + a * Math.cos(q.yaw), y: S.y, z: q.z - a * Math.sin(q.yaw) }; }
  embarca(amigo: Person | null = null) { this.amigo = amigo; this.sobe(true); }
  private livre(): { k: number; i: number; lado: number } | null { for (const i of (this.amigo ? [1, 2, 3, 0, 4] : [1, 2, 0, 3, 4, 5]).filter((n) => n < (this.L.bancos ?? BANCOS))) for (let k = 0; k < this.carros.length - 1; k++) if (![-1, 1].some((l) => this.gente.some((q) => q.k === k && (q.i === i || (!!this.amigo && q.i === i + 1)) && q.lado === l))) return { k, i, lado: -1 }; return null; }
  private sobe(gratis = false) {
    const g = this.g, P = g.player, q = this.livre(); if (!q || (!gratis && !pay(g, this.L.preco))) return; g.hud?.fade(1, 0.35); P.locked = true; g.combat.after(0.45, () => { this.vou = { ...q, desce: false }; P.me.an.loop = 'sentado'; P.me.an.assento = BANCO; P.me.an.crouch = 0; P.walker.enable(false); P.walker.mode = 'preso'; if (g.par) { g.par.solta(); g.par.stay = true; g.par.p.an.loop = 'sentado'; g.par.p.an.assento = BANCO; } this.t = Math.min(this.t, 4); g.hud?.fade(0, 0.6); g.hud?.toast(this.L.nomes[this.parada ? 0 : 1], T('Próxima parada', 'Next stop', 'Próxima parada'), 'lugar'); });
  }
  desce() {
    const g = this.g, z = this.amigo; this.amigo = null; this.pressa = 1; if (z) { z.an.assento = null; z.an.loop = ''; } const P = g.player, S = g.lay.spots[this.L.sai[this.parada]]; if (!S) return; g.hud?.fade(1, 0.3); g.combat.after(0.4, () => { this.vou = null; P.me.an.loop = ''; P.me.an.assento = null; P.locked = false; P.warp(S.x, g.phys.floor(S.x, S.z, S.y + 1.7) + 0.04, S.z, S.r); if (g.par) { g.par.stay = false; g.par.p.an.loop = ''; g.par.p.an.assento = null; g.par.join(); } g.hud?.fade(0, 0.6); });
  }
  private parte() { const g = this.g; this.alvo = this.parada ? 0 : 1; this.fase = 'anda'; this.apita(); void g; }
  private apita() { const q = this.carros[0]; if (this.L.barco) { this.g.audio?.at('buzina_n', q.x, q.y + 3, q.z, 0.5, 1.7, 420); return; } if (this.L.onibus) { this.g.audio?.at('buzina', q.x, q.y + 1, q.z, 0.5, 0.8, 160); return; } this.g.audio?.at('trem_apito', q.x, q.y + 4, q.z, 1, 1, 700); if (this.vapor) this.g.fx.puff(q.x + Math.sin(q.yaw) * 1.4, q.y + 3.5, q.z + Math.cos(q.yaw) * 1.4, 9, 0.5, [0.95, 0.95, 0.95], 0.4, 1.4, 1.2, 2.4); }
  update(dt: number) {
    const g = this.g, P = g.player, m = this.carros[0], perto = hypot(P.x - m.x, P.z - m.z);
    if (this.fase === 'parado') { this.v = 0; if ((this.t -= dt) <= 0) this.parte(); } else {
      const d = this.falta(), sg = this.anel ? 1 : Math.sign(d), want = sg * Math.min((this.L.v ?? V) * this.pressa, Math.sqrt(Math.max(0, Math.abs(d) - 0.05) * 2 * 0.42 * this.pressa) + 0.12); this.v += clamp(want - this.v, -0.6 * this.pressa * dt, 0.45 * this.pressa * dt); if (Math.sign(this.v) === sg && Math.abs(this.v) > Math.abs(want)) this.v = want; const s0 = this.s; this.s += this.v * dt; if (this.falta() * sg <= 0.04) { this.s = this.L.paradas[this.alvo]; this.fase = 'parado'; this.v = 0; this.t = this.vou ? 40 : 26; if (!this.anel) g.audio?.at('trem_vapor', m.x, m.y + 1, m.z, 0.8, 1, 120); }
      if (this.L.barco) { if ((this.fumo -= dt) < 0 && perto < 260 && this.v > 1) { this.fumo = 0.09; const q = this.carros[1]; for (const k of [-2.2, 2.2]) { const f = (g.rnd() - 0.5) * 0.8; g.fx.puff(q.x - Math.sin(q.yaw) * 7.4 + Math.cos(q.yaw) * (k + f), 0.12, q.z - Math.cos(q.yaw) * 7.4 - Math.sin(q.yaw) * (k + f), 1, 0.2, [0.93, 0.97, 0.98], 0.35, 1.5, 1.6, 0.25); } } } else if (this.L.palha) { if ((this.fumo -= dt) < 0 && perto < 240 && this.v > 0.4) { this.fumo = 0.13; g.fx.puff(m.x - Math.sin(m.yaw) * 5.4, m.y + 1.5, m.z - Math.cos(m.yaw) * 5.4, 1, 0.5, [0.78, 0.66, 0.42], 0.36, 1, 2.4, 1.6); } } else if (this.L.onibus) this.fumo = 1; else if (!this.vapor && (this.fumo -= dt) < 0 && perto < 420) { this.fumo = 0.16; g.fx.puff(m.x - Math.sin(m.yaw) * 1.6, m.y + 3.6, m.z - Math.cos(m.yaw) * 1.6, 1, 0.16, [0.3, 0.29, 0.28], 0.3, 1.3, 1.5, 1.6); } this.chuf += Math.abs(this.s - s0); if (this.vapor && this.chuf > 1.55) { this.chuf = 0; if (perto < 420) { const cx = m.x + Math.sin(m.yaw) * 5.15, cz = m.z + Math.cos(m.yaw) * 5.15; g.audio?.at('trem_chuf', cx, m.y + 3.4, cz, 0.75, 0.92 + 0.16 * g.rnd(), 240); g.fx.puff(cx, m.y + 4.1, cz, 2, 0.24, [0.32, 0.31, 0.3], 0.45, 2.1, 2.6, 2.2); } }
      if (this.vapor && (this.fumo -= dt) < 0 && perto < 200) { this.fumo = 0.35; for (const k of [-1, 1]) g.fx.puff(m.x + Math.sin(m.yaw) * 5 + Math.cos(m.yaw) * k * 1.1, m.y + 0.7, m.z + Math.cos(m.yaw) * 5 - Math.sin(m.yaw) * k * 1.1, 1, 0.2, [0.93, 0.93, 0.93], 0.2, 0.8, 0.7, 0.3); }
      // whoever stands on the track
      if (Math.abs(this.v) > 1.6) { const f = this.v > 0 ? this.carros[0] : this.carros[this.carros.length - 1], e = (this.v > 0 ? 7 : 5.6) * Math.sign(this.v), fx = f.x + Math.sin(f.yaw) * e, fz = f.z + Math.cos(f.yaw) * e; for (const p of g.people) { if (p.auto || p.down || p.gone || p === this.amigo || (this.vou && (p === P.me || p === g.par?.p))) continue; const dx = p.p.x - fx, dz = p.p.z - fz; if (Math.abs(p.p.y - f.y) < 2 && Math.abs(dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw)) < 1.4 && Math.abs(dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)) < 1.1) p.hurt(38 + Math.abs(this.v) * 6, null, 'carro', Math.sin(f.yaw) * this.v * 0.8, Math.cos(f.yaw) * this.v * 0.8); } if (perto < 90 && P.walker.mode === 'chao' && !this.vou && !P.auto) { const l = this.linhaDe(P.x, P.z); if (l < 1.6 && this.fumo > 0.2 && g.rnd() < 0.02) this.apita(); } }
    }
    this.poe(dt); this.veste(perto); this.passageiros(perto, dt); const w = this.vou; if (w) this.leva(w);
  }
  private linhaDe(x: number, z: number) { let d = 1e9; for (const p of this.L.p) d = Math.min(d, hypot(p[0] - x, p[1] - z)); return d; }
  /** Draws the cars while they can be seen. */
  private veste(d: number) { const g = this.g, on = d < 1500; if (on !== this.vivo) { this.vivo = on; for (const q of this.carros) if (!q.n) continue; else if (on) q.h = g.props.alloc(q.n, 0xffffff, 0xffffff, 1500); else { g.props.free(q.h); q.h = -1; } } if (on) for (const q of this.carros) if (q.n) g.props.set(q.h, q.x, q.y, q.z, q.yaw); }
  /** A few sightseers on the benches. */
  private passageiros(d: number, _dt: number) {
    const g = this.g; if (d > 170 || g.dir?.quiet && !this.vou) { for (const q of this.gente) g.dismiss(q.p); this.gente.length = 0; return; }
    if (!this.gente.length && d < 150 && g.crowd.left > 14) { const r = g.rnd; for (const [k, i, l] of [[0, 0, 1], [0, 3, -1], [0, 4, 1], [1, 0, -1], [1, 0, 1], [1, 3, 1], [1, 5, -1], [2, 0, 1], [2, 2, -1], [2, 4, -1], [2, 4, 1]]) { if (k + 1 >= this.carros.length || i >= (this.L.bancos ?? BANCOS)) continue; const id = someone('velha', r), b = this.banco(k, i, l), p = g.person(id, b.x, b.y, b.z, b.yaw, outfit(id, r), 'civil'); p.an.loop = 'sentado'; p.an.assento = BANCO; this.gente.push({ p, k, i, lado: l }); } }
    this.gente = this.gente.filter((q) => { if (q.p.gone) return false; if (q.p.down) return true; const b = this.banco(q.k, q.i, q.lado); q.p.p.x = b.x; q.p.p.y = b.y; q.p.p.z = b.z; q.p.yaw = b.yaw; q.p.andar = b.y; q.p.an.loop = 'sentado'; return true; });
  }
  private leva(w: { k: number; i: number; lado: number }) {
    const g = this.g, P = g.player, b = this.banco(w.k, w.i, w.lado), W = P.walker; if (P.me.down) { this.vou = null; P.locked = false; return; } Object.assign(W.p, { x: b.x, y: b.y, z: b.z }); Object.assign(W.p0, W.p); W.yaw = b.yaw; P.me.yaw = b.yaw; P.me.an.loop = 'sentado'; W.mode = 'preso';
    const z = this.amigo; if (z && !z.gone) { const c = this.banco(w.k, w.i + 1, w.lado); z.p.x = c.x; z.p.y = c.y; z.p.z = c.z; z.yaw = c.yaw; z.an.loop = 'sentado'; z.an.assento = BANCO; z.andar = c.y; }
    const q = g.par?.p; if (q && !q.gone && !q.down) { const c = this.banco(w.k, w.i, -w.lado); q.p.x = c.x; q.p.y = c.y; q.p.z = c.z; q.yaw = c.yaw; q.an.loop = 'sentado'; q.andar = c.y; }
  }
}

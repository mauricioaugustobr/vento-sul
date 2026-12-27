// The chairlift: double seats that go round and round between two stations, over whatever lies in between, and take the couple along side by side.
import { Matrix4, Quaternion, Vector3, Euler } from 'three';
import { TAU, hypot } from '../core/math.ts';
import { money, fmt, type Txt } from '../core/i18n.ts';
import type { Person } from '../actors/person.ts';
import type { Assento } from '../actors/motion.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Game } from './game.ts';
import { pay } from './shops.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Supports of the cable from the first station to the last, all in one line: x, height of the cable, z. Where one gets on and off at each end, and what the ends are called. */
export interface Cabo { p: [number, number, number][]; sai: [string, string]; nomes: [Txt, Txt]; preco: number; /** another model than the double chair (with its bench in the same place), how far apart they hang, what the button says, how fast they go */ modelo?: string; passo?: number; nome?: Txt; v?: number }
const V = 2.7, R = 1.75, PASSO = 12.5, FLECHA = 0.017, M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), E = new Euler(), S = new Vector3();
/** The seat of a chair, by the model: cushion, back and safety bar; the feet hang `PE` metres below the cable, one passenger `LADO` metres to each side. */
const PE = 2.747, LADO = 0.34, ASSENTO: Assento = { y: 0.447, z: -0.06, tras: 0.1, ar: true, barra: [0.697, 0.33] };
export class Teleferico {
  g: Game; readonly L: Cabo; private s: number[] = [0]; readonly len: number; readonly volta: number; readonly n: number; /** way the first chair has come */ u = 0; private d: [number, number]; private h: number[] = []; private fios: number[] = []; private gente: { p: Person; k: number; lado: number }[] = [];
  /** the player's chair, and at which station it left */ vou: { k: number; de: 0 | 1; t: number } | null = null; private t = 0; /** the story is in a hurry */ pressa = 1;
  constructor(g: Game, L: Cabo) {
    this.g = g; this.L = L; const p = L.p, n = p.length, a = p[0], b = p[n - 1], l = hypot(b[0] - a[0], b[2] - a[2]); this.d = [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; for (let i = 1; i < n; i++) this.s.push(hypot(p[i][0] - a[0], p[i][2] - a[2])); this.len = l; this.volta = 2 * l + TAU * R; this.n = Math.round(this.volta / (L.passo ?? PASSO));
  }
  /** Height of the cable `s` metres from the first station: it sags between its supports. */
  alt(s: number): number { const S = this.s, p = this.L.p; let i = 0; while (i < S.length - 2 && S[i + 1] < s) i++; const w = S[i + 1] - S[i], k = Math.max(0, Math.min(1, (s - S[i]) / w)); return p[i][1] + (p[i + 1][1] - p[i][1]) * k - 4 * k * (1 - k) * w * FLECHA; }
  /** Place of the loop at `u` metres: up on the right-hand side, round the wheel, back on the other side. */
  em(u: number): { x: number; y: number; z: number; yaw: number } {
    u = ((u % this.volta) + this.volta) % this.volta; const [dx, dz] = this.d, [ax, , az] = this.L.p[0], H = Math.PI * R, l = this.len; let s: number, o: number, hx: number, hz: number;
    if (u < l) { s = u; o = R; hx = dx; hz = dz; } else if (u < l + H) { const a = (u - l) / R; s = l + Math.sin(a) * R; o = Math.cos(a) * R; hx = dx * Math.cos(a) + dz * Math.sin(a); hz = dz * Math.cos(a) - dx * Math.sin(a); } else if (u < 2 * l + H) { s = 2 * l + H - u; o = -R; hx = -dx; hz = -dz; } else { const a = (u - 2 * l - H) / R; s = -Math.sin(a) * R; o = -Math.cos(a) * R; hx = -dx * Math.cos(a) - dz * Math.sin(a); hz = -dz * Math.cos(a) + dx * Math.sin(a); }
    return { x: ax + dx * s - dz * o, y: this.alt(Math.max(0, Math.min(l, s))), z: az + dz * s + dx * o, yaw: Math.atan2(hx, hz) };
  }
  private cadeira(k: number) { return this.em(this.u + k * (this.volta / this.n)); }
  /** Where a chair hangs right now, swaying a little. */
  private matriz(k: number): { q: { x: number; y: number; z: number; yaw: number }; m: Matrix4 } { const q = this.cadeira(k), b = 0.02 * Math.sin(this.t * 1.7 + k * 2.1); return { q, m: M.compose(P.set(q.x, q.y, q.z), Q.setFromEuler(E.set(b, q.yaw, b * 0.6, 'YXZ')), S.set(1, 1, 1)) }; }
  /** Seat in the world: chair, side. */
  private banco(k: number, lado: number) { const { q, m } = this.matriz(k); P.set(lado * LADO, -PE, 0).applyMatrix4(m); return { x: P.x, y: P.y, z: P.z, yaw: q.yaw }; }
  offer(): { name: Txt | null; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (this.vou) return this.vou.t > 3 ? { name: T('Chegar logo', 'Skip the ride', 'Llegar ya'), use: () => this.desce(), alt: null } : null;
    if (P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run || g.police?.level) return null; for (const k of [0, 1] as const) { const s = g.lay.spots[this.L.sai[k]]; if (s && hypot(P.x - s.x, P.z - s.z) < 3.4 && Math.abs(P.y - s.y) < 2.5) return { name: fmt(this.L.nome ?? T('Andar no teleférico · {n}', 'Ride the chairlift · {n}', 'Subir a la telesilla · {n}'), { n: money(this.L.preco) }), use: () => this.sobe(k), alt: null }; } return null;
  }
  /** For the story: takes the couple along from one of the stations. */
  embarca(de: 0 | 1) { this.sobe(de, true); }
  private sobe(de: 0 | 1, gratis = false) {
    const g = this.g, P = g.player; if (!gratis && !pay(g, this.L.preco)) return; g.hud?.fade(1, 0.35); P.locked = true; g.combat.after(0.45, () => {
      // the chair that has just left the station
      const u0 = de ? this.len + Math.PI * R + 4 : 4; let k = 0, bd = 1e9; for (let i = 0; i < this.n; i++) { const u = (((this.u + i * (this.volta / this.n) - u0) % this.volta) + this.volta) % this.volta; if (u < bd) { bd = u; k = i; } } for (const q of this.gente.filter((q) => q.k === k)) g.dismiss(q.p); this.gente = this.gente.filter((q) => q.k !== k);
      this.vou = { k, de, t: 0 }; P.me.an.loop = 'sentado'; P.me.an.assento = ASSENTO; P.me.an.crouch = 0; P.walker.enable(false); P.walker.mode = 'preso'; if (g.par) { g.par.solta(); g.par.stay = true; g.par.p.an.loop = 'sentado'; g.par.p.an.assento = ASSENTO; } this.leva(); g.hud?.fade(0, 0.6); g.hud?.toast(this.L.nomes[de ? 0 : 1], T('Segura firme e não olhe para baixo.', 'Hold tight and don’t look down.', 'Agárrate fuerte y no mires abajo.'), 'lugar'); });
  }
  private desce() {
    const g = this.g, P = g.player, w = this.vou; if (!w) return; const S = g.lay.spots[this.L.sai[w.de ? 0 : 1]]; this.vou = { ...w, t: -1e9 }; g.hud?.fade(1, 0.3); g.combat.after(0.4, () => { this.vou = null; this.pressa = 1; P.me.an.loop = ''; P.me.an.assento = null; P.locked = false; P.warp(S.x, g.phys.floor(S.x, S.z, S.y + 1.7) + 0.04, S.z, S.r); if (g.par) { g.par.stay = false; g.par.p.an.loop = ''; g.par.p.an.assento = null; g.par.join(); } g.hud?.fade(0, 0.6); });
  }
  update(dt: number) {
    const g = this.g, c = g.cam.pos, [ax, , az] = this.L.p[0], [dx, dz] = this.d, s = Math.max(0, Math.min(this.len, (c.x - ax) * dx + (c.z - az) * dz)), longe = hypot(c.x - ax - dx * s, c.z - az - dz * s); this.u = (this.u + (this.L.v ?? V) * (this.vou ? this.pressa : 1) * dt) % this.volta; this.t += dt;
    if (longe > 900) { if (this.h.length) { for (const i of [...this.h, ...this.fios]) g.props.free(i); this.h.length = this.fios.length = 0; } } else {
      if (!this.h.length) { for (let k = 0; k < this.n; k++) this.h.push(g.props.alloc(this.L.modelo ?? 'cad_t', 0xffffff, 0xffffff, 700)); this.estende(); }
      for (let k = 0; k < this.n; k++) if (this.h[k] >= 0) { g.props.put(this.h[k], this.matriz(k).m); }
    }
    this.passageiros(longe); const w = this.vou; if (w) { w.t += dt; if (g.player.me.down) { this.vou = null; g.player.locked = false; g.player.me.an.assento = null; return; } this.leva(); const u = (((this.u + w.k * (this.volta / this.n)) % this.volta) + this.volta) % this.volta, fim = w.de ? 2 * this.len + Math.PI * R : this.len; if (w.t > 3 && u > fim - 3.5 && u < fim + 20) this.desce(); }
  }
  /** The ropes, stretched from piece to piece. */
  private estende() { const g = this.g; for (let i = 0; i + 1 < this.s.length; i++) { const m = Math.max(1, Math.round((this.s[i + 1] - this.s[i]) / 22)); for (let j = 0; j < m; j++) for (const o of [-R, R]) { const a = this.s[i] + ((this.s[i + 1] - this.s[i]) * j) / m, b = this.s[i] + ((this.s[i + 1] - this.s[i]) * (j + 1)) / m, [ax, , az] = this.L.p[0], [dx, dz] = this.d, y0 = this.alt(a), y1 = this.alt(b), h = g.props.alloc('cabo_t', 0xffffff, 0xffffff, 900), s = (a + b) / 2, l = Math.hypot(b - a, y1 - y0); if (h < 0) continue; M.compose(P.set(ax + dx * s - dz * o, (y0 + y1) / 2, az + dz * s + dx * o), Q.setFromEuler(E.set(-Math.atan2(y1 - y0, b - a), Math.atan2(dx, dz), 0, 'YXZ')), S.set(1, 1, l)); g.props.put(h, M); this.fios.push(h); } } }
  /** A few couples on the other chairs. */
  private passageiros(d: number) {
    const g = this.g; if (d > 150 || (g.dir?.quiet && !this.vou)) { for (const q of this.gente) g.dismiss(q.p); this.gente.length = 0; return; }
    if (!this.gente.length && d < 130 && g.crowd.left > 14) { const r = g.rnd; for (let k = 2; k < this.n && this.gente.length < 8; k += 3 + ((r() * 3) | 0)) for (const l of [-1, 1]) { if (this.vou?.k === k || (l > 0 && r() < 0.25)) continue; const id = someone('velha', r), b = this.banco(k, l), p = g.person(id, b.x, b.y, b.z, b.yaw, outfit(id, r), 'civil'); p.an.loop = 'sentado'; p.an.assento = ASSENTO; this.gente.push({ p, k, lado: l }); } }
    this.gente = this.gente.filter((q) => { if (q.p.gone) return false; if (q.p.down) return true; const b = this.banco(q.k, q.lado); q.p.p.x = b.x; q.p.p.y = b.y; q.p.p.z = b.z; q.p.yaw = b.yaw; q.p.andar = b.y; q.p.an.loop = 'sentado'; return true; });
  }
  private leva() {
    const g = this.g, P = g.player, w = this.vou!, b = this.banco(w.k, -1), W = P.walker; Object.assign(W.p, { x: b.x, y: b.y, z: b.z }); Object.assign(W.p0, W.p); W.yaw = b.yaw; P.me.yaw = b.yaw; P.me.an.loop = 'sentado'; P.me.an.assento = ASSENTO; W.mode = 'preso';
    const q = g.par?.p; if (q && !q.gone && !q.down) { const c = this.banco(w.k, 1); q.p.x = c.x; q.p.y = c.y; q.p.z = c.z; q.yaw = c.yaw; q.an.loop = 'sentado'; q.an.assento = ASSENTO; q.andar = c.y; }
  }
}

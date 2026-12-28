// The caramel mongrel, unofficial owner of every Brazilian street. He sleeps against the wall, goes for walks along the pavement, waits at the zebra like everybody else, sniffs, scratches, runs after motorbikes and never forgets who was good to him. Nothing in the game can hurt him.
import { clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import type { Txt } from '../core/i18n.ts';
import type { Auto } from '../actors/auto.ts';
import { CaoAnim, type Pose } from '../actors/cao.ts';
import type { Person } from '../actors/person.ts';
import { B, type Rig } from '../actors/rig.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import type { WalkEdge } from '../world/roads.ts';
import { forro } from './camera.ts';
import { reach } from './convivas.ts';
import type { Game } from './game.ts';

/** What he is up to. */
export type Faz = 'anda' | 'para' | 'dorme' | 'vem' | 'afago' | 'segue' | 'foge' | 'corre' | 'come' | 'fica' | 'carona';
/** Somebody strokes him: who, for how long, with which hand, and how far the hand has come. */
interface Afago { p: Person; t: number; fim: number; k: number; lado: 0 | 1; larga: boolean }
/** The end of a pause, the pose it is spent in, and the least and most seconds it takes. */
const PAUSAS: [Pose, number, number, number][] = [['cheira', 0.34, 2.5, 6], ['senta', 0.16, 6, 15], ['coca', 0.13, 2.6, 4.5], ['deita', 0.1, 12, 30], ['sacode', 0.08, 1.5, 1.5], ['pe', 0.19, 2, 5]];
const SOLIDO = mask(0xffff, LAYER.world | LAYER.car | LAYER.prop | LAYER.loose), LADOS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4], A: Vec = { x: 0, y: 0, z: 0 }, V3 = [0, 0, 0], V4 = [0, 0, 0];
/** From the middle of the dog to whoever strokes him. */
const DIST = 0.86;
const between = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

export class Cao {
  g: Game; an: CaoAnim; slot: number; p: Vec; yaw: number; v = 0; faz: Faz = 'anda'; t = 0; /** speed and heading he wants */ quer = 0; rumo: number | null = null; yr = 0; dist = 99; /** where he usually sleeps */ cama: { x: number; y: number; z: number; r: number } | null = null; /** the couple's friend: 0 stranger, 1 was stroked, 2 belongs to the family */ amigo = 0; afago: Afago | null = null; gone = false; /** the vehicle he rides in and which seat */ em: Auto | null = null; lugar = 2;
  private e: WalkEdge | null = null; private dir = 1; private seg = 0; private lat = 0; private sente = 0; private tenta = 0; private desvio = 0; private fy: number; private vy = 0; private preso = 0; private susX = 0; private susZ = 0; private late = 0; private alvo: Auto | null = null; /** nothing new until then */ private sossego = 0; private passos = 6; private pasto = 0; private solta = 0; private molhado = 0; private pulo: { t: number; x: number; y: number; z: number } | null = null; private ouve = 0; private olha: Vec | null = null;
  constructor(g: Game, x: number, y: number, z: number, yaw: number) { this.g = g; this.an = new CaoAnim(g.crowd.defs.get('caramelo')!); this.slot = g.crowd.alloc('caramelo'); this.p = { x, y, z }; this.fy = y; this.yaw = yaw; this.lat = (g.rnd() - 0.5) * 0.8; const k = 0.9 + 0.16 * g.rnd(), c = Math.min(255, Math.round(255 * k)); /* no two of them have quite the same coat */ g.crowd.dress(this.slot, this.an.r.d, { 10: (c << 16) | (Math.round(c * (0.96 + 0.04 * g.rnd())) << 8) | Math.round(c * (0.9 + 0.1 * g.rnd())) }); this.an.r.setRoot(x, y, z, yaw); }
  remove() { if (this.gone) return; this.larga(); this.gone = true; this.g.crowd.release(this.slot); }
  /** Collar on or off: he wears one once he has a family. */
  coleira(on: boolean) { this.an.coleira = on; }

  // ---- what goes on in his head
  private pose(p: Pose) { if (this.an.pose !== p) { this.an.t0 = this.an.t; this.an.vai(p); } }
  /** Stops and does something for a while. */
  para(p: Pose, t: number) { this.faz = 'para'; this.t = t; this.quer = 0; this.pose(p); if (p === 'coca' || p === 'xixi') this.an.lado = this.g.rnd() < 0.5 ? 1 : -1; }
  dorme() { this.faz = 'dorme'; this.t = 40 + this.g.rnd() * 90; this.quer = 0; this.an.lado = this.g.rnd() < 0.5 ? 1 : -1; this.pose('dorme'); this.an.olhos = 1; }
  private acorda() { if (this.faz !== 'dorme') return; this.an.olhos = 0; this.para('deita', 1.6 + this.g.rnd()); }
  /** Barks, with his whole body. */
  latido(n = 1, forca = 1) { const g = this.g; for (let i = 0; i < n; i++) g.combat.after(i * (0.34 + 0.12 * g.rnd()), () => { if (this.gone) return; this.an.late(); const h = this.cabeca(A); g.audio?.at('latido', h.x, h.y, h.z, 0.9 * forca, 0.95 + 0.1 * g.rnd(), 85); }); this.late = 1.4 + n * 0.45; }
  cabeca(o: Vec): Vec { const r = this.an.r.point(B.head, 0, 0.03, 0.1, V3); o.x = r[0]; o.y = r[1]; o.z = r[2]; return o; }
  /** A bang, a crash, a shot: off he goes. */
  assusta(x: number, z: number, t = 6) { if (this.em) return; const g = this.g; if (this.faz !== 'foge') { const h = this.cabeca(A); g.audio?.at('ganido', h.x, h.y, h.z, 0.8, 0.95 + 0.12 * g.rnd(), 45); } this.larga(); this.an.olhos = 0; this.faz = 'foge'; this.t = t + g.rnd() * 3; this.susX = x; this.susZ = z; this.pose('pe'); this.an.medo = 1; }
  private calma() { this.an.medo = 0; this.an.manso = 0; this.an.tomba = 0; this.olha = null; if (this.amigo && this.perto(45)) { this.faz = 'segue'; this.pose('pe'); } else { this.e = null; this.faz = 'anda'; this.pose('pe'); this.passos = 5 + this.g.rnd() * 14; } }
  private perto(r: number) { const P = this.g.player; return between(P.pos, this.p) < r; }

  update(dt: number) {
    const g = this.g, P = g.player, me = P.me, an = this.an, p = this.p, c = g.eye; this.dist = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); this.t -= dt; this.sossego -= dt; this.late -= dt; this.solta -= dt; this.sente -= dt; if (this.em) { this.viaja(dt); return; }
    if (this.sente <= 0) { this.sente = 0.22 + 0.08 * g.rnd(); this.repara(); }
    const d = between(P.pos, p), vp = Math.hypot(me.v.x, me.v.z); let abano = 0.05, of = 0; this.rumo = null; this.quer = 0;
    switch (this.faz) {
      case 'dorme': if ((d < 1.6 && vp > 0.4 && !P.auto) || this.t < 0) { this.acorda(); } break;
      case 'para': if (this.olha) an.look = this.local(this.olha); abano = this.olha ? 0.5 : 0.08; if (this.t < 0) { if (an.pose === 'deita' && g.rnd() < 0.6 && !this.amigo) { this.dorme(); break; } this.calma(); } break;
      case 'anda': this.passeia(dt); abano = 0.18; break;
      case 'vem': { /* somebody nice is near: he comes, sits down in front of them and waits */ abano = 1; const h = me.headPos(A); this.olha = h; if (P.auto || me.down || d > 14 || this.t < 0 || g.police?.level) { this.sossego = 12 + g.rnd() * 14; this.calma(); break; } if (d > 1.35) { this.pose('pe'); this.vai(P.pos.x, P.pos.z, d > 5 ? 2.6 : 1.5, dt, 1.2); } else { this.encara(P.pos, dt); if (this.v < 0.25) this.pose('senta'); } break; }
      case 'segue': { const [a, b] = this.companhia(dt); abano = a; of = b; break; }
      case 'fica': abano = d < 9 ? 0.55 : 0.05; if (this.v < 0.2) this.pose(this.t > -20 ? 'senta' : 'deita'); if (d < 12) this.olha = me.headPos(A); break;
      case 'afago': this.recebe(dt); abano = 1.35; break;
      case 'come': an.look = null; abano = 0.9; this.pose('cheira'); if (this.t < 0) { this.pose('pe'); this.latido(1, 0.7); this.faz = this.amigo ? 'segue' : 'vem'; this.t = 14; } break;
      case 'corre': { /* after a motorbike, barking, until it has been taught a lesson */ const a = this.alvo, v = a?.v; of = 0.6; abano = 0.7; if (!a || !v || a.gone || this.t < 0 || between(v.b.p, p) > 16 || v.speedAbs < 1.5) { this.alvo = null; this.sossego = 18 + g.rnd() * 20; this.para('pe', 2.4); if (g.rnd() < 0.6) this.latido(1, 0.8); break; } this.pose('pe'); this.vai(v.b.p.x - v.b.f.x * 2, v.b.p.z - v.b.f.z * 2, Math.min(8.6, 2 + v.speedAbs), dt, 1.6); if (this.late <= 0) this.latido(1 + ((g.rnd() * 3) | 0)); break; }
      case 'foge': { this.pose('pe'); const a = Math.atan2(p.x - this.susX, p.z - this.susZ), l = between(p, { x: this.susX, z: this.susZ }); this.vai(p.x + Math.sin(a) * 8, p.z + Math.cos(a) * 8, 7.6, dt, 0); if ((this.t < 0 && l > 20) || this.t < -8) { an.medo = 0; this.sossego = 10; this.calma(); this.passos = 12; } break; }
      case 'carona': this.embarca(dt); abano = 1; break;
    }
    if (this.faz !== 'para' && this.faz !== 'vem' && this.faz !== 'fica' && this.faz !== 'segue' && this.faz !== 'afago') this.olha = this.ouve > 0 ? this.olha : null; this.ouve -= dt; an.look = this.olha ? this.local(this.olha) : null; an.abano = an.medo > 0.5 ? 0 : abano; an.ofega = Math.max(of, sat((this.pasto - 5) / 6)); this.pasto = clamp(this.pasto + (this.v > 3 ? dt : -dt * 0.5), 0, 16); an.tomba = this.faz === 'vem' && an.pose === 'senta' ? 0.3 * smooth(0.55, 0.8, Math.sin(an.t * 0.5)) : this.faz === 'afago' ? 0.2 * Math.sin(an.t * 1.1) : 0;
    this.anda(dt); this.desenha(dt);
  }
  private local(q: Vec): number[] { const s = Math.sin(this.yaw), k = Math.cos(this.yaw), dx = q.x - this.p.x, dz = q.z - this.p.z; V4[0] = dx * k - dz * s; V4[1] = q.y - this.p.y; V4[2] = dx * s + dz * k; return V4; }

  /** Looks around: cars that come too close, bikes worth chasing, people worth meeting. */
  private repara() {
    const g = this.g, P = g.player, p = this.p, d = between(P.pos, p), livre = this.faz === 'anda' || this.faz === 'para' || this.faz === 'fica' || this.faz === 'segue' || this.faz === 'vem';
    for (const a of g.autos) { if (a.gone) continue; const b = a.v.b, s = a.v.speedAbs, dx = p.x - b.p.x, dz = p.z - b.p.z, l = Math.hypot(dx, dz); if (l > 22 || Math.abs(p.y - b.p.y) > 3) continue; if (s > 3) { const al = (dx * b.v.x + dz * b.v.z) / s, lt = (dx * b.v.z - dz * b.v.x) / s; if (al > -1.5 && al < 3 + s * 1.1 && Math.abs(lt) < a.v.model.W / 2 + 0.9 && this.solta <= 0) { /* aside, now */ this.solta = 1.2; const k = lt >= 0 ? 1 : -1; this.larga(); this.susX = p.x - (b.v.z / s) * k * 6; this.susZ = p.z + (b.v.x / s) * k * 6; this.an.olhos = 0; this.faz = 'foge'; this.t = 0.9; this.v = Math.max(this.v, 3.5); this.pose('pe'); return; }
        if (livre && this.faz !== 'segue' && this.sossego <= 0 && l < 11 && s < 12 && (a.kind === 'moto' || a.id === 'apressado') && a !== P.auto && g.rnd() < 0.3) { this.faz = 'corre'; this.alvo = a; this.t = 3.5 + g.rnd() * 3; this.an.olhos = 0; this.latido(2); return; } } }
    if (this.faz === 'anda' || (this.faz === 'para' && this.an.pose !== 'coca' && this.an.pose !== 'sacode')) {
      if (this.sossego <= 0 && d < 7.5 && !P.auto && !P.me.down && !P.me.hidden && Math.abs(P.y - p.y) < 1.6 && Math.hypot(P.me.v.x, P.me.v.z) < 3 && !P.aiming && !g.police?.level && P.walker.mode === 'chao') { if (this.g.rnd() < (this.amigo ? 0.9 : 0.4)) { this.faz = 'vem'; this.t = 16 + g.rnd() * 8; if (g.rnd() < 0.35) this.latido(1, 0.6); return; } this.sossego = 3; }
      // people who love dogs
      if (this.faz === 'anda' && this.sossego <= 0 && g.rnd() < 0.05) { const q = g.peds?.amigavel(p.x, p.z, 3.2); if (q) { this.sossego = 25 + g.rnd() * 25; this.recebeu(q, 4 + g.rnd() * 3); g.peds!.speak(q, 'caramelo', 1); return; } }
    }
  }

  // ---- along the pavement
  private passeia(dt: number) {
    const g = this.g, p = this.p, C = g.lay.calcadas; this.pose(this.an.pose === 'cheira' && this.passos > 0 ? 'cheira' : 'pe'); if (!this.e) { const q = g.peds!.trilha(p.x, p.z); if (!q) { this.para('senta', 8); return; } this.e = C.caminho(q.e); this.dir = g.rnd() < 0.5 ? 1 : -1; this.seg = clamp(this.dir > 0 ? Math.ceil(q.k) : Math.floor(q.k), 0, this.e.p.length - 1); this.tenta = 0; }
    const e = this.e, W = e.p, t = W[this.seg], a = W[clamp(this.seg - this.dir, 0, W.length - 1)], dx = t[0] - a[0], dz = t[1] - a[1], l = Math.hypot(dx, dz) || 1, room = e.f?.[this.seg], lat = room ? clamp(this.lat, room[0], room[1]) : this.lat, x = t[0] + (dz / l) * lat * this.dir, z = t[1] - (dx / l) * lat * this.dir, far = Math.hypot(x - p.x, z - p.z), cruza = e.cross >= 0;
    if (cruza && this.dir * (this.seg - (this.dir > 0 ? e.beira + 1 : e.beira)) === 0 && !this.atravessa(e) && far > 1.4) { /* he knows the lights */ if (this.v < 0.3) this.pose('senta'); return; } if (cruza) this.pose('pe');
    if (far < 0.55 || ((x - p.x) * dx + (z - p.z) * dz < 0 && far < 1.8)) { this.tenta = 0; const n = this.seg + this.dir; if (n >= 0 && n < W.length) this.seg = n; else { const nd = this.dir > 0 ? e.b : e.a, L = g.net.walkAdj[nd]; let best = -1, bw = -1; for (const k of L) { if (C.caminho(k) === e && L.length > 1) continue; const s = g.rnd() * (g.net.walks[k].cross >= 0 ? 0.6 : 1); if (s > bw) { bw = s; best = k; } } if (best < 0) { this.dir = -this.dir; return; } this.e = C.caminho(best); this.dir = this.e.a === nd ? 1 : -1; this.seg = this.dir > 0 ? Math.min(1, this.e.p.length - 1) : Math.max(0, this.e.p.length - 2); } return; }
    if ((this.tenta += dt) > 14) { this.tenta = 0; this.dir = -this.dir; this.seg = clamp(this.seg + this.dir, 0, W.length - 1); } const s = cruza ? 2.3 : this.an.pose === 'cheira' ? 0.75 : g.env.rain > 0.3 ? 2.7 : 1.15; this.vai(x, z, s, dt, 0);
    if (!cruza && (this.passos -= dt) < 0) { this.passos = 6 + g.rnd() * 16; const u = g.rnd(); if (u < 0.2) { this.pose(this.an.pose === 'cheira' ? 'pe' : 'cheira'); return; } if (u < 0.42) { const q = this.poste(); if (q) { this.marca(q); return; } } let k = g.rnd(); for (const [ps, w, a0, b0] of PAUSAS) if ((k -= w) < 0) { this.para(ps, a0 + (b0 - a0) * g.rnd()); return; } }
  }
  /** Green, and nobody racing up. */
  private atravessa(e: WalkEdge) { return this.g.peds!.safe(e); }
  /** Something upright within reach. */
  private poste(): { x: number; z: number } | null { const p = this.p; let b: { x: number; z: number } | null = null, bd = 2.6; for (const i of this.g.lay.inst) { if (!POSTES.has(i.n)) continue; const d = between(i, p); if (d < bd) { bd = d; b = i; } } return b; }
  /** Leaves his signature there. */
  private marca(q: { x: number; z: number }) { const p = this.p, a = Math.atan2(q.x - p.x, q.z - p.z), s = wrapPi(a - this.yaw) > 0 ? 1 : -1; this.para('xixi', 2.6); /* the post at his flank, the leg on that side up */ this.an.lado = s; this.yaw = wrapPi(a - s * 1.35); }

  // ---- with the couple
  /** Goes along: at their pace, a little to one side; sits down when they stop, lies down when it takes longer. */
  private companhia(dt: number): [number, number] {
    const g = this.g, P = g.player, me = P.me, a = P.auto, q = P.pos, p = this.p, d = between(q, p), vl = a ? a.v.speedAbs : Math.hypot(me.v.x, me.v.z), an = this.an; if (!this.amigo) { this.calma(); return [0.2, 0]; }
    if (a) { if (this.amigo > 1 && this.cabe(a) && a.v.speedAbs < 3 && d < 16) { this.faz = 'carona'; this.t = 7; return [1, 0]; } if (d > 5) { this.pose('pe'); this.vai(q.x, q.z, Math.min(9.4, vl * 0.9 + 3), dt, 3.4); if (this.late <= 0 && d > 14 && g.rnd() < dt * 0.6) this.latido(1); } return [0.8, d > 9 ? 0.7 : 0]; }
    if (d > 2.3 || vl > 0.6) {
      this.t = 0; this.pose('pe'); this.olha = null; /* beside them rather than on their heels, on the side where nobody else walks */ const s = Math.sin(me.yaw), k = Math.cos(me.yaw), o = g.par; if (o && !o.away && !o.p.auto && between(o.p.p, q) < 3) this.lado = (o.p.p.x - q.x) * k - (o.p.p.z - q.z) * s > 0 ? -1 : 1; const L = this.lado, x = q.x + k * 0.9 * L - s * 0.25 + me.v.x * 0.45, z = q.z - s * 0.9 * L - k * 0.25 + me.v.z * 0.45, falta = Math.hypot(x - p.x, z - p.z);
      if (vl > 0.6) this.vai(x, z, clamp(vl + (falta - 0.45) * 1.1, 0.4, 8.6), dt, 0); else this.vai(x, z, d > 9 ? 7.4 : d > 4 ? 3.1 : 1.4, dt, 0.4);
    }
    else if (this.v < 0.2) { this.olha = d < 7 && !me.down ? me.headPos(A) : null; if (this.t > -2.2) this.pose('pe'); else if (this.t > -26) this.pose('senta'); else this.pose('deita'); if (this.t < -5 && g.rnd() < dt * 0.03) { this.para('coca', 3); this.t = 3; } if (this.t < -6 && g.rnd() < dt * 0.05 && d > 1 && d < 2.3) { this.para('brinca', 2.2); this.latido(1, 0.8); } }
    return [d < 3 ? 0.62 : 0.4, 0];
  }
  /** Room for him: a car with a back seat, or with an open back. */
  private cabe(a: Auto) { return a.kind === 'carro' && a.seats.length > 2 && !a.v.dead; }
  private embarca(dt: number) {
    const g = this.g, a = g.player.auto; if (!a || !this.cabe(a) || this.t < 0 || a.v.speedAbs > 4) { this.faz = 'segue'; return; } let s = -1; for (let i = a.seats.length - 1; i >= 2; i--) if (!a.who[i]) { s = i; break; } if (s < 0) { this.faz = 'segue'; return; } const q = a.door(s, A), x = q.x, z = q.z; this.pose('pe'); if (Math.hypot(x - this.p.x, z - this.p.z) > 0.75) { this.vai(x, z, 4.6, dt, 0.3); return; } this.em = a; this.lugar = s; this.pulo = { t: 0, x: this.p.x, y: this.p.y, z: this.p.z }; this.v = 0;
  }
  /** On the back seat, nose towards the road. */
  private viaja(dt: number) {
    const g = this.g, a = this.em!, an = this.an, P = g.player; if (a.gone || a.v.dead || P.auto !== a) { if (a.gone || a.v.speedAbs < 2.5 || a.v.dead) { const q = a.gone ? this.p : a.door(this.lugar, A), y = g.phys.floor(q.x, q.z, q.y + 1.2); this.em = null; this.pulo = null; this.p = { x: q.x, y, z: q.z }; this.fy = y; this.yaw = a.v.b.yaw(); this.v = 1; this.pose('pe'); this.faz = 'segue'; this.t = 0; an.abano = 1; return; } }
    /* in the middle of the bench when nobody else sits there: nose between the front seats */ const S0 = a.seats[this.lugar].p, irmao = a.seats.find((q, i) => i >= 2 && i !== this.lugar && !a.who[i] && Math.abs(q.p[2] - S0[2]) < 0.15), S = [irmao ? (S0[0] + irmao.p[0]) / 2 : S0[0], S0[1], S0[2]], M = a.M.elements, b = a.v.b, z0 = S[2] + 0.12, /* as high as the roof lets him sit */ y0 = Math.min(S[1] + 0.1, Math.min(forro(a.id, S[0], z0 + 0.12), forro(a.id, S[0], z0 + 0.3)) - 0.8), x = M[0] * S[0] + M[4] * y0 + M[8] * z0 + M[12], y = M[1] * S[0] + M[5] * y0 + M[9] * z0 + M[13], z = M[2] * S[0] + M[6] * y0 + M[10] * z0 + M[14]; let k = 1; if (this.pulo) { const J = this.pulo; J.t += dt; k = sat(J.t / 0.42); this.p.x = lerp(J.x, x, k); this.p.z = lerp(J.z, z, k); this.p.y = lerp(J.y, y, k) + 0.42 * Math.sin(Math.PI * k); if (k >= 1) this.pulo = null; } else Object.assign(this.p, { x, y, z });
    this.pose(k > 0.6 ? 'senta' : 'pe'); an.abano = 0.5; an.ofega = 0.9; an.look = null; an.tomba = 0; an.solo.fill(0); an.update(dt, 0, 0); const r = an.r; this.yaw = b.yaw(); r.setRoot(this.p.x, this.p.y, this.p.z, this.yaw); const q = b.q; if (!this.pulo) { r.rq[0] = q.x; r.rq[1] = q.y; r.rq[2] = q.z; r.rq[3] = q.w; } g.crowd.put(this.slot, r);
  }
  /** Out of the picture for a moment: he turns up again where they are. */
  chega(): boolean { const g = this.g, P = g.player, q = P.pos; if (P.auto || P.me.down || P.walker.mode !== 'chao') return false; for (let i = 0; i < 12; i++) { const a = g.rnd() * 6.283, r = 7 + g.rnd() * 9, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r, y = g.phys.floor(x, z, q.y + 2); if (Math.abs(y - q.y) > 1.2 || g.sea.isWater(x, z) || g.onScreen(x, y + 0.4, z, 1) || g.phys.ray(x, y + 0.4, z, -Math.sin(a), 0, -Math.cos(a), r - 1, mask(0xffff, LAYER.world))) continue; this.em = null; this.p = { x, y, z }; this.fy = y; this.v = 0; this.yaw = wrapPi(a + Math.PI); this.an.salta('pe'); this.faz = 'segue'; this.t = 0; return true; } return false; }

  // ---- being stroked
  /** Somebody bends down to him. */
  recebeu(p: Person, t: number) { this.larga(); this.an.olhos = 0; this.faz = 'afago'; const lado = this.g.rnd() < 0.8 ? 1 : 0; this.afago = { p, t: 0, fim: t, k: 0, lado, larga: false }; }
  private recebe(dt: number) {
    const g = this.g, f = this.afago; if (!f) { this.calma(); return; } const q = f.p, p = this.p, an = this.an, eu = q === g.player.me; f.t += dt; if (q.gone || q.down || q.auto || q.dead || (eu && (g.player.me.down || !!g.police?.level))) { this.larga(); this.calma(); return; }
    // the two of them turn to each other, at arm's length
    const d = between(q.p, p) || 0.01, a = Math.atan2(q.p.x - p.x, q.p.z - p.z); this.encara(q.p, dt); const yq = wrapPi(a + Math.PI); if (eu) { const W = g.player.walker, y = W.yaw + clamp(wrapPi(yq - W.yaw), -5 * dt, 5 * dt); W.yaw = y; q.yaw = y; W.face = y; } else q.face(yq, dt, 5); if (Math.abs(d - DIST) > 0.05 && !f.larga) { const k = clamp(d - DIST, -1.2 * dt, 1.2 * dt), x = p.x + Math.sin(a) * k, z = p.z + Math.cos(a) * k; if (Math.abs(g.phys.floor(x, z, p.y + 0.6) - p.y) < 0.4) { p.x = x; p.z = z; } }
    if (this.v < 0.3 && f.t > 0.15) this.pose('senta'); an.manso = 1; q.mood(0.9, dt); q.watch(this.cabeca(A)); this.olha = f.k > 0.3 ? null : q.headPos({ x: 0, y: 0, z: 0 }); an.olhos = f.k > 0.7 ? 0.55 + 0.25 * Math.sin(an.t * 0.9) : 0; q.an.crouch = f.larga ? 0 : 1; if (!f.larga && f.t > f.fim) f.larga = true; f.k = clamp(f.k + (f.larga || f.t < 0.55 ? -2.6 : 1.9) * dt, 0, 1); if (f.larga && f.k <= 0) { const eraEu = eu; this.larga(); an.manso = 0; if (eraEu) this.g.caes!.fez(this); this.para(g.rnd() < 0.5 ? 'sacode' : 'senta', 1.6); this.sossego = 14 + g.rnd() * 10; return; }
    q.an.conviva ??= (r, h) => this.mao(r, h); if (g.audio && f.k > 0.9 && g.rnd() < dt * 0.35) { const h = this.cabeca(A); g.audio.at('ofego', h.x, h.y, h.z, 0.5, 1, 14); }
  }
  /** The hand goes from the top of the head down the neck and back again. */
  private mao(r: Rig, _dt: number): boolean {
    const f = this.afago; if (!f || f.k <= 0.01) return false; const q = f.p, D = this.an.r, i = f.lado ? B.armR : B.armL, s = f.lado ? -1 : 1, u = 0.5 - 0.5 * Math.cos((f.t - 0.5) * 4.6), a = D.point(B.head, 0, 0.098, -0.012, V3), ax = a[0], ay = a[1], az = a[2], b = D.point(B.neck, 0, 0.118, -0.018, V3), x = lerp(ax, b[0], u) - q.p.x, y = lerp(ay, b[1], u) + 0.012 - q.p.y, z = lerp(az, b[2], u) - q.p.z, sn = Math.sin(q.yaw), cs = Math.cos(q.yaw), mx = x * cs - z * sn, mz = x * sn + z * cs, w = f.k * f.k * (3 - 2 * f.k);
    const Q = r.q, antes: number[] = []; for (let j = i * 4; j < i * 4 + 12; j++) antes.push(Q[j]); /* leaning forward for it */ r.add(B.spine, 0.1 * w); r.add(B.chest, 0.12 * w); r.bone(B.hips); r.bone(B.spine); r.bone(B.chest); reach(r, f.lado, mx * s, y + 0.03, mz - 0.05, -0.35 - 0.3 * u); r.grip(f.lado, 0.12, 0.08, 0.1);
    for (let j = 0; j < 12; j += 4) { const o = i * 4 + j, e = Q[o] * antes[j] + Q[o + 1] * antes[j + 1] + Q[o + 2] * antes[j + 2] + Q[o + 3] * antes[j + 3] < 0 ? -1 : 1; let l = 0; for (let k = 0; k < 4; k++) { Q[o + k] = lerp(antes[j + k] * e, Q[o + k], w); l += Q[o + k] ** 2; } l = 1 / Math.sqrt(l); for (let k = 0; k < 4; k++) Q[o + k] *= l; } return false;
  }
  /** Whoever strokes him lets go. */
  larga() { const f = this.afago, g = this.g; if (!f) return; this.afago = null; f.p.an.conviva = undefined; f.p.an.crouch = 0; f.p.watch(null); if (f.p === g.player.me) { g.player.locked = false; g.player.walker.face = null; } else if (g.par && f.p === g.par.p) g.par.posto = null; else g.peds?.soltou(f.p); this.an.manso = 0; this.an.olhos = 0; }

  // ---- legs
  private encara(q: { x: number; z: number }, dt: number) { const a = wrapPi(Math.atan2(q.x - this.p.x, q.z - this.p.z) - this.yaw); void dt; if (Math.abs(a) > 0.08) { this.rumo = this.yaw + a; } }
  /** Towards a point, around whatever stands in between. */
  private vai(x: number, z: number, v: number, dt: number, para: number) {
    const p = this.p, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < para) { this.quer = 0; return; } const yaw = Math.atan2(dx, dz); if ((this.ouve2 -= dt) <= 0) { this.ouve2 = 0.13 + 0.05 * this.g.rnd(); const len = Math.min(d + 0.3, 1 + v * 0.4); let best = 0, bs = -1e9; if (this.dist < 60) for (const a of LADOS) { const h = yaw + a, r = this.g.phys.ray(p.x, p.y + 0.34, p.z, Math.sin(h), 0, Math.cos(h), len, SOLIDO), livre = r && Math.abs(r.ny) < 0.62 ? r.t : len; let s = Math.cos(a) * 1.4 + (livre / len) * 2.3; if (a && Math.sign(a) === Math.sign(this.desvio)) s += 0.5; if (livre < 0.55) s -= 4; if (s > bs) { bs = s; best = a; } if (a === 0 && livre >= len) break; } this.desvio = best; } this.rumo = yaw + this.desvio; this.quer = para > 0 ? Math.min(v, 0.5 + (d - para) * 2) : v;
  }
  private ouve2 = 0; /** the side of the player he walks on */ private lado = 1;
  private anda(dt: number) {
    const g = this.g, p = this.p; let yr = 0; if (this.rumo !== null) { const a = wrapPi(this.rumo - this.yaw), top = lerp(5, 2.8, sat(this.v / 7)); yr = clamp(a * 6, -top, top); if (Math.abs(a) > 1.1) this.quer = Math.min(this.quer, 0.9); } this.yaw = wrapPi(this.yaw + yr * dt); this.yr = yr; this.v = this.quer > this.v ? Math.min(this.quer, this.v + dt * (this.quer > 3 ? 7 : 3.2)) : Math.max(this.quer, this.v - dt * 6.5); if (this.an.pose !== 'pe' && this.an.pose !== 'cheira') this.v = Math.max(0, this.v - dt * 5);
    const v = this.v, sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), perto = this.dist < 50; let mx = sn * v * dt, mz = cs * v * dt; const l = Math.hypot(mx, mz);
    if (l > 1e-5 && perto) { const r = g.phys.ray(p.x, p.y + 0.34, p.z, sn, 0, cs, l + 0.44, SOLIDO); if (r && Math.abs(r.ny) < 0.62) { const n = Math.hypot(r.nx, r.nz) || 1, nx = r.nx / n, nz = r.nz / n, k = mx * nx + mz * nz; if (k < 0) { mx -= nx * k; mz -= nz * k; } const f = 0.42 - r.t; if (f > 0) { mx += nx * Math.min(f, dt * 2); mz += nz * Math.min(f, dt * 2); } if (Math.hypot(mx, mz) < l * 0.4) { this.preso += dt; this.ouve2 = 0; } } else this.preso = Math.max(0, this.preso - dt); if (this.preso > 1.4) { this.preso = 0; this.dir = -this.dir; this.seg = clamp(this.seg + this.dir, 0, (this.e?.p.length ?? 1) - 1); } }
    // never through anybody: he is the one who steps aside
    if (this.dist < 40) for (const q of g.people) { if (q.gone || q.auto || q.down || q === this.afago?.p || Math.abs(q.p.y - p.y) > 1) continue; const dx = p.x - q.p.x, dz = p.z - q.p.z; if (Math.abs(dx) > 1 || Math.abs(dz) > 1) continue; const al = clamp(-(dx * sn + dz * cs), -0.32, 0.34), ex = dx + sn * al, ez = dz + cs * al, d = Math.hypot(ex, ez); if (d < 0.36 && d > 1e-4) { const k = Math.min(0.36 - d, dt * 2.2) / d; mx += ex * k; mz += ez * k; if (this.faz === 'dorme' && q === g.player.me) this.acorda(); } }
    if (l > 1e-5 || Math.abs(mx) + Math.abs(mz) > 1e-5) { const x = p.x + mx, z = p.z + mz, f = perto ? g.phys.floor(x, z, p.y + 0.75) : g.lay.ground(x, z); if (f < p.y + 0.5 && (f > p.y - 1.4 || this.faz === 'foge' || this.an.nada)) { p.x = x; p.z = z; this.fy = f; } else { this.v *= 0.3; this.preso += dt; this.ouve2 = 0; this.desvio = this.desvio ? -this.desvio : 1; } }
    const agua = this.fy < -0.35 && g.sea.isWater(p.x, p.z), h = agua ? g.sea.height(p.x, p.z) : 0; this.an.nada = agua && h - this.fy > 0.55; if (this.an.nada) { p.y += (h - 0.5 - p.y) * damp(6, dt); this.vy = 0; this.molhado = 1; if (this.v > 1.3) this.v = 1.3; } else { if (this.molhado > 0.5 && !agua && this.v < 2.5 && this.faz !== 'afago' && this.faz !== 'foge') { /* out of the water, one big shake */ this.molhado = 0; this.para('sacode', 1.5); g.fx.splash?.(p.x, p.y + 0.5, p.z, 0.5); } if (p.y > this.fy + 0.3) { this.vy -= 12 * dt; p.y = Math.max(this.fy, p.y + this.vy * dt); } else { this.vy = 0; p.y += (this.fy - p.y) * damp(12, dt); } }
  }
  private desenha(dt: number) {
    const g = this.g, an = this.an, p = this.p, r = an.r, S = an.solo; if (this.slot < 0) return; const n = this.dist > 90 ? 4 : this.dist > 45 ? 2 : 1; this.acc += dt; if (++this.conta % n) return; const h = this.acc; this.acc = 0;
    // the ground under every paw
    if (this.dist < 16 && !an.nada) { const s = Math.sin(this.yaw), k = Math.cos(this.yaw); for (let i = 0; i < 4; i++) { const x = i < 2 ? 0.07 : -0.07, z = i & 1 ? 0.17 : -0.25, y = g.phys.floor(p.x + k * x + s * z, p.z - s * x + k * z, p.y + 0.45); S[i] = clamp(y - p.y, -0.3, 0.3); } } else S.fill(0);
    an.update(h, this.v, this.yr); r.setRoot(p.x, p.y, p.z, this.yaw); g.crowd.put(this.slot, r);
  }
  private acc = 0; private conta = 0;
}
/** What a male dog reads and answers. */
const POSTES = new Set(['poste_s', 'lanterna', 'hidrante', 'semaforo', 'placa_rua', 'lixeira', 'poste', 'arvore', 'pal', 'coqueiro', 'ipe', 'ipe_r', 'ipe_a', 'oiti', 'amend', 'orelhao']);

export class Caes {
  g: Game; l: Cao[] = []; private t = 0; private camas = new Map<{ x: number; y: number; z: number; r: number }, Cao | null>(); /** the one that belongs to the couple */ nosso: Cao | null = null; private volta = 0; private junto = 0;
  constructor(g: Game) { this.g = g; for (const q of g.lay.caes) this.camas.set(q, null); }
  get flags(): Record<string, number> | undefined { return this.g.dir?.save.flags; }
  /** Has the family dog been told to wait? */
  update(dt: number) {
    const g = this.g; if (!g.player) return; if ((this.t -= dt) <= 0) { this.t = 0.5; this.povoa(); } for (const c of this.l) c.update(dt); this.l = this.l.filter((c) => !c.gone); this.familia(dt);
  }
  /** Dogs where the player is: each on his own patch, and now and then one who is just passing. */
  povoa() {
    const g = this.g, P = g.player.pos, inicio = g.time < 3, q3 = g.crowd.left; for (const c of this.l) { if (c === this.nosso || c.afago) continue; const d = between(c.p, P); if (d > 118 || (d > 92 && !g.onScreen(c.p.x, c.p.y + 0.4, c.p.z, 1))) { if (c.cama) this.camas.set(c.cama, null); c.remove(); } }
    if (q3 < 14 || P.y - Math.max(0, g.ter.y(P.x, P.z)) > 60 || (g.player.auto?.v.speedAbs ?? 0) > 30) return; const max = g.preset.crowd > 24 ? 4 : 2, n = this.l.filter((c) => c !== this.nosso).length; if (n >= max) return; const h = g.env.time, sono = h < 6 || h > 21.5 || (h > 11.5 && h < 15.5) ? 0.85 : 0.4;
    for (const [q, c] of this.camas) { if (c) continue; const d = between(q, P); if (d > 88 || (!inicio && d < 48 && !g.unseen(q.x, q.y + 0.4, q.z, 1)) || d < 7) continue; if (Math.abs(g.phys.floor(q.x, q.z, q.y + 0.6) - q.y) > 0.25) { this.camas.delete(q); continue; } const k = this.novo(q.x, q.y, q.z, q.r); if (!k) return; k.cama = q; this.camas.set(q, k); if (g.rnd() < sono) { k.dorme(); k.an.salta('dorme'); k.an.olhos = 1; } else { const s: Pose = g.rnd() < 0.5 ? 'deita' : 'senta'; k.para(s, 8 + g.rnd() * 30); k.an.salta(s); } return; }
    if (this.l.some((c) => !c.cama && c !== this.nosso) || g.rnd() > (inicio ? 1 : 0.12)) return; const o = g.peds?.trilha(P.x, P.z, inicio ? 18 : 45, inicio ? 60 : 95, (x, z) => inicio || g.unseen(x, g.lay.ground(x, z) + 0.4, z, 1)); if (!o) return; const y = g.lay.ground(o.x, o.z); if (Math.abs(g.phys.floor(o.x, o.z, y + 1.4) - y) > 0.5) return; this.novo(o.x, y, o.z, g.rnd() * 6.283);
  }
  novo(x: number, y: number, z: number, yaw: number): Cao | null { if (this.g.crowd.left < 6 || !this.g.crowd.defs.has('caramelo')) return null; const c = new Cao(this.g, x, y, z, yaw); this.l.push(c); return c; }
  /** Closest dog that would like to be stroked. */
  perto(r: number): Cao | null { const P = this.g.player; let b: Cao | null = null, bd = r; for (const c of this.l) { if (c.gone || c.em || c.faz === 'foge' || c.faz === 'corre' || c.afago) continue; const d = between(c.p, P.pos); if (d < bd && Math.abs(c.p.y - P.y) < 1) { bd = d; b = c; } } return b; }
  offer(): { name: Txt; use: () => void; alt: { name: Txt; use: () => void } | null } | null {
    const g = this.g, P = g.player; if (P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || P.aiming || g.police?.level || g.dir?.run?.film) return null; const c = this.perto(1.75); if (!c) return null; const pao = P.coisas.paodequeijo ?? 0;
    return { name: ['Fazer carinho no caramelo', 'Pet the caramel mutt', 'Acariciar al caramelo'], use: () => this.carinho(c), alt: pao > 0 ? { name: ['Dar um pão de queijo', 'Give him a cheese bread', 'Darle un pan de queso'], use: () => this.lanche(c) } : c.amigo > 1 ? c.faz === 'fica' ? { name: ['Vem, caramelo!', 'Come on, boy!', '¡Ven, caramelo!'], use: () => this.chama(c) } : { name: ['Mandar esperar aqui', 'Tell him to wait here', 'Decirle que espere aquí'], use: () => { c.faz = 'fica'; c.t = 0; g.audio?.ui('clica'); } } : null };
  }
  chama(c: Cao) { c.faz = 'segue'; c.t = 0; c.latido(1, 0.8); }
  carinho(c: Cao, t = 4.2) { const P = this.g.player; P.locked = true; P.me.an.hold = ''; c.recebeu(P.me, t); }
  lanche(c: Cao) { const g = this.g, P = g.player; if (!(P.coisas.paodequeijo ?? 0)) return; P.coisas.paodequeijo!--; P.me.an.play('entrega'); c.faz = 'come'; c.t = 2.4; g.audio?.at('mastiga', c.p.x, c.p.y + 0.3, c.p.z, 0.8, 1, 18); this.ganha(c, 1); if (c.amigo < 2) c.amigo = 1; const S = P.stats; S.lanches = (S.lanches ?? 0) + 1; }
  /** The player has stroked him. */
  fez(c: Cao) {
    const g = this.g, S = g.player.stats; S.carinhos = (S.carinhos ?? 0) + 1; if (S.carinhos === 1) g.hud?.toast(['Vira-lata caramelo', 'The caramel mutt', 'El callejero caramelo'], ['Dono da rua inteira. E ele gostou de você.', 'He owns the whole street. And he likes you.', 'Dueño de toda la calle. Y le caíste bien.'], 'pata'); if (!c.amigo) c.amigo = 1; this.ganha(c, 1);
  }
  /** Trust grows; after a few kind gestures the family has one more member, and it was not the family that decided. */
  private ganha(c: Cao, n: number) {
    const g = this.g, F = this.flags; if (this.nosso || !F || F.caramelo) { return; } this.junto += n; if (this.junto < 3) return; F.caramelo = 1; this.nosso = c; c.amigo = 2; if (c.cama) { this.camas.set(c.cama, null); c.cama = null; } c.coleira(true); c.faz = 'segue'; c.t = 0; g.hud?.toast(['O caramelo adotou vocês', 'The caramel mutt has adopted you', 'El caramelo los adoptó'], ['Ganhou coleira e agora vai junto, até de carro e para outras cidades.', 'He has a collar now and comes along, even by car and to other cities.', 'Ya tiene collar y ahora va con ustedes, hasta en auto y a otras ciudades.'], 'pata'); g.audio?.ui('pipa');
  }
  /** The one with the collar is never lost: he is there when the couple arrives, and finds them again when he falls behind. */
  private familia(dt: number) {
    const g = this.g, P = g.player, F = this.flags; if (!F?.caramelo || g.dir?.quiet) return; const c = this.nosso; if (!c || c.gone) { if ((this.volta -= dt) > 0) return; this.volta = 1.5; if (P.auto || P.me.down || P.walker.mode !== 'chao' || g.dir?.run?.film) return; const k = this.novo(P.x, P.y, P.z, 0); if (!k) return; k.amigo = 2; k.coleira(true); if (!k.chega()) { k.remove(); this.l.pop(); return; } this.nosso = k; return; }
    if (c.em || c.faz === 'fica' && between(c.p, P.pos) < 160) return; const d = between(c.p, P.pos), longe = d > 70 || Math.abs(c.p.y - P.y) > 9; if (longe && !g.onScreen(c.p.x, c.p.y + 0.4, c.p.z, 1) && (this.volta -= dt) <= 0) { this.volta = 1.2; if (c.faz === 'fica') return; c.chega(); }
    // the other half of the couple cannot walk past him either
    const q = g.par; if (q && !q.away && !q.stay && !q.posto && !q.p.auto && !q.p.down && !c.afago && c.faz === 'segue' && c.v < 0.1 && !P.auto && !g.dir?.run && !g.police?.level && between(q.p.p, c.p) < 3 && P.stick < 0.05 && g.rnd() < dt * 0.035) { const a = Math.atan2(q.p.p.x - c.p.x, q.p.p.z - c.p.z); q.posto = { x: c.p.x + Math.sin(a) * DIST, z: c.p.z + Math.cos(a) * DIST, yaw: wrapPi(a + Math.PI) }; c.recebeu(q.p, 4.5); }
  }
  /** Something loud. */
  susto(x: number, z: number, r: number) { for (const c of this.l) if (Math.hypot(c.p.x - x, c.p.z - z) < r * 1.2) c.assusta(x, z); }
  /** Lets the player go when they want to walk on. */
  tick() { const P = this.g.player; if (!P.locked) return; const f = this.l.find((c) => c.afago?.p === P.me)?.afago; if (!f) return; const m = this.g.input.move(); if (f.t > 0.8 && Math.hypot(m.x, m.y) > 0.45) f.larga = true; }
  sombras(add: (x: number, y: number, z: number, hx: number, hz: number, yaw: number, soft: number, k: number) => void) { for (const c of this.l) if (!c.em && !c.an.nada && c.dist < 60) { const d = c.an.pose === 'dorme'; add(c.p.x, c.p.y + 0.015, c.p.z, d ? 0.2 : 0.1, 0.3, c.yaw, d ? 0.16 : 0.24, d ? 0.6 : 0.42); } }
  clear() { for (const c of this.l) { if (c.cama) this.camas.set(c.cama, null); c.remove(); } this.l = []; this.nosso = null; }
}

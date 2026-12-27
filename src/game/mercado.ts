// The great supermarket: clerks at their tills, shoppers who push trolleys up one aisle and down the next, a man with a microphone, light in the hall at every hour, trolleys anybody may take for a run, and the birthday of the house, when the doors open and the whole city races for the offers.
import type { Vector3, Vector4 } from 'three';
import { clamp, hypot, smooth, wrapPi } from '../core/math.ts';
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import { U } from '../gfx/materials.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Outfit } from '../gfx/crowd.ts';
import type { Person } from '../actors/person.ts';
import type { Rig } from '../actors/rig.ts';
import type { Def, Flow, Run } from '../story/run.ts';
import { CAIXA, FESTA, LOCUTOR } from './locutor.ts';
import type { Game } from './game.ts';

/** The middle of the hall on its floor, and its turn. */
export interface Loja { x: number; y: number; z: number; r: number }
const T = (a: string, b: string, c: string): Txt => [a, b, c], { PI, sin, cos, abs } = Math;
/* The hall from above: u to the right for somebody who looks at it from the street, v from the street to the back. Half its size, its height. */
const LARG = 25.62, FUNDO = 16.12, ALTO = 5.32;
/** The aisles, the way along the tills and the one along the meat and the bread. */
const CORREDOR = [-10.4, -6.6, -1.8, 3, 7.8, 12.3], FRENTE = -5.3, ATRAS = 11;
/** Where one stands at till k. */
const caixa = (k: number): [number, number] => [-8.6 + 3.3 * k - 1.05, -8.2];
type Papel = 'caixa' | 'acougue' | 'padeiro' | 'locutor';
interface Posto { q: Papel; u: number; v: number; h: number; a: number; id: string; k: number }
/** Seven tills, four of them open. */
const ABERTOS = [0, 2, 3, 5], POSTOS: Posto[] = [...ABERTOS.map((k, i): Posto => ({ q: 'caixa', u: -8.6 + 3.3 * k + 0.76, v: -8.7, h: 0.04, a: -PI / 2, id: ['p_blouse', 'p_tee', 'p_lady', 'p_shirt'][i], k })), { q: 'acougue', u: -5.7, v: 13.9, h: 0, a: 0, id: 'p_worker', k: 0 }, { q: 'padeiro', u: 8.4, v: 14.1, h: 0, a: 0, id: 'p_office', k: 0 }, { q: 'locutor', u: -13.6, v: -12.1, h: 0.32, a: PI, id: 'p_florida', k: 0 }];
const AMARELA: Outfit = { 12: 0xffe100, 13: 0x14305c, 14: 0x1c1c20 }, BRANCA: Outfit = { 12: 0xf6f6f2, 13: 0xf6f6f2, 14: 0xe8e8e4 };
/** What people run for on the birthday, and where it lies. */
const BANCAS: [Txt, number, number][] = [[T('Picanha', 'Top sirloin', 'Picaña'), -5.7, 11.2], [T('Cerveja', 'Beer', 'Cerveza'), -16.9, -8.2], [T('Arroz', 'Rice', 'Arroz'), -9, -4.8], [T('Óleo de soja', 'Soya oil', 'Aceite de soja'), 0.6, -4.8], [T('Papel higiênico', 'Toilet paper', 'Papel higiénico'), 5.4, -4.8], [T('Refrigerante', 'Soda', 'Refresco'), 10.2, -4.8], [T('Pão francês', 'Bread rolls', 'Pan francés'), 8.4, 11.3], [T('Banana prata', 'Bananas', 'Bananas'), -15.6, 0.4], [T('Leite', 'Milk', 'Leche'), 23.6, -1], [T('Frango congelado', 'Frozen chicken', 'Pollo congelado'), 17.4, 2.4], [T('Café', 'Coffee', 'Café'), -1.8, 3.2], [T('Sabão em pó', 'Washing powder', 'Jabón en polvo'), 3, 3.2], [T('Feijão preto', 'Black beans', 'Frijoles negros'), -6.6, 3.2], [T('Tomate', 'Tomatoes', 'Tomates'), -20.3, -1.4]];
interface Banca { nome: Txt; u: number; v: number; resta: number }
type Ato = 'paga' | 'sai' | 'pega' | 'leva' | undefined;
interface Fregues { p: Person; /** places still to go to: u, v, seconds to stay there, what is done there */ r: [number, number, number, Ato?][]; u: number; v: number; /** where the present stretch began */ de: [number, number]; t: number; vel: number; faixa: number; voltas: number; k: number; /** how long somebody has been in the way; for how long nobody is */ para: number; livre: number; yaw: number; vx: number; vz: number; alvo: Banca | null }

export class Mercado {
  g: Game; L: Loja; gente: Fregues[] = []; /** the offers of the race that is on */ festa: Banca[] | null = null; correndo = false; private equipe: { p: Person | null; volta: number; t: number }[] = POSTOS.map(() => ({ p: null, volta: 0, t: 0 })); private c: number; private s: number; private fala = 14; private vez = 0; private dizendo = 0; private acesa = false; private bipe = 0; private chega = 0; /** nobody has looked in lately: the hall is peopled at once */ private vazia = true; private dito = -99;
  constructor(g: Game, L: Loja) { this.g = g; this.L = L; this.c = cos(L.r); this.s = sin(L.r); }
  mundo(u: number, v: number): [number, number] { return [this.L.x + u * this.c - v * this.s, this.L.z - u * this.s - v * this.c]; }
  local(x: number, z: number): [number, number] { const a = x - this.L.x, b = z - this.L.z; return [a * this.c - b * this.s, -(a * this.s + b * this.c)]; }
  /** Way to look for a direction in the hall. */
  private rumo(du: number, dv: number) { return Math.atan2(du, -dv) + this.L.r; }
  /** Somebody stands in the hall. */
  dentro(p: { x: number; y: number; z: number }) { const [u, v] = this.local(p.x, p.z); return abs(u) < LARG && abs(v) < FUNDO && p.y > this.L.y - 0.5 && p.y < this.L.y + ALTO; }

  // ---- trolleys
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run) return null; if (P.carrinho) return { name: ['Soltar o carrinho', 'Let go of the trolley', 'Soltar el carrito'], use: () => this.solta(), alt: null };
    const [u, v] = this.local(P.x, P.z), perto = (a: number, b: number, r: number) => hypot(u - a, v - b) < r; if (abs(P.y - this.L.y) < 1.2 && !g.police?.level && perto(-19, -20.4, 2.6)) return { name: ['Entrar na fila do Aniversário', 'Queue for the Birthday Sale', 'Entrar en la fila del Aniversario'], use: () => g.dir?.start(ANIVERSARIO), alt: null };
    const solto = g.debris.pieces.findIndex((q) => q.n.startsWith('carr_g') && hypot(q.b.p.x - P.x, q.b.p.z - P.z) < 1.6 && abs(q.b.p.y - P.y) < 1.4), fila = (abs(u + 23.2) < 1.3 && v > -15 && v < -10) || (abs(u - 2.75) < 3 && v > -33.6 && v < -22.4); if (solto < 0 && !fila) return null;
    return { name: ['Pegar um carrinho', 'Take a trolley', 'Tomar un carrito'], use: () => { P.carrinho = solto >= 0 ? (g.debris.pieces[solto].n as 'carr_gb') : 'carr_gb'; if (solto >= 0) g.debris.heal(solto); g.audio?.at('carrinho', P.x, P.y + 0.6, P.z, 0.7, 1, 24); }, alt: null };
  }
  /** Off it goes, with a push when one was running. */
  solta() { const g = this.g, P = g.player, n = P.carrinho; if (!n) return; P.carrinho = ''; const a = P.me.yaw, v = P.me.v, k = 1.35; g.debris.spawn(n, P.x + sin(a) * 1.02, P.y + 0.03, P.z + cos(a) * 1.02, { x: v.x * k, y: 0, z: v.z * k }, a); g.audio?.at('carrinho', P.x, P.y + 0.6, P.z, 0.8, 0.95, 28); }

  // ---- people
  private contrata(i: number) {
    const g = this.g, Q = POSTOS[i], [x, z] = this.mundo(Q.u, Q.v), y = this.L.y + Q.h, p = g.person(Q.id, x, y, z, Q.a + this.L.r, { ...(Q.q === 'caixa' || Q.q === 'locutor' ? AMARELA : BRANCA) }, 'civil'), e = g.peds!.add(p); p.andar = y; p.tone = 1; p.name = Q.q === 'locutor' ? 'locutor' : 'caixa'; e.stay = true; e.st = 'parado'; e.loop = ''; e.t = 1e9; p.an.loop = ''; p.an.ease(0); const q = this.equipe[i]; q.p = p; q.t = g.rnd() * 9;
    p.an.conviva = (r, dt) => { if (p.dead || p.down || p.gone || g.peds?.map.get(p)?.st !== 'parado') { p.an.conviva = undefined; return false; } q.t += dt; this.gesto(r, Q, q.t); return false; };
  }
  /** What the hands of each of them do. */
  private gesto(r: Rig, Q: Posto, t: number) {
    if (Q.q === 'caixa') { const on = this.gente.some((f) => f.k === Q.k && f.t > 0) || this.atendido === Q.k; if (!on) { for (const i of [0, 1]) { r.arm(i, 0.62, 0.1); r.elbow(i, 0.8); r.grip(i, 0.3); } return; } const f = (t * 0.72) % 1, s = f < 0.5 ? smooth(0, 0.5, f) : 1 - smooth(0.5, 1, f); /* the goods go over the glass, from the belt to the bags */ r.arm(1, 0.98, 0.42 - 0.55 * s, -0.25); r.elbow(1, 0.55 + 0.35 * s); r.grip(1, 0.6 - 0.3 * s); r.arm(0, 0.86, 0.34 - 0.2 * s, 0.2); r.elbow(0, 0.78); r.grip(0, 0.35); }
    else if (Q.q === 'acougue') { const f = (t * 1.35) % 1, bate = f < 0.62 ? smooth(0, 0.62, f) : 1 - smooth(0.62, 0.76, f), corta = t % 9 < 5.4 ? bate : 0.2; r.arm(1, 0.72 + 0.72 * corta, 0.08); r.elbow(1, 1.05 + 0.25 * corta); r.grip(1, 0.9); r.arm(0, 0.82, 0.16); r.elbow(0, 0.95); r.grip(0, 0.4); }
    else if (Q.q === 'padeiro') { const f = sin(t * 0.9), h = sin(t * 0.9 + 1.2); r.arm(1, 0.84 + 0.12 * f, 0.18 + 0.16 * h); r.elbow(1, 0.72 - 0.2 * f); r.grip(1, 0.45); r.arm(0, 0.84 - 0.12 * f, 0.18 - 0.16 * h); r.elbow(0, 0.72 + 0.2 * f); r.grip(0, 0.45); }
    else { const on = this.dizendo > 0, f = sin(t * 2.3); r.arm(1, 0.95, 0.12, -0.32); r.elbow(1, on ? 1.92 : 1.25); r.grip(1, 0.6); r.arm(0, on ? 0.9 + 0.45 * f : 0.22, 0.32 + (on ? 0.2 * h2(t) : 0)); r.elbow(0, on ? 0.75 + 0.3 * f : 0.3); r.grip(0, 0.2); }
  }
  /** The till that serves the player at the moment. */ atendido = -1;
  private novo(u: number, v: number, a: number, cheio = false): Fregues {
    const g = this.g, id = someone('vila', g.rnd), [x, z] = this.mundo(u, v), p = g.person(id, x, this.L.y, z, a, outfit(id, g.rnd), 'freguesia'), q: Fregues = { p, r: [], u, v, de: [u, v], t: 0, vel: id === 'p_old' || id === 'p_lady' ? 0.82 : 0.98 + g.rnd() * 0.3, faixa: 0, voltas: 1 + ((g.rnd() * 4) | 0), k: -1, para: 0, livre: 0, yaw: a, vx: 0, vz: 0, alvo: null }; p.andar = this.L.y; if (cheio) this.leva(q, 'carr_gc'); this.gente.push(q); return q;
  }
  private leva(q: Fregues, n: string) { q.p.an.hold = n ? 'carrinho' : ''; q.p.item = n; }
  /** Up one aisle and down another, with a halt at a shelf or two; when there is enough in the trolley, to the till and out. */
  private passeia(q: Fregues) {
    const g = this.g, R = q.r; q.de = [q.u, q.v]; if (q.voltas-- > 0) { const frente = q.v < 3, a = frente ? FRENTE : ATRAS, b = frente ? ATRAS : FRENTE; q.faixa = (q.faixa + 1 + ((g.rnd() * (CORREDOR.length - 1)) | 0)) % CORREDOR.length; const w = CORREDOR[q.faixa], S = [-1.2 + g.rnd() * 3.6, 3.4 + g.rnd() * 4].map((e) => (frente ? e : 6.2 - e)); R.push([w, a, 0]); for (const v of S) if (g.rnd() < 0.72) R.push([w, v, 1.8 + g.rnd() * 4.2]); R.push([w, b, 0]); return; }
    if (q.v > 3) { q.voltas = 1; this.passeia(q); q.voltas = 0; return; } const k = ABERTOS.map((n) => ({ n, f: this.gente.filter((f) => f.k === n).length + g.rnd() * 0.5 })).sort((a, b) => a.f - b.f)[0].n, [u, v] = caixa(k); q.k = k; R.push([u, FRENTE, 0], [u, v, 5 + g.rnd() * 5, 'paga'], [u, -11.8, 0], [15, -12.2, 0], [15, -19.5, 0], [8.4, -22, 0], [7.2, -26, 0.6, 'sai']);
  }
  /** Somebody comes in from the street and takes a trolley. */
  private entra() { const g = this.g, [x, z] = this.mundo(-19, -24), P = g.player.pos; if (hypot(x - P.x, z - P.z) < 45 && !g.unseen(x, this.L.y + 0.9, z, 1.6)) return; const q = this.novo(-19 + (g.rnd() - 0.5) * 3, -24, this.rumo(0, 1)); q.r.push([-19.4, -18, 0], [-21.6, -12.6, 1.2, 'leva'], [-21.6, -6.4, 0], [-10.4, FRENTE, 0]); }
  private feito(q: Fregues, a: Ato) {
    const g = this.g; if (a === 'leva') this.leva(q, 'carr_gb'); else if (a === 'paga') { q.k = -1; this.leva(q, 'carr_gc'); } else if (a === 'pega' && q.alvo) { if (q.alvo.resta > 1 || (q.alvo.resta > 0 && this.festa!.filter((b) => b.resta > 0).length > 7)) q.alvo.resta--; q.alvo = null; this.leva(q, 'carr_gc'); }
    else if (a === 'sai') { /* the trolley stays with the others; the shopper walks home like everybody else */ this.leva(q, ''); this.gente.splice(this.gente.indexOf(q), 1); q.p.tag = 'civil'; q.p.watch(null); const e = g.peds?.add(q.p); if (e) { e.st = 'desvia'; e.t = -1; } }
  }
  /** Somebody is right ahead: another shopper, or the player. */
  private preso(q: Fregues, du: number, dv: number): boolean { const em = (u: number, v: number, l: number) => { const a = u - q.u, b = v - q.v, f = a * du + b * dv; return f > 0.1 && f < l && abs(a * dv - b * du) < 0.6; }, P = this.g.player; if (!P.auto && abs(P.y - this.L.y) < 1.5) { const [u, v] = this.local(P.x, P.z); if (em(u, v, 2)) return true; } return this.gente.some((o) => o !== q && em(o.u, o.v, this.correndo ? 1.2 : 2.1)); }
  private anda(q: Fregues, dt: number) {
    const p = q.p, W = q.r[0]; let mu = 0, mv = 0; q.livre -= dt; if (q.t > 0) { q.t -= dt; if (W && q.t <= 0) { q.r.shift(); q.de = [q.u, q.v]; p.watch(null); this.feito(q, W[3]); if (p.tag === 'civil') return; } }
    else if (W) {
      const a = W[0] - q.de[0], b = W[1] - q.de[1], n = hypot(a, b) || 1, k = W[3] || this.correndo ? 0 : 0.4, tu = W[0] + (b / n) * k, tv = W[1] - (a / n) * k, du = tu - q.u, dv = tv - q.v, l = hypot(du, dv); // everybody keeps to the right
      if (l < 0.2) { if (W[2] > 0) { q.t = W[2]; const lado = q.p.n % 2 ? 1 : -1, [x, z] = this.mundo(q.u + (W[3] === 'paga' ? 1.8 : lado * 1.5), q.v); p.watch({ x, y: this.L.y + 1.25, z }); } else { q.r.shift(); q.de = [q.u, q.v]; this.feito(q, W[3]); if (p.tag === 'civil') return; } }
      else { let v = q.vel * clamp(l / 0.7, 0.45, 1); if (q.livre <= 0 && this.preso(q, du / l, dv / l)) { v = 0; if ((q.para += dt) > (this.correndo ? 0.5 : 1.7)) { q.para = 0; q.livre = 1.5; } } else q.para = Math.max(0, q.para - dt); const e = Math.min(l, v * dt); mu = (du / l) * e; mv = (dv / l) * e; q.u += mu; q.v += mv; }
    } else if (this.festa) this.busca(q); else this.passeia(q);
    const [x, z] = this.mundo(q.u, q.v), i = 1 / Math.max(dt, 1e-4), wx = (mu * this.c - mv * this.s) * i, wz = (-mu * this.s - mv * this.c) * i, k = Math.min(1, dt * 8); q.vx += (wx - q.vx) * k; q.vz += (wz - q.vz) * k; if (hypot(q.vx, q.vz) > 0.25) q.yaw += clamp(wrapPi(Math.atan2(q.vx, q.vz) - q.yaw), -dt * 4.2, dt * 4.2); else if (q.t > 0 && W?.[3] === 'paga') q.yaw += wrapPi(this.rumo(0.35, -1) - q.yaw) * k;
    p.p.x = x; p.p.y = this.L.y; p.p.z = z; p.v.x = q.vx; p.v.z = q.vz; p.yaw = q.yaw; p.andar = this.L.y; p.an.loop = '';
  }
  /** Shots, or worse: trolleys are left where they are and everybody runs. */
  susto(x: number, z: number, r: number) { const g = this.g; for (const q of [...this.gente]) { if (hypot(q.p.p.x - x, q.p.p.z - z) > r || q.p.down) continue; this.leva(q, ''); q.p.tag = 'civil'; q.p.watch(null); this.gente.splice(this.gente.indexOf(q), 1); const e = g.peds?.add(q.p); if (e) { e.st = 'foge'; e.t = 9; e.tx = x; e.tz = z; } } }
  private desfaz(tudo: boolean) { const g = this.g; for (const q of this.gente) g.dismiss(q.p); this.gente.length = 0; if (tudo) for (const e of this.equipe) { if (e.p && !e.p.gone) g.dismiss(e.p); e.p = null; e.volta = 0; } this.vazia = tudo; }

  // ---- the birthday
  /** The queue before the doors, the couple in the first row. */
  forma() {
    const g = this.g; this.desfaz(false); this.correndo = false; this.festa = BANCAS.map(([nome, u, v]) => ({ nome, u, v, resta: 2 + ((g.rnd() * 3) | 0) })); const n = Math.min(9, Math.max(4, g.crowd.left - 6)); let k = 0;
    for (let f = 0; f < 4 && k < n; f++) for (const e of [-1, 0, 1]) { if ((f === 0 && e === 0) || k >= n) continue; const q = this.novo(-19 + e * 1.5 + (g.rnd() - 0.5) * 0.3, -19.3 - 2.15 * f, this.rumo(0, 1)); q.vel = 3 + g.rnd() * 1.1; q.t = 1e9; this.leva(q, 'carr_gb'); k++; }
  }
  larga() { this.correndo = true; for (const q of this.gente) { q.t = 0; q.r = [[-16.4 + (this.g.rnd() - 0.5), -13.6, 0], [-16.3, -7.4, 0], [-15.2, FRENTE, 0]]; q.de = [q.u, q.v]; } }
  /** To another offer: along the tills, up an aisle when it lies at the back. */
  private busca(q: Fregues) { const g = this.g, L = this.festa!.filter((b) => b.resta > 0), b = L[(g.rnd() * L.length) | 0]; q.de = [q.u, q.v]; if (!b) { q.t = 2; return; } const perto = (u: number) => CORREDOR.reduce((a, c) => (abs(c - u) < abs(a - u) ? c : a)); if (q.v > 9) { const w = perto(b.u); q.r.push([w, ATRAS, 0], [w, FRENTE, 0]); } else if (q.v > -4.4) q.r.push([q.u, FRENTE, 0]); if (b.v > 9) { const w = perto(b.u); q.r.push([w, FRENTE, 0], [w, ATRAS, 0]); } else q.r.push([b.u, FRENTE, 0]); q.r.push([b.u + (g.rnd() - 0.5) * 0.7, b.v + (g.rnd() - 0.5) * 0.4, 0.9, 'pega']); q.alvo = b; }
  termina() { this.festa = null; this.correndo = false; this.g.player.carrinho = ''; for (const q of this.gente) { q.vel = 1 + this.g.rnd() * 0.25; q.r.length = 0; q.t = 0; q.alvo = null; q.voltas = (this.g.rnd() * 3) | 0; if (q.v < -13) { q.r.push([-16.4, -14, 0], [-16.3, -7.4, 0], [-10.4, FRENTE, 0]); } else if (q.v > -4.4 && q.v < 9) q.r.push([q.u, FRENTE, 0]); q.de = [q.u, q.v]; } }

  // ---- what is said
  /** The man with the microphone. */
  diz(l: Txt) { const g = this.g, i = POSTOS.length - 1, p = this.equipe[i].p, voz = g.audio?.dub.secs('locutor', l[0]) ?? 0, t = Math.max(1.4 + tr(l).length * 0.052, voz + 0.2); this.dizendo = t; this.fala = t + 20 + g.rnd() * 18; const [x, z] = this.mundo(-13.6, -12.6); if (!this.correndo) g.audio?.at('dingdong', x, this.L.y + 2.6, z, 0.5, 1, 60); p?.say(t, l[0]); g.hud?.line(tr(T('Locutor', 'Announcer', 'Locutor')), tr(l), '#ffe100', t + 0.4); if (voz) g.audio?.speak('locutor', l[0], p, t); }
  /** The clerk at the till where the player is. */
  atende(k = -1) { const g = this.g; if (g.time - this.dito < 7) return; const e = this.equipe[this.atendido >= 0 ? ABERTOS.indexOf(this.atendido) : 2], p = e?.p; if (!p || p.gone || p.down) return; this.dito = g.time; const l = CAIXA[k >= 0 ? k : (g.rnd() * CAIXA.length) | 0], voz = g.audio?.dub.secs('caixa', l[0]) ?? 0, t = Math.max(1.2 + tr(l).length * 0.05, voz); p.say(t, l[0]); g.hud?.line(tr(T('Caixa', 'Till', 'Caja')), tr(l), '#ffe100', t + 0.3); if (voz) g.audio?.speak('caixa', l[0], p, t); }

  update(dt: number) {
    const g = this.g, L = this.L, P = g.player, d = hypot(P.x - L.x, P.z - L.z), na = g.dir?.run?.def === ANIVERSARIO; if (this.festa && !na) this.termina(); this.luz(d < 130); if (P.carrinho && (P.auto || P.me.down || P.walker.mode !== 'chao')) this.solta();
    if (d > 95 || (g.dir?.run?.film ?? false)) { if (d > 110 && (this.gente.length || this.equipe.some((e) => e.p))) this.desfaz(true); return; } if (!g.peds) return; g.audio?.dub.prepare('guanabelo'); this.dizendo -= dt;
    // the staff: one after the other, whoever was chased away comes back later
    for (let i = 0; i < POSTOS.length; i++) { const e = this.equipe[i], p = e.p; if (p) { const s = p.gone ? null : g.peds.map.get(p); if (!s || p.dead || s.st !== 'parado') { e.p = null; e.volta = g.time + (p.gone && !p.dead ? 4 : 90); if (s) s.stay = false; } continue; } if (g.time < e.volta || g.crowd.left < 5) continue; const [x, z] = this.mundo(POSTOS[i].u, POSTOS[i].v); if (e.volta > 0 && d < 45 && !g.unseen(x, L.y + 0.9, z, 1.4)) continue; this.contrata(i); break; }
    // the shoppers: some are there already when one arrives
    if (!this.festa) { const n = Math.min(8, Math.floor((g.crowd.left + this.gente.length) / 4)); if (this.vazia) { this.vazia = false; for (let i = 0; i < n; i++) { const f = i % CORREDOR.length, up = g.rnd() < 0.5, v = -1.5 + g.rnd() * 9, q = this.novo(CORREDOR[f] + (up ? 0.4 : -0.4), v, this.rumo(0, up ? 1 : -1), g.rnd() < 0.5); if (!q.p.item) this.leva(q, 'carr_gb'); q.faixa = f; q.r.push([CORREDOR[f], up ? ATRAS : FRENTE, 0]); } } else if (this.gente.length < n && (this.chega -= dt) < 0) { this.chega = 4 + g.rnd() * 5; this.entra(); } }
    for (const q of [...this.gente]) { if (q.p.gone) this.gente.splice(this.gente.indexOf(q), 1); else if (q.p.down || q.p.dead) { this.leva(q, ''); this.gente.splice(this.gente.indexOf(q), 1); q.p.tag = 'civil'; g.peds.add(q.p); } else this.anda(q, dt); }
    // beeps of the scanners
    if ((this.bipe -= dt) < 0) { this.bipe = 0.55 + g.rnd() * 0.5; const l = [...this.gente.filter((q) => q.k >= 0 && q.t > 0).map((q) => q.k), ...(this.atendido >= 0 ? [this.atendido] : [])]; if (l.length) { const [u, v] = caixa(l[(g.rnd() * l.length) | 0]), [x, z] = this.mundo(u + 1, v - 0.5); g.audio?.at('bipe', x, L.y + 1, z, 0.35, 1, 26); } }
    if (!na && !g.dir?.run && d < 34 && this.dentro(P.me.p) && this.equipe[POSTOS.length - 1].p && (this.fala -= dt) < 0) this.diz(LOCUTOR[this.vez++ % LOCUTOR.length]);
  }
  /** Inside, the lamps of the hall rule instead of the sky, and no rain falls. */
  private luz(perto: boolean) {
    const g = this.g, L = this.L, Q = U.uInQ.value as Vector4; if (g.predios.casa) { this.acesa = false; return; } if (!perto) { if (this.acesa) { Q.set(0, 0, 0, 0); this.acesa = false; } return; }
    const e = (0.92 / Math.max(0.3, g.expo)) * g.apagao.claridade(L.x, L.z); (U.uInP.value as Vector4).set(L.x, L.y + ALTO / 2 - 0.03, L.z, this.c); Q.set(LARG, ALTO / 2 + 0.04, FUNDO, this.s); (U.uInA.value as Vector3).set(e, e * 0.985, e * 0.95); this.acesa = true;
  }
}
const h2 = (t: number) => sin(t * 1.7 + 0.6);

/** Six offers before they are gone, then to the till. */
function* corrida(m: Run): Flow {
  const g = m.g, P = g.player, M = g.mercado!, N = 6, L = M.L; g.hud?.fade(1, 0.35); yield 0.45; P.gun = 'punho'; const [x, z] = M.mundo(-19, -19.3), a = PI + L.r; m.put(x, z, a, L.y); M.forma(); P.carrinho = 'carr_gb'; P.control = false; g.cam.snap(a); g.hud?.fade(0, 0.5);
  m.goal(['As portas vão abrir. Segure firme o carrinho.', 'The doors are about to open. Hold on to your trolley.', 'Las puertas van a abrir. Sujeta bien el carrito.']); M.diz(FESTA.fila); yield 2.6; for (const n of [3, 2, 1]) { g.hud?.toast(String(n), ['Aniversário Guanabelo', 'Guanabelo Birthday Sale', 'Aniversario Guanabelo'], 'lugar'); g.audio?.ui('contagem'); yield 0.85; }
  P.control = true; g.audio?.ui('largada'); g.audio?.music('corrida'); M.larga(); M.diz(FESTA.abriu); const F = M.festa!, livres = [...F].sort(() => g.rnd() - 0.5), falta = livres.splice(0, N), t0 = m.t; let n = 0, avisou = false; m.timer(84, ['Ofertas até', 'Offers end in', 'Ofertas hasta'], ['As ofertas acabaram antes de você.', 'The offers ran out before you did.', 'Las ofertas se acabaron antes que tú.']);
  const em = (b: Banca) => { const [u, v] = M.mundo(b.u, b.v); return { x: u, y: L.y, z: v }; }, K = new Map(falta.map((b) => [b, m.mark(em(b), 'item', 1.4, true)])), lista = () => m.goal(fmt(['Encha o carrinho: {l} ({n}/{N})', 'Fill the trolley: {l} ({n}/{N})', 'Llena el carrito: {l} ({n}/{N})'], { l: falta.map((b) => tr(b.nome)).join(', '), n, N })); lista();
  while (n < N) {
    for (const b of [...falta]) {
      const q = em(b); if (!P.auto && !P.me.down && hypot(P.x - q.x, P.z - q.z) < 1.55 && abs(P.y - q.y) < 1.5) { falta.splice(falta.indexOf(b), 1); m.unmark(K.get(b)); n++; if (n > 1) P.carrinho = 'carr_gc'; g.audio?.ui('item'); g.hud?.toast(b.nome, fmt(['No carrinho: {n} de {N}', 'In the trolley: {n} of {N}', 'En el carrito: {n} de {N}'], { n, N }), 'item'); lista(); }
      else if (b.resta <= 0) { const o = livres.filter((e) => e.resta > 1).sort((e, f) => f.resta - e.resta)[0]; if (!o) { b.resta = 1; continue; } livres.splice(livres.indexOf(o), 1); falta[falta.indexOf(b)] = o; m.unmark(K.get(b)); K.set(o, m.mark(em(o), 'item', 1.4, true)); g.hud?.toast(fmt(['Acabou: {a}', 'Sold out: {a}', 'Se acabó: {a}'], { a: tr(b.nome) }), fmt(['Leve no lugar: {b}', 'Take this instead: {b}', 'Lleva en su lugar: {b}'], { b: tr(o.nome) }), 'mensagem'); lista(); }
    }
    if (!avisou && (m.clock as { left: number } | null) && (m.clock as { left: number }).left < 32) { avisou = true; M.diz(FESTA.corre); } yield 0;
  }
  const [cu, cv] = caixa(3), [cx, cz] = M.mundo(cu, cv); yield* m.reach({ x: cx, y: L.y, z: cz }, 1.5, ['Carrinho cheio! Passe no caixa 4.', 'Trolley full! Go to till 4.', '¡Carrito lleno! Pasa por la caja 4.'], { foot: true });
  const left = (m.clock as { left: number } | null)?.left ?? 0, t = Math.round(m.t - t0); m.clock = null; M.atendido = 3; m.bag.bonus = 80 + Math.round(left * 4); const s = g.dir?.save; if (s) { const o = s.races.aniversario; if (o === undefined || t < o) { s.races.aniversario = t; if (o !== undefined) g.hud?.toast(['Recorde pessoal', 'Personal best', 'Récord personal'], '', 'recorde'); } }
  M.diz(FESTA.acabou); g.hud?.toast(fmt(['Compra fechada em {t} s', 'Shopping done in {t} s', 'Compra cerrada en {t} s'], { t }), fmt(['Você economizou {v}', 'You saved {v}', 'Ahorraste {v}'], { v: money(m.bag.bonus) }), 'bonus'); g.audio?.music(null); yield 2.4; M.atendido = -1; P.carrinho = '';
}
export const ANIVERSARIO: Def = { id: 'aniversario', n: 0, title: ['Aniversário Guanabelo', 'Guanabelo Birthday Sale', 'Aniversario Guanabelo'], who: 'povo', at: 'merc_entrada', brief: ['As portas abrem e a cidade inteira corre. Encha o carrinho antes que as ofertas acabem.', 'The doors open and the whole city runs. Fill your trolley before the offers are gone.', 'Se abren las puertas y corre toda la ciudad. Llena el carrito antes de que se acaben las ofertas.'], reward: 0, need: [], stages: [corrida], par: 55, side: true };

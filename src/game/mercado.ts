// The great supermarket: clerks at their tills, shoppers who push trolleys up one aisle and down the next, a man with a microphone, light in the hall at every hour, trolleys anybody may take for a run, and the birthday of the house, when the doors open and the whole city races for the offers.
import type { Vector3, Vector4 } from 'three';
import { clamp, hypot, smooth, wrapPi } from '../core/math.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { U } from '../gfx/materials.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Outfit } from '../gfx/crowd.ts';
import type { Person } from '../actors/person.ts';
import type { Rig } from '../actors/rig.ts';
import type { Assento } from '../actors/motion.ts';
import type { Piece } from '../physics/debris.ts';
import type { Inst } from '../world/layout.ts';
import { CIDADE } from '../world/map.ts';
import { CAIXA, GRITOS, LOCUTOR, NA_FILA } from './locutor.ts';
import { ANIVERSARIO, BELEZA } from './desafios.ts';
import type { Game } from './game.ts';

/** The middle of the hall on its floor, and its turn. */
export interface Loja { x: number; y: number; z: number; r: number }
const T = (a: string, b: string, c: string): Txt => [a, b, c], { PI, sin, cos, abs } = Math;
/* The hall from above: u to the right for somebody who looks at it from the street, v from the street to the back. Half its size, its height. */
const LARG = 25.62, FUNDO = 16.12, ALTO = 5.32;
/** The aisles, the way along the tills and the one along the meat and the bread. */
const CORREDOR = [-10.4, -6.6, -1.8, 3, 7.8, 12.3], FRENTE = -5.3, ATRAS = 11;
/** Where one stands at till k. */
export const caixa = (k: number): [number, number] => [-8.6 + 3.3 * k - 1.05, -8.2];
type Papel = 'caixa' | 'acougue' | 'padeiro' | 'locutor';
interface Posto { q: Papel; u: number; v: number; h: number; a: number; id: string; k: number }
/** Seven tills, four of them open. */
const ABERTOS = [0, 2, 3, 5], POSTOS: Posto[] = [...ABERTOS.map((k, i): Posto => ({ q: 'caixa', u: -8.6 + 3.3 * k + 0.76, v: -8.7, h: 0.04, a: -PI / 2, id: ['p_blouse', 'p_tee', 'p_lady', 'p_shirt'][i], k })), { q: 'acougue', u: -5.7, v: 13.9, h: 0, a: 0, id: 'p_tee' /* all in white: the worker comes with a hard hat */, k: 0 }, { q: 'padeiro', u: 8.4, v: 14.1, h: 0, a: 0, id: 'p_office', k: 0 }, { q: 'locutor', u: -13.6, v: -12.1, h: 0.32, a: PI, id: 'p_florida', k: 0 }];
const AMARELA: Outfit = { 12: 0xffe100, 13: 0x14305c, 14: 0x1c1c20 }, BRANCA: Outfit = { 12: 0xf6f6f2, 13: 0xf6f6f2, 14: 0xe8e8e4 };
/** Everything in and before the hall that stands in the way: middle, half its width, half its depth. */
const MOVEIS: [number, number, number, number][] = [
  ...[-9, -4.2, 0.6, 5.4, 10.2].flatMap((u): [number, number, number, number][] => [[u, 2.9, 0.46, 5.5], [u, -3.55, 0.7, 0.55], [u, 9.35, 0.7, 0.55]]), ...[-11.6, 14.4].flatMap((u): [number, number, number, number][] => [[u, -4.6, 0.28, 0.28], [u, 9.8, 0.28, 0.28]]), ...Array.from({ length: 7 }, (_, k): [number, number, number, number] => [-8.6 + 3.3 * k, -8.45, 0.55, 1.85]),
  [-5.7, 12.6, 6.7, 0.5], [8.3, 12.7, 4.7, 0.5], [25.5, 4.8, 0.51, 8.8], [19.4, 5, 0.95, 7.3], [-22.6, -1.6, 0.6, 1.8], [-22.6, 2.6, 0.6, 1.8], [-22.6, 6.8, 0.6, 1.8], [-17.8, 0.4, 1.2, 1.8], [-17.8, 5.6, 1.2, 1.8], [-14, 3, 0.75, 0.75], [-19, -8.2, 1.1, 0.8], [-13.6, -12.4, 1.2, 1], [-24.15, -12.4, 0.8, 1.7], [21.5, -13.6, 2.15, 0.5],
  [-24, -16.5, 2, 0.25], [-2, -16.5, 14, 0.25], [22, -16.5, 4, 0.25], ...[-21.5, -13.5, -5.5, 2.5, 10.5, 18.5].map((u): [number, number, number, number] => [u, -20.3, 0.25, 0.25]),
];
/** Is there room for somebody? */
export const cabe = (u: number, v: number, r = 0.28) => abs(u) < 25.7 - r && v < 14 && !MOVEIS.some(([a, b, w, d]) => abs(u - a) < w + r && abs(v - b) < d + r);
/** What people run for on the birthday, where it lies, and what falls on the floor when they fight over it. */
const BANCAS: [Txt, number, number, string?][] = [[T('Picanha', 'Top sirloin', 'Picaña'), -5.7, 11.2, 'g_picanha'], [T('Cerveja', 'Beer', 'Cerveza'), -16.9, -8.2, 'g_lata'], [T('Arroz', 'Rice', 'Arroz'), -9, -4.8, 'g_arroz'], [T('Óleo de soja', 'Soya oil', 'Aceite de soja'), 0.6, -4.8, 'g_oleo'], [T('Papel higiênico', 'Toilet paper', 'Papel higiénico'), 5.4, -4.8, 'g_rolo'], [T('Refrigerante', 'Soda', 'Refresco'), 10.2, -4.8, 'g_lata'], [T('Pão francês', 'Bread rolls', 'Pan francés'), 8.4, 11.3], [T('Banana prata', 'Bananas', 'Bananas'), -15.6, 0.4], [T('Leite', 'Milk', 'Leche'), 23.6, -1], [T('Frango congelado', 'Frozen chicken', 'Pollo congelado'), 17.4, 2.4, 'g_picanha'], [T('Café', 'Coffee', 'Café'), -1.8, 3.2], [T('Sabão em pó', 'Washing powder', 'Jabón en polvo'), 3, 3.2], [T('Feijão preto', 'Black beans', 'Frijoles negros'), -6.6, 3.2, 'g_arroz'], [T('Tomate', 'Tomatoes', 'Tomates'), -20.3, -1.4]];
/** Things that lie about after a tussle. */
const COISAS = ['g_rolo', 'g_arroz', 'g_lata', 'g_oleo', 'g_picanha', 'g_xampu'];
export interface Banca { nome: Txt; u: number; v: number; resta: number; /** the model of it */ g?: string; /** somebody has the last one in their arms */ dono?: Fregues | null }
/** 'reto': on the line itself, as through a door */
type Ato = 'paga' | 'sai' | 'pega' | 'leva' | 'segura' | 'reto' | undefined;
export interface Fregues { p: Person; /** places still to go to: u, v, seconds to stay there, what is done there */ r: [number, number, number, Ato?][]; u: number; v: number; /** where the present stretch began */ de: [number, number]; t: number; vel: number; faixa: number; voltas: number; k: number; /** how long somebody has been in the way; for how long nobody is */ para: number; livre: number; yaw: number; vx: number; vz: number; alvo: Banca | null; /** how far to the right of the line it runs: a crowd does not go in single file */ lado: number; /** seconds of peace before it bumps into somebody again */ calma: number; /** trips over the threshold; seconds on the floor */ tropeca: boolean; caido: number }

export class Mercado {
  g: Game; L: Loja; gente: Fregues[] = []; /** the offers of the race that is on */ festa: Banca[] | null = null; correndo = false; private equipe: { p: Person | null; volta: number; t: number }[] = POSTOS.map(() => ({ p: null, volta: 0, t: 0 })); private c: number; private s: number; private fala = 14; private vez = 0; private dizendo = 0; private acesa = false; private casa: Inst | null = null; private bipe = 0; private chega = 0; /** nobody has looked in lately: the hall is peopled at once */ private vazia = true; private dito = -99; /** a challenge begins at the shop itself, without the television */ direto = false; /** how loud the crowd is, 0…1 */ barulho = 0; /** shoves the player has taken in this race */ golpes = 0; private mudo = 0; private aperto = 0; private cotovelada = 0; private chao: Piece[] = []; private tedio = 0;
  constructor(g: Game, L: Loja) { this.g = g; this.L = L; this.c = cos(L.r); this.s = sin(L.r); }
  mundo(u: number, v: number): [number, number] { return [this.L.x + u * this.c - v * this.s, this.L.z - u * this.s - v * this.c]; }
  local(x: number, z: number): [number, number] { const a = x - this.L.x, b = z - this.L.z; return [a * this.c - b * this.s, -(a * this.s + b * this.c)]; }
  /** Way to look for a direction in the hall. */
  private rumo(du: number, dv: number) { return Math.atan2(du, -dv) + this.L.r; }
  /** Somebody stands in the hall. */
  dentro(p: { x: number; y: number; z: number }) { const [u, v] = this.local(p.x, p.z); return abs(u) < LARG && abs(v) < FUNDO && p.y > this.L.y - 0.5 && p.y < this.L.y + ALTO; }

  // ---- trolleys
  offer(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao') return null; if (this.correndo) return this.cotovelo(); if (g.dir?.run) return null; if (P.carrinho) return { name: ['Soltar o carrinho', 'Let go of the trolley', 'Soltar el carrito'], use: () => this.solta(), alt: null };
    const [u, v] = this.local(P.x, P.z), perto = (a: number, b: number, r: number) => hypot(u - a, v - b) < r; if (abs(P.y - this.L.y) < 1.2 && !g.police?.level && perto(-19, -20.4, 2.6)) return { name: ['Entrar na fila do Aniversário', 'Queue for the Birthday Sale', 'Entrar en la fila del Aniversario'], use: () => { this.direto = true; g.dir?.start(ANIVERSARIO); }, alt: null };
    if (abs(P.y - this.L.y) < 1.2 && !g.police?.level && perto(-12.6, -7.6, 1.9)) return { name: ['Semana da Beleza: começar', 'Beauty Week: start', 'Semana de la Belleza: empezar'], use: () => { this.direto = true; g.dir?.start(BELEZA); }, alt: null };
    const S = g.lay.spots.casa_sofa; if (S && !g.police?.level && hypot(P.x - S.x, P.z - S.z) < 1.9 && abs(P.y - S.y) < 1.2) return { name: ['Ver televisão', 'Watch television', 'Ver la televisión'], use: () => this.liga(), alt: null };
    const solto = g.debris.pieces.findIndex((q) => q.n.startsWith('carr_g') && hypot(q.b.p.x - P.x, q.b.p.z - P.z) < 1.6 && abs(q.b.p.y - P.y) < 1.4), fila = (abs(u + 23.2) < 1.3 && v > -15 && v < -10) || (abs(u - 2.75) < 3 && v > -33.6 && v < -22.4); if (solto < 0 && !fila) return null;
    return { name: ['Pegar um carrinho', 'Take a trolley', 'Tomar un carrito'], use: () => { P.carrinho = solto >= 0 ? (g.debris.pieces[solto].n as 'carr_gb') : 'carr_gb'; if (solto >= 0) g.debris.heal(solto); g.audio?.at('carrinho', P.x, P.y + 0.6, P.z, 0.7, 1, 24); }, alt: null };
  }
  /** Off it goes, with a push when one was running. */
  solta() { const g = this.g, P = g.player, n = P.carrinho; if (!n) return; P.carrinho = ''; const a = P.me.yaw, v = P.me.v, k = 1.35; g.debris.spawn(n, P.x + sin(a) * 1.02, P.y + 0.03, P.z + cos(a) * 1.02, { x: v.x * k, y: 0, z: v.z * k }, a); g.audio?.at('carrinho', P.x, P.y + 0.6, P.z, 0.8, 0.95, 28); }

  /** The next commercial: the week of beauty first, then the birthday, then in turn. */
  private liga() { const D = this.g.dir, f = D?.save.flags; if (!D || !f) return; const q = !f.tv_beleza ? BELEZA : !f.tv_aniversario ? ANIVERSARIO : (f.tv = 1 - (f.tv ?? 0)) ? BELEZA : ANIVERSARIO; this.direto = false; f['tv_' + q.id] = 1; D.start(q); }
  /** Out of nowhere: a while after they came to town the couple is on the sofa, and there it comes. Once for each commercial. */
  private chama(dt: number) {
    const g = this.g, P = g.player, D = g.dir, f = D?.save.flags; if (!D || !f || !g.lay.spots.casa_sofa) return; if (f.desafio && !D.run && !D.quiet && P.control && !P.locked && !P.me.down && !g.embarcado) { /* chosen in the list of the cities */ const q = f.desafio === 2 ? ANIVERSARIO : BELEZA; delete f.desafio; g.police?.clear(true); f['tv_' + q.id] = 1; this.direto = false; D.start(q); return; } if (f.tv_beleza && f.tv_aniversario) return; if (D.run || P.auto || P.locked || !P.control || P.me.down || P.walker.mode !== 'chao' || g.police?.level || g.par?.p.down || g.embarcado || P.carrinho || D.offers.length || P.y > g.ter.y(P.x, P.z) + 7 || P.walker.speed > 3.6 || g.hud?.asking) return; { /* never in the middle of a match */ const E = CIDADE.estadio; if (E && hypot(P.x - E.x, P.z - E.z) < 100) return; } this.tedio += dt; if (this.tedio > (f.tv_beleza ? 260 : 80)) { this.tedio = 0; this.liga(); }
  }

  // ---- the sofa
  /** Half the way between the two on the sofa. */ readonly assento = 0.47; sofa = false;
  /** Both sit down in front of the television next door. */
  senta() { const g = this.g, P = g.player, q = g.par, W = P.walker; this.sofa = true; P.locked = true; P.carrinho = ''; if (P.auto) P.leave(true); if (q?.away) { const S = g.lay.spots.casa_sofa; q.beside(S.x, S.y, S.z, S.r); } W.enable(false); W.mode = 'preso'; P.me.an.crouch = 0; P.me.an.assento = SOFA; P.me.an.ease(0); if (q) { q.solta(); q.stay = true; q.p.an.assento = SOFA; q.p.an.ease(0); } this.noSofa(); }
  private noSofa() {
    const g = this.g, P = g.player, q = g.par?.p, S = g.lay.spots.casa_sofa, l = (P.me.id === 'nando' ? 1 : -1) * this.assento, c = cos(S.r), s = sin(S.r), em = (k: number) => ({ x: S.x + c * k, y: S.y, z: S.z - s * k }), a = em(-l), b = em(l); Object.assign(P.walker.p, a); Object.assign(P.walker.p0, a); P.walker.yaw = S.r; P.walker.mode = 'preso'; P.me.yaw = S.r; P.me.an.loop = 'sentado'; if (q && !q.gone) { Object.assign(q.p, b); q.yaw = S.r; q.andar = b.y; q.an.loop = 'sentado'; q.an.crouch = 0; g.par!.actor.loop = 'sentado'; g.par!.actor.goal = null; g.par!.actor.yaw = S.r; }
  }
  /** Up again, before the front door. */
  levanta() { const g = this.g, P = g.player, q = g.par, E = g.lay.spots.casa_porta, y = g.phys.floor(E.x, E.z, E.y + 1.2) + 0.03; this.sofa = false; P.locked = false; P.me.an.loop = ''; P.me.an.assento = null; P.warp(E.x, y, E.z, E.r); if (q) { q.stay = false; q.actor.loop = ''; q.actor.yaw = null; q.p.an.assento = null; q.p.andar = null; q.beside(E.x - cos(E.r) * 1.1, y, E.z + sin(E.r) * 1.1, E.r); } }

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
    const g = this.g, id = someone('vila', g.rnd), [x, z] = this.mundo(u, v), p = g.person(id, x, this.L.y, z, a, outfit(id, g.rnd), 'freguesia'), q: Fregues = { p, r: [], u, v, de: [u, v], t: 0, vel: id === 'p_old' || id === 'p_lady' ? 0.82 : 0.98 + g.rnd() * 0.3, faixa: 0, voltas: 1 + ((g.rnd() * 4) | 0), k: -1, para: 0, livre: 0, yaw: a, vx: 0, vz: 0, alvo: null, lado: 0, calma: 1 + g.rnd() * 2, tropeca: false, caido: 0 }; p.andar = this.L.y; if (cheio) this.leva(q, 'carr_gc'); this.gente.push(q); return q;
  }
  private leva(q: Fregues, n: string) { q.p.an.hold = n ? 'carrinho' : ''; q.p.item = n; }
  /** Goods in both arms, the way one runs without a trolley. */
  private abraca(q: Fregues, n: string) { q.p.an.hold = 'caixa'; q.p.item = n; }
  /** Up one aisle and down another, with a halt at a shelf or two; when there is enough in the trolley, to the till and out. */
  private passeia(q: Fregues) {
    const g = this.g, R = q.r; q.de = [q.u, q.v]; if (q.voltas-- > 0) { const frente = q.v < 3, a = frente ? FRENTE : ATRAS, b = frente ? ATRAS : FRENTE; q.faixa = (q.faixa + 1 + ((g.rnd() * (CORREDOR.length - 1)) | 0)) % CORREDOR.length; const w = CORREDOR[q.faixa], S = [-1.2 + g.rnd() * 3.6, 3.4 + g.rnd() * 4].map((e) => (frente ? e : 6.2 - e)); R.push([w, a, 0]); for (const v of S) if (g.rnd() < 0.72) R.push([w, v, 1.8 + g.rnd() * 4.2]); R.push([w, b, 0]); return; }
    if (q.v > 3) { q.voltas = 1; this.passeia(q); q.voltas = 0; return; } const k = ABERTOS.map((n) => ({ n, f: this.gente.filter((f) => f.k === n).length + g.rnd() * 0.5 })).sort((a, b) => a.f - b.f)[0].n, [u, v] = caixa(k); q.k = k; R.push([u, FRENTE, 0], [u, v, 5 + g.rnd() * 5, 'paga'], [u, -11.8, 0], [15, -12.2, 0], [15, -19.5, 0], [8.4, -22, 0], [7.2, -26, 0.6, 'sai']);
  }
  /** Somebody comes in from the street and takes a trolley. */
  private entra() { const g = this.g, [x, z] = this.mundo(-19, -24), P = g.player.pos; if (hypot(x - P.x, z - P.z) < 45 && !g.unseen(x, this.L.y + 0.9, z, 1.6)) return; const q = this.novo(-19 + (g.rnd() - 0.5) * 3, -24, this.rumo(0, 1)); q.r.push([-19.4, -18, 0], [-21.6, -12.6, 1.2, 'leva'], [-21.6, -6.4, 0], [-10.4, FRENTE, 0]); }
  private feito(q: Fregues, a: Ato) {
    const g = this.g; if (a === 'leva') this.leva(q, 'carr_gb'); else if (a === 'paga') { q.k = -1; this.leva(q, 'carr_gc'); } else if (a === 'pega' && q.alvo) { if (q.alvo.resta > 1 || (q.alvo.resta > 0 && this.festa!.filter((b) => b.resta > 0).length > 7)) q.alvo.resta--; const c = q.alvo.g; q.alvo = null; if (q.p.item) this.leva(q, 'carr_gc'); else if (c && g.rnd() < 0.6) this.abraca(q, c); if (g.rnd() < 0.3) this.derruba(q.u, q.v, c); if (g.rnd() < 0.3) this.grita(q); }
    else if (a === 'sai') { /* the trolley stays with the others; the shopper walks home like everybody else */ this.leva(q, ''); this.gente.splice(this.gente.indexOf(q), 1); q.p.tag = 'civil'; q.p.watch(null); const e = g.peds?.add(q.p); if (e) { e.st = 'desvia'; e.t = -1; } }
  }
  /** Somebody is right ahead: another shopper, or the player. */
  private preso(q: Fregues, du: number, dv: number): boolean { const em = (u: number, v: number, l: number) => { const a = u - q.u, b = v - q.v, f = a * du + b * dv; return f > 0.1 && f < l && abs(a * dv - b * du) < 0.6; }, P = this.g.player; if (!P.auto && abs(P.y - this.L.y) < 1.5) { const [u, v] = this.local(P.x, P.z); if (em(u, v, 2)) return true; } return this.gente.some((o) => o !== q && em(o.u, o.v, this.correndo ? 1.2 : 2.1)); }
  private anda(q: Fregues, dt: number) {
    const p = q.p, W = q.r[0]; let mu = 0, mv = 0; q.livre -= dt; if (q.t > 0) { q.t -= dt; if (W && q.t <= 0) { q.r.shift(); q.de = [q.u, q.v]; p.watch(null); this.feito(q, W[3]); if (p.tag === 'civil') return; } }
    else if (W) {
      const a = W[0] - q.de[0], b = W[1] - q.de[1], n = hypot(a, b) || 1, k = W[3] ? 0 : this.correndo ? q.lado : 0.4, tu = W[0] + (b / n) * k, tv = W[1] - (a / n) * k, du = tu - q.u, dv = tv - q.v, l = hypot(du, dv); // everybody keeps to the right
      if (l < 0.2) { if (W[2] > 0) { q.t = W[2]; const lado = q.p.n % 2 ? 1 : -1, [x, z] = this.mundo(q.u + (W[3] === 'paga' ? 1.8 : lado * 1.5), q.v); p.watch({ x, y: this.L.y + 1.25, z }); } else { q.r.shift(); q.de = [q.u, q.v]; this.feito(q, W[3]); if (p.tag === 'civil') return; } }
      else { let v = q.vel * clamp(l / 0.7, 0.45, 1); if (q.livre <= 0 && this.preso(q, du / l, dv / l)) { v = 0; if ((q.para += dt) > (this.correndo ? 0.5 : 1.7)) { q.para = 0; q.livre = 1.5; } } else q.para = Math.max(0, q.para - dt); const e = Math.min(l, v * dt); mu = (du / l) * e; mv = (dv / l) * e; if (this.correndo) { [mu, mv] = this.espreme(q, mu, mv, dt); if (q.tropeca && q.v > -16.2) { this.cai(q, (du / l) * v, (dv / l) * v); return; } } q.u += mu; q.v += mv; }
    } else if (this.festa) this.busca(q); else this.passeia(q);
    const n = this.g.time * 2 + p.n, onda = this.festa && !this.correndo ? 1 : 0 /* before the doors they rock to and fro */, [x, z] = this.mundo(q.u + onda * 0.05 * sin(n * 1.3), q.v + onda * 0.09 * sin(this.g.time * 3.1 + p.n * 0.35)), i = 1 / Math.max(dt, 1e-4), wx = (mu * this.c - mv * this.s) * i, wz = (-mu * this.s - mv * this.c) * i, k = Math.min(1, dt * 8); q.vx += (wx - q.vx) * k; q.vz += (wz - q.vz) * k; if (hypot(q.vx, q.vz) > 0.25) q.yaw += clamp(wrapPi(Math.atan2(q.vx, q.vz) - q.yaw), -dt * 4.2, dt * 4.2); else if (q.t > 0 && W?.[3] === 'paga') q.yaw += wrapPi(this.rumo(0.35, -1) - q.yaw) * k; else if (q.t > 0 && W?.[3] === 'segura') { const P = this.g.player, dx = P.x - x, dz = P.z - z; if (hypot(dx, dz) < 7) q.yaw += clamp(wrapPi(Math.atan2(dx, dz) - q.yaw), -dt * 5, dt * 5); }
    p.p.x = x; p.p.y = this.L.y; p.p.z = z; p.v.x = q.vx; p.v.z = q.vz; p.yaw = q.yaw; p.andar = this.L.y; p.an.loop = '';
  }
  /** Nobody stands inside anybody: elbows part the crowd sideways, never into the shelves. */
  private espreme(q: Fregues, mu: number, mv: number, dt: number): [number, number] {
    let a = 0, b = 0; for (const o of this.gente) { if (o === q || o.p.down) continue; const x = q.u - o.u, y = q.v - o.v, d = x * x + y * y; if (d > 0.45 || d < 1e-6) continue; const e = Math.sqrt(d), k = (0.67 - e) / e; a += x * k; b += y * k; } const m = dt * 5, nu = mu + clamp(a * m, -0.04, 0.04), nv = mv + clamp(b * m, -0.04, 0.04); if (cabe(q.u + nu, q.v + nv)) return [nu, nv]; /* a pillar in the way: along it, each to their own side */ const d = q.p.n % 2 ? 1 : -1; for (const e of [0, 0.6, -0.6, 1.2, -1.2, 1.58, -1.58]) { const c = cos(e * d), s = sin(e * d), x = mu * c - mv * s, y = mu * s + mv * c; if (cabe(q.u + x, q.v + y)) return [x, y]; } return [mu, mv];
  }
  /** Down they go, and the trolley rolls on alone. */
  cai(q: Fregues, du: number, dv: number) {
    const g = this.g, p = q.p, n = p.item, c = p.an.hold, vx = du * this.c - dv * this.s, vz = -du * this.s - dv * this.c; q.tropeca = false; q.caido = 1 + g.rnd() * 0.9; q.t = Math.min(q.t, 0); this.leva(q, ''); p.watch(null); if (n && c === 'carrinho') g.debris.spawn(n, p.p.x + sin(p.yaw) * 1.05, this.L.y + 0.03, p.p.z + cos(p.yaw) * 1.05, { x: vx * 1.1, y: 0.4, z: vz * 1.1 }, p.yaw); else if (n) this.solto(n, q.u, q.v, vx, vz); p.fall(vx * 0.9, 1.3, vz * 0.9, 1.6, 0.8); g.audio?.at('empurrao', p.p.x, p.p.y + 0.8, p.p.z, 0.9, 1, 26); this.grita(q);
  }
  /** Something on the floor of the hall. */
  private solto(n: string, u: number, v: number, vx: number, vz: number) { const g = this.g, [x, z] = this.mundo(u, v); this.chao.push(g.debris.spawn(n, x, this.L.y + 1.05, z, { x: vx, y: 1.6 + g.rnd() * 1.6, z: vz }, g.rnd() * 6)); if (this.chao.length > 13) { const i = g.debris.pieces.indexOf(this.chao.shift()!); if (i >= 0) g.debris.heal(i); } }
  /** The pile gives way. */
  derruba(u: number, v: number, n = COISAS[(this.g.rnd() * COISAS.length) | 0]) { const g = this.g; for (let i = 0; i < 1 + g.rnd() * 2; i++) { const a = g.rnd() * 6.3; this.solto(n, u, v, cos(a) * 1.9, sin(a) * 1.9); } }
  private varre() { const D = this.g.debris; for (const c of this.chao) { const i = D.pieces.indexOf(c); if (i >= 0) D.heal(i); } this.chao.length = 0; }
  /** One of them says what everybody thinks. */
  grita(q: Fregues, L = GRITOS) { const g = this.g; if (g.time < this.mudo || q.p.dist > 24) return; const w = q.p.female ? 'freguesa' : 'fregues', l = L[(g.rnd() * L.length) | 0]; if (w === 'fregues' && l[0].includes('marido')) return; this.mudo = g.time + 1.5 + g.rnd() * 1.8; q.p.say(Math.max(0.9 + tr(l).length * 0.045, g.audio?.dub.secs(w, l[0]) ?? 0), l[0]); g.hud?.bubble(q.p, tr(l)); g.audio?.shout(q.p, l[0], 'ordem', w); }
  /** Whoever runs into the player does not say sorry. */
  private esbarra(dt: number) {
    const g = this.g, P = g.player, W = P.walker; this.aperto -= dt; for (const q of this.gente) { q.calma -= dt; if (this.aperto > 0 || q.calma > 0 || q.p.down || P.auto || !P.control || P.me.down || W.mode !== 'chao' || W.sai) continue; const dx = P.x - q.p.p.x, dz = P.z - q.p.p.z, d = hypot(dx, dz), v = hypot(q.vx, q.vz); if (d > 0.8 || v < 1.4 || abs(P.y - q.p.p.y) > 1) continue; q.calma = 3; this.aperto = 1.3; const k = 1 / (d || 1), x = P.x + dx * k * 0.5 + q.vx * 0.1, z = P.z + dz * k * 0.5 + q.vz * 0.1; if (W.fits(x, P.y + 0.03, z)) W.desliza(x, P.y, z); this.golpes++; P.me.an.play('dano'); g.cam.shake(0.3); g.audio?.at('empurrao', P.x, P.y + 1, P.z, 0.9, 1, 26); this.grita(q); }
  }
  /** Elbows: the only way through on such a day. */
  private cotovelo(): { name: Txt; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (g.time < this.cotovelada) return null; const perto = this.gente.filter((q) => !q.p.down && q.r[0]?.[3] !== 'segura' && hypot(q.p.p.x - P.x, q.p.p.z - P.z) < 1.5); if (!perto.length) return null;
    return { name: ABRE, use: () => { this.cotovelada = g.time + 2.2; P.me.an.play('empurra'); g.audio?.at('empurrao', P.x, P.y + 1, P.z, 1, 1, 26); g.cam.shake(0.2); const [u, v] = this.local(P.x, P.z); perto.forEach((q, i) => { const a = q.u - u, b = q.v - v, l = hypot(a, b) || 1; q.calma = 4; if (i === 0 && g.rnd() < 0.6) { this.cai(q, (a / l) * 2.4, (b / l) * 2.4); return; } const nu = q.u + (a / l) * 0.8, nv = q.v + (b / l) * 0.8; if (cabe(nu, nv)) { q.u = nu; q.v = nv; q.de = [nu, nv]; } q.t = Math.max(q.t, 0) || (q.r.length ? 0 : 0.6); q.p.an.play('dano'); this.grita(q); }); }, alt: null };
  }
  /** Shots, or worse: trolleys are left where they are and everybody runs. */
  susto(x: number, z: number, r: number) { const g = this.g; for (const q of [...this.gente]) { if (hypot(q.p.p.x - x, q.p.p.z - z) > r || q.p.down) continue; this.leva(q, ''); q.p.tag = 'civil'; q.p.watch(null); this.gente.splice(this.gente.indexOf(q), 1); const e = g.peds?.add(q.p); if (e) { e.st = 'foge'; e.t = 9; e.tx = x; e.tz = z; } } }
  private desfaz(tudo: boolean) { const g = this.g; for (const q of this.gente) g.dismiss(q.p); this.gente.length = 0; if (tudo) for (const e of this.equipe) { if (e.p && !e.p.gone) g.dismiss(e.p); e.p = null; e.volta = 0; } this.vazia = tudo; }

  // ---- the birthday
  /** The whole city before the doors, the couple in the first row. Nobody is left in the streets. `fila` = false: they are in the hall already, as in the week of beauty. */
  forma(fila = true) {
    const g = this.g; this.desfaz(false); this.varre(); this.correndo = false; this.golpes = 0; this.festa = fila ? BANCAS.map(([nome, u, v, k]) => ({ nome, u, v, g: k, resta: 3 + ((g.rnd() * 4) | 0) })) : []; if (g.peds) { g.peds.paused = true; for (const [p, e] of [...g.peds.map]) if (!e.stay && p.tag === 'civil' && !p.auto) g.dismiss(p); }
    const n = clamp(g.preset.crowd - 8, 12, 30) - (fila ? 0 : 8); let k = 0, volta = 0;
    if (fila) for (let f = 0; f < 5 && k < n; f++) { const m = f ? 9 : 7; for (let i = 0; i < m && k < n; i++) { const u = -19 + (i - (m - 1) / 2) * 1.28 + (f % 2) * 0.55 + (g.rnd() - 0.5) * 0.3, v = -18.35 - f * 1.12 - g.rnd() * 0.25; if ((f === 0 && abs(u + 19) < 1.7) || !cabe(u, v, 0.4)) continue; const q = this.novo(u, v, this.rumo(-19 - u, 5)); q.vel = 2.9 + g.rnd() * 1.3; q.t = 1e9; q.lado = (g.rnd() - 0.5) * 1.6; if (g.rnd() < (f ? 0.32 : 0.6)) this.leva(q, 'carr_gb'); q.tropeca = f > 0 && f < 3 && volta < 3 && g.rnd() < 0.3 && ++volta > 0; k++; } }
    else for (; k < n; k++) { const w = CORREDOR[k % CORREDOR.length], q = this.novo(w + (g.rnd() - 0.5), -1.5 + g.rnd() * 9, this.rumo(0, k % 2 ? 1 : -1)); q.vel = 2.5 + g.rnd() * 1.1; q.lado = (g.rnd() - 0.5) * 1.6; q.t = g.rnd() * 3; if (k % 3) this.leva(q, 'carr_gb'); }
  }
  /** Up goes the shutter: half of them pass the beer on the left, half on the right. */
  larga() {
    const g = this.g; this.correndo = true; for (const q of this.gente) { q.t = 0; q.de = [q.u, q.v]; if (q.v > -16) continue; const u = clamp(q.u, -21.3, -16.7), a = g.rnd() < 0.45; q.r = [[u, -18.1, 0, 'reto'], [u, -14.9, 0, 'reto'], ...((a ? [[-21.6, -12, 0], [-21.6, -6.2, 0]] : [[-16.4, -13.2, 0], [-16.3, -7, 0]]) as [number, number, number][])]; }
  }
  /** Somebody gets to the last pack before the player and will not let go of it. */
  agarra(b: Banca) { const L = this.gente.filter((q) => !q.p.down && !q.r.some((w) => w[3] === 'segura')).sort((p, q) => hypot(p.u - b.u, p.v - b.v) - hypot(q.u - b.u, q.v - b.v)), q = L[0]; if (!q) return; b.dono = q; b.resta = 1; q.t = 0; q.alvo = null; q.tropeca = false; const antes = q.v < -13 ? q.r.slice() : []; q.r = antes; this.busca(q, b); q.vel = 4.6; }
  /** The one who held it goes on with the race, on their feet or not. */
  solta1(b: Banca, cai: boolean) { const q = b.dono, P = this.g.player; b.dono = null; if (!q || q.p.gone) return; q.r.length = 0; q.t = 0; q.vel = 2.9 + this.g.rnd(); q.de = [q.u, q.v]; if (cai && !q.p.down) { this.leva(q, ''); const [u, v] = this.local(P.x, P.z), l = hypot(q.u - u, q.v - v) || 1; this.cai(q, ((q.u - u) / l) * 2.2, ((q.v - v) / l) * 2.2); } }
  /** To another offer: along the tills, up an aisle when it lies at the back. */
  private busca(q: Fregues, para?: Banca) {
    const g = this.g, L = this.festa!.filter((b) => b.resta > 0 && !b.dono), b = para ?? L[(g.rnd() * L.length) | 0]; let v = q.v; q.de = [q.u, q.v]; if (!b) { q.t = 1.5; return; }
    // Clear the ends of the tills before cutting across to a distant offer.
    if (q.r.length || v < -6.1) {
      q.r.push([q.r.at(-1)?.[0] ?? q.u, FRENTE, 0, 'reto']);
      v = FRENTE;
    }
    if (q.p.an.hold === 'caixa') this.leva(q, '');
    const perto = (u: number) => CORREDOR.reduce((a, c) => (abs(c - u) < abs(a - u) ? c : a)); if (v > 9) { if (b.v > 9) { /* along the meat and the bread */ } else { const w = perto(q.u); q.r.push([w, ATRAS, 0], [w, FRENTE, 0]); } } else if (v > -4.4) q.r.push([q.u, FRENTE, 0]); if (b.v > 9 && v <= 9) { const w = perto(b.u); q.r.push([w, FRENTE, 0], [w, ATRAS, 0]); } else if (b.v <= 9) q.r.push([b.u, FRENTE, 0]);
    q.r.push(para ? [b.u, b.v, 1e9, 'segura'] : [b.u + (g.rnd() - 0.5) * 0.9, b.v + (g.rnd() - 0.5) * 0.4, 0.7 + g.rnd() * 0.6, 'pega']); q.alvo = para ? null : b;
  }
  /** Everybody runs there: a flash offer. */
  corre(b: Banca) { this.festa = [b]; this.correndo = true; const g = this.g; for (const q of this.gente) if (!q.p.down && g.rnd() < 0.72) { q.t = g.rnd() * 0.8; q.r.length = 0; q.alvo = null; q.de = [q.u, q.v]; if (q.p.item === 'carr_gc') this.leva(q, 'carr_gb'); } }
  /** On the floor, and up again. */
  private tomba(q: Fregues, dt: number) { const p = q.p; if (p.rag && (q.caido -= dt) < 0) { if (p.downT > 5) p.freeze(); p.rise(); } if (!p.down) { [q.u, q.v] = this.local(p.p.x, p.p.z); q.de = [q.u, q.v]; q.t = 0; q.vx = q.vz = 0; q.yaw = p.yaw; q.livre = 1.5; } }
  termina() {
    const g = this.g; this.festa = null; this.correndo = false; g.player.carrinho = ''; if (g.peds) g.peds.paused = false; this.varre(); for (const q of [...this.gente]) { q.vel = 1 + g.rnd() * 0.25; q.lado = 0; q.tropeca = false; q.r.length = 0; q.t = 0; q.alvo = null; q.voltas = (g.rnd() * 3) | 0; if (q.p.an.hold === 'caixa') this.leva(q, ''); if (q.v < -13) { q.r.push([-16.4, -14, 0], [-16.3, -7.4, 0], [-10.4, FRENTE, 0]); } else if (q.v > -4.4 && q.v < 9) q.r.push([q.u, FRENTE, 0]); q.de = [q.u, q.v]; if (!q.p.item) this.leva(q, 'carr_gb'); }
    /* the hall empties: whoever is out of sight has gone home */ const P = g.player; for (const q of this.gente.filter((e) => hypot(e.p.p.x - P.x, e.p.p.z - P.z) > 9 && g.unseen(e.p.p.x, e.p.p.y + 0.9, e.p.p.z, 1)).slice(0, Math.max(0, this.gente.length - 8))) { g.dismiss(q.p); this.gente.splice(this.gente.indexOf(q), 1); }
  }

  // ---- what is said
  /** The man with the microphone. */
  diz(l: Txt) { const g = this.g, i = POSTOS.length - 1, p = this.equipe[i].p, voz = g.audio?.dub.secs('locutor', l[0]) ?? 0, t = Math.max(1.4 + tr(l).length * 0.052, voz + 0.2); this.dizendo = t; this.fala = t + 20 + g.rnd() * 18; const [x, z] = this.mundo(-13.6, -12.6); if (!this.correndo) g.audio?.at('dingdong', x, this.L.y + 2.6, z, 0.5, 1, 60); p?.say(t, l[0]); g.hud?.line(tr(T('Locutor', 'Announcer', 'Locutor')), tr(l), '#ffe100', t + 0.4); g.audio?.speak('locutor', l[0], p, t); return t; }
  /** The clerk at the till where the player is. */
  atende(k = -1) { const g = this.g; if (g.time - this.dito < 7) return; const e = this.equipe[this.atendido >= 0 ? ABERTOS.indexOf(this.atendido) : 2], p = e?.p; if (!p || p.gone || p.down) return; this.dito = g.time; const l = CAIXA[k >= 0 ? k : (g.rnd() * CAIXA.length) | 0], voz = g.audio?.dub.secs('caixa', l[0]) ?? 0, t = Math.max(1.2 + tr(l).length * 0.05, voz); p.say(t, l[0]); g.hud?.line(tr(T('Caixa', 'Till', 'Caja')), tr(l), '#ffe100', t + 0.3); g.audio?.speak('caixa', l[0], p, t); return t; }

  update(dt: number) {
    const g = this.g, L = this.L, P = g.player; const d = hypot(P.x - L.x, P.z - L.z), na = g.dir?.run?.def === ANIVERSARIO || g.dir?.run?.def === BELEZA; if (this.festa && !na) this.termina(); this.barulho = 0; if (this.sofa) { if (na) this.noSofa(); else this.levanta(); } this.luz(d < 130); if (P.carrinho && (P.auto || P.me.down || P.walker.mode !== 'chao')) this.solta();
    if (!na) this.chama(dt); if (d > 95 || ((g.dir?.run?.film ?? false) && !this.festa)) { if (d > 110 && (this.gente.length || this.equipe.some((e) => e.p))) this.desfaz(true); return; } if (!g.peds) return; g.audio?.dub.prepare('guanabelo'); this.dizendo -= dt;
    // the staff: one after the other, whoever was chased away comes back later
    for (let i = 0; i < POSTOS.length; i++) { const e = this.equipe[i], p = e.p; if (p) { const s = p.gone ? null : g.peds.map.get(p); if (!s || p.dead || s.st !== 'parado') { e.p = null; e.volta = g.time + (p.gone && !p.dead ? 4 : 90); if (s) s.stay = false; } continue; } if (g.time < e.volta || g.crowd.left < 5) continue; const [x, z] = this.mundo(POSTOS[i].u, POSTOS[i].v); if (e.volta > 0 && d < 45 && !g.unseen(x, L.y + 0.9, z, 1.4)) continue; this.contrata(i); break; }
    { /* how loud it is where the player stands */ const l = this.festa ? (this.correndo ? 1 : 0.72) : Math.min(0.2, this.gente.length * 0.022), c = this.correndo ? 13 : this.festa ? 8 : 12; this.barulho = l / (1 + Math.max(0, d - (this.dentro(P.me.p) ? 99 : 10)) ** 2 / (c * c)); }
    // the shoppers: some are there already when one arrives
    if (!this.festa) { const n = Math.min(8, Math.floor((g.crowd.left + this.gente.length) / 4)); if (this.vazia) { this.vazia = false; for (let i = 0; i < n; i++) { const f = i % CORREDOR.length, up = g.rnd() < 0.5, v = -1.5 + g.rnd() * 9, q = this.novo(CORREDOR[f] + (up ? 0.4 : -0.4), v, this.rumo(0, up ? 1 : -1), g.rnd() < 0.5); if (!q.p.item) this.leva(q, 'carr_gb'); q.faixa = f; q.r.push([CORREDOR[f], up ? ATRAS : FRENTE, 0]); } } else if (this.gente.length < n && (this.chega -= dt) < 0) { this.chega = 4 + g.rnd() * 5; this.entra(); } }
    for (const q of [...this.gente]) { if (q.p.gone) this.gente.splice(this.gente.indexOf(q), 1); else if (this.festa && q.p.down && !q.p.dead) this.tomba(q, dt); else if (this.festa && q.p.riseT > 0 && !q.p.dead) { [q.u, q.v] = this.local(q.p.p.x, q.p.p.z); q.de = [q.u, q.v]; } else if (q.p.down || q.p.dead) { this.leva(q, ''); this.gente.splice(this.gente.indexOf(q), 1); q.p.tag = 'civil'; g.peds.add(q.p); } else this.anda(q, dt); }
    if (this.festa) { if (this.correndo) this.esbarra(dt); else if (this.gente.length && !g.dir?.run?.film && g.rnd() < dt * 1.1) { const q = this.gente[(g.rnd() * this.gente.length) | 0]; if (q.v < -16) this.grita(q, NA_FILA); } }
    // beeps of the scanners
    if ((this.bipe -= dt) < 0) { this.bipe = 0.55 + g.rnd() * 0.5; const l = [...this.gente.filter((q) => q.k >= 0 && q.t > 0).map((q) => q.k), ...(this.atendido >= 0 ? [this.atendido] : [])]; if (l.length) { const [u, v] = caixa(l[(g.rnd() * l.length) | 0]), [x, z] = this.mundo(u + 1, v - 0.5); g.audio?.at('bipe', x, L.y + 1, z, 0.35, 1, 26); } }
    if (!na && !g.dir?.run && d < 34 && this.dentro(P.me.p) && this.equipe[POSTOS.length - 1].p && (this.fala -= dt) < 0) this.diz(LOCUTOR[this.vez++ % LOCUTOR.length]);
  }
  /** Inside, the lamps of the hall rule instead of the sky, and no rain falls. */
  private luz(perto: boolean) {
    const g = this.g, L = this.L, Q = U.uInQ.value as Vector4; if (g.predios.casa) { this.acesa = false; return; }
    /* the little house next door: a warm lamp, and the television flickers over the walls */ const C = (this.casa ??= g.lay.inst.find((i) => i.n === 'casa_tv') ?? null), o = g.cam.shot ? g.cam.pos : g.player.pos; if (C && hypot(o.x - C.x, o.z - C.z) < 5.6 && o.y > C.y - 0.5 && o.y < C.y + 3.4) { const c = cos(C.r), s = sin(C.r), u = (o.x - C.x) * c - (o.z - C.z) * s, w = (o.x - C.x) * s + (o.z - C.z) * c; if (abs(u) < 4.6 && abs(w) < 3.9) { const e = (0.95 / Math.max(0.3, g.expo)) * g.apagao.claridade(C.x, C.z), f = 1 + 0.035 * sin(g.time * 9.1) * sin(g.time * 3.7); (U.uInP.value as Vector4).set(C.x, C.y + 1.58, C.z, c); Q.set(4.3, 1.45, 3.6, s); (U.uInA.value as Vector3).set(e * 1.12 * f, e * 0.93 * f, e * 0.72 * f); this.acesa = true; return; } } if (!perto) { if (this.acesa) { Q.set(0, 0, 0, 0); this.acesa = false; } return; }
    const e = (0.92 / Math.max(0.3, g.expo)) * g.apagao.claridade(L.x, L.z); (U.uInP.value as Vector4).set(L.x, L.y + ALTO / 2 - 0.03, L.z, this.c); Q.set(LARG, ALTO / 2 + 0.04, FUNDO, this.s); (U.uInA.value as Vector3).set(e, e * 0.985, e * 0.95); this.acesa = true;
  }
}
const SOFA: Assento = { y: 0.47, z: 0.02, tras: 0.3 };
const h2 = (t: number) => sin(t * 1.7 + 0.6), ABRE = T('Abrir caminho no cotovelo', 'Elbow your way through', 'Abrirse paso a codazos');

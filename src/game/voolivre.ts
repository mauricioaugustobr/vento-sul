// Falling for fun: the jumping school, roofs and cliffs to leap from, tricks, the flying suit, the hang glider with the vultures that show the warm air, jumping as a couple, crates that come from the sky and a parachute for the car.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Matrix4, Mesh, Quaternion, Vector3 } from 'three';
import type { Auto } from '../actors/auto.ts';
import { between } from '../actors/legs.ts';
import type { Person } from '../actors/person.ts';
import { B } from '../actors/rig.ts';
import { fmt, money, num, tr, type Txt } from '../core/i18n.ts';
import { clamp, damp, lerp, sat, smooth, wrapPi } from '../core/math.ts';
import { mats } from '../gfx/materials.ts';
import type { Heli, Plane } from '../physics/air.ts';
import { LAYER, mask, type Vec } from '../physics/world.ts';
import { VELAMES } from '../physics/walker.ts';
import type { Line } from '../story/run.ts';
import { CIDADE } from '../world/map.ts';
import type { Director } from './director.ts';
import type { Game } from './game.ts';
import type { Item, Shop } from './shops.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export interface Estampa { nome: Txt; n: string; c1: number; c2: number; preco: number; /** colours of the smoke */ fumo: [number, number, number][] }
export const ESTAMPAS: Estampa[] = [
  { nome: T('Laranja da casa', 'House orange', 'Naranja de la casa'), n: 'paraquedas', c1: 0xe76f51, c2: 0xf4e8d0, preco: 0, fumo: [[1, 0.42, 0.18], [0.95, 0.9, 0.8]] },
  { nome: T('Verde e amarelo', 'Green and yellow', 'Verde y amarillo'), n: 'velame_br', c1: 0xffffff, c2: 0xffffff, preco: 900, fumo: [[0.06, 0.62, 0.22], [1, 0.8, 0.08], [0.1, 0.24, 0.6]] },
  { nome: T('Calçadão', 'Seafront pavement', 'Paseo marítimo'), n: 'velame_calcadao', c1: 0xffffff, c2: 0xffffff, preco: 1200, fumo: [[0.95, 0.95, 0.92], [0.12, 0.12, 0.13]] },
  { nome: T('Bandeirinhas de São João', 'São João bunting', 'Banderines de São João'), n: 'velame_bandeirinhas', c1: 0xffffff, c2: 0xffffff, preco: 1200, fumo: [[0.9, 0.18, 0.15], [1, 0.8, 0.1], [0.12, 0.5, 0.9], [0.1, 0.62, 0.28]] },
  { nome: T('Onça-pintada', 'Jaguar', 'Jaguar'), n: 'velame_onca', c1: 0xffffff, c2: 0xffffff, preco: 1600, fumo: [[0.95, 0.62, 0.16], [0.15, 0.1, 0.07]] },
  { nome: T('Sombrinha de frevo', 'Frevo umbrella', 'Sombrilla de frevo'), n: 'velame_frevo', c1: 0xffffff, c2: 0xffffff, preco: 1600, fumo: [[0.9, 0.18, 0.15], [1, 0.8, 0.1], [0.12, 0.5, 0.9], [0.1, 0.62, 0.28]] },
];
/** Places to jump from: the thing itself, where the target lies, and what a ride to the top costs. */
export interface Salto { id: string; nome: Txt | string; x: number; z: number; alvo: [number, number]; preco: number; /** a cliff: one stands exactly there */ rocha?: boolean }
export const SALTOS: Salto[] = [
  { id: 'mare', nome: 'Torre Maré Nova', x: 463, z: -30, alvo: [507, 136], preco: 80 }, { id: 'park', nome: T('Torre do Parque', 'Park Tower', 'Torre del Parque'), x: 601, z: 54, alvo: [601, 138], preco: 60 }, { id: 'centro', nome: T('Arranha-céu do Centro', 'Downtown skyscraper', 'Rascacielos del Centro'), x: 329, z: 195, alvo: [441, 225], preco: 60 },
  { id: 'orla', nome: T('Hotel da Orla', 'Seafront hotel', 'Hotel de la costa'), x: 783, z: -54, alvo: [840, -53], preco: 40 }, { id: 'areia', nome: T('Hotel da Areia', 'Sand Hotel', 'Hotel de la Arena'), x: 788, z: 30, alvo: [847, 30], preco: 40 }, { id: 'guin', nome: T('Guindaste do porto', 'Harbour crane', 'Grúa del puerto'), x: 262, z: 621, alvo: [304, 578], preco: 40 },
  { id: 'pedra', nome: T('Pedra da Candeia', 'Candeia Rock', 'Peñasco de la Candeia'), x: -240, z: 0, alvo: [-82, 65], preco: 60, rocha: true }, { id: 'sirene', nome: T('Torre das Sirenes', 'Siren Tower', 'Torre de las Sirenas'), x: -1053, z: 4, alvo: [-987, -13], preco: 60 },
];
/** The targets lie in São Telmo: in the other cities the same coordinates are a river or somebody’s roof. */
const daqui = (): Salto[] => (CIDADE.id === 'saotelmo' ? SALTOS : []);
/** Columns of warm air: middle, radius, strength, top. */
export const TERMICAS: [number, number, number, number, number][] = [[-120, -190, 66, 5.4, 330], [150, -120, 62, 5.2, 340], [420, 90, 64, 5.3, 360], [690, -90, 60, 5, 330], [330, -560, 64, 5, 330], [-820, -60, 70, 5.4, 420]];

// ---- what is said
const NEUSA: Line[] = [
  ['neusa', 'Medo é normal. O que não pode é esquecer de puxar a cordinha.', 'Fear is normal. Just don’t forget to pull the cord.', 'El miedo es normal. Lo que no puedes es olvidar tirar del cordón.'], ['neusa', 'Se o paraquedas não abrir, volta aqui que eu devolvo o dinheiro.', 'If the parachute doesn’t open, come back and I’ll refund you.', 'Si el paracaídas no abre, vuelve y te devuelvo el dinero.'],
  ['neusa', 'Vinte anos de escola e ninguém ficou lá em cima.', 'Twenty years of teaching and nobody has stayed up there.', 'Veinte años de escuela y nadie se quedó allá arriba.'], ['neusa', 'Dobrei esse aí de olho fechado. É que eu tenho confiança.', 'I folded that one with my eyes closed. I’m that confident.', 'Ese lo doblé con los ojos cerrados. Es que tengo confianza.'],
];
const PULA: Line[][] = [
  [['nando', 'No três, tá? Um… dois…', 'On three, okay? One… two…', 'A la de tres, ¿sí? Una… dos…'], ['teo', 'Três!', 'Three!', '¡Tres!']],
  [['teo', 'Se a gente sobreviver, você lava a louça!', 'If we survive, you’re doing the dishes!', '¡Si sobrevivimos, lavas los platos!'], ['nando', 'Eu prefiro o chão!', 'I’d rather hit the ground!', '¡Prefiero el suelo!']],
  [['nando', 'Mainha não pode saber disso!', 'Mum must never hear of this!', '¡Mi mamá no puede enterarse!'], ['teo', 'Mainha tá filmando lá de baixo!', 'Your mum is filming from down there!', '¡Tu mamá está filmando desde abajo!']],
];
const CHAO: Line[][] = [[['teo', 'De novo! De novo!', 'Again! Again!', '¡Otra vez! ¡Otra vez!'], ['nando', 'Calma. Deixa eu achar minhas pernas.', 'Easy. Let me find my legs first.', 'Calma. Déjame encontrar mis piernas.']], [['nando', 'Terra firme. Que saudade.', 'Solid ground. I missed it.', 'Tierra firme. Cómo la extrañaba.'], ['teo', 'Foram quarenta segundos, Nando.', 'It was forty seconds, Nando.', 'Fueron cuarenta segundos, Nando.']]];
const ASA: Line[] = [['teo', 'É só seguir os urubus.', 'Just follow the vultures.', 'Solo hay que seguir a los buitres.'], ['nando', 'Urubu segue é quem não chega.', 'Vultures follow the ones who don’t make it.', 'Los buitres siguen a los que no llegan.']];
const CARRO: Line[] = [['nando', 'O carro tem paraquedas?!', 'The car has a parachute?!', '¿¡El coche tiene paracaídas!?'], ['teo', 'Veio de brinde com o tapetinho.', 'It came free with the floor mats.', 'Vino de regalo con las alfombrillas.']];
const DO_CEU: { t: Txt; d: (g: Game) => number }[] = [
  { t: T('Dinheiro vivo. Meio amassado.', 'Cash. Slightly crumpled.', 'Efectivo. Un poco arrugado.'), d: () => 900 }, { t: T('Vinte guarda-chuvas. Abriram no caminho.', 'Twenty umbrellas. They opened on the way.', 'Veinte paraguas. Se abrieron en el camino.'), d: () => 140 }, { t: T('Um colete. Caiu do céu.', 'A vest. Heaven-sent.', 'Un chaleco. Caído del cielo.'), d: (g) => { g.player.ganhaColete('tatico'); return 0; } },
  { t: T('Um paraquedas, entregue de paraquedas.', 'A parachute, delivered by parachute.', 'Un paracaídas, entregado en paracaídas.'), d: (g) => { g.player.chute = true; return 60; } }, { t: T('Comida de avião. Ainda quente.', 'Plane food. Still warm.', 'Comida de avión. Todavía caliente.'), d: (g) => { g.player.me.hp = g.player.me.max; return 0; } }, { t: T('Um tijolo, bem embalado.', 'A brick, nicely wrapped.', 'Un ladrillo, bien envuelto.'), d: () => 5 }, { t: T('A encomenda que o vizinho pediu em março.', 'The parcel your neighbour ordered in March.', 'El paquete que el vecino pidió en marzo.'), d: () => 420 },
];

/** One jump, from the edge to the ground. */
export interface Queda { /** where it began, and the highest point */ x: number; z: number; y: number; t: number; livre: number; vmax: number; abriu: number; pts: number; truques: number; giro: { e: 0 | 1; k: number; s: number } | null; via: string; dist: number; asa: boolean; rente: number }
const M = new Matrix4(), Q = new Quaternion(), V = new Vector3(), S1 = new Vector3(1, 1, 1), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), QQ = new Quaternion(), MUNDO = mask(0xffff, LAYER.world);

export class VooLivre {
  g: Game; S: Queda | null = null; /** place this jump belongs to */ ponto: Salto | null = null; private vela = -1; private velaN = ''; private fumo = 0; private fk = 0; private rel = 0; private bird: number[] = []; private alvos = new Map<string, number>(); private chao: { n: number; t: number }[] = []; private falou = new Map<string, number>(); private asaChao = -1; private asaT = 0; private vAntes = 0; private neusa: Person | null = null; private neusaT = 0; private diz = 0;
  /** the companion in the air */ dupla: { p: Person; /** where they leapt from */ o: Vec; v: Vec; open: boolean; k: number; n: number; t: number; so: boolean } | null = null; /** crate on its way down, or lying there */ caixa: { x: number; y: number; z: number; chao: number; n: number; vela: number; t: number; fumo: number } | null = null; espera: number; /** canopy of a falling car */ carro: { a: Auto; n: number; k: number } | null = null; private noAr = 0; private asas: Mesh | null = null; private asasP: BufferAttribute | null = null; private frase = 0;
  constructor(g: Game) { this.g = g; this.espera = 260 + g.rnd() * 160; g.player ? this.liga() : 0; }
  /** Tells the walker about the rising air. */
  liga() { this.g.player.walker.subida = (x, y, z) => this.sobe(x, y, z); }
  private get flags(): Record<string, number> { return (this.g.dir?.save.flags as Record<string, number> | undefined) ?? {}; }
  get estampa(): Estampa { return ESTAMPAS[this.flags.velame ?? 0] ?? ESTAMPAS[0]; }
  get temAsas() { return !!this.flags.asas; }
  /** Metres above the ground, or above the sea. */
  altura(p: Vec = this.g.player.pos): number { return p.y - Math.max(0, this.g.phys.floor(p.x, p.z, p.y + 0.4)); }

  // ---- the air
  /** Speed of the rising air: warm columns by day, and wind that a slope sends upwards. */
  sobe(x: number, y: number, z: number): number {
    const g = this.g, E = g.env; let w = 0; const sol = sat((1 - E.night) * 1.6 - 0.4) * (1 - E.rain); if (sol > 0) for (const [cx, cz, r, k, top] of TERMICAS) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.5) w += k * sol * Math.exp(-d * d * 1.7) * smooth(top + 30, top - 60, y) - (d > 1 ? 0.5 * sol * (1.5 - d) : 0); }
    const W = g.phys.wind, v = Math.hypot(W.x, W.z); if (v > 0.2) { const ux = W.x / v, uz = W.z / v, h = Math.max(0, g.ter.y(x, z)), up = (g.ter.y(x + ux * 26, z + uz * 26) - g.ter.y(x - ux * 26, z - uz * 26)) / 52; if (up > 0.05) w += Math.min(4, up * (4 + v) * 1.6) * Math.exp(-Math.max(0, y - h) / 70); } return w;
  }

  // ---- every frame
  update(dt: number) {
    const g = this.g, P = g.player, w = P.walker, md = w.mode, ar = !P.auto && !P.me.down && (md === 'queda' || md === 'paraquedas'); if (w.subida === null) this.liga(); this.rel += dt; if (ar && !this.S) this.comeca(); if (md === 'ar' && !P.auto && !this.dupla && w.airT > 0.22 && w.v.y < -1.5 && !g.dir?.run && !P.me.down && this.altura() > 30) this.juntos(); if (this.S) { if (ar) this.voa(dt); else this.acaba(); } this.casal(dt); this.urubus(dt); this.escola(dt); this.poeAlvos(); this.doCeu(dt); this.carroVoa(dt); this.asaParada(dt);
    for (let i = this.chao.length - 1; i >= 0; i--) { const c = this.chao[i]; if ((c.t -= dt) < 0) { g.props.free(c.n); this.chao.splice(i, 1); } }
  }
  private comeca() { const g = this.g, P = g.player, p = P.pos, asa = P.walker.velame === VELAMES.asa; this.S = { x: p.x, z: p.z, y: p.y, t: 0, livre: 0, vmax: 0, abriu: 0, pts: 0, truques: 0, giro: null, via: '', dist: 0, asa, rente: 0 }; this.vAntes = 0; this.fk = 0; if (!this.ponto) this.ponto = daqui().find((q) => Math.hypot(q.x - p.x, q.z - p.z) < 46) ?? null; if (g.dir?.run && g.dir.run.def.id !== 'salto') return; if (this.altura() > 45) this.juntos(); if (!asa && !this.ja('voo', 1e9)) g.hud?.hint(T('{pular} abre o paraquedas. {atacar} dá cambalhota, {mirar} dá parafuso, {correr} abre as asas do macacão.', '{pular} opens the parachute. {atacar} somersaults, {mirar} spins, {correr} spreads the wings of the suit.', '{pular} abre el paracaídas. {atacar} da una voltereta, {mirar} gira, {correr} abre las alas del traje.'), 9); }
  private ja(k: string, s: number) { const t = this.falou.get(k); if (t !== undefined && this.g.time - t < s) return true; this.falou.set(k, this.g.time); return false; }

  private voa(dt: number) {
    const g = this.g, P = g.player, I = g.input, w = P.walker, S = this.S!, an = P.me.an, v = Math.hypot(w.v.x, w.v.y, w.v.z), livre = P.control && !P.locked && !g.cam.shot, h = this.altura(); S.t += dt; S.y = Math.max(S.y, w.p.y); S.vmax = Math.max(S.vmax, v); S.dist += Math.hypot(w.v.x, w.v.z) * dt; S.asa = w.velame === VELAMES.asa;
    if (w.mode === 'queda') {
      S.livre += dt; S.abriu = 0; w.planar = livre && this.temAsas && I.held('correr'); if (livre && !S.giro && w.asas < 0.3) { const e = I.hits('atacar') ? 0 : I.hits('mirar') ? 1 : -1; if (e >= 0) { S.giro = { e: e as 0 | 1, k: 0, s: e ? (I.move().x > 0.2 ? -1 : 1) : I.move().y < -0.2 ? -1 : 1 }; g.audio?.at('arremesso', w.p.x, w.p.y, w.p.z, 0.7, 0.8 + g.rnd() * 0.2); } }
      if (S.giro) { const q = S.giro; q.k += dt / (q.e ? 0.62 : 0.85); an.giro[q.e] = q.s * smooth(0, 1, q.k) * Math.PI * 2; if (q.k >= 1) { an.giro[q.e] = 0; S.giro = null; S.truques++; S.pts += 120 + 30 * Math.min(6, S.truques); } }
      // close to a wall or the ground with the wings out
      if (w.asas > 0.6 && (this.fk -= dt) < 0) { this.fk = 0.15; const l = Math.hypot(w.v.x, w.v.z) || 1, a = w.v.x / l, b = w.v.z / l; let d = h; for (const s of [1, -1]) { const q = g.phys.ray(w.p.x, w.p.y + 0.8, w.p.z, -b * s, 0, a * s, 16, MUNDO); if (q) d = Math.min(d, q.t); } if (d < 14) { S.rente += 0.15; S.pts += 12 * (1 - d / 16); } }
    } else {
      if (!S.abriu) { S.abriu = Math.max(1, h); if (S.livre > 2) S.pts += Math.round(clamp(1 - h / 220, 0, 1) * 900 + S.livre * 14); } S.giro = null; an.giro[0] = an.giro[1] = 0; w.planar = false;
      if (S.asa) { const now = Math.hypot(w.v.x, w.v.z); if (S.t > 1.5 && this.vAntes - now > 5.5 && h > 1.4) { this.larga(); P.tumble(w.v.x * 0.4, 1, w.v.z * 0.4, 2); return; } this.vAntes = now; }
    }
    if (livre && (w.mode === 'paraquedas' ? I.held('atacar') : w.asas > 0.6 && I.held('atacar'))) this.fumaca(dt, w.p, w.v); this.desenha();
  }
  /** Coloured smoke from the heels. */
  private fumaca(dt: number, p: Vec, v: Vec, c = this.estampa.fumo) { const g = this.g; if ((this.fumo -= dt) > 0) return; this.fumo = 0.035; c.forEach((q, i) => { const o = (i - (c.length - 1) / 2) * 0.8, y = g.player.me.yaw, b = 0.9; g.fx.smoke.add({ x: p.x + Math.cos(y) * o - Math.sin(y) * b, y: p.y - 0.35, z: p.z - Math.sin(y) * o - Math.cos(y) * b, vx: v.x * 0.06, vy: 0.1, vz: v.z * 0.06, life: 7, s0: 0.22, s1: 2.6, r: q[0], g: q[1], b: q[2], a: 0.58, drag: 0.7, grav: 0.04, wind: 0.35 }); }); }

  // ---- what hangs above the head
  private desenha() {
    const g = this.g, P = g.player, w = P.walker, p = P.me.p, e = this.estampa, asa = w.velame === VELAMES.asa, n = w.mode !== 'paraquedas' ? '' : asa ? 'asa_delta' : e.n; if (n !== this.velaN) { if (this.vela >= 0) g.props.free(this.vela); this.vela = -1; this.velaN = n; if (n) { this.vela = g.props.alloc(n, asa ? 0xffd21f : e.c1, asa ? 0x16834a : e.c2, 500); if (!asa) g.audio?.at('abre', p.x, p.y, p.z, 1); } }
    if (this.vela < 0) return; const k = asa ? 1 : 0.25 + 0.75 * w.chute, sway = Math.sin(this.rel * 1.4) * 0.03; Q.setFromAxisAngle(Y, P.me.yaw); Q.multiply(QQ.setFromAxisAngle(Z, w.bank * (asa ? 0.62 : 0.34) + sway)); Q.multiply(QQ.setFromAxisAngle(X, asa ? 0.10 + w.dive * 0.42 - w.brake * 0.2 : -0.05 + w.brake * 0.16)); V.set(p.x, p.y + (asa ? 1.0 : 0.46), p.z); M.compose(V, Q, S1.set(k, k, k)); g.props.put(this.vela, M);
  }
  private solta() { if (this.vela >= 0) this.g.props.free(this.vela); this.vela = -1; this.velaN = ''; }
  /** The cloth stays behind on the ground for a while. */
  private pano(p: Vec, c1: number, c2: number) { const g = this.g; if (g.sea.isWater(p.x, p.z)) return; const y = g.phys.floor(p.x, p.z, p.y + 0.6), n = g.props.alloc('velame_chao', c1, c2, 180); if (n < 0) return; const a = g.player.me.yaw; g.props.set(n, p.x - Math.sin(a) * 3, y, p.z - Math.cos(a) * 3, a, 0.8); this.chao.push({ n, t: 26 }); }
  /** Lets go of the hang glider: it stays where it is. */
  private larga() { const g = this.g, w = g.player.walker, p = w.p; w.velame = VELAMES.quadrado; w.firme = false; this.solta(); if (this.asaChao < 0 && !g.sea.isWater(p.x, p.z)) { this.asaChao = g.props.alloc('asa_delta', 0xffd21f, 0x16834a, 300); if (this.asaChao >= 0) g.props.set(this.asaChao, p.x + Math.cos(w.yaw) * 2.4, g.phys.floor(p.x, p.z, p.y + 1) + 0.15, p.z - Math.sin(w.yaw) * 2.4, w.yaw + 0.3); } this.asaT = 34; }
  private asaParada(dt: number) { if (this.asaT > 0 && (this.asaT -= dt) <= 0) { if (this.asaChao >= 0) this.g.props.free(this.asaChao); this.asaChao = -1; } }

  /** On the ground, in the water, or worse. */
  private acaba() {
    const g = this.g, P = g.player, S = this.S!, w = P.walker, p = P.pos, asa = S.asa, h0 = S.y - Math.max(0, p.y), bem = !P.me.down && !P.auto && !P.me.dead, abriu = S.abriu; this.S = null; w.planar = false; P.me.an.giro[0] = P.me.an.giro[1] = 0; if (asa) this.larga(); else this.solta(); if (bem && w.mode === 'chao' && abriu && !asa) this.pano(p, this.estampa.c1, this.estampa.c2);
    const pt = this.ponto; this.ponto = null; if (h0 < 24 || !bem || g.dir?.run) return; const f = this.flags; let pts = Math.round(S.pts), d = 1e9; for (const q of daqui()) d = Math.min(d, Math.hypot(p.x - q.alvo[0], p.z - q.alvo[1])); if (d < 26 && !asa) pts += Math.round((1 - d / 26) * 1200 + (d < 2 ? 800 : 0)); if (asa) pts = Math.round(S.dist * 0.9 + S.t * 4); if (w.mode === 'agua') pts = Math.round(pts * 0.6);
    f.saltos = (f.saltos ?? 0) + 1; const best = pts > (f.melhorSalto ?? 0); if (best) f.melhorSalto = pts; let ganho = 0; if (pt && d < 26) { const k = 'pulo_' + pt.id, was = f[k] ?? 0; if (pts > was) { f[k] = pts; ganho = Math.round((pts - was) * 0.4 / 10) * 10; } } if (ganho > 0) P.money += ganho;
    g.audio?.ui(best || ganho ? 'pipa' : 'chegada'); g.combat.after(0.7, () => g.hud?.toast(asa ? fmt(T('Voo de {n} m: {p} pontos', '{n} m flight: {p} points', 'Vuelo de {n} m: {p} puntos'), { n: num(S.dist, 0), p: num(pts, 0) }) : fmt(T('Salto: {p} pontos', 'Jump: {p} points', 'Salto: {p} puntos'), { p: num(pts, 0) }), [asa ? tr(T('{t} s no ar', '{t} s in the air', '{t} s en el aire'), { t: Math.round(S.t) }) : tr(abriu ? T('{t} s em queda livre, abriu a {h} m', '{t} s of free fall, opened at {h} m', '{t} s en caída libre, abrió a {h} m') : T('{t} s em queda livre', '{t} s of free fall', '{t} s en caída libre'), { t: num(S.livre, 1), h: Math.round(abriu) }), S.truques ? tr(T('manobras: {n}', 'tricks: {n}', 'maniobras: {n}'), { n: S.truques }) : '', d < 26 && !asa ? tr(T('alvo a {d} m', 'target {d} m away', 'blanco a {d} m'), { d: num(d, 1) }) : '', ganho ? '+ ' + money(ganho) : '', best ? tr(T('recorde!', 'new best!', '¡récord!')) : ''].filter(Boolean).join(' · '), 'salto')); g.dir?.store(false);
    if (this.dupla === null && g.par && !g.par.away && between(g.par.p.p, p) < 30 && !g.papo.falou('chaosalto', 240)) g.combat.after(2.4, () => g.papo.say(CHAO[(f.saltos ?? 0) % CHAO.length]));
  }

  // ---- the two of them
  /** The companion jumps as well, if there is one within reach. Called by Par when the player has left an aircraft. */
  juntos(perto = 14): boolean {
    const g = this.g, q = g.par, P = g.player; if (!q || this.dupla || q.stay || q.p.down || q.p.gone || P.walker.velame === VELAMES.asa) return false; const near = !q.away && between(q.p.p, P.pos) < perto && Math.abs(q.p.p.y - P.y) < 26; if (!near) return false; const p = q.p; if (p.auto) p.auto.empty(p); q.solta(); p.an.loop = ''; p.an.hold = ''; p.item = ''; p.watch(null); p.an.ease(0.3); this.dupla = { p, o: { x: p.p.x, y: p.p.y, z: p.p.z }, v: { ...P.walker.v }, open: false, k: 0, n: -1, t: 0, so: false }; if (!g.papo.falou('pula', 200)) g.papo.say(PULA[this.frase++ % PULA.length]); return true;
  }
  /** The companion is taken care of here. */
  leva(p: Person) { return this.dupla?.p === p; }
  private casal(dt: number) {
    const D = this.dupla, g = this.g, P = g.player; if (!D) return; const p = D.p, w = P.walker, q = p.p; D.t += dt; if (p.gone || p.down || P.me.dead) { this.fimDupla(false); return; } const no = !P.auto && !P.me.down && (w.mode === 'queda' || w.mode === 'paraquedas'), h = this.altura(q); if (!no) D.so = true; const quer = (w.mode === 'paraquedas' && no) || (D.so && h < 90) || h < 55; if (quer && !D.open && D.t > 0.7) { D.open = true; D.k = 0; const e = ESTAMPAS[0]; D.n = g.props.alloc('paraquedas', 0x2a9d8f, e.c2, 500); g.audio?.at('abre', q.x, q.y, q.z, 0.8); }
    const yaw = no ? w.yaw : p.yaw, s = Math.sin(yaw), c = Math.cos(yaw), side = D.open ? 8.5 : 2.1, back = D.open ? -5 : 0.5, up = D.open ? 2.4 : 0.15; if (!D.so && D.t < 0.95) { /* the leap over the edge */ const e = smooth(0, 1, D.t / 0.95), tx = P.x + c * side + s * back, tz = P.z - s * side + c * back; const x = lerp(D.o.x, tx, e), y = lerp(D.o.y, P.y + up, e * e) + 1.5 * 4 * e * (1 - e) * (1 - e), z = lerp(D.o.z, tz, e); D.v.x = w.v.x; D.v.y = w.v.y; D.v.z = w.v.z; q.x = x - D.v.x * dt; q.y = y - D.v.y * dt; q.z = z - D.v.z * dt; } else if (!D.so) { const tx = P.x + c * side + s * back, tz = P.z - s * side + c * back, ty = P.y + up, k = 1.9; D.v.x += (clamp((tx - q.x) * k, -22, 22) + w.v.x - D.v.x) * damp(3, dt); D.v.z += (clamp((tz - q.z) * k, -22, 22) + w.v.z - D.v.z) * damp(3, dt); const wv = D.open && w.mode !== 'paraquedas' ? -6 : w.v.y + clamp((ty - q.y) * k, -7, 7); D.v.y += (wv - D.v.y) * damp(D.open ? 2.2 : 3, dt); } else { const a = Math.atan2(P.x - q.x, P.z - q.z), d = Math.hypot(P.x - q.x, P.z - q.z), sp = D.open ? Math.min(9, d * 0.7) : 6; D.v.x += (Math.sin(a) * sp - D.v.x) * damp(1.2, dt); D.v.z += (Math.cos(a) * sp - D.v.z) * damp(1.2, dt); D.v.y += ((D.open ? -5 : -46) - D.v.y) * damp(D.open ? 1.8 : 0.3, dt); p.yaw = wrapPi(p.yaw + wrapPi(a - p.yaw) * damp(2, dt)); }
    if (D.t >= 0.95) { /* walls */ const l = Math.hypot(D.v.x, D.v.z), hit = l > 0.3 ? g.phys.ray(q.x, q.y + 0.9, q.z, D.v.x / l, 0, D.v.z / l, l * dt + 1.1, MUNDO) : null; if (hit) { D.v.x *= -0.4; D.v.z *= -0.4; } }
    q.x += D.v.x * dt; q.y += D.v.y * dt; q.z += D.v.z * dt; p.v.x = D.v.x; p.v.y = D.v.y; p.v.z = D.v.z; if (no) p.yaw = wrapPi(p.yaw + wrapPi(w.yaw - p.yaw) * damp(4, dt)); D.k = Math.min(1, D.k + dt * 0.9); p.an.body = D.open ? 'paraquedas' : 'queda'; p.an.vy = D.v.y; p.an.ride.turn = no ? w.bank : 0; p.an.ride.lean = no ? w.brake : 0.4; if (D.n >= 0) { const k = 0.25 + 0.75 * D.k; Q.setFromAxisAngle(Y, p.yaw).multiply(QQ.setFromAxisAngle(Z, p.an.ride.turn * 0.34)); V.set(q.x, q.y + 0.46, q.z); M.compose(V, Q, S1.set(k, k, k)); g.props.put(D.n, M); }
    const f = g.phys.floor(q.x, q.z, q.y + 1.2); if (g.sea.isWater(q.x, q.z) && q.y < 0.6 && f < 0.4) { this.fimDupla(false); return; } if (D.t > 1.1 && f > q.y + 1.15) { /* inside something solid: they will turn up again */ this.fimDupla(false); return; } if (q.y <= f + 0.05 && D.t > 0.8) { q.y = f; this.fimDupla(true); }
  }
  private fimDupla(bem: boolean) { const D = this.dupla!, g = this.g, p = D.p; this.dupla = null; if (D.n >= 0) { g.props.free(D.n); if (bem) this.pano(p.p, 0x2a9d8f, 0xf4e8d0); } p.an.body = 'pe'; p.an.giro[0] = p.an.giro[1] = 0; p.v.x = p.v.y = p.v.z = 0; p.an.ease(0.3); if (p.gone || !g.par || g.par.p !== p) return; if (bem) p.place(p.p.x, p.p.y + 0.02, p.p.z, p.yaw); else g.par.hide(); }

  // ---- targets on the ground, vultures in the air
  private poeAlvos() { const g = this.g, e = g.eye; for (const s of daqui()) { const [x, z] = s.alvo, d = Math.hypot(x - e.x, z - e.z), n = this.alvos.get(s.id); if (d < 620 && n === undefined) { const y = g.phys.floor(x, z, Math.max(0, g.ter.y(x, z)) + 3), k = g.props.alloc('alvo', 0xffffff, 0xffffff, 700); if (k >= 0) g.props.set(k, x, y + 0.02, z, 0, 0.8); this.alvos.set(s.id, k); } else if (d > 700 && n !== undefined) { if (n >= 0) g.props.free(n); this.alvos.delete(s.id); } } }
  private urubus(dt: number) {
    const g = this.g, e = g.eye, sol = (1 - g.env.night) * (1 - g.env.rain); let k = 0; if (sol > 0.45) for (let i = 0; i < TERMICAS.length; i++) { const [cx, cz, r, , top] = TERMICAS[i]; if (Math.hypot(cx - e.x, cz - e.z) > 900) continue; for (let j = 0; j < 5; j++) { const f = i * 5 + j, w = (0.16 + 0.03 * (f % 4)) * (i % 2 ? 1 : -1), a = this.rel * w + f * 1.7, R = r * (0.34 + 0.12 * (f % 5)), x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R, y = lerp(Math.max(g.ter.y(cx, cz), 0) + 70, top - 20, 0.5 + 0.5 * Math.sin(this.rel * 0.011 + f * 2.3)) + Math.sin(this.rel * 0.7 + f) * 1.2, s = Math.sign(w); let n = this.bird[k]; if (n === undefined) { n = g.props.alloc('urubu', 0xffffff, 0xffffff, 900); this.bird.push(n); } k++; if (n < 0) continue; Q.setFromAxisAngle(Y, a + (s * Math.PI) / 2).multiply(QQ.setFromAxisAngle(Z, -s * 0.42 + 0.06 * Math.sin(this.rel * 1.3 + f))); V.set(x, y, z); M.compose(V, Q, S1.set(1.5, 1.5, 1.5)); g.props.put(n, M); } }
    while (this.bird.length > k) { const n = this.bird.pop()!; if (n >= 0) g.props.free(n); } void dt;
  }

  // ---- the school
  private escola(dt: number) {
    const g = this.g, s = g.lay.spots.escola; if (!s) return; const P = g.player, d = Math.hypot(s.x - P.x, s.z - P.z); if ((this.neusaT -= dt) > 0) return; this.neusaT = 0.4; const c = Math.cos(s.r), q = Math.sin(s.r), x = s.x + -1.5 * c + 0.75 * q, z = s.z + 1.5 * q + 0.75 * c, n = this.neusa; if (n && (n.gone || n.dead || d > 130)) { if (!n.gone) g.dismiss(n); this.neusa = null; } else if (!n && d < 105 && g.peds && g.crowd.left > 6) { const p = g.person('p_lady', x, s.y, z, s.r, { 10: 0x8a5a3b, 11: 0xd9d4cc }, 'civil'), e = g.peds.add(p); e.stay = true; e.st = 'parado'; e.loop = 'cintura'; e.t = 1e9; p.an.loop = 'cintura'; p.an.ease(0); p.name = 'Neusa'; this.neusa = p; }
    if (n && !n.gone && !n.down && d < 7 && !g.dir?.run && !P.auto && g.time > this.diz && !g.papo.talking) { this.diz = g.time + 80; g.papo.say([NEUSA[this.frase++ % NEUSA.length]], { neusa: n }); n.an.play('aponta'); }
  }
  /** The counter of the school. */
  loja(d: Director): Shop {
    const g = this.g, P = g.player, f = this.flags, vai = (fn: () => void) => () => { g.combat.after(0.05, () => { g.hud?.pages.clear(); fn(); }); };
    return { kind: 'salto', title: T('Escola Cai-Cai', 'Cai-Cai Jumping School', 'Escuela Cai-Cai'), greet: T('A primeira queda é de graça. A segunda já é aula.', 'The first fall is free. The second one is a lesson.', 'La primera caída es gratis. La segunda ya es clase.'), items: () => {
      const L: Item[] = [{ name: T('Salto de avião, a 1.200 m', 'Plane jump from 1,200 m', 'Salto de avión a 1.200 m'), note: g.par && !g.par.stay ? T('Vocês dois saltam juntos', 'You both jump together', 'Saltan los dos juntos') : undefined, price: 120, buy: vai(() => this.sobeAviao()), stay: false }, { name: T('Salto de helicóptero, sobre a praia', 'Helicopter jump over the beach', 'Salto de helicóptero sobre la playa'), price: 90, buy: vai(() => this.sobeHeli()), stay: false }];
      for (const s of SALTOS) L.push({ name: s.nome as Txt, note: f['pulo_' + s.id] ? tr(T('Melhor: {n} pontos', 'Best: {n} points', 'Mejor: {n} puntos'), { n: num(f['pulo_' + s.id], 0) }) : T('Levamos você até o topo', 'We take you to the top', 'Te llevamos hasta la cima'), price: s.preco, buy: vai(() => this.leveAoTopo(s)), stay: false });
      L.push({ name: T('Macacão com asas', 'Wingsuit', 'Traje de alas'), note: T('Segure {correr} na queda', 'Hold {correr} while falling', 'Mantén {correr} en la caída'), price: 2500, off: f.asas ? T('Você já tem', 'Owned', 'Ya lo tienes') : undefined, buy: () => { f.asas = 1; } }, { name: T('Paraquedas para o carro', 'Parachute for the car', 'Paracaídas para el coche'), note: T('No ar, aperte {pular}', 'In the air, press {pular}', 'En el aire, pulsa {pular}'), price: 900, off: f.paracarro ? T('Você já tem', 'Owned', 'Ya lo tienes') : undefined, buy: () => { f.paracarro = 1; } });
      ESTAMPAS.forEach((e, i) => { const own = i === 0 || ((f.velames ?? 0) >> i) & 1; L.push({ name: fmt(T('Velame: {n}', 'Canopy: {n}', 'Vela: {n}'), { n: tr(e.nome) }), note: own && (f.velame ?? 0) !== i ? T('Usar este', 'Use this one', 'Usar este') : undefined, price: own ? 0 : e.preco, off: (f.velame ?? 0) === i ? T('Já em uso', 'In use', 'En uso') : undefined, buy: () => { f.velames = (f.velames ?? 0) | (1 << i); f.velame = i; P.chute = true; }, stay: true }); }); void d; return L;
    } };
  }
  /** Edge of the roof on the side of the target. */
  topo(s: Salto): { x: number; y: number; z: number; r: number } { const g = this.g, r = Math.atan2(s.alvo[0] - s.x, s.alvo[1] - s.z), a = Math.sin(r), b = Math.cos(r), F = (d: number) => g.phys.floor(s.x + a * d, s.z + b * d, 420); if (s.rocha) return { x: s.x, y: F(0), z: s.z, r }; let hi = -99, last = 0; for (let d = 0; d < 34; d += 0.5) hi = Math.max(hi, F(d)); for (let d = 0; d < 34; d += 0.5) { const y = F(d); if (y > hi - 14) last = d; } const d = Math.max(0, last - 1.3); return { x: s.x + a * d, y: F(d), z: s.z + b * d, r }; }
  leveAoTopo(s: Salto) { const g = this.g, P = g.player; this.ponto = s; P.chute = true; g.hud?.fade(1, 0.4); P.busy = 1.2; g.combat.after(0.55, () => { const q = this.topo(s); P.warp(q.x, q.y + 0.05, q.z, q.r); this.ponto = s; const r = g.par; if (r && !r.stay) { r.beside(q.x - Math.sin(q.r) * 1.1 + Math.cos(q.r) * 0.9, g.phys.floor(q.x - Math.sin(q.r) * 1.1 + Math.cos(q.r) * 0.9, q.z - Math.cos(q.r) * 1.1 - Math.sin(q.r) * 0.9, q.y + 1.5) + 0.02, q.z - Math.cos(q.r) * 1.1 - Math.sin(q.r) * 0.9, q.r); } g.env.setTime(g.env.time + 0.2); g.hud?.fade(0, 0.8); g.hud?.toast(s.nome, T('Corra, pule e mire no alvo vermelho', 'Run, jump and aim for the red target', 'Corre, salta y apunta al blanco rojo'), 'salto'); }); }
  private sobeAviao() {
    const g = this.g, P = g.player; P.chute = true; g.hud?.fade(1, 0.4); P.busy = 1.2; g.combat.after(0.55, () => { const [x, z] = SALTOS[(g.rnd() * 5) | 0].alvo, an = g.rnd() * 6.28, x0 = x - Math.sin(an) * 420, z0 = z - Math.cos(an) * 420, y = 1200, a = g.auto('andorinha', x0, y, z0, an, { c1: 0xf4f1ea, c2: 0xff7a1a, role: 'figura', tag: 'escola' }), v = a.v as Plane, p = g.person('p_run', x0, y, z0, an, {}, 'civil'); a.board(p, 0); p.an.ease(0); v.launch(x0, y, z0, an, 42); a.brain = { tick: () => { v.throttle = 0.55; v.aim = { x: Math.sin(an), y: 0.02, z: Math.cos(an) }; } }; P.sitIn(a, 1); const r = g.par; if (r && !r.stay && a.seats.length > 2) { if (r.away) r.volta(); a.board(r.p, 2); r.p.an.ease(0); } g.cam.snap(an); this.fretado = { a, p, t: 0 }; g.hud?.fade(0, 0.8); g.audio?.ui('missao'); g.hud?.hint(T('{veiculo} salta do avião.', '{veiculo} jumps from the plane.', '{veiculo} salta del avión.'), 8); });
  }
  private sobeHeli() {
    const g = this.g, P = g.player; P.chute = true; g.hud?.fade(1, 0.4); P.busy = 1.2; g.combat.after(0.55, () => { const x = 868, z = -10, y = 620, a = g.auto('beijaflor', x, y, z, Math.PI, { c1: 0xffd21f, c2: 0x16834a, role: 'figura', tag: 'escola' }), p = g.person('p_run', x, y, z, 0, {}, 'civil'); a.board(p, 0); p.an.ease(0); a.v.place(x, y, z, Math.PI); a.v.engineOn = true; const h = a.v as Heli; h.rotor = 1; a.brain = { tick: () => { const b = a.v.b; b.b.setLinvel({ x: Math.sin(this.rel * 0.3) * 0.6, y: (y - b.p.y) * 0.8, z: 0 }, true); b.b.setAngvel({ x: 0, y: 0, z: 0 }, true); h.rotor = 1; } }; P.sitIn(a, 1); const r = g.par; if (r && !r.stay && a.seats.length > 2) { if (r.away) r.volta(); a.board(r.p, 2); r.p.an.ease(0); } g.cam.snap(Math.PI); this.fretado = { a, p, t: 0 }; g.hud?.fade(0, 0.8); g.audio?.ui('missao'); g.hud?.hint(T('{veiculo} salta do helicóptero.', '{veiculo} jumps from the helicopter.', '{veiculo} salta del helicóptero.'), 8); });
  }
  /** aircraft of the school in the air */ fretado: { a: Auto; p: Person; t: number } | null = null;
  private devolve(dt: number) { const F = this.fretado, g = this.g; if (!F) return; F.t += dt; if (F.a.gone) { this.fretado = null; g.dismiss(F.p); return; } if (g.player.auto === F.a) { if (F.t > 150) g.player.leave(true); return; } const b = F.a.v.b.p, d = Math.hypot(b.x - g.eye.x, b.y - g.eye.y, b.z - g.eye.z); if (F.t > 6 && (d > 480 || !g.onScreen(b.x, b.y, b.z)) && ![...F.a.who].some((q) => q && q === g.par?.p)) { g.scrap(F.a); g.dismiss(F.p); this.fretado = null; } }

  // ---- hang glider
  /** Off the ramp: a few steps, and the ground is gone. */
  decola() { const g = this.g, P = g.player, w = P.walker, s = g.lay.spots.rampa!; if (!s) return; if (this.asaChao >= 0) { g.props.free(this.asaChao); this.asaChao = -1; this.asaT = 0; } const a = Math.sin(s.r), b = Math.cos(s.r); P.warp(s.x + a * 2.6, s.y + 1.7, s.z + b * 2.6, s.r); w.mode = 'paraquedas'; w.velame = VELAMES.asa; w.firme = true; w.chute = 1; w.v.x = a * 12; w.v.y = 0.4; w.v.z = b * 12; w.bank = 0; g.cam.snap(s.r); g.audio?.at('arremesso', w.p.x, w.p.y, w.p.z, 0.8, 0.7); if (g.par && !g.par.away && between(g.par.p.p, P.pos) < 14 && !g.papo.falou('asa', 300)) g.papo.say(ASA); if (!this.ja('asa', 1e9)) g.hud?.hint(T('Incline para virar, para a frente para mergulhar, para trás para planar. Onde os urubus giram, o ar sobe.', 'Lean to turn, forward to dive, back to glide. Where the vultures circle, the air rises.', 'Inclínate para girar, adelante para bajar, atrás para planear. Donde giran los buitres, el aire sube.'), 12); }

  // ---- crates from the sky
  private doCeu(dt: number) {
    const g = this.g, P = g.player, C = this.caixa; this.devolve(dt); if (!C) { if (g.dir?.run || g.dir?.quiet || !g.dir || g.police?.level) return; if ((this.espera -= dt) < 0) { this.espera = 40; this.manda(); } return; }
    C.t += dt; if (C.y > C.chao) { C.y = Math.max(C.chao, C.y - 6.2 * dt); const s = Math.sin(C.t * 0.9), k = Math.min(1, 0.25 + C.t * 0.6), y = C.t * 0.12; Q.setFromAxisAngle(Y, y).multiply(QQ.setFromAxisAngle(Z, s * 0.07)); V.set(C.x + s * 0.7, C.y, C.z); M.compose(V, Q, S1.set(1, 1, 1)); g.props.put(C.n, M); V.y += 0.2; M.compose(V, Q, S1.set(k, k, k)); g.props.put(C.vela, M); if (C.y === C.chao) { g.props.free(C.vela); C.vela = -1; g.props.set(C.n, C.x, C.chao, C.z, y); this.pano({ x: C.x, y: C.chao, z: C.z }, 0xff7a1a, 0xf4e8d0); g.audio?.at('pacote_quebra', C.x, C.chao, C.z, 1, 0.7, 120); for (let i = 0; i < 14; i++) { const q = (i / 14) * 6.283; g.fx.smoke.add({ x: C.x + Math.sin(q) * 0.8, y: C.chao + 0.15, z: C.z + Math.cos(q) * 0.8, vx: Math.sin(q) * 2.4, vy: 0.6, vz: Math.cos(q) * 2.4, life: 1.6, s0: 0.3, s1: 1.4, r: 0.72, g: 0.66, b: 0.56, a: 0.5, drag: 2.2 }); } } }
    if ((C.fumo -= dt) < 0 && Math.hypot(C.x - g.eye.x, C.z - g.eye.z) < 420) { C.fumo = C.y > C.chao ? 0.08 : 0.16; g.fx.smoke.add({ x: C.x, y: C.y + 1.1, z: C.z, vx: 0, vy: C.y > C.chao ? 0.2 : 2.4, vz: 0, life: 6, s0: 0.4, s1: 3, r: 1, g: 0.42, b: 0.12, a: 0.6, drag: 0.4, grav: -0.05, wind: 0.6 }); } if (C.t > 260 || Math.hypot(C.x - P.x, C.z - P.z) > 620 || g.dir?.run) this.tiraCaixa();
  }
  /** Finds open pavement ahead of the player and lets a crate fall there. */
  manda(): boolean {
    const g = this.g, P = g.player; for (let i = 0; i < 24; i++) { const a = g.cam.yaw + (g.rnd() - 0.5) * 2.4, d = 55 + g.rnd() * 95, x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d, gy = g.ter.y(x, z); if (gy < 1.5 || g.sea.isWater(x, z) || g.lay.roadDist(x, z, false) < 0.8) continue; const y = g.phys.floor(x, z, 420); if (y - gy > 1.2 || Math.abs(g.phys.floor(x + 1.5, z, y + 2) - y) > 0.3 || Math.abs(g.phys.floor(x, z + 1.5, y + 2) - y) > 0.3) continue; const n = g.props.alloc('caixa_ceu', 0xffffff, 0xffffff, 600), v = g.props.alloc('paraquedas', 0xff7a1a, 0xf4e8d0, 900); this.caixa = { x, y: y + 150, z, chao: y, n, vela: v, t: 0, fumo: 0 }; g.hud?.toast(T('Entrega aérea', 'Air delivery', 'Entrega aérea'), T('Uma caixa está caindo aqui perto. Siga a fumaça laranja.', 'A crate is falling nearby. Follow the orange smoke.', 'Una caja está cayendo cerca. Sigue el humo naranja.'), 'entrega'); g.audio?.ui('mensagem'); return true; } return false;
  }
  private tiraCaixa() { const C = this.caixa, g = this.g; if (!C) return; if (C.n >= 0) g.props.free(C.n); if (C.vela >= 0) g.props.free(C.vela); this.caixa = null; this.espera = 330 + g.rnd() * 300; }
  private abre() { const g = this.g, C = this.caixa!, P = g.player, q = DO_CEU[Math.floor(g.rnd() * DO_CEU.length)]; P.me.an.play('pega'); g.audio?.at('pacote_abre', C.x, C.chao + 0.6, C.z, 1); this.tiraCaixa(); const m = q.d(g); if (m) P.money += m; g.combat.after(0.5, () => { g.audio?.ui(m > 100 || !m ? 'ganhou' : 'clica'); g.hud?.toast(q.t, m ? '+ ' + money(m) : '', 'bonus'); }); }

  // ---- a parachute for the car
  private carroVoa(dt: number) {
    const g = this.g, P = g.player, a = P.auto, C = this.carro; if (C && (C.a.gone || C.a.v.dead || C.a !== a || C.k < 0)) { g.props.free(C.n); this.carro = null; return; } if (!a || (a.kind !== 'carro' && a.kind !== 'moto')) { this.noAr = 0; return; } const b = a.v.b, on = g.phys.ray(b.p.x, b.p.y + 0.3, b.p.z, 0, -1, 0, a.v.model.H + 0.8, MUNDO); this.noAr = on ? 0 : this.noAr + dt;
    if (!C) { if (this.noAr < 0.7 || !this.flags.paracarro || !g.input.hits('pular') || b.p.y - g.phys.floor(b.p.x, b.p.z, b.p.y - 1) < 7) return; this.carro = { a, n: g.props.alloc('paraquedas', 0xff7a1a, 0xffd21f, 600), k: 0 }; g.audio?.at('abre', b.p.x, b.p.y, b.p.z, 1); if (g.par?.p.auto === a && !g.papo.falou('paracarro', 200)) g.papo.say(CARRO); return; }
    C.k = Math.min(1, C.k + dt * 1.2); if (on) { this.pano({ x: b.p.x, y: b.p.y, z: b.p.z }, 0xff7a1a, 0xffd21f); C.k = -1; return; } const v = b.b.linvel(), w = b.b.angvel(), K = C.k; b.b.setLinvel({ x: v.x * (1 - 0.35 * dt * K), y: v.y + clamp(9.8 + (-6.2 - v.y) * 2.4, -2, 34) * dt * K, z: v.z * (1 - 0.35 * dt * K) }, true); const u = b.u; b.b.setAngvel({ x: w.x * (1 - 2.2 * dt * K) + u.z * -2.6 * dt * -K, y: w.y * (1 - 1.5 * dt), z: w.z * (1 - 2.2 * dt * K) + u.x * 2.6 * dt * K }, true); const s = (0.4 + 0.6 * K) * clamp(a.v.model.L / 3.2, 0.9, 1.9); Q.setFromAxisAngle(Y, b.yaw()); V.set(b.p.x, b.p.y + a.v.model.H * 0.55 - 0.6 * s, b.p.z); M.compose(V, Q, S1.set(s, s, s)); g.props.put(C.n, M);
  }

  // ---- things to do
  offer(): { name: Txt | null; use: () => void; alt: null } | null {
    const g = this.g, P = g.player; if (P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.dir?.run) return null; const C = this.caixa; if (C && C.y === C.chao && Math.hypot(C.x - P.x, C.z - P.z) < 1.9 && Math.abs(C.chao - P.y) < 2) return { name: T('Abrir a caixa', 'Open the crate', 'Abrir la caja'), use: () => this.abre(), alt: null }; const s = g.lay.spots.rampa; if (s && Math.hypot(s.x - Math.sin(s.r) * 2.4 - P.x, s.z - Math.cos(s.r) * 2.4 - P.z) < 5 && Math.abs(P.y - s.y) < 4) return { name: T('Voar de asa-delta', 'Fly the hang glider', 'Volar en ala delta'), use: () => this.decola(), alt: null }; return null;
  }

  // ---- the cloth of the flying suit, stretched between wrists, hips and ankles
  /** Called when the skeleton of this frame is ready. */
  pele() {
    const g = this.g, P = g.player, w = P.walker, k = w.asas; if (!g.pipe) return; if (k < 0.03) { if (this.asas) this.asas.visible = false; return; } if (!this.asas) { const G = new BufferGeometry(), n = 28, p = (this.asasP = new BufferAttribute(new Float32Array(n * 3), 3)); p.setUsage(DynamicDrawUsage); G.setAttribute('position', p); G.setAttribute('normal', new BufferAttribute(new Int8Array(n * 4), 4, true)); const col = new Uint8Array(n * 4), pbr = new Uint8Array(n * 4), ix: number[] = []; for (let i = 0; i < n; i++) { const c = i % 14 < 5 ? [255, 122, 26] : i % 14 < 10 ? [255, 122, 26] : [23, 54, 92]; col.set([c[0], c[1], c[2], 255], i * 4); pbr.set([200, 0, 0, 0], i * 4); } for (const o of [0, 14]) { const f = (a: number, b: number, c: number) => (o ? ix.push(o + a, o + c, o + b) : ix.push(o + a, o + b, o + c)); for (const s of [0, 5]) { const h = (a: number, b: number, c: number) => (s ? f(s + a, s + c, s + b) : f(s + a, s + b, s + c)); h(0, 1, 2); h(0, 2, 3); h(0, 3, 4); } f(10, 11, 12); f(10, 12, 13); } G.setAttribute('acol', new BufferAttribute(col, 4, true)); G.setAttribute('_pbr', new BufferAttribute(pbr, 4, true)); G.setIndex(ix); const m = new Mesh(G, mats.plain()); m.frustumCulled = false; m.matrixAutoUpdate = false; this.asas = m; g.pipe.add(m, { depth: mats.depth() }); }
    const m = this.asas, r = P.me.an.r, o = P.me.p, A = this.asasP!.array as Float32Array, N = m.geometry.getAttribute('normal').array as Int8Array, pt = (b: number, y = 0, s = 0) => { const q = r.point(b, 0, y, s); return [q[0] - o.x, q[1] - o.y, q[2] - o.z]; }, L = [[B.armL, B.foreL, B.handL, B.thighL, B.shinL], [B.armR, B.foreR, B.handR, B.thighR, B.shinR]]; const F: number[][] = []; for (const [a, f, h, t, sh] of L) { const H = pt(h), T_ = pt(t), S = pt(sh); F.push(pt(a, -0.06), pt(f), H, S.map((v, i) => lerp(v, H[i], 0.12)), T_); } F.push(pt(B.thighL), pt(B.footL), pt(B.footR), pt(B.thighR)); const c = F[4].map((v, i) => (F[2][i] - v)), e = F[9].map((v, i) => F[4][i] - v), nx = c[1] * e[2] - c[2] * e[1], ny = c[2] * e[0] - c[0] * e[2], nz = c[0] * e[1] - c[1] * e[0], l = Math.hypot(nx, ny, nz) || 1, s = ny < 0 ? -127 : 127; for (let i = 0; i < 28; i++) { const q = F[i % 14], b = i < 14 ? 1 : -1; for (let j = 0; j < 3; j++) A[i * 3 + j] = lerp(F[4][j], q[j], k); N[i * 4] = (b * s * nx) / l; N[i * 4 + 1] = (b * s * ny) / l; N[i * 4 + 2] = (b * s * nz) / l; } this.asasP!.needsUpdate = true; m.geometry.getAttribute('normal').needsUpdate = true; m.matrix.makeTranslation(o.x, o.y, o.z); m.matrixWorldNeedsUpdate = true; m.visible = !g.cam.first;
  }
}

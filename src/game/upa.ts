// The emergency clinic that never closes, one in every city: take a number, wait, see the nurse, wait, see the doctor, who wants an X-ray from a machine that has been out of order since March.
import { BufferGeometry, Mesh, type Vector3, type Vector4 } from 'three';
import { clamp, hypot, smooth, wrapPi } from '../core/math.ts';
import { fmt, tr, type Txt } from '../core/i18n.ts';
import { U, mats } from '../gfx/materials.ts';
import { Placas } from '../gfx/placas.ts';
import type { Pipeline } from '../gfx/pipeline.ts';
import { someone, outfit } from '../actors/looks.ts';
import type { Outfit } from '../gfx/crowd.ts';
import type { Person } from '../actors/person.ts';
import { B, type Rig } from '../actors/rig.ts';
import type { Assento } from '../actors/motion.ts';
import type { Placa } from '../world/obra.ts';
import { ESPERA, FARMACIA, MEDICA, PAINEL, RAIO_X, RECEPCAO, TRIAGEM, type Cor, type Voz } from './plantao.ts';
import { reach } from './convivas.ts';
import type { Game } from './game.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c], { PI, sin, cos, abs, max, min } = Math;
/* The building from above: u to the right for somebody who looks at it from the street, v from the street to the back. Its floor, half its size inside, the middle from front to back, its height. */
const PISO = 0.16, LARG = 18.72, FUNDO = 8.92, MEIO = 2.2, ALTO = 3;
/** Rows of four plastic seats, all of them before the board. */
const FILAS: [number, number][] = [[-10, -4.9], [-7.4, -4.9], [-4.8, -4.9], [-10, -3.4], [-7.4, -3.4], [-4.8, -3.4], [-10, 0.9], [-7.4, 0.9], [-4.8, 0.9], [4.2, -4], [6.8, -4], [4.2, -2.4], [6.8, -2.4]];
export const LUGARES: [number, number][] = FILAS.flatMap(([u, v]): [number, number][] => [-0.825, -0.275, 0.275, 0.825].map((d) => [u + d, v]));
/** The bent plastic of the hall, the padded chairs at the desks. */
const PLASTICO: Assento = { y: 0.425, z: -0.055, tras: 0.16 }, CADEIRA: Assento = { y: 0.495, z: -0.02, tras: 0.1 };
/** Where one uses things: the ticket machine, the chair of the nurse and that of the doctor, the yellow door, the window of the pharmacy, the front desk; and the bed where one wakes up on a bad day. */
export const LOCAL = { totem: [1.0, -5.6], triagem: [-16.2, -1.5], medica: [9.1, 7.7], raiox: [-4.5, 4.75], farmacia: [14.6, 3.9], balcao: [9.8, -1.3], maca: [-14.5, 8.3] } as const satisfies Record<string, readonly [number, number]>;
/** Those who stand before the front desk. */
const BALCAO: [number, number][] = [[9.85, 0.85], [9.05, 0.8], [8.22, 0.9], [7.4, 0.82]];
type Papel = 'recepcao' | 'guarda' | 'enfermeiro' | 'medica' | 'farmacia';
interface Posto { q: Papel; u: number; v: number; du: number; dv: number; id: string; roupa: Outfit; senta: boolean }
const AZUL: Outfit = { 12: 0xa9cbe4, 13: 0x24384f, 14: 0x1c1c20 }, VERDE: Outfit = { 12: 0x2f9b8f, 13: 0x2f9b8f, 14: 0xf0f0ec, 15: 0x2f9b8f }, BRANCO: Outfit = { 12: 0xf7f7f3, 13: 0xf2f2ee, 14: 0xe8e8e4 };
const POSTOS: Posto[] = [
  { q: 'enfermeiro', u: -16.4, v: 0.1, du: 0, dv: -1, id: 'p_office', roupa: VERDE, senta: true }, { q: 'medica', u: 9.6, v: 9.4, du: 0, dv: -1, id: 'p_blouse', roupa: BRANCO, senta: true }, { q: 'recepcao', u: 12.22, v: 0.85, du: -1, dv: 0, id: 'p_blouse', roupa: AZUL, senta: true },
  { q: 'recepcao', u: 12.22, v: -3.5, du: -1, dv: 0, id: 'p_shirt', roupa: AZUL, senta: true }, { q: 'guarda', u: -3.35, v: -6.1, du: 1, dv: 0.25, id: 'guard', roupa: {}, senta: false }, { q: 'farmacia', u: 14.6, v: 2.32, du: 0, dv: 1, id: 'p_office', roupa: { ...BRANCO, 10: 0x9a6a48, 11: 0x7d7a76 }, senta: false },
];
type Mania = '' | 'celular' | 'testa' | 'barriga' | 'tosse' | 'dorme' | 'cruza';
const MANIAS: Mania[] = ['celular', 'dorme', 'tosse', 'cruza', 'testa', 'celular', 'barriga', '', 'tosse', 'dorme'];
type Sala = 'triagem' | 'medica';
interface Paciente { p: Person; u: number; v: number; yaw: number; vx: number; vz: number; r: [number, number][]; /** the whole way they were sent */ rota: [number, number][]; fim: (() => void) | null; /** the seat that is theirs, -1 = none */ lugar: number; /** 'vai' walks, 'baixa' sits down, 'sobe' gets up */ em: 'vai' | 'baixa' | 'sentado' | 'sobe' | 'pe' | 'deitado'; k: number; de: [number, number]; mania: Mania; t: number; vel: number; para: number; livre: number; sala: Sala | ''; /** place in the line before the front desk, -1 = none */ fila: number }
/** What the player has got through: the first wait, the nurse, the second wait, the doctor, the X-ray, the doctor again. */
type Passo = '' | 'espera1' | 'triagem' | 'espera2' | 'medica1' | 'raiox' | 'medica2';
const NOMES: Partial<Record<Voz, [Txt, string]>> = { painel: [T('Painel', 'Display', 'Pantalla'), '#ffb04a'], atendente: [T('Recepção', 'Front desk', 'Recepción'), '#a9cbe4'], enfermeiro: [T('Enfermeiro Wagner', 'Wagner, the nurse', 'Wagner, el enfermero'), '#5fd0c2'], medica: [T('Doutora Lívia', 'Doctor Lívia', 'Doctora Lívia'), '#f4f1ea'], motorista: [T('Farmácia', 'Pharmacy', 'Farmacia'), '#8fd6a6'] };
const PULSEIRA: Record<Cor, [Txt, Txt, number, number]> = { /* name, what it means, hours until the doctor calls, seconds that takes */ azul: [T('Pulseira azul', 'Blue wristband', 'Pulsera azul'), T('Não urgente', 'Not urgent', 'No urgente'), 4, 20], verde: [T('Pulseira verde', 'Green wristband', 'Pulsera verde'), T('Pouco urgente', 'Less urgent', 'Poco urgente'), 2.6, 16], amarela: [T('Pulseira amarela', 'Yellow wristband', 'Pulsera amarilla'), T('Urgente', 'Urgent', 'Urgente'), 1, 8], vermelha: [T('Pulseira vermelha', 'Red wristband', 'Pulsera roja'), T('Emergência', 'Emergency', 'Emergencia'), 0, 0] };
const SENHA = 147, OLHOS = { x: 0, y: 0, z: 0 }, SPINE = B.spine, CHEST = B.chest, NECK = B.neck, HEAD = B.head, FOOT = B.footR;

export class Upa {
  g: Game; L: { x: number; y: number; z: number; r: number }; gente: Paciente[] = []; passo: Passo = ''; cor: Cor = 'verde'; /** the player sits on this seat of the hall, 90 = with the nurse, 91 = with the doctor, -1 = on their feet */ assento = -1; /** number on the board */ numero = 0; /** hours spent in here on this visit */ horas = 0; private equipe: { p: Person | null; volta: number; t: number }[] = POSTOS.map(() => ({ p: null, volta: 0, t: 0 })); private c: number; private s: number; private acesa = false; private vez: Sala | null = null; private ocupa: Partial<Record<Sala, Paciente>> = {}; private falta = 0; private dura = 1; private de = 0; private horasDe = 0; private semSistema = 0; private caiu = 0; private roteiro: { t: number; f: () => void }[] = []; private chega = 0; private mexe = 6; private papo = 9; private calado = 0; private dito = 0; private escrito = ''; private placas: Placas | null = null; private letras: Mesh | null = null; private onde = ''; private bip = 0; private levantou = 0; private oi = false; private nascem = 0; private doente = false;
  constructor(g: Game, i: { x: number; y: number; z: number; r: number }) { this.g = g; this.L = { x: i.x, y: i.y + PISO, z: i.z, r: i.r }; this.c = cos(i.r); this.s = sin(i.r); this.numero = 60 + (Math.round(abs(i.x) + abs(i.z)) % 40); if (g.pipe) this.attach(g.pipe); }
  /** The board above the seats is written anew for every number. */
  private attach(p: Pipeline) { this.placas = new Placas(512); const m = (this.letras = new Mesh(new BufferGeometry(), mats.sign({ uAtlas: { value: this.placas.tex } }))); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; p.add(m, {}); }
  mundo(u: number, v: number): [number, number] { return [this.L.x + u * this.c - v * this.s, this.L.z - u * this.s - v * this.c]; }
  local(x: number, z: number): [number, number] { const a = x - this.L.x, b = z - this.L.z; return [a * this.c - b * this.s, -(a * this.s + b * this.c)]; }
  /** Way to look for a direction in the building. */
  private rumo(du: number, dv: number) { return Math.atan2(du, -dv) + this.L.r; }
  dentro(p: { x: number; y: number; z: number }) { const [u, v] = this.local(p.x, p.z); return abs(u) < LARG && abs(v - MEIO) < FUNDO && p.y > this.L.y - 0.5 && p.y < this.L.y + ALTO; }

  // ---- what the player can do in here
  offer(): { name: Txt; use: () => void; alt: { name: Txt; use: () => void } | null } | null {
    const g = this.g, P = g.player; if (this.assento >= 0) { if (this.assento >= 90 || this.levantou > g.time) return null; return { name: ['Levantar', 'Stand up', 'Levantarse'], use: () => this.levanta(), alt: this.falta > 0 ? { name: T('Cochilar até chamarem', 'Nap until they call you', 'Dormitar hasta que llamen'), use: () => this.cochila() } : null }; }
    if (P.auto || P.me.down || !P.control || P.locked || P.walker.mode !== 'chao' || g.police?.level || abs(P.y - this.L.y) > 1.3) return null; const [u, v] = this.local(P.x, P.z); if (abs(u) > LARG || abs(v - MEIO) > FUNDO) return null; const perto = (q: readonly [number, number], r: number) => hypot(u - q[0], v - q[1]) < r;
    if (perto(LOCAL.farmacia, 1.3)) return { name: T('Pedir na farmácia', 'Ask at the pharmacy', 'Pedir en la farmacia'), use: () => { this.diz('motorista', FARMACIA, 5); this.farmacia(); }, alt: null }; if (g.dir?.run) return null;
    if (!this.passo) { if (perto(LOCAL.totem, 1.15)) return { name: T('Retirar uma senha', 'Take a ticket', 'Sacar un turno'), use: () => this.senha(), alt: null }; if (perto(LOCAL.balcao, 2.4) && u > 8.9) return { name: T('Perguntar na recepção', 'Ask at the front desk', 'Preguntar en recepción'), use: () => this.diz('atendente', RECEPCAO.oi, 2), alt: null }; return null; }
    if (this.passo === 'triagem' && !this.vez && perto(LOCAL.triagem, 1.9)) return { name: T('Sentar com o enfermeiro', 'Sit down with the nurse', 'Sentarte con el enfermero'), use: () => this.triagem(), alt: null };
    if ((this.passo === 'medica1' || this.passo === 'medica2') && !this.vez && perto(LOCAL.medica, 1.9)) return { name: T('Falar com a médica', 'Talk to the doctor', 'Hablar con la médica'), use: () => this.consulta(), alt: null };
    if (this.passo === 'raiox' && perto(LOCAL.raiox, 1.5)) return { name: T('Fazer o raio X', 'Get the X-ray', 'Hacerte la radiografía'), use: () => this.raioX(), alt: null };
    if (this.passo === 'espera1' || this.passo === 'espera2') { const k = this.livre(u, v); if (k >= 0) return { name: T('Sentar e esperar', 'Sit and wait', 'Sentarte a esperar'), use: () => this.senta(k), alt: null }; if (perto(LOCAL.balcao, 2.4) && u > 8.9) return { name: T('Perguntar na recepção', 'Ask at the front desk', 'Preguntar en recepción'), use: () => this.diz('atendente', RECEPCAO.cartao, 2), alt: null }; }
    return null;
  }
  /** opens the window of the pharmacy, see shops.ts */ farmacia = () => {};
  /** The empty seat closest to this spot, if possible with another one beside it. */
  private livre(u: number, v: number): number { let b = -1, bd = 1.7; const cheio = new Set(this.gente.map((q) => q.lugar)); LUGARES.forEach(([a, c], k) => { if (cheio.has(k)) return; const d = hypot(a - u, c + 0.35 - v) + (cheio.has(k + (k % 4 < 3 ? 1 : -1)) ? 0.35 : 0); if (d < bd) { bd = d; b = k; } }); return b; }
  /** The ticket: G-147. It is always G-147. */
  private senha() {
    const g = this.g, P = g.player, f = P.me.hp / P.me.max; P.pick('punho'); this.doente = f < 0.995; this.cor = f < 0.27 ? 'vermelha' : f < 0.55 ? 'amarela' : f < 0.995 ? 'verde' : 'azul'; this.horas = 0; g.audio?.at('impressora', ...this.em(LOCAL.totem, 1.1), 0.8, 1, 14); P.stats.upas = (P.stats.upas ?? 0) + 1;
    this.passo = 'espera1'; if (this.cor === 'vermelha') { this.chama(true); return; } this.fila(SENHA - 34 - ((g.rnd() * 9) | 0), this.cor === 'amarela' ? 9 : 17, this.cor === 'amarela' ? 0.6 : 1.7); g.hud?.toast(T('Senha G-147', 'Ticket G-147', 'Turno G-147'), fmt(T('Chamando agora: {n}. Sente e espere.', 'Now calling: {n}. Sit down and wait.', 'Llamando ahora: {n}. Siéntate y espera.'), { n: 'G-' + this.numero }), 'hospital'); this.diga(0.9, () => this.diz('atendente', RECEPCAO.oi, 2));
  }
  private fila(de: number, dura: number, horas: number) { this.de = this.numero = de; this.dura = this.falta = dura; this.horasDe = horas; this.caiu = this.passo === 'espera2' && dura > 10 ? 2 : 0; this.vez = null; this.onde = this.passo === 'espera2' ? 'CONSULTÓRIO 1' : 'TRIAGEM'; this.alvo(); }
  private alvo() {
    const H = this.g.hud, q = this.passo; if (!H) return; if (!q) { H.objective(null); return; } const n = 'G-' + this.numero;
    H.objective(tr(q === 'espera1' || q === 'espera2' ? fmt(T('Sua senha: G-147. Chamando {n}', 'Your ticket: G-147. Calling {n}', 'Tu turno: G-147. Llamando {n}'), { n }) : q === 'triagem' ? T('Chamaram você: siga a linha verde até a triagem', 'They called you: follow the green line to triage', 'Te llamaron: sigue la línea verde hasta el triaje') : q === 'medica1' ? T('Chamaram você: siga a linha azul até o consultório 1', 'They called you: follow the blue line to room 1', 'Te llamaron: sigue la línea azul hasta el consultorio 1') : q === 'raiox' ? T('Faça o raio X: porta amarela, no corredor', 'Get the X-ray: yellow door, down the corridor', 'Hazte la radiografía: puerta amarilla, en el pasillo') : T('Volte ao consultório 1', 'Go back to room 1', 'Vuelve al consultorio 1')));
  }
  /** A place in the hall as a point in the world. */
  private em(q: readonly [number, number], h: number): [number, number, number] { const [x, z] = this.mundo(q[0], q[1]); return [x, this.L.y + h, z]; }
  private diga(t: number, f: () => void) { this.roteiro.push({ t: this.g.time + t, f }); }
  /** The player's number is up: whoever is in that room has to come out first. */
  private chama(ja = false) { this.falta = 0; this.numero = SENHA; const s: Sala = this.passo === 'espera1' ? 'triagem' : 'medica'; this.vez = s; this.passo = s === 'triagem' ? 'triagem' : 'medica1'; const q = this.ocupa[s]; if (q) q.t = min(q.t, 0.2); if (ja && q) this.sai(q); }
  private anuncia() { const s = this.vez!; this.vez = null; this.onde = s === 'triagem' ? 'TRIAGEM' : 'CONSULTÓRIO 1'; this.g.audio?.at('senha', ...this.em([-3.2, 2.6], 2.5), 1, 1, 60); this.diga(0.8, () => { this.diz('painel', PAINEL[s], -1); }); this.alvo(); if (this.assento >= 0 && this.assento < 90) this.diga(1.4, () => this.levanta()); }
  /** The night in one blink: a wait slept through. */
  private cochila() { const g = this.g, k = this.falta / this.dura; g.hud?.fade(1, 0.6); this.levantou = g.time + 2.4; this.diga(0.9, () => { this.passa(this.horasDe * k); this.falta = 0.01; this.caiu = this.semSistema = 0; g.hud?.fade(0, 1); }); }
  private passa(h: number) { const g = this.g, S = g.player.stats; this.horas += h; S.fila = (S.fila ?? 0) + h; const t = g.env.time + h; if (t >= 24) g.env.day++; g.env.setTime(t); }

  // ---- sitting down
  private lugar(k: number): { u: number; v: number; du: number; dv: number; a: Assento } { if (k === 90) return { u: LOCAL.triagem[0], v: LOCAL.triagem[1], du: 0, dv: 1, a: CADEIRA }; if (k === 91) return { u: LOCAL.medica[0], v: LOCAL.medica[1], du: 0.2, dv: 0.98, a: CADEIRA }; const [u, v] = LUGARES[k]; return { u, v, du: 0, dv: 1, a: PLASTICO }; }
  private senta(k: number) {
    const g = this.g, P = g.player, q = g.par, W = P.walker, A = this.lugar(k); this.assento = k; this.levantou = g.time + 0.8; P.locked = true; P.carrinho = ''; W.enable(false); W.mode = 'preso'; P.me.an.crouch = 0; P.me.an.assento = A.a; P.me.an.ease(0.45); if (q && !q.away && !q.p.down && !q.p.auto && hypot(q.p.p.x - P.x, q.p.p.z - P.z) < 25) { q.solta(); if (k < 90) { const viz = this.vizinho(k); if (viz >= 0) { q.stay = true; q.p.an.assento = PLASTICO; q.p.an.ease(0.45); this.parLugar = viz; } } } this.presa();
  }
  private parLugar = -1;
  private vizinho(k: number): number { const cheio = new Set(this.gente.map((q) => q.lugar)); for (const n of [k + 1, k - 1]) if (n >= 0 && n < LUGARES.length && n >> 2 === k >> 2 && !cheio.has(n)) return n; return -1; }
  private presa() {
    const g = this.g, P = g.player, A = this.lugar(this.assento), [x, z] = this.mundo(A.u, A.v), y = this.L.y, r = this.rumo(A.du, A.dv), a = { x, y, z }; Object.assign(P.walker.p, a); Object.assign(P.walker.p0, a); P.walker.yaw = r; P.walker.mode = 'preso'; P.me.yaw = r; P.me.an.loop = 'sentado';
    const q = g.par; if (q && this.parLugar >= 0 && !q.p.gone && !q.p.down) { const [u, v] = LUGARES[this.parLugar], [bx, bz] = this.mundo(u, v); q.p.p.x = bx; q.p.p.y = y; q.p.p.z = bz; q.p.yaw = r; q.p.andar = y; q.p.an.loop = 'sentado'; q.p.an.crouch = 0; q.actor.loop = 'sentado'; q.actor.goal = null; q.actor.yaw = r; }
  }
  /** Up again, a step before the seat. */
  levanta() {
    const g = this.g, P = g.player, q = g.par; if (this.assento < 0) return; const A = this.lugar(this.assento), [x, z] = this.assento === 90 ? this.mundo(-15.2, -2.3) : this.assento === 91 ? this.mundo(8.4, 6.9) : this.mundo(A.u, A.v + 0.72), r = this.rumo(A.du, A.dv); this.assento = -1; P.locked = false; P.me.an.loop = ''; P.me.an.assento = null; P.me.an.ease(0.35); P.warp(x, this.L.y + 0.03, z, r); if (q && this.parLugar >= 0) { const [u, v] = LUGARES[this.parLugar], [bx, bz] = this.mundo(u, v + 0.72); q.stay = false; q.actor.loop = ''; q.actor.yaw = null; q.p.an.assento = null; q.p.an.loop = ''; q.p.andar = null; q.beside(bx, this.L.y + 0.03, bz, r); } this.parLugar = -1;
  }

  // ---- the visit
  private triagem() { this.senta(90); const e = this.diz('enfermeiro', TRIAGEM.senta, 0) + 1.6; this.diga(e, () => { const d = this.diz('enfermeiro', TRIAGEM[this.cor], 0), g = this.g, [nome, sub, horas, secs] = PULSEIRA[this.cor]; g.hud?.toast(nome, sub, 'pulseira_' + this.cor); g.audio?.ui('item'); this.diga(d + 0.3, () => { this.levanta(); if (this.cor === 'vermelha') { this.passo = 'medica1'; this.alvo(); return; } this.passo = 'espera2'; this.fila(SENHA - 21 - ((g.rnd() * 6) | 0), secs, horas); }); }); }
  private consulta() {
    const g = this.g, P = g.player; this.senta(91); const volta = this.passo === 'medica2', L: Txt[] = volta ? [MEDICA.quebrado, this.doente ? MEDICA.alta : MEDICA.atestado] : this.cor === 'vermelha' ? [MEDICA.senta, MEDICA.alta] : [MEDICA.senta, MEDICA.raiox]; let t = 0.3;
    this.diga(t, () => this.diz('medica', L[0], 1)); t += this.secs('medica', L[0]) + 0.9; this.diga(t, () => { this.diz('medica', L[1], 1); if (L[1] === MEDICA.alta) { P.me.hp = P.me.max; g.audio?.ui('item'); } }); t += this.secs('medica', L[1]) + 0.4;
    this.diga(t, () => { this.levanta(); if (L[1] === MEDICA.raiox) { this.passo = 'raiox'; this.alvo(); } else this.alta(L[1] === MEDICA.atestado); });
  }
  /** Out of order. Since March. It does not say of which year. */
  private raioX() {
    const g = this.g, p = g.player.me, who = p.id === 'nando' ? 'nando' : 'teo';
    const t = max(1.4 + tr(RAIO_X).length * 0.052, g.audio?.dub.secs(who, RAIO_X[0]) ?? 0);
    p.an.play('nao'); g.audio?.ui('erro');
    p.say(t, RAIO_X[0]); g.audio?.speak(who, RAIO_X[0], p, t);
    g.hud?.line(who === 'nando' ? 'Nando' : 'Téo', tr(RAIO_X), '#ffd34d', t + 0.4);
    this.passo = 'medica2'; this.alvo();
  }
  private alta(atestado: boolean) { const g = this.g, n = max(1, Math.round(this.horas)); this.passo = ''; this.alvo(); g.dir?.store(false); if (atestado) g.hud?.toast(T('Atestado de um dia', 'Sick note for one day', 'Justificante de un día'), T('Vale no país inteiro. Com a polícia, não.', 'Good all over the country. Not with the police.', 'Vale en todo el país. Con la policía, no.'), 'hospital'); g.hud?.toast(T('Atendimento: R$ 0', 'Treatment: R$ 0', 'Atención: R$ 0'), fmt(T('Tempo de fila: {n} h. O SUS não cobra, só demora.', 'Time in the queue: {n} h. Public health care is free, it just takes a while.', 'Tiempo de fila: {n} h. La salud pública no cobra, solo tarda.'), { n }), 'hospital'); }
  /** Whoever walks out loses their turn. */
  private perde() { const g = this.g; this.cala(); this.passo = ''; this.falta = 0; this.alvo(); g.hud?.toast(T('Perdeu a vez', 'You missed your turn', 'Perdiste el turno'), T('Chamaram a G-147 e ninguém apareceu.', 'They called G-147 and nobody came.', 'Llamaron al G-147 y no apareció nadie.'), 'hospital'); }
  private cala() { this.roteiro.length = 0; this.vez = null; }
  /** After a bad day one wakes up beside a stretcher of the ward. */
  acorda(): { x: number; y: number; z: number; r: number } { if (this.assento >= 0) this.levanta(); this.cala(); this.passo = ''; this.falta = 0; this.alvo(); const [x, z] = this.mundo(...(LOCAL.maca as unknown as [number, number])); return { x, y: this.L.y + 0.03, z, r: this.rumo(0, -1) }; }

  // ---- what is said
  private secs(v: Voz, l: Txt) { return max(this.g.audio?.dub.secs(v, l[0]) ?? 0, 1.1 + tr(l).length * 0.05); }
  /** One of the staff speaks (their place in POSTOS; -1: the loudspeaker). Returns how long that takes. */
  private diz(v: Voz, l: Txt, i: number): number {
    const g = this.g, p = i < 0 ? null : this.equipe[i].p, t = this.secs(v, l), [nome, cor] = NOMES[v]!; if (g.time < this.dito && v === 'atendente') return 0; this.dito = g.time + t; if (p && !p.gone && !p.down) p.say(t, l[0]); g.hud?.line(tr(nome), tr(l), cor, t + 0.4); g.audio?.speak(v, l[0], p, t); return t;
  }
  /** Somebody who has been waiting for longer has something to say about it. */
  private comenta() {
    const g = this.g, P = g.player, L = this.gente.filter((q) => q.em === 'sentado' && q.mania !== 'dorme' && q.p.dist < 9).sort((a, b) => a.p.dist - b.p.dist), q = L[min(L.length - 1, (g.rnd() * 3) | 0)]; if (!q) return; const w: Voz = q.p.female ? 'freguesa' : 'fregues', F = ESPERA.filter((e) => e[0] === w), l = F[this.calado++ % F.length][1], t = max(1.1 + tr(l).length * 0.05, g.audio?.dub.secs(w, l[0]) ?? 0); q.p.say(t, l[0]); q.p.watch(P.me.headPos(OLHOS)); q.t = t; g.hud?.bubble(q.p, tr(l)); g.audio?.speak(w, l[0], q.p, t);
  }

  // ---- people
  private contrata(i: number) {
    const g = this.g, Q = POSTOS[i], [x, z] = this.mundo(Q.u, Q.v), p = g.person(Q.id, x, this.L.y, z, this.rumo(Q.du, Q.dv), { ...Q.roupa }, 'civil'), e = g.peds!.add(p), q = this.equipe[i]; p.andar = this.L.y; p.tone = 1; p.name = Q.q; e.stay = true; e.st = 'parado'; e.loop = Q.senta ? 'sentado' : ''; e.t = 1e9; p.an.loop = e.loop; if (Q.senta) p.an.assento = CADEIRA; p.an.ease(0); q.p = p; q.t = g.rnd() * 9;
    p.an.conviva = (r, dt) => { if (p.dead || p.down || p.gone || g.peds?.map.get(p)?.st !== 'parado') { p.an.conviva = undefined; return false; } q.t += dt; this.oficio(r, Q, q.t, p); return false; };
  }
  /** What the hands of the staff do. */
  private oficio(r: Rig, Q: Posto, t: number, p: Person) {
    const digita = (on: number) => { for (const i of [0, 1]) reach(r, i, 0.1 + 0.03 * sin(t * 1.3 + i * 2), 0.795 + 0.012 * max(0, sin(t * 15 + i * 2.4)) * on, 0.4, -0.35); };
    if (Q.q === 'recepcao') digita(sin(t * 0.6) > -0.4 ? 1 : 0); else if (Q.q === 'enfermeiro') { if (this.assento === 90 || this.ocupa.triagem?.em === 'sentado') { /* takes a pulse across the desk */ const k = 0.5 + 0.5 * sin(t * 1.1); reach(r, 0, 0.17, 0.80, 0.42, -0.2); reach(r, 1, -0.03, 0.86 + 0.02 * k, 0.5, 0.15); } else digita(sin(t * 0.8) > 0 ? 1 : 0); }
    else if (Q.q === 'medica') { const on = this.assento === 91 || this.ocupa.medica?.em === 'sentado'; reach(r, 0, 0.18, 0.8, 0.38, -0.3); /* writes, in the hand of a doctor */ reach(r, 1, 0.1 + 0.05 * sin(t * (on ? 1.1 : 0.5)) + 0.008 * sin(t * 21), 0.8, 0.41 + 0.01 * sin(t * 17), -0.25); r.grip(1, 0.7); }
    else if (Q.q === 'guarda') { r.arm(0, -0.2, 0.1, -0.3); r.elbow(0, 0.75); r.arm(1, -0.2, 0.1, -0.3); r.elbow(1, 0.75); } else for (const i of [0, 1]) reach(r, i, 0.24, 1.06, 0.3, -0.35); void p;
  }
  private novo(u: number, v: number, a: number): Paciente {
    const g = this.g, id = someone('vila', g.rnd), [x, z] = this.mundo(u, v), p = g.person(id, x, this.L.y, z, a, outfit(id, g.rnd), 'freguesia'), q: Paciente = { p, u, v, yaw: a, vx: 0, vz: 0, r: [], rota: [], fim: null, lugar: -1, em: 'pe', k: 0, de: [u, v], mania: MANIAS[(g.rnd() * MANIAS.length) | 0], t: g.rnd() * 9, vel: id === 'p_old' || id === 'p_lady' ? 0.72 : 0.9 + g.rnd() * 0.25, para: 0, livre: 0, sala: '', fila: -1 }; p.andar = this.L.y; this.gente.push(q);
    p.an.conviva = (r, dt) => { if (p.dead || p.down || p.gone || p.tag !== 'freguesia') { p.an.conviva = undefined; return false; } if (q.em === 'sentado') this.sofre(r, q, dt); return false; }; return q;
  }
  /** Ways to wait: with a phone, a cough, a hand on the forehead, asleep. */
  private sofre(r: Rig, q: Paciente, dt: number) {
    const g = this.g, t = g.time + q.p.n * 1.7, m = q.p.an.fala > 0.1 ? '' : q.mania; q.k += dt; void dt;
    const S = r.d.h / 1.7, Y = (h: number) => 0.425 + h * S, colo = (i: number, z = 0.23) => reach(r, i, 0.105, Y(0.205), z, -0.12); // a hand on its own thigh
    if (m === 'celular') { r.add(HEAD, 0.3, 0, 0); colo(0); }
    else if (m === 'testa') { const k = smooth(0, 1, 0.5 + 0.8 * sin(t * 0.35)); r.add(SPINE, 0.16 * k); r.add(HEAD, 0.26 * k, 0.05, 0.08); colo(0); reach(r, 1, 0.105 - 0.06 * k, Y(0.205 + 0.47 * k), 0.23 + 0.01 * k, -0.12 + 1.45 * k); r.grip(1, 0.25); }
    else if (m === 'barriga') { const k = 0.14 + 0.05 * sin(t * 1.4); r.add(SPINE, k); r.add(CHEST, k * 0.8); r.add(HEAD, 0.12 + 0.08 * sin(t * 0.9), 0.1 * sin(t * 0.6)); reach(r, 0, -0.01, Y(0.30), 0.21, 0.05); reach(r, 1, -0.02, Y(0.35), 0.225, 0.05); for (const i of [0, 1]) r.grip(i, 0.35); }
    else if (m === 'tosse') { const f = (t % 8.5) / 1.5, on = f < 1 ? sin(PI * smooth(0, 1, f)) : 0, s = f < 1 ? max(0, sin(f * PI * 5)) : 0; if (f < 1 && f * 1.5 < dt * 1.2 && q.p.dist < 26) g.audio?.at(q.p.female ? (g.rnd() < 0.35 ? 'espirro' : 'tossinha') : 'tosse', q.p.p.x, this.L.y + 1.1, q.p.p.z, 0.75, 0.94 + g.rnd() * 0.12, 26); r.add(SPINE, 0.12 * on + 0.08 * s); r.add(CHEST, 0.08 * on + 0.08 * s); r.add(HEAD, 0.14 * on + 0.08 * s); colo(0); reach(r, 1, 0.105 - 0.09 * on, Y(0.205 + 0.42 * on), 0.23 + 0.01 * on, -0.12 + 1.0 * on); r.grip(1, 0.3 + 0.6 * on); }
    else if (m === 'dorme') { r.add(NECK, 0.16); r.add(HEAD, 0.4 + 0.03 * sin(t * 1.2), 0.1, (q.p.n % 2 ? 1 : -1) * 0.26); r.add(CHEST, 0.05 + 0.02 * sin(t * 1.2)); colo(0, 0.17); colo(1, 0.17); for (const i of [0, 1]) r.grip(i, 0.4); }
    else if (m === 'cruza') { reach(r, 0, -0.10, Y(0.40), 0.18, 0.1); reach(r, 1, -0.095, Y(0.45), 0.225, 0.1); r.grip(0, 0.35); r.grip(1, 0.35); r.add(FOOT, -0.16 * max(0, sin(t * 7)) * (sin(t * 0.4) > 0 ? 1 : 0)); }
    else { colo(0); colo(1); for (const i of [0, 1]) r.grip(i, 0.25); }
  }
  private anda(q: Paciente, dt: number) {
    const g = this.g, p = q.p, P = g.player; let mu = 0, mv = 0; q.livre -= dt;
    if (q.em === 'vai') {
      const W = q.r[0]; if (!W) { q.em = 'pe'; const f = q.fim; q.fim = null; f?.(); }
      else { const du = W[0] - q.u, dv = W[1] - q.v, l = hypot(du, dv); if (l < (q.r.length > 1 ? 0.3 : 0.06)) q.r.shift(); else { let v = q.vel * clamp(l / 0.6 + (q.r.length > 1 ? 0.5 : 0), 0.3, 1); const [pu, pv] = this.local(P.x, P.z), a = pu - q.u, b = pv - q.v, f = (a * du + b * dv) / l; if (q.livre <= 0 && !P.auto && abs(P.y - this.L.y) < 1.5 && f > 0.1 && f < 1.1 && abs(a * dv - b * du) / l < 0.5) { v = 0; if ((q.para += dt) > 2.2) { q.para = 0; q.livre = 1.6; } } else q.para = max(0, q.para - dt); const e = min(l, v * dt); mu = (du / l) * e; mv = (dv / l) * e; q.u += mu; q.v += mv; } }
    } else if (q.em === 'baixa' || q.em === 'sobe') { const A = this.dela(q); q.k = min(1, q.k + dt / 0.75); const k = smooth(0, 1, q.em === 'baixa' ? q.k : 1 - q.k); q.u = q.de[0] + (A.u - q.de[0]) * k; q.v = q.de[1] + (A.v - q.de[1]) * k; q.yaw += wrapPi(this.rumo(A.du, A.dv) - q.yaw) * min(1, dt * 7); if (q.k >= 1) { const f = q.fim; q.fim = null; if (q.em === 'baixa') { q.em = 'sentado'; q.k = 0; } else { q.em = 'pe'; } f?.(); } }
    const i = 1 / max(dt, 1e-4), wx = (mu * this.c - mv * this.s) * i, wz = (-mu * this.s - mv * this.c) * i, k = min(1, dt * 8), [x, z] = this.mundo(q.u, q.v); q.vx += (wx - q.vx) * k; q.vz += (wz - q.vz) * k; if (hypot(q.vx, q.vz) > 0.2) q.yaw += clamp(wrapPi(Math.atan2(q.vx, q.vz) - q.yaw), -dt * 4.5, dt * 4.5); else if (q.em === 'pe' && q.fila >= 0) q.yaw += wrapPi(this.rumo(1, 0) - q.yaw) * min(1, dt * 5); const s = q.em === 'baixa' || q.em === 'sentado', y = q.em === 'deitado' ? this.L.y + 0.74 : q.v < -10.9 ? this.rua(q) : this.L.y;
    p.p.x = x; p.p.y = y; p.p.z = z; p.v.x = q.vx; p.v.z = q.vz; p.yaw = q.yaw; p.andar = y; p.an.loop = s ? 'sentado' : q.em === 'deitado' ? 'deitado' : ''; if (q.em === 'sentado' && q.t > 0 && (q.t -= dt) <= 0) p.watch(null);
  }
  /** Height of the steps and the pavement before the porch. */
  private rua(q: Paciente) { const [x, z] = this.mundo(q.u, q.v), h = this.g.phys.floor(x, z, this.L.y + 0.6), k = q.p.p.y; return k + clamp(h - k, -0.03, 0.03); }
  /** The seat somebody is on, or goes to: in the hall, or in one of the two rooms. */
  private dela(q: Paciente) { return this.lugar(q.sala === 'triagem' ? 90 : q.sala === 'medica' ? 91 : max(0, q.lugar)); }
  /** Down on a seat from the spot before it. */
  private abaixa(q: Paciente, f?: () => void) { q.em = 'baixa'; q.k = 0; q.de = [q.u, q.v]; q.fim = f ?? null; q.p.an.assento = this.dela(q).a; q.p.an.ease(0.5); this.fone(q, true); }
  private ergue(q: Paciente, f: () => void) { const A = this.dela(q); q.em = 'sobe'; q.k = 0; q.de = q.sala === 'triagem' ? [-15.5, -1.12] : q.sala === 'medica' ? [8.5, 7.75] : [A.u, A.v + 0.74]; q.fim = f; q.p.an.ease(0.45); this.fone(q, false); q.p.watch(null); }
  private fone(q: Paciente, on: boolean) { const e = on && q.mania === 'celular'; q.p.item = e ? 'celular' : ''; q.p.an.hold = e ? 'celular' : ''; }
  private vai(q: Paciente, r: [number, number][], f: () => void) { q.em = 'vai'; q.r = r; q.rota = r.slice(); q.fim = f; }
  /** From a seat to the free middle of the hall, or the other way round. */
  private beco(k: number): [number, number][] { const [u, v] = LUGARES[k]; return [[u, v + 0.76], [u < 0 ? -3.05 : 2.5, v + 0.76]]; }
  private paraLugar(q: Paciente, antes: [number, number][]) { const cheio = new Set([...this.gente.map((e) => e.lugar), this.assento, this.parLugar]), L = LUGARES.map((_, k) => k).filter((k) => !cheio.has(k)); if (!L.length) { this.embora(q, antes); return; } /* nobody sits down right beside a stranger while there is room */ const só = L.filter((k) => ![k - 1, k + 1].some((n) => n >> 2 === k >> 2 && cheio.has(n))), M = só.length ? só : L, k = M[(this.g.rnd() * M.length) | 0], [a, b] = this.beco(k); q.lugar = k; this.vai(q, [...antes, b, a], () => this.abaixa(q)); }
  private embora(q: Paciente, antes: [number, number][]) { q.lugar = -1; q.sala = ''; this.vai(q, [...antes, [-0.3, -4.9], [-0.3, -7.6], [-0.3, -12.6]], () => { const g = this.g; this.gente.splice(this.gente.indexOf(q), 1); q.p.tag = 'civil'; q.p.an.conviva = undefined; const e = g.peds?.add(q.p); if (e) { e.st = 'desvia'; e.t = -1; } }); }
  /** A number is called for one of the others: up they get, and off to the nurse or the doctor. */
  private atende(q: Paciente, s: Sala) {
    const k = q.lugar, [a, b] = this.beco(k); this.ocupa[s] = q; this.ergue(q, () => { q.lugar = -1; const R: [number, number][] = s === 'triagem' ? [a, b, [-3.05, -1.2], [-11.4, -1.25], [-13.2, -1.25], [-15.4, -1.12]] : [a, b, [-0.6, b[1] < 0 ? -0.6 : 1.9], [-0.6, 4.3], [8.7, 4.35], [8.72, 6.3], [8.45, 7.7]]; this.vai(q, R, () => { q.sala = s; this.abaixa(q, () => { q.t = 7 + this.g.rnd() * 6; }); }); });
  }
  /** Called off on the way there, because the player's number is up: back the way they came, to a chair. */
  private volta(q: Paciente, s: Sala) { delete this.ocupa[s]; this.paraLugar(q, q.rota.slice(0, q.rota.length - q.r.length).reverse().slice(0, -1)); }
  private sai(q: Paciente) { const s = q.sala as Sala; if (!s || q.em === 'sobe' || q.em === 'vai') return; this.ergue(q, () => { q.sala = ''; delete this.ocupa[s]; if (s === 'triagem') this.paraLugar(q, [[-13.2, -1.25], [-11.2, -1.25], [-3.05, -1.2]]); else this.embora(q, [[8.72, 6.3], [8.7, 4.35], [-0.6, 4.3], [-0.45, 0]]); }); }
  /** Somebody comes in from the street, takes a number, asks at the desk or sits down at once. */
  private entra() { const g = this.g, [x, z] = this.mundo(-0.6, -12.4), P = g.player.pos; if (hypot(x - P.x, z - P.z) < 45 && !g.unseen(x, this.L.y + 0.9, z, 1.6)) return; const q = this.novo(-0.6, -12.4, this.rumo(0, 1)), n = BALCAO.findIndex((_, k) => !this.gente.some((e) => e.fila === k)); this.vai(q, [[-0.6, -7.4], [-0.4, -5.7], [0.95, -5.55]], () => { q.k = 0; if (g.audio && q.p.dist < 20) g.audio.at('impressora', ...this.em(LOCAL.totem, 1.1), 0.5, 1, 14); if (n >= 0 && g.rnd() < 0.55) { q.fila = n; this.vai(q, [[0.4, -1], BALCAO[n]], () => {}); } else this.paraLugar(q, [[0.2, -4.2]]); }); }
  /** The first in the line has been told to sit down; everybody moves up. */
  private anda1() { const L = this.gente.filter((q) => q.fila >= 0 && q.em === 'pe').sort((a, b) => a.fila - b.fila), q = L[0]; if (!q) return; if (q.fila === 0) { q.fila = -1; this.paraLugar(q, [[9.6, 1.75], [3.2, 1.8]]); } for (const e of L) if (e !== q || q.fila > 0) { e.fila--; this.vai(e, [BALCAO[e.fila]], () => {}); } }
  /** Shots: whoever can still run, runs. */
  susto(x: number, z: number, r: number) { const g = this.g; if (this.assento >= 0) this.levanta(); for (const q of [...this.gente]) { if (hypot(q.p.p.x - x, q.p.p.z - z) > r || q.p.down) continue; this.solta(q); const e = g.peds?.add(q.p); if (e) { e.st = 'foge'; e.t = 9; e.tx = x; e.tz = z; } } }
  private solta(q: Paciente) { q.p.tag = 'civil'; q.p.an.loop = ''; q.p.an.assento = null; q.p.an.conviva = undefined; this.fone(q, false); q.p.watch(null); if (q.sala) delete this.ocupa[q.sala]; for (const s of ['triagem', 'medica'] as const) if (this.ocupa[s] === q) delete this.ocupa[s]; this.gente.splice(this.gente.indexOf(q), 1); }
  private desfaz() { const g = this.g; for (const q of this.gente) g.dismiss(q.p); this.gente.length = 0; this.ocupa = {}; for (const e of this.equipe) { if (e.p && !e.p.gone) g.dismiss(e.p); e.p = null; e.volta = 0; } this.nascem = 0; }
  /** How many may wait in here: all of them while somebody looks, a handful for the view through the door. */
  private lotacao(d: number, dentro: boolean) { const g = this.g, h = g.env.time, k = h > 7 && h < 22 ? 1 : 0.75; return Math.round(clamp(g.preset.crowd * (dentro ? 0.52 : d < 26 ? 0.4 : 0.22) * k, 3, 21)); }
  /** The first ones are here already when somebody arrives: on the seats, in the line, on the stretchers. */
  private nasce() {
    const g = this.g, n = this.nascem++; if (n === 4 || n === 9) { const u = n === 4 ? -15.6 : -11.2, q = this.novo(u, 9.92, this.rumo(0, -1)); q.em = 'deitado'; q.p.an.ease(0); return; } if (n > 1 && n < 11 && n % 3 === 0) { const f = BALCAO.findIndex((_, k) => !this.gente.some((e) => e.fila === k)); if (f >= 0) { const q = this.novo(...BALCAO[f], this.rumo(1, 0)); q.fila = f; return; } }
    const cheio = new Set([...this.gente.map((e) => e.lugar), this.assento, this.parLugar]), L = LUGARES.map((_, k) => k).filter((k) => !cheio.has(k) && ![k - 1, k + 1].some((m) => m >> 2 === k >> 2 && cheio.has(m))), M = L.length ? L : LUGARES.map((_, k) => k).filter((k) => !cheio.has(k)); if (!M.length) return; const k = M[(g.rnd() * M.length) | 0], q = this.novo(...LUGARES[k], this.rumo(0, 1)); q.lugar = k; q.em = 'sentado'; q.p.an.assento = PLASTICO; q.p.an.loop = 'sentado'; q.p.an.ease(0); this.fone(q, true);
  }

  update(dt: number) {
    const g = this.g, L = this.L, P = g.player, d = hypot(P.x - L.x, P.z - L.z), dentro = this.dentro(P.me.p), film = g.dir?.run?.film ?? false; this.luz(d < 120); this.painel(d < 60);
    if (this.assento >= 0) { if (P.me.down || g.police?.level || g.dir?.run) this.levanta(); else this.presa(); } if (this.passo && (g.dir?.run || g.police?.level)) { this.cala(); this.passo = ''; this.falta = 0; if (!g.dir?.run) this.alvo(); } else if (this.passo && d > 45) this.perde();
    for (const q of [...this.roteiro]) if (g.time >= q.t) { this.roteiro.splice(this.roteiro.indexOf(q), 1); q.f(); }
    if (d > 95 || film) { if (d > 110 && (this.gente.length || this.equipe.some((e) => e.p))) this.desfaz(); return; } if (!g.peds || g.peds.paused) return; g.audio?.dub.prepare('upa');
    for (let i = 0; i < POSTOS.length; i++) { const e = this.equipe[i], p = e.p; if (p) { const s = p.gone ? null : g.peds.map.get(p); if (!s || p.dead || s.st !== 'parado') { p.an.assento = null; e.p = null; e.volta = g.time + (p.gone && !p.dead ? 4 : 60); if (s) s.stay = false; } continue; } if (g.time < e.volta || g.crowd.left < 5) continue; const [x, z] = this.mundo(POSTOS[i].u, POSTOS[i].v); if (e.volta > 0 && d < 45 && !g.unseen(x, L.y + 0.9, z, 1.4)) continue; this.contrata(i); break; }
    const n = this.lotacao(d, dentro); if (this.gente.length < n) { if (this.nascem < 22 && (d > 14 || this.nascem < 5 || g.hud?.dark)) this.nasce(); else if ((this.chega -= dt) < 0) { this.chega = 5 + g.rnd() * 6; this.entra(); } }
    for (const q of [...this.gente]) { if (q.p.gone) { this.solta(q); continue; } if (q.p.down || q.p.dead) { this.solta(q); g.peds.add(q.p); continue; } this.anda(q, dt); if (q.sala && q.em === 'sentado' && q.t <= 0) this.sai(q); }
    if (dentro && !this.oi) { this.oi = true; const f = g.dir?.save.flags; if (f && !f.upa && !g.dir?.run) { f.upa = 1; g.hud?.hint(T('Aqui ninguém paga nada: retire uma senha no totem azul e espere chamarem.', 'Nobody pays anything here: take a ticket from the blue machine and wait to be called.', 'Aquí nadie paga nada: saca un turno en la máquina azul y espera a que llamen.'), 9); } } else if (d > 40) this.oi = false;
    this.espera(dt, dentro); if (d < 34) this.rotina(dt, dentro);
  }
  /** The player's own wait: the numbers go by, and the hours with them. */
  private espera(dt: number, dentro: boolean) {
    const g = this.g; if (this.vez) { if (!this.ocupa[this.vez]) this.anuncia(); else { const q = this.ocupa[this.vez]!; if (q.em === 'sentado') this.sai(q); else if (q.em === 'vai' && !q.sala) this.volta(q, this.vez); } return; } if (this.falta <= 0 || (this.passo !== 'espera1' && this.passo !== 'espera2')) return; if (!dentro && this.assento < 0) return;
    if (this.semSistema > 0) { this.semSistema -= dt; if (this.semSistema <= 0) this.escrito = ''; else { this.passa((this.horasDe / this.dura) * dt * 0.6); return; } }
    const k = this.assento >= 0 ? 1 : 0.24, a = this.falta; this.falta -= dt * k; this.passa((this.horasDe / this.dura) * min(a, dt * k)); if (this.falta <= 0) { this.chama(); return; } const f = 1 - this.falta / this.dura; if (this.caiu === 2 && f > 0.42) { this.caiu = 1; this.semSistema = 4.6; this.diz('atendente', RECEPCAO.caiu, 2); this.papo = 6; return; } if (this.caiu === 1 && f > 0.78) { this.caiu = 0; this.semSistema = 3.4; this.diz('atendente', RECEPCAO.voltou, 2); return; }
    if ((this.bip -= dt) < 0) { const m = this.de + Math.floor((SENHA - 1 - this.de) * f); if (m > this.numero) { this.numero = m; this.bip = 1.6 + g.rnd() * 1.4; g.audio?.at('senha', ...this.em([-3.2, 2.6], 2.5), 0.55, 1, 40); this.alvo(); } }
    if ((this.papo -= dt) < 0 && g.time > this.dito) { this.papo = 5.5 + g.rnd() * 3; this.comenta(); }
  }
  /** Life goes on: the others are called, the line moves up, a monitor beeps in the ward. */
  private rotina(dt: number, dentro: boolean) {
    const g = this.g; if ((this.mexe -= dt) > 0) return; this.mexe = 4.5 + g.rnd() * 4; if (g.rnd() < 0.4) this.anda1(); const s: Sala | null = !this.ocupa.triagem && this.vez !== 'triagem' && this.passo !== 'triagem' && !(this.passo === 'espera1' && this.falta < 9) ? 'triagem' : !this.ocupa.medica && this.vez !== 'medica' && !['medica1', 'raiox', 'medica2'].includes(this.passo) && !(this.passo === 'espera2' && this.falta < 14) ? 'medica' : null; const q = this.gente.filter((e) => e.em === 'sentado' && e.lugar >= 0 && !e.sala && e.p.an.fala < 0.1); if (s && q.length > 3 && !this.semSistema) { this.atende(q[(g.rnd() * q.length) | 0], s); if (this.falta <= 0) { this.numero = this.numero >= 199 ? 20 : this.numero + 1 + ((g.rnd() * 3) | 0); this.onde = s === 'triagem' ? 'TRIAGEM' : 'CONSULTÓRIO 1'; if (dentro) g.audio?.at('senha', ...this.em([-3.2, 2.6], 2.5), 0.5, 1, 34); } }
  }

  // ---- light and lettering
  private painel(perto: boolean) {
    const m = this.letras, p = this.placas; if (!m || !p) return; m.visible = perto; if (!perto) return; const fora = this.semSistema > 0, k = fora ? 'fora' : `${this.numero}|${this.onde}`; if (k === this.escrito) return; this.escrito = k; const L: Placa[] = [], por = (t: string, du: number, h: number, w: number, a: number) => { const [x, z] = this.mundo(-3.2 + du, 2.652); L.push({ e: 'neon', t, w, h: a, x, y: this.L.y + h, z, r: this.L.r }); };
    if (fora) { por('SEM SISTEMA', 0, 2.56, 2.1, 0.4); por('AGUARDE SENTADO', 0, 2.24, 1.9, 0.22); } else { por('SENHA', -0.78, 2.79, 0.6, 0.15); por('G-' + String(this.numero).padStart(3, '0'), 0, 2.53, 2.0, 0.42); por(this.onde || 'TRIAGEM', 0, 2.2, 2.1, 0.2); } const v = m.geometry; m.geometry = p.malha(L); v.dispose();
  }
  /** Inside, the lamps of the ceiling rule instead of the sky, and no rain falls. */
  private luz(perto: boolean) {
    const g = this.g, L = this.L, Q = U.uInQ.value as Vector4; if (g.predios.casa) { this.acesa = false; return; } if (!perto) { if (this.acesa) { Q.set(0, 0, 0, 0); this.acesa = false; } return; }
    const e = (0.98 / max(0.3, g.expo)) * g.apagao.claridade(L.x, L.z), [x, z] = this.mundo(0, MEIO); (U.uInP.value as Vector4).set(x, L.y + ALTO / 2 - 0.03, z, this.c); Q.set(LARG, ALTO / 2 + 0.04, FUNDO, this.s); (U.uInA.value as Vector3).set(e * 0.97, e, e * 0.985); this.acesa = true;
  }
}

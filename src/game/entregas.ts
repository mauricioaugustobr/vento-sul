// The delivery trucks of MERCADO LISO and XEPEE and the men in them, who have run out of patience: they ring, they shout, they count to three, they throw.
import type { Vec } from '../physics/world.ts';
import { Auto, VAO } from '../actors/auto.ts';
import { Driver } from '../actors/driver.ts';
import { Legs, between } from '../actors/legs.ts';
import type { Person } from '../actors/person.ts';
import { tr, type Txt } from '../core/i18n.ts';
import type { Outfit } from '../gfx/crowd.ts';
import type { Piece } from '../physics/debris.ts';
import type { Line } from '../story/run.ts';
import type { Layout, Inst } from '../world/layout.ts';
import { PREFABS } from '../world/prefabs.ts';
import { PREDIOS } from '../world/predios.ts';
import type { RoadNet } from '../world/roads.ts';
import type { Offer } from './escada.ts';
import type { Game } from './game.ts';
import type { Pedido } from './compras.ts';

export type Loja = 'liso' | 'xepee';
export const LOJAS: Record<Loja, { c: [number, number]; farda: Outfit; enc: string[] }> = {
  liso: { c: [0xffe01b, 0xffe01b], farda: { 12: 0xffd91a, 13: 0x28304e, 14: 0x23211f, 15: 0x28316e }, enc: ['enc_caixa', 'enc_caixa', 'enc_fragil'] },
  xepee: { c: [0xf04e23, 0xf04e23], farda: { 12: 0xf04e23, 13: 0x2b2d33, 14: 0xf4f1ea, 15: 0xf4f1ea }, enc: ['enc_saco', 'enc_saco', 'enc_caixa', 'enc_fragil'] },
};
const TINT: Record<Loja, number> = { liso: 0xffe01b, xepee: 0xf04e23 };

/** What they shout at a door, what they say when nobody comes within three seconds, and with the photograph as proof. */
const CHEGA: Record<Loja, Line[]> = {
  liso: [['liso', 'Entrega! Mercado Liso! Desce logo, que eu tô liso e atrasado!', 'Delivery! Mercado Liso! Come on down, I’m broke and I’m late!', '¡Entrega! ¡Mercado Liso! ¡Baja rápido, que ando pelado y atrasado!'], ['liso', 'Ô de casa! Ainda tem cento e quarenta pacotes, bora!', 'Hello in there! I’ve got a hundred and forty parcels left, move it!', '¡Ah de la casa! ¡Me quedan ciento cuarenta paquetes, vamos!'], ['liso', 'Abre aí! Se não abrir em três segundos, eu jogo!', 'Open up! Three seconds and I’m throwing it!', '¡Abre! ¡Si no abres en tres segundos, lo tiro!'], ['liso', 'Cadê o número dessa casa, meu Deus do céu?', 'Where on earth is the number of this house?', '¿Dónde está el número de esta casa, Dios mío?']],
  xepee: [['xepee', 'Xepee! Olha a encomenda! E olha a hora também!', 'Xepee! Look, a parcel! And look at the time!', '¡Xepee! ¡Mira el paquete! ¡Y mira la hora!'], ['xepee', 'Alô! Tem alguém vivo aí dentro?', 'Hello! Anybody alive in there?', '¡Hola! ¿Hay alguien vivo ahí dentro?'], ['xepee', 'É da Xepee! Comprou, agora aguenta!', 'It’s Xepee! You bought it, now live with it!', '¡Es de Xepee! ¡Lo compraste, ahora aguántate!'], ['xepee', 'Dona Maria! Seu Zé! Quem for, desce!', 'Mrs Maria! Mr Zé! Whoever you are, come down!', '¡Doña María! ¡Don José! ¡Quien sea, que baje!']],
};
const CANSOU: Record<Loja, Line[]> = {
  liso: [['liso', 'Um, dois, três. Fui!', 'One, two, three. I’m gone!', 'Uno, dos, tres. ¡Me fui!'], ['liso', 'Vai no tapete mesmo!', 'The doormat will do!', '¡Va en el tapete y ya!'], ['liso', 'Frágil? Frágil é a minha paciência!', 'Fragile? My patience is fragile!', '¿Frágil? ¡Frágil es mi paciencia!'], ['liso', 'Toma! Entregue com carinho!', 'There! Delivered with love!', '¡Toma! ¡Entregado con cariño!']],
  xepee: [['xepee', 'Cansei. Vai voando!', 'I’m done. It’s going airmail!', 'Me cansé. ¡Va volando!'], ['xepee', 'Se quebrou, já veio quebrado!', 'If it’s broken, it came broken!', '¡Si se rompió, ya venía roto!'], ['xepee', 'Destinatário ausente há dois segundos. Tchau!', 'Recipient absent for two seconds. Bye!', 'Destinatario ausente desde hace dos segundos. ¡Chau!'], ['xepee', 'Pega, que é teu!', 'Catch, it’s yours!', '¡Agarra, que es tuyo!']],
};
const FOTO: Record<Loja, Line[]> = {
  liso: [['liso', 'Sorria, porta!', 'Smile, door!', '¡Sonríe, puerta!'], ['liso', 'Entregue. Próximo!', 'Delivered. Next!', 'Entregado. ¡Siguiente!']],
  xepee: [['xepee', 'Foto tirada, problema seu.', 'Photo taken, your problem.', 'Foto tomada, problema tuyo.'], ['xepee', 'Cinco estrelas, hein!', 'Five stars, all right?', '¡Cinco estrellas, eh!']],
};
const PRA_MIM: Record<Loja, Line[]> = {
  liso: [['liso', 'Nome? Não tem. Nunca teve. Tchau!', 'Name? Nothing here. Never was. Bye!', '¿Nombre? No hay. Nunca hubo. ¡Chau!'], ['liso', 'O seu saiu para entrega na quinta. De qual mês, eu não sei.', 'Yours went out for delivery on Thursday. Which month, I couldn’t say.', 'El tuyo salió a reparto el jueves. De qué mes, no sé.'], ['liso', 'Toma esse aqui. Não é seu, mas é um pacote.', 'Take this one. It isn’t yours, but it’s a parcel.', 'Toma este. No es tuyo, pero es un paquete.']],
  xepee: [['xepee', 'O seu tá a caminho. Tá a caminho desde março.', 'Yours is on its way. It’s been on its way since March.', 'El tuyo está en camino. Está en camino desde marzo.'], ['xepee', 'Rastreia aí, campeão. Eu só arremesso.', 'Track it yourself, champ. I only do the throwing.', 'Rastréalo tú, campeón. Yo solo lanzo.'], ['xepee', 'Pega esse! Assina depois!', 'Catch! You can sign later!', '¡Agarra este! ¡Firmas después!']],
};
const LEVA: Record<Loja, Line> = { liso: ['liso', 'Pode levar! Tem cento e oito entregas aí dentro. Boa sorte!', 'Take it! There are a hundred and eight deliveries in there. Good luck!', '¡Llévatelo! Hay ciento ocho entregas ahí dentro. ¡Suerte!'], xepee: ['xepee', 'Vai com Deus! E entrega tudo até as seis!', 'God be with you! And have it all delivered by six!', '¡Ve con Dios! ¡Y entrega todo antes de las seis!'] };
const FURIA: Record<Loja, Line> = { liso: ['liso', 'Anda, meu filho! Meu prazo era ontem!', 'Move it, son! My deadline was yesterday!', '¡Anda, hijo! ¡Mi plazo era ayer!'], xepee: ['xepee', 'Sai da frente, que atrasado eu já tô!', 'Out of the way, I’m late as it is!', '¡Quítate, que ya voy atrasado!'] };
const RIXA: Line[][] = [
  [['xepee', 'Ó o Mercado Liso aí! Chega hoje ou chega quebrado?', 'Look, Mercado Liso! Will it arrive today, or in pieces?', '¡Mira, Mercado Liso! ¿Llega hoy o llega roto?'], ['liso', 'Pelo menos o meu chega!', 'At least mine arrives!', '¡Por lo menos el mío llega!']],
  [['liso', 'Frete grátis acima de nove mil, é?', 'Free shipping over nine thousand, is it?', '¿Envío gratis desde nueve mil, eh?'], ['xepee', 'E o teu, que já vem embutido no preço?', 'And yours, that’s hidden in the price?', '¿Y el tuyo, que ya viene en el precio?']],
];
/** The couple, the first times they see it. */
const TALK: Line[][] = [
  [['teo', 'Isso foi uma entrega ou um arremesso?', 'Was that a delivery or a free throw?', '¿Eso fue una entrega o un lanzamiento?'], ['nando', 'Com esse braço, ele devia jogar basquete.', 'With an arm like that he should play basketball.', 'Con ese brazo, debería jugar baloncesto.']],
  [['nando', 'Minha encomenda tá naquele caminhão. Eu sinto.', 'My order is in that truck. I can feel it.', 'Mi pedido está en ese camión. Lo siento.'], ['teo', 'Tá, sim. Em oito pedaços.', 'It is. In eight pieces.', 'Sí que está. En ocho pedazos.']],
];
/** What is in a parcel, and what somebody pays for it. */
const DENTRO: [Txt, number][] = [
  [['Um tijolo. Quem comprou esperava um celular.', 'A brick. The buyer was expecting a phone.', 'Un ladrillo. El comprador esperaba un celular.'], 0], [['Capinha para um celular que ninguém tem.', 'A case for a phone nobody owns.', 'Funda para un celular que nadie tiene.'], 8], [['Um par de chinelos: dois pés esquerdos.', 'A pair of flip-flops: two left feet.', 'Un par de chanclas: dos pies izquierdos.'], 12], [['Uma geladeira de 9 centímetros. A foto enganava bem.', 'A fridge 9 centimetres tall. The photo was very convincing.', 'Una nevera de 9 centímetros. La foto engañaba bien.'], 15],
  [['Fone de ouvido “original”.', '“Original” headphones.', 'Audífonos “originales”.'], 20], [['Um bilhete: “seu pedido voltou para o centro de distribuição”.', 'A note: “your order has gone back to the distribution centre”.', 'Una nota: “su pedido volvió al centro de distribución”.'], 0], [['Uma fritadeira elétrica de verdade! Alguém vai chorar.', 'A real air fryer! Somebody is going to cry.', '¡Una freidora de aire de verdad! Alguien va a llorar.'], 180], [['Um cortador de abacate que também é lanterna.', 'An avocado slicer that is also a torch.', 'Un cortador de aguacate que también es linterna.'], 10],
  [['Camiseta tamanho único: serve numa boneca.', 'A one-size T-shirt: it fits a doll.', 'Camiseta talla única: le queda a una muñeca.'], 6], [['Três metros de plástico-bolha e um parafuso.', 'Three metres of bubble wrap and one screw.', 'Tres metros de plástico de burbujas y un tornillo.'], 5], [['Um relógio que anda para trás.', 'A watch that runs backwards.', 'Un reloj que anda para atrás.'], 14], [['Um tapete de 2 por 3. Centímetros.', 'A rug, 2 by 3. Centimetres.', 'Una alfombra de 2 por 3. Centímetros.'], 4],
];

/** A door that gets parcels: where one stands in front of it, which way it looks, and the place of the lane where the truck stops. `muro`: behind a garden wall. */
export interface Porta { x: number; y: number; z: number; r: number; muro: boolean; lane: number; s: number }
const TIPOS = /^(cas|sob|loj|pre)_/;
/** The door in the street front of a building (local x and z), as drawn in tools/blender/builds.py. */
export function frente(n: string): { x: number; z: number; muro: boolean } | null {
  const m = PREFABS[n]; if (!m || !TIPOS.test(n)) return null; const P = PREDIOS[n]; if (P) return { x: (P.porta[0] + P.porta[1]) / 2, z: P.est === 'pilotis' ? 2.535 : P.zc + P.d / 2, muro: false };
  if (n.startsWith('cas')) return { x: -m.w / 2 + 1.7, z: m.d / 2 - 0.15, muro: true }; if (n.startsWith('sob')) { const k = Math.max(2, Math.round(m.w / 2.35)), b = (m.w - 0.7) / k; return { x: -m.w / 2 + 0.35 + b / 2, z: m.d / 2, muro: false }; } const k = Math.max(2, Math.round(m.w / 3.6)); return { x: -m.w / 2 + (m.w * ((k >> 1) + 0.5)) / k, z: m.d / 2, muro: false };
}
/** The door of one building, or null when no lane passes in front of it with the building on its right. */
export function portaDe(i: Inst, lay: Layout, net: RoadNet): Porta | null {
  const f = frente(i.n); if (!f) return null; const c = Math.cos(i.r), s = Math.sin(i.r), x = i.x + f.x * c + f.z * s, z = i.z - f.x * s + f.z * c, q = net.nearestLane(x, z, undefined, 13); if (!q) return null; const L = net.lanes[q.lane]; if (L.edge < 0) return null; const o = net.laneAt(q.lane, q.s), side = (x - o[0]) * o[4] - (z - o[2]) * o[3]; if (side > -3.5 || side < -11 || L.len < 24 || q.s < 9 || q.s > L.len - 9) return null; const cls = net.edges[L.edge].cls as string; if (cls === 'rod' || cls === 'terra' || cls === 'est') return null;
  return { x, y: lay.ground(x + s * 0.8, z + c * 0.8), z, r: i.r, muro: f.muro, lane: q.lane, s: q.s };
}

const A: Vec = { x: 0, y: 0, z: 0 }, B: Vec = { x: 0, y: 0, z: 0 }, G = 9.81;
type Passo = 'bordo' | 'desce' | 'corre' | 'toca' | 'espera' | 'joga' | 'foto' | 'volta' | 'sobe' | 'largado';

/** One truck on its round. */
class Caminhao {
  a: Auto; loja: Loja; p: Person; m: Person; D: Driver; st: 'roda' | 'para' | 'sai' | 'fim' = 'roda'; porta: Porta | null = null; faltam = 3; passo: Passo = 'bordo'; t = 0; idade = 0; visto = 0; legs: Legs | null = null; private k = 0; private n = 0; private hop: { a: Vec; b: Vec; up: number; T: number } | null = null; private cool = 3; private raiva = 9; private solto = false; private feitas = new Set<string>();
  g: Game; E: Entregas; /** something the couple bought: it goes to them, not to a door */ pedido: Pedido | null = null; private jogou = false;
  constructor(E: Entregas, loja: Loja, a: Auto, D: Driver, m: Person, p: Person) { this.E = E; this.g = E.g; this.loja = loja; this.a = a; this.D = D; this.m = m; this.p = p; }
  private dizer(l: Line[], perto = 34): boolean { const g = this.g; if (this.p.down || this.p.dead || between(this.p.p, g.player.pos) > perto || g.papo.talking || g.dir?.run) return false; g.papo.say([l[(g.rnd() * l.length) | 0]], { [this.loja]: this.p }); return true; }
  private pega() { const p = this.p, L = LOJAS[this.loja].enc; p.item = L[(this.g.rnd() * L.length) | 0]; p.itemTint = TINT[this.loja]; p.an.hold = 'caixa'; }
  private livre() { this.p.item = ''; this.p.an.hold = ''; }
  /** The way the side door looks. */
  private get lado() { const f = this.a.v.b.f; return Math.atan2(f.x, f.z) - Math.PI / 2; }
  /** The side door in the world, `out` metres outside of it. */
  private vao(out: number, o: Vec, y = VAO[1]) { return this.a.v.b.at(-this.a.v.model.W / 2 - out, y, VAO[2], o); }
  private salta(b: Vec, T: number, up: number) { const p = this.p; this.hop = { a: { ...p.p }, b: { ...b }, up, T }; this.t = 0; p.an.body = 'ar'; p.an.ease(0.12); }
  private voa(dt: number): boolean {
    const h = this.hop!, p = this.p, u = Math.min(1, (this.t += dt) / h.T), vx = (h.b.x - h.a.x) / h.T, vz = (h.b.z - h.a.z) / h.T; p.p.x = h.a.x + (h.b.x - h.a.x) * u; p.p.z = h.a.z + (h.b.z - h.a.z) * u; p.p.y = h.a.y + (h.b.y - h.a.y) * u + h.up * 4 * u * (1 - u); p.v.x = vx; p.v.z = vz; p.an.vy = (h.b.y - h.a.y) / h.T + (h.up * 4 * (1 - 2 * u)) / h.T; p.face(Math.atan2(vx, vz), dt, 9); if (u < 1) return false; this.hop = null; p.an.body = 'pe'; p.an.ease(0.14); return true;
  }
  /** Lets a parcel fly from the hands to a place on the ground. */
  arremessa(to: Vec, T: number, vx = 0, vz = 0) {
    const g = this.g, p = this.p, h = p.chest(A), s = Math.sin(p.auto ? this.lado : p.yaw), c = Math.cos(p.auto ? this.lado : p.yaw), x = h.x + s * 0.55, y = h.y + 0.22, z = h.z + c * 0.55, n = p.item || LOJAS[this.loja].enc[0]; this.livre(); const d = 0.35 + g.rnd() * 0.3, q = g.debris.spawn(n, x, y, z, { x: (to.x - x) / T + (g.rnd() - 0.5) * d, y: (to.y + 0.15 - y) / T + 0.5 * G * T, z: (to.z - z) / T + (g.rnd() - 0.5) * d }, g.rnd() * 6, TINT[this.loja]); q.b.b.setAngvel({ x: (g.rnd() - 0.5) * 9, y: (g.rnd() - 0.5) * 5, z: (g.rnd() - 0.5) * 9 }, true); g.audio?.at('arremesso', x, y, z, 0.5, 0.9 + g.rnd() * 0.2, 24); if (this.pedido && !this.jogou) { this.jogou = true; g.dir?.compras.voou(this.pedido, q); } this.E.voou(this); void vx; void vz;
  }
  /** Where the parcel is meant to land. */
  private alvo(P: Porta, o: Vec): number { if (this.pedido) { /* before the feet of whoever ordered, or as far as the arm goes */ const c = this.g.player.pos, q = this.p.p, dx = c.x - q.x, dz = c.z - q.z, l = Math.hypot(dx, dz) || 1, d = Math.min(Math.max(1.3, l - 0.75), 7); o.x = q.x + (dx / l) * d; o.z = q.z + (dz / l) * d; o.y = this.g.phys.floor(o.x, o.z, Math.max(c.y, q.y) + 1.2); return 0.4 + d * 0.035; } const s = Math.sin(P.r), c = Math.cos(P.r), d = P.muro ? -2.6 : 0.55; o.x = P.x + s * d; o.y = P.y; o.z = P.z + c * d; return P.muro ? 1.15 : 0.62; }

  tick(dt: number) {
    const g = this.g, a = this.a, p = this.p, D = this.D, P = g.player, d = Math.hypot(a.v.b.p.x - P.pos.x, a.v.b.p.z - P.pos.z); this.idade += dt; this.t += this.hop ? 0 : dt; this.cool -= dt; this.raiva -= dt; if (p.gone || a.gone) this.st = 'fim'; if (this.st === 'fim') return;
    const perto = d < 45 && g.onScreen(a.v.b.p.x, a.v.b.p.y + 1.6, a.v.b.p.z, 3); if (perto) this.visto += dt; if (d > 270 || g.sea.isWater(a.v.b.p.x, a.v.b.p.z) || (d > 85 && (this.st === 'sai' || this.idade > 260 || g.dir?.run) && g.unseen(a.v.b.p.x, a.v.b.p.y + 1.5, a.v.b.p.z, 5))) { this.st = 'fim'; return; }
    if (this.passo === 'largado') { this.vai_embora(dt, d); return; }
    if (a.driver !== this.m || a.v.dead) { this.perdeu(); return; } if (p.down || p.dead) { this.caido(dt); return; }
    if (P.auto && d < 17 && this.raiva < 0 && (D.blockT > 2.4 || (P.auto.horn > 0 && this.st === 'para'))) { this.raiva = 16; if (this.dizer([FURIA[this.loja]])) D.hornT = 0.9; }
    if (this.st === 'roda' || this.st === 'sai') { this.passa(dt); if (this.st === 'roda' && D.stuckT > 20) this.segue(); return; }
    this.entrega(dt);
  }
  /** On the move: whatever front door comes by on the right gets its parcel without the truck stopping. */
  private passa(dt: number) {
    const g = this.g, a = this.a, p = this.p, sp = a.v.speed; void dt; if (p.auto !== a || this.pedido /* that one is spoken for */) return; if (this.passo === 'joga') { if (this.t > 0.4 && !this.solto) { this.solto = true; const P = this.porta!; const T = this.alvo(P, B) + 0.12; this.arremessa(B, T); } if (this.t > 0.8) { this.passo = 'bordo'; this.porta = this.proxima; } return; }
    if (this.cool > 0 || sp < 2.5 || sp > 11 || g.dir?.run) return; if (p.an.hold !== 'caixa') { this.pega(); this.cool = 0.9; return; } const L = this.D.lane, s = this.D.s + sp * 0.45, q = this.E.portas(a.v.b.p.x, a.v.b.p.z, 26).find((P) => P.lane === L && Math.abs(P.s - s) < 1.6 && !this.feitas.has(P.x + ',' + P.z) && P !== this.porta); if (!q) return; this.feitas.add(q.x + ',' + q.z); this.cool = 1.6 + g.rnd() * 2.4; if (g.rnd() < 0.2) return;
    this.proxima = this.porta; this.porta = q; this.passo = 'joga'; this.t = 0; this.solto = false; p.an.play('lanca'); if (g.rnd() < 0.55) this.dizer(CANSOU[this.loja], 28);
  }
  private proxima: Porta | null = null;
  /** The truck has stopped at a door. */
  chegou() { this.st = 'para'; this.a.ind = 2; this.passo = 'bordo'; this.t = 0; this.n = 0; this.D.hornT = 0.35; }
  private entrega(dt: number) {
    const g = this.g, a = this.a, p = this.p, P = this.porta!, L = (this.legs ??= new Legs(g, p)), s = Math.sin(P.r), c = Math.cos(P.r);
    const C = this.pedido ? g.player.pos : null, olha = C ? Math.atan2(C.x - p.p.x, C.z - p.p.z) : P.r + Math.PI;
    switch (this.passo) {
      case 'bordo': if (this.t < 0.35 || a.v.speedAbs > 0.4) return; if (p.an.hold !== 'caixa') this.pega(); a.empty(p); this.vao(-0.25, A); p.place(A.x, A.y, A.z, this.lado); this.vao(0.85, B, 0); B.y = g.phys.floor(B.x, B.z, A.y); this.salta(B, 0.46, 0.18); this.passo = 'desce'; return;
      case 'desce': if (!this.voa(dt)) return; p.an.impact(2.2); this.passo = 'corre'; this.t = 0; this.k = 0; this.dizer(CHEGA[this.loja]); return;
      case 'corre': { if (C) { const r = L.toward(C.x, C.z, 4.8, dt, 2.3); L.step(dt); if (r < 2.7 || this.t > 11 || L.stuck > 2) { L.stop(); this.passo = 'espera'; this.t = 0; } return; } const r = L.toward(P.x + s * 0.8, P.z + c * 0.8, 4.4, dt, 0.35); L.step(dt); if (r < 0.5 || (this.t > 7 && r < 3)) { L.stop(); this.passo = 'toca'; this.t = 0; this.k = 0; this.n = 5 + ((g.rnd() * 5) | 0); } else if (this.t > 9 || L.stuck > 2.5) { this.passo = 'joga'; this.t = 0; this.solto = false; p.an.play('lanca'); } return; }
      case 'toca': { // the bell, far too often, and then the foot
        L.stop(); L.step(dt); p.face(P.r + Math.PI, dt, 9); if (this.t > this.k * 0.24 + 0.15 && this.k < this.n) { this.k++; g.audio?.at('campainha_casa', P.x, P.y + 1.3, P.z, 0.6, 1.08 + g.rnd() * 0.05, 40); if (this.k === 1) p.an.play('empurra'); } if (this.k === this.n && this.t > this.n * 0.24 + 0.35) { this.k++; p.an.play('chute'); g.combat.after(0.28, () => g.audio?.at('bate_porta', P.x, P.y + 0.6, P.z, 0.9, 0.95 + g.rnd() * 0.1, 45)); } if (this.t > this.n * 0.24 + 1.3) { this.passo = 'espera'; this.t = 0; } return; }
      case 'espera': L.stop(); L.step(dt); p.face(olha, dt, 6); p.mood(-1, dt); if (!C && this.t > 0.2 && this.t < 0.3) p.an.play('nao'); if (this.t < (C ? 0.9 : 2.1)) return; if (P.muro || g.rnd() < 0.5) { p.v.x = s; p.v.z = c; } this.dizer(CANSOU[this.loja]); this.passo = 'joga'; this.t = 0; this.solto = false; p.an.play('lanca'); return;
      case 'joga': p.face(olha, dt, 9); if (this.t > 0.42 && !this.solto) { this.solto = true; const T = this.alvo(P, B); this.arremessa(B, T); } if (this.t > 0.95) { this.passo = 'foto'; this.t = 0; p.an.hold = 'filmar'; this.solto = false; } return;
      case 'foto': p.face(olha, dt, 9); if (this.t > 0.55 && !this.solto) { this.solto = true; g.audio?.at('foto_clique', p.p.x, p.p.y + 1.5, p.p.z, 0.8, 1, 20); g.fx.light(p.p.x + Math.sin(olha) * 0.6, p.p.y + 1.5, p.p.z + Math.cos(olha) * 0.6, 9, 6, 6, 6.6); if (g.rnd() < 0.6) this.dizer(FOTO[this.loja]); } if (this.t > 1.15) { p.an.hold = ''; this.passo = 'volta'; this.t = 0; this.E.comenta(this); } return;
      case 'volta': { this.vao(0.75, B, 0); const r = L.toward(B.x, B.z, 4.8, dt, 0.3); L.step(dt); if (r < 0.45 || (this.t > 8 && r < 2.5)) { L.stop(); this.vao(-0.3, B); this.salta(B, 0.5, 0.42); this.passo = 'sobe'; } else if (this.t > 14) { p.place(B.x, B.y, B.z); } return; }
      case 'sobe': if (!this.voa(dt)) return; a.board(p, 2); p.an.ease(0.2); this.passo = 'bordo'; this.cool = 2.5; this.segue(); return;
    }
  }
  /** Off to the next door, or out of the neighbourhood. */
  segue() {
    const g = this.g, a = this.a, D = this.D, P = g.player.pos; a.ind = 0; this.passo = 'bordo'; if (--this.faltam > 0) { const b = a.v.b, L = this.E.portas(P.x, P.z, 95).filter((q) => { const dx = q.x - b.p.x, dz = q.z - b.p.z, l = Math.hypot(dx, dz); return l > 26 && l < 130 && dx * b.f.x + dz * b.f.z > l * 0.3 && !this.feitas.has(q.x + ',' + q.z); }); for (let i = 0; i < 6 && L.length; i++) { const q = L.splice((g.rnd() * L.length) | 0, 1)[0]; if (this.ruma(q)) return; } }
    this.porta = null; this.st = 'sai'; D.set('transito'); D.dest = null; D.route = []; this.gosto();
  }
  private gosto() { const D = this.D; D.pace = 1.25; D.lat = 3.9; D.acc = 3; D.side = -0.25; D.temper = 0; }
  /** Sets course for a door. False when no street leads there in reasonable time. */
  ruma(q: Porta): boolean { const n = this.g.net, D = this.D, o = n.laneAt(q.lane, Math.min(n.lanes[q.lane].len - 1, q.s + 4.4)); D.goTo(o[0], o[2], () => this.chegou()); if (!D.route.length && D.lane !== q.lane) return false; let l = 0; for (const k of D.route) l += n.lanes[k].len; if (l > 520) return false; this.gosto(); this.porta = q; this.feitas.add(q.x + ',' + q.z); this.st = 'roda'; return true; }

  /** Somebody drives off with the truck. Nobody is sad. */
  private perdeu() { const g = this.g, a = this.a, p = this.p; a.ind = 0; a.keep = false; a.tag = ''; this.hop = null; if (p.auto === a) { a.empty(p); this.vao(0.9, A, 0.2); A.y = g.phys.floor(A.x, A.z, A.y + 1.4); p.place(A.x, A.y, A.z, this.lado); p.an.body = 'pe'; } this.livre(); this.passo = 'largado'; this.t = 0; if (!p.down && !p.dead) { if (!a.v.dead) this.dizer([LEVA[this.loja]], 60); p.an.play('festeja'); } }
  private vai_embora(dt: number, d: number) { const g = this.g, p = this.p, L = (this.legs ??= new Legs(g, p)), l = between(p.p, g.player.pos); if (p.down || p.dead) { this.caido(dt); return; } if (this.t < 3.6) { L.stop(); L.step(dt); p.watch(this.a.v.b.p); return; } p.watch(null); L.toward(p.p.x + Math.sin(this.a.n) * 20, p.p.z + Math.cos(this.a.n) * 20, 1.5, dt); L.step(dt); void d; if (l > 60 || (l > 26 && g.unseen(p.p.x, p.p.y + 1, p.p.z, 2))) this.st = 'fim'; }
  /** Knocked over: gets up, and is not in a better mood. */
  private caido(dt: number) { const p = this.p; this.hop = null; if (p.dead) { this.a.ind = 0; if (this.st !== 'sai' && !this.a.gone && this.a.driver === this.m) { this.st = 'sai'; this.D.set('fugir'); this.D.scareT = 20; } return; } if (p.rag && ((p.rag.still > 0.5 && p.downT > 1.5) || p.downT > 7)) p.rise(); else if (p.frozen && (p.downT += dt) > 3) p.rise(); this.passo = this.passo === 'largado' ? 'largado' : 'volta'; this.t = 0; this.livre(); }
  /** May the player talk to him now? */
  get papeia() { return !this.pedido && !this.p.down && !this.p.dead && (this.passo !== 'bordo' || this.a.v.speedAbs < 0.6) && this.passo !== 'joga' && this.passo !== 'desce' && this.passo !== 'sobe' && between(this.p.p, this.g.player.pos) < (this.p.auto ? 3 : 2.3); }
  /** “Anything for me?” */
  pergunta() { const g = this.g, L = PRA_MIM[this.loja], i = (g.rnd() * 3) | 0; g.papo.hush(); g.papo.say([L[i]], { [this.loja]: this.p }); if (i !== 2) { this.p.an.play('nao'); return; } g.combat.after(0.5, () => { if (this.p.gone || this.p.down) return; if (!this.p.item) this.pega(); this.p.an.play('lanca'); g.combat.after(0.4, () => { if (this.p.gone || this.p.down) return; const q = g.player.pos; B.x = q.x; B.y = q.y; B.z = q.z; this.arremessa(B, 0.55); }); }); }
  fim() { const g = this.g, a = this.a; this.livre(); this.p.boarding = null; if (a !== g.player.auto && !a.gone && (a.driver === this.m || a.v.dead || !a.driver)) { g.traffic?.J.free(a.n); g.scrap(a); } else if (!a.gone) { a.keep = false; a.tag = ''; } g.dismiss(this.p); if (this.m.auto !== a || a.gone) g.dismiss(this.m); }
}

export class Entregas {
  /** A solo delivery holds the next spontaneous arrival only while the truck is here. */
  private solo: Caminhao | null = null;
  g: Game; frota: Caminhao[] = []; wait: number; private casas: Inst[]; private memo = new Map<Inst, Porta | null>(); private ultima: Loja = 'xepee'; private dito = 0; private rixa = 0; private rixaT = 0; private noChao: Piece | null = null; private quem: Caminhao | null = null; private olho = 0;
  constructor(g: Game) {
    this.g = g; this.wait = 22 + g.rnd() * 25; this.casas = g.lay.inst.filter((i) => TIPOS.test(i.n)); const k = g.debris.onKnock; g.debris.onKnock = (n, p, v) => { k?.(n, p, v); if (n.startsWith('enc_') && v > 1.2) g.audio?.at(n === 'enc_fragil' && v > 3 ? 'pacote_quebra' : 'pacote', p.x, p.y, p.z, Math.min(1, v / 7), 0.9 + g.rnd() * 0.2, 40); };
  }
  /** Doors around a point. */
  portas(x: number, z: number, r: number): Porta[] { const o: Porta[] = [], M = this.memo, R = r + 12; for (const i of this.casas) { if (Math.abs(i.x - x) > R || Math.abs(i.z - z) > R) continue; let q = M.get(i); if (q === undefined) M.set(i, (q = portaDe(i, this.g.lay, this.g.net))); if (q && Math.hypot(q.x - x, q.z - z) < r) o.push(q); } return o; }
  private get calma() { const g = this.g, P = g.player; return !g.dir?.run && !g.dir?.quiet && !g.dir?.ending && !P.me.dead && !g.police?.level && !g.predios.dentro; }
  update(dt: number) {
    for (let i = this.frota.length - 1; i >= 0; i--) {
      const c = this.frota[i]; c.tick(dt);
      if (c.st !== 'fim') continue;
      c.fim(); this.frota.splice(i, 1);
      if (this.solo === c) this.solo = null;
      this.wait = Math.max(this.wait, c.visto > 2 ? 40 + this.g.rnd() * 70 : 8);
    }
    if (this.frota.length === 2 && (this.rixaT -= dt) < 0) { const [a, b] = this.frota, g = this.g; if (Math.hypot(a.a.v.b.p.x - b.a.v.b.p.x, a.a.v.b.p.z - b.a.v.b.p.z) < 24 && Math.hypot(a.a.v.b.p.x - g.player.x, a.a.v.b.p.z - g.player.z) < 35 && !g.papo.talking && a.loja !== b.loja) { this.rixaT = 90; g.papo.say(RIXA[this.rixa++ % RIXA.length], { [a.loja]: a.p, [b.loja]: b.p }); } }
    if (!this.calma || this.solo || this.frota.length > 1 || (this.wait -= dt) > 0) return;
    if (!this.entra()) this.wait = 5;
    else if (this.g.rnd() < 0.4) this.wait = 14;
    else this.solo = this.frota.at(-1) ?? null;
  }
  /** One of them has thrown something: people look round, the couple has an opinion. */
  voou(c: Caminhao) { this.g.peds?.gawk(c.p, 14, 'entrega'); }
  comenta(c: Caminhao) { const g = this.g, l = TALK[this.dito]; if (!l || !g.par || g.par.away || between(g.par.p.p, g.player.pos) > 9 || between(c.p.p, g.player.pos) > 26 || g.papo.talking) return; this.dito++; g.papo.say(l); }
  /** Finds a door near the player and a street, out of sight, from which a truck gets there soon. */
  entra(loja: Loja = this.ultima === 'liso' ? 'xepee' : 'liso', longe = true): boolean {
    const g = this.g, P = g.player.pos; if (!this.cabe) return false; const L = this.portas(P.x, P.z, 62).filter((q) => Math.hypot(q.x - P.x, q.z - P.z) > 13 && !this.frota.some((c) => c.porta === q)); return !!L.length && !!this.vem(loja, L[(g.rnd() * L.length) | 0], longe);
  }
  /** Room for one more, and somebody on the ground to bring things to. */
  private get cabe() { const g = this.g, P = g.player.pos; return !!g.traffic && g.crowd.left >= 5 && P.y - Math.max(0, g.ter.y(P.x, P.z)) <= 20 && (g.player.auto?.v.speedAbs ?? 0) <= 22; }
  /** Something the couple paid for: a lorry of that shop comes to the street next to them. False when there is none, or no time. */
  leva(p: Pedido): boolean {
    const g = this.g, P = g.player.pos, n = g.net; if (!this.calma || !this.cabe || (g.player.auto?.v.speedAbs ?? 0) > 6 || this.frota.length > 2) return false; const l = n.nearestLane(P.x, P.z, undefined, 46); if (!l) return false; const L = n.lanes[l.lane], cls = L.edge < 0 ? 'terra' : (n.edges[L.edge].cls as string); if (cls === 'terra' || cls === 'est' || L.len < 22) return false; const s = Math.min(L.len - 8, Math.max(8, l.s)), o = n.laneAt(l.lane, s);
    const c = this.vem(p.loja, { x: P.x, y: P.y, z: P.z, r: Math.atan2(o[0] - P.x, o[2] - P.z), muro: false, lane: l.lane, s }, true) ?? this.vem(p.loja, { x: P.x, y: P.y, z: P.z, r: 0, muro: false, lane: l.lane, s }, false); if (!c) return false; c.pedido = p; c.faltam = 1; return true;
  }
  private vem(loja: Loja, q: Porta, longe: boolean): Caminhao | null {
    const g = this.g, P = g.player.pos, n = g.net, T = g.traffic!, o = [0, 0, 0, 0, 0], C: { lane: number; s: number }[] = [];
    T.pts.near(P.x, P.z, 210, (k) => { if (k.cls === 'terra' || k.cls === 'est') return; const d = Math.hypot(k.x - P.x, k.z - P.z); if (d < (longe ? 58 : 20) || (d < 170 && longe && !g.unseen(k.x, k.y + 1.6, k.z, 5))) return; C.push({ lane: k.lane, s: k.s }); }); let best: { lane: number; s: number } | null = null, bl = 420;
    for (let i = 0; i < 26 && C.length; i++) { const k = C.splice((g.rnd() * C.length) | 0, 1)[0], r = n.route(k.lane, q.lane); if (!r.length) continue; let l = n.lanes[k.lane].len - k.s; for (const e of r) l += n.lanes[e].len; if (l < bl && l > 55) { n.laneAt(k.lane, k.s, o); if (g.autos.some((a) => !a.gone && Math.hypot(a.v.b.p.x - o[0], a.v.b.p.z - o[2]) < 11)) continue; bl = l; best = k; } } return best ? this.poe(loja, best.lane, best.s, q) : null;
  }
  /** Puts a truck on a lane, bound for a door. */
  poe(loja: Loja, lane: number, s: number, q: Porta): Caminhao | null {
    const g = this.g, o = g.net.laneAt(lane, s), yaw = Math.atan2(o[3], o[4]), F = LOJAS[loja], a = g.auto('apressado', o[0], o[1] + 0.14, o[2], yaw, { c1: F.c[0], c2: F.c[1], kit: loja, role: 'figura', tag: 'entrega' }); a.keep = true; a.dirt = 0.6; const pele = [0x8a5a3b, 0xa06c48, 0x5f3b27, 0xc6916b], m = g.person('p_entrega', o[0], o[1], o[2], yaw, { ...F.farda, 10: g.pick(pele) }, 'entrega'), p = g.person('p_entrega', o[0], o[1], o[2], yaw, { ...F.farda, 10: g.pick(pele) }, 'entrega'); m.an.ease(0); a.board(m, 0); a.board(p, 2); p.an.ease(0);
    const D = new Driver(g, a, g.traffic!.J); D.lane = lane; D.s = s; a.brain = D; a.v.b.b.setLinvel({ x: o[3] * 7, y: 0, z: o[4] * 7 }, true); const c = new Caminhao(this, loja, a, D, m, p); if (!c.ruma(q)) { g.traffic!.J.free(a.n); g.scrap(a); return null; } c.faltam = 2 + ((g.rnd() * 3) | 0); this.frota.push(c); this.ultima = loja; return c;
  }
  /** What the player can do here: open a parcel, or ask for one. */
  offer(): Offer | null {
    const g = this.g, P = g.player, w = P.walker; if (P.auto || P.enter || P.me.down || w.mode !== 'chao' || P.aiming) { this.noChao = null; return null; } if ((this.olho -= 1) <= 0) { this.olho = 8; this.quem = this.frota.find((c) => c.papeia) ?? null; let b = 1.35; this.noChao = null; for (const q of g.debris.pieces) { if (!q.n.startsWith('enc_') || q.age < 0.8) continue; const d = Math.hypot(q.b.p.x - P.x, q.b.p.z - P.z); if (d < b && Math.abs(q.b.p.y - P.y) < 1.2 && Math.hypot(q.b.v.x, q.b.v.y, q.b.v.z) < 0.6) { b = d; this.noChao = q; } } }
    if (this.quem) { const c = this.quem; return { name: ['Tem pacote pra mim?', 'Anything for me?', '¿Hay algo para mí?'], use: () => { if (c.papeia) c.pergunta(); } }; } const q = this.noChao, D = q && g.dir?.compras.dono(q); if (q && D && g.debris.pieces.includes(q)) return { name: ['Abrir a sua encomenda', 'Open your parcel', 'Abrir tu paquete'], use: () => { this.noChao = null; g.dir!.compras.abre(D, q); } }; return q && g.debris.pieces.includes(q) ? { name: ['Abrir o pacote', 'Open the parcel', 'Abrir el paquete'], use: () => this.abre(q) } : null;
  }
  private saco: number[] = [];
  private abre(q: Piece) { const g = this.g, i = g.debris.pieces.indexOf(q); if (i < 0) return; g.debris.heal(i); this.noChao = null; const S = g.player.stats; S.pacotes = (S.pacotes ?? 0) + 1; if (!this.saco.length) this.saco = DENTRO.map((_, k) => k).sort(() => g.rnd() - 0.5); const [t, v] = DENTRO[this.saco.pop()!]; g.player.me.an.play('pega'); g.audio?.at('pacote_abre', q.b.p.x, q.b.p.y, q.b.p.z, 0.8, 1, 20); if (v) { g.player.money += v; g.audio?.ui('caixa'); } const s = tr(t) + (v ? ` R$ ${v}` : ''); g.hud?.toast(['Pacote aberto', 'Parcel opened', 'Paquete abierto'], [s, s, s], 'caixa'); }
}

// Shopping by telephone, with the money of the game: MERCADO LISO is dearer and comes at once, XEPEE is cheaper and comes when it comes. What is paid for flies out of a courier's hands to where the couple stands, and nothing that was paid for is ever lost.
import { fmt, tr, type Txt } from '../core/i18n.ts';
import type { Piece } from '../physics/debris.ts';
import type { Director } from './director.ts';
import type { Loja } from './entregas.ts';
import type { Game } from './game.ts';
import { CAMADAS, MODELOS, corDe, doConjunto, doTipo, nomeDe, precoDe, retratoDe, tingidas, tom, type Camada, type Quem } from './roupas.ts';
import { OUTFITS } from '../story/cast.ts';
import { fotoDe, type Item, type Shop } from './shops.ts';
import { COISAS, COLETES, GUNS, MUNI, atira, type Coisa, type Colete, type Gun, type Muni } from './weapons.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** An order: its number, the shop, what is in it (see `le`), seconds until the lorry sets out, and how far it has come: 0 being packed, 1 on the road, 2 lying on the ground. */
export interface Pedido { n: number; loja: Loja; itens: string[]; t: number; st: 0 | 1 | 2 }
/** The two counters: what a price is multiplied by, and between how many seconds an order leaves. */
export const BALCAO: Record<Loja, { nome: string; frase: Txt; preco: number; espera: [number, number] }> = {
  liso: { nome: 'Mercado Liso', frase: T('Chega em um minuto. O frete já está no preço.', 'Here in a minute. The shipping is in the price.', 'Llega en un minuto. El envío ya está en el precio.'), preco: 1.15, espera: [12, 22] },
  xepee: { nome: 'Xepee', frase: T('Mais barato. Chega quando chegar.', 'Cheaper. It gets there when it gets there.', 'Más barato. Llega cuando llegue.'), preco: 0.85, espera: [55, 90] },
};
const nomeLoja = (l: Loja): Txt => { const n = BALCAO[l].nome; return [n, n, n]; };
export const noBalcao = (p: number, loja: Loja): number => { const v = p * BALCAO[loja].preco; return v < 20 ? Math.max(1, Math.round(v)) : Math.round(v / 5) * 5; };
/** What Xepee throws in for nothing. */
const BRINDES: Txt[] = [T('um pé de meia; o outro é cupom', 'one sock; the other one is a voucher', 'un calcetín; el otro es un cupón'), T('três metros de plástico-bolha', 'three metres of bubble wrap', 'tres metros de plástico de burbujas'), T('um adesivo escrito FRÁGIL', 'a sticker that says FRAGILE', 'una pegatina que dice FRÁGIL'), T('um ímã de geladeira da própria Xepee', 'a fridge magnet of Xepee itself', 'un imán de nevera de la propia Xepee'), T('uma figurinha repetida', 'a football sticker you already have', 'un cromo repetido')];

/** What is ordered is written down as kind:which, and for ammunition also kind and number: bala:garca:comum:24. */
const le = (c: string): string[] => c.split(':');
export function nomeCompra(c: string): Txt {
  const [q, id, m, n] = le(c); if (q === 'roupa') return nomeDe(id); if (q === 'conjunto') return OUTFITS[+id].name; if (q === 'colete') return COLETES[id as Colete].name; if (q === 'bala') return fmt(T('{n}: {q} balas', '{n}: {q} rounds', '{n}: {q} balas'), { n: m === 'comum' ? GUNS[id as Gun].name : fmt(T('{n}: {m}', '{n}: {m}', '{n}: {m}'), { n: GUNS[id as Gun].name, m: MUNI[m as Muni].name }), q: n }); return COISAS[id as Coisa].name;
}
/** Still known to this version of the game? */
const vale = (c: string): boolean => { const [q, id, m] = le(c); return q === 'roupa' ? !!MODELOS[id.split('.')[0]] : q === 'conjunto' ? !!OUTFITS[+id] : q === 'colete' ? id in COLETES : q === 'bala' ? id in GUNS && m in MUNI : q === 'coisa' && id in COISAS; };

const CAMINHO = T('A caminho', 'On its way', 'En camino'), TEM = T('Você já tem', 'Owned', 'Ya lo tienes'), CHEIO = T('Cheio', 'Full', 'Lleno'), hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
export const SETORES: Txt[] = [...CAMADAS.map((c) => c.nome), T('Conjuntos', 'Sets', 'Conjuntos'), T('Equipamento', 'Gear', 'Equipo'), T('Lanche', 'Snacks', 'Merienda'), T('Munição', 'Ammunition', 'Munición')];
const LANCHE: Coisa[] = ['paodequeijo', 'coco', 'guaravila', 'jesuino', 'guarana'], EQUIPO: Coisa[] = ['curativo', 'lanterna', 'paraquedas'];

export class Compras {
  private g: Game; private d: Director; /** parcels of ours that lie somewhere */ private chao = new Map<Pedido, { q: Piece; t: number }>(); private falhas = new Map<Pedido, number>(); private dito = false;
  constructor(g: Game, d: Director) { this.g = g; this.d = d; }
  get lista(): Pedido[] { return (this.d.save.pedidos ??= []); }
  /** A saved game goes on: what was on the road sets out again. */
  retoma() { this.chao.clear(); this.falhas.clear(); this.d.save.pedidos = this.lista.map((p) => ({ ...p, itens: p.itens.filter(vale), st: 0 as const, t: p.st ? 6 : p.t })).filter((p) => p.itens.length); }
  /** How many of this are paid for and not here yet. */
  vindo(c: string): number { const k = le(c).slice(0, 3).join(':'); return this.lista.reduce((n, p) => n + p.itens.filter((q) => le(q).slice(0, 3).join(':') === k).length, 0); }
  /** Paid: into the box that is still open at that shop, or into a new one. */
  pede(loja: Loja, c: string) {
    const g = this.g, E = BALCAO[loja]; let p = this.lista.find((q) => q.loja === loja && q.st === 0 && !this.falhas.has(q)); if (!p) this.lista.push((p = { n: 1000 + Math.floor(g.rnd() * 9000), loja, itens: [], t: E.espera[0] + g.rnd() * (E.espera[1] - E.espera[0]), st: 0 })); else p.t = Math.max(p.t, 8); p.itens.push(c);
    g.hud?.toast(fmt(T('{l}: pedido {n}', '{l}: order {n}', '{l}: pedido {n}'), { l: E.nome, n: p.n }), nomeCompra(c), 'entrega'); this.d.store();
  }
  /** What the telephone says about an order. */
  estado(p: Pedido): Txt { return p.st === 2 ? T('Caiu na calçada. Abra o pacote!', 'It’s on the pavement. Open the parcel!', 'Cayó en la acera. ¡Abre el paquete!') : p.st === 1 ? T('Saiu para entrega. O entregador já está bravo.', 'Out for delivery. The courier is already angry.', 'Salió a reparto. El repartidor ya está enojado.') : this.falhas.has(p) ? T('O entregador não acha a rua. Fique perto de uma.', 'The courier can’t find the street. Stay close to one.', 'El repartidor no encuentra la calle. Quédate cerca de una.') : p.t > 40 ? T('Separando o pedido. Cadê a fita?', 'Packing the order. Where’s the tape?', 'Preparando el pedido. ¿Dónde está la cinta?') : T('Quase saindo. Agora vai.', 'Nearly off. Here it goes.', 'Casi sale. Ahora sí.'); }

  update(dt: number) {
    const g = this.g, P = g.player; if (!this.lista.length || g.dir?.run || g.dir?.quiet) return;
    for (const p of [...this.lista]) {
      if (p.st === 0) { if ((p.t -= dt) > 0) continue; if (g.entregas.leva(p)) { p.st = 1; this.falhas.delete(p); g.hud?.toast(BALCAO[p.loja].nome, T('Saiu para entrega', 'Out for delivery', 'Salió a reparto'), 'entrega'); continue; } const n = (this.falhas.get(p) ?? 0) + 1; this.falhas.set(p, n); p.t = 4; if (n === 4) g.hud?.toast(BALCAO[p.loja].nome, T('O entregador não acha a rua. Fique perto de uma.', 'The courier can’t find the street. Stay close to one.', 'El repartidor no encuentra la calle. Quédate cerca de una.'), 'entrega'); if (n > 22) this.portaria(p); continue; }
      const c = this.chao.get(p); if (p.st === 1) { if (!g.entregas.frota.some((q) => q.pedido === p)) this.portaria(p); continue; }
      if (!c || !g.debris.pieces.includes(c.q) || (c.t += dt) > 150 || Math.hypot(c.q.b.p.x - P.x, c.q.b.p.z - P.z) > 110) this.portaria(p);
    }
  }
  /** It has left the hands of the courier. */
  voou(p: Pedido, q: Piece) { p.st = 2; this.chao.set(p, { q, t: 0 }); if (!this.dito) { this.dito = true; this.g.hud?.hint?.(T('Chegou a encomenda. Abra o pacote com {interagir}.', 'Your parcel is here. Open it with {interagir}.', 'Llegó el paquete. Ábrelo con {interagir}.'), 7); } }
  dono(q: Piece): Pedido | undefined { for (const [p, c] of this.chao) if (c.q === q) return p; return undefined; }
  /** Where parcels lie and lorries come from, for the map. */
  marcas(): { x: number; y: number; z: number; r: number; name: Txt }[] { return this.lista.flatMap((p) => { const c = this.chao.get(p), v = p.st === 1 ? this.g.entregas.frota.find((q) => q.pedido === p)?.a.v.b.p : undefined, b = c?.q.b, /* not while it flies */ o = p.st === 2 ? (b && Math.hypot(b.v.x, b.v.y, b.v.z) < 0.9 ? b.p : undefined) : v; return o ? [{ x: o.x, y: o.y + (p.st === 1 ? 2.4 : 0), z: o.z, r: p.st === 1 ? 0 : 0.6, name: p.st === 2 ? T('Sua encomenda', 'Your parcel', 'Tu paquete') : nomeLoja(p.loja) }] : []; }); }

  private tira(p: Pedido) { const i = this.lista.indexOf(p); if (i >= 0) this.lista.splice(i, 1); this.chao.delete(p); this.falhas.delete(p); for (const c of p.itens) this.da(c); this.d.store(); }
  private da(c: string) {
    const [q, id, m, n] = le(c), P = this.g.player; if (q === 'roupa') this.d.ganha([id]); else if (q === 'conjunto') this.d.ganha(doConjunto(+id)); else if (q === 'colete') P.ganhaColete(id as Colete); else if (q === 'coisa') P.guarda(id as Coisa);
    else if (q === 'bala') { const w = P.guns.get(id as Gun), G = GUNS[id as Gun]; if (!w) return; if (m === 'comum') w.ammo = Math.min(G.max, w.ammo + +n); else (w.extra ??= {})[m as Muni] = Math.min(Math.round(G.max * 0.5), (w.extra?.[m as Muni] ?? 0) + +n); this.g.hud?.weapon(); }
  }
  private conta(p: Pedido): string { const N = new Map<string, number>(); for (const c of p.itens) { const t = tr(nomeCompra(c)); N.set(t, (N.get(t) ?? 0) + 1); } return [...N].map(([t, n]) => (n > 1 ? `${n}× ${t}` : t)).join(', '); }
  /** The couple opens it themselves. */
  abre(p: Pedido, q: Piece) {
    const g = this.g, i = g.debris.pieces.indexOf(q), S = g.player.stats, L = this.conta(p); S.pacotes = (S.pacotes ?? 0) + 1; g.player.me.an.play('pega'); g.audio?.at('pacote_abre', q.b.p.x, q.b.p.y, q.b.p.z, 0.8, 1, 20); this.tira(p); if (i >= 0) g.debris.heal(i); g.audio?.ui('item');
    g.hud?.toast(p.itens.some((c) => /^(roupa|conjunto)/.test(c)) ? T('Encomenda: já está no guarda-roupa', 'Parcel: it’s in the wardrobe', 'Paquete: ya está en el guardarropa') : T('Encomenda: já está na mochila', 'Parcel: it’s in the bag', 'Paquete: ya está en la mochila'), L, 'caixa'); if (p.loja === 'xepee') g.combat.after(1.6, () => g.hud?.toast(T('Brinde da Xepee', 'A gift from Xepee', 'Regalo de Xepee'), g.pick(BRINDES), 'caixa'));
  }
  /** Nobody could be found: somebody else took it in. */
  private portaria(p: Pedido) { const g = this.g, c = this.chao.get(p), L = this.conta(p), i = c ? g.debris.pieces.indexOf(c.q) : -1; this.tira(p); if (i >= 0) g.debris.heal(i); g.hud?.toast(T('Entregue na portaria', 'Left at the front desk', 'Entregado en la portería'), fmt(T('O porteiro já abriu: {l}', 'The doorman has already opened it: {l}', 'El portero ya lo abrió: {l}'), { l: L }), 'entrega'); g.audio?.ui('item'); }

  /** The shelves of one of the two, as the list of a shop. */
  loja(loja: Loja): Shop {
    const g = this.g, d = this.d, P = g.player, q = P.me.id as Quem, sel: Record<string, number> = {}, tem = (id: string) => d.save.armario.includes(id), R = (p: number) => noBalcao(p, loja), pede = (c: string) => () => this.pede(loja, c);
    const pecas = (c: Camada): Item[] => doTipo(c, q).map((m): Item => { const M = MODELOS[m], L = tingidas(m, d.save.armario), falta = L.find((i) => !tem(`${m}.${i}`) && !this.vindo(`roupa:${m}.${i}`)) ?? L[0], n = L.includes(sel[m]) ? sel[m] : falta, id = `${m}.${n}`; return { name: M.nome, note: tom(id).nome, pic: retratoDe(q, id), price: R(precoDe(id, d.save.armario) || M.preco), off: tem(id) ? TEM : this.vindo('roupa:' + id) ? CAMINHO : undefined, buy: pede('roupa:' + id), stay: true, tons: L.map((i) => ({ c: hex(corDe(`${m}.${i}`, q)), nome: M.tons[i].nome, tem: tem(`${m}.${i}`) })), tom: L.indexOf(n), tinge: (k) => { sel[m] = L[(k + L.length) % L.length]; } }; });
    const coisa = (c: Coisa): Item => { const D = COISAS[c], n = c === 'paraquedas' ? Number(P.chute) : P.coisas[c] ?? 0, v = this.vindo('coisa:' + c); return { name: D.name, pic: fotoDe(c), icone: D.foto ? undefined : D.icon, note: D.max > 1 ? fmt(T('Na mochila: {n}', 'In the bag: {n}', 'En la mochila: {n}'), { n }) : D.desc, price: R(D.price), off: n >= D.max ? (D.max > 1 ? CHEIO : TEM) : n + v >= D.max ? CAMINHO : undefined, buy: pede('coisa:' + c), stay: true }; };
    const colete = (c: Colete): Item => { const V = COLETES[c], has = P.coletes[c] !== undefined, left = P.colete === c ? P.me.armor : P.coletes[c] ?? 0; return { name: V.name, note: V.desc, icone: 'colete', price: R(V.price), off: this.vindo('colete:' + c) ? CAMINHO : has && left >= V.max - 0.5 ? TEM : undefined, buy: pede('colete:' + c), stay: true }; };
    const balas = (): Item[] => { const o: Item[] = []; for (const [k, w] of P.guns) { const G = GUNS[k]; if (!atira(k)) continue; for (const m of G.munis.length ? G.munis : (['comum'] as const)) { const U = MUNI[m], comum = m === 'comum', n = comum ? w.ammo : w.extra?.[m] ?? 0, k1 = Math.max(1, G.mag * (G.mag > 1 ? 2 : 1)), max = comum ? G.max : Math.round(G.max * 0.5), v = this.vindo(`bala:${k}:${m}`) * k1; o.push({ name: comum ? G.name : fmt(T('{n}: {m}', '{n}: {m}', '{n}: {m}'), { n: G.name, m: U.name }), note: fmt(T('+{q} balas · {n}/{max}', '+{q} rounds · {n}/{max}', '+{q} balas · {n}/{max}'), { q: k1, n, max }), swatch: U.cor, price: R(Math.max(1, Math.round((G.ammo * U.preco) / 5) * 5)), off: n >= max ? CHEIO : n + v >= max ? CAMINHO : undefined, buy: pede(`bala:${k}:${m}:${k1}`), stay: true }); } } return o; };
    const conjuntos = (): Item[] => OUTFITS.map((o, i): Item | null => (o.price <= 0 ? null : { name: o.name, note: T('Jaqueta, calça e calçado combinando', 'Jacket, trousers and shoes to match', 'Chaqueta, pantalón y calzado a juego'), pic: retratoDe(q, i), price: R(o.price), off: doConjunto(i).every(tem) ? TEM : this.vindo('conjunto:' + i) ? CAMINHO : undefined, buy: pede('conjunto:' + i), stay: true })).filter((x): x is Item => !!x);
    return { kind: 'mercado', title: nomeLoja(loja), greet: BALCAO[loja].frase, abas: SETORES, items: (aba = 0) => (aba < 3 ? pecas(CAMADAS[aba].id) : aba === 3 ? conjuntos() : aba === 4 ? [...(Object.keys(COLETES) as Colete[]).map(colete), ...EQUIPO.map(coisa)] : aba === 5 ? LANCHE.map(coisa) : balas()) };
  }
}


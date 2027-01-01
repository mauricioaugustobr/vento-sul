// Shops and services: what they sell and what it does. The interface only lists the items.
import { FARMACIA } from './plantao.ts';
import { clamp } from '../core/math.ts';
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import type { Auto } from '../actors/auto.ts';
import { SPEC, nameOf, priceOf } from '../physics/specs.ts';
import { ANUNCIOS, type Categoria, type Esportivo } from './classificados.ts';
import { OUTFITS } from '../story/cast.ts';
import { CAMADAS, MODELOS, conjunto, corDe, doConjunto, doTipo, partes, precoDe, retratoDe, tingidas, tom, vestir, type Camada, type Look, type Quem } from './roupas.ts';
import type { Director } from './director.ts';
import { casas, garagens, placas } from './garagem.ts';
import type { Imovel } from '../world/imoveis.ts';
import type { Game } from './game.ts';
import { COISAS, COLETES, GUNS, MUNI, ORDER, PINTURAS, atira, picture, type Coisa, type Colete } from './weapons.ts';
import type { Bebida } from '../actors/copo.ts';
import { CAIS } from '../world/casco.ts';
import { CIDADE } from '../world/map.ts';
import { MODOS, rotas } from './viagem.ts';
import { carimba, id, postaisDe } from './passaporte.ts';
import type { Modo } from '../world/cidades/index.ts';

/** The name a shop has in the city being played. */
const aqui = (n: string, t: Txt): Txt => { const q = CIDADE.placas?.troca?.[n]; return q ? [q, q, q] : t; };
/** A few steps inside the door of the cruise ship. */
const SAGUAO = { x: CAIS.x + 4, z: CAIS.z - 11 };
export interface Place { x: number; y: number; z: number; r: number; verb: Txt | (() => Txt); use: () => void; car?: boolean | 'ambos'; when?: () => boolean; kind: ShopKind | 'sabor' | 'casa' | 'academia'; name: Txt; imovel?: Imovel; /** index of the food stall */ sabor?: number }
export type ShopKind = 'salao' | 'garagem' | 'bar' | 'oficina' | 'posto' | 'roupas' | 'armas' | 'aereo' | 'marina' | 'hospital' | 'carros' | 'salto' | 'pipa' | 'navio' | 'viagem' | 'postal' | 'mirante' | 'mercado';
export interface Item { esportivo?: Esportivo; name: Txt; note?: Txt | string; price: number; /** what it says instead of a price of nothing */ gratis?: Txt; /** dyes to choose from, the one on show, and how to go to another */ tons?: { c: string; nome: Txt; tem: boolean }[]; tom?: number; tinge?: (n: number) => void; /** already owned or not needed */ off?: Txt; /** colour sample */ swatch?: string; /** picture, or a drawn symbol */ pic?: string; icone?: string; /** shows the effect before paying */ peek?: () => void; buy: () => void | boolean; stay?: boolean }
export interface Shop { kind: ShopKind; title: Txt; greet: Txt; /** shelves of a big shop; `items` gets the number of the open one */ abas?: Txt[]; items: (aba?: number) => Item[]; /** what the view of a clothes shop looks at */ olha?: (aba: number) => 'corpo' | 'pernas' | 'pes' | 'cabelo' | 'maos'; leave?: () => void }

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const HAVE = T('Você já tem', 'Owned', 'Ya lo tienes'), FULL = T('Não precisa', 'Not needed', 'No hace falta'), hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
export const CAMINHO = T('A caminho', 'On its way', 'En camino');
export const SEM_ENTREGA = T('Sem ponto de entrega disponível', 'No delivery point available', 'No hay punto de entrega disponible');
export const PAINTS: [number, Txt][] = [[0xf4f1ea, T('Branco areia', 'Sand white', 'Blanco arena')], [0x15181c, T('Preto', 'Black', 'Negro')], [0x8d969c, T('Prata', 'Silver', 'Plata')], [0x3d4a52, T('Grafite', 'Graphite', 'Grafito')], [0xb3202c, T('Vermelho', 'Red', 'Rojo')], [0xe4572e, T('Coral', 'Coral', 'Coral')], [0xf28c28, T('Laranja', 'Orange', 'Naranja')], [0xf2c230, T('Amarelo ipê', 'Trumpet-tree yellow', 'Amarillo lapacho')], [0x3f8f4f, T('Verde-mata', 'Forest green', 'Verde selva')], [0x2a9d8f, T('Turquesa', 'Turquoise', 'Turquesa')], [0x2f6f8f, T('Azul-mar', 'Sea blue', 'Azul mar')], [0x1d3f7a, T('Azul-noite', 'Night blue', 'Azul noche')], [0x5b2a86, T('Roxo', 'Purple', 'Morado')], [0xd6336c, T('Rosa', 'Pink', 'Rosa')]];

/** Takes the money and reports whether there was enough. */
export function pay(g: Game, n: number): boolean { const P = g.player; if (P.money < n) { g.audio?.ui('erro'); g.hud?.toast(T('Dinheiro insuficiente', 'Not enough money', 'Dinero insuficiente'), money(n), 'erro'); return false; } P.money -= n; if (n) g.audio?.ui('caixa'); return true; }

export function bar(g: Game, d: Director, balcao = false): Shop {
  const P = g.player, sleep = (to: number) => { if (g.police?.level) return; g.hud?.fade(1, 0.5); g.combat.after(0.7, () => { g.env.avanca(to - g.env.time + (to <= g.env.time ? 24 : 0)); g.env.set(g.pick(['limpo', 'limpo', 'limpo', 'nublado', 'chuva', 'neblina'] as const), true); P.me.hp = P.me.max; d.store(false); g.hud?.fade(0, 1.2); }); };
  return { kind: 'bar', title: aqui('Bar da Zefa', T('Bar da Zefa', 'Zefa’s Bar', 'Bar de Zefa')), greet: balcao ? T('A cozinha está aberta. Os quartos ficam nos fundos.', 'The kitchen is open. Bedrooms are in the back.', 'La cocina está abierta. Las habitaciones están al fondo.') : T('Puxe uma cadeira. Já te sirvo.', 'Take a seat. I’ll be right with you.', 'Siéntate. Ya te atiendo.'), items: () => [
    { name: T('Moqueca da casa', 'House fish stew', 'Moqueca de la casa'), note: T('Vida completa', 'Full health', 'Vida completa'), price: 25, off: P.me.hp >= P.me.max ? FULL : undefined, buy: () => { P.me.hp = P.me.max; } }, { name: T('Café coado', 'Filter coffee', 'Café colado'), note: T('+40 de vida', '+40 health', '+40 de vida'), price: 6, off: P.me.hp >= P.me.max ? FULL : undefined, buy: () => { P.me.hp = Math.min(P.me.max, P.me.hp + 40); } }, ...gelados(g), levar(g, 'paodequeijo'),
    ...(balcao ? [] : [{ name: T('Dormir até de manhã', 'Sleep until morning', 'Dormir hasta la mañana'), note: T('7:00 · salva o jogo', '7:00 · saves the game', '7:00 · guarda la partida'), price: 0, buy: () => sleep(7), stay: false }, { name: T('Descansar até a tarde', 'Rest until afternoon', 'Descansar hasta la tarde'), note: '16:30', price: 0, buy: () => sleep(16.5), stay: false }, { name: T('Esperar a noite', 'Wait for the night', 'Esperar la noche'), note: '21:00', price: 0, buy: () => sleep(21), stay: false }]), { name: T('Salvar o jogo', 'Save the game', 'Guardar la partida'), price: 0, buy: () => d.store(false) }] };
}
/** The supermarket at the till: something to eat at once, and groceries for the bag. */
export function mercado(g: Game): Shop {
  const P = g.player, M = g.mercado, come = (nome: Txt, vida: number, price: number): Item => ({ name: nome, note: fmt(T('+{n} de vida', '+{n} health', '+{n} de vida'), { n: vida }), price, off: P.me.hp >= P.me.max ? FULL : undefined, buy: () => { P.me.hp = Math.min(P.me.max, P.me.hp + vida); g.audio?.ui('item'); M?.atende(); }, stay: true }), bolsa = (i: Item): Item => ({ ...i, buy: () => { i.buy(); M?.atende(); } }); if (M) { M.atendido = 0; for (const [k, q] of [[0, -8.6], [2, -2], [3, 1.3], [5, 7.9]] as const) if (Math.abs(M.local(P.x, P.z)[0] - q) < Math.abs(M.local(P.x, P.z)[0] - (-8.6 + 3.3 * M.atendido))) M.atendido = k; M.atende(); }
  return { kind: 'mercado', title: T('Supermercados Guanabelo', 'Guanabelo Supermarkets', 'Supermercados Guanabelo'), greet: T('Achou tudo o que queria? Tem o cartão Guanabelo?', 'Found everything you wanted? Do you have the Guanabelo card?', '¿Encontró todo lo que quería? ¿Tiene la tarjeta Guanabelo?'), abas: [T('Ofertas', 'Offers', 'Ofertas'), T('Para a mochila', 'For the bag', 'Para la mochila')], leave: () => { if (M) M.atendido = -1; }, items: (aba = 0) => aba ? [levar(g, 'paodequeijo'), levar(g, 'coco'), ...GELADOS.map((c) => levar(g, c)), levar(g, 'guarana'), levar(g, 'curativo'), levar(g, 'lanterna')].map(bolsa) : [
    come(T('Banana prata', 'Bananas', 'Bananas'), 12, 1), come(T('Pão de forma com requeijão', 'Sliced bread with cheese spread', 'Pan de molde con queso crema'), 25, 4), come(T('Biscoito de polvilho', 'Tapioca crackers', 'Galletas de almidón'), 18, 3), come(T('Melancia fatiada', 'Sliced watermelon', 'Sandía en rodajas'), 22, 4), come(T('Frango assado de domingo', 'Sunday roast chicken', 'Pollo asado de domingo'), 60, 14), come(T('Cesta do Aniversário', 'Birthday hamper', 'Canasta del Aniversario'), 100, 25)] };
}
/** The window of the pharmacy: most of it has run out. */
export function farmacia(g: Game): Shop { const FALTA = T('Em falta', 'Out of stock', 'Agotado'), nada = (n: Txt): Item => ({ name: n, price: 0, off: FALTA, buy: () => {}, stay: true }); return { kind: 'hospital', title: T('Farmácia da UPA', 'Clinic pharmacy', 'Farmacia de la UPA'), greet: FARMACIA, items: () => [levar(g, 'curativo'), nada(T('Dipirona', 'Painkillers', 'Dipirona')), nada(T('Soro fisiológico', 'Saline', 'Suero fisiológico')), nada(T('Vitamina C', 'Vitamin C', 'Vitamina C'))] }; }
export function oficina(g: Game, d: Director, a: Auto): Shop {
  const c1 = a.c1, c2 = a.c2, now = { c1, c2 }; const hurt = () => 1 - a.v.hp / 1000, mine = () => [...d.owned.values()].includes(a), paint = (c: number, two: boolean): Item => ({ name: PAINTS.find((p) => p[0] === c)![1], note: two ? T('Detalhe', 'Trim', 'Detalle') : T('Pintura', 'Paint', 'Pintura'), price: two ? 120 : 250, swatch: hex(c), off: (two ? now.c2 : now.c1) === c ? T('Cor atual', 'Current colour', 'Color actual') : undefined, peek: () => a.paint(two ? now.c1 : c, two ? c : now.c2), buy: () => { if (two) now.c2 = c; else now.c1 = c; a.paint(now.c1, now.c2); g.audio?.at('spray', a.v.b.p.x, a.v.b.p.y, a.v.b.p.z, 1, 1, 40); if (mine()) d.keep(a); }, stay: true });
  return { kind: 'oficina', title: T('Oficina', 'Workshop', 'Taller'), greet: T('Encosta aí que eu dou um trato.', 'Pull over, I’ll take care of it.', 'Estaciona ahí, que lo dejo como nuevo.'), leave: () => a.paint(now.c1, now.c2), items: () => {
    const h = hurt(), l: Item[] = [{ name: T('Consertar tudo', 'Repair everything', 'Reparar todo'), note: fmt(T('Dano: {n}%', 'Damage: {n}%', 'Daño: {n}%'), { n: Math.round(clamp(h, 0, 1) * 100) }), price: Math.max(40, Math.round(h * 700)), off: h < 0.01 && !a.v.broken && !a.v.flatTyre ? FULL : undefined, buy: () => { a.fix(); d.saveService(a); g.audio?.at('conserto', a.v.b.p.x, a.v.b.p.y, a.v.b.p.z, 1, 1, 40); }, stay: true }, { name: T('Lavar', 'Wash', 'Lavar'), price: 15, off: a.dirt < 0.05 ? T('Já está limpo', 'Already clean', 'Ya está limpio') : undefined, buy: () => { a.dirt = 0; d.saveService(a); }, stay: true }];
    if (a.tag !== 'missao' && a.tag !== 'teste' && !d.run) { if (mine()) l.push({ name: T('Guardar na garagem', 'Store in the garage', 'Guardar en el garaje'), price: 0, off: HAVE, buy: () => {} }); else l.push({ name: T('Trocar as placas e guardar na garagem', 'Swap the plates and keep it', 'Cambiar placas y guardarlo'), note: T('Passa a ser seu', 'It becomes yours', 'Pasa a ser tuyo'), price: placas(a), off: a.kit === 'patrol' ? T('Viatura não dá', 'Not a patrol car', 'Una patrulla no') : undefined, buy: () => { d.keep(a); }, stay: true }); }
    for (const [c] of PAINTS) l.push(paint(c, false)); for (const [c] of PAINTS) l.push(paint(c, true)); return l;
  } };
}
/** Clothes for whoever is being played: whole sets, then tops, trousers and shoes, each in its dyes. What is bought hangs in the wardrobe of both. */
export function roupas(g: Game, d: Director, casa = false): Shop {
  const P = g.player, s = d.save, q = P.me.id as Quem, sel: Record<string, number> = {}, USO = T('Em uso', 'Wearing', 'Puesto'), VESTIR = T('Vestir', 'Wear', 'Ponerse'), tem = (id: string) => s.armario.includes(id);
  const prova = (l: Partial<Look>) => vestir(P.me, { ...s.veste[q], ...l }, l.blusa ? '' : s.camisas[q], P.colete), poe = (l: Partial<Look>) => { Object.assign(s.veste[q], l); if (l.blusa) s.camisas[q] = ''; d.arruma(); if (casa) d.store(); };
  const conjuntos = (): Item[] => OUTFITS.map((o, i): Item | null => { const l = conjunto(i, q), own = [l.blusa, l.calca, l.pe].every(tem); if ((casa || o.price < 0) && !own) return null; const uso = !s.camisas[q] && CAMADAS.every((c) => s.veste[q][c.id] === l[c.id]); return { name: o.name, note: T('Jaqueta, calça e calçado combinando', 'Jacket, trousers and shoes to match', 'Chaqueta, pantalón y calzado a juego'), pic: retratoDe(q, i), price: own ? 0 : o.price, gratis: VESTIR, off: uso ? USO : !own && d.compras.vindo('conjunto:' + i) ? CAMINHO : undefined, peek: () => prova(l), buy: () => { d.ganha(doConjunto(i)); poe(l); }, stay: true }; }).filter((x): x is Item => !!x);
  const pecas = (c: Camada): Item[] => doTipo(c, q).filter(m => !casa || tingidas(m, s.armario).some(i => tem(m + '.' + i))).map((m): Item => {
    const M = MODELOS[m], L = tingidas(m, s.armario).filter(i => !casa || tem(m + '.' + i)), [um, un] = partes(s.veste[q][c]), n = L.includes(sel[m]) ? sel[m] : um === m ? un : L[0], id = `${m}.${n}`, own = tem(id), uso = s.veste[q][c] === id && !(c === 'blusa' && s.camisas[q]);
    return { name: M.nome, note: tom(id).nome, pic: retratoDe(q, id), price: precoDe(id, s.armario), gratis: own ? VESTIR : undefined, off: uso ? USO : !own && d.compras.vindo('roupa:' + id) ? CAMINHO : undefined, peek: () => prova({ [c]: id }), buy: () => { d.ganha([id]); poe({ [c]: id }); }, stay: true, tons: L.map((i) => ({ c: hex(corDe(`${m}.${i}`, q)), nome: M.tons[i].nome, tem: tem(`${m}.${i}`) })), tom: L.indexOf(n), tinge: (k) => { sel[m] = L[(k + L.length) % L.length]; } };
  });
  return { kind: 'roupas', title: casa ? T('Guarda-roupa', 'Wardrobe', 'Armario') : T('Loja de roupas', 'Clothes shop', 'Tienda de ropa'), greet: casa ? T('Escolha uma das suas peças.', 'Pick from your clothes.', 'Elige una de tus prendas.') : T('Fica à vontade, o espelho é ali.', 'Take your time, the mirror’s over there.', 'Mira tranquila, el espejo está allí.'), abas: [T('Conjuntos', 'Sets', 'Conjuntos'), ...CAMADAS.map((c) => c.nome)], olha: (a) => (a === 3 ? 'pes' : a === 2 ? 'pernas' : 'corpo'), leave: () => d.arruma(), items: (aba = 0) => (aba ? pecas(CAMADAS[aba - 1].id) : conjuntos()) };
}
/** Picture of something for the bag, when it has one. */
export const fotoDe = (c: Coisa): string | undefined => (COISAS[c].foto ? `assets/itens/${c}.webp` : undefined);
/** The two cold drinks: opened at the counter, or for the road. */
export const GELADOS: readonly Bebida[] = ['guaravila', 'jesuino'];
const VIAGEM = T('{n} para viagem', '{n} to go', '{n} para llevar'), GOLE1 = T('Um gole de cada vez', 'One sip at a time', 'Un trago a la vez');
export function gelados(g: Game, viagem = true): Item[] {
  const P = g.player; return GELADOS.flatMap((c) => { const D = COISAS[c]; return [{ name: D.name, note: D.desc, pic: fotoDe(c), price: D.price, off: P.copo ? GOLE1 : undefined, buy: () => P.bebe(c), stay: true }, ...(viagem ? [{ ...levar(g, c), name: fmt(VIAGEM, { n: tr(D.name) }) }] : [])]; });
}
/** Something to take along in the bag. */
export function levar(g: Game, c: Coisa, compras = g.dir?.compras): Item {
  const P = g.player, D = COISAS[c], n = c === 'paraquedas' ? Number(P.chute) : P.coisas[c] ?? 0;
  const reserved = compras?.vindo('coisa:' + c) ?? 0;
  const off = n >= D.max ? (D.max > 1 ? T('Cheio', 'Full', 'Lleno') : HAVE) : n + reserved >= D.max ? CAMINHO : undefined;
  return { name: D.name, pic: fotoDe(c), note: D.max > 1 ? fmt(T('Na mochila: {n}', 'In the bag: {n}', 'En la mochila: {n}'), { n }) : D.desc, icone: D.foto ? undefined : D.icon, price: D.price, off, buy: () => { P.guarda(c); }, stay: true };
}
export function armas(g: Game): Shop {
  const P = g.player, cheio = T('Cheio', 'Full', 'Lleno'), mostra = (k: typeof P.vitrine) => () => { P.vitrine = k; }; return { kind: 'armas', title: T('Garça Caça e Pesca', 'Heron Hunting & Fishing', 'Garza Caza y Pesca'), greet: T('Pois não. Pode olhar, mas não aponta pra ninguém.', 'Go ahead and look. Just don’t point it at anyone.', 'Mire tranquila, pero no apunte a nadie.'), abas: [T('Armas', 'Weapons', 'Armas'), T('Munição', 'Ammunition', 'Munición'), T('Equipamento', 'Gear', 'Equipo'), T('Pintura', 'Paint', 'Pintura')], leave: () => { P.vitrine = null; P.me.pinta = PINTURAS[P.guns.get(P.gun)?.tinta ?? 0]; P.me.repinta(); g.dir?.arruma(); }, items: (aba = 0) => {
    if (aba === 0) return ORDER.filter((k) => GUNS[k].price).map((k): Item => { const G = GUNS[k], w = P.guns.get(k), joga = G.modo === 'joga'; return { name: G.name, note: G.desc, pic: picture(k), price: G.price, off: joga ? (w && w.ammo >= G.max ? cheio : undefined) : w ? HAVE : undefined, peek: mostra(k), buy: () => { P.give(k, joga ? 1 : G.mag * 3); }, stay: true }; });
    if (aba === 1) { const l: Item[] = []; for (const [k, w] of P.guns) { const G = GUNS[k]; if (!atira(k)) continue; for (const m of G.munis.length ? G.munis : (['comum'] as const)) { const U = MUNI[m], comum = m === 'comum', n = comum ? w.ammo : w.extra?.[m] ?? 0, q = Math.max(1, G.mag * (G.mag > 1 ? 2 : 1)), max = comum ? G.max : Math.round(G.max * 0.5); l.push({ name: comum ? G.name : fmt(T('{n}: {m}', '{n}: {m}', '{n}: {m}'), { n: G.name, m: U.name }), note: fmt(T('+{q} balas · {n}/{max}', '+{q} rounds · {n}/{max}', '+{q} balas · {n}/{max}'), { q, n, max }), swatch: U.cor, price: Math.max(1, Math.round((G.ammo * U.preco) / 5) * 5), off: n >= max ? cheio : n + (g.dir?.compras.vindo(`bala:${k}:${m}`) ?? 0) * q >= max ? CAMINHO : undefined, peek: mostra(k), buy: () => { if (comum) w.ammo = Math.min(max, w.ammo + q); else (w.extra ??= {})[m] = Math.min(max, n + q); g.hud?.weapon(); }, stay: true }); } } return l; }
    if (aba === 2) return [...(Object.keys(COLETES) as Colete[]).map((c): Item => { const V = COLETES[c], has = P.coletes[c], left = P.colete === c ? P.me.armor : has ?? 0; return { name: V.name, note: has === undefined ? V.desc : fmt(T('Trocar as placas · {n}/{max}', 'Replace the plates · {n}/{max}', 'Cambiar las placas · {n}/{max}'), { n: Math.round(left), max: V.max }), icone: 'colete', price: has === undefined ? V.price : Math.max(10, Math.round((V.price * 0.4 * (1 - left / V.max)) / 10) * 10), off: g.dir?.compras.vindo('colete:' + c) ? CAMINHO : has !== undefined && left >= V.max - 0.5 ? T('Inteiro', 'Intact', 'Intacto') : undefined, peek: () => { P.vitrine = null; g.dir?.arruma(P.me, c); }, buy: () => { P.ganhaColete(c); }, stay: true }; }), levar(g, 'curativo'), levar(g, 'lanterna'), levar(g, 'paraquedas')];
    const o = P.guns.get(P.gun); if (!o || !GUNS[P.gun].prop) return []; const now = o.tinta ?? 0; return PINTURAS.map((c, i): Item => ({ name: c.name, note: GUNS[P.gun].name, swatch: hex(c.c1 >= 0 ? c.c1 : GUNS[P.gun].c1), price: i ? 180 : 0, off: now === i ? T('Cor atual', 'Current colour', 'Color actual') : undefined, peek: () => { P.vitrine = null; P.me.pinta = c; P.me.repinta(); }, buy: () => { o.tinta = i; P.me.pinta = c; P.me.repinta(); g.audio?.at('spray', P.x, P.y + 1, P.z, 0.8, 1.2, 30); }, stay: true }));
  } };
}
export const ESPORTE = T('Esportivos', 'Sports cars', 'Deportivos');
export const CV = T('cv', 'hp', 'CV');
const CATEGORIAS: [Categoria | '', Txt][] = [
  ['', T('Todos', 'All', 'Todos')], ['esportivo', ESPORTE],
  ['sedan', T('Sedãs', 'Sedans', 'Sedanes')], ['compacto', T('Compactos', 'Compacts', 'Compactos')], ['suv', T('SUVs', 'SUVs', 'SUV')],
  ['picape', T('Picapes', 'Pickups', 'Camionetas')], ['perua', T('Peruas', 'Wagons', 'Familiares')],
  ['van', T('Vans', 'Vans', 'Furgonetas')], ['classico', T('Clássicos', 'Classics', 'Clásicos')],
  ['outro', T('Outros', 'Others', 'Otros')],
];
const preco = (q: string) => { const [id, kit] = q.split('+'); return priceOf(id, kit); };
const FLEET = {
  terra: Object.keys(ANUNCIOS),
  mar: ['espuma', 'traineira', 'arraia'], ar: ['andorinha', 'beijaflor', 'carcara'],
};
/** Vehicles for sale; `k` chooses land, sea or air. */
/** Os anúncios usam a mesma transação da loja física, inclusive a confirmação de entrega. */
export function classificados(g: Game, d: Director): Shop {
  const carros = veiculos(g, d, 'terra'), barcos = veiculos(g, d, 'mar');
  const temMarina = !!(g.lay.spots.lancha0 || g.lay.spots.jet0);
  return { ...carros, greet: T('Carros na rua mais próxima. Embarcações na marina.', 'Cars on the nearest street. Boats at the marina.', 'Autos en la calle más cercana. Embarcaciones en la marina.'),
    abas: [carros.abas![0], T('Lanchas e barcos', 'Boats', 'Lanchas y barcos'), ...carros.abas!.slice(1)],
    items: (n = 0) => {
      if (n > 1) return carros.items(n - 1);
      const mar = barcos.items().map(i => ({ ...i, off: temMarina ? i.off : T('Visite uma cidade com marina', 'Visit a city with a marina', 'Visita una ciudad con marina') }));
      return n === 1 ? mar : [...carros.items(), ...mar];
    },
  };
}

export function veiculos(g: Game, d: Director, k: 'terra' | 'mar' | 'ar'): Shop {
  const lista = k === 'terra' ? [...FLEET.terra].sort((a, b) => preco(a) - preco(b)) : FLEET[k];
  const C: Record<string, [number, number]> = { espuma: [0xf2c230, 0x15181c], traineira: [0xf4f1ea, 0x2f6f8f], arraia: [0xf4f1ea, 0xe4572e], andorinha: [0xf4f1ea, 0x2f6f8f], beijaflor: [0xb3202c, 0xf4f1ea], carcara: [0x3d4a52, 0xe4572e] };
  return {
    kind: k === 'mar' ? 'marina' : k === 'ar' ? 'aereo' : 'carros',
    title: k === 'mar' ? T('Barcos usados', 'Used boats', 'Barcos usados') : k === 'ar' ? T('Aeronaves', 'Aircraft', 'Aeronaves') : T('Classificados', 'Classifieds', 'Clasificados'),
    greet: k === 'terra' ? T('Entregamos na rua mais perto.', 'We deliver to the nearest street.', 'Entregamos en la calle más cercana.') : T('Quase novo. Um dono só, juro.', 'Nearly new. One owner, I swear.', 'Casi nuevo. Un solo dueño, lo juro.'),
    abas: k === 'terra' ? CATEGORIAS.map(([, nome]) => nome) : undefined,
    items: (aba = 0) => lista.filter(q => !aba || k !== 'terra' || ANUNCIOS[q].tipo === CATEGORIAS[aba][0]).map((q): Item => {
      const [id, kit = ''] = q.split('+'), S = SPEC[id], n = nameOf(id, kit), oferta = ANUNCIOS[q];
      const ano = oferta?.ano ? oferta.ano + ' · ' : '';
      const electric = S.evBase ? tr(T('Elétrico', 'Electric', 'Eléctrico')) + (S.drv === 'a' ? ' AWD · ' : ' · ') : '';
      return {
        esportivo: oferta?.esportivo,
        name: T(n, n, n), note: oferta?.esportivo ? `${ano}${S.hp}\u00a0${tr(CV)} · ${Math.round(S.top)}\u00a0km/h` : `${ano}${electric}${Math.round(S.top)}\u00a0km/h`, price: priceOf(id, kit), stay: false,
        pic: oferta ? `assets/classificados/${q}.webp` : undefined,
        buy: () => {
          const emTeste = g.player?.auto?.tag === 'teste' && g.player.auto.id === id;
          if (!d.buyCar(id, ...(oferta?.cores ?? C[q]), kit)) {
            g.audio?.ui('erro'); g.hud?.toast(SEM_ENTREGA, '', 'erro'); return false;
          }
          g.hud?.toast(fmt(T('{n} comprado', '{n} bought', '{n} comprado'), { n }), emTeste ? T('Passa a ser seu', 'It becomes yours', 'Pasa a ser tuyo') : k === 'terra' ? T('Está na rua, aqui perto', 'It’s on the street nearby', 'Está en la calle, aquí cerca') : k === 'mar' ? T('Está na marina', 'It’s at the marina', 'Está en la marina') : T('Está no aeroclube', 'It’s at the airfield', 'Está en el aeroclub'), 'carro');
          return true;
        },
      };
    }),
  };
}
export function posto(g: Game, a: Auto | null): Shop {
  const P = g.player; return { kind: 'posto', title: T('Posto Maré', 'Maré Gas Station', 'Gasolinera Maré'), greet: T('Completa, patroa?', 'Fill it up?', '¿Lleno, jefa?'), items: () => [{ name: T('Pastel e caldo de cana', 'Pastry and cane juice', 'Empanada y jugo de caña'), note: T('+50 de vida', '+50 health', '+50 de vida'), price: 12, off: P.me.hp >= P.me.max ? FULL : undefined, buy: () => { P.me.hp = Math.min(P.me.max, P.me.hp + 50); }, stay: true }, levar(g, 'paodequeijo'), levar(g, 'coco'), ...gelados(g), levar(g, 'guarana'), levar(g, 'lanterna'), ...(a ? [{ name: T('Reparo rápido', 'Quick repair', 'Reparación rápida'), note: T('Recupera metade do dano', 'Repairs half the damage', 'Repara la mitad del daño'), price: 120, off: a.v.dead || a.v.hp > 960 ? FULL : undefined, buy: () => { a.v.quickRepair(); g.dir?.saveService(a); }, stay: true }, { name: T('Lavar', 'Wash', 'Lavar'), price: 15, off: a.dirt < 0.05 ? T('Já está limpo', 'Already clean', 'Ya está limpio') : undefined, buy: () => { a.dirt = 0; g.dir?.saveService(a); }, stay: true }] as Item[] : [])] };
}

export function places(g: Game, d: Director): Place[] {
  const o: Place[] = [...garagens(g, d), ...casas(g, d)], S = g.lay.spots, P = g.player, open = (s: Shop) => g.hud?.open('loja', s), add = (k: string, r: number, kind: ShopKind, name: Txt, verb: Txt, use: () => void, q: Partial<Place> = {}) => { const s = S[k]; if (s) o.push({ x: s.x, y: s.y, z: s.z, r, kind, name, verb, use, ...q }); };
  add('cais', 3.2, 'marina', T('Cais da Marina', 'Marina Docks', 'Muelle de la Marina'), T('Como embarcar', 'How to board', 'Cómo embarcar'), () => g.hud?.hint(T('Nos píeres há traineiras, lanchas e jet skis. Use {veiculo} perto de um deles para embarcar. Pare ao lado do píer e use {veiculo} de novo para sair.', 'The docks have trawlers, speedboats and jet skis. Use {veiculo} near one to board. Stop alongside the dock and use {veiculo} again to get off.', 'Hay barcos de pesca, lanchas y motos de agua en los muelles. Usa {veiculo} cerca de uno para subir. Detente junto al muelle y usa {veiculo} otra vez para bajar.'), 10));
  const viva = g.lay.lares.find(l => l.id === 'viva');
  if (viva) o.push({ ...viva.entrada, kind: 'academia', r: 1.96,
    name: T('Viva · Academia, salão e loja', 'Viva · Gym, salon and store', 'Viva · Gimnasio, salón y tienda'),
    verb: T('Entrar no Viva', 'Enter Viva', 'Entrar en Viva'), use: () => g.predios.entrarViva(),
    when: () => !d.run && !g.predios.dentro && !P.auto && !g.police?.level });
  add('zefa', 2.6, 'bar', aqui('Bar da Zefa', T('Bar da Zefa', 'Zefa’s Bar', 'Bar de Zefa')), T('Entrar no bar', 'Enter the bar', 'Entrar al bar'), () => d.casa ? g.predios.entrarZefa() : open(bar(g, d)), { when: () => !d.casa || (d.save.done.includes('m1') && !g.predios.dentro) }); add('hospital', 0, 'hospital', T('UPA 24h', 'UPA 24h (clinic)', 'UPA 24h'), T('Entrar na UPA', 'Enter the clinic', 'Entrar a la UPA'), () => {}); /* only the sign on the map: one walks in and takes a ticket */ if (g.upa) g.upa.farmacia = () => open(farmacia(g));
  for (const k of ['oficina', 'oficina2']) { add(k, 7.5, 'oficina', T('Oficina', 'Workshop', 'Taller'), T('Usar a oficina', 'Use the workshop', 'Usar el taller'), () => { const a = P.auto; if (a) open(oficina(g, d, a)); }, { car: true, when: () => !!P.auto && ['carro', 'moto'].includes(P.auto.kind) }); }
  for (let i = 0; i < 4; i++) { add('posto' + i, 9, 'posto', T('Posto', 'Gas station', 'Gasolinera'), T('Parar no posto', 'Stop at the gas station', 'Parar en la gasolinera'), () => open(posto(g, P.auto)), { car: true, when: () => !!P.auto && ['carro', 'moto'].includes(P.auto.kind) }); add('posto' + i, 5, 'posto', T('Posto', 'Gas station', 'Gasolinera'), T('Comer alguma coisa', 'Grab a bite', 'Comer algo'), () => open(posto(g, null))); }
  for (let i = 1; i < 4; i++) add('roupa' + i, 2.8, 'roupas', T('Roupas', 'Clothes', 'Ropa'), T('Entrar na loja de roupas', 'Enter the clothes shop', 'Entrar a la tienda de ropa'), () => open(roupas(g, d))); add('armas', 2.8, 'armas', T('Caça e pesca', 'Hunting & fishing', 'Caza y pesca'), T('Entrar na loja', 'Enter the shop', 'Entrar a la tienda'), () => open(armas(g)));
  for (const k of ['campo', 'morro']) add(k, 7, 'pipa', T('Soltar pipa', 'Fly a kite', 'Volar una cometa'), T('Soltar pipa', 'Fly a kite', 'Volar una cometa'), () => { if (d.save.pipas.length) g.hud?.open('mochila', 'pipas'); else g.hud?.toast(T('Soltar pipa', 'Fly a kite', 'Volar una cometa'), T('Você ainda não achou nenhuma. Há trinta espalhadas pela cidade.', 'You haven’t found any yet. There are thirty around the city.', 'Aún no has encontrado ninguna. Hay treinta por la ciudad.'), 'pipa'); }, { when: () => !g.empina.on && !d.run });
  add('navio', 4.2, 'navio', T('Navio Rainha do Atlântico', 'Cruise ship Rainha do Atlântico', 'Crucero Rainha do Atlântico'), T('Subir a bordo', 'Go aboard', 'Subir a bordo'), () => { /* up the gangway, into the lobby */ const solta = () => { if (P.script) g.combat.after(0.15, solta); else P.busy = 0; }; P.busy = 9; P.script = { ...SAGUAO, speed: 1.9 }; solta(); }, { when: () => !P.script });
  add('escola', 3, 'salto', T('Escola Cai-Cai de paraquedismo', 'Cai-Cai Jumping School', 'Escuela Cai-Cai de paracaidismo'), T('Falar com a instrutora', 'Talk to the instructor', 'Hablar con la instructora'), () => open(g.voo.loja(d))); add('rampa', 5, 'salto', T('Rampa da Candeia: asa-delta', 'Candeia Ramp: hang glider', 'Rampa de la Candeia: ala delta'), T('Voar de asa-delta', 'Fly the hang glider', 'Volar en ala delta'), () => g.voo.decola()); add('terminal', 3.5, 'aereo', T('Aeroclube', 'Airfield', 'Aeroclub'), T('Ver aeronaves à venda', 'Browse aircraft', 'Ver aeronaves en venta'), () => open(veiculos(g, d, 'ar'))); add('marina', 3, 'marina', T('Marina', 'Marina', 'Marina'), T('Ver barcos à venda', 'Browse boats', 'Ver barcos en venta'), () => open(veiculos(g, d, 'mar')));
  for (const q of postaisDe()) add(q.k, q.r ?? 6, 'postal', T(...q.nome), T('Tirar foto para o passaporte', 'Take a photo for the passport', 'Sacar foto para el pasaporte'), () => carimba(g, d, q.k), { when: () => !d.run && !d.save.postais.includes(id(q.k)) && !P.script });
  for (const q of CIDADE.subidas ?? []) { const vai = (k: string, custo: number) => () => { const s = S[k]; if (custo && !pay(g, custo)) return; P.control = false; g.hud?.fade(1, 0.45); g.audio?.at('elev_porta', P.x, P.y + 1.4, P.z, 0.6, 1, 20); g.combat.after(0.9, () => { P.warp(s.x, g.phys.floor(s.x, s.z, s.y + 1.4) + 0.04, s.z, s.r); g.par?.join(); P.control = true; g.hud?.fade(0, 0.8); }); }; add(q.de, 3.4, 'mirante', T(...q.nome), T(...q.nome), vai(q.para, q.preco), { when: () => !d.run }); add(q.para, 3, 'mirante', T(...q.volta), T(...q.volta), vai(q.de, 0), { when: () => d.save.postais.includes(id(q.para)) || !postaisDe().some((p) => p.k === q.para) }); }
  if (CIDADE.mercado) add('guanabelo', 2.3, 'mercado', T('Supermercados Guanabelo', 'Guanabelo Supermarkets', 'Supermercados Guanabelo'), T('Passar no caixa', 'Go to the till', 'Pasar por la caja'), () => open(mercado(g)));
  for (const m of CIDADE.mesas ?? []) { const P = g.player; add(m.em, 2.6, 'bar', T(...m.nome), T('Fazer o pedido', 'Order something', 'Hacer el pedido'), () => open({ kind: 'bar', title: T(...m.nome), greet: T(...m.fala), items: () => m.pratos.map((q) => ({ name: T(...q.nome), note: q.vida >= 100 ? T('Vida completa', 'Full health', 'Vida completa') : fmt(T('+{n} de vida', '+{n} health', '+{n} de vida'), { n: q.vida }), price: q.preco, off: P.me.hp >= P.me.max ? FULL : undefined, buy: () => { P.me.hp = q.vida >= 100 ? P.me.max : Math.min(P.me.max, P.me.hp + q.vida); P.stamina = 1; P.me.an.play('come'); } } as Item)).concat(gelados(g, false)) })); }
  // A map marker at the ramp. Only the two ticket counters open a page.
  add('estrada',9,'viagem',T('Saída para outras cidades', 'Way out to other cities', 'Salida a otras ciudades'),MODOS.estrada.verbo,()=>{}, {car:true,when:()=>false});
  const vai = (k: string, r: number, m: Modo, n: Txt) => { if (rotas(m).length) add(k, r, 'viagem', n, MODOS[m].verbo, () => g.hud?.open('viagem', m), { when: () => !d.run }); };
  vai('rodoviaria', 4, 'onibus', T('Rodoviária', 'Bus station', 'Terminal de autobuses')); vai('embarque', 5, 'aviao', T('Embarque', 'Departures', 'Embarque')); return o;
}

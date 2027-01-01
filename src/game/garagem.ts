// Each apartment has its own numbered parking spaces. Both protagonists have the keys.
import type { Auto } from '../actors/auto.ts';
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import { MODEL, SPEC, nameOf } from '../physics/specs.ts';
import type { Lar } from '../world/lares.ts';
import { LARGURA_VAGA, type Imovel } from '../world/imoveis.ts';
import type { Spot } from '../world/layout.ts';
import type { Director } from './director.ts';
import type { Game } from './game.ts';
import type { Item, Place, Shop } from './shops.ts';

const NOME: Txt = ['Garagem de Téo e Nando', 'Téo and Nando’s garage', 'Garaje de Téo y Nando'];
const GUARDAR: Txt = ['Guardar na garagem', 'Store in the garage', 'Guardar en el garaje'];
const RETIRAR: Txt = ['Retirar', 'Take out', 'Retirar'];
const AGORA_NAO: Txt = ['Agora não dá', 'Not right now', 'Ahora no'];
const LOTADA: Txt = ['Sem vaga livre', 'No free space', 'No hay plazas libres'];
const VAZIA: Txt = ['Nenhum veículo guardado.', 'No vehicles stored.', 'No hay vehículos guardados.'];
const VENDA: Txt = ['À venda', 'For sale', 'En venta'];
const COMPRAR: Txt = ['Comprar imóvel', 'Buy property', 'Comprar propiedad'];
const SAIR: Txt = ['Saia do veículo para comprar o imóvel.', 'Get out to buy the property.', 'Baja del vehículo para comprar la propiedad.'];
const OCUPADA: Txt = ['Vaga ocupada', 'Space taken', 'Plaza ocupada'];
const SALDO: Txt = ['Dinheiro insuficiente', 'Not enough money', 'Dinero insuficiente'];
export const COMO_GUARDAR: Txt = ['Entre com um veículo para guardá-lo.', 'Drive in to store a vehicle.', 'Entra con un vehículo para guardarlo.'];
const texto = (s: string): Txt => [s, s, s];
const vaga = (n: number) => fmt(['Vaga {n}', 'Space {n}', 'Plaza {n}'], { n });
export const placas = (a: Auto) => a.stolen ? Math.round(300 + SPEC[a.id].price * 0.04) : 150;
export const terrestre = (id: string) => SPEC[id]?.kind === 'carro' || SPEC[id]?.kind === 'moto';

/** A driver can stop at the entrance or pull directly into a space in the same courtyard. */
function noPatio(g: Game, im: Imovel) {
  const p = g.player.auto?.v.b.p ?? g.player.pos, e = im.entrada;
  const x = p.x - e.x, z = p.z - e.z, s = Math.sin(e.r), c = Math.cos(e.r);
  const frente = x * s + z * c;
  return Math.abs(p.y - e.y) < 3.5 && frente >= -16 && frente <= 4 && Math.abs(x * c - z * s) <= im.vagas.length * LARGURA_VAGA / 2 + 0.5;
}

function disponivel(g: Game, d: Director, im: Imovel) {
  return d.casa && g.lay.imoveis.includes(im) && !d.run && !g.police?.level && !g.player.me.down && !g.player.enter && noPatio(g, im);
}

export function comprarImovel(g: Game, d: Director, im: Imovel): boolean {
  const P = g.player;
  if (!disponivel(g, d, im) || P.auto || d.save.imoveis[im.id]) return false;
  if (P.money < im.preco) { g.hud?.toast(SALDO, money(im.preco), 'erro'); return false; }
  P.money -= im.preco;
  d.save.imoveis[im.id] = P.me.id === 'nando' ? 'nando' : 'teo';
  d.store();
  g.audio?.ui('caixa');
  g.hud?.toast(['Imóvel comprado', 'Property purchased', 'Propiedad comprada'], im.nome, 'garagem');
  return true;
}

export function comprarCasa(g: Game, d: Director, lar: Lar): boolean {
  const p = g.player, e = lar.entrada;
  if (!g.lay.lares.includes(lar) || !lar.preco || d.save.imoveis[lar.id] || p.auto || p.enter || p.me.down ||
      d.run || g.police?.level || Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) > 3) return false;
  if (p.money < lar.preco) { g.hud?.toast(SALDO, money(lar.preco), 'erro'); return false; }
  d.save.imoveis[lar.id] = p.me.id === 'nando' ? 'nando' : 'teo';
  p.money -= lar.preco;
  d.store(); g.audio?.ui('caixa');
  const casa = g.predios.lares.find(c => c.lar === lar);
  if (casa) g.predios.abre(casa);
  g.hud?.toast(texto(lar.nome), ['Téo e Nando receberam as chaves.', 'Téo and Nando have the keys.', 'Téo y Nando tienen las llaves.'], 'garagem');
  return true;
}
export function casas(g: Game, d: Director): Place[] {
  return g.lay.lares.filter(l => l.preco > 0).map((l): Place => ({
    ...l.entrada, r: 2.65, kind: 'casa',
    get name() { return texto(l.nome + (d.save.imoveis[l.id] ? '' : ' · ' + money(l.preco))); },
    when: () => !d.save.imoveis[l.id] && !d.run && !g.police?.level && !g.player.enter,
    verb: () => texto(tr(COMPRAR) + ' · ' + money(l.preco)),
    use: () => g.hud?.open('loja', {
      kind: 'garagem', title: texto(l.nome),
      greet: ['Casa mobiliada com quarto, guarda-roupa e TV para os dois.', 'Furnished home with bedroom, wardrobe and TV for both.', 'Casa amueblada con dormitorio, armario y TV para los dos.'],
      items: () => [{ name: COMPRAR, price: l.preco, stay: false, buy: () => comprarCasa(g, d, l) }],
    } satisfies Shop),
  }));
}

export function garagens(g: Game, d: Director): Place[] {
  if (!d.casa) return [];
  return g.lay.imoveis.map((im): Place => {
    const dono = () => d.save.imoveis[im.id];
    return {
      ...im.entrada, r: 20, kind: 'garagem', imovel: im, car: 'ambos',
      get name() { return texto(im.nome + ' · ' + (dono() ? tr(NOME) : tr(VENDA) + ' ' + money(im.preco))); },
      when: () => !g.player.enter && (!g.player.auto || terrestre(g.player.auto.id)) && noPatio(g, im),
      verb: () => dono() ? (g.player.auto ? GUARDAR : NOME) : g.player.auto ? SAIR : COMPRAR,
      use: () => {
        if (!dono() && g.player.auto) { g.hud?.toast(SAIR, im.nome, 'garagem'); return; }
        g.hud?.open('loja', garagem(g, d, im));
      },
    };
  });
}

/** Check projected half-widths and half-lengths, including a long truck in the next bay. */
function livre(g: Game, p: Spot, v: Auto): boolean {
  const s = Math.sin(p.r), c = Math.cos(p.r), m = MODEL[v.id];
  const perto = (q: { x: number; y: number; z: number }, w: number, l: number) => {
    const x = q.x - p.x, z = q.z - p.z;
    return Math.abs(q.y - p.y) < 3 && Math.abs(x * s + z * c) < m.L / 2 + l && Math.abs(x * c - z * s) < m.W / 2 + w;
  };
  if (g.people.some((q) => q !== g.player.me && q !== g.par?.p && !q.auto && !q.hidden && perto(q.p, 0.6, 0.6))) return false;
  return !g.autos.some((a) => {
    if (a === v || a.gone) return false;
    const delta = a.v.b.yaw() - p.r, u = Math.abs(Math.cos(delta)), t = Math.abs(Math.sin(delta));
    const { W, L } = a.v.model;
    return perto(a.v.b.p, (W * u + L * t) / 2 + 0.25, (L * u + W * t) / 2 + 0.25);
  });
}

export function garagem(g: Game, d: Director, im: Imovel): Shop {
  const P = g.player, a = P.auto, title = texto(im.nome);
  if (!d.save.imoveis[im.id]) {
    const greet = fmt(['Apartamento com {n} vagas', 'Apartment with {n} parking spaces', 'Apartamento con {n} plazas de garaje'], { n: im.vagas.length });
    return { kind: 'garagem', title, greet, items: () => [{ name: COMPRAR, price: im.preco, off: a ? SAIR : undefined, stay: false, buy: () => { comprarImovel(g, d, im); } }] };
  }
  const pode = () => disponivel(g, d, im) && d.save.imoveis[im.id] && P.auto === a;
  const erro = (msg = AGORA_NAO) => g.hud?.toast(msg, '', 'erro');
  const indice = (numero: number) => d.save.garage.findIndex((q) => q.vaga?.garagem === im.id && q.vaga.numero === numero);
  const entrada = (v: Auto, p: Spot, numero: number): Item => {
    const troca = !g.garage.has(v) && v.stolen, price = troca ? placas(v) : 0;
    const bloqueio = (): Txt | undefined => {
      if (v.tag === 'teste') return ['Test drive', 'Test drive', 'Prueba de manejo'];
      if (v.kit === 'patrol' || v.role === 'policia') return ['Viatura não dá', 'Not a patrol car', 'Una patrulla no'];
      if (!pode() || !terrestre(v.id) || v.tag === 'missao' || v.gone || v.v.broken || v.v.speedAbs > 2.5 || v.driver !== P.me) return AGORA_NAO;
      if (indice(numero) >= 0 || !livre(g, p, v)) return OCUPADA;
    };
    return {
      name: vaga(numero), note: troca ? ['Trocar as placas e guardar na garagem', 'Swap the plates and keep it', 'Cambiar placas y guardarlo'] : v.name,
      price, off: bloqueio(), stay: false,
      buy: () => {
        const off = bloqueio(); if (off) return erro(off);
        if (price > P.money) return erro(SALDO);
        if (!d.estaciona(v, im, numero, price)) return erro();
        g.audio?.ui('caixa');
        g.hud?.toast(title, tr(vaga(numero)) + ' · ' + v.name, 'garagem');
      },
    };
  };
  const saida = (numero: number): Item[] => {
    const i = indice(numero), c = d.save.garage[i];
    if (!c) return [];
    const nome = nameOf(c.id, c.kit);
    return [{
      name: texto(nome), note: vaga(numero), swatch: '#' + c.c1.toString(16).padStart(6, '0'), price: 0, gratis: RETIRAR, stay: false,
      buy: () => {
        if (!pode() || P.load || d.save.garage[i] !== c || indice(numero) !== i) return erro();
        const carro = d.owned.get(i);
        if (!carro || carro.gone || carro.people.length || carro.v.dead) return erro();
        P.sitIn(carro);
        if (g.par && !g.par.stay && !g.par.p.down && carro.who.length > 1) {
          g.par.solta(); g.par.volta(); carro.board(g.par.p, 1);
        }
      },
    }];
  };
  const ocupadas = im.vagas.filter((_, i) => indice(i + 1) >= 0).length;
  const greet = a ? (ocupadas === im.vagas.length ? LOTADA : GUARDAR) : ocupadas ? RETIRAR : texto(tr(VAZIA) + ' ' + tr(COMO_GUARDAR));
  return {
    kind: 'garagem', title, greet,
    items: () => a ? im.vagas.map((p, i) => entrada(a, p, i + 1)) : im.vagas.flatMap((_, i) => saida(i + 1)),
  };
}

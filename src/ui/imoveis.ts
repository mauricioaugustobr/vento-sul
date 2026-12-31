// One garage per property. Only vehicles without a reserved space use the delivery service.
import { money, tr, type Txt } from '../core/i18n.ts';
import { COMO_GUARDAR, terrestre } from '../game/garagem.ts';
import { SEM_ENTREGA } from '../game/shops.ts';
import { nameOf, SPEC } from '../physics/specs.ts';
import { CAST } from '../story/cast.ts';
import { DESTINOS } from '../world/cidades/index.ts';
import { VIVA, ZEFA } from '../world/lares.ts';
import { CIDADE, district } from '../world/map.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import './imoveis.css';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const GARAGEM = T('Garagem', 'Garage', 'Garaje');
const IMOVEIS = T('Imóveis', 'Properties', 'Inmuebles');
const VEICULOS = T('Veículos', 'Vehicles', 'Vehículos');
const VISITAR = T('Visite o imóvel a pé para comprar. A garagem está incluída.', 'Visit the property on foot to buy it. The garage is included.', 'Visita el inmueble a pie para comprarlo. El garaje está incluido.');
const IR = T('Ir até lá', 'Go there', 'Ir allí');
const VAGA = T('Vaga {n}', 'Space {n}', 'Plaza {n}');

export function garagePanel(H: Hud, go: (x: number, z: number) => void): HTMLElement {
  const g = H.g, d = g.dir!, s = d.save, p = g.player.pos;
  const panel = h('div', 'imoveis'), list = h('div', 'fichas');
  const homes = g.lay.imoveis.map((im) => ({
    im, owner: s.imoveis[im.id], distance: Math.hypot(im.entrada.x - p.x, im.entrada.z - p.z),
  })).sort((a, b) => Number(!!b.owner) - Number(!!a.owner) || a.distance - b.distance);
  const route = (pt: { x: number; z: number }, label = IR) => {
    // The HUD clears a destination within 14 m. There is no route left to draw.
    if (Math.hypot(pt.x - p.x, pt.z - p.z) < 14) return null;
    const b = button(h('span', '', icon('lugar'), tr(label)), () => go(pt.x, pt.z), 'btn ir');
    b.disabled = !!d.run;
    return b;
  };
  const properties = () => {
    const tip = homes[0]?.owner ? COMO_GUARDAR : homes.length ? VISITAR :
      T('Vá até o portão a pé para comprar uma casa.', 'Go to the gate on foot to buy a house.', 'Ve a la entrada a pie para comprar una casa.');
    list.replaceChildren(h('div', 'orientacao', h('p', '', tr(tip)), h('b', '', money(g.player.money))));
    const total = Object.keys(s.imoveis).length;
    list.append(h('b', 'bens', tr(T('Patrimônio', 'Assets', 'Patrimonio')) + ' · ' + total + ' ' + tr(IMOVEIS).toLowerCase() +
      ' · ' + s.garage.length + ' ' + tr(VEICULOS).toLowerCase()));
    const lares = g.lay.lares.filter(l => l.id !== VIVA).sort((a, b) => Number(!!s.imoveis[b.id]) - Number(!!s.imoveis[a.id]));
    for (const lar of lares) {
      const { x, z } = lar.entrada, owner = s.imoveis[lar.id], livre = lar.id === ZEFA;
      const title = h('div', 'titulo', icon('casa'), h('div', '', h('b', '', lar.nome), h('small', '', district(x, z) + ' · ' + Math.round(Math.hypot(p.x - x, p.z - z)) + ' m')));
      const desc = owner ? tr(T('Comprado por {nome}', 'Bought by {nome}', 'Comprado por {nome}'), { nome: tr(CAST[owner].name) })
        : livre ? tr(T('Casa de Téo e Nando', 'Téo and Nando’s home', 'Casa de Téo y Nando')) : money(lar.preco);
      list.append(h('article', 'imovel' + (owner || livre ? ' meu' : ''), title, h('b', 'valor', desc),
        h('div', 'acoes', h('small', '', tr(T('Quarto · TV · Guarda-roupa', 'Bedroom · TV · Wardrobe', 'Dormitorio · TV · Armario'))), route(lar.entrada))));
    }
    for (const { im, owner, distance } of homes) {
      const { x, z } = im.entrada;
      const dist = distance < 1000 ? Math.round(distance) + ' m' : (distance / 1000).toFixed(1) + ' km';
      const address = h('small', '', district(x, z) + ' · ' + dist);
      const title = h('div', 'titulo', icon(owner ? 'garagem' : 'casa'), h('div', '', h('b', '', im.nome), address));
      const detail = owner ? tr(T('Comprado por {nome}', 'Bought by {nome}', 'Comprado por {nome}'), { nome: tr(CAST[owner].name) })
        : tr(T('À venda', 'For sale', 'En venta')) + ' · ' + money(im.preco);
      const card = h('article', 'imovel' + (owner ? ' meu' : ''), title, h('b', 'valor', detail));
      if (owner) {
        const entrada = g.predios.casas.find(c => c.i === im.predio);
        if (entrada) card.append(h('div', 'acoes', h('small', '', tr(T('Apartamento no 1º andar', 'Apartment on level 1', 'Apartamento en el primer piso'))),
          route(entrada, T('Ir à portaria', 'Go to lobby', 'Ir a la entrada'))));
      }
      const cars = s.garage.filter((c) => c.vaga?.garagem === im.id);
      const spaces = h('div', 'vagas', h('span', '', tr(T('Vagas', 'Spaces', 'Plazas'))), h('b', '', (owner ? cars.length + '/' : '') + im.vagas.length));
      card.append(h('div', 'acoes', spaces, route(im.entrada, owner && im === homes[0].im
        ? T('Ir à garagem mais próxima', 'Go to the nearest garage', 'Ir al garaje más cercano') : IR)));
      for (const c of cars.sort((a, b) => a.vaga!.numero - b.vaga!.numero)) {
        card.append(h('small', 'ocupada', tr(VAGA, { n: c.vaga!.numero }) + ' · ' + nameOf(c.id, c.kit)));
      }
      list.append(card);
    }
    const fora = new Map<string, number>();
    for (const id of Object.keys(s.imoveis)) {
      const cidade = id.includes('-casa-') ? id.split('-casa-')[0] : 'saotelmo';
      if (cidade !== CIDADE.id) fora.set(cidade, 1 + (fora.get(cidade) ?? 0));
    }
    for (const [id, n] of fora) {
      const nome = DESTINOS.find(d => d.id === id)?.nome;
      if (nome) list.append(h('div', 'orientacao', icon('casa'), h('b', '', nome), h('span', '', tr(IMOVEIS) + ' · ' + n)));
    }
  };
  const vehicles = () => {
    list.replaceChildren();
    if (!s.garage.length) {
      list.append(h('p', 'dim', tr(T('Garagem vazia. Compre nos classificados ou leve um carro à oficina e troque as placas.', 'The garage is empty. Buy one in the classifieds, or take a car to a workshop and swap its plates.', 'El garaje está vacío. Compra en los clasificados o lleva un coche al taller y cambia las placas.'))));
    }
    s.garage.forEach((car, i) => {
      const spec = SPEC[car.id], sw = h('i', 'sw');
      sw.style.background = '#' + car.c1.toString(16).padStart(6, '0');
      const vaga = d.vaga(i);
      const location = car.vaga ? (vaga?.imovel.nome ?? 'São Telmo') + ' · ' + tr(VAGA, { n: car.vaga.numero }) : Math.round(spec.top) + ' km/h';
      const label = h('div', 'mt', h('span', '', nameOf(car.id, car.kit)), h('small', '', location));
      if (car.vaga) {
        list.append(h('div', 'gar', sw, label, vaga ? route(vaga.imovel.entrada) : null));
        return;
      }
      const bring = button(tr(T('Trazer', 'Bring', 'Traer')), () => {
        if (d.run) {
          H.toast(T('Agora não dá', 'Not right now', 'Ahora no'), T('Termine a missão primeiro.', 'Finish the mission first.', 'Termina la misión primero.'), 'erro');
          H.pages.clear(); return;
        }
        const r = d.fetch(i);
        H.pages.clear();
        if (!r) { H.toast(terrestre(car.id) ? T('Não há rua por perto', 'No street nearby', 'No hay calle cerca') : SEM_ENTREGA, '', 'erro'); return; }
        d.way = { x: r.x, z: r.z };
        H.toast(spec.name, r.far ? (spec.kind === 'barco' ? T('Está na marina', 'It’s at the marina', 'Está en la marina') : T('Está no aeroclube', 'It’s at the airfield', 'Está en el aeroclub')) : T('Chegou numa rua aqui perto', 'It’s on a street nearby', 'Llegó a una calle cercana'), 'carro');
      }, 'btn');
      list.append(h('div', 'gar', sw, label, bring));
    });
  };
  if (homes.length || g.lay.lares.length || Object.keys(s.imoveis).length) {
    const tab = (own: boolean) => {
      homeTab.setAttribute('aria-pressed', String(own));
      vehicleTab.setAttribute('aria-pressed', String(!own));
      if (own) properties(); else vehicles();
    };
    const homeTab = button(tr(IMOVEIS), () => tab(true)), vehicleTab = button(tr(VEICULOS), () => tab(false));
    panel.append(h('div', 'escolha', homeTab, vehicleTab));
    tab(true);
  } else vehicles();
  panel.append(list);
  return panel;
}

// Where to? The map of the country, the cities that can be reached this way, and the postcard of the one in focus.
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import { url } from '../core/assets.ts';
import { CIDADE } from '../world/map.ts';
import { DESTINOS, destino, type Destino, type Modo } from '../world/cidades/index.ts';
import { MODOS, parte, preso, rotas, trajeto } from '../game/viagem.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Outline of Brazil, longitude and latitude, from Oiapoque clockwise. */
const BR = '-51.6 4.3 -50.8 2.6 -49.9 1.4 -50.5 .1 -48.6 -.2 -47.9 -.6 -46.2 -1 -44.7 -1.8 -44.2 -2.6 -43.3 -2.4 -41.9 -2.8 -40.3 -2.8 -39.2 -3.2 -38.4 -3.8 -37.2 -4.8 -36.4 -5.1 -35.4 -5.2 -34.9 -6.6 -34.8 -7.6 -35 -8.8 -35.7 -9.7 -36.5 -10.5 -37.2 -11.4 -38 -12.7 -38.9 -13.4 -39.1 -14.7 -38.9 -16 -39.2 -17.4 -39.7 -18.8 -39.8 -19.8 -40.6 -20.9 -41 -22 -42 -23 -43.6 -23 -44.7 -23.4 -46.1 -23.9 -47.6 -24.8 -48.5 -25.7 -48.6 -26.8 -48.5 -27.9 -49.3 -28.8 -50.3 -30.2 -51.3 -31.6 -52.2 -32.4 -53.4 -33.7 -53.1 -32.7 -54.2 -31.8 -55.7 -30.9 -57.6 -30.2 -56.2 -28.7 -55 -27.8 -53.8 -27.1 -53.7 -26.2 -54.6 -25.6 -54.3 -24.1 -55.5 -23.9 -55.7 -22.5 -57.9 -22.1 -57.9 -20.6 -57.7 -19 -57.6 -18 -58.4 -17 -58.4 -16.3 -60.2 -16.2 -60.4 -13.8 -61.9 -13.5 -63.1 -12.6 -65 -12 -65.3 -9.9 -66.7 -9.9 -68.2 -11 -70.6 -11 -70.6 -9.6 -72.2 -9.9 -73.2 -9.3 -73.8 -7.3 -72.9 -5.3 -70.9 -4.4 -69.9 -4.2 -69.4 -1.4 -69.9 .2 -69.2 1 -69.8 1.7 -67.9 1.8 -66.9 1.2 -66 .8 -64.2 1.5 -63.4 2.2 -64.2 3.8 -62.9 3.7 -61.9 4.2 -60.2 5.2 -59.8 4.5 -59.9 2.6 -59.2 1.4 -57.3 1.9 -56 1.9 -54.6 2.3 -52.9 2.2 -51.6 4.3'.split(' ').map(Number);
const K = 10, X = (lon: number) => (lon + 75) * K, Y = (lat: number) => (6.4 - lat) * K, NS = 'http://www.w3.org/2000/svg';
const s = (t: string, a: Record<string, string | number>, ...kids: Node[]) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, String(a[k])); e.append(...kids); return e; };
export const postal = (id: string) => url(`postais/${id}.webp`);
/** The map with a pin for each city; `foco` draws the way to one of them. */
export function mapaBrasil(cidades: Destino[], pega?: (d: Destino) => void): { el: SVGSVGElement; foco: (d: Destino | null, m?: Modo) => void } {
  let p = ''; { /* rounded through the middles, so that it reads as a coast and not as a polygon */ const n = BR.length / 2 - 1, q = (i: number) => [X(BR[(i % n) * 2]), Y(BR[(i % n) * 2 + 1])]; for (let i = 0; i <= n; i++) { const a = q(i), b = q(i + 1), m = `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; p += i ? `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${m}` : `M${m}`; } } const de = destino(CIDADE.id), rota = s('path', { class: 'rota', d: '' }), pinos = new Map<string, Element>(), el = s('svg', { viewBox: '4 4 408 404', class: 'brasil' }, s('path', { class: 'terra', d: p + 'Z' }), rota) as unknown as SVGSVGElement;
  for (const d of cidades) { const x = X(d.lon), y = Y(d.lat), left = d.lon < -42, t = s('text', { x: x + (left ? -9 : 9), y: y + 3.6, 'text-anchor': left ? 'end' : 'start' }); t.textContent = d.nome; const g = s('g', { class: 'pino' + (d === de ? ' aqui' : '') }, s('circle', { cx: x, cy: y, r: 5 }), t); if (pega) g.addEventListener('click', () => pega(d)); pinos.set(d.id, g); el.append(g); }
  return { el, foco: (d, m) => { for (const [id, g] of pinos) g.classList.toggle('foco', id === d?.id); if (!d || d === de) { rota.setAttribute('d', ''); return; } const x0 = X(de.lon), y0 = Y(de.lat), x1 = X(d.lon), y1 = Y(d.lat), k = m === 'aviao' ? 0.22 : m === 'navio' ? -0.34 : 0.07, mx = (x0 + x1) / 2 + (y1 - y0) * k, my = (y0 + y1) / 2 - (x1 - x0) * k; rota.setAttribute('d', `M${x0} ${y0}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1} ${y1}`); rota.setAttribute('class', 'rota ' + (m ?? '')); } };
}
/** Hours as a traveller reads them. */
export const horas = (t: number) => { const q = Math.round(t * 2) / 2, d = Math.floor(q / 24), r = q - d * 24; return (d ? `${d} d ` : '') + (r || !d ? `${Math.floor(r)} h${r % 1 ? ' 30' : ''}` : ''); };

export function viagemPage(H: Hud, modo: Modo): Page {
  const g = H.g, M = MODOS[modo], de = destino(CIDADE.id), L = rotas(modo).sort((a, b) => trajeto(de, a, modo).km - trajeto(de, b, modo).km), cash = h('b', 'cash2', money(g.player.money)), foto = h('img') as HTMLImageElement, legenda = h('figcaption'), cartao = h('figure', 'postal', foto, legenda), no = preso(g), rows = new Map<string, HTMLElement>(); g.player.locked = true; foto.alt = '';
  const mapa = mapaBrasil(DESTINOS, (d) => rows.get(d.id)?.focus()), foco = (d: Destino) => { mapa.foco(d, modo); foto.src = postal(d.id); legenda.replaceChildren(h('b', '', `${d.nome}, ${d.uf}`), h('span', '', tr(d.frase))); cartao.classList.remove('vira'); void cartao.offsetWidth; cartao.classList.add('vira'); };
  const lista = h('div', 'items', ...L.map((d) => { const t = trajeto(de, d, modo), b = button('', () => { if (g.player.money < t.preco || no) { parte(g, d.id, modo); return; } for (const q of rows.values()) (q as HTMLButtonElement).disabled = true; parte(g, d.id, modo); }, 'item'); b.append(h('span', 'in', h('span', '', d.nome), h('small', '', tr(d.ver)), h('small', 'km', `${t.km} km · ${horas(t.horas)}`)), h('b', 'pr', money(t.preco))); b.addEventListener('focus', () => foco(d)); b.addEventListener('pointerenter', () => foco(d)); rows.set(d.id, b); return b; }));
  const el = h('div', 'page loja viagem', h('div', 'counter', h('header', '', icon(M.ic), h('h2', '', tr(M.nome)), cash), h('p', 'greet', tr(no ?? fmt(T('Saindo de {c}. O casal vai junto.', 'Leaving {c}. You both go.', 'Saliendo de {c}. Van los dos.'), { c: de.nome }))), lista, h('div', 'btns', button(tr(T('Ficar aqui', 'Stay here', 'Quedarse aquí')), () => H.pages.back(), 'btn'))), h('div', 'atlas', mapa.el, cartao));
  if (L[0]) foco(L[0]); return { id: 'loja', el, live: false, first: '.items button', closed: () => { g.player.locked = false; } };
}

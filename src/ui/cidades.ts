// Every city of the game at a glance: a postcard each, and one click takes the couple there.
import { tr, type Txt } from '../core/i18n.ts';
import { loadGame, fresh, SAVE_ERROR, type Save } from '../core/save.ts';
import { preso, pula } from '../game/viagem.ts';
import { ANIVERSARIO, BELEZA } from '../game/desafios.ts';
import { CIDADE } from '../world/map.ts';
import { DESTINOS, type Destino } from '../world/cidades/index.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';
import { MAPA_BRASIL, postal } from './viagem.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const CIDADES = T('Cidades', 'Cities', 'Ciudades');
/** From the title (`o`: how to go on, how to begin) or in the middle of a game. */
export function cidadesPage(H: Hud, o?: { save: Save | null; go: () => void; fresh: () => void }): Page {
  const g = H.g, no = o ? null : preso(g), visto = (o ? o.save?.visitadas : g.dir?.save.visitadas) ?? []; let foi = false;
  const note = h('p', '', tr(no ?? T('Escolha para onde ir. O casal vai junto.', 'Choose where to go. You both go.', 'Elige adónde ir. Van los dos.')));
  const viajar = (id: string, desafio?: number) => {
    const s = o ? loadGame() ?? fresh() : g.dir!.snapshot();
    foi = pula(H, desafio ? { ...s, flags: { ...s.flags, desafio } } : s, id);
    if (!foi) note.textContent = tr(SAVE_ERROR);
  };
  const vai = (d: Destino) => {
    if (foi) return; g.audio?.ui('clica'); if (o) { if (d.id === CIDADE.id && (o.save || d.id === 'saotelmo')) { H.pages.pop(); if (o.save) o.go(); else o.fresh(); return; } viajar(d.id); return; }
    if (no || d.id === CIDADE.id) { g.audio?.ui('erro'); return; } viajar(d.id);
  };
  /* a challenge of the supermarket: there, and straight in front of the television */
  const desafia = (n: number) => { if (foi || no) return; g.audio?.ui('clica'); if (CIDADE.id === 'guanabela' && !o) { g.dir!.save.flags.desafio = n; H.pages.clear(); return; } viajar('guanabela', n); }, D = ([['beleza', BELEZA], ['aniversario', ANIVERSARIO]] as const).map(([k, q], i) => { const b = button('', () => desafia(i + 1), 'dsf ' + k); b.append(h('i', 'tv'), h('span', 'nm', tr(q.title)), h('small', '', tr(q.brief))); b.disabled = !!no; return b; });
  const L = DESTINOS.map((d) => { const aqui = !o && d.id === CIDADE.id, foto = h('img') as HTMLImageElement; foto.src = postal(d.id); foto.alt = ''; foto.loading = 'lazy'; const b = button('', () => vai(d), 'cid' + (aqui ? ' aqui' : '')); b.append(foto, h('span', 'uf', d.uf === 'BR' ? 'ST' : d.uf), h('span', 'nm', d.nome), h('small', '', aqui ? tr(T('Você está aqui', 'You are here', 'Estás aquí')) : tr(d.ver))); if (visto.includes(d.id) && !aqui) b.append(h('i', 'ja', icon('salvo'))); b.disabled = !!no && !aqui; return b; }); (L.find((b) => !b.disabled && !b.classList.contains('aqui')) ?? L[0]).dataset.first = '';
  const brasil = button(tr(MAPA_BRASIL), () => {
    if (H.pages.list.at(-2)?.id === 'mapa') { H.pages.back(); return; }
    H.open2('mapa');
  }, 'ver-brasil');
  brasil.prepend(icon('mapa'));
  const el = h('div', 'page cidades', h('header', '', button(icon('atras'), () => H.pages.back(), 'bk'), h('h2', '', tr(CIDADES)), brasil, note), h('div', 'desafios', ...D), h('div', 'cids', ...L));
  return { id: 'cidades', el, live: !!o, first: '[data-first]' };
}

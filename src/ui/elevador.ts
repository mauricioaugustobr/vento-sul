// The panel in the cabin of a lift: one button per storey, digits on the keyboard work too.
import { tr, type Txt } from '../core/i18n.ts';
import { NOMES_CONVES } from '../world/navio.ts';
import { button, h } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** `pe` = on foot: the same list of floors for the stairs, when there is no electricity. */
export function liftPage(H: Hud, pe = false): Page {
  const g = H.g, E = g.predios, P = g.player, pl = E.planta, n = pl.p.n, cols = n > 24 ? 5 : n > 11 ? 4 : 3, at = new Map<number, HTMLElement>(); P.locked = true; const go = (k: number) => { H.pages.pop(); if (pe) E.escada(k); else E.vai(k); }, aqui = pe ? E.nivel.k : E.em, nv = E.casa?.p.uso === 'navio';
  const key = (k: number, s: string, wide = false) => { const b = button(s, () => go(k), 'lk' + (wide ? ' wide' : '') + (k === aqui ? ' on' : '')); if (k === aqui) b.setAttribute('aria-current', 'true'); at.set(k, b); return b; }, grid = h('div', 'lkeys'); grid.style.setProperty('--cols', String(cols));
  /* the decks of the ship have names */ if (nv) for (let k = pl.topo; k >= 0; k--) grid.append(key(k, `${k + 1} · ${tr(NOMES_CONVES[k])}`, true)); else { grid.append(key(pl.topo, tr(T('Cobertura', 'Rooftop', 'Azotea')), true)); for (let r = Math.ceil(n / cols) - 1; r >= 0; r--) for (let c = 0; c < cols; c++) { const k = r * cols + c + 1; if (k <= n) grid.append(key(k, String(k))); else grid.append(h('i')); } grid.append(key(0, tr(T('Térreo', 'Ground floor', 'Planta baja')), true)); }
  const shown = h('b', 'lvis', pe ? pl.rotulo(aqui) : E.visor), el = h('div', 'page elevador', h('div', 'lpanel', h('header', '', h('div', '', h('small', '', E.casa ? (E.casa.p.uso === 'hotel' ? 'Hotel ' : E.casa.p.uso === 'lar' ? 'Edifício ' : '') + E.casa.nome : ''), h('h2', '', tr(pe ? T('Escada até qual andar?', 'Stairs to which floor?', '¿Escalera hasta qué piso?') : nv ? T('Para qual convés?', 'Which deck?', '¿A qué cubierta?') : T('Para qual andar?', 'Which floor?', '¿A qué piso?')))), shown), grid, h('div', 'btns', button(tr(nv ? T('Ficar neste convés', 'Stay on this deck', 'Quedarse en esta cubierta') : T('Ficar neste andar', 'Stay on this floor', 'Quedarse en este piso')), () => H.pages.back(), 'btn')))); let buf = '', bt = 0; at.get(aqui === 0 ? pl.topo : 0)?.setAttribute('data-first', '');
  return { id: 'elevador', el, live: true, tick: (dt) => { if ((bt -= dt) < 0) buf = ''; if (pe) { if (!E.casa || !E.escuro) H.pages.pop(); return; } shown.textContent = E.visor; if (!E.cabine) H.pages.pop(); }, key: (c) => { const d = /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1]; if (!d) { if (c === 'KeyT') { at.get(0)?.focus(); return true; } return false; } buf = (buf + d).slice(-2); bt = 1.1; const u = nv ? 1 : 0; let k = Number(buf) - u; if (!at.has(k)) { buf = d; k = Number(d) - u; } at.get(k)?.focus(); return true; }, closed: () => { P.locked = false; } };
}

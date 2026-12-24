// The telephone while somebody is talking to ELEN: what was said, the place in the queue, the protocol and the dial. The call itself lives in game/apagao.ts and goes on when this page is closed.
import { tr, type Txt } from '../core/i18n.ts';
import { CAST } from '../story/cast.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const KEYS = '123456789*0#';
export function callPage(H: Hud): Page {
  const g = H.g, E = g.apagao, time = h('span', 'tempo', '00:00'), said = h('div', 'ditos'), num = h('div', 'prot'), fila = h('div', 'filan'), dial = h('div', 'teclado'), at = new Map<string, HTMLElement>(); said.setAttribute('role', 'log'); let shown = -1, last = '', end = 0;
  const press = (k: string) => { E.linha?.tecla(k); const b = at.get(k); if (b) { b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); } }; for (const k of KEYS) { const b = button(k, () => press(k), 'tk'); at.set(k, b); dial.append(b); } at.get('1')!.setAttribute('data-first', '');
  const walk = button(h('span', 'liga', icon('viva'), h('span', '', tr(T('Viva-voz', 'Speaker', 'Altavoz')))), () => { H.pages.pop(); H.toast(T('Ligação no viva-voz', 'Call on speaker', 'Llamada en altavoz'), T('{celular} volta para a ligação.', '{celular} goes back to the call.', '{celular} vuelve a la llamada.'), 'raio'); }, 'btn'), off = button(h('span', 'liga', icon('desliga'), h('span', '', tr(T('Desligar', 'Hang up', 'Colgar')))), () => { E.linha?.desliga(); H.pages.pop(); }, 'btn fim');
  const el = h('div', 'page celular', h('div', 'body', h('div', 'bar', time, h('span', '', '0800 SEM LUZ')), h('div', 'scr app chamada', h('div', 'elen', icon('raio'), h('b', '', 'ELEN')), said, num, fila, dial, h('div', 'btns', walk, off)))); el.addEventListener('pointerdown', (e) => { if (e.target === el) walk.click(); });
  const line = (k: string, t: Txt | string) => { const S = CAST[k], n = h('b', '', S ? tr(S.name) : k), p = h('p', '', n, h('span', '', tr(t))); if (S) n.style.color = S.col; return p; };
  return { id: 'elen', el, live: true, first: '[data-first]', key: (c) => { const d = /^(?:Digit|Numpad)(\d)$/.exec(c)?.[1]; if (!d) { if (c === 'KeyT') { walk.click(); return true; } return false; } press(d); return true; }, back: () => { walk.click(); return false; }, tick: (dt) => {
    const L = E.linha; if (!L) { if ((end += dt) > 1.3) H.pages.pop(); else fila.textContent = tr(T('Ligação encerrada', 'Call ended', 'Llamada terminada')); return; } const s = Math.floor(L.dur); time.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    if (L.hist.length !== shown) { shown = L.hist.length; said.replaceChildren(...L.hist.slice(-5).filter((e) => e.l !== '' && typeof e.l !== 'string').map((e) => line(e.k, e.l))); said.scrollTop = 1e5; }
    const p = L.n ? L.n.slice(0, L.lido).padEnd(L.n.length, '·').replace(/^(.{4})(.{3})(.+)$/, '$1 $2 $3') : '', f = L.st === 'chama' ? tr(T('Chamando…', 'Ringing…', 'Llamando…')) : L.st === 'fila' ? tr(T('Você é o número {n} da fila', 'You are number {n} in the queue', 'Usted es el número {n} de la fila'), { n: L.lugar }) : ''; if (p + f === last) return; last = p + f; num.replaceChildren(...(p ? [h('small', '', tr(T('Protocolo', 'Protocol', 'Protocolo'))), h('b', '', p)] : [])); fila.textContent = f; el.classList.toggle('disca', L.st === 'menu' || L.st === 'ola');
  } };
}

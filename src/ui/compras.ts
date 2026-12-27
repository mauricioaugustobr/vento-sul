// The shopping app of the telephone: the two shops, their shelves, and where every order has got to. The money is the money of the game.
import { money, tr, type Txt } from '../core/i18n.ts';
import { BALCAO, SETORES, nomeCompra } from '../game/compras.ts';
import type { Loja } from '../game/entregas.ts';
import './compras.css';
import { button, h } from './dom.ts';
import type { Hud } from './hud.ts';
import { itemList } from './shop.ts';

export const COMPRAS: Txt = ['Compras', 'Shopping', 'Compras'];
/** Where one was the last time. */
const volta = { loja: 'liso' as Loja, aba: 0 };
export function comprasPanel(H: Hud): HTMLElement {
  const g = H.g, C = g.dir!.compras, el = h('div', 'cp'), LS: Loja[] = ['liso', 'xepee'];
  const pinta = (foco = '') => {
    const L = volta.loja, S = C.loja(L), saldo = h('b', '', money(g.player.money)), ped = h('div', 'cp-ped');
    const pedidos = () => { ped.replaceChildren(...C.lista.map((p) => h('div', 'cp-p ' + p.loja, h('b', '', `${BALCAO[p.loja].nome} ${p.n}`), h('span', '', p.itens.map((c) => tr(nomeCompra(c))).join(', ')), h('small', '', tr(C.estado(p)))))); }; pedidos();
    const lojas = h('div', 'cp-lojas', ...LS.map((k) => { const b = button(h('b', '', BALCAO[k].nome), () => { if (volta.loja === k) return; volta.loja = k; g.audio?.ui('passa'); pinta('.cp-lj.on'); }, 'cp-lj ' + k + (k === L ? ' on' : '')); b.append(h('small', '', tr(BALCAO[k].frase))); b.setAttribute('aria-pressed', String(k === L)); return b; }));
    const lista = itemList(H, S, () => { saldo.textContent = money(g.player.money); pedidos(); }, () => H.pages.clear(), () => volta.aba), vazia = () => { if (!lista.childElementCount) lista.append(h('p', 'dim', tr(['Você ainda não tem arma que use munição.', 'You don’t own a weapon that takes ammunition yet.', 'Todavía no tienes un arma que use munición.']))); };
    const abas = h('div', 'cp-abas', ...SETORES.map((t, i) => button(tr(t), () => { volta.aba = i; g.audio?.ui('passa'); [...abas.children].forEach((b, k) => b.classList.toggle('on', k === i)); lista.dispatchEvent(new Event('aba')); vazia(); }, 'cp-aba' + (i === volta.aba ? ' on' : '')))); vazia();
    el.className = 'cp ' + L; el.replaceChildren(h('div', 'cp-saldo', h('span', '', tr(['Seu dinheiro', 'Your money', 'Tu dinero'])), saldo), lojas, ped, abas, lista); if (foco && g.input.device !== 'toque') el.querySelector<HTMLElement>(foco)?.focus({ preventScroll: true });
  };
  pinta(); return el;
}

// Shop counter: the list on the left, the character or the vehicle on show in the world behind it.
import { visitas } from '../core/visitas.ts';
import { B } from '../actors/rig.ts';
import { Vector3 } from 'three';
import { money, tr, type Txt } from '../core/i18n.ts';
import { arquivo } from '../core/arquivos.ts';
import { fichaEsportiva } from './esportivos.ts';
import { ESPORTE, pay, type Item, type Shop } from '../game/shops.ts';
import { button, h, icon, rich } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Rows that come in several dyes: ← and → go through them. */
const gira = new WeakMap<Element, (d: number) => void>();
/** The items as buttons. `paid` runs after each purchase and `leave` when the shop closes by itself. */
export function itemList(H: Hud, s: Shop, paid: () => void, leave: () => void, aba: () => number = () => 0): HTMLElement {
  const g = H.g, box = h('div', 'items');
  // Another dye of the same garment: the row stays where it is, and the hero changes.
  const tinge = (it: Item, i: number, n: number) => {
    it.tinge!(n); g.audio?.ui('passa'); paint(i);
    if (g.input.device === 'toque') s.items(aba())[i]?.peek?.();
  };
  const paint = (keep = -1) => {
    const L = s.items(aba());
    if (keep < 0) box.scrollTop = 0;
    box.replaceChildren(...L.map((it, i) => {
      const b = button('', () => {
        if (it.esportivo) fichaEsportiva(H, L.filter(q => q.esportivo), it, selecionado => buy(selecionado, L.indexOf(selecionado)));
        else buy(it, i);
      }, 'item' + (it.swatch ? ' col' : ''));
      if (it.esportivo) { b.classList.add('oferta-sport'); b.dataset.modelo = it.esportivo.id; }
      if (it.swatch) { const q = h('i', 'sw'); q.style.background = it.swatch; b.append(q); }
      if (it.pic) {
        const q = h('img', 'pc') as HTMLImageElement;
        q.loading = 'lazy'; q.src = arquivo(it.pic); q.alt = ''; b.append(q);
      }
      if (it.icone) b.append(icon(it.icone, 'pi'));
      const tons = it.tons && it.tons.length > 1 ? h('span', 'tons', ...it.tons.map((t, n) => {
        const o = h('i', (n === it.tom ? 'on' : '') + (t.tem ? ' meu' : ''));
        o.style.background = t.c; o.title = tr(t.nome);
        o.addEventListener('click', (e) => { e.stopPropagation(); tinge(it, i, n); });
        return o;
      })) : null;
      b.append(
        h('span', 'in', h('span', '', tr(it.name)), it.note ? h('small', '', rich(g.input, it.note)) : null, tons),
        h('b', it.off ? 'offt' : it.price > g.player.money ? 'poor' : '',
          it.off ? tr(it.off) : it.price ? money(it.price) : tr(it.gratis ?? T('Grátis', 'Free', 'Gratis'))));
      if (it.tinge) gira.set(b, (d) => tinge(it, i, it.tom! + d));
      b.classList.toggle('off', !!it.off); b.setAttribute('aria-disabled', String(!!it.off));
      if (it.peek) { b.addEventListener('focus', () => it.peek!()); b.addEventListener('pointerenter', () => it.peek!()); }
      return b;
    }));
    if (keep >= 0) (box.children[Math.min(keep, L.length - 1)] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  const buy = (it: Item, i: number) => {
    if (it.off) { g.audio?.ui('erro'); return false; }
    if (s.kind === 'carros' || s.kind === 'marina' || s.kind === 'aereo' || s.kind === 'garagem' || s.kind === 'salao') {
      if (g.player.money < it.price) {
        g.audio?.ui('erro'); H.toast(T('Dinheiro insuficiente', 'Not enough money', 'Dinero insuficiente'), money(it.price), 'erro');
        return false;
      }
      if (it.buy() === false) return false;
    } else {
      if (!pay(g, it.price)) return false;
      it.buy();
    }
    visitas.anota('compra_no_jogo', { loja: s.kind, item: typeof it.name === 'string' ? it.name : it.name[0], preco: it.price });
    paid();
    if (it.stay === false) {
      if (it.esportivo && H.pages.top?.id === 'esportivo') H.pages.pop();
      leave();
    } else paint(i);
    return true;
  };
  paint();
  box.addEventListener('aba', () => paint());
  return box;
}
export function shopPage(H: Hud, s: Shop): Page {
  const g = H.g, P = g.player, a = P.auto, cash = h('b', 'cash2', money(P.money)); P.locked = true; const big = s.kind === 'oficina', show = big || s.kind === 'salao' || s.kind === 'roupas' || s.kind === 'armas' || s.kind === 'bar' || s.kind === 'hospital' || s.kind === 'posto'; let t = 0, aba = 0; const c = g.cam, eye = new Vector3(), was = { yaw: c.yaw, pitch: c.pitch }; const yaw0 = a ? a.v.b.yaw() : P.me.yaw;
  const list = itemList(H, s, () => { cash.textContent = money(P.money); }, () => H.pages.pop(), () => aba), tabs = s.abas ? h('div', 'abas') : null, abre = (i: number, foco = true) => { if (!s.abas || !tabs) return; aba = (i + s.abas.length) % s.abas.length; [...tabs.children].forEach((b, k) => b.classList.toggle('on', k === aba)); P.vitrine = null; list.classList.toggle('esportes', s.abas[aba] === ESPORTE); list.dispatchEvent(new Event('aba')); if (foco && g.input.device !== 'toque') (list.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true }); if (!list.childElementCount) list.append(h('p', 'dim', tr(T('Nada nesta prateleira para o que você tem na mão.', 'Nothing on this shelf for what you are holding.', 'Nada en este estante para lo que llevas en la mano.')))); };
  if (tabs) tabs.append(...s.abas!.map((a, i) => { const b = button(tr(a), () => { g.audio?.ui('passa'); abre(i); }, 'aba' + (a === ESPORTE ? ' destaque' : '') + (i ? '' : ' on')); return b; }));
  const el = h('div', 'page loja', h('div', 'counter', h('header', '', icon(s.kind === 'carros' ? 'carro' : s.kind), h('h2', '', tr(s.title)), cash), h('p', 'greet', tr(s.greet)), tabs, list, h('div', 'btns', button(tr(s.kind === 'garagem' ? T('Fechar', 'Close', 'Cerrar') : T('Sair da loja', 'Leave the shop', 'Salir de la tienda')), () => H.pages.back(), 'btn'))));
  // the view circles slowly around what is being changed, on the free side of the panel
  let baixo = 0; const aim = (dt: number) => { t += dt; if (!show || g.pipe === null) return; const olha = s.olha?.(aba);
    if (olha === 'cabelo' || olha === 'maos') {
      const mao = olha === 'maos', me = P.me, r = me.an.r;
      const foco = mao ? r.point(B.fin2L, .001, -.023, .008) : r.point(B.head, 0, .111, -.014);
      const ang = yaw0 + (mao ? .35 : 1.7 + 1.53 * Math.sin(.64 * t)), d = mao ? .13 : .68;
      const fov = mao ? 31 : 34, lado = innerWidth > 760 ? (mao ? .048 : .146) : 0;
      eye.set(foco[0] + d * Math.sin(ang), foco[1] + (mao ? .218 : .062), foco[2] + d * Math.cos(ang));
      const dx = foco[0] - lado * Math.cos(ang) - eye.x, dz = foco[2] + lado * Math.sin(ang) - eye.z;
      c.free = { p: eye.clone(), fov, roll: 0 }; c.yaw = Math.atan2(dx, dz);
      c.pitch = Math.atan2(foco[1] - eye.y, Math.hypot(dx, dz));
      return;
    }
    baixo += ((olha === 'pes' ? 1 : olha === 'pernas' ? 0.45 : 0) - baixo) * Math.min(1, dt * 5); const o = a && big ? a.v.b.p : P.me.p, d = a && big ? a.v.model.L * 0.95 + 1.6 : 3.4 - baixo * 1.5, h0 = a && big ? 1.5 : 1.35 - baixo * 0.5, y = yaw0 + (big ? 0.75 + t * 0.16 : 0.32 + Math.sin(t * 0.25) * 0.4), hit = g.phys.ray(o.x, o.y + h0, o.z, Math.sin(y), 0.05, Math.cos(y), d + 0.3), D = hit && !a ? Math.max(1.6, hit.t - 0.3) : d; const wide = innerWidth > 760; const px = o.x + Math.sin(y) * D, pz = o.z + Math.cos(y) * D, side = wide ? D * 0.3 : 0; eye.set(px, o.y + h0 + (big ? 0.5 : 0.15), pz); const tx = o.x - Math.cos(y) * -side * -1, tz = o.z + Math.sin(y) * -side * -1; const dx = tx - eye.x, dy = o.y + (big ? 0.6 : 1.02 - baixo * 0.78) - eye.y, dz = tz - eye.z; c.free = { p: eye.clone(), fov: big ? 48 : 40, roll: 0 }; c.yaw = Math.atan2(dx, dz); c.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
  return { id: 'loja', el, live: true, tick: aim, first: s.abas ? '.items button' : undefined, key: (k) => { const lado = k === 'ArrowLeft' || k === 'KeyA' ? -1 : k === 'ArrowRight' || k === 'KeyD' ? 1 : 0, foco = document.activeElement, f = foco && gira.get(foco); if (lado && f) { f(lado); return true; } if (!s.abas || (k !== 'KeyQ' && k !== 'KeyE')) return false; g.audio?.ui('passa'); abre(aba + (k === 'KeyE' ? 1 : -1)); return true; }, pad: (b) => { const foco = document.activeElement, f = foco && gira.get(foco); if ((b === 14 || b === 15) && f) { f(b === 14 ? -1 : 1); return true; } if (!s.abas || (b !== 4 && b !== 5)) return false; g.audio?.ui('passa'); abre(aba + (b === 5 ? 1 : -1)); return true; }, closed: () => { P.locked = false; c.free = null; c.yaw = was.yaw; c.pitch = was.pitch; s.leave?.(); g.dir?.store(); } };
}

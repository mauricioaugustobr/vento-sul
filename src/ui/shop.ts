// Shop counter: the list on the left, the character or the vehicle on show in the world behind it.
import { Vector3 } from 'three';
import { money, tr, type Txt } from '../core/i18n.ts';
import { sat } from '../core/math.ts';
import { pay, type Item, type Shop } from '../game/shops.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** The items as buttons. `paid` runs after each purchase and `leave` when the shop closes by itself. */
export function itemList(H: Hud, s: Shop, paid: () => void, leave: () => void): HTMLElement {
  const g = H.g, box = h('div', 'items'); const paint = (keep = -1) => { const L = s.items(); box.replaceChildren(...L.map((it, i) => { const own = s.kind === 'carros' || s.kind === 'marina' || s.kind === 'aereo', b = button('', () => buy(it, i), 'item' + (it.swatch ? ' col' : '')); if (it.swatch) { const q = h('i', 'sw'); q.style.background = it.swatch; b.append(q); } b.append(h('span', 'in', h('span', '', tr(it.name)), it.note ? h('small', '', tr(it.note)) : null), h('b', it.off ? 'offt' : it.price > g.player.money ? 'poor' : '', it.off ? tr(it.off) : it.price ? money(it.price) : tr(T('Grátis', 'Free', 'Gratis')))); b.classList.toggle('off', !!it.off); b.setAttribute('aria-disabled', String(!!it.off)); if (it.peek) { b.addEventListener('focus', () => it.peek!()); b.addEventListener('pointerenter', () => it.peek!()); } void own; return b; })); if (keep >= 0) (box.children[Math.min(keep, L.length - 1)] as HTMLElement | undefined)?.focus({ preventScroll: true }); };
  const buy = (it: Item, i: number) => { if (it.off) { g.audio?.ui('erro'); return; } if (s.kind === 'carros' || s.kind === 'marina' || s.kind === 'aereo') { if (g.player.money < it.price) { g.audio?.ui('erro'); H.toast(T('Dinheiro insuficiente', 'Not enough money', 'Dinero insuficiente'), money(it.price), 'erro'); return; } it.buy(); } else { if (!pay(g, it.price)) return; it.buy(); } paid(); if (it.stay === false) { leave(); return; } paint(g.input.device === 'toque' ? -1 : i); }; paint(); return box;
}
export function shopPage(H: Hud, s: Shop): Page {
  const g = H.g, P = g.player, a = P.auto, cash = h('b', 'cash2', money(P.money)); P.locked = true; const big = s.kind === 'oficina', show = big || s.kind === 'roupas' || s.kind === 'armas' || s.kind === 'bar' || s.kind === 'hospital' || s.kind === 'posto'; let t = 0; const c = g.cam, eye = new Vector3(), was = { yaw: c.yaw, pitch: c.pitch }; const yaw0 = a ? a.v.b.yaw() : P.me.yaw;
  const el = h('div', 'page loja', h('div', 'counter', h('header', '', icon(s.kind === 'carros' ? 'carro' : s.kind), h('h2', '', tr(s.title)), cash), h('p', 'greet', tr(s.greet)), itemList(H, s, () => { cash.textContent = money(P.money); }, () => H.pages.pop()), h('div', 'btns', button(tr(T('Sair da loja', 'Leave the shop', 'Salir de la tienda')), () => H.pages.back(), 'btn'))));
  // the view circles slowly around what is being changed, on the free side of the panel
  const aim = (dt: number) => { t += dt; if (!show || g.pipe === null) return; const k = sat(t * 1.6), o = a && big ? a.v.b.p : P.me.p, d = a && big ? a.v.model.L * 0.95 + 1.6 : 3.4, h0 = a && big ? 1.5 : 1.35, y = yaw0 + (big ? 0.75 + t * 0.16 : 0.32 + Math.sin(t * 0.25) * 0.4), hit = g.phys.ray(o.x, o.y + h0, o.z, Math.sin(y), 0.05, Math.cos(y), d + 0.3), D = hit && !a ? Math.max(1.6, hit.t - 0.3) : d; const wide = innerWidth > 760; const px = o.x + Math.sin(y) * D, pz = o.z + Math.cos(y) * D, side = wide ? D * 0.3 : 0; eye.set(px, o.y + h0 + (big ? 0.5 : 0.15), pz); const tx = o.x - Math.cos(y) * -side * -1, tz = o.z + Math.sin(y) * -side * -1; const dx = tx - eye.x, dy = o.y + (big ? 0.6 : 1.02) - eye.y, dz = tz - eye.z; c.free = { p: eye.clone(), fov: big ? 48 : 40, roll: 0 }; c.yaw = Math.atan2(dx, dz); c.pitch = Math.atan2(dy, Math.hypot(dx, dz)); void k; };
  return { id: 'loja', el, live: true, tick: aim, closed: () => { P.locked = false; c.free = null; c.yaw = was.yaw; c.pitch = was.pitch; s.leave?.(); g.dir?.store(); } };
}

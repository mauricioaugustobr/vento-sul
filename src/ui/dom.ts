// Small helpers to build the interface without a framework.
import type { Action, Input } from '../core/input.ts';
import { lang, tr, type Txt } from '../core/i18n.ts';
import { ICONS, svg } from './icons.ts';

export type Kid = Node | string | number | null | false | undefined | Kid[];
export function h(tag: string, cls = '', ...kids: Kid[]): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; add(e, kids); return e; }
export function add(e: Node, kids: Kid[]) { for (const k of kids) { if (k === null || k === undefined || k === false) continue; if (Array.isArray(k)) add(e, k); else e.appendChild(typeof k === 'object' ? k : document.createTextNode(String(k))); } }
export function icon(n: string, cls = ''): HTMLElement { const e = document.createElement('i'); e.className = 'ic ' + cls; e.innerHTML = svg(n); return e; }
/** Writes text only when it changed, so that the browser does not lay the page out again. */
export function put(e: HTMLElement, t: string) { if (e.textContent !== t) e.textContent = t; }
export function show(e: HTMLElement, on: boolean) { if (e.hidden === on) e.hidden = !on; }
export function button(label: string | Node, f: () => void, cls = ''): HTMLButtonElement { const b = h('button', cls, label) as HTMLButtonElement; b.type = 'button'; b.addEventListener('click', (e) => { e.preventDefault(); f(); }); return b; }

const MOVE: Action[] = ['frente', 'esquerda', 'tras', 'direita'];
/** The control for an action on the device in use: a key, a gamepad button or the symbol of the touch button. */
export function cap(I: Input, a: string): HTMLElement {
  if (a === 'andar' || a === 'dirigir') { if (I.device === 'toque') return h('kbd', 'tc', icon('andar')); if (I.device === 'gamepad') return h('kbd', '', 'L'); return h('kbd', '', MOVE.map((m) => I.label(m)).join(' ')); }
  if (a === 'olhar') { if (I.device === 'toque') return h('kbd', 'tc', icon('olhar')); if (I.device === 'gamepad') return h('kbd', '', 'R'); return h('kbd', '', tr(['Mouse', 'Mouse', 'Ratón'])); }
  const l = I.label(a as Action); if (l) return h('kbd', '', l); return h('kbd', 'tc', icon(ICONS[a] ? a : 'interagir'));
}
/** Text with {action} tokens turned into key caps. */
export function rich(I: Input, t: Txt | string): Node { const f = document.createDocumentFragment(), s = tr(t); let last = 0; for (const m of s.matchAll(/\{([a-z+-]+)\}/g)) { if (m.index > last) f.append(s.slice(last, m.index)); f.append(cap(I, m[1])); last = m.index + m[0].length; } f.append(s.slice(last)); return f; }
export const clock = (hours: number) => { const m = Math.floor(hours * 60) % 1440, H = Math.floor(m / 60), M = String(m % 60).padStart(2, '0'); return lang() === 'en' ? `${H % 12 || 12}:${M} ${H < 12 ? 'am' : 'pm'}` : `${String(H).padStart(2, '0')}:${M}`; };
export const span = (s: number, dec = 0) => { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (dec ? r.toFixed(dec).padStart(3 + dec, '0') : String(Math.floor(r)).padStart(2, '0')); };

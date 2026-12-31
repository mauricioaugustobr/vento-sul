// Menus, map, phone and shops are pages on a stack. This file opens and closes them and moves the focus with keys, gamepad or finger.
import type { Hud } from './hud.ts';

export interface Page { id: string; el: HTMLElement; /** the game goes on behind it */ live?: boolean; /** what "back" does; false keeps the page open */ back?: () => boolean | void; tick?: (dt: number) => void; /** raw key, true when handled */ key?: (code: string) => boolean; /** gamepad button pressed, true when handled */ pad?: (b: number) => boolean; closed?: () => void; /** leaves the pointer to the page (photo mode) */ look?: boolean; first?: string }
const PICK = 'button:not([disabled]),input:not([disabled]),select,[data-row]', DIR: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

export class Pages {
  hud: Hud; list: Page[] = []; private prev: boolean[] = []; private rep = 0; private repDir = ''; /** the title screen keeps the game itself out of reach */ title = false;
  constructor(h: Hud) { this.hud = h; h.g.input.onKey = (c) => this.key(c); if (typeof addEventListener !== 'undefined') { const off = (e: PointerEvent) => { if (e.type === 'pointerdown' || Math.abs(e.movementX) + Math.abs(e.movementY) > 2) this.nav(false); }; const signal = h.vida?.signal; addEventListener('pointermove', off, { signal }); addEventListener('pointerdown', off, { signal }); } }
  /** The ring around the focus shows from the first arrow, Tab or gamepad press until the mouse moves again. */
  private nav(on: boolean) { this.hud.ui.classList.toggle('nav', on); }
  get open() { return this.list.length > 0; }
  get top(): Page | null { return this.list[this.list.length - 1] ?? null; }
  push(p: Page) {
    const g = this.hud.g, I = g.input, was = this.top; if (was) was.el.inert = true; this.list.push(p); this.hud.ui.append(p.el); this.apply(); g.audio?.ui('abre'); requestAnimationFrame(() => { p.el.classList.add('in'); const f = (p.first ? p.el.querySelector<HTMLElement>(p.first) : null) ?? p.el.querySelector<HTMLElement>('[data-first]') ?? p.el.querySelector<HTMLElement>(PICK); if (I.device !== 'toque') f?.focus({ preventScroll: true }); }); I.clear();
  }
  private apply() { const g = this.hud.g, I = g.input, p = this.top, on = !!p; g.paused = on && !this.title && this.list.some((q) => !q.live); this.hud.ui.classList.toggle('paged', on); this.hud.ui.dataset.page = p?.id ?? ''; this.hud.visible(!on || (p!.id === 'loja')); I.wantLock = !on || !!p!.look; I.enabled = !on || !!p!.look; if (on && !p!.look) I.unlock(); else if (!I.locked) I.lock(); }
  pop(): boolean { const p = this.list.pop(); if (!p) return false; p.closed?.(); p.el.classList.add('out'); p.el.inert = true; setTimeout(() => p.el.remove(), 180); const t = this.top; if (t) { t.el.inert = false; const f = t.el.querySelector<HTMLElement>('.was') ?? t.el.querySelector<HTMLElement>('[data-first]') ?? t.el.querySelector<HTMLElement>(PICK); if (this.hud.g.input.device !== 'toque') f?.focus({ preventScroll: true }); } this.apply(); this.hud.g.input.clear(); return true; }
  shut(id: string) { while (this.list.some((p) => p.id === id)) { const t = this.top!.id; this.pop(); if (t === id) return; } }
  /** Back to the game, which takes the mouse; also when no page was open, as at the end of a trip, where the title screen never showed. */
  /** Tear down menu-specific listeners without reacquiring pointer lock. */
  encerrar() {
    for (const p of this.list.splice(0).reverse()) { p.closed?.(); p.el.remove(); }
  }
  clear() { if (!this.open) this.apply(); while (this.open) this.pop(); }
  back() { const p = this.top; if (!p) return; if (p.back && p.back() === false) return; if (this.top === p) { this.hud.g.audio?.ui('volta'); this.pop(); } }
  /** Marks where the focus was, so that closing a page comes back to it. */
  remember() { const p = this.top; if (!p) return; p.el.querySelectorAll('.was').forEach((e) => e.classList.remove('was')); (document.activeElement as HTMLElement | null)?.classList.add('was'); }

  private key(c: string): boolean {
    const p = this.top; if (!p) return false; this.hud.g.input.device = 'teclado'; if (c === 'Tab') this.nav(true); if (p.key?.(c)) return true; if (p.look) { if (c === 'Escape' || c === 'KeyO') { this.back(); return true; } return false; } if (c === 'Escape' || c === 'Backspace') { this.back(); return true; } if (c === 'KeyP' && p.id === 'pausa') { this.back(); return true; } if ((c === 'KeyM' && p.id === 'mapa') || (c === 'KeyT' && p.id === 'celular')) { this.pop(); return true; }
    if (DIR[c]) { this.go(...DIR[c]); return true; } if (c === 'Enter' || c === 'Space' || c === 'KeyE' || c === 'NumpadEnter') { this.press(); return true; } return c !== 'Tab' && !c.startsWith('F');
  }
  press() { const e = document.activeElement as HTMLElement | null; if (e && this.top?.el.contains(e)) { if (e.tagName === 'INPUT' && (e as HTMLInputElement).type === 'range') return; e.click(); } else this.go(0, 1); }
  /** Moves the focus to the closest control in a direction. */
  go(dx: number, dy: number) {
    const p = this.top; if (!p) return; this.nav(true); const cur = document.activeElement as HTMLElement | null, inside = cur && p.el.contains(cur) ? cur : null; if (inside && dx && (inside.dataset.row !== undefined || inside.tagName === 'INPUT')) { const i = inside as HTMLInputElement; if (inside.tagName === 'INPUT' && i.type === 'range') { const st = Number(i.step) || 1; i.value = String(Number(i.value) + dx * st * (Number(i.dataset.jump) || 1)); i.dispatchEvent(new Event('input', { bubbles: true })); return; } if (inside.dataset.row !== undefined) { inside.dispatchEvent(new CustomEvent('lado', { detail: dx })); return; } }
    const all = [...p.el.querySelectorAll<HTMLElement>(PICK)].filter((e) => e.offsetParent !== null && !e.closest('[inert]') && e.tabIndex >= 0); if (!all.length) return; if (!inside) { all[0].focus(); return; } const a = inside.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best: HTMLElement | null = null, bd = 1e9;
    for (const e of all) { if (e === inside) continue; const b = e.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2; const f = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom; if (f < -Math.min(dx ? a.width : a.height, dx ? b.width : b.height) * 0.45 || (dx ? (bx - ax) * dx : (by - ay) * dy) < 2) continue; const side = dx ? Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom)) + Math.abs(by - ay) * 0.35 : Math.max(0, Math.max(a.left - b.right, b.left - a.right)) * 2 + Math.abs(bx - ax) * 0.12, d = Math.max(0, f) + side * 1.6; if (d < bd) { bd = d; best = e; } }
    if (!best && dy) best = dy > 0 ? all[0] : all[all.length - 1]; if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); this.hud.g.audio?.ui('passa'); }
  }
  /** Runs every frame, also while the game is paused. */
  tick(dt: number) {
    const p = this.top, g = navigator.getGamepads ? [...navigator.getGamepads()].find((q) => q && q.connected && q.mapping === 'standard') : null;
    if (g) {
      const B = g.buttons.map((b) => b.pressed), was = this.prev; this.prev = B;
      if (p && was.length) {
        const I = this.hud.g.input;
        for (let i = 0; i < B.length; i++) if (B[i] && !was[i]) {
          I.device = 'gamepad'; I.consumePad(i);
          if (this.top !== p || p.pad?.(i)) continue;
          if (p.look) { if (i === 1) this.back(); continue; }
          if (i === 0) this.press(); else if (i === 1 || (i === 9 && !this.title)) this.back();
        }
        if (!p.look && this.top === p) {
          const x = g.axes[0], y = g.axes[1], d = B[12] || y < -0.6 ? 'KeyW' : B[13] || y > 0.6 ? 'KeyS' : B[14] || x < -0.6 ? 'KeyA' : B[15] || x > 0.6 ? 'KeyD' : '';
          if (d !== this.repDir) { this.repDir = d; this.rep = 0; }
          if (d && (this.rep -= dt) <= 0) { this.rep = this.rep < -0.5 ? 0.1 : 0.17; this.go(...DIR[d]); }
        }
      }
    }
    if (this.top === p) p?.tick?.(dt);
  }
}

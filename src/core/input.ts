// Keyboard, mouse, gamepad and touch turned into named actions, so that the game never asks which device is in use.
import { tr } from './i18n.ts';
import { clamp } from './math.ts';
import type { Settings } from './settings.ts';

export type Action = 'frente' | 'tras' | 'esquerda' | 'direita' | 'correr' | 'pular' | 'abaixar' | 'interagir' | 'veiculo' | 'atacar' | 'mirar' | 'recarregar' | 'arma+' | 'arma-' | 'arma1' | 'arma2' | 'arma3' | 'arma4' | 'arma5' | 'arma6' | 'arma7' | 'arma8' | 'ultima' | 'municao' | 'roda' | 'celular' | 'mapa' | 'pausa' | 'camera' | 'enquadrar' | 'atras' | 'buzina' | 'farol' | 'radio' | 'freio' | 'subir' | 'descer' | 'narizcima' | 'narizbaixo' | 'lemeesq' | 'lemedir' | 'foto' | 'pularcena' | 'tremflaps' | 'trocar' | 'chamar';
export const KEYS: Record<Action, string[]> = {
  frente: ['KeyW'], tras: ['KeyS'], esquerda: ['KeyA'], direita: ['KeyD'], correr: ['ShiftLeft', 'ShiftRight'], pular: ['Space'], abaixar: ['KeyC', 'ControlLeft'], interagir: ['KeyE', 'Enter'], veiculo: ['KeyF'], atacar: ['Mouse0'], mirar: ['Mouse2'], recarregar: ['KeyR'], 'arma+': ['WheelDown'], 'arma-': ['WheelUp'], arma1: ['Digit1'], arma2: ['Digit2'], arma3: ['Digit3'], arma4: ['Digit4'], arma5: ['Digit5'], arma6: ['Digit6'], arma7: ['Digit7'], arma8: ['Digit8'], ultima: ['KeyQ'], municao: ['KeyG'], roda: ['Tab'], celular: ['KeyT'], mapa: ['KeyM'], pausa: ['Escape', 'KeyP'], camera: ['KeyV'], enquadrar: ['KeyN'], atras: ['KeyB', 'Mouse1'], buzina: ['KeyH'], farol: ['KeyL'], radio: ['KeyR'], freio: ['Space'], subir: ['Space'], descer: ['ControlLeft', 'KeyC'], narizcima: ['ArrowDown'], narizbaixo: ['ArrowUp'], lemeesq: ['KeyQ'], lemedir: ['KeyE'], foto: ['KeyO'], pularcena: ['Space', 'Enter', 'Mouse0'], tremflaps: ['KeyG'], trocar: ['KeyX'], chamar: ['KeyZ'],
};
/** Arrow keys double as movement unless flying. */
const ALT: Partial<Record<Action, string>> = { frente: 'ArrowUp', tras: 'ArrowDown', esquerda: 'ArrowLeft', direita: 'ArrowRight' };
/** Standard gamepad buttons. */
const PAD: Partial<Record<Action, number>> = { pular: 0, freio: 0, subir: 5, descer: 4, abaixar: 10, interagir: 2, veiculo: 3, recarregar: 1, atacar: 7, mirar: 6, 'arma+': 5, 'arma-': 4, celular: 12, mapa: 8, pausa: 9, camera: 13, atras: 11, buzina: 10, farol: 14, radio: 15, correr: 1, lemeesq: 4, lemedir: 5, pularcena: 0, tremflaps: 14, roda: 15 };

export interface Touch { gas?:number; re?:number; mx: number; my: number; on: boolean; down: Set<string> }
export class Input {
  s: Settings; el: HTMLElement; private down = new Set<string>(); private hit = new Set<string>(); private up = new Set<string>(); dx = 0; dy = 0; private pad: Gamepad | null = null; private padPrev: boolean[] = []; private padHit = new Set<number>(); locked = false; device: 'teclado' | 'gamepad' | 'toque' = 'teclado'; touch: Touch = { mx: 0, my: 0, on: false, down: new Set() }; private tHit = new Set<string>(); enabled = true; onKey: ((code: string) => boolean) | null = null; wantLock = false; onLock: ((on: boolean) => void) | null = null; /** set by the vehicle code: arrows then steer the nose instead of moving */ flying = false; lastMove = 0; /** points the mouse has gone while the pointer was not kept in the game */ solto = 0;
  constructor(el: HTMLElement, s: Settings) {
    this.el = el; this.s = s; if (typeof document === 'undefined') return;
    addEventListener('keydown', (e) => {
      const t = e.target as HTMLInputElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) {
        // Keep native slider navigation while still forwarding photo and menu shortcuts.
        if (t.type === 'range' && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'KeyO') && this.onKey?.(e.code)) e.preventDefault();
        return;
      }
      if (this.onKey?.(e.code)) { e.preventDefault(); return; }
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote'].includes(e.code) || (e.ctrlKey && this.locked)) e.preventDefault(); this.device = 'teclado'; if (!e.repeat) this.press(e.code);
    });
    // Pedals belong to the persistent input, even while the HUD is rebuilt.
    const soltar=(e:PointerEvent)=>{
      if(this.touch.gas===e.pointerId)this.touch.gas=undefined;
      if(this.touch.re===e.pointerId)this.touch.re=undefined;
    };
    addEventListener('pointerup',soltar,true);
    addEventListener('pointercancel',soltar,true);
    addEventListener('keyup', (e) => this.lift(e.code)); addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
    // Chromium may follow a tap with compatibility mouse events. They
    // must neither hide the touch HUD nor pull a trigger on screen.
    const fromTouch = (e: MouseEvent) =>
      (e as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } | null }).sourceCapabilities?.firesTouchEvents;
    el.addEventListener('mousedown', (e) => {
      if (fromTouch(e)) return;
      if (this.wantLock && !this.locked && !this.touch.on) { this.lock(); return; }
      this.device = 'teclado';
      this.press('Mouse' + e.button);
    });
    addEventListener('mouseup', (e) => { if (!fromTouch(e)) this.lift('Mouse' + e.button); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    /* a browser may refuse to keep the pointer, right after Esc for one: the view follows the mouse all the same */ addEventListener('mousemove', (e) => { if (!this.locked && (!this.wantLock || this.touch.on)) return; const m = 260, x = clamp(e.movementX, -m, m), y = clamp(e.movementY, -m, m); this.dx += x; this.dy += y; if (!this.locked) this.solto += Math.abs(x) + Math.abs(y); this.lastMove = performance.now(); }); el.addEventListener('wheel', (e) => { if (!this.enabled) return; this.hit.add(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; if (this.locked) this.solto = 0; else this.clear(); this.onLock?.(this.locked); }); document.addEventListener('pointerlockerror', () => { this.locked = false; });
  }
  lock() { if (this.touch.on) return; try { const r = this.el.requestPointerLock?.() as unknown as Promise<void> | undefined; r?.catch?.(() => { /* the browser asks for a pause between requests */ }); } catch { /* not available */ } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  private press(c: string) { if (!this.down.has(c)) this.hit.add(c); this.down.add(c); } private lift(c: string) { if (this.down.delete(c)) this.up.add(c); }
  clear() { this.down.clear(); this.touch.gas=this.touch.re=undefined; this.touch.down.clear(); this.touch.mx = this.touch.my = 0; }
  /** Touch buttons and tests use the action name directly. */
  tap(a: string, on: boolean) { if (on) { this.device = 'toque'; if (!this.touch.down.has(a)) this.tHit.add(a); this.touch.down.add(a); } else this.touch.down.delete(a); }
  keysOf(a: Action): string[] { const k = this.s.keys[a] ?? KEYS[a], alt = ALT[a]; return alt && !this.flying ? [...k, alt] : k; }

  held(a: Action, includePad = true): boolean { if (!this.enabled) return false; for (const k of this.keysOf(a)) if (this.down.has(k)) return true; if (this.touch.down.has(a)) return true; const b = PAD[a]; return includePad && b !== undefined && !!this.pad?.buttons[b]?.pressed; }
  hits(a: Action): boolean { if (!this.enabled) return false; for (const k of this.keysOf(a)) if (this.hit.has(k)) return true; if (this.tHit.has(a)) return true; const b = PAD[a]; return b !== undefined && this.padHit.has(b); }
  /** Analogue value of a trigger-like action. */
  value(a: Action): number { if (!this.enabled) return 0; for (const k of this.keysOf(a)) if (this.down.has(k)) return 1; if (this.touch.down.has(a)) return 1; const b = PAD[a]; return b !== undefined ? this.pad?.buttons[b]?.value ?? 0 : 0; }
  private stick(i: number): number { const v = this.pad?.axes[i] ?? 0, d = 0.14; return Math.abs(v) < d ? 0 : Math.sign(v) * ((Math.abs(v) - d) / (1 - d)); }
  /** Movement: x to the right, y forwards, length up to 1. */
  move(): { x: number; y: number } { if (!this.enabled) return { x: 0, y: 0 }; const k = (a: Action) => (this.keysOf(a).some((c) => this.down.has(c)) ? 1 : 0); let x = k('direita') - k('esquerda') + this.stick(0) + this.touch.mx, y = k('frente') - k('tras') - this.stick(1) + this.touch.my; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return { x, y }; }
  /** Raw axes without normalising: used while driving. */
  axes(): { x: number; y: number } { if (!this.enabled) return { x: 0, y: 0 }; const k = (a: Action) => (this.keysOf(a).some((c) => this.down.has(c)) ? 1 : 0); return { x: clamp(k('direita') - k('esquerda') + this.stick(0) + this.touch.mx, -1, 1), y: clamp(k('frente') - k('tras') + (this.pad ? (this.pad.buttons[7]?.value ?? 0) - (this.pad.buttons[6]?.value ?? 0) : 0) + this.touch.my, -1, 1) }; }
  padStick(): { x: number; y: number } { return { x: this.stick(0), y: this.stick(1) }; }
  /** Camera movement since the last frame, in radians. */
  look(dt: number): { x: number; y: number } { if (!this.enabled) { this.dx = this.dy = 0; return { x: 0, y: 0 }; } const s = 0.0022 * this.s.sens, px = this.stick(2), py = this.stick(3), p = 2.9 * this.s.padSens * dt, curve = (v: number) => v * Math.abs(v) * 0.75 + v * 0.25; const o = { x: this.dx * s + curve(px) * p, y: (this.dy * s + curve(py) * p * 0.72) * (this.s.invertY ? -1 : 1) }; this.dx = this.dy = 0; return o; }

  /** Pages reads the pad before poll(). Keep a menu press from also triggering gameplay. */
  consumePad(i: number) { this.padPrev[i] = true; this.padHit.delete(i); }
  /** Call at the start of each frame. */
  poll() {
    const g = typeof navigator !== 'undefined' && navigator.getGamepads ? [...navigator.getGamepads()].find((p) => p && p.connected && p.mapping === 'standard') ?? null : null; this.pad = g; this.padHit.clear(); if (g) { g.buttons.forEach((b, i) => { if (b.pressed && !this.padPrev[i]) { this.padHit.add(i); this.device = 'gamepad'; } this.padPrev[i] = b.pressed; }); if (Math.hypot(g.axes[0], g.axes[1], g.axes[2], g.axes[3]) > 0.5) this.device = 'gamepad'; }
  }
  /** Call at the end of each frame. */
  end() { this.hit.clear(); this.up.clear(); this.tHit.clear(); }
  rumble(strong: number, weak: number, ms: number) { const a = (this.pad as unknown as { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } } | null)?.vibrationActuator; a?.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong, 0, 1), weakMagnitude: clamp(weak, 0, 1) }).catch(() => { /* unsupported pad */ }); if (this.device === 'toque' && strong > 0.5) navigator.vibrate?.(Math.min(80, ms)); }
  /** Short label of the control bound to an action on the device in use. */
  label(a: Action): string {
    if (this.device === 'gamepad') { const b = PAD[a]; return b === undefined ? '' : (['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '⧉', '☰', 'L3', 'R3', '▲', '▼', '◀', '▶'][b] ?? ''); } if (this.device === 'toque') return ''; return keyName(this.keysOf(a)[0]);
  }
}
export function keyName(c: string): string { const m: Record<string, string> = { Space: tr(['Espaço', 'Space', 'Espacio']), ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', Escape: 'Esc', Tab: 'Tab', Enter: 'Enter', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse0: tr(['Clique', 'Click', 'Clic']), Mouse1: tr(['Botão do meio', 'Middle button', 'Botón central']), Mouse2: tr(['Botão direito', 'Right button', 'Botón derecho']), WheelUp: tr(['Rolar', 'Scroll', 'Rueda']) + ' ↑', WheelDown: tr(['Rolar', 'Scroll', 'Rueda']) + ' ↓' }; return m[c] ?? c.replace(/^Key|^Digit/, ''); }

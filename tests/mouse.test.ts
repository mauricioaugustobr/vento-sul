// The mouse turns the view for whoever is playing, however the city was entered: from the title, at the end of a trip, back from a menu.
import { beforeEach, describe, expect, it } from 'vitest';
import type { Input as Entrada } from '../src/core/input.ts';
import type { Settings } from '../src/core/settings.ts';
import type { Hud } from '../src/ui/hud.ts';
import type { Page, Pages as Paginas } from '../src/ui/pages.ts';

/** As much of a browser as the mouse needs: it grants the pointer, or keeps it to itself. */
let janela: EventTarget, doc: EventTarget & { pointerLockElement: unknown; hidden: boolean; exitPointerLock(): void }, tela: EventTarget & { requestPointerLock(): Promise<void> }, concede = true, pedidos = 0, I: Entrada, P: Paginas;
const manda = (onde: EventTarget, tipo: string, o: object = {}) => { const e = new Event(tipo, { cancelable: true }); for (const [k, v] of Object.entries({ target: tela, ...o })) Object.defineProperty(e, k, { value: v }); onde.dispatchEvent(e); }, move = (x: number, y = 0, alvo: EventTarget = tela) => manda(janela, 'mousemove', { movementX: x, movementY: y, target: alvo }), clica = () => { manda(tela, 'mousedown', { button: 0 }); manda(janela, 'mouseup', { button: 0 }); };
const pagina = (): Page => ({ id: 'pausa', el: { inert: false, classList: { add() { /* */ } }, querySelector: () => null, remove() { /* */ } } as unknown as HTMLElement });
beforeEach(async () => {
  janela = new EventTarget(); concede = true; pedidos = 0; doc = Object.assign(new EventTarget(), { pointerLockElement: null as unknown, hidden: false, exitPointerLock() { doc.pointerLockElement = null; manda(doc, 'pointerlockchange'); } });
  tela = Object.assign(new EventTarget(), { requestPointerLock: () => { pedidos++; if (!concede) return Promise.reject(new Error('NotAllowedError')); doc.pointerLockElement = tela; manda(doc, 'pointerlockchange'); return Promise.resolve(); } });
  Object.assign(globalThis, { document: doc, addEventListener: janela.addEventListener.bind(janela), requestAnimationFrame: () => 0 });
  const { Input } = await import('../src/core/input.ts'), { Pages } = await import('../src/ui/pages.ts'); I = new Input(tela as unknown as HTMLElement, { sens: 1, padSens: 1, invertY: false, keys: {} } as unknown as Settings);
  P = new Pages({ g: { input: I, paused: false, audio: null }, ui: { classList: { toggle() { /* */ } }, dataset: {}, append() { /* */ } }, visible() { /* */ } } as unknown as Hud);
});
const gira = () => I.look(1 / 60).x;

describe('mouse', () => {
  it('quem chega de viagem recebe o mouse, sem nunca ter visto a tela de título', () => { P.clear(); expect(I.wantLock, 'o jogo quer o mouse').toBe(true); expect(I.locked, 'o botão de desembarcar já prende o ponteiro').toBe(true); expect(pedidos).toBe(1); move(100); expect(gira()).toBeCloseTo(0.22); });
  it('se o navegador negar na chegada, o primeiro clique na tela prende o ponteiro', () => { concede = false; P.clear(); expect(I.locked).toBe(false); concede = true; clica(); expect(I.locked).toBe(true); move(-100); expect(gira()).toBeCloseTo(-0.22); });
  it('enquanto o navegador não prende o ponteiro, a câmera segue o mouse assim mesmo, e o jogo sabe que ele está solto', () => { concede = false; P.clear(); move(100); expect(gira()).toBeCloseTo(0.22); expect(I.solto).toBe(100); move(-40, 30); expect(gira()).toBeCloseTo(-0.088); expect(I.solto).toBe(170); concede = true; clica(); expect(I.solto, 'preso, acabou').toBe(0); });
  it('no celular, os cliques de mentira que o toque gera não giram a câmera', () => { concede = false; P.clear(); I.touch.on = true; move(400); expect(gira()).toBe(0); });
  it('com um menu aberto, o mouse é do menu; ao fechar, volta para o jogo', () => { P.clear(); P.push(pagina()); expect(I.locked).toBe(false); move(300); expect(gira()).toBe(0); clica(); expect(I.locked, 'clicar no menu não prende').toBe(false); P.clear(); expect(I.locked).toBe(true); expect(pedidos, 'um pedido por vez').toBe(2); move(100); expect(gira()).toBeCloseTo(0.22); });
});

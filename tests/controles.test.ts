import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { VISTAS } from '../src/core/settings.ts';
import type { Game } from '../src/game/game.ts';
import type { Hud } from '../src/ui/hud.ts';
import { Touch } from '../src/ui/touch.ts';
import { level, newGame } from './headless.ts';

let g: Game, x: number, y: number, z: number;
beforeAll(async () => {
  g = await newGame();
  [x, y, z] = level(g);
  g.spawnPlayer('teo', x, y + 0.1, z, 0);
}, 90000);

afterEach(() => {
  vi.unstubAllGlobals();
  const a = g.player.auto;
  g.player.revive(x, y + 0.1, z, 0);
  if (a) g.scrap(a);
  g.input.clear(); g.input.end(); g.input.poll(); g.input.device = 'teclado';
});

function senta(id: string) {
  const a = g.auto(id, x, y + 1, z, 0);
  g.player.sitIn(a);
  return a.v;
}

// Keep the vehicle still while testing what each frame sends to the physics engine.
function frame() {
  g.input.poll(); g.player.think(1 / 60); g.input.end();
}

it('perde fôlego dentro do carro alagado, sofre dano e volta a respirar ao sair', () => {
  const v = senta('marujo'), p = g.player;
  v.flood = v.under = 1;
  for (let i = 0; i < 600; i++) frame();
  expect(p.breath).toBeCloseTo(0.4); expect(p.me.hp).toBe(p.me.max);
  for (let i = 0; i < 480; i++) frame();
  expect(p.breath).toBe(0); expect(p.me.hp).toBeLessThan(p.me.max);
  const a = p.auto!;
  p.warp(x, y + 0.1, z, 0); g.scrap(a);
  for (let i = 0; i < 60; i++) frame();
  expect(p.breath).toBeCloseTo(0.4);
});

it('não desconta fôlego no barco', () => {
  const v = senta('arraia');
  v.flood = 1;
  frame();
  expect(g.player.breath).toBe(1);
});

it('RB e LB mudam apenas a altitude no helicóptero e continuam acionando o leme no avião', () => {
  const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 }));
  vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, mapping: 'standard', buttons, axes: [0, 0, 0, 0] }] });
  for (const id of ['beijaflor', 'andorinha']) {
    const { ctl } = senta(id);
    for (const b of [4, 5]) {
      buttons[b].pressed = true; frame();
      expect(ctl.lift).toBe(id === 'beijaflor' ? (b === 4 ? -1 : 1) : 0);
      expect(ctl.yaw).toBe(id === 'andorinha' ? (b === 4 ? 1 : -1) : 0);
      expect(Math.abs(ctl.roll)).toBe(0);
      buttons[b].pressed = false; frame();
    }
    const a = g.player.auto!;
    g.player.leave(true); g.scrap(a);
  }
});

it.each(['beijaflor', 'andorinha'])('os dois botões laterais de toque funcionam no %s', (id) => {
  const { ctl } = senta(id);
  for (const k of ['lemeesq', 'lemedir']) {
    g.input.tap(k, true); frame();
    expect(id === 'beijaflor' ? ctl.roll : ctl.yaw).toBe(k === 'lemeesq' ? 1 : -1);
    g.input.tap(k, false); frame();
    expect(id === 'beijaflor' ? ctl.roll : ctl.yaw).toBe(0);
  }
});

it('a tecla V passa pelas oito câmeras também no veículo', () => {
  senta('marujo'); g.set.camera = 'livre';
  for (const view of [...VISTAS.slice(1), VISTAS[0]]) {
    g.input['press']('KeyV'); frame(); g.input['lift']('KeyV');
    expect(g.set.camera).toBe(view.id);
  }
});

it.each([true, false])('um toque liga a mira, outro desliga, com alternar mira em %s', (toggleAim) => {
  const p = g.player, I = g.input;
  p.give('pistola'); p.pick('pistola'); g.set.toggleAim = toggleAim;
  const createElement = () => Object.assign(new EventTarget(), {
    classList: { toggle() {} }, style: { setProperty() {} }, setAttribute() {}, getAttribute() {},
    append() {}, appendChild() {}, replaceChildren() {}, setPointerCapture() {},
  });
  vi.stubGlobal('document', { createElement });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('addEventListener', () => {});
  I.el = createElement() as unknown as HTMLElement;
  const touch = new Touch({ g, ui: createElement() } as unknown as Hud);
  touch.refresh(); touch.update();
  const button = touch['b'].get('mirar')!;
  for (const aiming of [true, false, true]) {
    button.dispatchEvent(new Event('pointerdown')); button.dispatchEvent(new Event('pointerup'));
    frame(); touch.update();
    expect(p.aiming).toBe(aiming);
    expect(I.held('mirar')).toBe(aiming);
  }
  I.clear(); frame(); touch.update();
  expect(p.aiming).toBe(false);
  button.dispatchEvent(new Event('pointerdown')); frame();
  expect(p.aiming).toBe(true);
});

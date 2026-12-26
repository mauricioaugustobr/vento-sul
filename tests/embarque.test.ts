import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import type { Game } from '../src/game/game.ts';
import { Par } from '../src/game/par.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, a: Auto, x: number, y: number, z: number;
beforeAll(async () => {
  g = await newGame();
  // All scenarios reuse the same stretch of road. Keep passing cars out of it.
  g.traffic!.density = g.traffic!.parking = 0;
  [x, y, z] = level(g);
  g.spawnPlayer('nando', x + 3, y + 0.1, z, 0);
}, 90000);

afterEach(() => {
  g.input.clear();
  g.player.locked = false;
  g.player.warp(x + 3, y + 0.1, z, 0);
  g.par?.remove();
  g.scrap(a);
});

function park(id = 'marujo') {
  a = g.auto(id, x, y + 0.1, z, 0);
  g.player.warp(x + 1.65, y + 0.1, z - 0.4, 0);
  run(g, 0.6);
}

function tap() {
  g.input.tap('veiculo', true);
  g.update(1 / 30);
  g.input.tap('veiculo', false);
}

function start(out: boolean) {
  if (out) { g.player.sitIn(a); run(g, 0.3); }
  tap();
  expect(run(g, 4, () => !!g.player.me.boarding)).toBe(true);
  expect(g.player.me.boarding?.out).toBe(out);
  run(g, 0.2);
}

function free(keyboard = false) {
  const p = g.player;
  expect(p.enter === null).toBe(true);
  expect(p.auto === null).toBe(true);
  expect(p.me.auto === null).toBe(true);
  expect(p.me.boarding === null).toBe(true);
  expect(p.me.an.into).toBeNull();
  expect(p.walker.enabled).toBe(true);
  expect(a.who.includes(p.me)).toBe(false);
  if (!a.gone) expect(a.hero).toBe(false);
  const start = { ...p.walker.p };
  g.cam.yaw = Math.atan2(start.x - x, start.z - z);
  if (keyboard) g.input['press']('KeyW');
  else g.input.touch.my = 1;
  run(g, 0.8);
  if (keyboard) g.input['lift']('KeyW');
  else g.input.touch.my = 0;
  expect(Math.hypot(p.x - start.x, p.z - start.z)).toBeGreaterThan(0.5);
}

describe('Entrada e saída interrompidas', () => {
  it('cancela a aproximação e aceita entrar de novo', () => {
    park();
    tap(); expect(g.player.enter?.stage).toBe(0); tap();
    expect(g.player.enter).toBeNull();
    tap(); expect(run(g, 5, () => g.player.auto === a)).toBe(true);
    tap(); expect(run(g, 2, () => !g.player.enter)).toBe(true);
    free();
  });

  for (const id of ['marujo', 'ferrao']) {
    it('desfaz a entrada em ' + id + ' sem ocupar o banco ou prender o freio', () => {
      park(id); start(false); tap();
      expect(g.player.me.boarding?.out).toBe(true);
      run(g, 2);
      expect(a.v.ctl.hand).toBe(false);
      free();
    });
  }

  it('devolve o controle ao motorista se desistir antes de tirá-lo do banco', () => {
    park();
    const driver = g.person('zefa', x, y, z);
    const brain = { tick() {} };
    a.board(driver); a.brain = brain;
    start(false); tap(); run(g, 1);
    expect(a.driver === driver && a.brain === brain).toBe(true);
    free();
  });

  it('cancela também a entrada rápida de um ônibus', () => {
    park('circular');
    const door = a.door(0);
    g.player.warp(door.x, door.y, door.z, 0);
    run(g, 0.25);
    tap();
    expect(run(g, 2, () => g.player.enter?.stage === 1 && g.player.enter.quick)).toBe(true);
    tap(); run(g, 0.6);
    free();
  });

  it('acelera a saída sem voltar a entrar e respeita o bloqueio de uma cena', () => {
    park(); start(true);
    const B = g.player.me.boarding!;
    g.player.locked = true; tap();
    expect(B.rate).toBe(1.32);
    g.player.locked = false; tap();
    expect(B.rate).toBeGreaterThan(1.32);
    run(g, 1.1);
    free();
  });

  for (const out of [false, true]) {
    const direction = out ? 'saída' : 'entrada';
    it('volta a andar se a animação de ' + direction + ' desaparecer', () => {
      park(); start(out);
      g.player.me.boarding = null;
      run(g, 0.1); free();
    });
    it('limita o tempo de uma animação de ' + direction + ' congelada', () => {
      park(); start(out);
      g.player.me.boarding!.rate = 0;
      run(g, 3.2); free();
    });
    it('libera o personagem se o veículo desaparecer durante a ' + direction, () => {
      park(); start(out); g.scrap(a);
      run(g, 0.2); free();
    });
    it('respeita um novo assento definido pela missão durante a ' + direction, () => {
      park(); start(out);
      const p = g.player, next = g.auto('hum', x + 6, y + 0.2, z, 0);
      p.sitIn(next);
      run(g, 2.5);
      expect(p.auto === next && p.me.auto === next && next.driver === p.me).toBe(true);
      expect(a.hero).toBe(false);
      expect(p.enter).toBeNull();
      expect(p.me.boarding).toBeNull();
      expect(p.walker.enabled).toBe(false);
      g.scrap(next);
    });
  }
  it('solta o veículo anterior quando a missão reposiciona o personagem', () => {
    park(); start(false);
    g.player.warp(x + 3, y + 0.1, z);
    expect(a.v.ctl.hand).toBe(false);
    free();
  });
  it('recupera o controle ao perder o assento externamente', () => {
    park(); g.player.sitIn(a); run(g, 0.3);
    a.empty(g.player.me);
    run(g, 0.1); free();
  });
  it('desvincula o motorista mesmo se o carro já tiver liberado a vaga', () => {
    park(); g.player.sitIn(a); run(g, 0.3);
    a.who[0] = null;
    run(g, 0.1);
    expect(a.v.occupied).toBe(false);
    free();
  });
  it('mantém a saída disponível se o controle perde o veículo do passageiro', () => {
    park(); g.player.sitIn(a, 1); run(g, 0.3);
    g.player.auto = null;
    tap(); run(g, 2);
    free();
  });
  it('cancela com F e volta a andar pelo teclado após perder o foco', () => {
    park(); start(false);
    const I = g.input;
    I.clear(); I.device = 'teclado'; I['press']('KeyF');
    g.update(1 / 30);
    I['lift']('KeyF');
    expect(g.player.me.boarding?.out).toBe(true);
    run(g, 1);
    free(true);
  });
  it('sai com Y do controle mesmo mantendo o botão pressionado no ônibus', () => {
    park('circular'); g.player.sitIn(a, 1); run(g, 0.3);
    const button = { pressed: true, value: 1 };
    vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, mapping: 'standard', buttons: [, , , button], axes: [0, 0, 0, 0] }] });
    try {
      run(g, 0.6);
      expect(g.input.device).toBe('gamepad');
      free();
    } finally {
      button.pressed = false; g.input.poll(); g.input.end();
      vi.unstubAllGlobals();
    }
  });
  for (const out of [false, true]) {
    const direction = out ? 'saída' : 'entrada';
    it('libera a porta quando o controle interrompe a ' + direction, () => {
      park(); start(out);
      g.player.enter = null;
      run(g, 0.15);
      free();
    });
    it('limita a ' + direction + ' até se o relógio do clipe parar', () => {
      park(); start(out);
      g.player.me.boarding!.tick = () => {};
      run(g, 3.2);
      free();
    });
  }
  it('solta a porta se o carro capotar enquanto o jogador entra', () => {
    park(); start(false);
    a.v.b.b.setTranslation({ x, y: y + a.v.model.H + 0.1, z }, true);
    a.v.b.b.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true);
    run(g, 0.5);
    expect(a.v.b.u.y).toBeLessThan(0);
    free();
  });
  it('desfaz o embarque do casal e permite trocar de personagem outra vez', () => {
    park();
    const par = g.par = new Par(g, 'teo', x - 1.65, y + 0.1, z - 0.4, 0);
    start(false);
    expect(run(g, 1.5, () => !!par.p.boarding)).toBe(true);
    tap(); run(g, 2);
    expect(par.p.boarding).toBeNull();
    expect(par.p.auto).toBeNull();
    free();
    expect(par.swap()).toBe(true);
    expect(g.player.me.id).toBe('teo');
  });
});

import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Game } from '../src/game/game.ts';
import { VELAMES } from '../src/physics/walker.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, x: number, y: number, z: number;
beforeAll(async () => {
  g = await newGame();
  g.traffic!.density = g.traffic!.parking = 0;
  if (g.peds) g.peds.density = 0;
  [x, y, z] = level(g);
  g.spawnPlayer('teo', x, y + .05, z, 0);
}, 90000);

beforeEach(() => {
  g.input.clear();
  const P = g.player;
  P.warp(x, y + .05, z, 0);
  P.chute = false; P.busy = 0;
  run(g, .2);
});

function tecla(...codes: string[]) {
  for (const c of codes) g.input['press'](c);
  g.update(1 / 30);
  for (const c of codes) g.input['lift'](c);
}

describe('Paraquedas pelo teclado', () => {
  it('abre com Espaço mesmo sem equipamento na mochila e freia a queda', () => {
    const P = g.player, w = P.walker;
    P.warp(846, 215, -60, 0);
    run(g, 1.8);
    expect(w.mode).toBe('queda');
    expect(w.v.y).toBeLessThan(-15);
    tecla('Space');
    expect(w.mode).toBe('paraquedas');
    expect(w.chute).toBeGreaterThan(0);
    expect(P.me.an.body).toBe('paraquedas');
    run(g, 2);
    expect(w.v.y).toBeGreaterThan(-9);
    expect(P.chute).toBe(false);
  });

  it('aceita o toque no começo da queda e protege a abertura de um toque duplicado', () => {
    const P = g.player, w = P.walker;
    P.chute = true;
    P.warp(846, 215, -60, 0);
    run(g, .06);
    expect(w.mode).toBe('ar');
    tecla('Space');
    expect(w.mode).toBe('paraquedas');
    tecla('Space');
    expect(w.mode).toBe('paraquedas');
    run(g, 1.4);
    expect(w.chute).toBe(1);
    tecla('Space');
    expect(w.mode).toBe('queda');
    tecla('Space');
    expect(w.mode).toBe('paraquedas');
  });

  for (const id of ['andorinha', 'beijaflor']) it('aceita F e Espaço juntos ao saltar de ' + id, () => {
    const P = g.player, a = g.auto(id, x, y + 210, z, 0, {});
    P.sitIn(a, 0);
    try {
      run(g, .12);
      expect(P.auto).toBe(a);
      tecla('KeyF', 'Space');
      expect(P.auto).toBeNull();
      expect(P.walker.mode).toBe('paraquedas');
    } finally { g.scrap(a); }
  });

  it('aceita a abertura durante a transição da escola de salto', () => {
    const P = g.player;
    P.warp(846, 215, -60, 0);
    P.walker.mode = 'queda'; P.busy = .5;
    tecla('Space');
    expect(P.walker.mode).toBe('paraquedas');
  });

  it('mantém o pulo comum e não abre sobre o mar em um salto baixo', () => {
    const P = g.player, w = P.walker, s = g.lay.spots.cais;
    tecla('Space');
    expect(w.mode).toBe('ar');
    expect(w.v.y).toBeGreaterThan(0);
    run(g, .35);
    tecla('Space');
    expect(w.mode).toBe('ar');
    run(g, .8);
    expect(w.mode).toBe('chao');
    P.chute = true;
    P.warp(s.x, 4, s.z + 150, 0);
    run(g, .3);
    tecla('Space');
    expect(w.mode).toBe('ar');
  });

  it('não desarma a asa-delta', () => {
    const P = g.player, w = P.walker;
    P.warp(846, 215, -60, 0);
    w.mode = 'paraquedas'; w.velame = VELAMES.asa; w.firme = true; w.chute = 1;
    tecla('Space');
    expect(w.mode).toBe('paraquedas');
    expect(w.velame).toBe(VELAMES.asa);
  });
});

import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { Audio } from '../src/core/audio.ts';
import { make } from '../src/audio/make.ts';
import type { Game } from '../src/game/game.ts';
import type { Person } from '../src/actors/person.ts';

function studio() {
  const me = { id: 'teo', an: { crouch: 0 } } as Person;
  const game = { player: { me }, env: { wet: 0 }, paused: false };
  const mixer = new Audio(game as Game);
  mixer.ctx = { state: 'running' } as AudioContext;
  const clips = [{}, {}, {}, {}] as AudioBuffer[];
  const get = vi.spyOn(mixer, 'get').mockReturnValue(clips);
  const shoot = vi.fn<(b: AudioBuffer, gain: number, pan: number, rate: number, lp: number) => void>();
  Object.assign(mixer, { shoot });
  return { me, game, mixer, get, shoot };
}

it('varia a sola, limita a corrida, reduz o agachamento e preserva a posição dos pés', () => {
  const { me, mixer, shoot } = studio();
  for (const v of [1.75, 6.9, 35]) mixer.step('calcada', .16, 0, 0, v, me);
  me.an.crouch = 1;
  mixer.step('calcada', -.16, 0, 0, 1.75, me);
  const [walk, run, fast, crouch] = shoot.mock.calls;
  expect(walk[0]).not.toBe(run[0]);
  expect(run[0]).not.toBe(fast[0]);
  expect(walk[2]).toBeGreaterThan(0);
  expect(crouch[2]).toBeLessThan(0);
  expect(crouch[1]).toBeLessThan(walk[1]);
  expect(run[1]).toBeGreaterThan(walk[1]);
  expect(run[1]).toBeLessThan(walk[1] * 1.8);
  expect(fast[1]).toBe(run[1]);
});

it('separa o chão molhado, a água rasa e a braçada, com filtro durante o mergulho', () => {
  const { me, game, mixer, shoot, get } = studio();
  game.env.wet = .95;
  mixer.step('asfalto', 0, 0, 0, 2, me);
  mixer.step('agua', 0, 0, 0, 1, me);
  mixer.stroke(me, 0, 0, 0, 3, 1.42);
  mixer.stroke(me, 0, 0, 0, 3, 2.8);
  game.paused = true;
  mixer.step('areia', 0, 0, 0, 3, me);
  mixer.stroke(me, 0, 0, 0, 3, 1.42);
  expect(get.mock.calls.map(([r]) => r.name)).toEqual(['passo_asfalto', 'passo_agua', 'passo_agua', 'bracada', 'bracada']);
  expect(shoot).toHaveBeenCalledTimes(5);
  const [sole, spray, , surface, deep] = shoot.mock.calls;
  expect(spray[1]).toBeLessThan(sole[1]);
  expect(deep[4]).toBeLessThan(surface[4] / 8);
  expect(deep[1]).toBeLessThan(surface[1]);
});

it('mantém as gravações em intervalos válidos e o som de reserva disponível', () => {
  const index = JSON.parse(readFileSync('public/sons/index.json', 'utf8'));
  const pack = readFileSync('public/sons/movimento.bin');
  let next = 0;
  for (const n of ['bracada', ...['agua','calcada','concreto','asfalto','areia','grama','terra','madeira','metal'].map(x => 'passo_' + x)]) {
    const [name, variants] = index[n];
    expect(name).toBe('movimento');
    expect(variants.length).toBeGreaterThanOrEqual(5);
    for (const [offset, bytes] of variants) {
      expect(offset).toBe(next);
      expect(bytes).toBeGreaterThan(500);
      next += bytes;
    }
    const sounds = make({ id: 0, name: n, kind: 'sfx' }).out;
    expect(sounds.length).toBeGreaterThan(1);
    for (const sound of sounds) expect(sound.every(Number.isFinite) && sound.some(v => v > .05)).toBe(true);
  }
  expect(next).toBe(pack.length);
});

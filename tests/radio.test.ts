import { afterEach, expect, it, vi } from 'vitest';
import { STATIONS } from '../src/audio/stations.ts';
import { Audio } from '../src/core/audio.ts';
import type { Game } from '../src/game/game.ts';

afterEach(() => vi.unstubAllGlobals());

function storage(station: string | null = null) {
  const memory = {
    getItem: (k: string) => k === 'vento-sul.radio' ? station : null,
    setItem: vi.fn((k: string, v: string) => { if (k === 'vento-sul.radio') station = v; }),
  };
  vi.stubGlobal('localStorage', memory);
  return memory;
}

it('o celular conserva cada emissora e a opção de desligar entre sessões', () => {
  const memory = storage(), audio = new Audio({} as Game);
  expect(audio.station).toBe(0);
  for (const i of [...STATIONS.keys(), -1, 0]) {
    audio.selectStation(i);
    expect(new Audio({} as Game).station).toBe(i);
  }
  expect(memory.setItem).toHaveBeenCalledTimes(STATIONS.length + 1);
});

it('um número inválido no perfil ou no seletor não deixa a rádio sem emissora', () => {
  for (const n of [-2, 1.5, NaN, STATIONS.length]) {
    const memory = storage(String(n)), audio = new Audio({} as Game);
    expect(audio.station).toBe(0);
    audio.selectStation(n);
    expect(audio.station).toBe(0);
    expect(memory.setItem).not.toHaveBeenCalled();
  }
});

it('o atalho no volante continua a sequência do celular, passa por desligado e volta à primeira', () => {
  storage();
  const me = {}, player = { me, auto: { driver: me, id: 'hum', v: { hp: 1 } }, aiming: false };
  const g = { player, paused: false, input: { hits: (k: string) => k === 'radio' } };
  const audio = new Audio(g as unknown as Game);
  audio.selectStation(STATIONS.length - 1);
  // A mission score keeps the media element silent while testing the shortcut.
  audio.music('acao');
  const tick = () => audio['tune'](1 / 60);
  tick();
  expect(audio.station).toBe(-1);
  tick();
  expect(audio.station).toBe(0);
  player.aiming = true; tick(); player.aiming = false;
  g.paused = true; tick(); g.paused = false;
  player.auto.driver = {}; tick();
  expect(new Audio({} as Game).station).toBe(0);
});

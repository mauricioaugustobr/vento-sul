import { expect, it } from 'vitest';
import { grupos } from '../src/core/assets.ts';
import { destinos } from '../src/game/taxi.ts';
import { CIDADE } from '../src/world/map.ts';
import { newGame, run } from './headless.ts';

it('mantém a sede exclusiva de Guanabela, com fachada sólida e acesso pelo táxi', async () => {
  const g = await newGame({}, 60, 'guanabela'), L = g.lay;
  expect(grupos('guanabela', CIDADE.dispensa, CIDADE.traz)).toContain('x_prefeitura');
  expect(grupos('saotelmo')).not.toContain('x_prefeitura');
  const sede = L.inst.filter(q => q.n === 'prefeitura_rj');
  expect(sede).toHaveLength(1);
  const { x, y, z } = sede[0], a = L.spots.arcos;
  g.spawnPlayer('teo', a.x, a.y, a.z, a.r);
  expect(g.phys.floor(x, z, y + 65)).toBeGreaterThan(y + 20);
  const taxi = destinos(g).find(q => q.nome[0] === 'Prefeitura do Rio de Janeiro');
  expect(taxi?.ponto).toBe(L.spots.prefeitura);
  const entrada = L.spots.prefeitura;
  expect(g.player.walker.fits(entrada.x, entrada.y + .10, entrada.z)).toBe(true);
});

it('o prefeito marcha, desvia do jogador, faz a curva e reaparece só uma vez na volta ao bairro', async () => {
  const g = await newGame({}, 60, 'guanabela');
  g.traffic!.density = g.traffic!.parking = 0;
  g.peds!.density = 0;
  const y = g.lay.spots.prefeitura.y;
  g.spawnPlayer('nando', 45, y + .09, -60.5, -Math.PI / 2);
  const grupo = () => g.people.filter(p => p.tag === 'passeata');
  const prefeitos = () => g.people.filter(p => p.id === 'prefeito');
  run(g, 1);
  expect(grupo().length).toBeGreaterThanOrEqual(3);
  expect(prefeitos()).toHaveLength(1);
  const lider = prefeitos()[0];
  expect(lider.an.loop).toBe('acena');
  expect(lider.name).toBe('Prefeito do Rio');
  const inicio = lider.p.x;
  let min = Infinity, fim = -Infinity, maisPertoDaRua = Infinity;
  run(g, 39, () => {
    min = Math.min(min, Math.hypot(g.player.x - lider.p.x, g.player.z - lider.p.z));
    fim = Math.max(fim, lider.p.x);
    for (const { p } of grupo()) maisPertoDaRua = Math.min(maisPertoDaRua, p.z);
    return false;
  });
  expect(min).toBeGreaterThan(.55);
  expect(maisPertoDaRua).toBeGreaterThan(-64);
  expect(fim).toBeGreaterThan(inicio + 31);
  expect(lider.p.x).toBeLessThan(fim - 3);
  expect(lider.p.z).toBeGreaterThan(-56);
  expect(lider.down).toBe(false);
  const longe = g.lay.spots.zefa;
  g.player.warp(longe.x, longe.y + .1, longe.z);
  run(g, .4);
  expect(grupo()).toHaveLength(0);
  expect(prefeitos()).toHaveLength(0);
  g.player.warp(45, y + .09, -60.5);
  run(g, 1);
  expect(prefeitos()).toHaveLength(1);
  expect(lider.gone).toBe(true);
});

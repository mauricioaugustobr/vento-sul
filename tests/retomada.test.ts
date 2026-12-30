import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { SIDES } from '../src/game/activities.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { LAYER, mask, RAPIER } from '../src/physics/world.ts';
import { MISSIONS } from '../src/story/missions.ts';
import { Hud } from '../src/ui/hud.ts';
import { newGame } from './headless.ts';

let g: Game, d: Director;
beforeAll(async () => {
  g = await newGame();
  const s = g.lay.spots.zefa;
  g.spawnPlayer('teo', s.x, s.y, s.z, s.r);
  d = g.dir = new Director(g);
  d.load(fresh());
});
afterEach(() => {
  vi.restoreAllMocks();
  if (d.run) d.quit();
  if (g.player.auto) g.player.leave(true);
  g.police!.clear(true);
});

it('reuses the owned car across restarts and replaces it only if removed from the world', () => {
  const a = g.auto('joaninha', g.player.x + 10, g.player.y + 1, g.player.z, 0);
  vi.spyOn(d, 'store').mockReturnValue(true);
  d.keep(a);
  g.player.sitIn(a);
  const count = () => g.autos.filter(c => c.id === a.id && (c.tag === 'meu' || c.tag === 'missao')).length;
  const before = count(), x = a.v.b.p.x;
  d.start(SIDES.find(s => s.id === 'corrida_orla')!);
  const r = d.run!;
  for (let j = 0; j < 3; j++) {
    a.v.place(x + 50, 5, 0, 0);
    a.v.dead = true;
    r.retry();
    expect(g.player.auto === a).toBe(true);
    expect(a.v.dead).toBe(false);
    expect(a.v.b.p.x).toBeCloseTo(x);
    expect(count()).toBe(before);
  }
  g.scrap(a);
  r.retry();
  const replacement = g.player.auto!;
  expect(replacement === a).toBe(false);
  expect(d.owned.get(0) === replacement && g.garage.has(replacement)).toBe(true);
  r.retry();
  d.quit();
  expect(count()).toBe(before);
  expect(replacement.gone).toBe(false);
});

it.each([['taxi', 'taxi'], ['entregas', 'moto'], ['helices', 'heli']])('%s can be retried if its vehicle is destroyed before boarding', (id, key) => {
  d.start(SIDES.find(s => s.id === id)!);
  const r = d.run!;
  r.tick(1 / 30);
  r.cars.get(key)!.v.dead = true;
  r.tick(1 / 30);
  expect(r.failed?.[0]).toBe('O veículo foi destruído.');
  r.retry();
  r.tick(1 / 30);
  expect(r.failed).toBeNull();
  expect(r.cars.get(key)!.v.dead).toBe(false);
});

it('does not wait for a passenger to board a lost personal taxi', () => {
  const p = g.lay.spots.pista;
  const a = g.auto('marujo', p.x, p.y, p.z, p.r);
  g.player.sitIn(a);
  d.start(SIDES.find(s => s.id === 'taxi')!);
  const r = d.run!;
  r.tick(1 / 30);
  expect(r.cast.has('passageiro0')).toBe(true);
  g.scrap(a);
  r.tick(1 / 30);
  expect(r.failed).toBeTruthy();
});

it('renders both garden pots and removes both collision bodies on every exit', () => {
  const colliders = () => {
    const counts = [0, 0];
    g.phys.w.forEachRigidBody(b => {
      const { x, z } = b.translation();
      if (Math.abs(z - 893) > 0.05) return;
      if (Math.abs(x - 646) < 0.05) counts[0] += b.numColliders();
      if (Math.abs(x - 630) < 0.05) counts[1] += b.numColliders();
    });
    return counts;
  };
  const initial = colliders();
  d.start(MISSIONS.find(m => m.id === 'm10')!, false, 1);
  const r = d.run!;
  for (let j = 0; j < 2; j++) {
    r.tick(1 / 30);
    expect(g.props.faltou.has('vaso')).toBe(false);
    expect(colliders()).toEqual(initial.map(n => n + 1));
    r.retry();
    expect(colliders()).toEqual(initial);
  }
  vi.spyOn(g.props, 'alloc').mockReturnValueOnce(-1);
  expect(r.solid('vaso', 646, 0, 893)).toBe(-1);
  expect(colliders()).toEqual(initial);
});

it('requires an unobstructed view and close vertical range before cuffing', () => {
  const pol = g.police!, p = g.lay.spots.pista, P = g.player;
  P.warp(p.x, p.y + 0.1, p.z, p.r);
  P.me.an.r.fk();
  P.pick('punho');
  pol.force(1);
  const f = pol.cop(P.x + 1, P.y, P.z, 0);
  f.target = P.me;
  f.mind = 'combate';
  const cuff = vi.spyOn(pol, 'cuff').mockImplementation(() => {});
  const wall = g.phys.w.createCollider(RAPIER.ColliderDesc.cuboid(0.04, 1.5, 2)
    .setTranslation(P.x + 0.35, P.y + 1.5, P.z).setCollisionGroups(mask(LAYER.world, 0xffff)));
  g.phys.step(1 / 30);
  const attempt = (dy: number) => {
    f.p.place(P.x + 1, P.y + dy, P.z, 0);
    f.p.an.r.fk();
    // Keep both actors on their respective floors without simulating gravity.
    const step = vi.spyOn(f.legs, 'step').mockImplementation(() => {});
    for (let j = 0; j < 150; j++) f.tick(1 / 60);
    step.mockRestore();
  };
  attempt(0);
  expect(cuff).not.toHaveBeenCalled();
  g.phys.w.removeCollider(wall, true);
  g.phys.step(1 / 30);
  attempt(6);
  expect(cuff).not.toHaveBeenCalled();
  attempt(0);
  expect(cuff).toHaveBeenCalled();
  g.dismiss(f.p);
});

it('a downed helicopter stops spotting the player and the wreck is retired', () => {
  const pol = g.police!, p = g.lay.spots.pista, P = g.player;
  P.warp(p.x, p.y + 0.1, p.z, p.r);
  pol.force(4);
  pol.update(1 / 30);
  const a = pol.heli!.a;
  a.v.place(P.x + 10, P.y + 2.8, P.z, 0);
  pol.update(0.3);
  expect(pol.seen).toBe(true);
  a.v.dead = true;
  pol.update(0.3);
  expect(pol.seen).toBe(false);
  for (let j = 0; j < 310; j++) pol.update(0.1);
  expect(a.gone).toBe(true);
});

it('clears the speech layout when a timed line expires without further dialogue', () => {
  const toggle = vi.fn(), removeProperty = vi.fn(), replaceChildren = vi.fn();
  const hud = Object.assign(Object.create(Hud.prototype), {
    g: { input: {}, player: {}, set: {} }, e: { sub: { replaceChildren } },
    ui: { classList: { toggle }, style: { removeProperty } },
    lineT: 0.5, film: true, filmT: 0, marks: [], asked() {}, bubbles() {}, markers: { update() {} },
  });
  hud.update(0.25);
  expect(replaceChildren).not.toHaveBeenCalled();
  hud.update(0.25);
  expect(replaceChildren).toHaveBeenCalledOnce();
  expect(toggle).toHaveBeenCalledWith('falando', false);
  expect(removeProperty).toHaveBeenCalledWith('--sub');
});

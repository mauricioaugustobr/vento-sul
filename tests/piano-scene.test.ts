import { expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { PianoScene } from '../src/game/piano.ts';
import { newGame, run } from './headless.ts';

it('hands the grand piano to either hero, keeps a single occupant and returns control even after a cancellation', async () => {
  const g = await newGame();
  g.spawnPlayer('teo', 0, 20, 0, 0);
  g.dir = new Director(g);
  g.dir.load(fresh());
  g.police!.clear(true);
  const P = g.player, E = g.predios, dock = g.lay.spots.navio;
  P.warp(dock.x, g.phys.floor(dock.x, dock.z, 8) + .05, dock.z, dock.r);
  run(g, 1);
  g.input.tap('interagir', true); g.update(1 / 30); g.input.tap('interagir', false);
  expect(run(g, 12, () => !P.script && !P.busy)).toBe(true);
  expect(E.conves).toBe(0);
  const point = E.nivel.pontos.find(q => q.a === 'piano')!;
  const mark = E.W(point.x, point.y, point.z);
  P.control = false; P.script = { x: mark.x, z: mark.z, speed: 2.6 };
  expect(run(g, 12, () => !P.script)).toBe(true);
  P.control = true; run(g, .45);
  const { pianist: npc, origin } = E.pianoDoSaguao()!;
  expect(npc?.an.loop).toBe('toca');
  expect(npc!.name).toBe('pianista');
  const dist = (a: typeof origin, b: typeof origin) => Math.hypot(a.x - b.x, a.z - b.z);
  for (const id of ['teo', 'nando'] as const) {
    g.dir.couple(id); run(g, .3);
    const start = { ...P.me.p };
    const scene = new PianoScene(g);
    expect(scene.phase).toBe('idle');
    expect(P.walker.enabled).toBe(true);
    expect(npc!.an.loop).toBe('toca');
    const advance = (frames: number) => {
      let separation = Infinity, both = false, jump = 0;
      for (let j = 0; j < frames; j++) {
        const hero = { ...P.me.p }, pianist = { ...npc!.p };
        scene.update(1 / 30); g.update(1 / 30);
        jump = Math.max(jump, dist(hero, P.me.p), dist(pianist, npc!.p));
        separation = Math.min(separation, dist(npc!.p, P.me.p));
        both ||= (P.me.an.piano?.seat ?? 0) > 0 && (npc!.an.piano?.seat ?? 0) > 0;
      }
      expect(jump).toBeLessThan(.15);
      expect(separation).toBeGreaterThan(.59);
      expect(both).toBe(false);
    };
    scene.start();
    advance(32);
    expect(npc!.an.piano!.seat).toBeGreaterThan(0);
    expect(npc!.an.piano!.seat).toBeLessThan(1);
    expect(P.me.an.piano).toBeNull();
    advance(65);
    expect(dist(npc!.p, origin)).toBeGreaterThan(1.4);
    expect(scene.phase).toBe('handover');
    advance(58);
    expect(scene.phase).toBe('playing');
    expect(P.me.id).toBe(id);
    expect(P.me.an.piano?.seat).toBe(1);
    expect(dist(P.me.p, origin)).toBeLessThan(.01);
    expect(P.walker.enabled).toBe(false);
    expect(g.par?.ready).toBe(false);
    scene.notes(new Set([49, 66, 72])); advance(8);
    expect(P.me.an.piano?.notes).toEqual([49, 66, 72]);
    scene.notes(new Set()); advance(5);
    expect(P.me.an.piano?.notes).toHaveLength(0);
    scene.finish(); scene.finish(); advance(165);
    expect(scene.phase).toBe('idle');
    expect(npc!.an.loop).toBe('toca');
    expect(dist(npc!.p, origin)).toBeLessThan(.01);
    expect(dist(P.me.p, start)).toBeLessThan(.08);
    expect(P.control && P.walker.enabled).toBe(true);
    expect(P.me.an.piano).toBeNull();
    scene.dispose();
    expect(g.par?.posto).toBeNull();
    expect(g.cam.shot).toBeNull();
    expect(E.recital).toBeNull();
  }
  for (const delay of [0, .75, 2.3, 4.35]) {
    const scene = new PianoScene(g);
    scene.start();
    for (let t = 0; t < delay; t += .05) { scene.update(.05); g.update(.05); }
    scene.finish();
    for (let t = 0; t < delay + .2; t += .05) { scene.update(.05); g.update(.05); }
    scene.dispose();
    expect(P.control && P.walker.enabled).toBe(true);
    expect(P.me.an.piano).toBeNull();
    expect(npc!.an.piano).toBeNull();
    expect(dist(npc!.p, origin)).toBeLessThan(.01);
  }
  const interrupted = new PianoScene(g);
  interrupted.start(); interrupted.update(.1); g.update(.1); interrupted.dispose();
  expect(g.cam.shot).toBeNull();
  expect(P.walker.enabled && P.control).toBe(true);
  expect(npc!.an.loop).toBe('toca');
});

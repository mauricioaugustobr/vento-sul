// Walking is the rule, running is asked for, and nothing trembles however long the run lasts.
import { beforeAll, describe, expect, it } from 'vitest';
import { Par } from '../src/game/par.ts';
import type { Game } from '../src/game/game.ts';
import { newGame, run } from './headless.ts';

let g: Game; const CX = -10, CZ = -960, dt = 1 / 60, P = () => g.player, keys = (...k: string[]) => { const d = (g.input as unknown as { down: Set<string> }).down; g.input.device = 'teclado'; d.clear(); for (const c of k) d.add(c); };
/** Steps frame by frame in a wide curve over the open field of the airfield. */
const vai = (secs: number, giro: number, f: () => void) => { for (let i = 0; i < secs * 60; i++) { g.cam.yaw += giro * dt; g.update(dt); f(); } };
beforeAll(async () => { g = await newGame(); g.spawnPlayer('teo', CX - 30, g.phys.floor(CX, CZ, 40) + 0.05, CZ, 0); g.par = new Par(g, 'nando', P().x - 1.6, P().y, P().z - 1.2, 0); g.cam.yaw = 0; run(g, 1); });

describe('andar e correr', () => {
  it('anda por padrão, e só corre com a tecla', () => {
    let top = 0; keys('KeyW'); vai(4, 0.1, () => { top = Math.max(top, P().walker.speed); }); expect(top).toBeGreaterThan(1.5); expect(top).toBeLessThan(1.9); keys('KeyW', 'ShiftLeft'); vai(2.5, 0.19, () => { top = Math.max(top, P().walker.speed); }); expect(top).toBeGreaterThan(6.5);
    keys('KeyW'); vai(1.2, 0.19, () => {}); expect(P().walker.speed).toBeLessThan(1.9); keys('KeyS', 'ShiftLeft'); vai(2, 0, () => {}); expect(P().walker.speed).toBeGreaterThan(6); keys(); vai(1.5, 0, () => {}); expect(P().walker.speed).toBeLessThan(0.1);
  });
  it('no toque e no controle o botão liga a corrida até parar', () => {
    keys(); g.input.device = 'toque'; g.input.touch.my = 1; vai(1.5, 0.1, () => {}); expect(P().walker.speed).toBeLessThan(1.9); g.input.tap('correr', true); g.update(dt); g.input.tap('correr', false); vai(1.5, 0.19, () => {}); expect(P().walker.speed).toBeGreaterThan(6); g.input.touch.my = 0; vai(1.5, 0, () => {}); g.input.touch.my = 1; vai(1.5, 0.1, () => {}); expect(P().walker.speed).toBeLessThan(1.9); g.input.touch.my = 0; vai(1, 0, () => {});
  });
  it('o par anda ao lado de quem anda e corre com quem corre', () => {
    const q = g.par!.p, sp = () => Math.hypot(q.v.x, q.v.z), far = () => Math.hypot(q.p.x - P().x, q.p.z - P().z); keys('KeyW'); vai(6, 0.1, () => {}); let top = 0, d = 0; vai(8, 0.1, () => { top = Math.max(top, sp()); d = Math.max(d, far()); }); expect(top).toBeLessThan(2.2); expect(d).toBeLessThan(2.4); keys('KeyW', 'ShiftLeft'); vai(5, 0.19, () => {}); expect(sp()).toBeGreaterThan(5.5); expect(far()).toBeLessThan(6); keys(); vai(3, 0, () => {}); expect(sp()).toBeLessThan(0.1);
  });
  it('não treme nem depois de um minuto correndo', () => {
    P().warp(CX - 35, g.phys.floor(CX, CZ, 40) + 0.05, CZ, 0); g.cam.snap(0); run(g, 0.4); keys('KeyW', 'ShiftLeft'); vai(28, 0.19, () => {}); let last: number[] | null = null, was: number[] | null = null, shake = 0, hop = 0, lo = 99, hi = 0, prev = P().walker.speed;
    vai(36, 0.19, () => { const p = P().me.p, c = g.cam.pos, r = [c.x - p.x, c.y - p.y, c.z - p.z], v = last ? r.map((k, i) => k - last![i]) : null; if (v && was) shake = Math.max(shake, Math.hypot(v[0] - was[0], v[1] - was[1], v[2] - was[2])); last = r; if (v) was = v; hop = Math.max(hop, Math.abs(P().walker.speed - prev)); prev = P().walker.speed; lo = Math.min(lo, prev); hi = Math.max(hi, prev); });
    expect(hi - lo).toBeLessThan(0.1); expect(lo).toBeGreaterThan(4.5); expect(hop).toBeLessThan(0.05); expect(shake).toBeLessThan(0.02); keys();
  });
});

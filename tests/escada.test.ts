// The extension ladder: off the roof of the car, on to the shoulder, against a wall, up, down and back again.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import type { Game } from '../src/game/game.ts';
import { MOST, len, type Ladder, type Spot } from '../src/game/escada.ts';
import { LAYER, mask } from '../src/physics/world.ts';
import { newGame, run } from './headless.ts';

let g: Game, a: Auto, L: Ladder;
/** On the ground and at rest (leaning on a car it does not fall asleep, but it must not tremble). */
const parada = () => !!L.body && (L.body.b.isSleeping() || L.quieta > 1);
const E = () => g.escadas, W = () => g.player.walker, name = () => E().offer()?.name?.[0] ?? null, alt = () => E().offer()?.alt?.name[0] ?? null;
const push = (y: number, secs: number, until: () => boolean) => { g.input.touch.my = y; const r = run(g, secs, until); g.input.touch.my = 0; return r; };
/** Walks up to a wall near (x, z) that satisfies a condition and faces it, ladder in hand. */
function wall(x0: number, z0: number, ok: (s: Spot) => boolean): Spot {
  const p = W().p, y0 = p.y; for (let i = 0; i < 900; i++) { const t = i * 2.39996, r = 4 + i * 0.3, x = x0 + Math.cos(t) * r, z = z0 + Math.sin(t) * r, y = g.phys.floor(x, z, y0 + 3); if (Math.abs(y - y0) > 4 || y < 0.5) continue; for (let k = 0; k < 8; k++) { const o = { ...p }; Object.assign(p, { x, y, z }); const yaw = (k * Math.PI) / 4, s = E().find(yaw); Object.assign(p, o); if (!s || !ok(s)) continue; g.player.warp(x, y + 0.05, z, yaw); run(g, 0.4); const q = E().plan; if (q && ok(q) && name() === 'Encostar a escada') return q; } } throw new Error('no such wall');
}
const beside = (side = 1) => { const b = a.v.b; g.player.warp(b.p.x + b.l.x * 1.7 * side, b.p.y + 0.1, b.p.z + b.l.z * 1.7 * side, 0); run(g, 0.4); };

describe('escada', () => {
  beforeAll(async () => { g = await newGame(); const p = g.escadas.posts[0]; g.spawnPlayer('teo', p.x + 6, p.y + 0.3, p.z + 6, 0, {}); run(g, 1.2); a = p.a!; L = E().all.find((q) => q.car === a)!; }, 60000);

  it('waits on the roof of the company car, which pulls harder because of it', () => {
    expect(E().posts.length).toBeGreaterThan(4); expect(a.id).toBe('hum'); expect(a.name).toBe('Hum Mil da firma'); expect(a.ladder).toBe(L); expect((a.v as unknown as { box: { boost: number } }).box.boost).toBeGreaterThan(0.2); const up = L.p.y - a.v.b.p.y; expect(up).toBeGreaterThan(1.5); expect(up).toBeLessThan(1.75);
  });
  it('is taken on to the shoulder', () => { beside(); expect(name()).toBe('Pegar a escada'); E().offer()!.use(); run(g, 1.4); expect(E().hand).toBe(L); expect(a.ladder).toBeNull(); expect(L.st).toBe('mao'); const mid = L.p.y + (len(0) / 2) * 0.05; expect(mid - g.player.y).toBeGreaterThan(0.8); expect(mid - g.player.y).toBeLessThan(1.6); expect(alt()).toBe('Largar'); });
  it('slides out to the edge of a roof, is climbed, and leads on to it', () => {
    const s = wall(a.v.b.p.x, a.v.b.p.z, (s) => !!s.out?.roof && s.rest - s.y > 3 && s.rest - s.y < 8.8 && Math.abs(s.out.y - s.rest) < 0.9 && !g.phys.ray(s.out.x, s.out.y + 0.3, s.out.z, s.dx, 0, s.dz, 1.2)), y0 = g.player.y; E().offer()!.use(); expect(run(g, 6, () => L.st === 'posta')).toBe(true);
    expect(L.e).toBe(s.e); const sn = Math.sin(L.spot!.a); expect(L.spot!.y + len(L.e) * sn).toBeGreaterThan(L.spot!.rest); run(g, 0.2); expect(name()).toBe('Subir na escada'); expect(alt()).toBe('Recolher'); E().offer()!.use(); expect(push(1, 12, () => W().mode !== 'escada')).toBe(true); expect(run(g, 2.5, () => W().mode === 'chao')).toBe(true); run(g, 0.3); expect(g.player.y - y0).toBeGreaterThan(2.6); expect(Math.abs(g.player.y - L.spot!.out!.y)).toBeLessThan(0.3);
  });
  it('is climbed down again and folded', () => { expect(name()).toBe('Descer pela escada'); expect(alt()).toBe('Puxar para cima'); E().offer()!.use(); run(g, 1.1); expect(W().mode).toBe('escada'); expect(push(-1, 12, () => W().mode === 'chao')).toBe(true); run(g, 0.3); expect(Math.abs(g.player.y - L.spot!.y)).toBeLessThan(0.35); expect(g.player.me.hp).toBe(100); E().offer()!.alt!.use(); expect(run(g, 5, () => !L.moves.length)).toBe(true); expect(L.e).toBe(0); expect(E().hand).toBe(L); });
  it('goes back on the car', () => { beside(-1); expect(name()).toBe('Guardar no carro'); E().offer()!.use(); expect(run(g, 3, () => a.ladder === L)).toBe(true); expect(E().hand).toBeNull(); expect(L.st).toBe('carro'); });
  it('slides by hand with the wheel, never past its ends', () => { run(g, 0.3); beside(); E().offer()!.use(); run(g, 1.3); for (let i = 0; i < 18; i++) { g.input.tap('arma-', true); run(g, 0.05); g.input.tap('arma-', false); run(g, 0.05); } run(g, 2); expect(L.e).toBe(MOST); expect(len(L.e)).toBeCloseTo(9.6); for (let i = 0; i < 18; i++) { g.input.tap('arma+', true); run(g, 0.05); g.input.tap('arma+', false); run(g, 0.05); } run(g, 2); expect(L.e).toBe(0); });
  it('drops to the ground, stays there and can be picked up', () => { E().offer()!.alt!.use(); expect(L.st).toBe('solta'); expect(run(g, 6, () => parada())).toBe(true); expect(L.p.y).toBeLessThan(g.player.y + 1); g.player.warp(L.p.x, L.p.y + 0.3, L.p.z, 0); run(g, 0.4); expect(name()).toBe('Pegar a escada'); E().offer()!.use(); run(g, 1.4); expect(E().hand).toBe(L); expect(L.body).toBeNull(); });
  it('is knocked over by a car', () => {
    // Keep the wheels on level ground all the way to the foot of the ladder.
    // One clear ray can miss both a kerb and an obstacle beside the centreline.
    const m = a.v.model;
    wall(g.player.x, g.player.z, (s) => {
      if (s.rest - s.y <= 2.5 || ![1, -1].every((k) => !g.phys.ray(s.x - s.dx * 0.3, s.y + 0.6, s.z - s.dz * 0.3, s.dz * k, 0, -s.dx * k, 8) && Math.abs(g.phys.floor(s.x + s.dz * k * 5, s.z - s.dx * k * 5, s.y + 3) - s.y) < 0.25)) return false;
      for (let d = -7; d <= 1; d++) for (const w of [-m.W / 2, 0, m.W / 2]) {
        const y = g.phys.floor(s.x + s.dz * d + s.dx * w, s.z - s.dx * d + s.dz * w, s.y + 3);
        if (Math.abs(y - s.y) > 0.1) return false;
      }
      return g.phys.livre(s.x - s.dz * 2.5, s.y, s.z + s.dx * 2.5, Math.atan2(s.dz, -s.dx), m.W / 2 + 0.1, m.H / 2, 2.5 + m.L / 2, mask(LAYER.car, LAYER.world | LAYER.car | LAYER.tronco));
    });
    E().offer()!.use(); expect(run(g, 6, () => L.st === 'posta')).toBe(true); const S = L.spot!, y = Math.atan2(S.dz, -S.dx), c = g.auto('hum', S.x - Math.sin(y) * 5, S.y + 0.15, S.z - Math.cos(y) * 5, y, { role: 'missao' }); g.player.warp(S.x - S.dx * 4, S.y + 0.1, S.z - S.dz * 4, 0); c.v.b.b.setLinvel({ x: Math.sin(y) * 9, y: 0, z: Math.cos(y) * 9 }, true); expect(run(g, 2, () => L.st === 'solta')).toBe(true); g.scrap(c);
  });
  it('does not follow the player into a car: it is put on the rack or left behind', () => { const b = a.v.b; run(g, 5, () => parada()); g.player.warp(L.p.x, L.p.y + 0.4, L.p.z, 0); run(g, 0.6); E().offer()!.use(); run(g, 1.6); expect(E().hand).toBe(L); g.player.warp(b.p.x + b.l.x * 1.7, b.p.y + 0.1, b.p.z + b.l.z * 1.7, 0); run(g, 0.4); E().hands(a); expect(a.ladder).toBe(L); g.player.sitIn(a, 0); run(g, 0.5); expect(E().offer()).toBeNull(); });
});

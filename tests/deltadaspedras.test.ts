// Delta das Pedras: a boat that finds its way through the creeks, a lift to a lookout one can step out of, a hall with a giant in it, birds that fly home at dusk, a painted wall nothing stands in front of.
import { describe, expect, it } from 'vitest';
import type { Vector4 } from 'three';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';
import { U } from '../src/gfx/materials.ts';

const chega = async () => { const g = await newGame({}, 60, 'deltadaspedras'), s = fresh(), z = g.lay.spots.chegada; g.spawnPlayer('teo', z.x, z.y, z.z, z.r); g.dir = new Director(g); s.cidade = 'deltadaspedras'; s.money = 500; g.dir.load(s); g.dir.couple('teo'); g.traffic!.density = 0; return g; };
const vai = (g: Awaited<ReturnType<typeof chega>>, k: string) => { const s = g.lay.spots[k]; g.player.warp(s.x, s.y + 0.1, s.z, s.r); run(g, 1); return s; };

describe('delta das pedras', () => {
  it('takes the couple by boat through the creeks to the dunes, always with water under the keel', async () => {
    const g = await chega(), t = g.trens[0], B = g.lay.spots.deltaB; for (let i = 0; i < 260 && !(t.fase === 'parado' && t.parada === 0); i++) run(g, 2); vai(g, 'deltaA'); const o = t.offer(); expect(o, 'one can board from the old port').toBeTruthy(); const antes = g.player.money; o!.use(); run(g, 3); expect(t.vou).toBeTruthy(); expect(g.player.money).toBe(antes - 30); let raso = 1e9, n = 0;
    for (let i = 0; i < 900 && !(t.fase === 'parado' && t.parada === 1); i++) { run(g, 0.25); raso = Math.min(raso, -g.ter.shore(g.player.x, g.player.z)); n++; } expect(n, 'a real ride').toBeGreaterThan(200); expect(raso, 'metres to the nearest bank: the boat is three wide').toBeGreaterThan(4); expect(t.parada).toBe(1); run(g, 1); t.offer()!.use(); run(g, 2.5); expect(t.vou).toBeNull(); expect(g.player.walker.mode).toBe('chao'); expect(Math.hypot(g.player.x - B.x, g.player.z - B.z)).toBeLessThan(4); const d = g.lay.spots.dunas; expect(g.ter.y(d.x, d.z)).toBeGreaterThan(0.5); expect([...g.props.faltou]).toEqual([]);
  }, 200000);
  it('lifts them to the lookout of the bridge, where a door leads out to the ledge', async () => {
    const g = await chega(), a = vai(g, 'mastro'); expect(Math.abs(g.player.y - a.y), 'on the deck').toBeLessThan(0.6); const p = g.dir!.places.find((q) => /mirante da ponte/.test(q.name?.[0] ?? '') || Math.hypot(q.x - a.x, q.z - a.z) < 0.6)!; expect(p, 'the lift').toBeTruthy(); vai(g, 'topo'); const s = g.lay.spots.topo, m = g.lay.inst.find((i) => i.n === 'estai_pi')!; expect(Math.abs(g.player.y - s.y), 'one stands on its floor').toBeLessThan(0.3); expect(s.y, 'high above the river').toBeGreaterThan(72);
    const c = Math.cos(m.r), k = Math.sin(m.r), olha = (seg: number) => { const an = ((seg + 0.5) / 24) * Math.PI * 2, u = Math.cos(an), v = -Math.sin(an), dx = u * c + v * k, dz = -u * k + v * c, h = g.phys.ray(m.x + dx * 4.4, s.y + 1.1, m.z + dz * 4.4, dx, 0, dz, 12); return h ? Math.hypot(h.x - m.x, h.z - m.z) : 99; }; expect(olha(18), 'the open door').toBeGreaterThan(12); for (const seg of [0, 6, 12, 16, 20]) expect(olha(seg), `glass ${seg}`).toBeLessThan(6.8);
  }, 200000);
  it('lights the hall of the museum while one is inside, and carries people on its gallery', async () => {
    const g = await chega(), s = vai(g, 'preguica'), m = g.lay.inst.find((i) => i.n === 'muse_pi')!, Q = U.uInQ.value as Vector4; g.cam.pos.set(s.x, s.y + 1.7, s.z); run(g, 0.2); expect(Math.abs(g.player.y - s.y)).toBeLessThan(0.3); expect(Q.x, 'light in the hall').toBeGreaterThan(10); const c = Math.cos(m.r), k = Math.sin(m.r), em = (an: number, r: number): [number, number] => { const u = Math.sin(an) * r, v = Math.cos(an) * r; return [m.x + u * c + v * k, m.z - u * k + v * c]; };
    for (const an of [2.6, 3.9, 5.2]) { const [x, z] = em(an, 14); g.player.warp(x, m.y + 4, z, 0); run(g, 0.6); expect(g.player.y - m.y, `gallery at ${an}`).toBeCloseTo(3.75, 0); } let y = m.y + 0.3; for (let i = 0; i < 21; i++) { const [x, z] = em(1.12 + ((i + 0.5) / 21) * 1.13, 12.2), h = g.phys.floor(x, z, y + 1); expect(h - y, `step ${i}`).toBeLessThan(0.36); expect(h - y).toBeGreaterThan(-0.05); y = h; } vai(g, 'museu'); g.cam.pos.set(s.x + 40, s.y + 3, s.z); run(g, 0.2); expect(Q.x, 'dark again outside').toBe(0);
  }, 200000);
  it('sends the red ibises home at dusk, more of them than by day', async () => {
    const g = await chega(), s = g.lay.spots.guaras; g.env.set('limpo', true); g.player.warp(s.x, s.y + 0.1, s.z, 0); const voam = (h: number) => { g.env.setTime(h); g.cam.pos.set(s.x, s.y + 2, s.z); run(g, 1.5); return g.bichos!.voos.filter((q) => q.b.tipo === 'guara' && q.h.length); }; const dia = voam(12).length, tarde = voam(17.3); expect(dia).toBeGreaterThan(0); expect(tarde.length).toBeGreaterThan(dia + 1); expect(tarde.every((q) => q.h.every((l) => l.every((i) => i >= 0))), 'every bird has a body and two wings').toBe(true); expect([...g.props.faltou]).toEqual([]);
  }, 200000);
  it('leaves the painted wall free: no ground in front of it, a walkway to see it from', async () => {
    const g = await chega(), m = g.lay.inst.find((i) => i.n === 'toca_pi')!, s = vai(g, 'toca'); expect(Math.abs(g.player.y - s.y)).toBeLessThan(0.3); for (let u = -16; u <= 16; u += 4) for (const v of [-0.6, 1.5, 4]) { const [x, z] = g.lay.local(m, u, v); expect(g.ter.y(x, z) - m.y, `${u}, ${v}`).toBeLessThan(1.4); } const j = vai(g, 'janela'); expect(Math.abs(g.player.y - j.y), 'in the window of the rock').toBeLessThan(0.6);
  }, 200000);
});

// Cajuaçu: boats that go into the cave, over the river and out to the sandbank; the fire boat that runs along its wire and comes back; fish that stay in their tank; dancers who spin in petticoats.
import { describe, expect, it } from 'vitest';
import { newGame, run } from './headless.ts';
import { Director } from '../src/game/director.ts';
import { fresh } from '../src/core/save.ts';

const chega = async () => { const g = await newGame({}, 60, 'cajuacu'), s = fresh(), z = g.lay.spots.chegada; g.spawnPlayer('teo', z.x, z.y, z.z, z.r); g.dir = new Director(g); s.cidade = 'cajuacu'; s.money = 500; g.dir.load(s); g.dir.couple('teo'); return g; };
type G = Awaited<ReturnType<typeof chega>>;
/** Boards the ride where it starts and gets off at its other end; `olha` sees every quarter of a second of the way. */
const viaja = (g: G, k: number, a: string, b: string, preco: number, olha: (x: number, y: number, z: number) => void = () => {}) => {
  const t = g.trens[k], A = g.lay.spots[a], B = g.lay.spots[b]; g.player.warp(A.x, A.y + 0.1, A.z, A.r); run(g, 1); for (let i = 0; i < 200 && !(t.fase === 'parado' && t.parada === 0); i++) run(g, 2); g.player.warp(A.x, A.y + 0.1, A.z, A.r); run(g, 0.4);
  const o = t.offer(); expect(o, `${a}: one can board from here`).toBeTruthy(); const antes = g.player.money; o!.use(); run(g, 3); expect(t.vou).toBeTruthy(); expect(g.player.money).toBe(antes - preco); expect(g.player.y, 'seated above the water').toBeGreaterThan(0.15);
  for (let i = 0; i < 900 && !(t.fase === 'parado' && t.parada === 1); i++) { run(g, 0.25); olha(g.player.x, g.player.y, g.player.z); } expect(t.parada).toBe(1); expect(g.player.me.hp).toBeGreaterThan(90); run(g, 1); t.offer()!.use(); run(g, 2.5); expect(t.vou).toBeNull(); expect(g.player.walker.mode, `${b}: on one’s feet`).toBe('chao'); expect(Math.hypot(g.player.x - B.x, g.player.z - B.z)).toBeLessThan(4);
};

describe('cajuaçu', () => {
  it('takes the couple by boat through the cave of the Talhado to the raft', async () => {
    const g = await chega(), c = g.lay.inst.find((i) => i.n === 'grut_xi')!; let dentro = 0, bate = 0; viaja(g, 0, 'barcoA', 'barcoB', 30, (x, y, z) => { if (Math.abs(x - c.x) < 4 && Math.abs(z - c.z) < 26) { dentro++; const lado = Math.min(...[-1, 1].map((s) => { const h = g.phys.ray(x, y + 1, z, s, 0, 0, 30); return h ? Math.abs(h.x - x) : 30; })); if (lado < 1.2) bate++; } }); expect(dentro, 'moments inside the cave').toBeGreaterThan(20); expect(bate, 'no rock within reach of the arm').toBe(0);
  }, 200000);
  it('crosses the river on the tototó and sails to a sandbank that is dry', async () => {
    const g = await chega(); viaja(g, 1, 'tototoA', 'tototoB', 5); viaja(g, 2, 'croaA', 'croaB', 25); const s = g.lay.spots.croa; expect(g.ter.y(s.x, s.z)).toBeGreaterThan(0.4); expect(g.lay.plants.filter((i) => Math.hypot(i.x - s.x, i.z - s.z) < 40).length, 'no wood on the sandbank').toBe(0);
  }, 200000);
  it('sends the fire boat along the wire and back', async () => {
    const g = await chega(), F = g.fogo!, p = g.lay.spots.pavio; g.env.setTime(15); g.player.warp(p.x, p.y + 0.1, p.z, p.r); run(g, 1); expect(F.fase, 'by day it waits to be lit').toBe('pronto'); const o = F.offer(); expect(o).toBeTruthy(); o!.use(); expect(F.offer()).toBeNull(); let longe = 0, voltou = 0; for (let i = 0; i < 80 && F.fase !== 'frio'; i++) { run(g, 0.25); longe = Math.max(longe, F.s); if (F.fase === 'volta') voltou++; const [x, y] = F.em(F.s); expect(y - g.lay.ground(x, F.F.a[2]), 'over everybody’s head').toBeGreaterThan(4.6); }
    expect(longe).toBeGreaterThan(F.len - 3); expect(voltou).toBeGreaterThan(8); expect(F.s).toBe(0); run(g, F.F.volta + 1); expect(F.fase).toBe('pronto'); g.env.setTime(19.5); let sozinho = false; for (let i = 0; i < 90 && !sozinho; i++) { g.env.set('limpo', true); /* nobody lights fireworks in the rain */ run(g, 1); sozinho = F.fase === 'vai'; } expect(sozinho, 'by night somebody lights one').toBe(true); expect([...g.props.faltou]).toEqual([]);
  }, 200000);
  it('keeps shark, ray, grouper and turtle inside the great tank', async () => {
    const g = await chega(), s = g.lay.spots.aquario, B = g.bichos!; g.player.warp(s.x, s.y + 0.1, s.z, 0); run(g, 6); expect(Math.abs(g.player.y - s.y), 'one stands on the floor of the hall').toBeLessThan(0.3); const Q = B.peixes.filter((q) => q.b.tanque); expect(new Set(Q.map((q) => q.n)).size).toBe(5); const m = g.lay.inst.find((i) => i.n === 'ocea_se')!; for (let i = 0; i < 40; i++) { run(g, 0.5); for (const q of Q) { expect(q.em, q.n).toBeTruthy(); const [x, y, z] = q.em!; expect(Math.abs(x - m.x), q.n).toBeLessThan(7.6); expect(z - m.z, q.n).toBeGreaterThan(3.2); expect(z - m.z, q.n).toBeLessThan(9.4); expect(y - m.y, q.n).toBeGreaterThan(1.2); expect(y - m.y, q.n).toBeLessThan(3.9); } } expect([...g.props.faltou]).toEqual([]);
  }, 200000);
  it('spins the Parafusos in petticoats from the neck to the feet', async () => {
    const g = await chega(), s = g.lay.spots.parafusos; g.player.warp(s.x, s.y + 0.1, s.z + 6, Math.PI); run(g, 14); const D = g.people.filter((p) => p.veste === 'paraf_ve'); expect(D.length, 'dancers').toBeGreaterThan(3); expect(D.every((p) => p.chapeu === 'paraf_ch')).toBe(true); const a = D.map((p) => p.yaw); run(g, 0.4); expect(D.filter((p, i) => Math.abs(p.yaw - a[i]) > 0.4).length, 'who turn').toBeGreaterThan(2); expect([...g.props.faltou]).toEqual([]);
  }, 200000);
});

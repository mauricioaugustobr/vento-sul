// The delivery men: they find doors, stop, run, ring, lose patience, throw, and drive on; and whoever steals the truck gets their blessing.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Game } from '../src/game/game.ts';
import { LOJAS, portaDe, type Porta } from '../src/game/entregas.ts';
import { newGame, run } from './headless.ts';

let g: Game; const E = () => g.entregas, flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** A quiet street with plenty of doors: where the player waits, and the door that is served first. */
function rua(): { q: Porta; x: number; y: number; z: number } { const Q = g.lay.inst.filter((i) => i.n.startsWith('cas_')).map((i) => portaDe(i, g.lay, g.net)).filter(Boolean) as Porta[]; const q = Q.find((p) => g.net.lanes[p.lane].len > 70 && p.s > 34 && p.s < g.net.lanes[p.lane].len - 25)!; return { q, x: q.x + Math.sin(q.r) * 2 + Math.cos(q.r) * 9, y: q.y, z: q.z + Math.cos(q.r) * 2 - Math.sin(q.r) * 9 }; }

describe('entregas', () => {
  beforeAll(async () => { g = await newGame(); const r = rua(); g.spawnPlayer('teo', r.x, r.y + 0.3, r.z, 0, {}); run(g, 0.6); g.traffic!.paused = true; g.traffic!.density = 0; }, 60000);

  it('knows the front doors of hundreds of houses, each beside a lane', () => { let n = 0; for (const i of g.lay.inst) { const q = portaDe(i, g.lay, g.net); if (!q) continue; n++; const L = g.net.lanes[q.lane], o = g.net.laneAt(q.lane, q.s); expect(flat(q, { x: o[0], z: o[2] })).toBeLessThan(13.5); expect(L.edge).toBeGreaterThanOrEqual(0); } expect(n).toBeGreaterThan(500); });

  for (const loja of ['liso', 'xepee'] as const) it(`${loja}: stops at the door, rings, throws the parcel over and leaves`, () => {
    const { q } = rua(); for (const c of [...E().frota]) c.st = 'fim'; run(g, 0.2); E().wait = 1e9; const c = E().poe(loja, q.lane, Math.max(8, q.s - 30), q)!; expect(c).toBeTruthy(); c.faltam = 1; expect(c.a.kit).toBe(loja); expect(c.a.c1).toBe(LOJAS[loja].c[0]); expect(c.a.driver).toBeTruthy(); expect(c.p.auto).toBe(c.a);
    const seen = new Set<string>(); let near = 99, bell = false; const n0 = g.debris.pieces.length; let thrown = 0;
    expect(run(g, 45, () => { seen.add(c.passo); if (c.passo === 'toca') { near = Math.min(near, flat(c.p.p, q)); bell = true; } thrown = Math.max(thrown, g.debris.pieces.filter((p) => p.n.startsWith('enc_')).length); return c.st === 'sai'; })).toBe(true);
    for (const k of ['desce', 'corre', 'toca', 'espera', 'joga', 'foto', 'volta', 'sobe']) expect(seen.has(k), k).toBe(true); expect(bell).toBe(true); expect(near).toBeLessThan(1.8); expect(thrown).toBeGreaterThan(0); expect(c.p.auto).toBe(c.a); expect(c.a.ind).toBe(0); void n0;
    // the parcel lies at the house: behind the wall of a garden, not in the street
    run(g, 2); const L = g.debris.pieces.filter((p) => p.n.startsWith('enc_')).map((p) => (p.b.p.x - q.x) * Math.sin(q.r) + (p.b.p.z - q.z) * Math.cos(q.r)); expect(Math.min(...L)).toBeLessThan(0.6); expect(run(g, 14, () => Math.hypot(c.a.v.b.p.x - q.x, c.a.v.b.p.z - q.z) > 30)).toBe(true);
  }, 90000);

  it('lets somebody open a parcel, and is glad to be rid of the truck', () => {
    const P = g.player, p = g.debris.spawn('enc_caixa', P.x + 0.7, P.y + 0.4, P.z, { x: 0, y: 0, z: 0 }); run(g, 2.2); let o = E().offer(); for (let i = 0; i < 12 && !o; i++) o = E().offer(); expect(o).toBeTruthy(); const n = P.stats.pacotes; o!.use(); expect(P.stats.pacotes).toBe(n + 1); expect(g.debris.pieces.includes(p)).toBe(false);
    const { q } = rua(); for (const c of [...E().frota]) c.st = 'fim'; run(g, 0.2); const c = E().poe('liso', q.lane, Math.max(8, q.s - 30), q)!; run(g, 1); g.eject(c.a, 0, P.me); P.sitIn(c.a, 0); run(g, 0.6); expect(c.passo).toBe('largado'); expect(c.p.auto).toBeNull(); expect(P.auto).toBe(c.a); P.warp(P.x + 90, P.y + 0.5, P.z, 0); run(g, 6); expect(E().frota.includes(c)).toBe(false);
  }, 60000);
});

describe('câmeras', () => {
  it('has three that look after themselves, next to the free one', () => {
    const P = g.player, C = g.cam; if (P.auto) P.leave(true); const r = rua(); P.warp(r.x, r.y + 0.3, r.z, 1); const d = () => Math.hypot(C.pos.x - P.x, C.pos.y - P.y, C.pos.z - P.z); const D: Record<string, number> = {};
    for (const v of ['livre', 'perto', 'longe', 'cima'] as const) { g.set.camera = v; run(g, 2.5); D[v] = d(); } expect(D.perto).toBeLessThan(D.longe); expect(D.longe).toBeLessThan(D.cima); expect(C.pos.y - P.y).toBeGreaterThan(12); expect(C.dir.y).toBeLessThan(-0.9);
    for (const v of ['perto', 'longe'] as const) { g.set.camera = v; C.yaw = P.me.yaw + 1.2; g.input.touch.my = 1; run(g, 4); g.input.touch.my = 0; const a = Math.atan2(Math.sin(C.yaw - P.walker.yaw), Math.cos(C.yaw - P.walker.yaw)); expect(Math.abs(a), v).toBeLessThan(0.35); } g.set.camera = 'livre'; expect(C.fixa).toBeNull(); expect(C.first).toBe(false); g.set.camera = 'olhos'; expect(C.first).toBe(true); g.set.camera = 'livre';
  }, 60000);
});

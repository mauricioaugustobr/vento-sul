// Buildings one can enter: the rooms fit the models, and a visit works from the pavement to the roof and back.
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { parseGLB, type Geo } from '../src/gfx/glb.ts';
import { CAB, Planta } from '../src/world/plantas.ts';
import { PREDIOS, casco, janelas, nomeDe, piso, sacada, teto } from '../src/world/predios.ts';
import { newGame, run } from './headless.ts';

const NAMES = Object.keys(PREDIOS);
async function models(): Promise<Map<string, Geo>> { const o = new Map<string, Geo>(); const dir = new URL('../public/assets/b/', import.meta.url); for (const f of readdirSync(dir)) { if (!/^(centro|orla|torres|x_\w+)\.glb$/.test(f)) continue; const b = readFileSync(new URL(f, dir)); for (const g of await parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)) if (g.lod === 0 && PREDIOS[g.name]) o.set(g.name, g); } return o; }
/** Extent of all window glass of a model on one wall between two heights. */
function panes(g: Geo, y0: number, y1: number, wall: (x: number, z: number, nx: number, nz: number) => number | null): [number, number][] { const L: [number, number][] = []; for (let t = 0; t < g.idx.length; t += 3) { const v = [g.idx[t], g.idx[t + 1], g.idx[t + 2]]; if (g.pbr[v[0] * 4 + 2] !== 20) continue; const y = v.map((i) => g.pos[i * 3 + 1]); if (Math.min(...y) < y0 || Math.max(...y) > y1) continue; const u = v.map((i) => wall(g.pos[i * 3], g.pos[i * 3 + 2], g.nor[i * 4], g.nor[i * 4 + 2])); if (u.some((q) => q === null)) continue; L.push([Math.min(...(u as number[])), Math.max(...(u as number[]))]); } L.sort((a, b) => a[0] - b[0]); const o: [number, number][] = []; for (const q of L) { const p = o[o.length - 1]; if (p && q[0] < p[1] + 0.02) p[1] = Math.max(p[1], q[1]); else o.push([...q]); } return o; }
async function street(n: string, cidade = 'saotelmo'): Promise<{ g: Game; c: Game['predios']['casas'][0] }> { const g = await newGame({}, 60, cidade); g.spawnPlayer('teo', 0, 20, 0, 0); g.dir = new Director(g); g.dir.load({ ...fresh(), cidade }); g.police!.clear(true); const c = g.predios.casas.find((k) => k.i.n === n)!; const s = Math.sin(c.i.r), k = Math.cos(c.i.r), x = c.x + s * 3, z = c.z + k * 3; g.player.warp(x, g.phys.floor(x, z, c.i.y + 2) + 0.05, z, c.i.r + Math.PI); run(g, 0.6); return { g, c }; }
/** Walks in a straight line in the coordinates of the building. */
function walk(g: Game, x: number, z: number, secs = 8): boolean { const E = g.predios, w = E.W(x, 0, z), P = g.player; P.control = false; P.script = { x: w.x, z: w.z, speed: 2.6 }; const ok = run(g, secs, () => !P.script); P.control = true; P.script = null; return ok; }

describe('buildings', () => {
  it('have their rooms behind the windows of the models', async () => {
    const M = await models(); for (const n of NAMES) {
      const p = PREDIOS[n], g = M.get(n)!; expect(g, n).toBeTruthy(); const zf = p.zc + p.d / 2; if (p.uso === 'firma') { expect(Math.max(...Array.from({ length: g.pos.length / 3 }, (_, i) => (g.pbr[i * 4 + 2] === 20 && g.pos[i * 3 + 1] < 4.6 ? g.pos[i * 3 + 2] : -9)))).toBeCloseTo(p.d / 2 + 1.5, 1); continue; }
      const J = janelas(p); for (const k of [1, p.n]) { const y = piso(p, k) - 0.05, front = panes(g, y, y + 3.12, (x, z, _nx, nz) => (nz > 100 && Math.abs(z - (zf - J.f)) < 0.03 ? x : null)); if (J.faixa) { expect(front.length, n).toBe(1); expect(front[0][0]).toBeCloseTo(-p.w / 2, 1); expect(front[0][1]).toBeCloseTo(p.w / 2, 1); } else { expect(front.length, `${n} ${k}`).toBe(J.F.length); front.forEach((q, i) => { expect(q[0]).toBeCloseTo(J.F[i][0], 1); expect(q[1]).toBeCloseTo(J.F[i][1], 1); }); } const side = panes(g, y, y + 3, (x, z, nx) => (nx > 100 && Math.abs(x - (p.w / 2 - 0.13)) < 0.03 ? z : null)); expect(side.length, n).toBe(J.L.length); side.forEach((q, i) => { expect(q[0]).toBeCloseTo(J.L[i][0], 1); expect(q[1]).toBeCloseTo(J.L[i][1], 1); }); }
      const door = panes(g, -0.1, 4.6, (x, z, _nx, nz) => (nz > 100 && Math.abs(z - p.porta[3]) < 0.06 ? x : null)); expect(door.some((q) => Math.abs(q[0] - p.porta[0]) < 0.06 && Math.abs(q[1] - p.porta[1]) < 0.06), `${n} door ${JSON.stringify(door)}`).toBe(true);
      // the machine room on the roof is where the lift arrives
      let x0 = 99, x1 = -99, z1 = -99; const H = teto(p); for (let i = 0; i < g.pos.length / 3; i++) { const y1 = g.pos[i * 3 + 1] - H; if (Math.abs(y1 - 2.7) > 0.03) continue; const x = g.pos[i * 3], z = g.pos[i * 3 + 2]; if (Math.abs(x - p.xk) > p.mw + 0.06 || Math.abs(z - (p.zk - p.md / 2)) > p.md / 2 + 0.06) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z1 = Math.max(z1, z); } expect((x0 + x1) / 2, n).toBeCloseTo(p.xk, 1); expect(x1 - x0).toBeCloseTo(2 * p.mw, 1); expect(z1).toBeCloseTo(p.zk, 1); void sacada;
    }
  }, 30000);
  it('plan every storey without gaps: floors to stand on, doors wide enough, furniture inside', () => {
    for (const n of NAMES) for (const s of [0.13, 0.58, 0.91]) { const p = PREDIOS[n], P = new Planta(n, p, s, nomeDe(n, 10, 20, s), 0.1); for (const k of [0, 1, 2, p.n, p.n + 1]) { const N = P.nivel(k), o = N.o, id = `${n} ${s} ${k}`; expect(o.pos.length, id).toBeGreaterThan(900); expect(o.pos.every(Number.isFinite), id).toBe(true); expect(o.idx.every((i) => i < o.pos.length / 3)).toBe(true); expect(o.caixas.concat(N.casca).every((b) => b.slice(0, 6).every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0), id).toBe(true); expect(o.col.every((v) => v >= 0 && v <= 255), id).toBe(true); const [a, z0, b, z1] = N.sala; if (k <= p.n) for (const m of o.moveis) { if (m.z > z1 + 0.05) continue; expect(m.x, `${id} ${m.n}`).toBeGreaterThan(a - 0.05); expect(m.x, `${id} ${m.n}`).toBeLessThan(b + 0.05); expect(m.z, `${id} ${m.n}`).toBeGreaterThan(z0 - 0.4); } expect(N.furos.length).toBeLessThanOrEqual(2); } }
    for (const n of NAMES) for (const b of casco(n)) expect(b[3] > 0 && b[4] > 0 && b[5] > 0, n).toBe(true);
  }, 60000);
  it('can be visited: through the door, up in the lift, into a flat, on to the roof and down again', async () => {
    const { g, c } = await street('pre_a'), E = g.predios, P = g.player, p = c.p; expect(E.casas.length).toBeGreaterThan(350); expect(E.casa).toBe(c); expect(E.nivel.k).toBe(0); expect(E.dentro).toBe(false);
    expect(walk(g, E.nivel.xd, p.porta[3] - 1.5)).toBe(true); expect(E.dentro).toBe(true); expect(Math.abs(E.L(P.walker.p).y - E.nivel.y)).toBeLessThan(0.05); expect(walk(g, p.xk, p.zk + 0.8)).toBe(true); expect(E.offer()?.name).toBeTruthy(); E.chama(); expect(run(g, 30, () => E.em === 0 && E.porta === 1)).toBe(true); expect(walk(g, p.xk, p.zk - CAB.r)).toBe(true); expect(E.cabine).toBe(true);
    const camera = g.set.camera;
    const olhos = () => {
      const q = E.L(g.cam.c.position);
      expect(g.cam.first).toBe(true);
      expect(g.cam.fixa).toBeNull();
      expect(g.cam.c.near).toBeLessThan(.1);
      expect(Math.abs(q.x - p.xk)).toBeLessThan(CAB.w);
      expect(Math.abs(q.z - p.zk + CAB.r)).toBeLessThan(CAB.d);
      expect(g.cam.c.position.y - E.y).toBeGreaterThan(1);
      expect(g.cam.c.position.y - E.y).toBeLessThan(CAB.h);
    };
    for (const modo of ['traseira', 'mapa', 'cima', 'volante', 'olhos', 'livre'] as const) {
      g.set.camera = modo;
      g.cam.update(0);
      olhos();
      expect(g.set.camera).toBe(modo);
    }
    g.set.camera = 'mapa';
    let worst = 0; const ride = (k: number) => { E.vai(k); const ok = run(g, 60, () => { olhos(); worst = Math.max(worst, Math.abs(P.walker.p.y - E.y)); return E.em === k && E.fase === 'parado' && E.porta === 1; }); expect(ok, `ride to ${k}`).toBe(true); expect(E.cabine).toBe(true); }; ride(3); expect(worst).toBeLessThan(0.06); expect(E.nivel.k).toBe(3); expect(P.y - c.i.y).toBeGreaterThan(9.5);
    const d = E.nivel.o.portas.find((q) => q.tipo === 'giro')!; expect(walk(g, p.xk, p.zk + 0.75)).toBe(true);
    expect(g.cam.first).toBe(false);
    expect(g.cam.fixa).toBe('mapa');
    expect(g.cam.c.near).toBe(.3);
    g.set.camera = camera;
    expect(walk(g, d.mx, p.zk + 0.75)).toBe(true); expect(walk(g, d.mx, d.mz + 1.1)).toBe(true); expect(Math.abs(E.L(P.walker.p).y - E.nivel.y)).toBeLessThan(0.05); run(g, 0.5); expect(E.dentro).toBe(true);
    // a wall is a wall
    walk(g, E.nivel.sala[0] - 3, d.mz + 1.1, 5); expect(E.L(P.walker.p).x).toBeGreaterThan(E.nivel.sala[0]); const w = E.W(p.xk, E.nivel.y, p.zk + 0.8); P.warp(w.x, w.y + 0.02, w.z, c.i.r + Math.PI); run(g, 0.3); E.chama(); expect(run(g, 40, () => E.em === 3 && E.porta === 1)).toBe(true); expect(walk(g, p.xk, p.zk - CAB.r)).toBe(true); ride(p.n + 1); expect(walk(g, p.xk, p.zk + 0.9)).toBe(true); expect(walk(g, p.xk + 1.6, p.zk + 1)).toBe(true); expect(P.y - c.i.y).toBeGreaterThan(teto(p) * c.i.s - 0.1); expect(P.y - c.i.y).toBeLessThan(teto(p) * c.i.s + 0.12);
    // back on the street the ground floor is there again, and far away everything is as before
    const s = Math.sin(c.i.r), k = Math.cos(c.i.r); P.warp(c.x + s * 4, g.phys.floor(c.x + s * 4, c.z + k * 4, c.i.y + 2) + 0.05, c.z + k * 4, c.i.r); run(g, 2); expect(E.nivel.k).toBe(0); P.warp(c.x + s * 4 + 200, 60, c.z + k * 4, 0); run(g, 1); expect(E.casa === c).toBe(false); expect(g.phys.floor(c.i.x, c.i.z, c.i.y + 80)).toBeGreaterThan(c.i.y + teto(p) * c.i.s - 0.1);
  }, 120000);
  it('takes the partner along in the lift, in every kind of building', async () => {
    for (const n of ['pre_c', 'pre_e', 'hot_c', 'tor_a', 'tor_c', 'sol_a', 'tor_g']) {
      const { g, c } = await street(n, n === 'sol_a' ? 'ouroalto' : n === 'tor_g' ? 'candangopolis' : 'saotelmo'), E = g.predios, P = g.player, p = c.p; g.dir!.couple('teo'); g.par!.join(); run(g, 0.5); expect(walk(g, E.nivel.xd, p.porta[3] - 1.4), n).toBe(true); const at = E.W(p.xk, E.nivel.y, p.zk + 0.8); P.warp(at.x, at.y + 0.02, at.z, c.i.r + Math.PI); g.par!.join(); run(g, 0.4); E.chama(); expect(run(g, 60, () => E.em === 0 && E.porta === 1), n).toBe(true); expect(walk(g, p.xk + 0.1, p.zk - CAB.r), n).toBe(true); const k = Math.min(p.n, 9); E.vai(k); let worst = 0; expect(run(g, 60, () => { if (E.fase === 'anda') worst = Math.max(worst, Math.abs(P.walker.p.y - E.y)); return E.em === k && E.porta === 1; }), n).toBe(true); expect(worst, n).toBeLessThan(0.05); const q = g.par!.p; expect(g.par!.away, n).toBe(false); expect(Math.abs(q.p.y - P.y), n).toBeLessThan(0.3); expect(Math.hypot(q.p.x - P.x, q.p.z - P.z), n).toBeLessThan(1.7); run(g, 3); expect(E.dentro, n).toBe(true); expect(E.nivel.k).toBe(k); for (const e of g.people) if (e.andar !== null && !e.gone) { expect(e.down, `${n} ${e.name}`).toBe(false); expect(Math.abs(e.p.y - e.andar)).toBeLessThan(0.6); }
    }
  }, 240000);
});

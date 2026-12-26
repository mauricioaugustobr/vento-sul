// Motorbikes: riding that answers at once and forgives, and getting on and off, alone or with the other half of the couple.
import { beforeAll, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import type { Game } from '../src/game/game.ts';
import { Par } from '../src/game/par.ts';
import { Bike } from '../src/physics/bike.ts';
import { LAYER, Phys, RAPIER, mask } from '../src/physics/world.ts';
import { level, newGame, run } from './headless.ts';

const deg = 180 / Math.PI;
describe('pilotagem da moto', () => {
  let P: Phys, b: Bike; const go = (s: number, f?: (t: number) => void) => { for (let t = 0; t < s; t += P.h) { f?.(t); P.one(); } };
  const set = (v: number) => { b.place(0, 0, 0, 0); b.repair(); b.b.b.setLinvel({ x: 0, y: 0, z: v }, true); for (const w of b.wheels) w.om = v / w.d.r; b.b.read(); b.box.gear = v > 5 ? 3 : 1; Object.assign(b.ctl, { gas: 0, rev: 0, steer: 0, hand: false, pitch: 0 }); };
  beforeAll(async () => { P = await Phys.flat(); b = new Bike(P, 'ferrao', 0, 0.05, 0, 0); b.occupied = b.engineOn = b.fine = true; });
  /** Radius, seconds for a quarter turn, speed kept and the greatest angle between nose and path, with the handlebars hard over. */
  const curva = (v: number) => { set(v); let yaw = 0, py = 0, d = 0, t90 = 9, slip = 0; go(4, (t) => { b.ctl.gas = b.speed < v ? 0.7 : 0; b.ctl.steer = 1; const y = b.b.yaw(), q = Math.atan2(Math.sin(y - py), Math.cos(y - py)); yaw += q; py = y; d += b.speedAbs * P.h; if (t90 > 8 && Math.abs(yaw) > Math.PI / 2) t90 = t; const V = b.b.v; slip = Math.max(slip, Math.abs(Math.atan2(V.x * b.b.l.x + V.z * b.b.l.z, b.speed)) * deg); }); return { r: d / Math.abs(yaw), t90, keep: b.speed / v, slip, lean: Math.abs(b.lean) * deg, fell: b.fallen }; };
  it('vira a esquina sem perder velocidade nem cair', () => { for (const [v, r, t] of [[4, 3.2, 1.6], [8, 5, 1.4], [14, 15, 2], [22, 36, 2.9]]) { const c = curva(v), s = `${v} m/s: ${JSON.stringify(c)}`; expect(c.fell, s).toBe(false); expect(c.r, s).toBeLessThan(r); expect(c.t90, s).toBeLessThan(t); expect(c.keep, s).toBeGreaterThan(0.85); expect(c.slip, s).toBeLessThan(9); expect(c.lean, s).toBeLessThan(50); } });
  it('um toque leve em alta velocidade só corrige o rumo', () => { set(28); let h = 0; go(3, (t) => { b.ctl.gas = 0.4; b.ctl.steer = t < 0.12 ? 1 : 0; h = b.b.yaw() * deg; }); expect(Math.abs(h)).toBeGreaterThan(0.2); expect(Math.abs(h)).toBeLessThan(6); expect(Math.abs(b.lean) * deg).toBeLessThan(1); });
  it('freia curto e em pé', () => { set(27.8); let z = 0; b.ctl.rev = 1; go(6, () => { if (!z && b.speed < 0.5) { z = b.b.p.z; b.ctl.rev = 0; } }); expect(z).toBeGreaterThan(20); expect(z).toBeLessThan(46); expect(b.fallen).toBe(false); });
  it('aguenta zigue-zague, empinada e pouso de salto', () => {
    set(18); go(6, (t) => { b.ctl.gas = 0.6; b.ctl.steer = Math.sin(t * 5) > 0 ? 1 : -1; }); expect(b.fallen).toBe(false);
    set(10); let up = 0; go(3, () => { b.ctl.gas = 1; b.ctl.pitch = 1; up = Math.max(up, Math.asin(b.b.f.y) * deg); }); expect(up).toBeGreaterThan(8); expect(b.fallen).toBe(false);
    set(20); b.b.b.setTranslation({ x: 0, y: 4.5, z: 0 }, true); b.b.read(); go(3, () => { b.ctl.gas = 0.4; }); expect(b.fallen).toBe(false); expect(b.b.u.y).toBeGreaterThan(0.9);
  });
  it('sai de ré', () => { set(0); b.ctl.rev = 1; go(2); expect(b.b.p.z).toBeLessThan(-2); });
});

describe('montar e descer', () => {
  let g: Game, X: [number, number, number], a: Auto; const P = () => g.player, par = () => g.par!; const tap = (k: 'veiculo') => { g.input.tap(k, true); run(g, 0.05); g.input.tap(k, false); };
  beforeAll(async () => { g = await newGame(); X = level(g); /* the place lies in the middle of a street: no lorry comes by */ g.traffic!.density = 0; for (const c of [...g.autos]) if (c.role === 'transito') g.scrap(c); g.spawnPlayer('teo', X[0] + 2, X[1] + 0.1, X[2], 0, {}); run(g, 0.4); g.par = new Par(g, 'nando', X[0] + 3.4, X[1] + 0.1, X[2], 0); run(g, 0.5); }, 60000);
  const moto = () => { if (a && !a.gone) { if (P().auto) P().leave(true); g.scrap(a); } a = g.auto('ferrao', X[0], X[1] + 0.05, X[2], 0, {}); run(g, 0.6); return a; };
  it('monta pelos dois lados, em pouco tempo, e a moto fica em pé', () => { for (const s of [1, -1]) { moto(); P().warp(X[0] + s * 1.6, X[1] + 0.1, X[2] - 0.4, 0); par().stay = true; par().beside(X[0] + 9, X[1] + 0.1, X[2], 0); run(g, 0.3); P().board(a, 0); let t = 0; expect(run(g, 4, () => ((t += 1 / 30), P().auto === a)), `lado ${s}`).toBe(true); expect(t, `lado ${s}`).toBeLessThan(2.6); expect(a.lado).toBe(s); run(g, 0.8); expect((a.v as Bike).fallen).toBe(false); expect(a.v.b.u.y).toBeGreaterThan(0.9); tap('veiculo'); expect(run(g, 4, () => !P().auto && !P().enter), `desce ${s}`).toBe(true); expect(P().me.down).toBeFalsy(); run(g, 0.6); expect((a.v as Bike).fallen).toBe(false); } });
  it('levanta a moto caída antes de montar', () => { moto(); (a.v as Bike).fallen = true; a.v.b.b.setRotation({ x: 0, y: 0, z: 0.64, w: 0.77 }, true); run(g, 1.2); expect(a.v.b.u.y).toBeLessThan(0.6); P().warp(X[0] + 1.7, X[1] + 0.1, X[2], 0); run(g, 0.2); P().board(a, 0); expect(run(g, 5, () => P().auto === a)).toBe(true); run(g, 0.6); expect(a.v.b.u.y).toBeGreaterThan(0.9); });
  it('sobem os dois, a moto espera, e descem os dois', () => {
    for (const s of [1, -1]) { moto(); P().warp(X[0] + s * 1.6, X[1] + 0.1, X[2], 0); par().stay = false; par().beside(X[0] + s * 3, X[1] + 0.1, X[2] - 0.6, 0); run(g, 0.4); P().board(a, 0); expect(run(g, 4, () => P().auto === a)).toBe(true); g.input.touch.my = 1; let far = 0, t = 0; const ok = run(g, 6, () => { t += 1 / 30; far = Math.max(far, Math.hypot(a.v.b.p.x - X[0], a.v.b.p.z - X[2])); return par().p.auto === a; }); g.input.touch.my = 0; expect(ok, `lado ${s}: garupa em ${t.toFixed(1)} s, a moto andou ${far.toFixed(1)} m`).toBe(true); expect(t).toBeLessThan(3.4); expect(far, 'saiu sem a garupa').toBeLessThan(6); expect(par().p.seat).toBe(1); expect(par().p.an.body).not.toBe('pe');
      g.input.tap('freio', true); run(g, 2.5); g.input.tap('freio', false); expect((a.v as Bike).fallen).toBe(false); tap('veiculo'); expect(run(g, 5, () => !P().auto && !P().enter)).toBe(true); expect(run(g, 6, () => !par().p.auto && !par().p.boarding && !par().away), `desce ${s}`).toBe(true); run(g, 0.8); const q = par().p; expect(q.down).toBeFalsy(); expect(Math.abs(q.p.y - g.phys.floor(q.p.x, q.p.z, q.p.y + 1.2))).toBeLessThan(0.4); }
  }, 60000);
  it('ninguém cai na subida, venha de onde vier', () => {
    const bad: string[] = []; for (const [x, z] of [[2.6, -1.4], [-2.2, 1.6], [0.3, -2.8], [-3.4, -0.4], [1.2, 2.6]]) { moto(); P().warp(X[0] + 1.6, X[1] + 0.1, X[2], 0); par().stay = false; par().beside(X[0] + x, X[1] + 0.1, X[2] + z, 0); run(g, 0.2); P().board(a, 0); let low = 9; const h = [0, 0, 0], c = [0, 0, 0], q = par().p; const ok = run(g, 7, () => { if (q.boarding) { q.an.r.point(4, 0, 0, 0, h); q.an.r.point(0, 0, 0, 0, c); low = Math.min(low, h[1] - c[1]); } if (q.down) { bad.push(`${x},${z}: caiu`); return true; } return q.auto === a; }); if (!ok) bad.push(`${x},${z}: não subiu`); if (low < 0.4) bad.push(`${x},${z}: cabeça a ${low.toFixed(2)} m do quadril`); P().leave(true); run(g, 1.6); } expect(bad).toEqual([]);
  }, 60000);
  it('quem corre e esbarra na moto parada não é atropelado', () => { moto(); par().stay = true; const q = g.person('p_tee', X[0] + 1.5, X[1] + 0.05, X[2], -Math.PI / 2); run(g, 0.2); let down = false; run(g, 1.6, () => { q.v.x = -4.4; q.p.x -= 4.4 / 30; down ||= !!q.down; return down; }); expect(down).toBe(false); g.dismiss(q); });
  it('encostada na parede, monta pelo lado livre', () => { moto(); const w = g.phys.w.createCollider(RAPIER.ColliderDesc.cuboid(0.1, 1.5, 2).setTranslation(X[0] + 0.75, X[1] + 1.5, X[2]).setCollisionGroups(mask(LAYER.world, 0xffff))); P().warp(X[0] + 0.3, X[1] + 0.1, X[2] - 2.4, 0); par().stay = true; run(g, 0.3); P().board(a, 0); expect(a.lado).toBe(-1); expect(run(g, 5, () => P().auto === a)).toBe(true); run(g, 0.5); expect((a.v as Bike).fallen).toBe(false); g.phys.w.removeCollider(w, true); });
});

describe('pneus', () => {
  it('têm o tamanho certo no instante em que alguém entra ou sai', async () => {
    const g = await newGame(), X = level(g); g.spawnPlayer('teo', X[0] + 2, X[1] + 0.1, X[2], 0, {}); run(g, 0.3); const F = g.fleet.body as unknown as { mat: Float32Array; vis: Uint8Array };
    /** Size on screen of every wheel of the car: length of the longest axis of its matrix. */
    const size = (a: Auto) => (a.look.wheels as unknown as { i: number }[]).map((w) => { const k = w.i * 16; return Math.max(...[0, 4, 8].map((c) => Math.hypot(F.mat[k + c], F.mat[k + c + 1], F.mat[k + c + 2]))); });
    for (const id of ['marujo', 'ferrao', 'hum']) { const a = g.auto(id, X[0], X[1] + 0.2, X[2], 0, {}); run(g, 3); const r = a.v.model.wr!; for (const on of [true, false, true, false]) { a.setHero(on); for (const s of size(a)) expect(s, `${id} ${on}`).toBeLessThan(r * 1.3); g.update(1 / 60); for (const s of size(a)) { expect(s, `${id} ${on}`).toBeLessThan(r * 1.3); expect(s, `${id} ${on}`).toBeGreaterThan(r * 0.5); } } g.scrap(a); }
  }, 60000);
});

// Falling for fun: canopies, tricks, the flying suit, the hang glider and the warm air, jumping as a couple, crates from the sky, a parachute for the car.
import { beforeAll, describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { ESTAMPAS, SALTOS, TERMICAS } from '../src/game/voolivre.ts';
import { VELAMES } from '../src/physics/walker.ts';
import { level, newGame, run } from './headless.ts';

let g: Game; const V = () => g.voo, P = () => g.player, W = () => P().walker, tap = (k: 'pular' | 'atacar' | 'mirar' | 'veiculo' | 'correr') => { g.input.tap(k, true); run(g, 0.05); g.input.tap(k, false); };
/** In the air over the sand, high up, falling. */
function solta(h = 420, x = 846, z = -60) { P().warp(x, h, z, 0); W().mode = 'queda'; W().v.y = -20; P().chute = true; run(g, 0.1); }

describe('voo livre', () => {
  beforeAll(async () => { g = await newGame(); g.spawnPlayer('teo', 185, 13.4, 354, 0, {}); g.dir = new Director(g); g.dir.load(fresh()); g.police!.clear(true); g.dir.couple('teo'); g.traffic!.density = 0; V().espera = 1e9; g.apagao.espera = 1e9; run(g, 0.5); }, 60000);

  it('has roofs to jump from, each with a target it can reach, a school and a ramp', () => {
    for (const s of SALTOS) { const q = V().topo(s), y = g.phys.floor(s.alvo[0], s.alvo[1], Math.max(0, g.ter.y(s.alvo[0], s.alvo[1])) + 3), d = Math.hypot(q.x - s.alvo[0], q.z - s.alvo[1]), h = q.y - y; expect(h, s.id).toBeGreaterThan(18); expect(d / h, `${s.id} ${d.toFixed(0)} m, ${h.toFixed(0)} m`).toBeLessThan(2.4); expect(g.sea.isWater(s.alvo[0], s.alvo[1]), s.id).toBe(false); expect(g.lay.roadDist(s.alvo[0], s.alvo[1], false), s.id).toBeGreaterThan(3); } expect(g.lay.spots.escola).toBeTruthy(); expect(g.lay.spots.rampa).toBeTruthy(); expect(V().loja(g.dir!).items().length).toBeGreaterThan(SALTOS.length + 6);
  });

  it('falls, tumbles, opens and lands, and counts the points', () => {
    solta(); const f = g.dir!.save.flags as Record<string, number>, n = f.saltos ?? 0; tap('atacar'); expect(V().S!.giro).toBeTruthy(); expect(run(g, 2, () => !V().S?.giro)).toBe(true); tap('mirar'); run(g, 1.2); expect(V().S!.truques).toBe(2); expect(V().S!.pts).toBeGreaterThan(200); expect(W().v.y).toBeLessThan(-30); tap('pular'); expect(W().mode).toBe('paraquedas'); run(g, 3); expect(W().v.y).toBeGreaterThan(-9); g.input.touch.my = -1; expect(run(g, 160, () => W().mode === 'chao' || W().mode === 'agua')).toBe(true); g.input.touch.my = 0; run(g, 1); expect(P().me.hp).toBe(P().me.max); expect(f.saltos).toBe(n + 1); expect(f.melhorSalto).toBeGreaterThan(200); expect(V().S).toBeNull();
  }, 60000);

  it('glides three metres for each metre down with the wings of the suit', () => {
    const f = g.dir!.save.flags as Record<string, number>; solta(600, 846, 300); g.input.tap('correr', true); run(g, 2); expect(W().asas).toBe(0); f.asas = 1; run(g, 4); expect(W().asas).toBe(1); const a = { ...P().pos }; run(g, 4); const b = P().pos, r = Math.hypot(b.x - a.x, b.z - a.z) / (a.y - b.y); expect(r).toBeGreaterThan(2.3); expect(r).toBeLessThan(4.5); g.input.tap('correr', false); run(g, 1); tap('pular'); expect(W().mode).toBe('paraquedas'); P().warp(185, 13.4, 354, 0); run(g, 0.3);
  });

  it('flies the hang glider off the ramp, and climbs where the vultures circle', () => {
    g.env.setTime(12); g.env.set('limpo', true); run(g, 0.3); const s = g.lay.spots.rampa; P().warp(s.x - Math.sin(s.r) * 2.4, s.y + 1.4, s.z - Math.cos(s.r) * 2.4, s.r); run(g, 0.5); const o = V().offer(); expect(o).toBeTruthy(); o!.use(); expect(W().velame).toBe(VELAMES.asa); const x0 = P().x; run(g, 9); expect(W().mode).toBe('paraquedas'); expect(P().x - x0).toBeGreaterThan(70); expect(V().altura()).toBeGreaterThan(15); expect(P().me.an.body).toBe('asa');
    const [cx, cz] = TERMICAS[1]; expect(V().sobe(cx, 180, cz)).toBeGreaterThan(2); expect(V().sobe(cx + 400, 180, cz)).toBeLessThan(1.2); W().p.x = cx - 11; W().p.y = 170; W().p.z = cz - 19; W().p0 = { ...W().p }; g.input.touch.mx = 1; run(g, 20); g.input.touch.mx = 0; expect(P().y).toBeGreaterThan(185); W().p.y = g.phys.floor(P().x, P().z, 400) + 3; W().p0 = { ...W().p }; W().v.y = -1; expect(run(g, 30, () => W().mode === 'chao' || P().me.down)).toBe(true); run(g, 0.2); expect(W().velame).toBe(VELAMES.quadrado); expect(W().firme).toBe(false);
  }, 60000);

  it('jumps as a couple, and both arrive', () => {
    g.par!.stay = false; run(g, 12, () => !P().me.down); const s = SALTOS[0]; V().leveAoTopo(s); run(g, 2.2); expect(P().y).toBeGreaterThan(20); expect(Math.hypot(g.par!.p.p.x - P().x, g.par!.p.p.z - P().z)).toBeLessThan(4); g.input.touch.my = 1; run(g, 0.1); tap('correr'); let caiu = false; const viu: string[] = []; for (let i = 0; i < 9 && !caiu; i++) { caiu = run(g, 0.7, () => W().mode === 'queda'); viu.push(`${W().mode} ${P().x.toFixed(1)} ${P().y.toFixed(1)} ${P().z.toFixed(1)} v${W().v.y.toFixed(1)}`); if (!caiu && W().mode === 'chao') tap('pular'); } expect(caiu, viu.join(' | ')).toBe(true); g.input.touch.my = 0; run(g, 0.4); expect(V().dupla?.p === g.par!.p).toBe(true); expect(g.par!.p.an.body).toBe('queda'); run(g, 1.2); expect(Math.hypot(g.par!.p.p.x - P().x, g.par!.p.p.y - P().y, g.par!.p.p.z - P().z)).toBeLessThan(14); tap('pular'); run(g, 3); expect(V().dupla!.open).toBe(true); expect(g.par!.p.an.body).toBe('paraquedas');
    expect(run(g, 220, () => V().dupla === null && W().mode !== 'paraquedas')).toBe(true); run(g, 2); run(g, 1); expect(g.par!.away || Math.abs(g.par!.p.p.y - g.phys.floor(g.par!.p.p.x, g.par!.p.p.z, g.par!.p.p.y + 1)) < 0.4).toBe(true); expect(g.par!.p.an.body).not.toBe('queda');
  }, 90000);

  it('lets a crate come down and be opened', () => {
    P().warp(185, 13.4, 354, 0); run(g, 0.5); let ok = false; for (let i = 0; i < 12 && !ok; i++) { g.cam.yaw = i * 0.6; ok = V().manda(); } expect(ok).toBe(true); const C = V().caixa!; expect(C.y - C.chao).toBeCloseTo(150, 0); expect(run(g, 40, () => C.y === C.chao)).toBe(true); P().warp(C.x + 1.2, C.chao + 0.1, C.z, 0); run(g, 0.3); const o = V().offer(); expect(o).toBeTruthy(); o!.use(); expect(V().caixa).toBeNull(); run(g, 1);
  }, 60000);

  it('slows a falling car', () => {
    const [x, y, z] = level(g), a = g.auto('hum', x, y + 90, z, 0, {}); P().warp(x + 4, y + 90, z, 0); P().sitIn(a, 0); a.v.b.b.setLinvel({ x: 0, y: -4, z: 0 }, true); (g.dir!.save.flags as Record<string, number>).paracarro = 1; run(g, 1.2); tap('pular'); expect(V().carro?.a === a).toBe(true); run(g, 3); expect(a.v.b.v.y).toBeGreaterThan(-9); expect(a.v.b.v.y).toBeLessThan(-3); expect(run(g, 30, () => V().carro === null)).toBe(true); run(g, 1); expect(a.v.dead).toBe(false); expect(P().me.dead).toBe(false); expect(ESTAMPAS.length).toBe(6);
  }, 60000);
});

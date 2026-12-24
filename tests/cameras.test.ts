// The eight cameras: each one shows what its name promises, changes with the same key and never shakes.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { seatsOf } from '../src/actors/auto.ts';
import { VISTAS, type Vista } from '../src/core/settings.ts';
import type { Game } from '../src/game/game.ts';
import { MODEL } from '../src/physics/specs.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, X: [number, number, number], meu: Auto | null = null; const P = () => g.player, C = () => g.cam, I = () => g.input as unknown as { down: Set<string>; hit: Set<string>; device: string }, usa = (v: Vista, t = 2.5) => { g.set.camera = v; run(g, t); };
const senta = (id: string, yaw = 0): Auto => { P().leave(true); g.scrap(meu); meu = null; const a = (meu = g.auto(id, X[0], X[1] + 0.9, X[2], yaw)); run(g, 0.4); P().sitIn(a, 0); run(g, 0.3); return a; };
/** The camera in the frame of the vehicle: left, up, forward. */
const local = (a: Auto) => { const b = a.v.b, x = C().pos.x - a.p.x, y = C().pos.y - a.p.y, z = C().pos.z - a.p.z; return [x * b.l.x + y * b.l.y + z * b.l.z, x * b.u.x + y * b.u.y + z * b.u.z, x * b.f.x + y * b.f.y + z * b.f.z]; };
beforeEach(() => { if (g) I().down.clear(); });
beforeAll(async () => { g = await newGame(); X = level(g); g.spawnPlayer('teo', X[0], X[1] + 0.1, X[2], 0); I().device = 'teclado'; g.set.camera = 'livre'; run(g, 0.5); }, 60000);

it('a tecla da câmera passa pelas oito e volta para a livre', () => { const v: string[] = []; g.set.camera = 'livre'; for (let i = 0; i < VISTAS.length; i++) { g.input.tap('camera', true); run(g, 0.05); g.input.tap('camera', false); run(g, 0.05); v.push(g.set.camera); } expect(VISTAS.length).toBe(8); expect(v).toEqual(['olhos', 'volante', 'traseira', 'perto', 'longe', 'cima', 'mapa', 'livre']); });

describe('volante', () => {
  for (const id of ['marujo', 'hum', 'vendaval', 'circular', 'apressado', 'duna', 'ferrao', 'arraia', 'andorinha', 'beijaflor']) it(`mostra a estrada, o painel e as mãos: ${id}`, () => {
    const a = senta(id), s = seatsOf(id)[0].p, m = MODEL[id]; usa('volante', 1.2); const [x, y, z] = local(a), b = a.v.b, d = C().dir; expect(Math.abs(x - s[0]), 'de lado').toBeLessThan(0.3); expect(y - s[1], 'altura dos olhos').toBeGreaterThan(0.35); expect(y - s[1], 'altura dos olhos').toBeLessThan(1.75); if (['marujo', 'hum', 'vendaval'].includes(id)) expect(y, 'abaixo do teto').toBeLessThan(m.H - 0.05); expect(z - s[2], 'na frente do encosto').toBeGreaterThan(-0.45); expect(d.x * b.f.x + d.y * b.f.y + d.z * b.f.z, 'olha para a frente').toBeGreaterThan(id === 'ferrao' ? 0.86 : 0.9); expect(d.x * b.u.x + d.y * b.u.y + d.z * b.u.z, 'um pouco para baixo').toBeLessThan(-0.05); expect(C().dentro).toBe(true);
  });
  it('o volante gira com as mãos, e o olhar volta para a estrada sozinho', () => {
    const a = senta('marujo'); usa('volante', 0.8); const q = a.look.parts.find((p) => p.role === 'volante')!; expect(q).toBeTruthy(); const M = () => [...q.b.mat.slice(q.i * 16, q.i * 16 + 3)], r0 = M(); I().down.add('KeyW'); run(g, 1.6); I().down.add('KeyA'); run(g, 0.7); const r1 = M(), dot = r0[0] * r1[0] + r0[1] * r1[1] + r0[2] * r1[2]; expect(Math.abs(a.steer)).toBeGreaterThan(0.25); expect((a as unknown as { pose: { volante: number } }).pose.volante * a.steer).toBeGreaterThan(0); expect(dot).toBeLessThan(0.995); I().down.clear(); run(g, 1); const cam = C() as unknown as { vy: number }; cam.vy = 1.4; C().idle = 0; run(g, 0.4); expect(Math.abs(cam.vy)).toBeGreaterThan(1); run(g, 3.2); expect(Math.abs(cam.vy)).toBeLessThan(0.05);
  });
  it('a pé, vira a câmera livre', () => { P().leave(true); run(g, 0.5); usa('volante', 0.6); expect(C().volante).toBe(false); expect(C().fixa).toBeNull(); expect(Math.hypot(C().pos.x - P().x, C().pos.z - P().z)).toBeGreaterThan(1.2); });
});

it('um pouco atrás: colada na traseira, mais perto que as outras', () => {
  for (const id of ['marujo', 'ferrao', 'apressado']) { const a = senta(id); I().down.add('KeyW'); usa('traseira', 2.5); const [x, , z] = local(a), vao = -z - MODEL[id].L / 2; expect(Math.abs(x), id).toBeLessThan(0.7); expect(vao, id).toBeGreaterThan(1); expect(vao, id).toBeLessThan(id === 'apressado' ? 7 : 3.6); const d = C().pos.distanceTo(a.p as never); usa('perto', 2); I().down.clear(); if (id !== 'apressado') expect(C().pos.distanceTo(a.p as never), id).toBeGreaterThan(d); /* behind a lorry it has to climb over the roof */ run(g, 1.2); }
});

it('mapa: lá do alto, reto para baixo e com o norte em cima, a pé e de carro', () => {
  const alto = () => C().pos.y - P().y, reto = () => { expect(C().dir.y).toBeLessThan(-0.99); expect(Math.cos(C().yaw)).toBeLessThan(-0.99); expect(Math.hypot(C().pos.x - P().x, C().pos.z - P().z)).toBeLessThan(alto() * 0.12); }; P().leave(true); run(g, 0.5); usa('mapa', 4); expect(alto()).toBeGreaterThan(50); reto(); senta('marujo'); usa('mapa', 4); expect(alto()).toBeGreaterThan(75); reto(); const antes = alto(); I().down.add('KeyW'); run(g, 6); expect(alto()).toBeGreaterThan(antes + 8); I().down.clear(); run(g, 1);
});

it('nenhuma treme com o carro andando', () => {
  const reta = g.net.lanes.map((l, i) => ({ i, l })).filter(({ l }) => l.edge >= 0 && !g.net.edges[l.edge].bridge && l.len > 85).find(({ i, l }) => { const A = g.net.laneAt(i, 8), B = g.net.laneAt(i, l.len - 8); return A[3] * B[3] + A[4] * B[4] > 0.998 && Math.abs(A[1] - B[1]) < 3; })!; expect(reta).toBeTruthy(); const o = g.net.laneAt(reta.i, 8), X0 = X, yaw = Math.atan2(o[3], o[4]); X = [o[0], o[1], o[2]];
  for (const v of ['volante', 'traseira', 'perto', 'longe', 'cima', 'mapa'] as Vista[]) { const a = senta('marujo', yaw); I().down.add('KeyW'); usa(v, 2.2); let u: number[] | null = null, w: number[] | null = null, pior = 0; for (let i = 0; i < 90; i++) { run(g, 1 / 60); const q = v === 'mapa' || v === 'cima' ? [C().pos.x - a.p.x, C().pos.y - a.p.y, C().pos.z - a.p.z] : local(a); if (u && w) pior = Math.max(pior, Math.hypot(...q.map((k, j) => k - 2 * u![j] + w![j]))); w = u; u = q; } I().down.clear(); expect(pior, v).toBeLessThan(v === 'mapa' || v === 'cima' ? 0.12 : 0.05); } X = X0;
});

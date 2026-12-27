// The sky of free roam: it changes by itself, it keeps still during missions, it rains every afternoon in Nazarém, and there ripe mangoes fall from the trees.
import { expect, it, vi } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { newGame, run } from './headless.ts';

vi.stubGlobal('localStorage', { getItem: () => null, setItem() {}, removeItem() {} });
async function livre(id: string, x?: number, z?: number) { const g = await newGame({}, 60, id), s = g.lay.spots.zefa, px = x ?? s.x, pz = z ?? s.z; g.spawnPlayer('teo', px, g.phys.floor(px, pz, 60) + 0.1, pz, 0); g.dir = new Director(g); const v = fresh(); v.cidade = id; v.x = px; v.y = g.player.y; v.z = pz; g.dir.load(v); run(g, 0.5); return g; }

it('changes the weather by itself, and not while a mission is on', async () => {
  const g = await livre('saotelmo'), D = g.dir!, vistos = new Set<string>(); (D as unknown as { run: unknown }).run = null; const passa = (h: number) => { for (let k = 0; k < h * 4; k++) { g.env.setTime(g.env.time + 0.25); if (g.env.time < 0.25) g.env.day++; (D as unknown as { ceu: () => void }).ceu(); vistos.add(g.env.weather); } };
  passa(96); expect(vistos.size).toBeGreaterThan(2); g.env.set('limpo', true); (D as unknown as { run: unknown }).run = {}; vistos.clear(); passa(48); expect([...vistos]).toEqual(['limpo']); (D as unknown as { run: unknown }).run = null;
}, 60000);

it('rains every afternoon in Nazarém', async () => {
  const g = await livre('nazarem'), D = g.dir as unknown as { ceu: () => void }; for (let dia = 0; dia < 3; dia++) { g.env.setTime(14.6); D.ceu(); expect(g.env.weather).toBe('chuva'); g.env.setTime(15.8); D.ceu(); expect(g.env.weather).toBe('limpo'); g.env.day++; }
}, 60000);

it('drops mangoes from the trees, and one can eat them', async () => {
  const g = await livre('nazarem'), p = [...g.lay.plants, ...g.lay.inst].filter((i) => i.n === 'arv_mg'); expect(p.length).toBeGreaterThan(80); const B = g.bichos as unknown as { frutas: { x: number; y: number; z: number; chao: number; t: number }[] }, P = g.player; g.env.setTime(10);
  const q = p.find((i) => g.lay.roadDist(i.x, i.z) > 6 && g.phys.floor(i.x + 1.6, i.z, i.y + 2) < i.y + 0.5)!; P.warp(q.x + 1.6, g.phys.floor(q.x + 1.6, q.z, q.y + 2) + 0.05, q.z, 0); let n = 0; for (let k = 0; k < 160 && !B.frutas.some((f) => f.y <= f.chao + 0.01 && f.t > 0.6); k++) { run(g, 0.5); n = Math.max(n, B.frutas.length); } expect(n).toBeGreaterThan(0);
  const f = B.frutas.find((e) => e.y <= e.chao + 0.01)!; expect(f).toBeTruthy(); P.me.hp = 50; P.warp(f.x, g.phys.floor(f.x, f.z, f.chao + 1.6) + 0.05, f.z, 0); run(g, 0.4); expect(P.me.hp).toBeGreaterThan(55); expect(B.frutas.includes(f)).toBe(false);
}, 90000);

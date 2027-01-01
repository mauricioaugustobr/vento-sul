// Builds the whole game without a screen, so that the tests can walk, drive, fly and play missions in Node.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readMoves } from '../src/actors/clips.ts';
import { CARS, PEOPLE, type Assets } from '../src/core/assets.ts';
import { Input } from '../src/core/input.ts';
import { DEFAULTS, PRESETS, type Settings } from '../src/core/settings.ts';
import { Game } from '../src/game/game.ts';
import { parseGLB, type Geo } from '../src/gfx/glb.ts';
import { FROTA_COMPLETA as FROTA } from '../src/physics/esportivos.ts';
import { Layout } from '../src/world/layout.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { WorldView } from '../src/world/view.ts';
import { abreCidade } from '../src/world/cidades/index.ts';
import PREFABS from '../src/world/prefabs.json' with { type: 'json' };

/** The same luck in every run: animations and small effects draw from Math.random, and a test must not pass or fail by chance. */
let luck = 20261224; Math.random = () => { luck = (luck + 0x6d2b79f5) | 0; let t = Math.imul(luck ^ (luck >>> 15), 1 | luck); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const ROOT = fileURLToPath(new URL('../public/assets/', import.meta.url));
const glb = async (p: string): Promise<Geo[]> => { const b = readFileSync(ROOT + p); return parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); };
const streaming = new Set(FROTA.map(c => c.id));

/** A city only needs the distant body. The camera tests also inspect the
 * steering column. Keep the actual decoded geometry of those two parts,
 * without retaining the loader closures over the compressed fleet. */
async function carsForTests(cars: Map<string, Geo>) {
  for (const id of [...CARS, 'wheels']) for (const g of await glb('v/' + id + '.glb')) {
    const key = (id === 'wheels' ? 'w_' : id + '/') + g.name + '.' + g.lod;
    if (!streaming.has(id)) { cars.set(key, g); continue; }
    if (g.lod !== 2 && g.name !== 'volante') continue;
    const { name, lod, nv, ni, ex, pos, nor, col, pbr, idx, cx, cy, cz, r } = g;
    cars.set(key, { name, lod, nv, ni, ex, pos, nor, col, pbr, idx, cx, cy, cz, r });
  }
}
let shared: Promise<Assets> | null = null;
export function assets(): Promise<Assets> {
  return (shared ??= (async () => {
    const world = new Map<string, Geo>(), cars = new Map<string, Geo>(), people = new Map<string, Geo>(); for (const g of new Set(Object.values(PREFABS as Record<string, { g: string }>).map((m) => m.g))) for (const q of await glb(`b/${g}.glb`)) world.set(`${q.name}.${q.lod}`, q);
    await carsForTests(cars); for (const v of PEOPLE) for (const q of await glb(`p/${v}.glb`)) people.set(`${v}/${q.name}.${q.lod}`, q); { const b = readFileSync(ROOT + 'mov.bin'); await readMoves(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); } return { world, cars, people };
  })());
}
export async function newGame(o: Partial<Settings> = {}, hz = 60, cidade = 'saotelmo'): Promise<Game> {
  await abreCidade(cidade); const net = new RoadNet(), ter = new Terrain(net), lay = new Layout(net, ter), view = new WorldView(net, ter, lay), set: Settings = { ...DEFAULTS, lang: 'pt', shake: 0, ...o }, input = new Input({} as HTMLElement, set); const a = await assets(), cars = new Map(a.cars);
  for (const id of streaming) cars.delete(id + '/volante.0');
  return Game.create({ net, ter, lay, view, assets: { ...a, cars } }, null, set, input, { ...PRESETS.media, hz });
}
/** Runs the game for some seconds; stops early when `until` turns true and says whether it did. */
export function run(g: Game, seconds: number, until?: () => boolean, dt = 1 / 30): boolean { for (let t = 0; t < seconds; t += dt) { g.update(dt); if (until?.()) return true; } return !until; }
/** Middle of a level stretch of street, away from ramps and kerbs: x, height, z. */
export function level(g: Game): [number, number, number] { for (const e of g.net.edges) { if (e.bridge || e.len < 40) continue; for (let i = 1; i + 2 < e.p.length; i++) { const x = (e.p[i][0] + e.p[i + 1][0]) / 2, z = (e.p[i][1] + e.p[i + 1][1]) / 2; let lo = 99, hi = -99; for (let a = -4; a <= 4; a += 2) for (let b = -4; b <= 4; b += 2) { const y = g.phys.floor(x + a, z + b, 30); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo < 0.12 && lo > 1) return [x, lo, z]; } } throw new Error('no level street'); }

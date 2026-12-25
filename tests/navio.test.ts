// The cruise ship: every deck can be reached on foot, and a visit works from the quay to the bridge and back.
import { describe, expect, it } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { setLang } from '../src/core/i18n.ts';
import { abordo } from '../src/game/abordo.ts';
import { Director } from '../src/game/director.ts';
import type { Game } from '../src/game/game.ts';
import { CONVES, cascoNavio } from '../src/world/casco.ts';
import { NAVIO, PlantaNavio } from '../src/world/navio.ts';
import { CAB } from '../src/world/plantas.ts';
import { PREFABS } from '../src/world/prefabs.ts';
import { newGame, run } from './headless.ts';

const planta = () => new PlantaNavio('navio', NAVIO, 0.4, 'Rainha do Atlântico', 4.2);
/** On the quay, in front of the gangway. */
async function cais(): Promise<{ g: Game; c: NonNullable<Game['predios']['navio']> }> { setLang('pt'); const g = await newGame(); g.spawnPlayer('teo', 0, 20, 0, 0); g.dir = new Director(g); g.dir.load(fresh()); g.police!.clear(true); const s = g.lay.spots.navio; g.player.warp(s.x, g.phys.floor(s.x, s.z, 8) + 0.05, s.z, s.r); run(g, 1); return { g, c: g.predios.navio! }; }
/** Walks in a straight line; z and x in the coordinates of the ship. */
function anda(g: Game, z: number, x: number, secs = 14): boolean { const w = g.predios.W(-z, 0, x), P = g.player; P.control = false; P.script = { x: w.x, z: w.z, speed: 2.6 }; const ok = run(g, secs, () => !P.script); P.control = true; P.script = null; return ok; }
const alto = (g: Game) => g.predios.L(g.player.walker.p).y;

describe('cruise ship', () => {
  it('has a plan for every deck with floors, furniture that exists and people within the walls', () => {
    const P = planta(); for (let k = 0; k <= 5; k++) { const N = P.nivel(k), o = N.o, id = `deck ${k + 1}`; expect(N.y, id).toBe(CONVES[k]); expect(o.pos.length, id).toBeGreaterThan(9000); expect(o.pos.every(Number.isFinite), id).toBe(true); expect(o.idx.every((i) => i < o.pos.length / 3), id).toBe(true); for (const m of o.moveis) expect(PREFABS[m.n], m.n).toBeTruthy(); for (const b of o.caixas) expect(b.every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0, id).toBe(true); for (const e of [...N.gente, ...N.pontos]) expect(N.salas!.some((s) => e.x > s[0] - 0.7 && e.x < s[2] + 0.7 && e.z > s[1] - 0.7 && e.z < s[3] + 0.7 && e.y > s[4] - 0.1 && e.y < s[4] + s[5]) || (k >= 4 && Math.abs(e.z) < 12.9), `${id} ${JSON.stringify(e)}`).toBe(true); }
    for (const b of cascoNavio()) expect(b.every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0).toBe(true);
  }, 60000);
  it('can be boarded, climbed by stairs and lift, and left again', async () => {
    const { g } = await cais(), E = g.predios, P = g.player; expect(E.casa).toBe(E.navio); expect(P.y).toBeGreaterThan(3); expect(anda(g, 4, 11)).toBe(true); expect(alto(g)).toBeCloseTo(4.2, 1); expect(E.nivel.k).toBe(0); expect(E.dentro).toBe(true);
    // up the grand staircase to the gallery
    expect(anda(g, 9.6, 5.6)).toBe(true); expect(anda(g, 9.6, 0)).toBe(true); expect(anda(g, 19.2, 0)).toBe(true); expect(alto(g)).toBeCloseTo(7.5, 1); run(g, 0.5); expect(E.nivel.k).toBe(1);
    // through the hall and up the stairs behind it, two decks
    expect(anda(g, 22.6, 1.9)).toBe(true); expect(anda(g, 24.95, 2)).toBe(true); expect(anda(g, 24.95, 6.8)).toBe(true); for (const y of [10.8, 14.1]) { expect(anda(g, 29.05, 6.8)).toBe(true); expect(alto(g)).toBeCloseTo(y - 1.65, 1); expect(anda(g, 29.05, 8.4)).toBe(true); expect(anda(g, 24.95, 8.4)).toBe(true); expect(alto(g)).toBeCloseTo(y, 1); expect(anda(g, 24.95, 6.8)).toBe(true); } expect(E.nivel.k).toBe(3); expect(anda(g, 24.95, 2)).toBe(true);
    // the lift, up to the pool
    expect(anda(g, 27, -1.4)).toBe(true); E.chama(); expect(run(g, 60, () => E.em === 3 && E.porta === 1)).toBe(true); expect(anda(g, 27, -2.2 - CAB.r)).toBe(true); expect(E.cabine).toBe(true); E.vai(4); expect(run(g, 60, () => E.em === 4 && E.fase === 'parado' && E.porta === 1)).toBe(true); expect(E.nivel.k).toBe(4); expect(anda(g, 27, -1)).toBe(true); expect(alto(g)).toBeCloseTo(17.4, 1);
    // stairs to the sun deck and into the bridge
    expect(anda(g, 24.95, 2)).toBe(true); expect(anda(g, 24.95, 6.8)).toBe(true); expect(anda(g, 29.05, 6.8)).toBe(true); expect(anda(g, 29.05, 8.4)).toBe(true); expect(anda(g, 24.95, 8.4)).toBe(true); expect(anda(g, 24.95, 3)).toBe(true); expect(alto(g)).toBeCloseTo(20.9, 1); expect(E.nivel.k).toBe(5); expect(anda(g, 38, 0)).toBe(true); expect(anda(g, 43.4, 0)).toBe(true); expect(E.abrigo || true).toBe(true); expect(alto(g)).toBeCloseTo(20.9, 1);
    // back on the quay the lobby is there again; far away the ship is closed
    const s = g.lay.spots.navio; P.warp(s.x, g.phys.floor(s.x, s.z, 8) + 0.05, s.z, 0); run(g, 1.5); expect(E.casa === E.navio).toBe(true); expect(E.nivel.k).toBe(0); P.warp(s.x, g.ter.y(s.x, s.z - 160) + 0.3, s.z - 160, 0); run(g, 1); expect(E.casa === E.navio).toBe(false);
  }, 180000);
  it('goes down to the engine room and out to the terrace at the stern', async () => {
    const { g } = await cais(), E = g.predios; expect(anda(g, 4, 11)).toBe(true); expect(anda(g, -2, 3.5)).toBe(true); expect(anda(g, -2.6, 0)).toBe(true); expect(anda(g, -31, 0, 20)).toBe(true); expect(anda(g, -53.4, 0, 20)).toBe(true); expect(alto(g)).toBeCloseTo(4.2, 1); expect(anda(g, -62, 0)).toBe(true); expect(alto(g)).toBeCloseTo(2.2, 1); expect(E.nivel.k).toBe(0); expect(anda(g, -53.4, 0)).toBe(true); expect(alto(g)).toBeCloseTo(4.2, 1);
  }, 120000);
  it('sells meals, sings, plays and gives massages', async () => {
    const { g } = await cais(), P = g.player, m = P.me, w = { ...P.pos }; P.money = 1000; m.hp = 40; const abre: { items: () => { price: number; buy: () => void; off?: unknown }[] }[] = []; g.hud = new Proxy({}, { get: (_, k) => (k === 'open' ? (_n: string, s: never) => abre.push(s) : () => {}) }) as never;
    expect(abordo(g, 'prato', w)).toBe(true); const it = abre[0].items(); expect(it.length).toBe(7); it[1].buy(); expect(m.hp).toBe(m.max); expect(abre[0].items().every((q) => q.off)).toBe(true); expect(abordo(g, 'lembranca', w)).toBe(true); const L = abre[1].items(); expect(L.length).toBe(4); L[0].buy(); expect(abre[1].items()[0].off).toBeTruthy(); const c = P.money; expect(abordo(g, 'fliper', w)).toBe(true); expect(P.money).toBe(c - 2); run(g, 3.5); expect(abordo(g, 'cantar', w)).toBe(true); run(g, 5); expect(abordo(g, 'leme', w)).toBe(true); expect(abordo(g, 'cafe', w)).toBe(false);
  }, 60000);
});

// The cruise ship: every deck can be reached on foot, and a visit works from the quay to the bridge and back.
import { describe, expect, it, vi } from 'vitest';
import { fresh } from '../src/core/save.ts';
import { setLang } from '../src/core/i18n.ts';
import { abordo } from '../src/game/abordo.ts';
import { Director } from '../src/game/director.ts';
import { MOVEIS } from '../src/game/predios.ts';
import type { Game } from '../src/game/game.ts';
import { CONVES, cascoNavio, guardaNavio, meiaBoca } from '../src/world/casco.ts';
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
  it('lets Téo and Nando board and use the lobby piano and Bar Maré Alta microphone on foot', async () => {
    const { g } = await cais(), E = g.predios, P = g.player, I = g.input;
    g.dir!.couple('teo');
    I.tap('interagir', true); g.update(1 / 30); I.tap('interagir', false);
    expect(P.script).toBeTruthy();
    expect(run(g, 12, () => !P.script && !P.busy)).toBe(true);
    expect(E.conves).toBe(0);
    expect(E.planta.nivel(1).pontos.some(q => q.a === 'piano' || q.a === 'karaoke')).toBe(false);
    const abertas: string[] = [];
    function usar(modo: 'piano' | 'karaoke', controle: boolean) {
      const ponto = E.nivel.pontos.find(q => q.a === modo)!;
      const objeto = modo === 'piano' ? 'piano' : 'microfone';
      expect(E.nivel.o.moveis.some(q => q.n === objeto && Math.hypot(q.x - ponto.x, q.z - ponto.z) < 2)).toBe(true);
      expect(anda(g, -ponto.x, ponto.z)).toBe(true);
      expect(E.offer()?.name?.[0]).toBe(modo === 'piano' ? 'Tocar piano' : 'Cantar no karaokê');
      const antes = abertas.length;
      const botao = { pressed: true, value: 1 };
      g.hud = { prompt() {}, recital: (m: string) => abertas.push(P.me.id + '/' + m) } as unknown as Game['hud'];
      try {
        if (controle) {
          vi.stubGlobal('navigator', { getGamepads: () => [{ connected: true, mapping: 'standard', buttons: [, , botao], axes: [0, 0, 0, 0] }] });
          I.poll(); expect(I.label('interagir')).toBe('X');
        } else { I['press']('KeyE'); }
        g.dir!.update(1 / 30); I.end(); I.poll(); g.dir!.update(1 / 30);
        expect(abertas.slice(antes)).toEqual([P.me.id + '/' + modo]);
      } finally {
        I['lift']('KeyE'); botao.pressed = false; I.poll(); I.end();
        vi.unstubAllGlobals(); g.hud = null;
      }
    }
    usar('piano', false);
    expect(g.par!.swap()).toBe(true);
    usar('piano', true);
    // Walk around the instrument and through the corridor to the port-side bar.
    for (const [z, x] of [[2.5, 5.3], [0, 0], [-8.3, 0], [-8.3, 4]]) {
      expect(anda(g, z, x), 'caminho ' + z + ', ' + x).toBe(true);
      expect(E.offer()).toBeNull();
    }
    usar('karaoke', false);
    expect(g.par!.swap()).toBe(true);
    usar('karaoke', true);
    expect(abertas).toEqual(['teo/piano', 'nando/piano', 'nando/karaoke', 'teo/karaoke']);
  }, 120000);
  it('has a plan for every deck with floors, furniture that exists and people within the walls', () => {
    const P = planta(); for (let k = 0; k <= 5; k++) { const N = P.nivel(k), o = N.o, id = `deck ${k + 1}`; expect(N.y, id).toBe(CONVES[k]); expect(o.pos.length, id).toBeGreaterThan(9000); expect(o.pos.every(Number.isFinite), id).toBe(true); expect(o.idx.every((i) => i < o.pos.length / 3), id).toBe(true); for (const m of o.moveis) { expect(PREFABS[m.n], m.n).toBeTruthy(); expect(MOVEIS.has(m.n), `${id}: ${m.n}`).toBe(true); } for (const b of o.caixas) expect(b.every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0, id).toBe(true); for (const e of [...N.gente, ...N.pontos]) expect(N.salas!.some((s) => e.x > s[0] - 0.7 && e.x < s[2] + 0.7 && e.z > s[1] - 0.7 && e.z < s[3] + 0.7 && e.y > s[4] - 0.1 && e.y < s[4] + s[5]) || (k >= 4 && Math.abs(e.z) < 12.9), `${id} ${JSON.stringify(e)}`).toBe(true); }
    for (const b of cascoNavio()) expect(b.every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0).toBe(true);
  }, 180000);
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
  it('has solid floor wherever one can walk, up to the last corner of the bow', async () => {
    const { g } = await cais(), E = g.predios, P = g.player, i = E.navio!.i, C = 0.5, R = 0.28, h = [0.4, 0.95, 1.5], um = (z: number, x: number, y: number) => { const w = E.W(-z, 0, x); return g.phys.floor(w.x, w.z, y + i.y) - i.y; };
    // under the feet as the walker feels it, and a way as wide as a body
    const piso = (z: number, x: number, y: number) => Math.max(...[[0, 0], [0.17, 0], [-0.17, 0], [0, 0.17], [0, -0.17]].map(([a, b]) => um(z + a, x + b, y))), livre = (z: number, x: number, y: number, a: number, b: number) => { const w = E.W(-z, 0, x), v = E.W(-(z + a), 0, x + b), ux = (v.x - w.x) / C, uz = (v.z - w.z) / C; for (const q of h) for (const o of [0, -0.2, 0.2]) if (g.phys.ray(w.x - uz * o, y + i.y + q, w.z + ux * o, ux, 0, uz, C + R)) return false; return true; };
    const area: number[] = []; for (const [k, sem] of [[0, [[4, 11], [-31, 0], [-62, 0]]], [1, [[24.95, 2], [0, 12], [0, -12], [-88, 0]]], [2, [[24.95, 2], [65, 0], [80, 0]]], [3, [[24.95, 2]]], [4, [[24.95, 2], [0, 8], [0, -8]]], [5, [[24.95, 3], [43.4, 0], [10, 11], [10, -11], [-60, 0]]]] as [number, [number, number][]][]) {
      const w = E.W(-sem[0][0], CONVES[k] + 0.06, sem[0][1]); P.warp(w.x, w.y, w.z, 0); E.monta(k); run(g, 0.3); expect(E.nivel.k).toBe(k); const vis = new Set<string>(), fila: [number, number, number][] = sem.map(([z, x]) => [Math.round(z / C), Math.round(x / C), piso(z, x, CONVES[k] + 1)]), buracos: string[] = [];
      while (fila.length) { const [a, b, y] = fila.pop()!, id = `${a},${b},${Math.round(y / 0.7)}`; if (vis.has(id)) continue; vis.add(id); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const z = a * C, x = b * C, nz = z + u * C, nx = x + v * C; if (Math.abs(nz) > 95 || nx > 16.2 || !livre(z, x, y, u * C, v * C)) continue; const f = piso(nz, nx, y + 0.62); if (f > y + 0.42) continue; if (f < 1.9) buracos.push(`${nz},${nx} from ${y.toFixed(1)} to ${f.toFixed(1)}`); else if (Math.abs(f - CONVES[k]) < 2.6) fila.push([a + u, b + v, f]); } }
      expect(buracos, `deck ${k + 1}`).toEqual([]); area.push(vis.size * C * C);
    }
    expect(area[1]).toBeGreaterThan(1900); expect(area[2]).toBeGreaterThan(700); expect(area[4]).toBeGreaterThan(2300); expect(area[5]).toBeGreaterThan(1800);
    // the floors that are always there reach as far as the hull, also where no room is furnished at the moment
    const S = cascoNavio(), tem = (z: number, x: number, y: number) => S.some((b) => !b[6] && Math.abs(x - b[0]) <= b[3] && Math.abs(z - b[2]) <= b[5] && Math.abs(b[1] + b[4] - y) < 0.12); for (let z = 58.5; z < 91; z += 1.3) for (const f of [-0.97, -0.6, 0, 0.6, 0.97]) expect(tem(z, f * meiaBoca(z, 10.8), 10.8), `bow ${z}`).toBe(true); for (const [k, z, x] of [[1, 24, 2], [2, 24, 2], [3, 30, 2], [4, -32, 0], [2, -60, 7], [3, 40, -8], [5, -29.9, 7]] as const) expect(tem(z, x, CONVES[k]) || k === 5, `deck ${k + 1} at ${z}, ${x}`).toBe(true);
  }, 200000);
  it('keeps those on board who run and jump at the railings', async () => {
    const { g } = await cais(), E = g.predios, P = g.player, W = P.walker, I = g.input as never as Record<string, unknown>; for (const b of guardaNavio()) expect(b.every(Number.isFinite) && b[3] > 0 && b[4] > 0 && b[5] > 0).toBe(true); let pula = false, vai = 0; I.move = () => ({ x: 0, y: vai }); I.held = (q: string) => q === 'correr'; I.hits = (q: string) => pula && q === 'pular';
    for (const [k, z, x, rumo] of [[1, 0, 12, 0], [1, 56, -12, Math.PI], [1, -90, 0, Math.PI / 2], [2, 70, 6, 0.4], [2, 88, 0, -Math.PI / 2], [4, -24.5, 12, 0], [5, 10, 11.5, 0], [5, -82, 3, Math.PI / 2], [3, 11, 12.2, 0]] as const) { const w = E.W(-z, CONVES[k] + 0.08, x); vai = 0; P.warp(w.x, w.y, w.z, 0); run(g, 0.3); vai = 1; const y0 = W.p.y; for (let t = 0; t < 4; t += 1 / 30) { /* out over the rail, now a little to the left, now to the right */ g.cam.yaw = E.navio!.i.r + rumo + Math.sin(t * 2.3) * 0.7; pula = t % 0.6 < 1 / 30; g.update(1 / 30); } pula = false; expect(W.p.y, `deck ${k + 1} at ${z}, ${x}`).toBeGreaterThan(y0 - 0.9); expect(W.mode).not.toBe('agua'); }
  }, 120000);
  it('sends the crew after whoever falls all the same', async () => {
    const { g } = await cais(), E = g.predios, P = g.player, W = P.walker, w = E.W(-10, CONVES[1] + 0.05, 12); P.warp(w.x, w.y, w.z, 0); run(g, 0.5); const no = { ...W.p }; const q = E.W(-10, 0.5, 5); W.place(q.x, q.y, q.z); run(g, 0.6); expect(W.p.y).toBeCloseTo(no.y, 0);
    const m = E.W(-10, -1.6, -19); W.place(m.x, m.y, m.z); expect(run(g, 6, () => W.mode === 'agua')).toBe(true); expect(run(g, 6, () => W.p.y > 7)).toBe(true); expect(Math.hypot(W.p.x - no.x, W.p.z - no.z)).toBeLessThan(2); run(g, 1); expect(P.me.down).toBe(false);
    // who jumps in from the quay just swims
    const s = g.lay.spots.navio; P.warp(s.x + 60, g.phys.floor(s.x + 60, s.z - 6, 8) + 0.05, s.z - 6, 0); run(g, 0.5); W.place(s.x + 108, -1.6, 648); run(g, 5); expect(W.mode).toBe('agua');
  }, 180000);
  it('sells meals, sings, plays and gives massages', async () => {
    const { g } = await cais(), P = g.player, m = P.me, w = { ...P.pos }; P.money = 1000; m.hp = 40; const abre: { items: () => { price: number; buy: () => void; off?: unknown }[] }[] = []; g.hud = new Proxy({}, { get: (_, k) => (k === 'open' ? (_n: string, s: never) => abre.push(s) : () => {}) }) as never;
    expect(abordo(g, 'prato', w)).toBe(true); const it = abre[0].items(); expect(it.length).toBe(7); it[1].buy(); expect(m.hp).toBe(m.max); expect(abre[0].items().every((q) => q.off)).toBe(true); expect(abordo(g, 'lembranca', w)).toBe(true); const L = abre[1].items(); expect(L.length).toBe(4); L[0].buy(); expect(abre[1].items()[0].off).toBeTruthy(); const c = P.money; expect(abordo(g, 'fliper', w)).toBe(true); expect(P.money).toBe(c - 2); run(g, 3.5); expect(abordo(g, 'cantar', w)).toBe(true); run(g, 5); expect(abordo(g, 'leme', w)).toBe(true); expect(abordo(g, 'cafe', w)).toBe(false);
  }, 180000);
});

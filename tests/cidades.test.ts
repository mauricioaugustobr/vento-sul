// Every city one can travel to: it is built whole, its places can be reached, its people and cars live, and one can arrive and leave.
import { describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { grupos } from '../src/core/assets.ts';
import { fresh, loadGame } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { carimba, postaisDe } from '../src/game/passaporte.ts';
import type { Game } from '../src/game/game.ts';
import { parte, rotas, trajeto } from '../src/game/viagem.ts';
import { DESTINOS, destino, type Modo } from '../src/world/cidades/index.ts';
import { PREFABS } from '../src/world/layout.ts';
import { CIDADE } from '../src/world/map.ts';
import { PREDIOS } from '../src/world/predios.ts';
import { newGame, run } from './headless.ts';

const loja = new Map<string, string>(); vi.stubGlobal('localStorage', { getItem: (k: string) => loja.get(k) ?? null, setItem: (k: string, v: string) => { loja.set(k, v); }, removeItem: (k: string) => { loja.delete(k); } });
/** A game that has just arrived. */
async function chega(id: string, modo: Modo | '' = ''): Promise<Game> { const g = await newGame({}, 60, id), s = fresh(), z = g.lay.spots.zefa; g.spawnPlayer('teo', z.x, z.y, z.z, z.r); g.dir = new Director(g); s.cidade = id; s.chega = modo; s.money = 5000; if (modo === '') { s.x = z.x; s.y = z.y; s.z = z.z; } g.dir.load(s); return g; }

describe.each(DESTINOS.filter((d) => d.id !== 'saotelmo').map((d) => d.id))('%s', (id) => {
  it('is built whole: every model is fetched, every great building found its place, nothing stands in the road', async () => {
    const g = await chega(id), L = g.lay, tem = new Set(grupos(id, CIDADE.dispensa, CIDADE.traz)); expect(CIDADE.id).toBe(id); expect(L.apertos, 'without room').toEqual([]); const falta = new Set<string>(); for (const i of [...L.inst, ...L.plants]) if (!tem.has(PREFABS[i.n].g)) falta.add(i.n); expect([...falta], 'models of groups that are not fetched').toEqual([]);
    const rua: string[] = []; for (const i of L.inst) { const m = PREFABS[i.n]; if (m.h * i.s < 4 || m.w * m.d < 30 || /^(portico|guindaste|ponte)/.test(i.n)) continue; if (L.roadDist(i.x, i.z, false) < Math.min(m.w, m.d) * 0.3) rua.push(`${i.n} ${i.x | 0},${i.z | 0}`); } expect(rua, 'in the road').toEqual([]); expect(existsSync(new URL(`../public/assets/postais/${id}.webp`, import.meta.url)), 'postcard').toBe(true);
    for (const e of g.net.edges) for (let k = 0; k + 1 < e.p.length; k++) { const s = e.s[k + 1] - e.s[k]; if (s > 2 && !e.bridge) expect(Math.abs(e.y[k + 1] - e.y[k]) / s, `${e.name} ${e.p[k].map(Math.round)}`).toBeLessThan(0.26); }
  }, 120000);
  it('has shops, sights and services on firm ground', async () => {
    const g = await chega(id), S = g.lay.spots; for (const k of ['hospital', 'delegacia', 'oficina', 'posto0', 'roupa1', 'armas', 'zefa', 'estrada', 'rodoviaria']) expect(S[k], k).toBeTruthy(); expect(postaisDe().length).toBe(5); for (const q of postaisDe()) expect(S[q.k], q.k).toBeTruthy(); for (const p of g.dir!.places) { const y = g.phys.floor(p.x, p.z, p.y + 1.8); expect(Math.abs(y - p.y), `${p.kind} ${p.x | 0},${p.z | 0}`).toBeLessThan(0.75); }
    // at least one of its largest buildings can be entered
    expect(g.lay.inst.some((i) => i.n in PREDIOS)).toBe(true); const P = g.player, d = g.dir!; for (const q of postaisDe()) { P.warp(S[q.k].x, g.phys.floor(S[q.k].x, S[q.k].z, S[q.k].y + 1.8) + 0.05, S[q.k].z, 0); run(g, 0.4); expect(P.me.down, q.k).toBe(false); carimba(g, d, q.k); run(g, 2); } expect(d.save.postais.length).toBe(5); const m = P.money; run(g, 6); expect(P.money).toBeGreaterThan(m);
  }, 120000);
  it('lives: people in the streets, cars that drive, nobody falls through', async () => {
    const g = await chega(id), c = g.lay.spots.chegada ?? g.lay.spots.zefa; g.player.warp(c.x, g.phys.floor(c.x, c.z, c.y + 1.8) + 0.05, c.z, 0); run(g, 25); expect(g.people.length).toBeGreaterThan(14); expect(g.autos.filter((a) => a.role === 'transito').length).toBeGreaterThan(3); for (const p of g.people) if (!p.auto && !p.down) expect(p.p.y, p.id).toBeGreaterThan(g.ter.y(p.p.x, p.p.z) - 3); expect(g.player.me.hp).toBeGreaterThan(90); expect(g.dir!.offers).toEqual([]); g.env.setTime(22); run(g, 6); g.env.set('temporal', true); run(g, 6);
  }, 120000);
  it('can be reached in every way, and left again', async () => {
    const D = destino(id); for (const m of D.modos) { const g = await chega(id, m), P = g.player; run(g, 1.5); expect(P.me.down, m).toBe(false); expect(g.dir!.save.chega).toBe(''); expect(Math.abs(g.phys.floor(P.x, P.z, P.y + 1.2) - P.y), m).toBeLessThan(0.4); const perto = g.dir!.places.some((p) => p.kind === 'viagem' && Math.hypot(p.x - P.x, p.z - P.z) < p.r + 2) || m === 'navio'; expect(perto, `${m}: way out nearby`).toBe(true); }
    const g = await chega(id, 'onibus'), r = rotas('onibus'); expect(r.length).toBeGreaterThan(0); const m0 = g.player.money, t = trajeto(D, r[0], 'onibus'); expect(parte(g, r[0].id, 'onibus')).toBe(true); expect(g.player.money).toBe(m0 - t.preco); const s = loadGame()!; expect(s.cidade).toBe(r[0].id); expect(s.chega).toBe('onibus');
  }, 200000);
});

describe('travelling', () => {
  it('takes the car along on the road and brings it into the garage list', async () => {
    const g = await chega('ouroalto'), S = g.lay.spots.estrada, d = g.dir!; d.save.garage.push({ id: 'hum', c1: 0xa8291f, c2: 0x1c1c1e, kit: '', box: false }); const a = g.auto('hum', S.x, S.y + 0.2, S.z, S.r, { c1: 0xa8291f, c2: 0x1c1c1e, tag: 'meu' }); d.owned.set(0, a); g.garage.add(a); g.player.sitIn(a, 0); a.v.hp = 640; run(g, 0.5); expect(parte(g, 'saotelmo', 'estrada')).toBe(true); const s = loadGame()!; expect(s.carona).toMatchObject({ id: 'hum', dono: 0 });
    const h = await newGame({}, 60, 'saotelmo'), z = h.lay.spots.zefa; h.spawnPlayer('teo', z.x, z.y, z.z, z.r); h.dir = new Director(h); h.dir.load(s); run(h, 1); expect(h.player.auto?.id).toBe('hum'); expect(Math.round(h.player.auto!.v.hp / 40)).toBe(16); expect(h.dir.owned.get(0)).toBe(h.player.auto); expect(Math.hypot(h.player.x - h.lay.spots.estrada.x, h.player.z - h.lay.spots.estrada.z)).toBeLessThan(14); expect(h.dir.offers.length).toBeGreaterThan(0);
  }, 120000);
  it('is refused during a mission, with the police behind, and without money', async () => { const g = await chega('ouroalto'); g.player.money = 1; expect(parte(g, 'saotelmo', 'aviao')).toBe(false); g.player.money = 9999; g.police!.level = 2; expect(parte(g, 'saotelmo', 'aviao')).toBe(false); }, 60000);
  it('rides the steam train from the station to the mine and back out', async () => {
    const g = await chega('ouroalto'), S = g.lay.spots, P = g.player, t = g.trem!; g.dir!.couple('teo'); P.warp(S.trem.x, S.trem.y + 0.05, S.trem.z, 0); run(g, 2); const o = t.offer(); expect(o?.name).toBeTruthy(); const m = P.money; o!.use(); run(g, 1.2); expect(t.vou).toBeTruthy(); expect(P.money).toBeLessThan(m); expect(run(g, 260, () => t.fase === 'parado' && t.parada === 1)).toBe(true); expect(P.me.hp).toBeGreaterThan(95); expect(Math.hypot(P.x - S.mina.x, P.z - S.mina.z)).toBeLessThan(75); t.offer()!.use(); run(g, 1.5); expect(t.vou).toBe(null); expect(Math.hypot(P.x - S.mina.x, P.z - S.mina.z)).toBeLessThan(4); expect(P.walker.mode).toBe('chao'); expect(P.locked).toBe(false); expect(Math.hypot(g.par!.p.p.x - P.x, g.par!.p.p.z - P.z)).toBeLessThan(6);
  }, 200000);
});

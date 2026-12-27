// The chapters played outside São Telmo, one per city: every stage from the first to the last, each failed once and tried again.
import { describe, expect, it } from 'vitest';
import { Director } from '../src/game/director.ts';
import { MISSIONS } from '../src/story/missions.ts';
import { destino } from '../src/world/cidades/index.ts';
import { play } from './bot.ts';
import { newGame } from './headless.ts';

const fora = MISSIONS.filter((m) => m.cidade);
describe('a ordem dos capítulos', () => {
  it('cada missão abre a seguinte, e o capítulo nunca volta para trás', () => {
    expect(fora.length).toBeGreaterThan(0); expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length); expect(new Set(fora.map((m) => m.cidade)).size).toBe(fora.length);
    MISSIONS.forEach((m, i) => { expect(m.need).toEqual(i ? [MISSIONS[i - 1].id] : []); if (i) expect(m.n).toBeGreaterThanOrEqual(MISSIONS[i - 1].n); if (m.cidade) expect(destino(m.cidade).id).toBe(m.cidade); }); expect(new Set(MISSIONS.map((m) => m.n)).size).toBe(10);
  });
});
describe('capítulos fora de São Telmo', () => {
  it.each(fora.map((m) => [m.cidade!, m.id]))('%s: %s', async (cidade, id) => {
    const g = await newGame({}, 60, cidade), i = MISSIONS.findIndex((m) => m.id === id), d = MISSIONS[i], s = g.lay.spots.chegada; g.spawnPlayer('teo', s.x, s.y, s.z, s.r, {}); const D = (g.dir = new Director(g)), P = g.player; D.save.done = MISSIONS.slice(0, i).map((m) => m.id); expect(D.offers.map((m) => m.id)).toContain(id);
    if (d.n >= 3) { P.give('taco'); P.give('pistola', 60); } if (d.n >= 7) P.give('smg', 120); const q = D.spotOf(d); P.warp(q.x, g.phys.floor(q.x, q.z, q.y + 1.6) + 0.03, q.z, 0); g.par?.join(); const r = play(g, d, { retry: true, limit: 90 }); expect(r.why).toBe(''); expect(r.ok).toBe(true); expect(D.save.done).toContain(id);
    D.quiet = false; const p = D.proximo; expect(p?.d.id).toBe(MISSIONS[i + 1]?.id); if (MISSIONS[i + 1]) expect(p?.metros).toBeNull(); else expect(p).toBeNull(); // the screen says where the story goes on, and after the last chapter nothing
  }, 180000);
});

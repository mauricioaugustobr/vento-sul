// Advertising: every city has billboards, screens and clocks where drivers and walkers see them, none of them stands in the way or in front of a sight, and the list decides what hangs there.
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hypot, obbHit, type Obb } from '../src/core/math.ts';
import { VAGAS, escala, facesDe, paginaDe, sorteia, valem, type Anuncio } from '../src/game/anuncios.ts';
import { DESTINOS, abreCidade } from '../src/world/cidades/index.ts';
import { Layout, PREFABS, type Inst } from '../src/world/layout.ts';
import { CIDADE } from '../src/world/map.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';

const ad = (id: string, o: Partial<Anuncio> = {}): Anuncio => ({ id, marca: id, arte: `${id}.webp`, ...o });
describe('the list of adverts', () => {
  it('keeps to days, cities and clean file names, and drops only what is broken', () => {
    const L = { anuncios: [ad('a'), ad('b', { cidades: ['guanabela'] }), ad('c', { de: '2026-06-01', ate: '2026-06-30' }), ad('d', { arte: '../segredo.webp' }), ad('e', { arte: 'https://x.y/z.webp' }), ad('f', { peso: 0 }), null as unknown as Anuncio, ad('g', { video: 'g.mp4' }), ad('h', { video: 'h.exe' })] };
    expect(valem(L, 'saotelmo', '2026-06-10').map((a) => a.id)).toEqual(['a', 'c', 'g']); expect(valem(L, 'guanabela', '2026-07-01').map((a) => a.id)).toEqual(['a', 'b', 'g']); expect(valem({} as never, 'x', '2026-01-01')).toEqual([]);
  });
  it('gives the room to those who pay and fills the rest with the house', () => {
    const L = [...Array.from({ length: 9 }, (_, i) => ad('casa' + i, { casa: true })), ad('p1'), ad('p2')]; for (let k = 0; k < 30; k++) { const E = escala(L, Math.random); expect(E.length).toBe(VAGAS); expect(E.slice(0, 2).map((a) => a.id).sort()).toEqual(['p1', 'p2']); }
  });
  it('never shows the same one twice in a row, and opens only pages with a lock', () => {
    const L = [ad('a'), ad('b', { peso: 5 }), ad('c')]; for (let k = 0; k < 50; k++) expect(sorteia(L, L[1], Math.random())).not.toBe(L[1]); expect(sorteia([L[0]], L[0], 0.5)).toBe(L[0]); expect(sorteia([], null, 0.5)).toBe(null);
    expect(paginaDe(ad('a', { site: 'https://exemplo.com/x' }))).toBe('https://exemplo.com/x'); for (const site of ['javascript:alert(1)', 'http://exemplo.com', 'data:text/html,x', '', undefined]) expect(paginaDe(ad('a', { site }))).toBe(null);
  });
  it('is what the game ships with: every picture is there, and the house does not look like somebody who paid', () => {
    const L = JSON.parse(readFileSync('public/anuncios/lista.json', 'utf8')); expect(valem(L, 'saotelmo', '2026-12-28').length).toBe(L.anuncios.length); for (const a of L.anuncios as Anuncio[]) { for (const f of [a.arte, a.retrato, a.video]) if (f) expect(existsSync('public/anuncios/' + f), f).toBe(true); expect(a.casa, a.id).toBe(true); }
  });
});
const caixa = (i: Inst): Obb => [i.x, i.z, (PREFABS[i.n].w * i.s) / 2, (PREFABS[i.n].d * i.s) / 2, i.r];
describe('where they stand', () => {
  it.each(DESTINOS.map((d) => d.id))('%s', async (id) => {
    await abreCidade(id); const net = new RoadNet(), ter = new Terrain(net), L = new Layout(net, ter), n = (q: string) => L.midia.filter((i) => i.n === q).length; if (process.env.CONTA) appendFileSync(process.env.CONTA, `${id} ${n('outdoor_p')} ${n('telao_a')} ${n('relog_mub')} ${L.midia.map((i) => `${i.n[0]}${i.x | 0},${i.z | 0}`).join(' ')}\n`);
// the old towns under protection have few of them and no clocks; the city that forbids billboards has none
    const velha = id === 'ouroalto'; if (id === 'saogaroa') expect(n('outdoor_p')).toBe(0); else expect(n('outdoor_p')).toBeGreaterThanOrEqual(velha ? 1 : 3); expect(n('telao_a')).toBeGreaterThanOrEqual(1); if (!velha) expect(n('relog_mub')).toBeGreaterThanOrEqual(5); expect(L.midia.every((i) => L.inst.includes(i))).toBe(true);
    for (const b of L.midia) {
      const oque = `${b.n} ${b.x | 0},${b.z | 0}`; for (const o of L.inst) if (o !== b && PREFABS[o.n].w * PREFABS[o.n].d > 0.2 && hypot(o.x - b.x, o.z - b.z) < 60) expect(obbHit(caixa(b), caixa(o), -0.35), `${oque} em ${o.n}`).toBe(false);
      expect(b.y, oque).toBeGreaterThan(0.4); for (const k of (CIDADE.postais ?? []).map((q) => L.spots[q.k])) if (k) expect(hypot(k.x - b.x, k.z - b.z), oque).toBeGreaterThan(b.n === 'relog_mub' ? 13 : 26);
      // whoever drives by has it before the eyes: some lane comes towards it within sixty metres
      const f = facesDe([b]).find((q) => q.tipo !== 'hora' && q.nx * Math.sin(b.r) + q.nz * Math.cos(b.r) > 0.9)!; let ok = false; for (let a = -0.6; a <= 0.6 && !ok; a += 0.1) for (let d = 6; d < 60 && !ok; d += 4) { const x = b.x + Math.sin(Math.atan2(f.nx, f.nz) + a) * d, z = b.z + Math.cos(Math.atan2(f.nx, f.nz) + a) * d; ok = L.roadDist(x, z, false) < 0; } expect(ok, oque + ' looks at no road').toBe(true);
    }
  }, 60000);
});

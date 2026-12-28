// The people on foot keep to the pavement and go round what stands on it, in every city: no path runs through a newsstand, a bench or the corner of a tower, and none runs along the road.
import { describe, expect, it } from 'vitest';
import { abreCidade, DESTINOS } from '../src/world/cidades/index.ts';
import { Layout } from '../src/world/layout.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';

describe('calçadas', () => {
  it.each(DESTINOS.map((d) => d.id))('%s: ninguém passa por dentro de nada', async (id) => {
    await abreCidade(id); const net = new RoadNet(), ter = new Terrain(net), lay = new Layout(net, ter), C = lay.calcadas; C.contorna(); let total = 0, dentro = 0, rua = 0, pior = 0, onde = '';
    for (const w of net.walks) { if (w.cross >= 0) continue; for (let i = 0; i + 1 < w.p.length; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / 0.5)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, f = C.folga(x, z); total += l / n; if (f < 0.1) { dentro += l / n; if (f < pior) { pior = f; onde = `${x.toFixed(1)},${z.toFixed(1)}`; } } if (w.he >= 0 && net.edges[w.he >> 1].cls !== 'pedra' /* on the stone streets of an old town everybody walks in the middle */ && C.naRua(w.he, x, z)) rua += l / n; } } }
    expect(total).toBeGreaterThan(9000); expect(dentro / total, `${dentro.toFixed(0)} m por dentro de coisas; o pior em ${onde}`).toBeLessThan(0.0005); expect(rua / total, `${rua.toFixed(0)} m pelo asfalto`).toBeLessThan(0.0005);
    expect(lay.parked.length).toBeGreaterThan(150); expect(lay.parked.filter((p) => !C.cabe(p.x, p.z, p.r, 0.88, 2.1)), 'carros estacionados dentro de paredes').toEqual([]);
    // no street lies on top of another one
    const duplas: string[] = []; for (const a of net.edges) for (const b of net.edges) { if (b.id <= a.id || a.bridge !== b.bridge) continue; let n = 0; for (let k = 1; k < 8; k++) { const [x, z] = net.at(a.id * 2, (a.len * k) / 8); let d = 1e9; for (let i = 0; i + 1 < b.p.length; i++) { const [ax, az] = b.p[i], dx = b.p[i + 1][0] - ax, dz = b.p[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } if (d < Math.min(a.hw, b.hw) * 0.8) n++; } if (n > 3) duplas.push(`${a.name} sobre ${b.name} em ${net.at(a.id * 2, a.len / 2).slice(0, 2)}`); } expect(duplas).toEqual([]);
    // whoever walks to one side of the path fits there as well
    let aperto = 0; for (const w of net.walks) w.f?.forEach(([lo, hi], i) => { if (!i || i + 1 >= w.p.length || (w.cross >= 0 && i === w.beira + 1) /* where one steps off the zebra and turns */) return; const [ax, az] = w.p[i - 1], [x, z] = w.p[i], l = Math.hypot(x - ax, z - az) || 1; for (const q of [lo, hi]) if (Math.abs(q) > 0.01 && C.folga(x + ((z - az) / l) * q, z - ((x - ax) / l) * q) < 0.2) aperto++; }); expect(aperto, 'lugares sem espaço ao lado do caminho').toBe(0);
  });
});

// Where advertising stands: billboards on the open side of avenues and highways, screens of light at the busiest corners, street clocks with a poster on each side at the kerb. Laid out after everything else, with dice of its own, so that no house and no tree of a city moves because of it.
import { Rng, clamp, hypot } from '../core/math.ts';
import { PREFABS, type Inst, type Layout } from './layout.ts';
import { CIDADE } from './map.ts';

/** Nothing of this kind right in front of a sight, a door or a place of the story. */
const RESPEITO = 26;
const SAO_TELMO = ['bondeTopo', 'farol', 'igreja', 'navio', 'mirante'];
interface Ponto { x: number; y: number; z: number; r: number; v: number; he: number; s: number; rua: string }

export function midia(L: Layout): void {
  const keep = L.rng, r = (L.rng = new Rng(70113)), N = L.net, ruas = N.edges.filter((e) => !e.bridge && (e.cls === 'av' || e.cls === 'rod')), nobres = [...(CIDADE.postais?.map((q) => q.k) ?? SAO_TELMO).map((k) => L.spots[k]).filter((q) => q), ...['casa', 'embarque', 'rodoviaria', 'estrada', 'navio', 'hospital'].map((k) => L.spots[k]).filter((q) => q)], portas = Object.values(L.spots);
  const antiga = (x: number, z: number) => CIDADE.rua?.(x, z)?.antiga ?? (!CIDADE.monta && z > 245 && x < 385), longe = (x: number, z: number, d: number) => nobres.every((q) => hypot(q.x - x, q.z - z) > d);
  /** Nothing large between the eyes of a driver and the board. */
  const limpo = (x0: number, z0: number, x1: number, z1: number) => { const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 4); for (let k = 1; k < n; k++) { const x = x0 + ((x1 - x0) * k) / n, z = z0 + ((z1 - z0) * k) / n; let ok = true; L.occ.near(x, z, 34, (o) => { if (Math.max(o[2], o[3]) < 1.6) return; const c = Math.cos(o[4]), s = Math.sin(o[4]), dx = x - o[0], dz = z - o[1]; if (Math.abs(dx * c - dz * s) < o[2] + 0.6 && Math.abs(dx * s + dz * c) < o[3] + 0.6) ok = false; }); if (!ok) return false; } return true; };
  /** Places beside the right lane of every big road, best first. The board looks at those who come, turned a little towards the road. */
  const acha = (n: string, recuo: (hw: number, wk: number) => number, vira: number, nota: (cls: string, x: number, z: number) => number): Ponto[] => {
    const m = PREFABS[n], C: Ponto[] = []; for (const e of ruas) for (const k of [0, 1]) {
      const he = e.id * 2 + k, wk = e.walk[k], s0 = N.trimStart(he) + 30, s1 = e.len - N.trimEnd(he) - 6; for (let s = s0; s < s1; s += 9) {
        const p = N.at(he, s, recuo(e.hw, wk)), t = N.dir(he, s), a = Math.atan2(-t[0], -t[1]), d = N.at(he, s, 0), q = Math.atan2(d[0] - p[0], d[1] - p[1]), w = ((q - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI, R = a + clamp(w, -vira, vira), [x, z] = p; if (antiga(x, z) || !longe(x, z, RESPEITO + m.w)) continue;
        const nota1 = nota(e.cls, x, z) + r.next() * 0.35; if (nota1 <= 0 || !L.isFree([x, z, m.w / 2, m.d / 2, R], 0.35)) continue; if (portas.some((o) => hypot(o.x - x, o.z - z) < 9 + m.w / 2)) continue;
        const cs = Math.cos(R), sn = Math.sin(R), h = [[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, -0.5]].map(([u, v]) => L.ground(x + u * m.w * cs + v * m.d * sn, z - u * m.w * sn + v * m.d * cs)), lo = Math.min(...h), hi = Math.max(...h); if (hi - lo > 0.9 || lo < 0.7 || lo < p[2] - 1.6 || hi > p[2] + 2.4) continue;
        const o = N.at(he, Math.max(2, s - 52), 1.6); if (!limpo(o[0], o[1], x, z)) continue; C.push({ x, y: lo, z, r: R, v: nota1, he, s, rua: e.name });
      }
    } return C.sort((a, b) => b.v - a.v);
  };
  const postos: Inst[] = (L.midia = []), poe = (n: string, C: Ponto[], quantos: number, entre: number, porRua: number, dy = 0) => { let k = 0; const R = new Map<string, number>(); for (const c of C) { if (k >= quantos) break; if ((R.get(c.rua) ?? 0) >= porRua || postos.some((q) => hypot(q.x - c.x, q.z - c.z) < (q.n === n ? entre : 48)) || !L.isFree([c.x, c.z, PREFABS[n].w / 2, PREFABS[n].d / 2, c.r], 0.3)) continue; postos.push(L.put(n, c.x, c.z, c.r, { y: c.y + dy })); R.set(c.rua, (R.get(c.rua) ?? 0) + 1); k++; } return k; };
  // the billboards that São Telmo had before stood far from any road, up on the slopes
  L.inst = L.inst.filter((i) => i.n !== 'outdoor');
  const meio = L.spots.casa ?? { x: 0, z: 0 }, centro = (x: number, z: number) => clamp(1.25 - hypot(x - meio.x, z - meio.z) / 900, 0, 1);
  if (CIDADE.id !== 'saogaroa') poe('outdoor_p', acha('outdoor_p', (hw, wk) => hw + wk + 5.6, 0.36, (c) => (c === 'rod' ? 0.75 : 0.6)), CIDADE.monta ? 5 : 8, 170, 2, -0.05); // the city of São Garoa stands for has not allowed billboards since 2007
  poe('telao_a', acha('telao_a', (hw, wk) => hw + wk + 0.95, 0.12, (c, x, z) => (c === 'av' ? centro(x, z) : 0)), CIDADE.id === 'saogaroa' ? 3 : 2, 210, 1);
  // clocks: at the kerb, square to the road, and only where one still gets past behind them
  const C: Ponto[] = []; for (const e of ruas) if (e.cls === 'av') for (const k of [0, 1]) { const he = e.id * 2 + k, wk = e.walk[k]; if (wk < 3.2) continue; for (let s = N.trimStart(he) + 14; s < e.len - N.trimEnd(he) - 12; s += 7) { const p = N.at(he, s, e.hw + 1.05), t = N.dir(he, s), R = Math.atan2(-t[0], -t[1]); if (!L.isFree([p[0], p[1], 0.75, 0.31, R], 0.25) || portas.some((o) => hypot(o.x - p[0], o.z - p[1]) < 7) || !longe(p[0], p[1], 14)) continue; C.push({ x: p[0], y: p[2] + 0.15, z: p[1], r: R, v: centro(p[0], p[1]) + r.next() * 0.5, he, s, rua: e.name }); } }
  C.sort((a, b) => b.v - a.v); const antes = postos.length; poe('relog_mub', C, 7, 120, 3); for (const i of postos.slice(antes)) { const c = C.find((q) => q.x === i.x && q.z === i.z)!; L.estreita(i, c.he, c.s); }
  // no crown of a tree hangs in front of a board
  for (const b of postos) if (b.n !== 'relog_mub') { const nx = Math.sin(b.r), nz = Math.cos(b.r); L.plants = L.plants.filter((p) => { const dx = p.x - b.x, dz = p.z - b.z, f = dx * nx + dz * nz, l = Math.abs(dx * nz - dz * nx); return !(f > -1.5 && f < 30 && l < 5.6 + f * 0.05); }); }
  L.rng = keep;
}

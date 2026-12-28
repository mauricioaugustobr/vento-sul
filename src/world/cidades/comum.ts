// What the cities of the interior have in common: rows of houses that follow a slope, open country, services, the airfield, the way out by road.
import { Rng, clamp, fbm2, hypot, inPoly, type V2 } from '../../core/math.ts';
import { SIZE, X0, Z0 } from '../map.ts';
import { PREFABS, type Block, type Inst, type Layout } from '../layout.ts';
import { PREDIOS } from '../predios.ts';

export type Mix = readonly (readonly [string, number])[];
const TAU = Math.PI * 2;

/** Puts a house on a slope: the doors are level with the pavement in front of them, and a base of masonry reaches down to the lowest corner. Buildings one can enter stand above the ground on all sides. */
export function assenta(L: Layout, n: string, x: number, z: number, r: number, s = 1, pedra = true, o: { c1?: number; c2?: number; k?: number } = {}): Inst {
  const m = PREFABS[n], w = (m.w * s) / 2, d = (m.d * s) / 2, alt = (a: number, b: number) => { const p = L.local({ x, z, r }, a, b); return L.ground(p[0], p[1]); }, F = [alt(-w, d + 0.3), alt(-w / 2, d + 0.3), alt(0, d + 0.3), alt(w / 2, d + 0.3), alt(w, d + 0.3)], T = [alt(-w, 0), alt(w, 0), alt(-w, -d), alt(0, -d), alt(w, -d)], f0 = Math.min(...F), f1 = Math.max(...F), lo = Math.min(f0, ...T), hi = Math.max(f1, ...T);
  const [c1, c2] = L.colours(n), y = n in PREDIOS ? hi + 0.02 : f1 - f0 < 0.25 ? f0 : f0 + (f1 - f0) * 0.62, i = L.put(n, x, z, r, { s, y, c1: o.c1 ?? c1, c2: o.c2 ?? c2 }); if (o.k !== undefined) i.k = o.k; const pe = (m.col ?? []).filter((q) => !q[6] && q[1] - q[4] < 0.3 && q[4] > 1.5), bw = Math.max(w, ...pe.map((q) => (Math.abs(q[0]) + q[3]) * s)), bd = Math.max(d, ...pe.map((q) => (Math.abs(q[2]) + q[5]) * s)); /* towers have a wider foot than their footprint says */ if (y - lo > 0.1) L.bases.push({ x, y: (y + 0.03 + lo - 0.8) / 2, z, hx: bw - 0.03, hy: (y + 0.03 - lo + 0.8) / 2, hz: bd - 0.03, r, pedra }); return i;
}

/** Fills every street front with houses. `tabela` says what stands in each zone, `fim` what still fits into the last gap. */
export function casario(L: Layout, tabela: Partial<Record<string, Mix>>, o: { fim: Record<string, string>; junto?: string[]; pedra?: boolean; salta?: (b: Block) => boolean; escolhe?: (b: Block, he: number) => Mix | null }) {
  const r = L.rng; for (const b of L.blocks) {
    const base = tabela[b.zone]; if (!base || o.salta?.(b)) continue; const junto = (o.junto ?? ['velha']).includes(b.zone), order = b.f.loop.slice().sort((p, q) => L.rank(q) - L.rank(p));
    for (const he of order) {
      const e = L.net.edges[he >> 1]; if (e.cls === 'rod' || e.cls === 'est') continue; const T = o.escolhe?.(b, he) ?? base; let s = 0, last = ''; while (s < e.len) {
        let ok = false; for (let q = 0; q < 6 && !ok; q++) { let n = r.weighted(T); if (n === last && r.chance(0.7)) n = r.weighted(T); if (q === 5) n = o.fim[b.zone] ?? n; const m = PREFABS[n], f = r.range(0.97, 1.04), w = m.w * f, p = L.pose(he, s + w / 2, m.d * f, junto ? 0.05 : n.startsWith('hot') ? 3.5 : n.startsWith('cas') ? 0.6 : 0.25); if (s + w > e.len || !L.fits(b, n, p[0], p[1], p[2], f, 0.02)) continue; assenta(L, n, p[0], p[1], p[2], f, o.pedra ?? true); s += w + (junto ? r.weighted([[0.05, 8], [2.4, 0.7]] as const) : r.weighted([[0.2, 3], [1.5, 1.4], [4.5, 1]] as const)); last = n; ok = true; }
        if (!ok) s += 1.5;
      }
    }
    L.yard(b);
  }
}

/** The street front a line of sight meets first: from a point inside a block towards `rumo`. Half-edge and distance along it. */
export function frente(L: Layout, b: Block, x: number, z: number, rumo: [number, number]): [number, number] {
  let best: [number, number] = [L.front(b, rumo[0], rumo[1]), -1], bt = 1e9; for (const he of b.f.loop) { const e = L.net.edges[he >> 1]; for (let i = 0; i + 1 < e.p.length; i++) { const [ax, az] = e.p[i], dx = e.p[i + 1][0] - ax, dz = e.p[i + 1][1] - az, c = rumo[0] * dz - rumo[1] * dx; if (Math.abs(c) < 1e-6) continue; const t = ((ax - x) * dz - (az - z) * dx) / c, u = ((ax - x) * rumo[1] - (az - z) * rumo[0]) / c; if (t > 0 && u >= 0 && u <= 1 && t < bt) { bt = t; const s = e.s[i] + (e.s[i + 1] - e.s[i]) * u; best = [he, he & 1 ? e.len - s : s]; } } }
  return best[1] < 0 ? [best[0], L.net.edges[best[0] >> 1].len / 2] : best;
}
/** One named building on the street that is seen from a point of its block in the direction `rumo`, as close as possible to that spot. */
export function predio(L: Layout, chave: string, n: string, x: number, z: number, rumo: [number, number], back = 0.3, porta = 3, o: { k?: number; c1?: number; c2?: number } = {}): Inst {
  const b = L.blockAt(x, z); if (!b) throw new Error(`no block at ${x},${z} for ${n}`); const [he, s0] = frente(L, b, x, z, rumo), e = L.net.edges[he >> 1], m = PREFABS[n]; let pose: [number, number, number] | null = null;
  for (let q = 0; q < 120 && !pose; q++) { const s = clamp(s0 + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 1.2, m.w / 2, Math.max(m.w / 2, e.len - m.w / 2)), p = L.pose(he, s, m.d, back + (q > 60 ? 1.5 : 0)); if (L.fits(b, n, p[0], p[1], p[2], 1, 0.2)) pose = p; } if (!pose) { pose = L.pose(he, clamp(s0, m.w / 2, Math.max(m.w / 2, e.len - m.w / 2)), m.d, back); L.apertos.push(`${n} em ${x},${z}`); } const i = assenta(L, n, pose[0], pose[1], pose[2], 1, n !== 'upa', o); if (n === 'upa') L.pousa(i); if (chave) L.door(chave, i, porta); return i;
}

/** Trees, bushes and stones of the open country. `onde` gives the chance of a tree (below zero: nothing at all grows there). */
export function campo(L: Layout, o: { passo?: number; onde: (x: number, z: number, h: number) => number; arvores: (x: number, z: number, h: number) => Mix; baixo: Mix; pedras?: readonly string[]; escala?: [number, number] }) {
  const r = L.rng, step = o.passo ?? 11.6, [e0, e1] = o.escala ?? [0.85, 1.4]; for (let z = Z0 + 14; z < Z0 + SIZE - 14; z += step) for (let x = X0 + 14; x < X0 + SIZE - 14; x += step) {
    const px = x + r.range(-4.3, 4.3), pz = z + r.range(-4.3, 4.3); if (L.ter.shore(px, pz) < 3.5) continue; const h = L.ter.y(px, pz), rd = L.roadDist(px, pz); if (rd < 2.2 || L.blockAt(px, pz)) continue; let p = o.onde(px, pz, h); if (p < 0) continue; const sl = L.ter.slope(px, pz); if (rd < 14) p *= 0.6;
    if (sl > 1.15) continue; if (sl > 0.8) { if (o.pedras && r.chance(0.2)) L.put(r.pick(o.pedras), px, pz, r.next() * 6, { list: L.plants, solid: false, y: h - 0.7, s: r.range(0.8, 1.8) }); if (r.chance(0.7)) continue; }
    p *= 0.35 + 1.3 * clamp((fbm2(px / 115 + 3, pz / 115 + 8, 3) - 0.32) * 3, 0, 1); if (r.chance(p)) { const n = r.weighted(o.arvores(px, pz, h)); if (L.isFree([px, pz, 1.6, 1.6, 0], 0.8)) { L.put(n, px, pz, r.next() * TAU, { list: L.plants, solid: false, y: h - 0.12 - sl * 0.4, s: r.range(e0, e1) }); L.reserve([px, pz, 0.9, 0.9, 0]); } }
    else if (r.chance(0.42)) { const n = r.weighted(o.baixo); if (L.isFree([px, pz, 0.8, 0.8, 0], 0.5)) L.put(n, px, pz, r.next() * TAU, { list: L.plants, solid: false, y: h - 0.08 - (n.startsWith('ped') ? 0.2 : 0), s: r.range(0.8, 1.5) }); }
  }
}

/** A ring of people round a dance: they look at its middle, clap, sway or dance along; `pares` couples dance close together inside it. */
export function roda(L: Layout, x: number, z: number, raio: number, n: number, pares = 0, y?: number, a0 = 0, a1 = TAU) {
  const r = L.rng, em = (px: number, pz: number) => y ?? L.ground(px, pz); for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * (i + 0.5)) / n + r.range(-0.06, 0.06), d = raio * r.range(0.96, 1.12), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (!L.isFree([px, pz, 0.3, 0.3, 0], 0.1)) continue; L.figuras.push({ x: px, y: em(px, pz), z: pz, r: a + Math.PI + r.range(-0.25, 0.25), loop: r.weighted([['danca', 4], ['salsa', 2.4], ['bracos', 1.4], ['cintura', 1.2], ['twist', 0.6]] as const) }); }
  for (let i = 0; i < pares; i++) { const a = (i / pares) * TAU + 0.4, d = raio * (pares > 1 ? 0.5 : 0), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, t = r.range(0, TAU), duo = 4e5 + L.figuras.length; for (const e of [-1, 1]) { const qx = px + Math.sin(t) * 0.33 * e, qz = pz + Math.cos(t) * 0.33 * e; L.figuras.push({ x: qx, y: em(qx, qz), z: qz, r: t + (e > 0 ? Math.PI : 0), loop: 'lambada', duo }); } }
}
/** The airfield lies in the same place in every city: runway, hangars, terminal and gates. */
export function aeroporto(L: Layout) { L.airfield(); L.aeroporto(); }

/** Green gantry over the road, a lay-by with the bus stop, and the spot where a trip by road begins and ends. `x`, `z`: near the road; `rumo`: the direction out of town. */
export function trevo(L: Layout, x: number, z: number, rumo: V2) {
  const l = L.net.nearestLane(x, z, rumo); if (!l) return; const q = L.net.laneAt(l.lane, l.s), e = L.net.edges[L.net.lanes[l.lane].edge], r = Math.atan2(q[3], q[4]), c = Math.cos(r), s = Math.sin(r), off = -(L.net.lanes[l.lane].p.length ? 1.9 : 0), mx = q[0] - off * -c, mz = q[2] - off * s; void e;
  L.spots.estrada = { x: q[0], y: q[1], z: q[2], r: r + Math.PI }; const g = L.put('portico_br', mx, mz, r + Math.PI, { y: q[1] - 0.05, solid: false }); L.spots.trevo = { x: g.x, y: g.y, z: g.z, r };
}
/** The bus station with its forecourt: lamps, taxis, benches. The building looks towards `r`, the forecourt is in front of it. */
export function rodoviaria(L: Layout, x: number, z: number, r: number, y: number, c1 = 0xf3ead8) {
  const i = L.put('rodov', x, z, r, { y, c1 }), P = (a: number, b: number): V2 => L.local(i, a, b), A = P(-19, 18), B = P(19, 18); L.door('rodoviaria', i, 3); L.strips.push({ kind: 'patio', p: [A, B], w: 17 }); const m = P(0, 18); L.reserve([m[0], m[1], 20, 9.5, r]); L.plants = L.plants.filter((q) => { const c = Math.cos(r), s = Math.sin(r), dx = q.x - x, dz = q.z - z; return Math.abs(dx * c - dz * s) > 21 || Math.abs(dx * s + dz * c - 7) > 21; });
  const p = (n: string, a: number, b: number, t = 0) => { const q = P(a, b); L.put(n, q[0], q[1], r + t, { y: L.ter.y(q[0], q[1]) + 0.04, solid: false }); }; for (const a of [-17.5, -6, 6, 17.5]) p('poste_s', a, 26, Math.PI); for (const a of [-12, 12]) p('lixeira', a, 11.2); for (let k = 0; k < 3; k++) { const q = P(7 + k * 5.6, 21); L.parked.push({ x: q[0], y, z: q[1], r: r + Math.PI / 2, k: 'taxi' }); } { const q = P(-11, 18.5); L.parked.push({ x: q[0], y, z: q[1], r: r + Math.PI / 2, k: 'onibus' }); }
}
/** An elevated way over a street, closed to cars: `h` above the ground, `w` wide, ramps of `rampa` metres. Returns a function that gives the place on its deck at a distance along it and to the side. */
export function elevado(L: Layout, p: V2[], h: number, w: number, rampa: number): { len: number; em: (s: number, o?: number) => { x: number; y: number; z: number; r: number } } {
  const P: V2[] = [], S = [0]; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], m = Math.max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let j = i ? 1 : 0; j <= m; j++) P.push([a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m]); }
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const n = P.length, len = S[n - 1], g = P.map((q) => L.ground(q[0], q[1])), y = P.map((_, i) => { let a = 0, c = 0; for (let j = Math.max(0, i - 8); j <= Math.min(n - 1, i + 8); j++) { a += g[j]; c++; } const t = clamp(Math.min(S[i], len - S[i]) / rampa, 0, 1), k = t * t * (3 - 2 * t); return (a / c) * k + g[i] * (1 - k) + h * k + 0.03; });
  const pilar: number[] = []; let last = -1e9; for (let i = 1; i < n - 1; i++) if (y[i] - g[i] > 5.4 && S[i] - last > 23 && L.net.nodes.every((q) => hypot(q.x - P[i][0], q.z - P[i][1]) > 12)) { pilar.push(i); last = S[i]; } L.elevados.push({ p: P, s: S, y, g, w, pilar });
  return { len, em: (s, o = 0) => { let i = 0; while (i + 2 < n && S[i + 1] < s) i++; const k = clamp((s - S[i]) / (S[i + 1] - S[i] || 1), 0, 1), a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return { x: a[0] + (b[0] - a[0]) * k - dz * o, y: y[i] + (y[i + 1] - y[i]) * k, z: a[1] + (b[1] - a[1]) * k + dx * o, r: Math.atan2(dx, dz) }; } };
}
/** The road goes on only on paper: barriers, cones and the board of the works that never end. */
export function obras(L: Layout, x: number, z: number, rumo: V2) {
  const l = hypot(rumo[0], rumo[1]), dx = rumo[0] / l, dz = rumo[1] / l, r = Math.atan2(-dx, -dz), P = (a: number, b: number): V2 => [x + dx * b - dz * a, z + dz * b + dx * a], put = (n: string, a: number, b: number, t = 0, o = {}) => { const p = P(a, b); return L.put(n, p[0], p[1], r + t, { y: L.ter.y(p[0], p[1]), ...o }); };
  for (const a of [-5.2, -3.1, -1, 1.1, 3.2, 5.3]) put('barreira', a, 0); for (const a of [-6.5, -4, -1.4, 1.2, 3.8, 6.4]) put('cone', a, -3.2); put('placa_obra', 9.2, -2.5, -0.25); put('ped_b', -2, 9, 1.2, { list: L.plants }); put('ped_a', 3, 8, 2.2, { list: L.plants }); put('ped_b', 1, 13, 0.3, { list: L.plants }); for (const a of [-3.4, 0.2, 3.9]) put('barril', a, 3);
}
export { Rng, hypot, inPoly };

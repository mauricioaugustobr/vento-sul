// Where cold drinks are sold: kiosks along the beach, people with a cooler under a parasol at the sights and squares, a fridge at the door of every bar.
// It runs when a city is finished, with dice of its own: nothing else moves. Only a palm or a bench makes room for a kiosk.
import { Rng, obbHit, type Obb } from '../core/math.ts';
import type { Inst, Layout, Spot } from './layout.ts';
import { CIDADE } from './map.ts';
import { PREDIOS } from './predios.ts';
import { PREFABS } from './prefabs.ts';

const { sin, cos, hypot, atan2 } = Math, CEDE = /^(coq_|palm_|arv_|mato|flor|capim|restinga|banco|lixeira|orelhao|guardasol|cadeira|vaso|hidrante)/;
/** Sights of the first city; the others list theirs as postcards. */
const PONTOS = ['farol', 'igreja', 'navio', 'mirante', 'mirante2', 'quadra', 'campo'];

export function bebidas(L: Layout) {
  const keep = L.rng, r = (L.rng = new Rng(43117)); if (CIDADE.id === 'saotelmo') quiosques(L, r);
  for (const i of L.inst) if (i.n === 'kiosk') L.quiosques.push({ x: i.x, y: i.y, z: i.z, r: i.r });
  for (const k of L.quiosques) [-1.55, -1.35, -0.2, 0.05, 1.3].forEach((a, n) => { const [x, z] = L.local(k, a + r.range(-0.03, 0.03), 1.62 + r.range(-0.05, 0.07)); L.put(n % 2 ? 'jesuino' : 'guaravila', x, z, k.r + r.range(-0.5, 0.5), { y: k.y + 1.121, solid: false }); });
  isopores(L); geladeiras(L); L.rng = keep;
}

/** Nothing on the beach side of the avenue but palms and benches: a kiosk every other block. */
function quiosques(L: Layout, r: Rng) {
  const cor = [0x2a9d8f, 0xe76f51, 0xe9c46a, 0x2f6f8f, 0xc2347a, 0x3f8f4f]; let n = 0;
  for (const e of L.net.edges.filter((q) => q.name === 'Av. Beira-Mar' && q.len > 36)) {
    const h = e.id * 2 + 1; for (const f of [0.5, 0.36, 0.64]) {
      const s = e.len * f, [x, z] = L.net.at(h, s, e.hw + 8.4), t = L.net.dir(h, s), yaw = atan2(-t[1], t[0]), alvo: Obb = [x, z, 3.7, 3.2, yaw]; if (L.quiosques.length + n && [...L.inst].some((i) => i.n === 'kiosk' && hypot(i.x - x, i.z - z) < 95)) break;
      const nela = (i: Inst) => obbHit(alvo, [i.x, i.z, CEDE.test(i.n) ? 0.35 : (PREFABS[i.n].w * i.s) / 2, CEDE.test(i.n) ? 0.35 : (PREFABS[i.n].d * i.s) / 2, i.r], 0.1), perto = (i: Inst) => hypot(i.x - x, i.z - z) < 30 && nela(i);
      if (L.inst.some((i) => !CEDE.test(i.n) && perto(i)) || L.parked.some((p) => hypot(p.x - x, p.z - z) < 6) || Object.values(L.spots).some((p) => hypot(p.x - x, p.z - z) < 5.5) || L.bikes.some((p) => hypot(p.x - x, p.z - z) < 6)) continue;
      L.inst = L.inst.filter((i) => !perto(i)); L.plants = L.plants.filter((i) => !perto(i)); L.put('kiosk', x, z, yaw, { c1: cor[n++ % cor.length] }); break;
    }
  } void r;
}

/** A place for the cooler beside a sight: level ground off the road, with the footpath, the doors and the parked cars left free. */
function vaga(L: Layout, x: number, z: number, trilhas: (x: number, z: number) => number, portas: Spot[], eixo: number | null = null): Spot | null {
  for (let k = 0; k < 170; k++) {
    const a = k * 2.399963, q = 4.2 + k * 0.115, px = x + sin(a) * q, pz = z + cos(a) * q, y = L.ground(px, pz); /* never on the way in: gates and doors are entered straight on */ if (eixo !== null && Math.abs((px - x) * cos(eixo) - (pz - z) * sin(eixo)) < 3.4) continue; if (y < 1.1 || L.roadDist(px, pz, false) < 1.6) continue;
    const r = atan2(x - px, z - pz); if (!L.isFree([px, pz, 1.2, 1.2, r], 0.12) || trilhas(px, pz) < 1.35) continue;
    if ([[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1], [0, 1.9]].some(([u, v]) => { const [i, j] = L.local({ x: px, z: pz, r }, u, v); return Math.abs(L.ground(i, j) - y) > 0.13 || L.roadDist(i, j, false) < 0.3; })) continue;
    /* room for whoever sells and whoever buys */ if ([0.3, 1.2].some((h) => [[0, 3], [0.6, 2.2], [-0.6, 2.2], [1.57, 1.7], [-1.57, 1.7], [2.6, 1.7], [-2.6, 1.7], [3.14, 1.7]].some(([w, d]) => parede(L, px, y + h, pz, sin(r + w), cos(r + w), d)))) continue;
    if (portas.some((p) => hypot(p.x - px, p.z - pz) < 2.7 && Math.abs(p.y - y) < 4) || L.parked.some((p) => hypot(p.x - px, p.z - pz) < 3.4) || L.bikes.some((p) => hypot(p.x - px, p.z - pz) < 2.4)) continue;
    return { x: px, y, z: pz, r };
  } return null;
}
function isopores(L: Layout) {
  const S = L.spots, W = L.net.walks.filter((w) => w.cross < 0), trilhas = (x: number, z: number) => { let m = 99; for (const w of W) for (let i = 0; i + 1 < w.p.length; i++) { const [ax, az] = w.p[i], [bx, bz] = w.p[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, hypot(ax + dx * t - x, az + dz * t - z)); } return m; };
  const portas: Spot[] = Object.values(S).map((p) => ({ ...p })); for (const i of L.inst) { const p = PREDIOS[i.n]; if (p) { const xd = (p.porta[0] + p.porta[1]) / 2, [x, z] = L.local(i, xd * i.s, (p.zc + p.d / 2 + 1.4) * i.s); portas.push({ x, y: i.y, z, r: i.r }); } }
  const alvos: { x: number; z: number; r?: number }[] = [...(CIDADE.postais ?? []).map((p) => p.k), ...(CIDADE.id === 'saotelmo' ? PONTOS : []), 'rodoviaria', 'chegada', 'embarque', 'praia'].filter((k) => S[k]).map((k) => S[k]);
  for (const b of L.blocks) if (b.zone === 'praca' || b.zone === 'parque') alvos.push({ x: b.cx, z: b.cz }); for (const k of ['roupa1', 'hospital', 'roupa2']) if (S[k]) alvos.push(S[k]);
  for (const a of alvos) { if (L.isopores.length >= 13) break; const p = vaga(L, a.x, a.z, trilhas, portas, a.r ?? null); if (!p || L.quiosques.some((q) => hypot(q.x - p.x, q.z - p.z) < 34) || L.isopores.some((q) => hypot(q.x - p.x, q.z - p.z) < 52)) continue; L.put('isopor', p.x, p.z, p.r, { y: p.y }); L.isopores.push(p); }
}

/** Outline on the ground, counter-clockwise, and height of every convex body of a model. */
const PLANTAS = new Map<string, { y0: number; y1: number; p: [number, number][] }[]>();
function planta(n: string) {
  let o = PLANTAS.get(n); if (o) return o; o = []; for (const H of PREFABS[n].hul ?? []) {
    const P: [number, number][] = []; let y0 = 1e9, y1 = -1e9; for (let i = 0; i + 2 < H.length; i += 3) { P.push([H[i], H[i + 2]]); y0 = Math.min(y0, H[i + 1]); y1 = Math.max(y1, H[i + 1]); } P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const meia = (L: [number, number][]) => { const r: [number, number][] = []; for (const q of L) { while (r.length > 1 && (r[r.length - 1][0] - r[r.length - 2][0]) * (q[1] - r[r.length - 2][1]) - (r[r.length - 1][1] - r[r.length - 2][1]) * (q[0] - r[r.length - 2][0]) <= 0) r.pop(); r.push(q); } r.pop(); return r; }, p = [...meia(P), ...meia([...P].reverse())]; if (p.length > 2) o.push({ y0, y1, p });
  } PLANTAS.set(n, o); return o;
}
/** Distance along a horizontal ray to the first wall of a building, with the building. */
function parede(L: Layout, x: number, y: number, z: number, dx: number, dz: number, max: number): { t: number; i: Inst } | null {
  let b: { t: number; i: Inst } | null = null;
  for (const i of L.inst) {
    const P = PREFABS[i.n], R = (hypot(P.w, P.d) / 2) * i.s; if (R < 2 || hypot(i.x - x, i.z - z) > R + max) continue; const c = cos(i.r), s = sin(i.r), ox = ((x - i.x) * c - (z - i.z) * s) / i.s, oz = ((x - i.x) * s + (z - i.z) * c) / i.s, ux = (dx * c - dz * s) / i.s, uz = (dx * s + dz * c) / i.s, h = (y - i.y) / i.s;
    for (const [bx, by, bz, hx, hy, hz, br = 0] of P.col ?? []) { if (Math.abs(h - by) > hy) continue; const C = cos(br), Q = sin(br), px = (ox - bx) * C - (oz - bz) * Q, pz = (ox - bx) * Q + (oz - bz) * C, vx = ux * C - uz * Q, vz = ux * Q + uz * C; let t0 = 0, t1 = max; for (const [p, v, e] of [[px, vx, hx], [pz, vz, hz]]) { if (Math.abs(v) < 1e-9) { if (Math.abs(p) > e) t1 = -1; continue; } const a = (-e - p) / v, d = (e - p) / v; t0 = Math.max(t0, Math.min(a, d)); t1 = Math.min(t1, Math.max(a, d)); } if (t0 < t1 && (!b || t0 < b.t)) b = { t: t0, i }; }
    for (const q of planta(i.n)) { if (h < q.y0 || h > q.y1) continue; let t0 = 0, t1 = max; const p = q.p; for (let k = 0; k < p.length; k++) { const [ax, az] = p[k], [ex, ez] = p[(k + 1) % p.length], nx = ez - az, nz = ax - ex, d = (ox - ax) * nx + (oz - az) * nz, v = ux * nx + uz * nz; if (Math.abs(v) < 1e-9) { if (d > 0) t1 = -1; } else if (v < 0) t0 = Math.max(t0, -d / v); else t1 = Math.min(t1, -d / v); } if (t0 < t1 && (!b || t0 < b.t)) b = { t: t0, i }; }
  } return b;
}
/** The fridge leans against the wall beside the door, never in front of it. */
function geladeiras(L: Layout) {
  const S = L.spots, K = ['zefa', ...(CIDADE.mesas ?? []).map((m) => m.em).filter((k) => !k.startsWith('merc_')), 'posto0', 'posto1', 'posto2', 'posto3'];
  for (const k of K) {
    const p = S[k]; if (!p) continue; const lado = [1, -1].map((m) => ({ m, h: parede(L, p.x, p.y + 0.9, p.z, -sin(p.r) * m, -cos(p.r) * m, 7) })).filter((q) => q.h).sort((a, b) => a.h!.t - b.h!.t)[0]; if (!lado) continue; const f = [sin(p.r) * lado.m, cos(p.r) * lado.m], i0 = lado.h!.i;
    for (const u of [1.75, -1.75, 2.4, -2.4, 3.1, -3.1, 3.9, -3.9]) {
      const T = [-0.36, 0, 0.36].map((d) => parede(L, p.x + f[1] * (u + d), p.y + 0.9, p.z - f[0] * (u + d), -f[0], -f[1], 7)); if (T.some((t) => !t || t.i !== i0) || Math.max(...T.map((t) => t!.t)) - Math.min(...T.map((t) => t!.t)) > 0.09) continue;
      const t = Math.min(...T.map((q) => q!.t)) - 0.35, x = p.x + f[1] * u - f[0] * t, z = p.z - f[0] * u - f[1] * t, r = atan2(f[0], f[1]), y = L.ground(x, z); if (Math.abs(y - p.y) > 0.3 || L.inst.some((i) => i !== i0 && hypot(i.x - x, i.z - z) < 9 && obbHit([x, z, 0.4, 0.38, r], [i.x, i.z, Math.min(3, PREFABS[i.n].w / 2) * i.s, Math.min(3, PREFABS[i.n].d / 2) * i.s, i.r], 0.05)) || L.plants.some((i) => hypot(i.x - x, i.z - z) < 0.7)) continue;
      L.put('geladeira_g', x, z, r, { y }); L.geladeiras.push({ x, y, z, r, k }); break;
    }
  }
}

// The paths of the people on foot are drawn along the kerb before anything stands on the pavement. Once the city is furnished they learn to go round things: the newsstand, the bench, the tree, the corner of a tower.
import { hypot, type V2 } from '../core/math.ts';
import type { Inst, Layout } from './layout.ts';
import { PREFABS } from './prefabs.ts';
import type { RoadNet, WalkEdge } from './roads.ts';

/** A solid seen from above: middle, direction, half sizes. */
interface Caixa { x: number; z: number; c: number; s: number; hx: number; hz: number; de: Inst }
const CELA = 8, /** farther away than this nothing matters */ PERTO = 1.2, /** half of somebody walking, arms included */ CORPO = 0.36, /** how far to the side of the path people keep */ LADO = 0.65, /** and how far from the kerb */ BEIRA = 0.4, /** width of the strips the way is chosen from */ Q = 0.25;

export class Calcadas {
  private net: RoadNet; private lay: Layout; private m = new Map<number, Caixa[]>(); private antes = new Map<number, number>();
  /** whose corner each end of a path is: a half-edge, or -1 in a park */ private dono = new Map<number, number>(); private feitos = new Set<number>(); private nos = new Set<number>();
  constructor(net: RoadNet, lay: Layout) {
    this.net = net; this.lay = lay; for (const i of lay.inst) this.poe(i); for (const i of lay.plants) this.poe(i); net.corners.forEach((c, h) => this.antes.set(c.nx, h));
    for (const w of net.walks) if (w.cross < 0) { if (w.he >= 0) { this.dono.set(w.b, w.he); this.dono.set(w.a, this.antes.get(w.he)!); } else for (const i of [w.a, w.b]) if (!this.dono.has(i)) this.dono.set(i, -1); }
  }
  /** Something has been taken away again. */
  tira(i: Inst) { for (const [k, L] of this.m) if (L.some((o) => o.de === i)) this.m.set(k, L.filter((o) => o.de !== i)); }
  /** Does a box of these half sizes fit there, turned like that, without touching any solid? */
  cabe(x: number, z: number, r: number, hx: number, hz: number): boolean {
    const c = Math.cos(r), s = Math.sin(r), R = hypot(hx, hz), visto = new Set<Caixa>(); for (let u = Math.floor((x - R) / CELA); u <= Math.floor((x + R) / CELA); u++) for (let v = Math.floor((z - R) / CELA); v <= Math.floor((z + R) / CELA); v++) for (const o of this.m.get((u + 512) * 4096 + v + 512) ?? []) {
      if (visto.has(o)) continue; visto.add(o); const dx = o.x - x, dz = o.z - z, k = Math.abs(c * o.c + s * o.s), q = Math.abs(s * o.c - c * o.s); /* two rectangles are apart when one of their four sides has room for a line between them */
      if (Math.abs(dx * c - dz * s) < hx + o.hx * k + o.hz * q && Math.abs(dx * s + dz * c) < hz + o.hx * q + o.hz * k && Math.abs(dx * o.c - dz * o.s) < o.hx + hx * k + hz * q && Math.abs(dx * o.s + dz * o.c) < o.hz + hx * q + hz * k) return false;
    } return true;
  }
  /** Can one get past, on the pavement, whatever stands `s` metres along a half-edge? */
  passagem(h: number, s: number): boolean { const n = this.net, e = n.edges[h >> 1], w = e.walk[h & 1]; for (let o = CORPO; o < w + 1.4; o += 0.12) { let ok = true; for (const d of [-1.9, -1, 0, 1, 1.9]) { const p = n.at(h, s + d, e.hw + o); if (this.folga(p[0], p[1]) < CORPO - 0.02) { ok = false; break; } } if (ok) return true; } return false; }
  private poe(i: Inst) {
    const p = PREFABS[i.n]; if (!p) return; const C = Math.cos(i.r), S = Math.sin(i.r), k = i.s, uma = (bx: number, by: number, bz: number, hx: number, hy: number, hz: number, r = 0) => {
      const x = i.x + (bx * C + bz * S) * k, z = i.z + (-bx * S + bz * C) * k, y = this.lay.ter.y(x, z); if (i.y + (by + hy) * k < y + 0.45 || i.y + (by - hy) * k > y + 2) return; /* a step, or a roof high above */ const a = i.r + r, o: Caixa = { x, z, c: Math.cos(a), s: Math.sin(a), hx: hx * k, hz: hz * k, de: i }, R = hypot(o.hx, o.hz) + PERTO;
      for (let u = Math.floor((x - R) / CELA); u <= Math.floor((x + R) / CELA); u++) for (let v = Math.floor((z - R) / CELA); v <= Math.floor((z + R) / CELA); v++) { const q = (u + 512) * 4096 + v + 512, L = this.m.get(q); if (L) L.push(o); else this.m.set(q, [o]); }
    };
    for (const b of p.col ?? []) uma(b[0], b[1], b[2], b[3], b[4], b[5], b[6]); for (const h of p.hul ?? []) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; h.forEach((v, j) => { lo[j % 3] = Math.min(lo[j % 3], v); hi[j % 3] = Math.max(hi[j % 3], v); }); uma((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, (hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2, (hi[2] - lo[2]) / 2); }
  }
  /** Room around a point, up to 1.2 m: how far the next solid is that stands in the way of somebody walking there, negative inside of one. */
  folga(x: number, z: number): number {
    const L = this.m.get((Math.floor(x / CELA) + 512) * 4096 + Math.floor(z / CELA) + 512); if (!L) return PERTO; let f = PERTO;
    for (const o of L) { const dx = x - o.x, dz = z - o.z, a = Math.abs(dx * o.c - dz * o.s) - o.hx, b = Math.abs(dx * o.s + dz * o.c) - o.hz, d = a > 0 && b > 0 ? hypot(a, b) : Math.max(a, b); if (d < f) f = d; } return f;
  }

  /** The kerb round the corner at the end of a half-edge, with some metres of street before and after it. */
  private quina(h: number): V2[] { const n = this.net, c = n.corners[h], e = n.edges[h >> 1], f = n.edges[c.nx >> 1], v = (q: number[]): V2 => [q[0], q[1]], a = e.len - c.s1; return [v(n.at(h, Math.max(0, a - 7), e.hw)), v(n.at(h, a, e.hw)), ...c.arc, v(n.at(c.nx, c.s2, f.hw)), v(n.at(c.nx, Math.min(f.len, c.s2 + 7), f.hw))]; }
  /** Distance from a kerb: positive on the pavement, negative on the asphalt. */
  private meioFio(L: V2[], x: number, z: number): number { let d = 1e9, lado = 1; for (let i = 0; i + 1 < L.length; i++) { const [ax, az] = L[i], dx = L[i + 1][0] - ax, dz = L[i + 1][1] - az, l = dx * dx + dz * dz; if (l < 1e-6) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)), q = hypot(x - ax - dx * t, z - az - dz * t); if (q < d - 1e-6) { d = q; lado = (x - ax) * -dz + (z - az) * dx >= 0 ? 1 : -1; } } return d * lado; }
  /** The kerb along a half-edge, from the corner behind it to the one ahead. */
  private guia(h: number): V2[] { const n = this.net, p = this.antes.get(h)!, a = this.quina(p), b = this.quina(h), e = n.edges[h >> 1]; return [...a.slice(0, -1), ...n.curb(h, n.corners[p].s2 + 0.01, Math.max(n.corners[p].s2 + 0.02, e.len - n.corners[h].s1)), ...b.slice(2)]; }
  /** Is a point beside this half-edge on the asphalt? */
  naRua(h: number, x: number, z: number): boolean { let L = this.guias.get(h); if (!L) this.guias.set(h, (L = this.guia(h))); return this.meioFio(L, x, z) < 0; }
  private guias = new Map<number, V2[]>();

  /** The middle of the pavement round a corner, along the curve of the kerb; empty where the street simply goes on. */
  private curva(h: number): V2[] {
    const n = this.net, c = n.corners[h], L = this.quina(h), o: V2[] = []; if (c.arc.length < 3) return o; const a = Math.min(5, n.edges[h >> 1].walk[h & 1]), b = Math.min(5, n.edges[c.nx >> 1].walk[c.nx & 1]);
    for (let i = 2; i < L.length - 2; i++) { const t = (i - 1.5) / (L.length - 4), m = ((a || b) * (1 - t) + (b || a) * t) * 0.52, dx = L[i + 1][0] - L[i - 1][0], dz = L[i + 1][1] - L[i - 1][1], l = hypot(dx, dz) || 1; o.push([L[i][0] - (dz / l) * m, L[i][1] + (dx / l) * m]); } return o;
  }
  private curvas = new Map<number, V2[]>(); private daQuina(h: number): V2[] { let c = this.curvas.get(h); if (!c) this.curvas.set(h, (c = this.curva(h))); return c; }
  /** One end of a path, moved once: round the curve in the middle of the pavement, not across the plot behind it. */
  private no(i: number) {
    const h = this.dono.get(i); if (h === undefined || this.nos.has(i)) return; this.nos.add(i); const P = this.net.walkPts[i], c = h < 0 ? [] : this.daQuina(h), L = h < 0 ? null : this.quina(h), alvo = c.length ? c[c.length >> 1] : P; let bx = alvo[0], bz = alvo[1];
    if (this.folga(bx, bz) < CORPO + 0.1) { let bc = 1e9; for (let a = -14; a <= 14; a++) for (let b = -14; b <= 14; b++) { const x = alvo[0] + a * 0.3, z = alvo[1] + b * 0.3, l = hypot(a, b) * 0.3; if (l > 4.2 || (L && this.meioFio(L, x, z) < BEIRA)) continue; const f = this.folga(x, z), k = l * 0.6 + (f < CORPO + 0.1 ? 30 + (CORPO - f) * 20 : (PERTO - f) * 0.6); if (k < bc) { bc = k; bx = x; bz = z; } } } P[0] = bx; P[1] = bz;
  }
  /** A path of the network. It is laid round whatever stands there the first time somebody takes it: a whole city at once would keep a phone waiting. */
  caminho(e: number): WalkEdge {
    const n = this.net, w = n.walks[e]; if (this.feitos.has(e)) return w; this.feitos.add(e); this.no(w.a); this.no(w.b);
    if (w.cross < 0) { if (w.he >= 0) { const a = this.daQuina(this.antes.get(w.he)!), b = this.daQuina(w.he); w.p = [w.p[0], ...a.slice((a.length >> 1) + 1), ...w.p.slice(1, -1), ...b.slice(0, b.length >> 1), w.p[w.p.length - 1]]; } else { w.p[0] = n.walkPts[w.a]; w.p[w.p.length - 1] = n.walkPts[w.b]; } [w.p, w.f] = this.passa(w.p, w.he); }
    else { /* from the corner to the zebra and from the zebra to the other corner; both are laid in the sense of the street beside them */ const [a, A, B, b] = w.p, volta = ([p, f]: [V2[], [number, number][] | undefined]): [V2[], [number, number][]] => [[...p].reverse(), (f ?? p.map((): [number, number] => [-LADO, LADO])).map(([l, r]): [number, number] => [-r, -l]).reverse()], u = volta(this.passa([A, a], w.he)), v = volta(this.passa([b, B], w.he ^ 1)); w.p = [...u[0], ...v[0]]; w.f = [...u[1], ...v[1]]; w.beira = u[0].length - 1; }
    w.len = 0; for (let i = 1; i < w.p.length; i++) w.len += hypot(w.p[i][0] - w.p[i - 1][0], w.p[i][1] - w.p[i - 1][1]); return w;
  }
  /** All of them, for the tests. */
  contorna() { for (let e = 0; e < this.net.walks.length; e++) this.caminho(e); }
  /** One path: of all the ways to keep a little more to the left or to the right, step by step, the one that costs the fewest. */
  private passa(p0: V2[], he: number): [V2[], [number, number][] | undefined] {
    const n = this.net, cum = [0]; let len = 0; for (let i = 1; i < p0.length; i++) cum.push((len += hypot(p0[i][0] - p0[i - 1][0], p0[i][1] - p0[i - 1][1]))); if (len < 1.5) return [p0, undefined]; const k = Math.max(4, Math.round(len / 0.5)), S: V2[] = [], R: [number, number][] = [];
    for (let i = 0, j = 1; i <= k; i++) { const s = (len * i) / k; while (j < cum.length - 1 && cum[j] < s) j++; const t = (s - cum[j - 1]) / (cum[j] - cum[j - 1] || 1), q: V2 = [p0[j - 1][0] + (p0[j][0] - p0[j - 1][0]) * t, p0[j - 1][1] + (p0[j][1] - p0[j - 1][1]) * t]; S.push(q); /* stretches with something near, and some metres to leave the line and come back to it */ if (this.folga(q[0], q[1]) < CORPO + LADO) { const a = Math.max(0, i - 9), b = Math.min(k, i + 9), r = R[R.length - 1]; if (r && a <= r[1]) r[1] = b; else R.push([a, b]); } } if (!R.length) return [p0, undefined];
    const O = new Float32Array(k + 1), P = S.map((q): V2 => [q[0], q[1]]), F: [number, number][] = S.map(() => [-LADO, LADO]), kerb = new Float32Array(k + 1).fill(9), L = he >= 0 ? this.guia(he) : null, larg = he >= 0 ? n.edges[he >> 1].walk[he & 1] : 6, N = he >= 0 ? 11 : 18, M = 2 * N + 1, passo = len / k, lado = (i: number): V2 => { const a = S[Math.max(0, i - 1)], b = S[Math.min(k, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; /* across the path, towards the road */ };
    for (const [a, b] of R) {
      const T: V2[] = [], D: number[] = [], de = new Int8Array((b - a + 1) * M); let c = new Float64Array(M).fill(1e9); c[N] = 0; for (let i = a; i <= b; i++) { T.push(lado(i)); D.push(L ? this.meioFio(L, S[i][0], S[i][1]) : 9); }
      for (let i = a + 1; i <= b; i++) {
        const e = new Float64Array(M).fill(1e9), t = T[i - a], d = D[i - a]; for (let j = 0; j < M; j++) {
          const o = (j - N) * Q, g = d - o; if (i === b ? j !== N : g < -1.2 && j !== N) continue; let q = 0; if (i < b) { const f = this.folga(S[i][0] + t[0] * o, S[i][1] + t[1] * o); q = passo * ((f < 0.08 ? 60 - f * 30 : f < CORPO ? 5 + ((CORPO - f) / CORPO) * 14 : f < 0.8 ? (0.8 - f) * 0.5 : 0) + Math.abs(o) * 0.12 + Math.max(0, g - larg) * 0.5 + (g < BEIRA ? (BEIRA - g) * 5 + (g < 0 ? 3 : 0) : 0)); }
          for (let v = Math.max(0, j - 3); v <= Math.min(M - 1, j + 3); v++) { const s = Math.abs(j - v) * Q, u = c[v] + q + s * 0.7 + Math.max(0, s - passo) * 6; if (u < e[j]) { e[j] = u; de[(i - a) * M + j] = v; } }
        } c = e;
      }
      for (let i = b, j = N; i > a; i--) { O[i] = (j - N) * Q; j = de[(i - a) * M + j]; } for (let i = a; i <= b; i++) { const t = T[i - a]; if (i && i < k) P[i] = [S[i][0] + t[0] * O[i], S[i][1] + t[1] * O[i]]; }
      for (let i = a; i <= b; i++) { F[i] = [0, 0]; /* measured at the end */ kerb[i] = D[i - a] - O[i]; }
    }
    // straight stretches with room on both sides need no points in between
    const p: V2[] = [p0[0]], f: [number, number][] = [F[0]], no = [0], cheio = (g: [number, number]) => g[0] < -LADO + 0.02 && g[1] > LADO - 0.02; let u = 0; for (let i = 1; i < k; i++) { const a = P[u], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; let fora = 0; for (let j = u + 1; j <= i; j++) fora = Math.max(fora, Math.abs((P[j][0] - a[0]) * dz - (P[j][1] - a[1]) * dx) / l); if (fora < 0.06 && (cheio(F[i]) ? cheio(F[u]) || i - u < 2 : i - u < 2 && l < 1.3) && i - u < 24) continue; p.push(P[i]); f.push(F[i]); no.push(i); u = i; } p.push(p0[p0.length - 1]); f.push(F[k]); no.push(k);
    /* how much room there is beside each point, for those who come from either side */
    f.forEach((g, i) => { if (cheio(g)) return; const N2 = [Math.max(0, i - 1), i].filter((j) => j + 1 < p.length).map((j): V2 => { const l = hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1]) || 1; return [(p[j + 1][1] - p[j][1]) / l, -(p[j + 1][0] - p[j][0]) / l]; }), vai = (s: number) => { let r = 0; for (let t = 0.13; t <= LADO + 0.001; t += 0.13) { if (N2.some(([x, z]) => this.folga(p[i][0] + x * t * s, p[i][1] + z * t * s) < CORPO) || (s > 0 && kerb[no[i]] - t < BEIRA - 0.1)) break; r = t; } return r * s; }; f[i] = [vai(-1), vai(1)]; });
    return [p, f];
  }
}

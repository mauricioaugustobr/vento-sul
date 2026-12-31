// Turns the authored polylines into a planar road graph: junctions, curbs, city blocks, driving lanes and footpaths.
import { clamp, hash2, hypot, polyArea, spline, wrapPi, type V2 } from '../core/math.ts';
import { streetName } from './brasil.ts';
import { CIDADE, CLS, ROADS, baseHeight, coastDist, shore, warp, type RoadClass } from './map.ts';
import { viaNova } from './telmo.ts';

/** An old suspension bridge: where along it (0 to 1) its two towers stand, how high they rise above the deck, and the height of the chains between them. */
export const PENSIL = { torre: 0.26, H: 38, corrente(t: number): number { const k = PENSIL.torre, u = Math.min(t, 1 - t); return u < k ? 1.2 + (PENSIL.H - 1.2) * (u / k) ** 1.12 : 3.2 + (PENSIL.H - 3.2) * ((0.5 - u) / (0.5 - k)) ** 2; } };
/** The bridge with a lookout: where along it (0 to 1) its only mast stands, and the heights above the deck between which the stays leave it. */
export const MIRANTE = { f: 0.36, de: 35.2, passo: 1.62, n: 17 };
export interface Edge { id: number; a: number; b: number; cls: string; c: RoadClass; name: string; p: V2[]; s: number[]; y: number[]; len: number; hw: number; trim: [number, number]; bridge: boolean; /** what a low bridge is made of */ ponte?: 'mirante' | 'arco' | 'madeira' | 'saltos' | 'xis' | 'losango' | 'ferro' | 'pensil' | 'vao' | 'mastros'; cw: [boolean, boolean]; /** Pavement width on the right of each direction. */ walk: [number, number] }
export interface Node { id: number; x: number; z: number; y: number; out: { he: number; a: number }[]; sig: boolean; city: boolean; off: number; phase: Map<number, number> }
/** Corner of the curb between an incoming half-edge and the next one around the face. */
export interface Corner { nx: number; s1: number; s2: number; arc: V2[]; node: number }
export interface Face { loop: number[]; poly: V2[]; walk: number[]; he: number[]; inner: V2[]; area: number; block: boolean }
export interface Lane { id: number; p: Float32Array; s: Float32Array; len: number; speed: number; next: number[]; edge: number; he: number; node: number; idx: number; turn: number; from: number }
export interface WalkEdge { a: number; b: number; p: V2[]; len: number; cross: number; he: number; /** room to the left and to the right of each point, where something stands close by (src/world/calcadas.ts) */ f?: [number, number][]; /** crossings: which point is the last one before the road */ beira: number }

export class RoadNet {
  nodes: Node[] = []; edges: Edge[] = []; corners: Corner[] = []; faces: Face[] = []; lanes: Lane[] = [];
  /** Lanes that start each half-edge, inner lane first. */
  heLanes: number[][] = [];
  private novosEncontros = new Set<number>();
  walks: WalkEdge[] = []; walkAdj: number[][] = []; walkPts: V2[] = [];

  constructor() {
    this.node();
    if (CIDADE.id === 'saotelmo') for (const e of this.edges) if (viaNova(e.name)) this.novosEncontros.add(e.a).add(e.b);
    this.junctions(); this.profile(); this.trace(); this.buildLanes(); this.buildWalks();
  }

  // ---- graph
  private node() {
    const polys = ROADS.map((r) => { const p = r.curve ? spline(r.p, 9) : r.p, o: V2[] = [warp(p[0])]; for (let i = 1; i < p.length; i++) { const L = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), m = Math.max(1, Math.round(L / 20)); for (let j = 1; j <= m; j++) o.push(warp([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * j) / m, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * j) / m])); } return o; });
    const cuts: { k: number; t: number; x: number; z: number }[][] = polys.map(() => []);
    const proj = (p: V2[], x: number, z: number) => { let bd = 1e9, bk = 0, bt = 0, bx = 0, bz = 0; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], c = p[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l = dx * dx + dz * dz, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t, d = hypot(px - x, pz - z); if (d < bd - 1e-6) { bd = d; bk = i; bt = t; bx = px; bz = pz; } } return { d: bd, k: bk, t: bt, x: bx, z: bz }; };
    for (let i = 0; i < polys.length; i++) for (const e of [0, polys[i].length - 1]) {
      const q = polys[i][e]; let best: ReturnType<typeof proj> | null = null, bj = -1;
      for (let j = 0; j < polys.length; j++) if (j !== i) { const b = proj(polys[j], q[0], q[1]); if (b.d < 9 && (!best || b.d < best.d)) { best = b; bj = j; } }
      if (best) { q[0] = best.x; q[1] = best.z; cuts[bj].push({ k: best.k, t: best.t, x: best.x, z: best.z }); }
      cuts[i].push({ k: e === 0 ? 0 : polys[i].length - 2, t: e === 0 ? 0 : 1, x: q[0], z: q[1] });
    }
    for (let i = 0; i < polys.length; i++) for (let j = i + 1; j < polys.length; j++) for (let a = 0; a + 1 < polys[i].length; a++) for (let b = 0; b + 1 < polys[j].length; b++) {
      const [p, q, r, s] = [polys[i][a], polys[i][a + 1], polys[j][b], polys[j][b + 1]], d1x = q[0] - p[0], d1z = q[1] - p[1], d2x = s[0] - r[0], d2z = s[1] - r[1], c = d1x * d2z - d1z * d2x; if (Math.abs(c) < 1e-6) continue;
      const t = ((r[0] - p[0]) * d2z - (r[1] - p[1]) * d2x) / c, u = ((r[0] - p[0]) * d1z - (r[1] - p[1]) * d1x) / c; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
      const x = p[0] + d1x * t, z = p[1] + d1z * t; cuts[i].push({ k: a, t, x, z }); cuts[j].push({ k: b, t: u, x, z });
    }
    const get = (x: number, z: number) => { for (const n of this.nodes) if (hypot(n.x - x, n.z - z) < 7) return n.id; this.nodes.push({ id: this.nodes.length, x, z, y: 0, out: [], sig: false, city: true, off: 0, phase: new Map() }); return this.nodes.length - 1; };
    polys.forEach((p, i) => {
      const r = ROADS[i], c = cuts[i].sort((a, b) => a.k + a.t - b.k - b.t).map((q) => ({ ...q, n: get(q.x, q.z) }));
      for (let q = 0; q + 1 < c.length; q++) {
        const A = c[q], B = c[q + 1]; if (A.n === B.n) continue; const na = this.nodes[A.n], nb = this.nodes[B.n], pts: V2[] = [[na.x, na.z]];
        for (let k = A.k + 1; k <= B.k; k++) { const v = p[k]; if (hypot(v[0] - na.x, v[1] - na.z) > 5 && hypot(v[0] - nb.x, v[1] - nb.z) > 5) pts.push([v[0], v[1]]); }
        pts.push([nb.x, nb.z]);
        // split long spans so that the surface can follow the ground
        const d: V2[] = [pts[0]]; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], L = hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.ceil(L / 10)); for (let j = 1; j <= m; j++) d.push([a[0] + ((b[0] - a[0]) * j) / m, a[1] + ((b[1] - a[1]) * j) / m]); }
        const s = [0]; for (let k = 1; k < d.length; k++) s.push(s[k - 1] + hypot(d[k][0] - d[k - 1][0], d[k][1] - d[k - 1][1]));
        const cl = CLS[r.c]; this.edges.push({ id: this.edges.length, a: A.n, b: B.n, cls: r.c as string, c: cl, name: streetName(r.n, (na.x + nb.x) / 2, (na.z + nb.z) / 2), p: d, s, y: [], len: s[s.length - 1], hw: cl.w / 2, trim: [0, 0], bridge: !!r.bridge, ponte: typeof r.bridge === 'string' ? r.bridge : undefined, cw: [false, false], walk: r.walk ?? [cl.walk, cl.walk] });
      }
    });
    for (const e of this.edges) for (const d of [0, 1]) { const he = e.id * 2 + d, n = this.nodes[d ? e.b : e.a], t = this.dir(he, 0.5); n.out.push({ he, a: Math.atan2(t[1], t[0]) }); }
    for (const n of this.nodes) { n.out.sort((a, b) => a.a - b.a); n.city = n.out.every((o) => this.edges[o.he >> 1].c.city); }
  }

  /** Smooth longitudinal profiles with bounded grades. */
  private profile() {
    const base = (x: number, z: number) => baseHeight(x, z, coastDist(x, z), shore.kind);
    for (const n of this.nodes) { let h = 0; for (let i = 0; i < 9; i++) { const r = i ? 14 : 0, a = i * 0.785; h += base(n.x + Math.cos(a) * r, n.z + Math.sin(a) * r); } n.y = Math.max(2.6, h / 9); }
    // relax node heights along graph edges until every grade is acceptable
    // Keep the whole junction level where the new approaches meet a slope.
    // The extra margin covers the terrain triangles next to the seam.
    const end = (e: Edge, i: 0 | 1) => this.novosEncontros.has(i ? e.b : e.a)
      ? Math.min(e.len * 0.4, e.trim[i] + 9) : Math.min(e.len * 0.3, e.trim[i] + 2.5);
    const flat = (e: Edge) => [end(e, 0), end(e, 1)];
    for (let it = 0; it < 60; it++) for (const e of this.edges) { if (e.bridge) continue; const fl = flat(e), a = this.nodes[e.a], b = this.nodes[e.b], m = e.c.grade * (e.len - fl[0] - fl[1]) * 0.9, d = b.y - a.y; if (Math.abs(d) > m) { const k = (Math.abs(d) - m) * 0.5 * Math.sign(d); a.y += k * 0.6; b.y -= k * 0.6; } }
    for (const e of this.edges) {
      const y0 = this.nodes[e.a].y, y1 = this.nodes[e.b].y, n = e.p.length, [f0, f1] = flat(e), run = e.len - f0 - f1, S = e.s.map((s) => clamp(s - f0, 0, run));
      if (e.bridge) { e.y = S.map((s) => { const t = s / run, q = t * t * (3 - 2 * t); return y0 + (y1 - y0) * q + (e.ponte === 'vao' ? 30 : e.ponte === 'saltos' ? 7 : e.ponte === 'xis' ? 8 : e.ponte === 'losango' || e.ponte === 'pensil' ? 13 : e.ponte === 'mirante' ? 8.4 : e.ponte && e.ponte !== 'mastros' ? Math.min(1.1, run * 0.02) : Math.min(26, run * 0.044)) * Math.sin(Math.PI * q); }); continue; }
      const y = e.p.map((q, i) => (S[i] <= 0 ? y0 : S[i] >= run ? y1 : Math.max(2.4, base(q[0], q[1])))), free = (i: number) => S[i] > 0 && S[i] < run;
      const relax = (k: number) => { for (let it = 0; it < k; it++) { let pv = y[0]; for (let i = 1; i < n - 1; i++) { const c = y[i]; if (free(i)) y[i] = (pv + 2 * c + y[i + 1]) / 4; pv = c; } } };
      relax(24);
      // stay inside the cones reachable from both ends, then bound every step from either direction
      const g = Math.max(e.c.grade, (Math.abs(y1 - y0) / run) * 1.02), f = y.slice(), r = y.slice();
      for (let i = 0; i < n; i++) f[i] = r[i] = clamp(y[i], Math.max(y0 - g * S[i], y1 - g * (run - S[i])), Math.min(y0 + g * S[i], y1 + g * (run - S[i])));
      for (let i = 1; i < n; i++) f[i] = clamp(f[i], f[i - 1] - g * (S[i] - S[i - 1]), f[i - 1] + g * (S[i] - S[i - 1])); for (let i = n - 2; i >= 0; i--) f[i] = clamp(f[i], f[i + 1] - g * (S[i + 1] - S[i]), f[i + 1] + g * (S[i + 1] - S[i]));
      for (let i = n - 2; i >= 0; i--) r[i] = clamp(r[i], r[i + 1] - g * (S[i + 1] - S[i]), r[i + 1] + g * (S[i + 1] - S[i])); for (let i = 1; i < n; i++) r[i] = clamp(r[i], r[i - 1] - g * (S[i] - S[i - 1]), r[i - 1] + g * (S[i] - S[i - 1]));
      for (let i = 1; i < n - 1; i++) if (free(i)) y[i] = (f[i] + r[i]) / 2;
      relax(4);
      e.y = y;
    }
  }

  // ---- half-edge geometry (direction 0 = a to b, 1 = b to a)
  edgeOf(he: number) { return this.edges[he >> 1]; }
  /** Position at distance s, shifted `off` metres to the right of travel. Returns [x, z, y]. */
  at(he: number, s: number, off = 0): [number, number, number] {
    const e = this.edges[he >> 1], r = he & 1, q = clamp(r ? e.len - s : s, 0, e.len), S = e.s; let lo = 0, hi = S.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m] <= q) lo = m; else hi = m - 1; }
    const a = e.p[lo], b = e.p[lo + 1], l = S[lo + 1] - S[lo], t = (q - S[lo]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; let nx = -dz, nz = dx;
    // blend normals at the vertices so that offset curves stay continuous
    const j = t < 0.5 ? lo : lo + 1, w = t < 0.5 ? 0.5 - t : t - 0.5, o = j === lo ? lo - 1 : lo + 2; if (o >= 0 && o < e.p.length) { const c = t < 0.5 ? e.p[lo - 1] : e.p[lo + 2], v = t < 0.5 ? a : b, ex = t < 0.5 ? v[0] - c[0] : c[0] - v[0], ez = t < 0.5 ? v[1] - c[1] : c[1] - v[1], k = hypot(ex, ez); nx = nx * (1 - w) + (-ez / k) * w; nz = nz * (1 - w) + (ex / k) * w; const m = hypot(nx, nz); nx /= m; nz /= m; }
    const f = r ? -off : off; return [a[0] + (b[0] - a[0]) * t + nx * f, a[1] + (b[1] - a[1]) * t + nz * f, e.y.length ? e.y[lo] + (e.y[lo + 1] - e.y[lo]) * t : 0];
  }
  dir(he: number, s: number): V2 { const a = this.at(he, Math.max(0, s - 0.5)), b = this.at(he, s + 0.5), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  target(he: number) { const e = this.edges[he >> 1]; return he & 1 ? e.a : e.b; }
  origin(he: number) { const e = this.edges[he >> 1]; return he & 1 ? e.b : e.a; }
  trimStart(he: number) { return this.edges[he >> 1].trim[he & 1]; }
  trimEnd(he: number) { return this.edges[he >> 1].trim[(he & 1) ^ 1]; }

  private junctions() {
    this.corners = new Array(this.edges.length * 2);
    for (const n of this.nodes) for (let i = 0; i < n.out.length; i++) {
      const rev = n.out[i].he, h = rev ^ 1, nx = n.out[(i - 1 + n.out.length) % n.out.length].he, e1 = this.edges[h >> 1], e2 = this.edges[nx >> 1], d1 = this.dir(h, e1.len - 2), d2 = this.dir(nx, 2), w1 = e1.hw, w2 = e2.hw;
      const cr = d1[0] * d2[1] - d1[1] * d2[0], dt = d1[0] * d2[0] + d1[1] * d2[1], th = n.out.length === 1 ? -Math.PI : Math.atan2(cr, dt), r1: V2 = [-d1[1], d1[0]], r2: V2 = [-d2[1], d2[0]]; let s1 = 0, s2 = 0; const arc: V2[] = [];
      if (n.out.length > 1 && th > 0.14 && th < 2.95) {
        // N + r1 w1 - d1 a = N + r2 w2 + d2 b
        const ex = r1[0] * w1 - r2[0] * w2, ez = r1[1] * w1 - r2[1] * w2, a = (ex * d2[1] - ez * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0]), b = (ex * d1[1] - ez * d1[0]) / (d2[0] * -d1[1] + d2[1] * d1[0]) * -1, R = e1.cls === 'rod' || e2.cls === 'rod' ? 12 : e1.cls === 'est' || e2.cls === 'est' || e1.cls === 'terra' || e2.cls === 'terra' ? 7 : 6;
        const t = R * Math.tan(Math.min(th, 2.3) / 2); s1 = clamp(a + t, 0, e1.len * 0.42); s2 = clamp(b + t, 0, e2.len * 0.42);
        const A = this.at(h, e1.len - s1, w1), B = this.at(nx, s2, w2), I: V2 = [n.x + r1[0] * w1 - d1[0] * a, n.z + r1[1] * w1 - d1[1] * a], m = 6; for (let k = 1; k < m; k++) { const q = k / m, u = 1 - q, c = 0.93; const wx = u * u + 2 * c * q * u + q * q; arc.push([(A[0] * u * u + 2 * c * I[0] * q * u + B[0] * q * q) / wx, (A[1] * u * u + 2 * c * I[1] * q * u + B[1] * q * q) / wx]); }
      } else if (th < -0.14) { const a0 = Math.atan2(r1[1], r1[0]), m = Math.max(2, Math.ceil(-th / 0.4)); for (let k = 1; k < m; k++) { const q = k / m, a = a0 + th * q, w = w1 + (w2 - w1) * q; arc.push([n.x + Math.cos(a) * w, n.z + Math.sin(a) * w]); } }
      this.corners[h] = { nx, s1, s2, arc, node: n.id };
    }
    for (const e of this.edges) for (const d of [0, 1] as const) { const o = e.id * 2 + d, inc = this.corners[o ^ 1]; let s2 = 0; for (const c of this.corners) if (c.nx === o) s2 = c.s2; e.trim[d] = Math.max(inc.s1, s2); }
    for (const n of this.nodes) {
      const deg = n.out.length, av = n.out.some((o) => this.edges[o.he >> 1].cls === 'av'); n.sig = deg >= 3 && n.city && av; n.off = hash2(n.id, 77) * 37;
      if (deg >= 3 && n.city) for (const o of n.out) this.edges[o.he >> 1].cw[(o.he & 1) as 0 | 1] = true;
      const ref = n.out.find((o) => this.edges[o.he >> 1].cls === 'av') ?? n.out[0]; for (const o of n.out) { const d = Math.abs(wrapPi((o.a - ref.a) * 2)) / 2; n.phase.set(o.he ^ 1, d < Math.PI / 4 ? 0 : 1); }
    }
  }

  /** Curb samples of a half-edge (its right side) between two distances. */
  curb(he: number, s0: number, s1: number, off?: number): V2[] {
    const e = this.edges[he >> 1], w = off ?? e.hw, o: V2[] = [], push = (s: number) => { const q = this.at(he, s, w); o.push([q[0], q[1]]); }; push(s0);
    const S = he & 1 ? e.s.map((q) => e.len - q).reverse() : e.s; for (const s of S) if (s > s0 + 0.05 && s < s1 - 0.05) push(s); if (s1 > s0 + 0.01) push(s1); return o;
  }
  private trace() {
    const seen = new Uint8Array(this.edges.length * 2), start = new Map<number, number>(); for (const c of this.corners) start.set(c.nx, c.s2);
    for (let h0 = 0; h0 < seen.length; h0++) {
      if (seen[h0]) continue; const loop: number[] = []; let h = h0; while (!seen[h]) { seen[h] = 1; loop.push(h); h = this.corners[h].nx; }
      const poly: V2[] = [], walk: number[] = [], he: number[] = [];
      for (const q of loop) { const e = this.edges[q >> 1], c = this.corners[q]; for (const v of this.curb(q, start.get(q)!, e.len - c.s1)) { poly.push(v); walk.push(e.walk[q & 1]); he.push(q); } const w1 = e.walk[q & 1], w2 = this.edges[c.nx >> 1].walk[c.nx & 1]; c.arc.forEach((v, k) => { poly.push(v); walk.push(w1 + ((w2 - w1) * (k + 1)) / (c.arc.length + 1)); he.push(-1); }); }
      const area = polyArea(poly), block = area > 300 && area < (CIDADE.quadraMax ?? 30000) && loop.every((q) => this.edges[q >> 1].c.city && !this.edges[q >> 1].bridge /* between two bridges there is water */);
      this.faces.push({ loop, poly, walk, he, area, block, inner: block ? insetPoly(poly, walk) : [] });
    }
  }

  // ---- driving lanes
  private buildLanes() {
    const mk = (pts: number[][], speed: number, extra: Partial<Lane>): Lane => { const p = new Float32Array(pts.length * 3), s = new Float32Array(pts.length); pts.forEach((q, i) => { p[i * 3] = q[0]; p[i * 3 + 1] = q[2]; p[i * 3 + 2] = q[1]; if (i) s[i] = s[i - 1] + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]); }); const l: Lane = { id: this.lanes.length, p, s, len: s[s.length - 1], speed, next: [], edge: -1, he: -1, node: -1, idx: 0, turn: 0, from: -1, ...extra }; this.lanes.push(l); return l; };
    for (let he = 0; he < this.edges.length * 2; he++) {
      const e = this.edges[he >> 1], n = e.c.lanes / 2, t0 = this.trimStart(he) + (e.cw[he & 1] ? 1 : 0), t1 = e.len - this.trimEnd(he) - (e.cw[(he & 1) ^ 1] ? 5.6 : 0.5); this.heLanes[he] = [];
      for (let k = 0; k < n; k++) { const off = (k + 0.5) * e.c.lane + (e.cls === 'av' ? 0.15 : 0), pts: number[][] = [], S = he & 1 ? e.s.map((q) => e.len - q).reverse() : e.s; pts.push(this.at(he, t0, off)); for (const s of S) if (s > t0 + 1 && s < t1 - 1) pts.push(this.at(he, s, off)); pts.push(this.at(he, Math.max(t1, t0 + 1), off)); this.heLanes[he].push(mk(pts, e.c.speed, { edge: e.id, he, node: this.target(he), idx: k }).id); }
    }
    for (const n of this.nodes) for (const i of n.out) {
      const h = i.he ^ 1, L1 = this.heLanes[h];
      for (const o of n.out) {
        if (o.he === i.he && n.out.length > 1) continue; const L2 = this.heLanes[o.he], a = this.dir(h, this.edges[h >> 1].len - 2), b = this.dir(o.he, 2), th = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]), turn = Math.abs(th) < 0.6 ? 0 : th > 0 ? 1 : -1;
        for (let k = 0; k < L1.length; k++) {
          if (turn === 1 && k !== L1.length - 1) continue; if (turn === -1 && k !== 0) continue; const l1 = this.lanes[L1[k]], l2 = this.lanes[L2[turn === 1 ? L2.length - 1 : turn === -1 ? 0 : Math.min(k, L2.length - 1)]];
          const m1 = l1.p.length - 3, A = [l1.p[m1], l1.p[m1 + 2], l1.p[m1 + 1]], B = [l2.p[0], l2.p[2], l2.p[1]], D = hypot(B[0] - A[0], B[1] - A[1]), c = Math.min(D * 0.5, 14) * (turn ? 1.05 : 0.8);
          // The two stop lines can be close together at a fork yet far from
          // its centre. Extend each tangent separately to clear the kerb.
          const reach = this.novosEncontros.has(n.id) ? clamp(D / 38, 0.6, 0.9) : 0;
          const ca = reach ? Math.max(c, reach * hypot(A[0] - n.x, A[1] - n.z)) : c;
          const cb = reach ? Math.max(c, reach * hypot(B[0] - n.x, B[1] - n.z)) : c;
          const P = [A[0] + a[0] * ca, A[1] + a[1] * ca], Q = [B[0] - b[0] * cb, B[1] - b[1] * cb], m = Math.max(3, Math.ceil(D / 2.2)), pts: number[][] = [];
          for (let q = 0; q <= m; q++) { const t = q / m, u = 1 - t; pts.push([A[0] * u * u * u + 3 * P[0] * u * u * t + 3 * Q[0] * u * t * t + B[0] * t * t * t, A[1] * u * u * u + 3 * P[1] * u * u * t + 3 * Q[1] * u * t * t + B[1] * t * t * t, A[2] + (B[2] - A[2]) * t]); }
          const cn = mk(pts, turn ? Math.min(7, l1.speed * 0.6) : l1.speed * 0.9, { node: n.id, turn, idx: k, from: l1.id, he: h }); l1.next.push(cn.id); cn.next.push(l2.id);
        }
      }
    }
  }

  /** Seconds-based signal state for an incoming half-edge: 0 red, 1 yellow, 2 green. */
  /** says where the signals are dead: whoever comes first goes first */ apagado: ((x: number, z: number) => boolean) | null = null;
  signal(he: number, time: number): number { const n = this.nodes[this.target(he)]; if (!n.sig || (this.apagado && this.apagado(n.x, n.z))) return 2; const t = (time + n.off) % 38, g = n.phase.get(he) ?? 0, u = g === 0 ? t : (t + 19) % 38; return u < 14 ? 2 : u < 17 ? 1 : 0; }
  /** Pedestrians may cross in front of `he` while its own traffic is stopped. */
  walkSignal(he: number, time: number): boolean { const n = this.nodes[this.target(he)]; if (!n.sig) return true; const t = (time + n.off) % 38, g = n.phase.get(he) ?? 0, u = g === 0 ? t : (t + 19) % 38; return u > 18.5 && u < 32; }

  // ---- footpaths
  private buildWalks() {
    const id = new Map<number, number>(), add = (x: number, z: number) => { this.walkPts.push([x, z]); this.walkAdj.push([]); return this.walkPts.length - 1; };
    const link = (a: number, b: number, p: V2[], cross: number, he: number) => { let len = 0; for (let i = 1; i < p.length; i++) len += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const w: WalkEdge = { a, b, p, len, cross, he, beira: 1 }; this.walks.push(w); this.walkAdj[a].push(this.walks.length - 1); this.walkAdj[b].push(this.walks.length - 1); };
    // a path point at each curb corner whose two sides have pavements
    this.corners.forEach((c, h) => { const e = this.edges[h >> 1], f = this.edges[c.nx >> 1]; const we = Math.min(5, e.walk[h & 1]), wf = Math.min(5, f.walk[c.nx & 1]); if (!we && !wf) return; const w = 0.5 * (we || wf), A = this.at(h, e.len - c.s1, e.hw + w), B = this.at(c.nx, c.s2, f.hw + w); id.set(h, add((A[0] + B[0]) / 2, (A[1] + B[1]) / 2)); });
    const prev = new Map<number, number>(); this.corners.forEach((c, h) => prev.set(c.nx, h));
    for (let h = 0; h < this.edges.length * 2; h++) {
      const e = this.edges[h >> 1], ew = Math.min(5, e.walk[h & 1]); if (!ew) continue; const p = prev.get(h)!, a = id.get(p), b = id.get(h); if (a === undefined || b === undefined) continue;
      const s0 = this.corners[p].s2 + 1, s1 = e.len - this.corners[h].s1 - 1, off = e.hw + ew * 0.52; if (s1 > s0 + 2) link(a, b, [this.walkPts[a], ...this.curb(h, s0, s1, off), this.walkPts[b]], -1, h);
      // zebra crossing at the far end of this half-edge
      if (e.cw[(h & 1) ^ 1]) { const o = h ^ 1, q = prev.get(o)!, c2 = id.get(q); if (c2 !== undefined) { const s = e.len - this.trimEnd(h) - 2.4, A = this.at(h, s, e.hw + 0.8), B = this.at(h, s, -e.hw - 0.8); link(b, c2, [this.walkPts[b], [A[0], A[1]], [B[0], B[1]], this.walkPts[c2]], h, h); } }
    }
    for (const p of CIDADE.passeios ?? []) { const z = p[p.length - 1]; link(add(p[0][0], p[0][1]), add(z[0], z[1]), p, -1, -1); }
  }

  /** Nearest driving lane (not a connector). */
  nearestLane(x: number, z: number, heading?: V2, maxD = 400): { lane: number; s: number; d: number } | null {
    let best: { lane: number; s: number; d: number } | null = null, bd = maxD * maxD;
    for (const l of this.lanes) { if (l.edge < 0) continue; const p = l.p, n = p.length / 3; if (Math.min(Math.abs(p[0] - x), Math.abs(p[(n - 1) * 3] - x)) > l.len + maxD || Math.min(Math.abs(p[2] - z), Math.abs(p[(n - 1) * 3 + 2] - z)) > l.len + maxD) continue;
      for (let i = 0; i + 1 < n; i++) { const ax = p[i * 3], az = p[i * 3 + 2], dx = p[i * 3 + 3] - ax, dz = p[i * 3 + 5] - az, L = dx * dx + dz * dz, t = clamp(((x - ax) * dx + (z - az) * dz) / L, 0, 1), px = ax + dx * t - x, pz = az + dz * t - z; let d = px * px + pz * pz; if (heading) { const c = (dx * heading[0] + dz * heading[1]) / Math.sqrt(L); d += (1 - c) * 260; } if (d < bd) { bd = d; best = { lane: l.id, s: l.s[i] + (l.s[i + 1] - l.s[i]) * t, d: Math.sqrt(px * px + pz * pz) }; } } }
    return best;
  }
  laneAt(id: number, s: number, out: number[] = []): number[] { const l = this.lanes[id], S = l.s; let i = 0, hi = S.length - 2; while (i < hi) { const m = (i + hi + 1) >> 1; if (S[m] <= s) i = m; else hi = m - 1; } const t = clamp((s - S[i]) / (S[i + 1] - S[i] || 1), 0, 1), p = l.p, a = i * 3; out[0] = p[a] + (p[a + 3] - p[a]) * t; out[1] = p[a + 1] + (p[a + 4] - p[a + 1]) * t; out[2] = p[a + 2] + (p[a + 5] - p[a + 2]) * t; const dx = p[a + 3] - p[a], dz = p[a + 5] - p[a + 2], L = hypot(dx, dz) || 1; out[3] = dx / L; out[4] = dz / L; return out; }

  /** Shortest driving route between two points; returns lane ids (lanes and connectors alternate). */
  route(from: number, to: number): number[] {
    const n = this.lanes.length, g = new Float32Array(n).fill(1e9), pv = new Int32Array(n).fill(-1), T = this.lanes[to], tx = T.p[0], tz = T.p[2], heap: [number, number][] = [[0, from]]; g[from] = 0;
    const pop = () => { const r = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return r; };
    while (heap.length) { const [, u] = pop(); if (u === to) break; const L = this.lanes[u]; for (const v of L.next) { const M = this.lanes[v], c = g[u] + M.len * (11 / Math.max(6, M.speed)) + (M.turn ? 9 : 0); if (c < g[v]) { g[v] = c; pv[v] = u; const k = M.p.length - 3; heap.push([c + hypot(M.p[k] - tx, M.p[k + 2] - tz) * 0.5, v]); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } } } 
      // changing to the parallel lane of the same road is allowed
      if (L.edge >= 0) for (const v of this.heLanes[L.he]) if (g[u] + 6 < g[v]) { g[v] = g[u] + 6; pv[v] = u; heap.push([g[v], v]); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } } }
    if (from !== to && pv[to] < 0) return []; const r: number[] = []; for (let u = to; u >= 0; u = pv[u]) r.push(u); return r.reverse();
  }
}

/** Offsets a closed polygon towards its right-hand side (the inside of a face). */
export function insetPoly(p: V2[], w: number[] | number): V2[] {
  const q = p.filter((a, i) => { const b = p[(i + 1) % p.length]; return hypot(a[0] - b[0], a[1] - b[1]) > 0.05; }), W = Array.isArray(w) ? w.filter((_, i) => { const a = p[i], b = p[(i + 1) % p.length]; return hypot(a[0] - b[0], a[1] - b[1]) > 0.05; }) : null, n = q.length;
  return q.map((v, i) => { const a = q[(i - 1 + n) % n], b = q[(i + 1) % n], l1 = hypot(v[0] - a[0], v[1] - a[1]), l2 = hypot(b[0] - v[0], b[1] - v[1]), n1: V2 = [-(v[1] - a[1]) / l1, (v[0] - a[0]) / l1], n2: V2 = [-(b[1] - v[1]) / l2, (b[0] - v[0]) / l2]; let mx = n1[0] + n2[0], mz = n1[1] + n2[1]; const m = hypot(mx, mz) || 1; mx /= m; mz /= m; const k = (W ? W[i] : (w as number)) / Math.max(0.55, mx * n1[0] + mz * n1[1]); return [v[0] + mx * k, v[1] + mz * k] as V2; });
}

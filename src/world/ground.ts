// Builds the meshes of roads, junctions, pavements, plazas, bridge, piers and stairs, plus the matching collision triangles.
import { clamp, clipAxis, hypot, inPoly, lerp, polyArea, segDist2, segT, type V2, type V3 } from '../core/math.ts';
import { PITCH, type Block, type Inst, type Layout, type Zone } from './layout.ts';
import { LARGURA_VAGA } from './imoveis.ts';
import { escadaria, soleiras } from './escadaria.ts';
import { CIDADE } from './map.ts';
import { insetPoly, PENSIL, type Edge, type Face, type RoadNet, MIRANTE } from './roads.ts';
import type { Terrain } from './terrain.ts';

export const KERB = 0.15;
const KERB_WIDTH = 0.16, KERB_BEVEL = 0.025, KERB_DEPTH = KERB + 0.1;
export const CHUNK = 200;
/** Surface ids understood by the ground shader. */
export const T = { plain: 0, av: 1, rua: 2, rod: 3, est: 4, cross: 5, bridge: 6, runway: 7, taxi: 8, yard: 9, kerb: 10, wave: 11, paver: 12, sett: 13, lawn: 14, concrete: 15, plaza: 16, wood: 17, stairs: 18, helipad: 19, court: 20, dirt: 21, shoulder: 22, lime: 23, ondas: 24 };
const ROAD: Record<string, number> = { av: T.av, rua: T.rua, rod: T.rod, est: T.est, terra: T.dirt, pedra: T.sett };
const WALK: Record<Zone, number> = { centro: T.paver, velha: T.sett, vila: T.concrete, orla: T.wave, sope: T.concrete, marina: T.paver, parque: T.paver, praca: T.plaza };
const YARD: Record<Zone, number> = { centro: T.concrete, velha: T.sett, vila: T.lawn, orla: T.paver, sope: T.concrete, marina: T.paver, parque: T.lawn, praca: T.plaza };

/** bridges with their deck close to the water */
const BAIXA = new Set(['arco', 'madeira', 'ferro']);
export class Mesher {
  pos: number[] = []; nor: number[] = []; g: number[] = []; col: number[] = []; idx: number[] = [];
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, a: number, b: number, c: number, t: number, tint = 0xffffff, ao = 255): number { this.pos.push(x, y, z); this.nor.push(nx * 127, ny * 127, nz * 127, 0); this.g.push(a, b, c, t); this.col.push((tint >> 16) & 255, (tint >> 8) & 255, tint & 255, ao); return this.pos.length / 3 - 1; }
  tri(a: number, b: number, c: number) { this.idx.push(a, b, c); }
}
export interface Chunk { cx: number; cz: number; m: Mesher }
interface WalkSection { p: V2; q: V2; y: number; backY: number; run: number }
const mix2 = (a: V2 | V3, b: V2 | V3, t: number): V2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** The piece of a block's slab inside one cell of the draping grid; it is filled as a fan around its first corner. */
function slabCell(p: V2[], i: number, j: number, cell: number): V2[] { const q = clipAxis(clipAxis(clipAxis(clipAxis(p, 0, i * cell, true), 0, (i + 1) * cell, false), 1, j * cell, true), 1, (j + 1) * cell, false); return q.length < 3 ? [] : q.filter((a, k, r) => { const b = r[(k + 1) % r.length]; return hypot(a[0] - b[0], a[1] - b[1]) > 0.01; }); }

export class Ground {
  chunks = new Map<number, Chunk>(); solid = { pos: [] as number[], idx: [] as number[], typ: [] as number[] }; private net: RoadNet; private ter: Terrain; private lay: Layout;
  /** Solid boxes that belong to generated structures: [x, y, z, hx, hy, hz, yaw]. */
  boxes: number[][] = [];
  constructor(net: RoadNet, ter: Terrain, lay: Layout) { this.net = net; this.ter = ter; this.lay = lay; this.roads(); this.junctions(); this.blocks(); this.yards(); this.edges(); this.strips(); this.bridge(); this.elevados(); this.piers(); this.bases(); }

  /** Stands things on the surface as it really is, junctions and slopes included: the height of the middle and how much it leans, from the ground under the four feet (half sizes w, d). */
  settle(list: Inst[], w: number, d: number) {
    type Pe = { x: number; z: number; y: number; h: number }; const C = 8, cells = new Map<number, Pe[]>(), key = (i: number, j: number) => (i + 512) * 1024 + j + 512, F = list.map((i) => { const c = Math.cos(i.r), s = Math.sin(i.r); return [[-w, d], [w, d], [-w, -d], [w, -d]].map(([a, b]): Pe => { const p = { x: i.x + a * c + b * s, z: i.z - a * s + b * c, y: i.y, h: -1e9 }, k = key(Math.floor(p.x / C), Math.floor(p.z / C)), l = cells.get(k); if (l) l.push(p); else cells.set(k, [p]); return p; }); }); const { pos: P, idx: I } = this.solid;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], i1 = Math.floor(Math.max(ax, bx, cx) / C), j0 = Math.floor(Math.min(az, bz, cz) / C), j1 = Math.floor(Math.max(az, bz, cz) / C); for (let i = Math.floor(Math.min(ax, bx, cx) / C); i <= i1; i++) for (let j = j0; j <= j1; j++) { const l = cells.get(key(i, j)); if (!l) continue; const D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 1e-9) continue; for (const p of l) { const u = ((bz - cz) * (p.x - cx) + (cx - bx) * (p.z - cz)) / D, v = ((cz - az) * (p.x - cx) + (ax - cx) * (p.z - cz)) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue; const y = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1]; if (Math.abs(y - p.y) < 3 && y > p.h) p.h = y; } }
    }
    list.forEach((i, n) => { const [a, b, c, e] = F[n]; if (Math.min(a.h, b.h, c.h, e.h) < -1e8) return; const k = Math.cos(i.r), s = Math.sin(i.r), gw = (b.h - a.h + e.h - c.h) / (4 * w), gd = (a.h - c.h + b.h - e.h) / (4 * d); i.y = (a.h + b.h + c.h + e.h) / 4; i.gx = gw * k + gd * s; i.gz = -gw * s + gd * k; });
  }
  private at(x: number, z: number): Mesher { const i = Math.floor((x + 2000) / CHUNK), j = Math.floor((z + 2000) / CHUNK), k = i * 64 + j; let c = this.chunks.get(k); if (!c) this.chunks.set(k, (c = { cx: (i + 0.5) * CHUNK - 2000, cz: (j + 0.5) * CHUNK - 2000, m: new Mesher() })); return c.m; }
  solidQuad(p: number[][], t: number) { const s = this.solid, o = s.pos.length / 3; for (const q of p) s.pos.push(q[0], q[1], q[2]); s.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); s.typ.push(t & 31, t & 31); }
  /** Quad a-b-c-d counter-clockwise seen from the lit side. Each corner: [x, y, z, g0, g1, g2]. */
  quad(a: number[], b: number[], c: number[], d: number[], t: number, o: { solid?: boolean; tint?: number; ao?: number[]; up?: boolean } = {}) {
    const m = this.at((a[0] + c[0]) / 2, (a[2] + c[2]) / 2); let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    let q = [a, b, c, d], ao = o.ao ?? [255, 255, 255, 255]; if (o.up && ny < 0) { q = [d, c, b, a]; ao = [ao[3], ao[2], ao[1], ao[0]]; nx = -nx; ny = -ny; nz = -nz; } const v = q.map((p, i) => m.v(p[0], p[1], p[2], nx, ny, nz, p[3] ?? 0, p[4] ?? 0, p[5] ?? 0, t, o.tint, ao[i])); m.tri(v[0], v[1], v[2]); m.tri(v[0], v[2], v[3]); if (o.solid !== false) this.solidQuad(q, t);
  }
  box(x: number, y: number, z: number, hx: number, hy: number, hz: number, yaw: number, t: number, o: { solid?: boolean; tint?: number; bottom?: boolean } = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (a: number, b: number, q: number, u: number, v: number) => [x + a * c + q * s, y + b, z - a * s + q * c, u, v, 0], X = hx, Y = hy, Z = hz, f = { solid: false, tint: o.tint };
    this.quad(P(-X, Y, Z, -X, 0), P(X, Y, Z, X, 0), P(X, Y, -Z, X, 2 * Z), P(-X, Y, -Z, -X, 2 * Z), t, f); if (o.bottom !== false) this.quad(P(-X, -Y, -Z, 0, 0), P(X, -Y, -Z, 0, 0), P(X, -Y, Z, 0, 0), P(-X, -Y, Z, 0, 0), t, f);
    this.quad(P(-X, -Y, Z, 0, 0), P(X, -Y, Z, 2 * X, 0), P(X, Y, Z, 2 * X, 2 * Y), P(-X, Y, Z, 0, 2 * Y), t, f); this.quad(P(X, -Y, -Z, 0, 0), P(-X, -Y, -Z, 2 * X, 0), P(-X, Y, -Z, 2 * X, 2 * Y), P(X, Y, -Z, 0, 2 * Y), t, f); this.quad(P(X, -Y, Z, 0, 0), P(X, -Y, -Z, 2 * Z, 0), P(X, Y, -Z, 2 * Z, 2 * Y), P(X, Y, Z, 0, 2 * Y), t, f); this.quad(P(-X, -Y, -Z, 0, 0), P(-X, -Y, Z, 2 * Z, 0), P(-X, Y, Z, 2 * Z, 2 * Y), P(-X, Y, -Z, 0, 2 * Y), t, f);
    if (o.solid !== false) this.boxes.push([x, y, z, hx, hy, hz, yaw]);
  }

  /** Match the side walls to the exact road vertices, even on a curved or sloping bridge. */
  private roadSections(e: Edge) {
    const start = e.trim[0], end = e.len - e.trim[1], sections = [start];
    for (const s of e.s) if (s > start + 0.6 && s < end - 0.6) sections.push(s);
    sections.push(end);
    return sections;
  }
  /** Right-hand boundary of each half-edge, in the road graph's [x, z, height] order.
   * Kept just until the last pavement is laid. On bridges the ground can be far below it. */
  private verge: V3[][] = [];
  private roads() {
    for (const e of this.net.edges) {
      const h = e.id * 2, s0 = e.trim[0], s1 = e.len - e.trim[1]; if (s1 - s0 < 0.2) continue;
      const S = this.roadSections(e), t = (BAIXA.has(e.ponte ?? '') ? (e.ponte === 'arco' ? T.sett : e.ponte === 'ferro' ? T.bridge : T.wood) : e.bridge ? T.bridge : ROAD[e.cls]) + 32 * ((e.cw[0] ? 1 : 0) + (e.cw[1] ? 2 : 0));
      const left: V3[] = [], right: V3[] = [];
      let pl: number[] | null = null, pr: number[] = [], pc: number[] = [];
      for (const s of S) {
        const l = this.net.at(h, s, -e.hw), r = this.net.at(h, s, e.hw), c = this.net.at(h, s, 0), a = [l[0], l[2], l[1], -e.hw, s - s0, s1 - s], b = [r[0], r[2], r[1], e.hw, s - s0, s1 - s], m = [c[0], c[2] + 0.02, c[1], 0, s - s0, s1 - s];
        left.push(l); right.push(r);
        if (pl) { this.quad(pl, a, m, pc, t, { up: true }); this.quad(pc, m, b, pr, t, { up: true }); }
        pl = a; pr = b; pc = m;
      }
      this.verge[h] = right;
      this.verge[h ^ 1] = left.reverse();
    }
  }
  /** Heights of the rounded corners, so that the kerb follows the junction exactly. */
  private corner = new Map<V2, number>();
  private joined = new Map<number, V2>();
  private slabs = new Map<Face, V2[]>();
  private junctions() {
    for (const n of this.net.nodes) {
      // the outline takes its height from the end of every street, so that no step is left at the seams
      const poly: number[][] = [], P = (q: number[], up = 0) => poly.push([q[0], q[1], q[2] + up]); let h = n.out[0].he ^ 1;
      for (let i = 0; i < n.out.length; i++) {
        const c = this.net.corners[h], e = this.net.edges[h >> 1], f = this.net.edges[c.nx >> 1], A = this.net.at(h, e.len - c.s1, e.hw), B = this.net.at(c.nx, c.s2, f.hw), K = c.arc.length;
        const a = this.net.at(h, e.len - this.net.trimEnd(h), e.hw);
        P(a);
        // At a nearly straight T junction the two offset lines may run past
        // each other. A backwards segment here folds the whole pavement.
        const addA = c.s1 < this.net.trimEnd(h) - 0.05, addB = c.s2 < this.net.trimStart(c.nx) - 0.05;
        if (!K && addA && addB && e.hw === f.hw && e.walk[h & 1] === f.walk[c.nx & 1] && e.walk[h & 1] &&
            (B[0] - A[0]) * (A[0] - a[0]) + (B[1] - A[1]) * (A[1] - a[1]) < 0) {
          const p = mix2(A, B, 0.5), v: V3 = [p[0], p[1], n.y];
          P(v); this.verge[h].push(v); this.verge[c.nx].unshift(v);
          this.joined.set(h, p);
        } else {
          if (addA) { P(A); this.verge[h].push(A); }
          c.arc.forEach((v, k) => { const y = lerp(A[2], B[2], K > 1 ? k / (K - 1) : 0.5); this.corner.set(v, y); poly.push([v[0], v[1], y]); });
          if (addB) { P(B); this.verge[c.nx].unshift(B); }
        }
        P(this.net.at(c.nx, this.net.trimStart(c.nx), f.hw)); P(this.net.at(c.nx, this.net.trimStart(c.nx), 0), 0.02); h = c.nx ^ 1;
      }
      const dirt = n.out.every((o) => this.net.edges[o.he >> 1].cls === 'terra'), pedra = n.out.some((o) => this.net.edges[o.he >> 1].cls === 'pedra'), d = this.net.dir(n.out[0].he, 1), big = n.sig && n.out.length > 3 && n.out.every((o) => this.net.edges[o.he >> 1].cls === 'av'), t = (dirt ? T.shoulder : pedra ? T.sett : T.cross) + (big ? 32 : 0), hs = 6.6;
      if (poly.length < 3) continue; const m = this.at(n.x, n.z), V = (x: number, y: number, z: number) => m.v(x, y, z, 0, 1, 0, (x - n.x) * d[0] + (z - n.z) * d[1], -(x - n.x) * d[1] + (z - n.z) * d[0], hs, t), vc = V(n.x, n.y + 0.02, n.z), vs = poly.map((p) => V(p[0], p[2], p[1])), so = this.solid, o = so.pos.length / 3; so.pos.push(n.x, n.y + 0.02, n.z); for (const p of poly) so.pos.push(p[0], p[2], p[1]);
      for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length, a = (poly[i][0] - n.x) * (poly[j][1] - n.z) - (poly[i][1] - n.z) * (poly[j][0] - n.x); if (Math.abs(a) < 1e-4) continue; const [u, w] = a > 0 ? [j, i] : [i, j]; m.tri(vc, vs[u], vs[w]); so.idx.push(o, o + 1 + u, o + 1 + w); so.typ.push(t & 31); }
    }
  }

  /** Some samples of a face fall between the trim of a road and the start of
   * a rounded corner. Project them on that side of the actual road mesh. */
  private kerbPoint(p: V2, he: number, from: number) {
    if (he < 0) return { p, y: this.corner.get(p)!, k: 0 };
    const line = this.verge[he];
    let best = Infinity, k = 0, t = 0;
    for (let i = from; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], d = segDist2(p[0], p[1], a[0], a[1], b[0], b[1]);
      if (d < best) { best = d; k = i; t = segT.t; if (d < 1e-12) break; }
    }
    const a = line[k], b = line[k + 1];
    return { p: mix2(a, b, t), y: lerp(a[2], b[2], t), k: k + t };
  }

  /** Join two cross sections from the road to the lot. The face and cap
   * share their vertices with the bevel, so its normal turns smoothly.
   * The same indices are used for collision and for the visible kerb. */
  private pavement(a: WalkSection, b: WalkSection, type: number, joints: number[], outside: boolean, bridge: boolean) {
    const dx = b.p[0] - a.p[0], dz = b.p[1] - a.p[1], l = hypot(dx, dz);
    if (l < 0.001) return;
    const side = ((a.q[0] - a.p[0] + b.q[0] - b.p[0]) * dz - (a.q[1] - a.p[1] + b.q[1] - b.p[1]) * dx) > 0 ? 1 : -1;
    const m = this.at((a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2), s = this.solid;
    const first = m.pos.length / 3, base = s.pos.length / 3, grade = (b.y - a.y) / l, ny = 1 / Math.sqrt(1 + grade * grade);
    const section = ({ p, q, y, backY, run }: WalkSection) => {
      const w = hypot(q[0] - p[0], q[1] - p[1]), width = Math.min(KERB_WIDTH, w), bevel = Math.min(KERB_BEVEL, width * 0.5);
      const lip = mix2(p, q, bevel / (w || 1)), cap = mix2(p, q, width / (w || 1));
      const put = (v: V2, h: number, u: number, ao: number, top: boolean) => {
        const nx = top ? -dx * grade * ny : -dz * side, nz = top ? -dz * grade * ny : dx * side;
        m.v(v[0], h, v[1], nx / l, top ? ny : 0, nz / l, u, run, 0, T.kerb, 0xffffff, ao);
        s.pos.push(v[0], h, v[1]);
      };
      put(p, y - KERB_DEPTH, 0, 150, false);
      put(p, y - bevel, KERB_DEPTH - bevel, 235, false);
      put(lip, y, bevel, 255, true);
      put(cap, y, width, 242, true);
      return { w, cap: [cap[0], y, cap[1], width, run, -1], back: [q[0], backY, q[1], w, run, -1] };
    };
    const A = section(a), B = section(b);
    const tri = (i: number, j: number, k: number) => {
      if (side < 0) [j, k] = [k, j];
      m.tri(first + i, first + j, first + k);
      s.idx.push(base + i, base + j, base + k); s.typ.push(T.kerb);
    };
    for (let i = 0; i < 3; i++) {
      if (!i || B.w > 0.001) tri(i, i + 4, i + 5);
      if (!i || A.w > 0.001) tri(i, i + 5, i + 1);
    }
    // Only the paving has to be split at the grid of the yard. The straight
    // kerb can span several of its cells without any extra vertices.
    let cap = A.cap, back = A.back;
    for (const t of joints) {
      const c = A.cap.map((v, i) => lerp(v, B.cap[i], t)), d = A.back.map((v, i) => lerp(v, B.back[i], t));
      d[1] = this.ter.y(d[0], d[2]) + KERB;
      this.quad(cap, c, d, back, type, { up: true });
      cap = c; back = d;
    }
    // Ground.quad takes its normal from the first three points. Keep those
    // distinct also where the pavement tapers to a point.
    if (B.w > KERB_WIDTH) this.quad(cap, B.cap, B.back, back, type, { up: true });
    else if (A.w > KERB_WIDTH) this.quad(B.cap, cap, back, B.back, type, { up: true });
    if (!outside) return;
    const foot = ({ q, y, run }: WalkSection) => [q[0], bridge ? y - 0.55 : Math.min(y - 0.4, this.ter.y(...q) - 0.25), q[1], 0, run];
    const u = foot(a), v = foot(b);
    if (side > 0) this.quad(v, u, A.back, B.back, T.kerb);
    else this.quad(u, v, B.back, A.back, T.kerb);
    if (bridge) {
      const x = [a.p[0], u[1], a.p[1]], z = [b.p[0], v[1], b.p[1]];
      if (side > 0) this.quad(x, u, v, z, T.concrete);
      else this.quad(z, v, u, x, T.concrete);
    }
  }

  /** Match both boundaries of the pavement. An inset discards duplicate
   * corner points, and the yard slab has extra vertices on its cell grid. */
  private ring(f: Face, type: (i: number) => number, cell = 0) {
    let poly = f.poly;
    if (f.loop.some(h => this.joined.has(h))) {
      poly = f.poly.slice();
      f.he.forEach((h, i) => {
        const j = (i + 1) % poly.length, p = this.joined.get(h);
        if (h !== f.he[j] && p) poly[i] = poly[j] = p;
      });
    }
    let from = 0;
    const edge = poly.map((p, i) => {
      const v = this.kerbPoint(p, f.he[i], i && f.he[i - 1] === f.he[i] ? from : 0);
      from = Math.max(0, Math.floor(v.k) - 1);
      return v;
    });
    const inner = f.block && poly === f.poly ? f.inner : insetPoly(poly, f.walk);
    if (f.block && inner !== f.inner) this.slabs.set(f, inner);
    const ids = poly.map((_, i) => i).filter(i => {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      return hypot(a[0] - b[0], a[1] - b[1]) > 0.05; // same filter as insetPoly
    });
    let run = 0;
    for (let k = 0; k < ids.length; k++) {
      const next = (k + 1) % ids.length, i = ids[k], j = ids[next];
      const a = edge[i], b = edge[j], c = f.walk[i] ? inner[k] : a.p, d = f.walk[j] ? inner[next] : b.p, he = f.he[i];
      const L = hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]);
      if (f.walk[i] < 0.05 && f.walk[j] < 0.05) { run += L; continue; }
      const cuts = [{ u: 0, p: a.p, y: a.y }];
      // A junction can cut one side of a street farther back than the other.
      const endIndex = (i + 1) % poly.length;
      if (he >= 0 && he === f.he[endIndex]) for (let n = Math.floor(a.k) + 1; n < edge[endIndex].k - 1e-6; n++) {
        const [x, z, y] = this.verge[he][n];
        segDist2(x, z, ...a.p, ...b.p);
        if (segT.t > cuts[cuts.length - 1].u + 1e-6 && segT.t < 1 - 1e-6) cuts.push({ u: segT.t, p: [x, z], y });
      }
      cuts.push({ u: 1, p: b.p, y: b.y });
      const joints: number[] = [];
      const h0 = cell ? this.ter.y(...c) : a.y, h1 = cell ? this.ter.y(...d) : b.y;
      if (cell) {
        let straight = true;
        for (const axis of [0, 1]) {
          const start = Math.min(c[axis], d[axis]), end = Math.max(c[axis], d[axis]);
          for (let x = (Math.floor(start / cell) + 1) * cell; x < end; x += cell) {
            const u = (x - c[axis]) / (d[axis] - c[axis]);
            joints.push(u);
            if (Math.abs(this.ter.y(...mix2(c, d, u)) - lerp(h0, h1, u)) >= 0.001) straight = false;
          }
        }
        if (straight) joints.length = 0;
      }
      if (joints.length > 1) joints.sort((l, r) => l - r);
      const bridge = he >= 0 && this.net.edgeOf(he).bridge;
      let prev: WalkSection = { p: a.p, q: c, y: a.y + KERB, backY: h0 + KERB, run };
      for (let n = 1; n < cuts.length; n++) {
        const { u, p, y } = cuts[n], start = cuts[n - 1].u;
        let backY = cell ? h1 : y, inside = joints;
        if (cuts.length > 2) {
          // A trim need not coincide with a grid line. Interpolate on the
          // slab edge there, just as the triangles inside the block do.
          const lo = joints.findLast(t => t <= u) ?? 0, hi = joints.find(t => t > u) ?? 1;
          if (cell && u < 1) backY = lerp(this.ter.y(...mix2(c, d, lo)), this.ter.y(...mix2(c, d, hi)), (u - lo) / (hi - lo));
          inside = joints.filter(t => t > start && t < u).map(t => (t - start) / (u - start));
        }
        const end = { p, q: mix2(c, d, u), y: y + KERB, backY: backY + KERB, run: run + u * L };
        this.pavement(prev, end, type(i), inside, !f.block, bridge);
        prev = end;
      }
      run += L;
    }
    return edge.map(a => a.y);
  }

  private blocks() {
    for (const b of this.lay.blocks) {
      const P = CIDADE.pisos?.[b.zone], N = T as Record<string, number>, w = P ? N[P[0]] : WALK[b.zone], quintal = P ? N[P[1]] : YARD[b.zone]; let front = new Set<number>(); if (b.zone === 'orla') for (const he of b.f.loop) if (this.net.edges[he >> 1].name === 'Av. Beira-Mar') front.add(he); const orla = b.zone === 'orla';
      const cell = this.celula(b);
      this.ring(b.f, (i) => (orla && !front.has(b.f.he[i]) ? T.paver : w), cell);
      this.fillPoly(this.slabs.get(b.f) ?? b.inner, quintal, KERB, 0xffffff, true, cell);
      if (b.zone === 'parque') { const X = b.inner.map((p) => p[0]), Z = b.inner.map((p) => p[1]), pa: V2[] = [], pb: V2[] = []; for (let x = Math.min(...X); x <= Math.max(...X); x += 5) { const p: V2 = [x, b.cz + Math.sin(x / 21) * 9]; if (inPoly(b.inner, p[0], p[1])) pa.push(p); } for (let z = Math.min(...Z); z <= Math.max(...Z); z += 5) { const p: V2 = [b.cx + Math.sin(z / 18) * 7, z]; if (inPoly(b.inner, p[0], p[1])) pb.push(p); } this.ribbon(pa, 3.6, T.plaza, KERB + 0.025, false); this.ribbon(pb, 3.6, T.plaza, KERB + 0.03, false); const q = this.lay.spots.quadra; if (q && inPoly(b.inner, q.x, q.z)) this.drape([[q.x - 9, q.z - 15.5], [q.x + 9, q.z - 15.5], [q.x + 9, q.z + 15.5], [q.x - 9, q.z + 15.5]], b, T.court + 32, KERB + 0.04, 0xffffff, q); }
    }
  }
  /** Gardens, patios, car parks and courts inside the blocks: thin sheets over the slab (+32 marks a sheet, see GROUND_VERT). */
  private yards() {
    const K = { jardim: T.lawn, asfalto: T.plain, quadra: T.court, terreiro: T.dirt, patio: T.paver, pedra: T.sett } as const;
    for (const p of this.lay.patches) { const b = this.lay.blockAt(p.x, p.z); if (b) this.drape(p.poly, b, K[p.k] + 32, KERB + 0.012, p.tint, p, this.celula(b)); }
    this.garagens();
  }
  /** Paint follows the same triangles as the yard. The only solid additions are the perimeter and gate posts. */
  private garagens() {
    for (const { entrada: e, vagas, placa } of this.lay.imoveis) {
      const b = this.lay.blockAt(e.x, e.z)!, cell = this.celula(b), w = vagas.length * LARGURA_VAGA / 2;
      const lado = Math.sign((placa.x - e.x) * Math.cos(e.r) - (placa.z - e.z) * Math.sin(e.r));
      const p = (x: number, z: number) => this.lay.local(e, x * lado, z);
      const ret = (x: number, z: number, a: number, d: number) => [p(x, z), p(a, z), p(a, d), p(x, d)];
      // Mirrored lots reverse the winding. Every painted face must still be visible from above.
      const cima = (pol: V2[]) => polyArea(pol) < 0 ? pol.reverse() : pol;
      const tinta = (pol: V2[], cor = 0xffc337) => this.drape(cima(pol), b, T.concrete + 32, KERB + 0.043, cor, e, cell);
      const muro = (x: number, z: number, hx: number, hz: number, y: number, h: number, cor: number, solid = true) => {
        const [a, d] = p(x, z);
        this.box(a, this.lay.ground(a, d) + y + h / 2, d, hx, h / 2, hz, e.r, T.concrete, { tint: cor, solid });
      };
      this.drape(cima(ret(-w - 0.95, -17.45, w + 4.85, 5.6)), b, T.plain + 32, KERB + 0.025, 0xffffff, e, cell);
      for (let j = 0; j <= vagas.length; j++) {
        const x = -w + j * LARGURA_VAGA;
        tinta(ret(x - 0.09, -16.4, x + 0.09, -3.6), 0xfffcf4);
        if (j === vagas.length) break;
        tinta(ret(x + 0.09, -16.4, x + LARGURA_VAGA - 0.09, -16.22), 0xfffcf4);
        const centro = x + LARGURA_VAGA / 2;
        muro(centro, -16, 1.23, 0.15, -0.04, 0.19, 0xffc337, false);
        // Stencilled numbers 1–4, read from the street in menu order even when the lot is mirrored.
        const tracos = ['bc', 'abdeg', 'abcdg', 'bcfg'][j];
        const segmentos = [[0, -0.72, 0.5, 0.1], [0.4, -0.36, 0.1, 0.36], [0.4, 0.36, 0.1, 0.36],
          [0, 0.72, 0.5, 0.1], [-0.4, 0.36, 0.1, 0.36], [-0.4, -0.36, 0.1, 0.36], [0, 0, 0.5, 0.1]];
        for (const traco of tracos) {
          const [a, d, dx, dz] = segmentos[traco.charCodeAt(0) - 97], u = centro + a - (j ? 0 : 0.4);
          tinta(ret(lado * (u - dx), d - 2.55 - dz, lado * (u + dx), d - 2.55 + dz));
        }
      }
      // Inbound arrow, white edges of the openings and diagonal hatching beside the sign.
      tinta(ret(-0.21, 0.1, 0.21, 3.3));
      tinta([p(-1.2, 0.1), p(0, -1.35), p(1.2, 0.1)]);
      for (let z = -13; z < 1; z += 1.25) tinta([p(w + 0.48, z), p(w + 2.44, z + 1.6), p(w + 2.44, z + 1.88), p(w + 0.48, z + 0.28)]);
      for (const s of [-1, 1]) {
        tinta(ret(s * w - 0.09, -3.6, s * w + 0.09, 4.9), 0xfffcf4);
        muro(s * (w + 0.52), 3.4, 0.3, 0.3, -0.1, 2.4, 0x165365);
        muro(s * (w + 0.52), 3.4, 0.33, 0.33, 2.3, 0.17, 0xffc337, false);
      }
      // Short sections keep low walls close to the ground even on a slight gradient.
      for (const x of [-w - 0.6, w + 4.5]) for (let k = 0; k < 5; k++) {
        const z = -14.95 + k * 4.3;
        muro(x, z, 0.16, 2.15, -0.12, 0.9, 0xeedcc1);
        muro(x, z, 0.2, 2.15, 0.78, 0.1, 0x165365, false);
      }
      muro(1.95, -17.2, w + 2.71, 0.16, -0.24, 1.32, 0x165365);
    }
  }
  private malha = new Map<Block, number>();
  /** Size of the squares a slab is made of: finer where the ground curves, or the grass would come through. */
  private celula(b: Block): number {
    let c = this.malha.get(b); if (c) return c; c = 10; const X = b.inner.map((p) => p[0]), Z = b.inner.map((p) => p[1]); for (let x = Math.ceil(Math.min(...X) / 5) * 5; x <= Math.max(...X) && c > 5; x += 5) for (let z = Math.ceil(Math.min(...Z) / 5) * 5; z <= Math.max(...Z); z += 5) { const y = this.ter.y(x, z), k = Math.max(y - (this.ter.y(x - 5, z) + this.ter.y(x + 5, z)) / 2, y - (this.ter.y(x, z - 5) + this.ter.y(x, z + 5)) / 2); if (k > 0.05 && inPoly(b.inner, x, z)) { c = 5; break; } } this.malha.set(b, c); return c;
  }
  /** Lays a convex polygon exactly on the triangles of a block's slab, so that nothing pokes through. With `o` the surface gets the local coordinates of that frame. */
  private drape(poly: V2[], b: Block, t: number, dy: number, tint: number, o?: { x: number; z: number; r: number }, cell = 10) {
    const slab = this.slabs.get(b.f) ?? b.inner;
    const p = polyArea(slab) < 0 ? slab.slice().reverse() : slab, X = poly.map((q) => q[0]), Z = poly.map((q) => q[1]), c = Math.cos(o?.r ?? 0), s = Math.sin(o?.r ?? 0), i1 = Math.floor(Math.max(...X) / cell), j1 = Math.floor(Math.max(...Z) / cell);
    const cut = (q: V2[], a: V2, d: V2): V2[] => { const r: V2[] = [], side = (v: V2) => (d[0] - a[0]) * (v[1] - a[1]) - (d[1] - a[1]) * (v[0] - a[0]); for (let i = 0; i < q.length; i++) { const u = q[i], v = q[(i + 1) % q.length], su = side(u), sv = side(v); if (su >= 0) r.push(u); if (su > 0 !== sv > 0 && su !== sv) { const k = su / (su - sv); r.push([lerp(u[0], v[0], k), lerp(u[1], v[1], k)]); } } return r; };
    for (let i = Math.floor(Math.min(...X) / cell); i <= i1; i++) for (let j = Math.floor(Math.min(...Z) / cell); j <= j1; j++) {
      const q = slabCell(p, i, j, cell); for (let k = 1; k + 1 < q.length; k++) {
        let A = q[0], B = q[k], C = q[k + 1]; const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-3) continue; if (area < 0) [B, C] = [C, B]; const w = Math.abs(area), h = [A, B, C].map((v) => this.ter.y(v[0], v[1]));
        const g = cut(cut(cut(poly, A, B), B, C), C, A); if (g.length < 3) continue; const m = this.at((i + 0.5) * cell, (j + 0.5) * cell);
        const v = g.map((e) => { const kb = ((e[0] - A[0]) * (C[1] - A[1]) - (e[1] - A[1]) * (C[0] - A[0])) / w, kc = ((B[0] - A[0]) * (e[1] - A[1]) - (B[1] - A[1]) * (e[0] - A[0])) / w, sx = this.ter.y(e[0] + 2, e[1]) - this.ter.y(e[0] - 2, e[1]), sz = this.ter.y(e[0], e[1] + 2) - this.ter.y(e[0], e[1] - 2), l = Math.hypot(sx / 4, 1, sz / 4), dx = o ? e[0] - o.x : 0, dz = o ? e[1] - o.z : 0; return m.v(e[0], h[0] + (h[1] - h[0]) * kb + (h[2] - h[0]) * kc + dy, e[1], -sx / 4 / l, 1 / l, -sz / 4 / l, dx * c - dz * s, dx * s + dz * c, 0, t, tint); });
        for (let n = 1; n + 1 < v.length; n++) m.tri(v[0], v[n + 1], v[n]);
      }
    }
  }
  /** Drapes a polygon over the ground by clipping it to a grid. */
  fillPoly(poly: V2[], t: number, dy: number, tint: number, solid = true, cell = 10) {
    const p = polyArea(poly) < 0 ? poly.slice().reverse() : poly, X = p.map((q) => q[0]), Z = p.map((q) => q[1]), i0 = Math.floor(Math.min(...X) / cell), i1 = Math.floor(Math.max(...X) / cell), j0 = Math.floor(Math.min(...Z) / cell), j1 = Math.floor(Math.max(...Z) / cell);
    for (let i = i0; i <= i1; i++) { for (let j = j0; j <= j1; j++) { const q = slabCell(p, i, j, cell); if (q.length < 3) continue; const m = this.at((i + 0.5) * cell, (j + 0.5) * cell), v = q.map((a) => { const y = this.ter.y(a[0], a[1]) + dy, sx = this.ter.y(a[0] + 2, a[1]) - this.ter.y(a[0] - 2, a[1]), sz = this.ter.y(a[0], a[1] + 2) - this.ter.y(a[0], a[1] - 2), l = Math.hypot(sx / 4, 1, sz / 4); return m.v(a[0], y, a[1], -sx / 4 / l, 1 / l, -sz / 4 / l, 0, 0, 0, t, tint); }), o = this.solid.pos.length / 3; if (solid) for (const a of q) this.solid.pos.push(a[0], this.ter.y(a[0], a[1]) + dy, a[1]); for (let k = 1; k + 1 < q.length; k++) { m.tri(v[0], v[k + 1], v[k]); if (solid) { this.solid.idx.push(o, o + k + 1, o + k); this.solid.typ.push(t & 31); } } } }
  }
  /** Strip that follows a polyline; profile y comes from the ground unless given. */
  ribbon(p: V2[], w: number, t: number, dy: number, solid: boolean, y?: number, tint?: number) {
    let pl: number[] | null = null, pr: number[] = [], run = 0; let total = 0; for (let i = 1; i < p.length; i++) total += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    for (let i = 0; i < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; if (i) run += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const L: V2 = [p[i][0] - (nx * w) / 2, p[i][1] - (nz * w) / 2], R: V2 = [p[i][0] + (nx * w) / 2, p[i][1] + (nz * w) / 2], yl = (y ?? this.ter.y(L[0], L[1])) + dy, yr = (y ?? this.ter.y(R[0], R[1])) + dy, A = [L[0], yl, L[1], -w / 2, run, total - run], B = [R[0], yr, R[1], w / 2, run, total - run]; if (pl) this.quad(pl, A, B, pr, t, { up: true, solid, tint }); pl = A; pr = B; }
  }

  /** Pavements that border open country and the shoulders of roads without pavement. */
  private edges() {
    for (const f of this.net.faces) {
      if (f.block) continue;
      const n = f.poly.length, q = f.poly;
      const y = this.ring(f, (i) => (f.walk[i] > 6 ? T.wave : T.concrete));
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (f.walk[i] > 0.05 || f.walk[j] > 0.05) continue; const he = f.he[i] >= 0 ? f.he[i] : f.he[j]; if (he >= 0 && this.net.edges[he >> 1].bridge) continue; const a = q[i], b = q[j], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) continue; const O = (k: number): V2 => { const p = q[k], u = q[(k - 1 + n) % n], v = q[(k + 1) % n], d = hypot(v[0] - u[0], v[1] - u[1]) || 1; return [p[0] - ((v[1] - u[1]) / d) * 1.5, p[1] + ((v[0] - u[0]) / d) * 1.5]; }, c = O(i), d = O(j); this.quad([a[0], y[i], a[1], 0, 0], [b[0], y[j], b[1], 0, 0], [d[0], y[j] - 0.5, d[1], 1.5, 0], [c[0], y[i] - 0.5, c[1], 1.5, 0], T.shoulder, { up: true }); }
    }
    this.corner.clear();
    this.joined.clear();
    this.slabs.clear();
    this.verge.length = 0;
  }
  private strips() {
    const K = { taxi: T.taxi, pista: T.runway, patio: T.yard, trilha: T.dirt, trilho: T.shoulder, calcada: (T as Record<string, number>)[CIDADE.pisos?.praca?.[0] ?? 'plaza'], madeira: T.wood } as const; for (const s of this.lay.strips) if (s.kind === 'trilho') this.trilhos(s.p, s.y ?? 0);
    for (const s of this.lay.strips) {
      if (s.kind === 'escada') { escadaria(this, this.lay, s); continue; }
      if (s.kind === 'patio' && s.y === undefined) { /* laid over the ground as it is */ const a = s.p[0], b = s.p[1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (-(b[1] - a[1]) / l) * s.w * 0.5, v = ((b[0] - a[0]) / l) * s.w * 0.5; this.fillPoly([[a[0] - u, a[1] - v], [b[0] - u, b[1] - v], [b[0] + u, b[1] + v], [a[0] + u, a[1] + v]], T.yard, 0.05, 0xffffff, true, 4); continue; }
      const p: V2[] = [];
      for (let i = 0; i + 1 < s.p.length; i++) {
        const a = s.p[i], b = s.p[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / 60));
        for (let j = i ? 1 : 0; j <= m; j++) p.push([lerp(a[0], b[0], j / m), lerp(a[1], b[1], j / m)]);
      }
      this.ribbon(p, s.w, K[s.kind], s.kind === 'pista' ? 0.06 : s.kind === 'patio' ? 0.035 : 0.05, false, s.y);
    }
    const h = this.lay.spots.helipad; if (h) { const P = (a: number, c: number) => [h.x + a, h.y + 0.08, h.z + c, a, c, 0]; this.quad(P(-11, -11), P(11, -11), P(11, 11), P(-11, 11), T.helipad, { up: true, solid: false }); } for (const l of this.lay.guias) this.ribbon(l, 0.42, T.taxi, 0.075, false, this.lay.spots.pista?.y); for (const k of ['heli0', 'heli1', 'heli2', 'heli3']) { const q = this.lay.spots[k], P = (a: number, c: number) => [q.x + a, q.y + 0.07, q.z + c, a, c, 0]; if (q) this.quad(P(-10.5, -10.5), P(10.5, -10.5), P(10.5, 10.5), P(-10.5, 10.5), T.helipad, { up: true, solid: false }); }
    // lime lines of the pitch on the hill
    { const { x, y, z, l, w } = PITCH, lime = (a: number, b: number, c: number, d: number) => { const L = hypot(c - a, d - b) || 1, u = ((d - b) / L) * 0.07, v = ((c - a) / L) * 0.07, P = (p: number, q: number, e: number, s: number) => [x + p + u * e, y + 0.03, z + q - v * e, e, s, 0]; this.quad(P(a, b, -1, 0), P(a, b, 1, 0), P(c, d, 1, L), P(c, d, -1, L), T.lime, { up: true, solid: false }); }; const loop = (p: number[][]) => p.forEach((q, i) => { const n = p[(i + 1) % p.length]; lime(q[0], q[1], n[0], n[1]); });
      loop([[-l, -w], [l, -w], [l, w], [-l, w]]); lime(0, -w, 0, w); loop(Array.from({ length: 28 }, (_, i) => [Math.cos((i / 28) * 6.2832) * 4.2, Math.sin((i / 28) * 6.2832) * 4.2])); for (const s of [-1, 1]) { lime(s * l, -7.5, s * (l - 7), -7.5); lime(s * (l - 7), -7.5, s * (l - 7), 7.5); lime(s * (l - 7), 7.5, s * l, 7.5); } }
    for (const q of CIDADE.cordas ?? []) { const at = (t: number) => [0, 1, 2].map((i) => lerp(q.a[i], q.b[i], t) - (i === 1 ? q.flecha * 4 * t * (1 - t) : 0)); for (let i = 0; i < 16; i++) this.cable([...at(i / 16), ...at((i + 1) / 16)], 0.02, 0x8a7a5a); }
    // the pitch of a stadium: mown in bands, all its lines
    { const E = CIDADE.estadio; if (E) { const c = Math.cos(E.r), s = Math.sin(E.r), { l, w } = E, P = (u: number, v: number, h: number) => [E.x + u * c - v * s, E.y + h, E.z + u * s + v * c, u, v, 0], reta = (a: number, b: number, p: number, q: number) => { const n = hypot(p - a, q - b) || 1, i = ((q - b) / n) * 0.06, j = (-(p - a) / n) * 0.06; this.quad(P(a - i, b - j, 0.034), P(a + i, b + j, 0.034), P(p + i, q + j, 0.034), P(p - i, q - j, 0.034), T.lime, { up: true, solid: false }); }, arco = (x: number, z: number, r: number, a: number, b: number, n: number) => { for (let k = 0; k < n; k++) { const p = a + ((b - a) * k) / n, q = a + ((b - a) * (k + 1)) / n; reta(x + Math.cos(p) * r, z + Math.sin(p) * r, x + Math.cos(q) * r, z + Math.sin(q) * r); } };
      for (let k = 0; k < 14; k++) { const a = -l - 4 + ((2 * l + 8) * k) / 14, b = a + (2 * l + 8) / 14; for (let j = 0; j < 4; j++) { const p = -w - 3.4 + ((2 * w + 6.8) * j) / 4, q = p + (2 * w + 6.8) / 4; this.quad(P(a, p, 0.018), P(b, p, 0.018), P(b, q, 0.018), P(a, q, 0.018), T.lawn, { up: true, solid: false, tint: k % 2 ? 0xe6ffd2 : 0xb4dc96 }); } }
      reta(-l, -w, l, -w); reta(l, -w, l, w); reta(l, w, -l, w); reta(-l, w, -l, -w); reta(0, -w, 0, w); arco(0, 0, 9.15, 0, 6.2832, 40); arco(0, 0, 0.12, 0, 6.2832, 8); for (const e of [-1, 1]) { for (const [a, b] of [[16.5, 20.16], [5.5, 9.16]]) { reta(e * l, -b, e * (l - a), -b); reta(e * (l - a), -b, e * (l - a), b); reta(e * (l - a), b, e * l, b); } arco(e * (l - 11), 0, 0.12, 0, 6.2832, 8); const t = Math.acos(5.5 / 9.15), m = e > 0 ? Math.PI : 0; arco(e * (l - 11), 0, 9.15, m - t, m + t, 12); for (const f of [-1, 1]) { const o = e > 0 ? (f > 0 ? Math.PI : Math.PI / 2) : f > 0 ? -Math.PI / 2 : 0; arco(e * l, f * w, 1, o, o + Math.PI / 2, 5); } } } }
    // paved grounds by the water: port yard, promenade
    for (const [x0, z0, x1, z1, y, k] of CIDADE.lajes ?? []) { if (!y) { this.fillPoly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], k === 'patio' ? T.yard : T.paver, 0.06, 0xffffff, true, 5); continue; } const n = Math.ceil((x1 - x0) / 50), P = (x: number, z: number) => [x, y, z, 0, 0]; for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n); this.quad(P(a, z0), P(b, z0), P(b, z1), P(a, z1), k === 'patio' ? T.yard : T.paver, { up: true, solid: false }); } }
  }

  /** Cable-stayed bridge: deck edges, parapets, girder, pylons, stays. */
  /** Concrete parapet along the right-hand edge of a line of [x, z, y] points. */
  private parapet(L: number[][]) {
    const n = L.map((_, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * 0.35, ((b[0] - a[0]) / l) * 0.35]; }), I = (i: number, y: number) => [L[i][0], L[i][2] + y, L[i][1]], O = (i: number, y: number) => [L[i][0] + n[i][0], L[i][2] + y, L[i][1] + n[i][1]];
    for (let i = 0; i + 1 < L.length; i++) {
      const j = i + 1;
      this.quad(I(i, 0.95), I(j, 0.95), I(j, 0), I(i, 0), T.concrete);
      this.quad(O(i, 0.95), O(j, 0.95), I(j, 0.95), I(i, 0.95), T.concrete);
      this.quad(O(i, -1), O(j, -1), O(j, 0.95), O(i, 0.95), T.concrete);
    }
    for (const i of [0, L.length - 1]) { this.quad(O(i, -0.2), I(i, -0.2), I(i, 0.95), O(i, 0.95), T.concrete); this.quad(I(i, -0.2), O(i, -0.2), O(i, 0.95), I(i, 0.95), T.concrete); }
  }
  private bridge() {
    // where a bridge meets the road, its parapet follows the rounded corner of the junction
    this.net.corners.forEach((c, h) => { const e = this.net.edges[h >> 1], f = this.net.edges[c.nx >> 1]; if (!e.bridge && !f.bridge) return; const A = this.net.at(h, e.len - this.net.trimEnd(h), e.hw), B = this.net.at(h, e.len - c.s1, e.hw), C = this.net.at(c.nx, c.s2, f.hw), D = this.net.at(c.nx, this.net.trimStart(c.nx), f.hw), K = c.arc.length, L = [A, B, ...c.arc.map((v, k) => [v[0], v[1], lerp(B[2], C[2], K > 1 ? k / (K - 1) : 0.5)]), C, D].filter((p, i, r) => !i || hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) > 0.05); if (L.length > 1) this.parapet(L); });
    for (const e of this.net.edges) {
      if (!e.bridge) continue; if (BAIXA.has(e.ponte ?? '')) { this.ponteBaixa(e); continue; }
      const h = e.id * 2, W = e.hw, st: number[][] = [], S = this.roadSections(e);
      const at = (s: number, o: number, dy: number, u = 0): number[] => { const p = this.net.at(h, s, o); return [p[0], p[2] + dy, p[1], u, s, 0]; };
      for (let i = 0; i + 1 < S.length; i++) {
        const a = S[i], b = S[i + 1], girder = W * 0.55;
        // Positive offsets are to the right. Mirror winding across the centreline
        // so the parapets face out of the concrete and the entire soffit faces down.
        for (const k of [-1, 1]) {
          const A = (o: number, y: number) => at(a, k * o, y), B = (o: number, y: number) => at(b, k * o, y);
          const face = (p: number[], q: number[], r: number[], s: number[]) => k < 0 ? this.quad(p, q, r, s, T.concrete) : this.quad(s, r, q, p, T.concrete);
          face(A(W, 0), B(W, 0), B(W, 0.95), A(W, 0.95));
          face(A(W, 0.95), B(W, 0.95), B(W + 0.35, 0.95), A(W + 0.35, 0.95));
          face(A(W + 0.35, 0.95), B(W + 0.35, 0.95), B(W + 0.35, -1), A(W + 0.35, -1));
          face(A(W + 0.35, -1), B(W + 0.35, -1), B(girder, -2.1), A(girder, -2.1));
        }
        this.quad(at(a, girder, -2.1), at(a, -girder, -2.1), at(b, -girder, -2.1), at(b, girder, -2.1), T.concrete);
      }
      if (e.ponte === 'saltos') { this.saltos(e, st); for (const c of st) this.cable(c, 0.07); continue; }
      if (e.ponte === 'xis') { this.xis(e, st); for (const c of st) this.cable(c, 0.09, 0xffc21a); continue; }
      if (e.ponte === 'pensil') { this.pensil(e, st); for (const c of st) this.cable(c, 0.06, 0xc3c9cb); continue; }
      if (e.ponte === 'vao') { this.vao(e); continue; }
      if (e.ponte === 'mirante') { this.mirante(e, st); for (const c of st) this.cable(c, 0.075, 0xdfe4e6); continue; }
      if (e.ponte === 'losango') { this.losango(e, st); for (const c of st) this.cable(c, 0.1, 0xf6f4ee); continue; }
      const solto = e.ponte === 'mastros', py = solto ? [0.3, 0.7] : [0.32, 0.68]; for (const f of py) { const s = f * e.len, p = this.net.at(h, s, 0), d = this.net.dir(h, s), yaw = Math.atan2(d[0], d[1]), top = p[2] + 44, bed = -14; for (const k of [-1, 1]) { const q = this.net.at(h, s, k * (W + 1.6)); this.box(q[0], (top + bed) / 2, q[1], 1.05, (top - bed) / 2, 1.7, yaw, T.concrete, { tint: 0xf4f1ea }); } this.box(p[0], p[2] - 3.4, p[1], W + 2.4, 1.1, 1.6, yaw, T.concrete, { tint: 0xf4f1ea, solid: false }); if (!solto) { this.box(p[0], top - 4, p[1], W + 0.6, 1.2, 1.1, yaw, T.concrete, { tint: 0xf4f1ea, solid: false }); this.box(p[0], p[2] + 22, p[1], W + 0.6, 0.8, 0.9, yaw, T.concrete, { tint: 0xf4f1ea, solid: false }); } this.box(p[0], -1.5, p[1], W + 6, 2.6, 5, yaw, T.concrete, {});
        for (let i = 1; i <= 9; i++) for (const g of [-1, 1]) for (const k of [-1, 1]) { const s2 = clamp(s + g * i * (e.len * 0.0195 + 1.4), 3, e.len - 3), a = this.net.at(h, s, k * (W + 1.6)), b = this.net.at(h, s2, k * (W + 0.2)); st.push([a[0], top - 3 - i * 1.5 + 1, a[1], b[0], b[2] + 0.9, b[1]]); } }
      for (const c of st) this.cable(c, 0.09); for (const f of [0.06, 0.16, 0.84, 0.94]) { const p = this.net.at(h, f * e.len, 0), d = this.net.dir(h, f * e.len), g = Math.min(this.ter.y(p[0], p[1]), 0) - 1, y1 = p[2] - 2.1; if (y1 - g > 2) this.box(p[0], (y1 + g) / 2, p[1], 3.4, (y1 - g) / 2, 1, Math.atan2(d[0], d[1]), T.concrete, {}); }
      this.lay.spots.ponte = (() => { const p = this.net.at(h, e.len / 2, 3); return { x: p[0], y: p[2], z: p[1], r: 0 }; })();
    }
  }
  /** Three arches that leap from one side of the deck to the other, with the hangers that carry it. */
  private saltos(e: RoadNet['edges'][0], st: number[][]) {
    const h = e.id * 2, W = e.hw + 3.4, a0 = e.len * 0.1, L = (e.len * 0.8) / 3; for (let k = 0; k < 3; k++) {
      const m = 30, lado = k % 2 ? -1 : 1, H = [30, 36, 30][k], P: number[][] = []; for (let i = 0; i <= m; i++) { const t = i / m, s = a0 + L * (k + t), q = this.net.at(h, s, lado * W * Math.cos(Math.PI * t)), y = Math.max(-3, q[2] - 6 + (H + 6) * Math.sin(Math.PI * t) ** 0.86); P.push([q[0], y, q[1]]); if (i > 3 && i < m - 3 && i % 2 === 0) for (const o of [-1, 1]) { const d = this.net.at(h, s, o * (e.hw + 0.25)); st.push([q[0], y - 0.6, q[1], d[0], d[2] + 0.9, d[1]]); } }
      for (let i = 0; i < m; i++) this.viga(P[i], P[i + 1], 1.25 - 0.5 * Math.sin((Math.PI * (i + 0.5)) / m));
      for (const t of [0, 1]) { const s = a0 + L * (k + t), d = this.net.dir(h, s), q = this.net.at(h, s, t ? -lado * W : lado * W); this.box(q[0], -1.2, q[1], 3.2, 3.4, 3.2, Math.atan2(d[0], d[1]), T.concrete, { tint: 0xf4f1ea }); const c = this.net.at(h, s, 0); this.box(c[0], (c[2] - 2.2) / 2 - 1.5, c[1], e.hw + 2.6, (c[2] - 2.2) / 2 + 1.5, 1.2, Math.atan2(d[0], d[1]), T.concrete, { tint: 0xf4f1ea }); }
    }
  }
  /** One mast in the shape of an X that stands astride the deck, and its yellow stays. */
  private xis(e: RoadNet['edges'][0], st: number[][]) {
    const h = e.id * 2, W = e.hw, s = e.len / 2, H = 80, P = (o: number, y: number): number[] => { const q = this.net.at(h, s, o); return [q[0], y, q[1]]; }, d = this.net.dir(h, s), yaw = Math.atan2(d[0], d[1]), c = this.net.at(h, s, 0); for (const k of [-1, 1]) {
      const a = P(k * (W + 8), -4), b = P(-k * (W + 4), H), L = (t: number) => [0, 1, 2].map((i) => lerp(a[i], b[i], t)); for (let i = 0; i < 6; i++) this.viga(L(i / 6), L((i + 1) / 6), 2.3 - i * 0.16); this.box(a[0], -1.2, a[2], 4.6, 3, 5, yaw, T.concrete, {}); const q = this.net.at(h, s, k * (W + 6)); this.boxes.push([q[0], 6, q[1], 1.6, 8, 2, yaw]);
      const n = 13; for (let i = 1; i <= n; i++) for (const g of [-1, 1]) { const p = L(0.62 + 0.34 * (i / n)), z = this.net.at(h, clamp(s + g * (9 + (i * (e.len / 2 - 16)) / n), 3, e.len - 3), -k * (W + 0.2)); st.push([p[0], p[1], p[2], z[0], z[2] + 0.9, z[1]]); }
    }
    this.box(c[0], c[2] - 3.1, c[1], W + 5.4, 0.9, 1.6, yaw, T.concrete, { tint: 0xf4f1ea, solid: false }); for (const f of [0.06, 0.2, 0.8, 0.94]) { const p = this.net.at(h, f * e.len, 0), v = this.net.dir(h, f * e.len), g = Math.min(this.ter.y(p[0], p[1]), 0) - 1, y1 = p[2] - 2.1; if (y1 - g > 2) this.box(p[0], (y1 + g) / 2, p[1], 3.4, (y1 - g) / 2, 1, Math.atan2(v[0], v[1]), T.concrete, {}); }
  }
  /** One mast like a cut diamond: two legs that lean out as far as the deck and meet again high above it, with a fan of stays to both sides. */
  private losango(e: RoadNet['edges'][0], st: number[][]) {
    const h = e.id * 2, W = e.hw, s = e.len / 2, c = this.net.at(h, s, 0), y0 = c[2], H = y0 + 86, P = (o: number, y: number): number[] => { const q = this.net.at(h, s, o); return [q[0], y, q[1]]; }, d = this.net.dir(h, s), yaw = Math.atan2(d[0], d[1]), mix = (a: number[], b: number[], t: number) => [0, 1, 2].map((i) => lerp(a[i], b[i], t)); const C = P(0, H - 22);
    for (const k of [-1, 1]) { const a = P(k * 3.4, -5), m = P(k * (W + 6.2), y0 - 2), b = P(k * 1.1, H - 22); for (let i = 0; i < 3; i++) this.viga(mix(a, m, i / 3), mix(a, m, (i + 1) / 3), 2.5); for (let i = 0; i < 6; i++) this.viga(mix(m, b, i / 6), mix(m, b, (i + 1) / 6), 2.4 - i * 0.16); const q = this.net.at(h, s, k * (W + 5.4)); this.boxes.push([q[0], y0 + 4, q[1], 1.7, 7, 2.4, yaw]); }
    for (const [y, a, w, t] of [[H - 16.5, 7, 1.75, 0xf6f4ee], [H - 5, 5.2, 1.35, 0xf6f4ee], [H + 2.4, 2.6, 0.3, 0xc8322b]]) this.box(c[0], y, c[1], w, a, w, yaw, T.concrete, { tint: t, solid: false }); void C; this.box(c[0], -1.4, c[1], 7.5, 3.4, 9, yaw, T.concrete, {}); this.box(c[0], y0 - 3.2, c[1], W + 6, 1, 1.8, yaw, T.concrete, { tint: 0xf6f4ee, solid: false });
    const n = 15; for (let i = 1; i <= n; i++) for (const g of [-1, 1]) for (const k of [-1, 1]) { const y = H - 21 + 19 * (i / n), z = this.net.at(h, clamp(s + g * (10 + (i * (e.len / 2 - 18)) / n), 3, e.len - 3), k * (W + 0.2)), p = P(k * 0.9, y); st.push([p[0], p[1], p[2], z[0], z[2] + 0.9, z[1]]); }
    for (const f of [0.05, 0.16, 0.27, 0.73, 0.84, 0.95]) { const p = this.net.at(h, f * e.len, 0), v = this.net.dir(h, f * e.len), g = Math.min(this.ter.y(p[0], p[1]), 0) - 1, y1 = p[2] - 2.1; if (y1 - g > 2) this.box(p[0], (y1 + g) / 2, p[1], 3.4, (y1 - g) / 2, 1, Math.atan2(v[0], v[1]), T.concrete, {}); } this.lay.spots.ponte = (() => { const p = this.net.at(h, e.len * 0.4, 3); return { x: p[0], y: p[2], z: p[1], r: 0 }; })();
  }
  /** One bare mast astride the deck, with a round lookout on its head. The mast is a model that the city puts there; here are its stays, the beam it carries the deck with, its foot and the other piers. */
  private mirante(e: RoadNet['edges'][0], st: number[][]) {
    const h = e.id * 2, W = e.hw, s = MIRANTE.f * e.len, c = this.net.at(h, s, 0), d = this.net.dir(h, s), yaw = Math.atan2(d[0], d[1]), n = MIRANTE.n; for (let i = 0; i < n; i++) for (const g of [-1, 1]) for (const k of [-1, 1]) { const longe = Math.min(g < 0 ? s - 5 : e.len - s - 5, 142), z = this.net.at(h, clamp(s + g * (12 + ((longe - 12) * (i + 0.6)) / n), 3, e.len - 3), k * (W + 0.2)); st.push([c[0] + d[0] * g * 2.6 - d[1] * k * 0.36, c[2] + MIRANTE.de + i * MIRANTE.passo, c[1] + d[1] * g * 2.6 + d[0] * k * 0.36, z[0], z[2] + 0.9, z[1]]); }
    this.box(c[0], c[2] - 3.2, c[1], W + 2.4, 1, 2.2, yaw, T.concrete, { tint: 0xe9e5da, solid: false }); this.box(c[0], -1.6, c[1], W + 6.4, 3, 7, yaw, T.concrete, {}); for (const f of [0.05, 0.16, 0.72, 0.84, 0.95]) { const p = this.net.at(h, f * e.len, 0), v = this.net.dir(h, f * e.len), g = Math.min(this.ter.y(p[0], p[1]), 0) - 1, y1 = p[2] - 2.1; if (y1 - g > 2) this.box(p[0], (y1 + g) / 2, p[1], 3.4, (y1 - g) / 2, 1, Math.atan2(v[0], v[1]), T.concrete, {}); }
    this.lay.spots.ponte = (() => { const p = this.net.at(h, e.len * 0.5, 3); return { x: p[0], y: p[2], z: p[1], r: 0 }; })();
  }
  /** The old suspension bridge: two towers of riveted lattice on piers of stone, chains of iron bars from shore to shore, a truss that keeps the deck stiff and tall trestles on both sides. */
  private vao(e: RoadNet['edges'][0]) {
    const h = e.id * 2, W = e.hw, C = 0xe4e1d8, at = (s: number) => { const p = this.net.at(h, s, 0), d = this.net.dir(h, s); return { x: p[0], z: p[1], y: p[2], yaw: Math.atan2(d[0], d[1]) }; }, fundo = (x: number, z: number) => Math.max(-16, Math.min(this.ter.y(x, z), 0)) - 1;
    for (const f of [0.37, 0.63]) { // the two great piers: twin blades, and the girder that thickens towards them
      const s = f * e.len, c = at(s), y1 = c.y - 8.6, g = fundo(c.x, c.z); for (const k of [-3.4, 3.4]) { const q = at(s + k); this.box(q.x, (y1 + g) / 2, q.z, W * 0.62, (y1 - g) / 2, 0.95, q.yaw, T.concrete, { tint: C }); } this.box(c.x, -1.3, c.z, W + 5, 3.2, 9, c.yaw, T.concrete, { tint: 0xbdb9ae });
      for (let i = -17; i <= 17; i++) { const q = at(s + i * 3), a = 6.6 * (1 - Math.abs(i) / 17.5) ** 1.7; if (a < 0.12) continue; this.box(q.x, q.y - 2 - a / 2, q.z, W * 0.64, a / 2, 1.56, q.yaw, T.concrete, { tint: C, solid: false }); }
    }
    for (let s = 0.045 * e.len; s < e.len * 0.96; s += e.len * 0.0775) { const f = s / e.len; if (f > 0.31 && f < 0.69) continue; const c = at(s), g = Math.min(this.ter.y(c.x, c.z), 0) - 1, y1 = c.y - 3.4; if (y1 - g < 2) continue; this.box(c.x, (y1 + g) / 2, c.z, W * 0.42, (y1 - g) / 2, 1.05, c.yaw, T.concrete, { tint: C }); this.box(c.x, y1 + 0.6, c.z, W * 0.74, 0.7, 1.5, c.yaw, T.concrete, { tint: C, solid: false }); if (this.ter.y(c.x, c.z) < 0) this.box(c.x, -1.2, c.z, W * 0.7, 2, 3.4, c.yaw, T.concrete, { tint: 0xbdb9ae }); }
    const m = this.net.at(h, e.len / 2, W - 1.1); this.lay.spots.ponte = { x: m[0], y: this.net.at(h, e.len / 2, 0)[2] + 0.16, z: m[1], r: 0 };
  }
  private pensil(e: RoadNet['edges'][0], st: number[][]) {
    const h = e.id * 2, W = e.hw + 0.9, L = e.len, A = 0xb4bbbe, P = (s: number, o: number, dy: number): number[] => { const q = this.net.at(h, s, o); return [q[0], this.net.at(h, s, 0)[2] + dy, q[1]]; }, yaw = (s: number) => { const d = this.net.dir(h, s); return Math.atan2(d[0], d[1]); }, mix = (a: number[], b: number[], t: number) => [0, 1, 2].map((i) => lerp(a[i], b[i], t));
    // the stiffening truss, half above and half below the deck
    const n = Math.round((L - 6) / 6.4), S = (i: number) => 3 + ((L - 6) * i) / n; for (const k of [-1, 1]) for (let i = 0; i < n; i++) { this.viga(P(S(i), k * W, 1.35), P(S(i + 1), k * W, 1.35), 0.15, A); this.viga(P(S(i), k * W, -3.3), P(S(i + 1), k * W, -3.3), 0.18, A); this.viga(P(S(i), k * W, i % 2 ? 1.35 : -3.3), P(S(i + 1), k * W, i % 2 ? -3.3 : 1.35), 0.1, A); this.viga(P(S(i), k * W, -3.3), P(S(i), k * W, 1.35), 0.07, A); }
    for (let i = 0; i <= n; i += 2) this.viga(P(S(i), -W, -3.2), P(S(i), W, -3.2), 0.16, A);
    // the chains and what hangs from them
    const m = 64; for (const k of [-1, 1]) for (let i = 0; i < m; i++) { const a = 4 + ((L - 8) * i) / m, b = 4 + ((L - 8) * (i + 1)) / m, p = P(a, k * (W + 0.35), PENSIL.corrente(a / L)), q = P(b, k * (W + 0.35), PENSIL.corrente(b / L)); this.viga(p, q, 0.27, A); if (i && PENSIL.corrente(a / L) > 4.2 && Math.abs(Math.min(a / L, 1 - a / L) - PENSIL.torre) > 0.012) st.push([...p, ...P(a, k * W, 1.3)]); }
    for (const f of [PENSIL.torre, 1 - PENSIL.torre]) { // the towers
      const s = f * L, d = this.net.at(h, s, 0), top = PENSIL.H + 0.6, pe = 3.4 - d[2], Q = (k: number, g: number, t: number) => { const y = lerp(pe, top, t), w = 1.15 * (0.35 + 1.1 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.7))); return P(s + g * w, k * (W + 0.75 + 0.9 * (1 - t)), y); }; this.box(d[0], 0.2, d[1], W + 4.2, 3.4, 3.6, yaw(s), T.sett, { tint: 0xcfc6b4 });
      for (const k of [-1, 1]) { for (const g of [-1, 1]) for (let i = 0; i < 9; i++) { this.viga(Q(k, g, i / 9), Q(k, g, (i + 1) / 9), 0.34, A); if (g > 0) { this.viga(Q(k, i % 2 ? 1 : -1, i / 9), Q(k, i % 2 ? -1 : 1, (i + 1) / 9), 0.12, A); this.viga(Q(k, -1, (i + 1) / 9), Q(k, 1, (i + 1) / 9), 0.12, A); } } const q = this.net.at(h, s, k * (W + 1.1)); this.boxes.push([q[0], d[2] + 3, q[1], 0.6, 6, 1.5, yaw(s)]); this.box(P(s, k * (W + 0.75), top)[0], d[2] + top + 0.5, P(s, k * (W + 0.75), top)[2], 0.9, 0.6, 1.5, yaw(s), T.concrete, { tint: A, solid: false }); }
      const X = [0.06, 0.24, 0.62, 0.8, 0.98]; for (let i = 0; i < X.length; i++) { this.viga(Q(-1, 0, X[i]), Q(1, 0, X[i]), 0.3, A); if (i < X.length - 1 && i !== 1) for (const k of [-1, 1]) this.viga(Q(k, 0, X[i]), Q(-k, 0, X[i + 1]), 0.18, A); }
    }
    for (const f of [0.035, 0.09, 0.145, 0.2, 0.8, 0.855, 0.91, 0.965]) { // trestles
      const s = f * L, c = this.net.at(h, s, 0), g = Math.max(this.ter.y(c[0], c[1]), -6) - 0.6, alto = c[2] - 3.4 - g; if (alto < 1.5) continue; const Q = (k: number, q: number, t: number) => { const p = P(s + q * (1.2 + 1.4 * (1 - t)), k * (W - 0.4 + 1.6 * (1 - t)), 0); p[1] = g + alto * t; return p; }, z = Math.max(1, Math.round(alto / 7)); this.box(c[0], Math.max(g, 0) - 0.2, c[1], W + 2.4, 1.5, 3.6, yaw(s), T.sett, { tint: 0xcfc6b4 });
      for (const k of [-1, 1]) for (const q of [-1, 1]) this.viga(Q(k, q, 0), Q(k, q, 1), 0.3, A); for (let i = 0; i < z; i++) { const a = i / z, b = (i + 1) / z; for (const q of [-1, 1]) { this.viga(Q(-1, q, a), Q(1, q, b), 0.12, A); this.viga(Q(1, q, a), Q(-1, q, b), 0.12, A); this.viga(Q(-1, q, b), Q(1, q, b), 0.14, A); } for (const k of [-1, 1]) { this.viga(Q(k, -1, a), Q(k, 1, b), 0.12, A); this.viga(Q(k, -1, b), Q(k, 1, b), 0.14, A); } } void mix;
    }
    this.lay.spots.ponte = (() => { const p = this.net.at(h, L * 0.5, e.hw - 1.4); return { x: p[0], y: p[2], z: p[1], r: 0 }; })();
  }
  /** The underside and the edges of a thin deck, for whoever looks up from the water. */
  private forro(e: Edge, W: number, dy: number, t: number, tint: number) {
    const h = e.id * 2, S = this.roadSections(e), P = (s: number, o: number, y: number): number[] => { const p = this.net.at(h, s, o), c = this.net.at(h, s, 0); return [p[0], c[2] + y, p[1], o, s, 0]; };
    for (let i = 0; i + 1 < S.length; i++) {
      const a = S[i], b = S[i + 1]; this.quad(P(a, W, dy), P(a, -W, dy), P(b, -W, dy), P(b, W, dy), t, { solid: false, tint });
      for (const k of [-1, 1]) { const q = [P(a, k * W, 0.02), P(b, k * W, 0.02), P(b, k * W, dy), P(a, k * W, dy)]; if (k > 0) q.reverse(); this.quad(q[0], q[1], q[2], q[3], t, { solid: false, tint }); }
    }
  }
  /** A low wall that follows the slope of a deck: `y0` to `y1` above it, from `o0` out to `o1` metres off the middle. */
  private mureta(e: Edge, a: number, b: number, k: number, o0: number, o1: number, y0: number, y1: number, t: number, tint: number, solid = true) {
    const h = e.id * 2, P = (s: number, o: number, y: number): number[] => { const p = this.net.at(h, s, k * o), c = this.net.at(h, s, 0); return [p[0], c[2] + y, p[1], s, y, 0]; }, face = (q: number[][]) => { if (k > 0) q.reverse(); this.quad(q[0], q[1], q[2], q[3], t, { solid, tint }); };
    face([P(a, o0, y0), P(b, o0, y0), P(b, o0, y1), P(a, o0, y1)]); face([P(a, o0, y1), P(b, o0, y1), P(b, o1, y1), P(a, o1, y1)]); face([P(a, o1, y1), P(b, o1, y1), P(b, o1, y0), P(a, o1, y0)]); face([P(a, o1, y0), P(b, o1, y0), P(b, o0, y0), P(a, o0, y0)]);
  }
  /** Riveted trusses on both sides of the deck, tied together overhead, on piers of stone. */
  private ferro(e: RoadNet['edges'][0]) {
    const h = e.id * 2, W = e.hw + e.walk[0] + 0.3, s0 = e.trim[0], s1 = e.len - e.trim[1], n = Math.max(2, Math.round((s1 - s0) / 5)), S = (i: number) => s0 + ((s1 - s0) * i) / n, V = 0x3f6f5c, A = (i: number, k: number, dy: number): number[] => { const p = this.net.at(h, S(i), k * W); return [p[0], this.net.at(h, S(i), 0)[2] + dy, p[1]]; }, alto = 5.3; this.forro(e, W - 0.1, -0.24, T.concrete, 0x5d7a6c);
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) { this.viga(A(i, k, -0.35), A(i + 1, k, -0.35), 0.26, V); if (i > 0 && i < n - 1) this.viga(A(i, k, alto), A(i + 1, k, alto), 0.2, V); if (i > 0) this.viga(A(i, k, -0.3), A(i, k, alto), 0.14, V); const p = i < n / 2; if (i === 0) this.viga(A(0, k, -0.2), A(1, k, alto), 0.2, V); else if (i === n - 1) this.viga(A(i, k, alto), A(i + 1, k, -0.2), 0.2, V); else this.viga(A(i + (p ? 0 : 1), k, alto), A(i + (p ? 1 : 0), k, -0.2), 0.1, V); for (const u of [0.5, 1.05]) this.viga(A(i, k * 0.985, u), A(i + 1, k * 0.985, u), 0.05, V); const a = A(i, k, 0), b = A(i + 1, k, 0); this.boxes.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.55, (a[2] + b[2]) / 2, 0.2, 0.62, hypot(b[0] - a[0], b[2] - a[2]) / 2 + 0.05, Math.atan2(b[0] - a[0], b[2] - a[2])]); }
    for (let i = 1; i < n; i++) { this.viga(A(i, -1, alto), A(i, 1, alto), 0.13, V); if (i < n - 1) this.viga(A(i, -1, alto), A(i + 1, 1, alto), 0.07, V); } for (let i = 0; i <= n; i++) { const c = this.net.at(h, S(i), 0), d = this.net.dir(h, S(i)), yaw = Math.atan2(d[0], d[1]); this.box(c[0], c[2] - 0.45, c[1], W + 0.1, 0.18, 0.16, yaw, T.concrete, { tint: V, solid: false }); }
    const q = Math.max(1, Math.round((s1 - s0) / 34)); for (let i = 0; i <= q; i++) { const s = s0 + ((s1 - s0) * i) / q, c = this.net.at(h, s, 0), d = this.net.dir(h, s), g = Math.min(this.ter.y(c[0], c[1]), 0) - 1.4, y1 = c[2] - 0.65; if (y1 > g + 0.4) this.box(c[0], (y1 + g) / 2, c[1], W + 0.5, (y1 - g) / 2, 1.1, Math.atan2(d[0], d[1]), T.sett, { tint: 0xd9ccb4 }); }
  }
  /** Elevated ways over a street: deck, parapets, T-shaped pillars, a ramp at each end. */
  private elevados() {
    for (const v of this.lay.elevados) {
      const n = v.p.length, W = v.w / 2, dir = (i: number): V2 => { const a = v.p[Math.max(0, i - 1)], b = v.p[Math.min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, A = (i: number, o: number, y: number) => { const d = dir(i); return [v.p[i][0] - d[1] * o, y, v.p[i][1] + d[0] * o, o, v.s[i], 0]; };
      for (let i = 0; i + 1 < n; i++) {
        const j = i + 1, a = v.y[i], b = v.y[j], ga = a - v.g[i] < 3 ? v.g[i] - 0.4 : a - 0.95, gb = b - v.g[j] < 3 ? v.g[j] - 0.4 : b - 0.95; this.quad(A(i, -W, a), A(i, W, a), A(j, W, b), A(j, -W, b), T.plain, { up: true }); this.quad(A(i, W, ga), A(i, -W, ga), A(j, -W, gb), A(j, W, gb), T.concrete);
        for (const k of [-1, 1]) { const f = (p: number[], q: number[], r: number[], s: number[], solid = true) => (k > 0 ? this.quad(p, q, r, s, T.concrete, { solid }) : this.quad(s, r, q, p, T.concrete, { solid })), h0 = Math.min(0.95, 0.15 + Math.min(v.s[i], v.s[n - 1] - v.s[i]) * 0.2), h1 = Math.min(0.95, 0.15 + Math.min(v.s[j], v.s[n - 1] - v.s[j]) * 0.2); f(A(i, k * W, a), A(j, k * W, b), A(j, k * W, b + h1), A(i, k * W, a + h0)); f(A(i, k * W, a + h0), A(j, k * W, b + h1), A(j, k * (W + 0.3), b + h1), A(i, k * (W + 0.3), a + h0)); f(A(i, k * (W + 0.3), a + h0), A(j, k * (W + 0.3), b + h1), A(j, k * (W + 0.3), gb), A(i, k * (W + 0.3), ga)); }
      }
      for (const i of v.pilar) { const d = dir(i), yaw = Math.atan2(d[0], d[1]), y = v.y[i] - 0.95, g = v.g[i] - 0.5; this.box(v.p[i][0], (y - 0.9 + g) / 2, v.p[i][1], 0.62, (y - 0.9 - g) / 2, 0.95, yaw, T.concrete, {}); this.box(v.p[i][0], y - 0.45, v.p[i][1], W * 0.82, 0.45, 0.95, yaw, T.concrete, {}); }
    }
  }
  /** Square beam between two points in space. */
  private viga(a: number[], b: number[], r: number, tint = 0xf6f4ee) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, u = [d[2] / (hypot(d[0], d[2]) || 1), 0, -d[0] / (hypot(d[0], d[2]) || 1)], w = [(d[1] * u[2]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (-d[1] * u[0]) / l], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], P = (p: number[], k: number, e: number) => { const [x, y] = C[k & 3]; return [p[0] + (u[0] * x + w[0] * y) * r, p[1] + (u[1] * x + w[1] * y) * r, p[2] + (u[2] * x + w[2] * y) * r, k, e, 0]; }; for (let k = 0; k < 4; k++) this.quad(P(a, k, 0), P(a, k + 1, 0), P(b, k + 1, l), P(b, k, l), T.concrete, { solid: false, tint }); }
  /** Sleepers and rails on the ballast. */
  private trilhos(p: V2[], y: number) {
    let resto = 0; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, yaw = Math.atan2(dx, dz); for (let s = resto; s < L; s += 0.72) { this.box(a[0] + dx * s, y + 0.1, a[1] + dz * s, 1.05, 0.07, 0.12, yaw, T.wood, { solid: false, tint: 0x8d7458, bottom: false }); resto = s + 0.72 - L; } for (const k of [-0.53, 0.53]) this.box((a[0] + b[0]) / 2 + dz * k, y + 0.22, (a[1] + b[1]) / 2 - dx * k, 0.035, 0.06, L / 2 + 0.03, yaw, T.concrete, { solid: false, tint: 0x6d6a68, bottom: false }); }
  }
  /** A low bridge: arches of stone with a solid parapet, or posts, beams and rails of timber. */
  private ponteBaixa(e: RoadNet['edges'][0]) {
    if (e.ponte === 'ferro') { this.ferro(e); return; } const h = e.id * 2, W = e.hw, s0 = e.trim[0], s1 = e.len - e.trim[1], pedra = e.ponte === 'arco', tint = pedra ? 0xd9ccb4 : 0xb59672, at = (s: number, o: number, y: number, u = 0, v = 0): number[] => { const p = this.net.at(h, s, o); return [p[0], y, p[1], u, v, 0]; }, deck = (s: number) => this.net.at(h, s, 0)[2], chao = (s: number, o: number) => { const p = this.net.at(h, s, o); return this.ter.y(p[0], p[1]); };
    if (pedra) {
      const n = Math.max(1, Math.round((s1 - s0) / 9)), L = (s1 - s0) / n; for (const k of [-1, 1]) {
        for (let a = 0; a < n; a++) { // the wall of each span, cut out along half a circle
          const m = 12, x0 = s0 + a * L, r = L * 0.39, c = x0 + L / 2, y0 = Math.min(deck(x0), deck(x0 + L)) - 0.55 - r; for (let i = 0; i <= m + 1; i++) { const q = (i === 0 ? x0 : c - r * Math.cos((Math.PI * (i - 1)) / m)), w = i === m + 1 ? x0 + L : c - r * Math.cos((Math.PI * i) / m), yq = i === 0 ? -1.5 : Math.max(-1.5, y0 + r * Math.sin((Math.PI * (i - 1)) / m)), yw = i === m + 1 ? -1.5 : Math.max(-1.5, y0 + r * Math.sin((Math.PI * i) / m)), A = at(q, k * (W + 0.3), yq, q, yq), B = at(w, k * (W + 0.3), i === 0 ? -1.5 : yw, w, 0), C = at(w, k * (W + 0.3), deck(w), w, 3), D = at(q, k * (W + 0.3), deck(q), q, 3); if (k > 0) this.quad(A, B, C, D, T.sett, { tint, solid: false }); else this.quad(B, A, D, C, T.sett, { tint, solid: false }); if (i > 0 && i <= m && k > 0) this.quad(at(q, -W - 0.3, yq, 0, q), at(w, -W - 0.3, yw, 0, w), at(w, W + 0.3, yw, 4, w), at(q, W + 0.3, yq, 4, q), T.sett, { tint, solid: false }); }
          if (a) { const p = this.net.at(h, x0, 0), d = this.net.dir(h, x0); this.box(p[0], (deck(x0) - 2.4) / 2, p[1], W + 0.5, (deck(x0) + 0.4) / 2, L * 0.11, Math.atan2(d[0], d[1]), T.sett, { tint }); }
        }
        { const Q = this.roadSections(e); for (let i = 0; i + 1 < Q.length; i++) { this.mureta(e, Q[i], Q[i + 1], k, W, W + 0.34, -0.1, 0.9, T.sett, tint); this.mureta(e, Q[i], Q[i + 1], k, W - 0.06, W + 0.4, 0.89, 1.01, T.concrete, tint, false); } }
      }
      return;
    }
    this.forro(e, W + 0.1, -0.16, T.wood, tint);
    for (let s = s0, i = 0; s <= s1 + 0.1; s += 4, i++) { const q = Math.min(s, s1), y = deck(q), d = this.net.dir(h, q), yaw = Math.atan2(d[0], d[1]); for (const k of [-1, 1]) { const p = this.net.at(h, q, k * (W - 0.1)), g = Math.min(chao(q, k * W), y - 0.6) - 1.2; this.box(p[0], (y + 1.05 + g) / 2, p[1], 0.13, (y + 1.05 - g) / 2, 0.13, yaw, T.wood, { tint, solid: true }); } const c = this.net.at(h, q, 0); this.box(c[0], y - 0.42, c[1], W + 0.35, 0.14, 0.14, yaw, T.wood, { tint, solid: false }); if (i % 2 === 0) for (const k of [-1, 1]) { const a = at(q, k * (W - 0.3), y - 0.6), b = at(q, -k * (W - 0.3), Math.min(chao(q, -k * W), y - 1.6) - 0.2); this.cable([...a.slice(0, 3), ...b.slice(0, 3)], 0.07, tint); } }
    for (const k of [-1, 1]) for (let i = 0, m = Math.max(1, Math.round((s1 - s0) / 4)); i < m; i++) { const a = s0 + ((s1 - s0) * i) / m, b = s0 + ((s1 - s0) * (i + 1)) / m, p = this.net.at(h, (a + b) / 2, k * (W - 0.1)), d = this.net.dir(h, (a + b) / 2), y = (deck(a) + deck(b)) / 2, yaw = Math.atan2(d[0], d[1]); for (const u of [0.5, 0.98]) this.box(p[0], y + u, p[1], 0.05, 0.08, (b - a) / 2 + 0.05, yaw, T.wood, { tint, solid: false }); this.box(p[0], y - 0.3, p[1], 0.12, 0.2, (b - a) / 2 + 0.05, yaw, T.wood, { tint, solid: false }); this.boxes.push([p[0], y + 0.55, p[1], 0.1, 0.55, (b - a) / 2, yaw]); }
  }
  /** Below houses on a slope: a wall down to the lowest corner. */
  private bases() {
    for (const b of this.lay.bases) this.box(b.x, b.y, b.z, b.hx, b.hy, b.hz, b.r, b.pedra ? T.sett : T.concrete, { tint: b.pedra ? 0xcfc0a6 : 0xe6e0d4, bottom: false });
    if (CIDADE.id === 'saotelmo') soleiras(this, this.lay);
  }
  /** Tubo de seção circular. Os dois anéis compartilham as normais, inclusive na emenda. */
  cable(c: number[], r: number, tint = 0xf2f2ee, t: number = T.concrete) {
    const [x, y, z, x1, y1, z1] = c, dx = x1 - x, dy = y1 - y, dz = z1 - z;
    const h = Math.hypot(dx, dz), l = Math.hypot(h, dy);
    if (l < 1e-5 || r <= 0) return;
    const ux = h > 1e-7 ? dz / h : 1, uz = h > 1e-7 ? -dx / h : 0;
    const vx = dy * uz / l, vy = (dz * ux - dx * uz) / l, vz = -dy * ux / l;
    const m = this.at((x + x1) / 2, (z + z1) / 2), n = r < .03 ? 8 : 12, base = m.pos.length / 3;
    for (let k = 0; k < n; k++) {
      const a = k * Math.PI * 2 / n, ca = Math.cos(a), sa = Math.sin(a);
      const nx = ca * ux + sa * vx, ny = sa * vy, nz = ca * uz + sa * vz;
      m.v(x + r * nx, y + r * ny, z + r * nz, nx, ny, nz, 0, 0, 0, t, tint);
      m.v(x1 + r * nx, y1 + r * ny, z1 + r * nz, nx, ny, nz, 0, l, 0, t, tint);
      const p = base + k * 2, q = base + ((k + 1) % n) * 2;
      m.tri(p, q, q + 1); m.tri(p, q + 1, p + 1);
    }
    // Fechos levemente abaulados nos vãos curtos e nas extremidades do corrimão.
    if (l > 9) return;
    const a = m.v(x - dx / l * r * .48, y - dy / l * r * .48, z - dz / l * r * .48, -dx / l, -dy / l, -dz / l, 0, 0, 0, t, tint);
    const b = m.v(x1 + dx / l * r * .48, y1 + dy / l * r * .48, z1 + dz / l * r * .48, dx / l, dy / l, dz / l, 0, l, 0, t, tint);
    for (let k = 0; k < n; k++) {
      const p = base + k * 2, q = base + ((k + 1) % n) * 2;
      m.tri(a, q, p); m.tri(b, p + 1, q + 1);
    }
  }
  /** Ramp from the quay down to a pier, with painted handrails. */
  private gangway(p: { w: number; y: number; r: number }, Q: (a: number, b: number) => V2) {
    const h = (b: number) => { const q = Q(0, b); return this.ter.y(q[0], q[1]); }; let b0 = 0; while (b0 > -7 && h(b0) < p.y + 0.3) b0 -= 0.25; while (b0 > -7 && h(b0 - 0.25) > h(b0) + 0.01) b0 -= 0.25; b0 -= 0.25; const y0 = h(b0); if (b0 < -7 || y0 < p.y + 0.35) return; const b1 = Math.max(b0 + (y0 - p.y) * 2.9, 1.4), W = p.w / 2 - 0.12, P = (a: number, b: number, dy = 0): number[] => { const q = Q(a, b), k = (b - b0) / (b1 - b0); return [q[0], lerp(y0 + 0.03, p.y + 0.02, k) + dy, q[1]]; };
    this.quad([...P(-W, b0), -W, 0], [...P(W, b0), W, 0], [...P(W, b1), W, b1 - b0], [...P(-W, b1), -W, b1 - b0], T.wood, { up: true }); for (const k of [-1, 1]) { this.cable([...P(k * W, b0, -0.07), ...P(k * W, b1, -0.07)], 0.1, 0xb8a690); for (const dy of [0.55, 1]) this.cable([...P(k * (W - 0.06), b0 + 0.1, dy), ...P(k * (W - 0.06), b1, dy)], dy > 0.9 ? 0.04 : 0.025); const n = 4; for (let i = 0; i < n; i++) { const q = P(k * (W - 0.06), lerp(b0 + 0.1, b1, i / (n - 1))); this.box(q[0], q[1] + 0.5, q[2], 0.03, 0.52, 0.03, p.r, T.concrete, { solid: false, tint: 0xf2f2ee }); } }
  }
  private piers() {
    for (const p of this.lay.piers) {
      const c = Math.cos(p.r), s = Math.sin(p.r);
      const Q = (a: number, b: number): V2 => [p.x + a * c + b * s, p.z - a * s + b * c];
      const m = Q(0, p.len / 2), half = p.w / 2;
      const marina = this.lay.cais.some(dock => dock === p);
      this.box(m[0], p.y - .12, m[1], half, .12, p.len / 2, p.r, T.wood, { bottom: true });
      for (let b = 2; b < p.len; b += 5.5) for (const k of [-1, 1]) {
        const [x, z] = Q(k * (half - .15), b);
        this.box(x, p.y / 2 - 3, z, .15, p.y / 2 + 3.35, .15, p.r, T.wood, { solid: false, tint: 0xb8a690 });
        if (!marina) continue;
        // Painted caps and dark rubber fenders sit outside the boarding path.
        const [fx, fz] = Q(k * (half + .052), b);
        this.box(fx, p.y - .27, fz, .065, .27, .13, p.r, T.concrete, { solid: false, tint: 0x343e42 });
        this.box(x, p.y + .33, z, .166, .058, .166, p.r, T.concrete, { solid: false, tint: 0xf1eee0 });
      }
      if (marina) {
        // The orange end board is visible from the water even on the low preset.
        const [x, z] = Q(0, p.len);
        this.box(x, p.y - .12, z, half, .108, .035, p.r, T.concrete, { solid: false, tint: 0xfc651e });
        for (const k of [-1, 1]) {
          const [u, v] = Q(k * (half - .15), p.len - .19);
          this.box(u, p.y + .3, v, .112, .39, .112, p.r, T.wood, { solid: false });
          this.box(u, p.y + .58, v, .121, .092, .121, p.r, T.concrete, { solid: false, tint: 0xff6d1e });
          this.box(u, p.y + .735, v, .128, .065, .128, p.r, T.concrete, { solid: false, tint: 0xfffaed });
        }
      }
      this.gangway(p, Q);
    }
  }
}

// Builds rooms: floors, walls with openings, skirting boards and frames as one mesh, with the light of the lamps worked into the vertices, plus the boxes one bumps into.
import { BufferAttribute, BufferGeometry } from 'three';

/** Surface: sRGB colour, roughness, metal, pattern (PISO) or a kind of the object shader (25 lamp, 26 lit sign). */
export interface Mt { c: number; r: number; m?: number; p?: number; k?: number }
/** Patterns painted by the shader (`casa` in src/gfx/glsl.ts). */
export const PISO = { tinta: 0, taco: 1, porcelanato: 2, azulejo: 3, granilite: 4, hidraulico: 5, carpete: 6, lambri: 7, papel: 8, marmore: 9, aco: 10, forro: 11, tijolinho: 12, cimento: 13, tapete: 14, deck: 15 } as const;
export const mt = (c: number, p: number = 0, r = 0.8, m = 0): Mt => ({ c, r, m, p });
/** Opening in a wall: from a to b along it, y0 to y1 above the floor. */
export interface Vao { a: number; b: number; y0: number; y1: number; /** depth of the reveal, metres away from the room; 0 = somebody else draws it */ fundo?: number; /** frame around it on this side */ moldura?: Mt | null; /** colour of the reveal, and of the threshold of a doorway */ borda?: Mt; soleira?: Mt; /** something one cannot walk through: window glass, a closed door */ tapa?: boolean; vidro?: boolean }
export interface Muro { vaos?: Vao[]; rodape?: Mt | null; /** lower part in another material up to a height */ barra?: { m: Mt; h: number }; /** thickness for collisions */ t?: number; solido?: boolean; /** which edges collect shade: start, end, floor, ceiling */ sombra?: [number, number, number, number] }
/** Sides of a room: 0 front (+z), 1 back (-z), 2 left (+x), 3 right (-x). Openings are given in the coordinates of the building. */
export type Lado = 0 | 1 | 2 | 3;
export interface Comodo { x0: number; z0: number; x1: number; z1: number; y: number; h: number; piso: Mt | null; parede: Mt; teto: Mt | null; rodape?: Mt | null; destaque?: Partial<Record<Lado, Mt>>; barra?: { m: Mt; h: number }; vaos?: (Vao & { s: Lado })[]; t?: number; solido?: boolean; /** sides that have no wall */ aberto?: Lado[] }
export interface Movel { n: string; x: number; y: number; z: number; r: number; c1: number; c2: number; s: number; /** stretched sideways */ sx?: number; /** not in the way */ livre?: boolean }
export interface Lampada { x: number; y: number; z: number; c: [number, number, number]; /** reach */ d: number; /** strength */ k: number; sala: number }
export type Estilo = 'ouro' | 'preto' | 'papel' | 'aviso' | 'azul' | 'numero' | 'aco' | 'neon' | 'verde';
export interface Placa { t: string; x: number; y: number; z: number; r: number; w: number; h: number; e: Estilo }
/** A door that moves: `giro` swings around x, z when somebody comes close, `corre` slides sideways, `trancada` stays shut. */
export interface Porta { n: string; tipo: 'giro' | 'corre' | 'trancada'; x: number; y: number; z: number; r: number; /** largest angle or distance, signed */ ate: number; c1: number; c2: number; /** middle of the doorway, its width and height, and the direction across it */ mx: number; mz: number; w: number; h: number; ax: number; az: number }

const clampN = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
type V = [number, number, number];
const PEDRA = mt(0x4a4744, PISO.porcelanato, 0.3);
export class Obra {
  pos: number[] = []; nor: number[] = []; col: number[] = []; pbr: number[] = []; idx: number[] = []; private sala: number[] = []; /** panes of real glass */ vp: number[] = []; vn: number[] = []; vi: number[] = [];
  /** boxes to bump into: centre, half size, yaw */ caixas: number[][] = []; moveis: Movel[] = []; lampadas: Lampada[] = []; placas: Placa[] = []; portas: Porta[] = []; salas = 0; /** room that new surfaces belong to */ atual = 0;

  private vert(x: number, y: number, z: number, n: V, m: Mt, ao: number): number { const i = this.pos.length / 3; this.pos.push(x, y, z); this.nor.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0); this.col.push((m.c >> 16) & 255, (m.c >> 8) & 255, m.c & 255, ao); this.pbr.push(Math.round(m.r * 255), Math.round((m.m ?? 0) * 255), m.k ?? 31, (m.p ?? 0) * 16); this.sala.push(this.atual); return i; }
  /** Flat piece with openings, seen from the side of U x V. `sombra`: which edges (u0, u1, v0, v1) touch another surface and collect shade. */
  plano(o: V, U: V, V_: V, W: number, H: number, m: Mt, furos: number[][] = [], sombra: number[] = [1, 1, 1, 1], passo = 1.3, barra?: { m: Mt; h: number }) {
    if (W < 0.004 || H < 0.004) return; const n: V = [U[1] * V_[2] - U[2] * V_[1], U[2] * V_[0] - U[0] * V_[2], U[0] * V_[1] - U[1] * V_[0]];
    const cuts = (L: number, a: number, b: number, ex: number[]) => { const s = new Set<number>([0, L]); if (a) for (const e of [0.1, 0.38]) if (e < L * 0.5) s.add(e); if (b) for (const e of [0.1, 0.38]) if (e < L * 0.5) s.add(L - e); for (const e of ex) if (e > 0.002 && e < L - 0.002) s.add(e); const l = [...s].sort((p, q) => p - q), keep = new Set(ex), r: number[] = [0]; for (let i = 1; i < l.length; i++) { const p = r[r.length - 1], d = l[i] - p; if (d < 0.012) { if (keep.has(l[i]) && r.length > 1) r[r.length - 1] = l[i]; continue; } const k = Math.ceil(d / passo); for (let j = 1; j <= k; j++) r.push(j === k ? l[i] : p + (d * j) / k); } r[r.length - 1] = L; return r; };
    const us = cuts(W, sombra[0], sombra[1], furos.flatMap((f) => [f[0], f[2]])), vs = cuts(H, sombra[2], sombra[3], [...furos.flatMap((f) => [f[1], f[3]]), ...(barra ? [barra.h] : [])]), at = new Map<number, number>(), dark = (d: number) => 0.34 * Math.exp(-d / 0.13) + 0.2 * Math.exp(-d / 0.6);
    const put = (i: number, j: number, mm: Mt, q: number) => { const k = (i * 1000 + j) * 2 + q; let v = at.get(k); if (v === undefined) { const u = us[i], w = vs[j], a = (1 - sombra[0] * dark(u)) * (1 - sombra[1] * dark(W - u)) * (1 - sombra[2] * dark(w)) * (1 - sombra[3] * dark(H - w)); v = this.vert(o[0] + U[0] * u + V_[0] * w, o[1] + U[1] * u + V_[1] * w, o[2] + U[2] * u + V_[2] * w, n, mm, Math.round(clampN(a, 0.2, 1) * 255)); at.set(k, v); } return v; };
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) { const cu = (us[i] + us[i + 1]) / 2, cv = (vs[j] + vs[j + 1]) / 2; if (furos.some((f) => cu > f[0] && cu < f[2] && cv > f[1] && cv < f[3])) continue; const q = barra && cv < barra.h ? 1 : 0, mm = q ? barra!.m : m, a = put(i, j, mm, q), b = put(i + 1, j, mm, q), c = put(i + 1, j + 1, mm, q), d = put(i, j + 1, mm, q); this.idx.push(a, b, c, a, c, d); }
  }
  /** Horizontal rectangle; `cima` = seen from above. */
  laje(x0: number, z0: number, x1: number, z1: number, y: number, m: Mt, cima = true, sombra = [0, 0, 0, 0]) { if (cima) this.plano([x0, y, z0], [0, 0, 1], [1, 0, 0], z1 - z0, x1 - x0, m, [], sombra); else this.plano([x0, y, z0], [1, 0, 0], [0, 0, 1], x1 - x0, z1 - z0, m, [], sombra); }
  /** Floor or ceiling of a convex outline P (points in the x-z plane) with a rectangle left open, shaded towards its edges. */
  pavimento(P: [number, number][], furo: [number, number, number, number], y: number, m: Mt, cima = true, passo = 1.3) {
    const [fx0, fz0, fx1, fz1] = furo, area = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1, X = P.map((p) => p[0]), Z = P.map((p) => p[1]), linhas = (a: number, b: number, f0: number, f1: number) => { const s = [a, a + 0.12, a + 0.42, f0 - 0.42, f0 - 0.12, f0, f1, f1 + 0.12, f1 + 0.42, b - 0.42, b - 0.12, b].filter((v) => v >= a && v <= b).sort((u, v) => u - v), r = [s[0]]; for (let i = 1; i < s.length; i++) { const p = r[r.length - 1], d = s[i] - p; if (d < 0.01) continue; const k = Math.ceil(d / passo); for (let j = 1; j <= k; j++) r.push(j === k ? s[i] : p + (d * j) / k); } return r; };
    const corta = (Q: [number, number][], nx: number, nz: number, d: number) => { const o: [number, number][] = []; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], u = a[0] * nx + a[1] * nz - d, v = b[0] * nx + b[1] * nz - d; if (u >= 0) o.push(a); if (u >= 0 !== v >= 0) { const t = u / (u - v); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); return o; }, dark = (d: number) => 0.34 * Math.exp(-d / 0.13) + 0.2 * Math.exp(-d / 0.6);
    const luz = (x: number, z: number) => { let d = 1e9; P.forEach((a, i) => { const b = P[(i + 1) % P.length], ux = b[0] - a[0], uz = b[1] - a[1]; d = Math.min(d, (sg * (ux * (z - a[1]) - uz * (x - a[0]))) / (Math.hypot(ux, uz) || 1)); }); const e = Math.hypot(Math.max(fx0 - x, 0, x - fx1), Math.max(fz0 - z, 0, z - fz1)); return clampN((1 - dark(Math.max(0, d))) * (1 - dark(e)), 0.2, 1) * 255; }, xs = linhas(Math.min(...X), Math.max(...X), fx0, fx1), zs = linhas(Math.min(...Z), Math.max(...Z), fz0, fz1), N: V = [0, cima ? 1 : -1, 0];
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2; if (cx > fx0 && cx < fx1 && cz > fz0 && cz < fz1) continue; let Q = P; Q = corta(Q, 1, 0, xs[i]); Q = corta(Q, -1, 0, -xs[i + 1]); Q = corta(Q, 0, 1, zs[j]); Q = corta(Q, 0, -1, -zs[j + 1]); if (Q.length < 3) continue; const v = Q.map(([x, z]) => this.vert(x, y, z, N, m, Math.round(luz(x, z)))); for (let k = 1; k + 1 < v.length; k++) if (sg > 0 === cima) this.idx.push(v[0], v[k + 1], v[k]); else this.idx.push(v[0], v[k], v[k + 1]); }
  }
  /** Closed block, turned by `yaw`; `ao` is its even share of light. */
  bloco(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, m: Mt, ao = 0.92, solid = false, yaw = 0) {
    const x = sx / 2, y = sy / 2, z = sz / 2, A = Math.round(ao * 255), c = Math.cos(yaw), s = Math.sin(yaw), T = (q: V): V => [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c], F: [V, V, V, V, V][] = [[[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z], [0, 0, 1]], [[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z], [0, 0, -1]], [[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z], [1, 0, 0]], [[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z], [-1, 0, 0]], [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z], [0, 1, 0]], [[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z], [0, -1, 0]]];
    for (const [a, b, e, d, n] of F) { const N = T(n), v = [a, b, e, d].map((q) => { const w = T(q); return this.vert(cx + w[0], cy + w[1], cz + w[2], N, m, A); }); this.idx.push(v[0], v[1], v[2], v[0], v[2], v[3]); } if (solid) this.caixa(cx, cy, cz, x, y, z, yaw);
  }
  /** Single triangle seen from above. */
  tri(a: V, b: V, c: V, m: Mt) { const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, v = (up ? [a, b, c] : [a, c, b]).map((q) => this.vert(q[0], q[1], q[2], [0, 1, 0], m, 240)); this.idx.push(v[0], v[1], v[2]); }
  caixa(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, yaw = 0) { this.caixas.push([cx, cy, cz, hx, hy, hz, yaw]); }
  /** Pane of see-through glass standing on the line from o along U. */
  vidro(o: V, U: V, W: number, H: number) { const i = this.vp.length / 3; for (const [u, v] of [[0, 0], [W, 0], [W, H], [0, H]]) { this.vp.push(o[0] + U[0] * u, o[1] + v, o[2] + U[2] * u); this.vn.push(Math.round(-U[2] * 127), 0, Math.round(U[0] * 127), 0); } this.vi.push(i, i + 1, i + 2, i, i + 2, i + 3); }

  /** Wall from A to B with the room on the side of (-uz, ux), u being the direction from A to B. */
  muro(ax: number, az: number, bx: number, bz: number, y: number, h: number, m: Mt, q: Muro = {}) {
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.01) return; const U: V = [(bx - ax) / L, 0, (bz - az) / L], out: V = [U[2], 0, -U[0]], in_: V = [-U[2], 0, U[0]], yaw = Math.atan2(-U[2], U[0]), T = q.t ?? 0.14, solid = q.solido !== false, vs = [...(q.vaos ?? [])].sort((a, b) => a.a - b.a), P = (a: number, v: number, d = 0): V => [ax + U[0] * a + out[0] * d, y + v, az + U[2] * a + out[2] * d];
    this.plano([ax, y, az], U, [0, 1, 0], L, h, m, vs.map((v) => [v.a, v.y0, v.b, v.y1]), q.sombra ?? [1, 1, 1, 1], 1.3, q.barra);
    if (q.rodape) { let a = 0; for (const [f0, f1] of [...vs.filter((v) => v.y0 < 0.08).map((v) => [v.a, v.b]), [L, L]]) { if (f0 - a > 0.05) { const c = P((a + f0) / 2, 0.045, -0.007); this.bloco(c[0], c[1], c[2], f0 - a, 0.09, 0.014, q.rodape, 0.72, false, yaw); } a = f1; } }
    const wall = (a: number, b: number, lo: number, hi: number, d = T) => { if (!solid || b - a < 0.02 || hi - lo < 0.02) return; const c = P((a + b) / 2, (lo + hi) / 2, d / 2); this.caixa(c[0], c[1], c[2], (b - a) / 2, (hi - lo) / 2, d / 2, yaw); }; let at = 0;
    for (const v of vs) {
      const { a, b, y0: lo, y1: hi } = v, f = v.fundo ?? 0, mb = v.borda ?? v.moldura ?? { ...m, p: 0 }; wall(at, a, 0, h); wall(a, b, hi, h); wall(a, b, 0, lo); if (v.tapa) wall(a, b, lo, hi, 0.06); at = b;
      if (f > 0) { const w = b - a, H = hi - lo; this.plano(P(a, lo), out, [0, 1, 0], f, H, mb, [], [0, 0, 1, 1], 9); this.plano(P(b, lo, f), in_, [0, 1, 0], f, H, mb, [], [0, 0, 1, 1], 9); this.plano(P(a, hi, f), U, in_, w, f, mb, [], [1, 1, 0, 0], 9); this.plano(P(a, lo), U, out, w, f, lo > 0.03 ? mb : v.soleira ?? PEDRA, [], [1, 1, 0, 0], 9); }
      if (v.moldura) { const w = 0.075, e = 0.018; for (const [p, r, sx, sy] of [[a - w / 2, (lo + hi + w) / 2, w, hi - lo + w], [b + w / 2, (lo + hi + w) / 2, w, hi - lo + w], [(a + b) / 2, hi + w / 2, b - a, w], ...(lo > 0.05 ? [[(a + b) / 2, lo - w / 2, b - a + 2 * w, w]] : [])]) { const c = P(p, r, -e / 2); this.bloco(c[0], c[1], c[2], sx, sy, e, v.moldura, 0.9, false, yaw); } }
      if (v.vidro) this.vidro(P(a, lo, Math.max(0.02, f - 0.05)), U, b - a, hi - lo);
    } wall(at, L, 0, h);
  }
  /** A room seen from inside. Returns its number, which lamps refer to. */
  comodo(r: Comodo): number {
    const id = (this.atual = ++this.salas), { x0, x1, z0, z1, y, h } = r, W = x1 - x0, D = z1 - z0, T = r.t ?? 0.14, solid = r.solido !== false; if (r.piso) this.laje(x0, z0, x1, z1, y, r.piso, true, [1, 1, 1, 1]); if (r.teto) this.laje(x0, z0, x1, z1, y + h, r.teto, false, [1, 1, 1, 1]);
    if (solid) { if (r.piso) this.caixa((x0 + x1) / 2, y - 0.1, (z0 + z1) / 2, W / 2 + T, 0.1, D / 2 + T); if (r.teto) this.caixa((x0 + x1) / 2, y + h + 0.08, (z0 + z1) / 2, W / 2 + T, 0.08, D / 2 + T); }
    const C: Record<Lado, [number, number, number, number, (q: number) => number]> = { 0: [x1, z1, x0, z1, (q) => x1 - q], 1: [x0, z0, x1, z0, (q) => q - x0], 2: [x1, z0, x1, z1, (q) => q - z0], 3: [x0, z1, x0, z0, (q) => z1 - q] };
    for (const s of [0, 1, 2, 3] as const) { if (r.aberto?.includes(s)) continue; const [ax, az, bx, bz, u] = C[s], vaos = (r.vaos ?? []).filter((v) => v.s === s).map((v) => ({ ...v, a: Math.min(u(v.a), u(v.b)), b: Math.max(u(v.a), u(v.b)) })); this.muro(ax, az, bx, bz, y, h, r.destaque?.[s] ?? r.parede, { vaos, rodape: r.rodape, barra: r.destaque?.[s] ? undefined : r.barra, t: T, solido: solid }); } return id;
  }
  movel(n: string, x: number, y: number, z: number, r = 0, o: Partial<Movel> = {}) { this.moveis.push({ n, x, y, z, r, c1: 0xffffff, c2: 0x808080, s: 1, ...o }); }
  lampada(x: number, y: number, z: number, d = 6, k = 1, c: [number, number, number] = [1, 0.86, 0.66], sala = this.atual) { this.lampadas.push({ sala, x, y, z, d, k, c }); }
  placa(t: string, x: number, y: number, z: number, r: number, w: number, h: number, e: Estilo) { this.placas.push({ t, x, y, z, r, w, h, e }); }

  /** Works the light of the lamps into the vertices of their rooms. */
  acende() {
    const P = this.pos, N = this.nor, C = this.col, by = new Map<number, Lampada[]>(); for (const l of this.lampadas) { const q = by.get(l.sala); if (q) q.push(l); else by.set(l.sala, [l]); }
    for (let i = 0; i < this.sala.length; i++) { const L = by.get(this.sala[i]); if (!L || this.pbr[i * 4 + 2] === 25) continue; let e = 0; for (const l of L) { const dx = l.x - P[i * 3], dy = l.y - P[i * 3 + 1], dz = l.z - P[i * 3 + 2], d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || 1, c = (dx * N[i * 4] + dy * N[i * 4 + 1] + dz * N[i * 4 + 2]) / (127 * d); e += (l.k * (Math.max(0, c) * 0.75 + 0.25)) / (1 + d2 / (l.d * l.d * 0.16)); } C[i * 4 + 3] = Math.round(clampN((C[i * 4 + 3] / 255) * (0.38 + 0.72 * (1 - Math.exp(-1.7 * e))), 0.06, 1) * 255); }
  }
  malha(): BufferGeometry { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array(this.nor), 4, true)); g.setAttribute('acol', new BufferAttribute(new Uint8Array(this.col), 4, true)); g.setAttribute('_pbr', new BufferAttribute(new Uint8Array(this.pbr), 4, true)); g.setIndex(this.pos.length / 3 > 65535 ? new BufferAttribute(new Uint32Array(this.idx), 1) : new BufferAttribute(new Uint16Array(this.idx), 1)); return g; }
  vidros(): BufferGeometry | null { if (!this.vi.length) return null; const n = this.vp.length / 3, g = new BufferGeometry(), col = new Uint8Array(n * 4).fill(255), pbr = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { pbr[i * 4] = 12; pbr[i * 4 + 2] = 3; pbr[i * 4 + 3] = 255; } g.setAttribute('position', new BufferAttribute(new Float32Array(this.vp), 3)); g.setAttribute('normal', new BufferAttribute(new Int8Array(this.vn), 4, true)); g.setAttribute('acol', new BufferAttribute(col, 4, true)); g.setAttribute('_pbr', new BufferAttribute(pbr, 4, true)); g.setIndex(this.vi); return g; }
}

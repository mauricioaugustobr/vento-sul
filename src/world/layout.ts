// Fills the map: buildings on street fronts, furniture on pavements, port, airfield, beach, hillside homes and vegetation.
import { Buckets, Rng, TAU, clamp, fbm2, hypot, inPoly, noise2, obbHit, segDist2, segT, type Obb, type V2 } from '../core/math.ts';
import { SABORES } from './brasil.ts';
import { museuDoAmanha, pisoMuseu } from './amanha.ts';
import { rodoviaria, trevo } from './cidades/comum.ts';
import { CIDADE, PITCH, ZONAS, zonaDe, HILLS, ISLE, PLACES, RUNWAY, coastline, warp } from './map.ts';
import type { Face, RoadNet } from './roads.ts';
import type { Terrain } from './terrain.ts';
import { CAIS } from './casco.ts';
import { marinaLocal, marinaTelmo, type PublicPier } from './marinas.ts';
import { bebidas } from './ambulantes.ts';
import { perfilBairro, povoarBairros } from './bairros.ts';
import { viaNova } from './telmo.ts';
import { midia } from './midia.ts';
import { lares, type Lar } from './lares.ts';
import { apartamentos, type Imovel } from './imoveis.ts';
import { PREDIOS } from './predios.ts';
import { Calcadas } from './calcadas.ts';
import { PREFABS, type PrefabMeta, type SignDef } from './prefabs.ts';

export { PITCH, PREFABS, type PrefabMeta, type SignDef };
export interface Inst { n: string; x: number; y: number; z: number; r: number; s: number; c1: number; c2: number; seed: number; /** picks one board of the sign atlas */ k?: number; /** does not fall over when a car hits it */ firme?: boolean; /** slope of the ground it stands on, for things that lean with it: rise per metre towards +x and +z */ gx?: number; gz?: number }
export interface Spot { x: number; y: number; z: number; r: number; k?: string }
export interface Block { id: number; f: Face; poly: V2[]; inner: V2[]; y: number[]; zone: Zone; cx: number; cz: number }
export type Zone = 'centro' | 'velha' | 'vila' | 'orla' | 'sope' | 'marina' | 'parque' | 'praca';
export interface Strip { p: V2[]; w: number; kind: 'escada' | 'taxi' | 'pista' | 'patio' | 'trilha' | 'trilho' | 'calcada' | 'madeira'; y?: number }
/** A piece of ground inside a block with its own surface. */
export interface Patch { poly: V2[]; k: 'jardim' | 'asfalto' | 'quadra' | 'terreiro' | 'patio' | 'pedra'; x: number; z: number; r: number; tint: number }
export interface Pier { x: number; z: number; r: number; len: number; w: number; y: number }
export interface Signal { x: number; y: number; z: number; r: number; he: number }

const C = (s: string) => parseInt(s, 16), pal = (s: string) => s.split(' ').map(C);
const PADRAO = {
  velha: pal('e8a33d d9624b 5aa3a8 e9d8a6 8fb56b c8678c f0efe6 6c8ebf e2835b f3c969 b5838d 4f9d8a'), trim: pal('f7f3e8 fdfaf0 2f5d62 e9e2cf 7a3e2e'),
  centro: pal('d8d3c8 c9c4b8 b9a58c e6e1d6 a8b0b5 cfa98a d9c7a8 8f9aa3 bfae98'), hotel: pal('f6f4ee f3e3d3 e7f0f0 f7ead0 fbe9e4'), hotel2: pal('2a9d8f e9c46a f4a261 e76f51 457b9d b56576'),
  casa: pal('f4f1e8 e9c9a0 d6e2d3 f0d5c6 cfe0e8 e8d9b5 d9b8a4 b9cdbb'), morro: pal('c98663 c07a58 d39a6f b8725a cf8f6a e2b04a 6fa8a0 d86f55 8fb1cc e8d7b0 b96a86 9dbb7a'), gal: pal('8fa3a8 a8533e 6d7f86 b9b3a4 4f6d7a c2894b'), cont: pal('b23a2e 2f5f8a 2f7a55 d98e2b 8a8f94 5a3f73 c9c4b8 1f6f78'),
};
export const PAL = PADRAO;
const NO = 0xffffff;

export class Layout {
  inst: Inst[] = []; plants: Inst[] = []; blocks: Block[] = []; parked: Spot[] = []; strips: Strip[] = []; patches: Patch[] = []; piers: Pier[] = []; signals: Signal[] = []; /** stone or concrete below houses on a slope: middle, half sizes, turn, stone */ bases: { x: number; y: number; z: number; hx: number; hy: number; hz: number; r: number; pedra: boolean }[] = []; spots: Record<string, Spot> = {}; /** painted lines that lead aircraft to their stands */ guias: V2[][] = []; /** places of the bicycles in the racks */ bikes: Spot[] = []; /** where people dance or watch in the open: place, way they look, what they do, and with whom (both of a pair carry the same number) */ figuras: { x: number; y: number; z: number; r: number; loop: string; duo?: number; /** what they carry */ hold?: 'sombrinha'; /** what they wear on the head: the name of its model */ chapeu?: string; /** and over the whole body */ veste?: string; /** they spin, now one way and now the other: radians a second at the fastest */ gira?: number }[] = []; /** Food stalls, in the order of SABORES. */ /** food stalls with the place of their state in SABORES */ sabores: (Spot & { n: number })[] = [];
  occ = new Buckets<Obb>(40); private segs = new Buckets<[number, number]>(40); rng = new Rng(20261222);
  /** Street furniture that vehicles can knock over is listed in the same array and flagged by prefab name. */
  net: RoadNet; ter: Terrain;
  /** Public boats use just these piers. Ferries and mission berths stay free. */
  cais: PublicPier[] = [];
  imoveis: Imovel[] = [];
  lares: Lar[] = [];
  /** Reserved for Binho's deliveries in São Telmo. Other towns have no such stop. */
  bancoBinho: Inst | null = null;
  /** Cold drinks: kiosks, people with a cooler, fridges at the doors of bars. */
  quiosques: Spot[] = []; isopores: Spot[] = []; geladeiras: Spot[] = [];

  constructor(net: RoadNet, ter: Terrain) {
    this.net = net; this.ter = ter;
    for (const e of net.edges) for (let i = 0; i + 1 < e.p.length; i++) { const a = e.p[i], b = e.p[i + 1], w = e.hw + Math.max(...e.walk) + 6; this.segs.addBox(Math.min(a[0], b[0]) - w, Math.min(a[1], b[1]) - w, Math.max(a[0], b[0]) + w, Math.max(a[1], b[1]) + w, [e.id, i]); }
    if (CIDADE.monta) {
      this.zones(); CIDADE.monta(this);
      marinaLocal(this, CIDADE.id);
      for (const [uf, at] of CIDADE.sabores ?? []) if (!this.sabor(SABORES.findIndex((s) => s.uf === uf), at)) this.apertos.push('barraca ' + uf);
      bebidas(this); midia(this); this.passeios(); this.lares = lares(this); return;
    }
    this.zones(); this.landmarks(); this.fill(); this.airfield(); this.harbour(); this.beach(); this.wetland(); this.outskirts(); this.hillside(); this.furniture(); this.wild(); this.feira(); this.festa(); this.courtyards(); this.aeroporto(); this.bicicletario();
    povoarBairros(this);
    this.entradas(); this.transformadores(); this.vooLivre(); this.navio(); this.saidas();
    // Last so that adding the signs does not move the procedurally placed buildings.
    for (const p of this.cais) if (p.sign) this.put('placa_obra', p.x + 4.8, p.z - 5.8, Math.PI, { s: 0.84 });
    this.imoveis = apartamentos(this); bebidas(this); midia(this);
    // The church marker is out in the street. Keep the bench against the
    // inside edge of its pavement, clear of the doorway and the lamp post.
    const s = this.spots.igreja, c = Math.cos(s.r), q = Math.sin(s.r);
    this.bancoBinho = this.put('banco', s.x - 2.9 * c - 4.45 * q, s.z + 2.9 * q - 4.45 * c, s.r);
    this.bancoBinho.firme = true;
    this.acessosCandeia();
    museuDoAmanha(this);
    this.passeios(); this.lares = lares(this);
    // A copa antiga tapava o letreiro e o tronco atravessava a marca de início da história.
    const bar = this.spots.zefa;
    if (bar) this.plants = this.plants.filter(i => Math.hypot(i.x - bar.x, i.z - bar.z) > 3.5);
  }
  /** The way of the people on foot past everything that stands on the pavements. */ calcadas!: Calcadas; private bancas: { i: Inst; he: number; s: number }[] = []; /** This stands on a pavement and goes again if nobody gets past it. */ estreita(i: Inst, he: number, s: number) { this.bancas.push({ i, he, s }); } /** what carries advertising */ midia: Inst[] = [];
  /** A newsstand that leaves no room to get past goes, and nobody parks inside of a wall or a fence. */
  private passeios() { /* a tree in the middle of an avenue is fine between the lanes, not in one */ this.plants = this.plants.filter((p) => this.roadDist(p.x, p.z, false) > 0 || (this.net.nearestLane(p.x, p.z, undefined, 9)?.d ?? 9) > 1.8); const C = (this.calcadas = new Calcadas(this.net, this)), fora = new Set<Inst>(); for (const b of this.bancas) if (!C.passagem(b.he, b.s)) { fora.add(b.i); C.tira(b.i); } if (fora.size) { this.inst = this.inst.filter((i) => !fora.has(i)); this.midia = this.midia.filter((i) => !fora.has(i)); } this.parked = this.parked.filter((p) => C.cabe(p.x, p.z, p.r, 0.88, 2.1)); }

  // ---- helpers
  /** Distance from a point to the outer edge of the nearest road or pavement (negative inside); 99 when far away. */
  roadDist(x: number, z: number, withWalk = true): number { let m = 99; for (const [id, i] of this.segs.at(x, z)) { const e = this.net.edges[id], a = e.p[i], b = e.p[i + 1], d = Math.sqrt(segDist2(x, z, a[0], a[1], b[0], b[1])), right = (x - a[0]) * -(b[1] - a[1]) + (z - a[1]) * (b[0] - a[0]) > 0; m = Math.min(m, d - e.hw - (withWalk ? e.walk[right ? 0 : 1] : 0)); } return m; }
  /** Goes away from the road, a step at a time, until there are `d` metres to its edge. */
  afasta(x: number, z: number, d: number): V2 { for (let n = 0; n < 60 && this.roadDist(x, z) < d; n++) { let b: V2 = [x, z], m = -1e9; for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU, q: V2 = [x + Math.cos(a) * 1.2, z + Math.sin(a) * 1.2], v = this.roadDist(q[0], q[1]); if (v > m) { m = v; b = q; } } [x, z] = b; } return [x, z]; }
  private quadras = new Buckets<Block>(96);
  blockAt(x: number, z: number): Block | null { for (const b of this.quadras.at(x, z)) if (inPoly(b.poly, x, z)) return b; return null; }
  /** Walkable ground: terrain plus the raised city slabs. */
  ground(x: number, z: number): number {
    const pier = this.spots.amanha && pisoMuseu(x, z);
    return pier ?? this.ter.y(x, z) + (this.blockAt(x, z) ? 0.15 : 0);
  }
  isFree(b: Obb, pad = 0): boolean { let ok = true; this.occ.near(b[0], b[1], 34, (o) => { if (ok && obbHit(b, o, pad)) ok = false; }); return ok; }
  reserve(b: Obb) { this.occ.add(b[0], b[1], b); }
  put(n: string, x: number, z: number, r: number, o: { s?: number; y?: number; c1?: number; c2?: number; solid?: boolean; list?: Inst[] } = {}): Inst {
    const i: Inst = { n, x, y: o.y ?? this.ground(x, z), z, r, s: o.s ?? 1, c1: o.c1 ?? (n === 'orelhao' ? [0xe8792b, 0x2f7fc1, 0x2f9e62, 0xe8b72b][Math.abs(Math.round(x * 3 + z)) % 4] : NO), c2: o.c2 ?? NO, seed: this.rng.next() }, m = PREFABS[n]; if (n === 'bar' || n === 'posto') i.seed = 0.001; // both sell food behind the glass
    if (!m) throw new Error('unknown prefab ' + n);
    (o.list ?? this.inst).push(i); if (o.solid !== false) this.reserve([x, z, (m.w * i.s) / 2, (m.d * i.s) / 2, r]); return i;
  }
  tryPut(n: string, x: number, z: number, r: number, pad: number, o: Parameters<Layout['put']>[4] = {}): Inst | null { const m = PREFABS[n], s = o.s ?? 1; return this.isFree([x, z, (m.w * s) / 2, (m.d * s) / 2, r], pad) ? this.put(n, x, z, r, o) : null; }
  /** Half the width and half the depth of a model. */ meias(n: string): [number, number] { return [PREFABS[n].w / 2, PREFABS[n].d / 2]; }
  colours(n: string): [number, number] {
    const r = this.rng, PAL: typeof PADRAO & { azulejo?: number[] } = CIDADE.cores ? { ...PADRAO, ...CIDADE.cores } : PADRAO; if (n.startsWith('deco_')) return [r.pick(PAL.azulejo ?? PAL.velha), 0xf2ece0]; if (n.startsWith('azu_') && n !== 'azu_f') return [r.pick(PAL.azulejo ?? PAL.velha), r.pick(PAL.trim)]; if (n === 'azu_f') return [r.pick(PAL.velha), r.pick(PAL.trim)]; if (n.startsWith('enx') || n.startsWith('blum_') || n.startsWith('plat') || n.startsWith('lapa_') || n.startsWith('holan_') || n.startsWith('olin_') || n.startsWith('raio_') || n.startsWith('polo_') || n === 'cafe_c' || n === 'cine_p' || n === 'portico_n') return [r.pick(PAL.velha), r.pick(PAL.trim)]; if (n.startsWith('colono')) return [r.pick(PAL.casa), r.pick(PAL.trim)]; if (n.startsWith('sob') || n === 'bar') return [n === 'bar' ? C('2f8f8a') : r.pick(PAL.velha), r.pick(PAL.trim)]; if (n.startsWith('pre')) return [r.pick(PAL.centro), r.pick(PAL.trim)]; if (n.startsWith('hot')) return [r.pick(PAL.hotel), r.pick(PAL.hotel2)]; if (n.startsWith('cas')) return [r.pick(PAL.casa), r.pick(PAL.trim)];
    if (n.startsWith('mor')) return [r.pick(PAL.morro), r.pick(PAL.velha)]; if (n.startsWith('loj')) return [r.pick(PAL.velha), r.pick(PAL.hotel2)]; if (n.startsWith('gal') || n.startsWith('han')) return [r.pick(PAL.gal), r.pick(PAL.trim)]; if (n.startsWith('pal')) return [r.pick(PAL.velha), r.pick(PAL.trim)]; if (n.startsWith('tor')) return [r.pick(PAL.centro), r.pick(PAL.centro)]; return [NO, NO];
  }
  building(n: string, x: number, z: number, r: number, s = 1, dy = 0): Inst {
    const m = PREFABS[n], c = Math.cos(r), q = Math.sin(r), w = (m.w * s) / 2, d = (m.d * s) / 2; let y = 1e9; for (const [a, b] of [[-w, d], [w, d], [-w, -d], [w, -d], [0, 0]]) y = Math.min(y, this.ground(x + a * c + b * q, z - a * q + b * c));
    const [c1, c2] = this.colours(n); return this.put(n, x, z, r, { s, y: y + dy, c1, c2 });
  }
  /** The clinic is open to everybody on foot: its floor lies a hand above the highest ground under it, its steps and its ramp reach down to the pavement. */
  pousa(i: Inst): Inst { let h = -1e9; for (let v = -11.2; v <= 11.4; v += 1.13) for (let u = v < -7 ? -6 : -19; u <= (v < -7 ? 4.6 : 19); u += 1.6) { const p = this.local(i, u, -v); h = Math.max(h, this.ground(p[0], p[1])); } i.y = h - 0.06; { const p = this.local(i, 3.25, 9.3); this.caes.push({ x: p[0], y: i.y + 0.16, z: p[1], r: i.r + 0.5 }); /* and of course somebody sleeps on its porch */ } return i; }
  /** Right before the porch of the clinic, where no tree may stand in the way. */
  private diante(x: number, z: number): boolean { const h = this.spots.hospital; if (!h) return false; const a = x - h.x, b = z - h.z, c = Math.cos(h.r), s = Math.sin(h.r); return Math.abs(a * c - b * s) < 7 && Math.abs(a * s + b * c) < 14; }
  door(name: string, i: Inst, out = 3): Spot { const m = PREFABS[i.n], d = (m.d * i.s) / 2 + out, x = i.x + Math.sin(i.r) * d, z = i.z + Math.cos(i.r) * d; return (this.spots[name] = { x, y: this.ground(x, z), z, r: i.r }); }
  /** World point in the local frame of an instance. */
  local(i: { x: number; z: number; r: number }, a: number, b: number): V2 { const c = Math.cos(i.r), s = Math.sin(i.r); return [i.x + a * c + b * s, i.z - a * s + b * c]; }

  // ---- blocks and zones
  zones() {
    for (const f of this.net.faces) {
      if (!f.block) continue; let cx = 0, cz = 0; for (const p of f.poly) { cx += p[0]; cz += p[1]; } cx /= f.poly.length; cz /= f.poly.length;
      const zone: Zone = CIDADE.quadra ? CIDADE.quadra(cx, cz) : cz > 245 && cx < 385 ? 'velha' : cz > 245 ? 'marina' : cx > 695 ? 'orla' : cz < -310 ? 'vila' : cx < 150 ? 'sope' : 'centro';
      const b = { id: this.blocks.length, f, poly: f.poly, inner: f.inner, y: f.poly.map((p) => this.ter.y(p[0], p[1])), zone, cx, cz };
      const X = f.poly.map(p => p[0]), Z = f.poly.map(p => p[1]);
      this.quadras.addBox(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z), b);
      this.blocks.push(b);
    }
  }
  /** The street front (half-edge) of a block closest to a direction seen from its centre. */
  front(b: Block, dx: number, dz: number): number { let best = -1, bs = -1e9; for (const he of b.f.loop) { const e = this.net.edges[he >> 1], m = this.net.at(he, e.len / 2, e.hw), l = hypot(m[0] - b.cx, m[1] - b.cz), s = ((m[0] - b.cx) * dx + (m[1] - b.cz) * dz) / l; if (s > bs) { bs = s; best = he; } } return best; }
  /** Pose of a building of size w x d on a street front at distance s, set back from the pavement. */
  pose(he: number, s: number, d: number, back: number): [number, number, number] { const e = this.net.edges[he >> 1], p = this.net.at(he, s, e.hw + e.walk[he & 1] + back + d / 2), t = this.net.dir(he, s); return [p[0], p[1], Math.atan2(t[1], -t[0])]; }
  fits(b: Block, n: string, x: number, z: number, r: number, s: number, pad: number): boolean { const m = PREFABS[n], w = (m.w * s) / 2 - 0.35, d = (m.d * s) / 2 - 0.35; for (const [a, q] of [[-w, d], [w, d], [-w, -d], [w, -d], [0, d], [w, 0], [-w, 0]]) { const p = this.local({ x, z, r }, a, q); if (!inPoly(b.inner, p[0], p[1])) return false; } return this.isFree([x, z, (m.w * s) / 2, (m.d * s) / 2, r], pad); }
  /** Places one named building on a front, as close as possible to a fraction of its length. */
  onFront(b: Block, n: string, he: number, at = 0.5, back = 0.2, pad = 0.3): Inst { const e = this.net.edges[he >> 1], m = PREFABS[n]; for (let q = 0; q < 60; q++) { const s = clamp(e.len * at + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 1.5, m.w / 2, e.len - m.w / 2), p = this.pose(he, s, m.d, back); if (this.fits(b, n, p[0], p[1], p[2], 1, pad)) return this.building(n, p[0], p[1], p[2]); } const p = this.pose(he, e.len * at, m.d, back); return this.building(n, p[0], p[1], p[2]); }
  at(x: number, z: number): Block { const w = warp([x, z]); const b = this.blockAt(w[0], w[1]); if (!b) throw new Error(`no block at ${x},${z}`); return b; }

  private landmarks() {
    // administrative and story buildings first, so that everything else grows around them
    let b = this.at(448, 50); this.door('delegacia', this.onFront(b, 'delegacia', this.front(b, 0, -1), 0.5, 5)); const dl = this.spots.delegacia; for (let k = 0; k < 5; k++) { const q = this.local(dl, -22 - k * 3.2, -9); this.spots['viatura' + k] = { x: q[0], y: this.ground(q[0], q[1]), z: q[1], r: dl.r }; } this.reserve([...this.local(dl, -28.5, -8), 9, 6, dl.r] as unknown as Obb);
    b = this.at(448, -50); const M = this.building('mare', b.cx, b.cz, Math.PI / 2 * 0 + this.pose(this.front(b, 0, 1), 40, 10, 0)[2]); this.door('mare', M, 4); this.plaza(b, 'centro');
    b = this.at(332, -150); this.door('hospital', this.pousa(this.onFront(b, 'upa', this.front(b, 0, 1), 0.5, 8)));
    b = this.at(112, 362); b.zone = 'praca'; const ig = this.onFront(b, 'igreja', this.front(b, -1, 0), 0.5, 1); this.door('igreja', ig, 6); this.spots.praca = { x: b.cx + 12, y: this.ground(b.cx + 12, b.cz), z: b.cz, r: 0 }; this.square(b);
    b = this.at(215, 362); this.door('zefa', this.onFront(b, 'bar', this.front(b, -1, 0), 0.5));
    b = this.at(100, 285); this.door('oficina', this.onFront(b, 'oficina', this.front(b, 0, -1), 0.5, 4), 5); const lj = this.onFront(b, 'loj_c', this.front(b, 0, 1), 0.3); this.door('roupa1', lj);
    b = this.at(500, 175); b.zone = 'parque'; this.park(b);
    b = this.at(275, -345); b.zone = 'parque'; this.park(b);
    const pumps: [number, number, number, number][] = [[220, -550, 0, 1], [660, -440, 0, -1], [-10, -50, -1, 0], [560, 420, 0, 1]]; pumps.forEach((q, i) => { const k = this.at(q[0], q[1]); this.door('posto' + i, this.onFront(k, 'posto', this.front(k, q[2], q[3]), 0.5, 1), -6); });
    b = this.at(332, 50); this.door('roupa2', this.onFront(b, 'loj_b', this.front(b, 0, -1), 0.05)); this.door('armas', this.onFront(this.at(-10, 150), 'loj_c', this.front(this.at(-10, 150), 1, 0), 0.4)); b = this.at(755, 60); this.door('roupa3', this.onFront(b, 'loj_a', this.front(b, 1, 0), 0.5)); this.door('oficina2', this.onFront(this.at(560, -350), 'oficina', this.front(this.at(560, -350), 0, 1), 0.5, 4), 5);
    b = this.at(448, -250); this.door('radio', this.onFront(b, 'loj_e', this.front(b, 0, 1), 0.02));
  }
  /** Paved square with trees and benches around one main building. */
  plaza(b: Block, _z: Zone) { this.ring(b, 6, 11, (x, z, r, i) => { if (i % 3 === 1) this.tryPut('banco', x, z, r, 0.4); else if (i % 3 === 0) this.tryPut('vaso', x, z, r, 0.4, { s: 1.3 }); else this.tryPut('palm_b', x, z, r, 1, { list: this.plants }); }); this.ring(b, 13, 19, (x, z) => this.tryPut('coq_c', x, z, this.rng.next() * TAU, 1, { list: this.plants })); }
  ring(b: Block, off: number, step: number, f: (x: number, z: number, r: number, i: number) => void) { let i = 0; for (const he of b.f.loop) { const e = this.net.edges[he >> 1]; for (let s = 10; s < e.len - 9; s += step) { const p = this.pose(he, s, 0, off); if (inPoly(b.inner, p[0], p[1])) f(p[0], p[1], p[2], i++); } } }
  square(b: Block) {
    const r = this.rng; for (let k = 0; k < 26; k++) { const a = (k / 26) * TAU, q = k % 2 ? 15 : 23, x = b.cx + 14 + Math.cos(a) * q, z = b.cz + Math.sin(a) * q * 0.9; if (!inPoly(b.inner, x, z)) continue; if (k % 2) this.tryPut(k % 4 === 1 ? 'banco' : 'vaso', x, z, Math.PI / 2 - a, 0.3); else this.tryPut(k % 4 ? 'arv_f' : 'coq_c', x, z, r.next() * TAU, 0.5, { list: this.plants }); }
    for (const [a, q] of [[-13, 20], [30, 22], [33, -20], [-6, -24]]) this.tryPut('lanterna', b.cx + a, b.cz + q, 0, 0.3); this.tryPut('banca', b.cx + 38, b.cz + 8, Math.PI / 2, 0.5); for (let k = 0; k < 4; k++) this.tryPut('mesa', b.cx + 30 + (k % 2) * 4, b.cz - 12 + (k >> 1) * 4.4, r.next(), 0.3); this.tryPut('orelhao', b.cx + 36, b.cz + 16, 1.6, 0.3); this.tryPut('barraca', b.cx + 8, b.cz + 27, Math.PI, 0.5, { c1: C('d9624b') }); this.tryPut('barraca', b.cx + 13, b.cz + 27, Math.PI, 0.4, { c1: C('2a9d8f') });
  }
  park(b: Block) {
    const r = this.rng, X = b.inner.map((p) => p[0]), Z = b.inner.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), big = b.cz > 0;
    if (big) { for (const s of [-1, 1]) this.put('cesta', b.cx - 58 + s * 11 * 0, b.cz + s * 12, s > 0 ? Math.PI : 0); this.reserve([b.cx - 58, b.cz, 8, 14, 0]); this.spots.quadra = { x: b.cx - 58, y: this.ground(b.cx - 58, b.cz), z: b.cz, r: 0 }; this.put('kiosk', b.cx + 46, b.cz - 30, 0, { c1: C('e76f51') }); this.put('rampa', b.cx + 62, b.cz + 30, 0.4, { solid: true }); this.put('rampa', b.cx + 62 + 6, b.cz + 43, 0.4 + Math.PI, {}); }
    for (let k = 0; k < (big ? 120 : 80); k++) { const x = r.range(x0, x1), z = r.range(z0, z1), a = Math.abs(z - b.cz - Math.sin(x / 21) * 9), q = Math.abs(x - b.cx - Math.sin(z / 18) * 7); if (!inPoly(b.inner, x, z) || a < 4 || q < 4) continue; const n = r.weighted([['arv_a', 3], ['arv_b', 2], ['arv_d', 2], ['arv_f', 3], ['palm_a', 2], ['flor_a', 5], ['flor_b', 5], ['mato_a', 3], ['banana', 1]] as const); if (n === 'flor_a' || n === 'flor_b' || n === 'mato_a') this.tryPut(n, x, z, r.next() * TAU, 0, { list: this.plants, s: r.range(0.7, 1.1) }); else this.tryPut(n, x, z, r.next() * TAU, 0.6, { list: this.plants, s: r.range(0.85, 1.25) }); }
    for (let k = 0; k < 16; k++) { const x = x0 + ((k + 0.5) / 16) * (x1 - x0), z = b.cz + Math.sin(x / 21) * 9 + (k % 2 ? 3.2 : -3.2); if (inPoly(b.inner, x, z)) this.tryPut(k % 4 === 0 ? 'lixeira' : k % 4 === 2 ? 'lanterna' : 'banco', x, z, k % 2 ? Math.PI : 0, 0.2); }
  }

  // ---- ordinary street fronts
  private fill() {
    const r = this.rng, T: Record<string, readonly (readonly [string, number])[]> = {
      centro: [['pre_a', 4], ['pre_b', 3], ['pre_c', 2], ['pre_d', 4], ['pre_e', 2], ['pre_f', 3], ['loj_a', 1], ['loj_c', 2], ['loj_e', 1]], velha: [['sob_a', 4], ['sob_b', 4], ['sob_c', 3], ['sob_d', 3], ['sob_e', 3], ['sob_f', 3]], vila: [['cas_a', 4], ['cas_b', 3], ['cas_c', 4], ['cas_d', 3], ['loj_c', 0.7], ['pre_f', 0.5]],
      orla: [['hot_a', 3], ['hot_b', 3], ['hot_c', 3], ['pre_b', 1.4], ['pre_f', 1.5], ['loj_a', 1], ['loj_c', 1]], sope: [['pre_d', 2], ['pre_f', 2], ['sob_b', 2], ['sob_d', 2], ['sob_f', 2], ['loj_a', 2], ['loj_c', 2], ['loj_d', 1], ['cas_c', 1.4], ['pre_a', 1]], marina: [['loj_a', 2], ['loj_d', 2], ['loj_c', 2], ['pre_f', 2], ['pre_a', 1.5], ['sob_f', 1], ['hot_c', 0.8]],
    };
    const towers = ['tor_a', 'tor_b', 'tor_c', 'tor_d', 'tor_e'], sites: [number, number, number][] = [[332, -50, 0], [448, -150, 1], [560, -50, 2], [560, 50, 3], [332, 175, 4], [448, -250, 0], [560, -150, 1], [218, -50, 2], [660, 175, 3]]; const tb = new Map<number, string>(); for (const s of sites) tb.set(this.at(s[0], s[1]).id, towers[s[2]]);
    for (const b of this.blocks) {
      if (CIDADE.id === 'saotelmo' && perfilBairro(b.cx, b.cz)) continue;
      if (b.zone === 'parque' || b.zone === 'praca') continue; const tw = tb.get(b.id); if (tw) { const m = PREFABS[tw], he = this.front(b, r.chance(0.5) ? 1 : -1, r.chance(0.5) ? 0.6 : -0.6); for (let k = 0; k < 20; k++) { const e = this.net.edges[he >> 1], p = this.pose(he, clamp(r.range(0.3, 0.7) * e.len, m.w / 2 + 4, e.len - m.w / 2 - 4), m.d, 4 + k * 0.4); if (this.fits(b, tw, p[0], p[1], p[2], 1, 2)) { this.building(tw, p[0], p[1], p[2]); break; } } }
      if (b.cx > 380 && b.cx < 520 && b.cz > -110 && b.cz < 5) continue; // tower plaza
      const list = T[b.zone], tight = b.zone === 'velha', order = b.f.loop.slice().sort((p, q) => this.rank(q) - this.rank(p));
      for (const he of order) {
        const e = this.net.edges[he >> 1], shops = this.rank(he) > 1 && b.zone !== 'vila'; let s = 0, last = '';
        while (s < e.len) {
          let ok = false; for (let k = 0; k < 5 && !ok; k++) { let n = r.weighted(list); if (n === last && r.chance(0.7)) n = r.weighted(list); if (k === 4) n = b.zone === 'velha' ? 'sob_e' : b.zone === 'vila' ? 'cas_b' : 'loj_c'; if (shops && s < 3 && k === 0 && b.zone !== 'orla') n = r.pick(['loj_b', 'loj_e']); if (n.startsWith('hot') && he !== order[0]) continue; const m = PREFABS[n], q = n.startsWith('cas') ? 1 : r.range(0.96, 1.05), w = m.w * q, p = this.pose(he, s + w / 2, m.d * q, tight ? 0.05 : n.startsWith('hot') ? 3.5 : 0.25); if (s + w > e.len || !this.fits(b, n, p[0], p[1], p[2], q, 0.02)) continue; this.building(n, p[0], p[1], p[2], q); s += w + (tight ? r.weighted([[0.05, 5], [0.05, 4], [2.6, 0.6]] as const) : r.weighted([[0.15, 3], [1.4, 1], [4, 1]] as const)); last = n; ok = true; }
          if (!ok) s += 1.5;
        }
      }
      this.yard(b);
    }
  }
  rank(he: number) { const e = this.net.edges[he >> 1]; return (e.name === 'Av. Beira-Mar' ? 4 : e.cls === 'av' ? 2 : 1) + e.len * 0.001; }
  /** Courtyards: parked cars, trees and clutter behind the buildings. */
  yard(b: Block) {
    const r = this.rng, X = b.inner.map((p) => p[0]), Z = b.inner.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), lot = (b.zone === 'centro' || b.zone === 'orla' || b.zone === 'marina') && r.chance(0.7), a = Math.atan2(-(this.net.dir(b.f.loop[0], 20)[1]), this.net.dir(b.f.loop[0], 20)[0]);
    if (lot) for (let i = -8; i <= 8; i++) for (let j = -3; j <= 3; j++) { const p = this.local({ x: b.cx, z: b.cz, r: a }, i * 2.8, j * 8.5); if (inPoly(b.inner, p[0], p[1]) && this.isFree([p[0], p[1], 1.3, 2.6, a], 0.5)) { if (r.chance(0.5)) this.parked.push({ x: p[0], y: this.ground(p[0], p[1]), z: p[1], r: a + (j % 2 ? Math.PI : 0), k: 'lot' }); this.reserve([p[0], p[1], 1.3, 2.6, a]); } }
    for (let k = 0; k < 46; k++) { const x = r.range(x0, x1), z = r.range(z0, z1); if (!inPoly(b.inner, x, z)) continue; const n = CIDADE.quintal ? r.weighted(CIDADE.quintal) : b.zone === 'vila' ? r.weighted([['arv_a', 2], ['arv_f', 3], ['palm_a', 2], ['banana', 2], ['flor_a', 2], ['mato_a', 2], ['coq_b', 1]] as const) : r.weighted([['arv_f', 2], ['arv_c', 1], ['palm_b', 1], ['cacamba', 0.7], ['caixa', 1], ['pallet', 0.8], ['barril', 0.6], ['mato_a', 1.5], ['banana', 0.6]] as const); const plant = PREFABS[n].g === 'flora'; if (this.isFree([x, z, PREFABS[n].w * (plant ? 0.32 : 0.5), PREFABS[n].d * (plant ? 0.32 : 0.5), 0], 0.4)) if (this.diante(x, z)) { r.next(); if (plant) r.next(); } else this.put(n, x, z, r.next() * TAU, { list: plant ? this.plants : undefined, s: plant ? r.range(0.8, 1.15) : 1 }); }
  }

  /** What lies behind the street fronts: gardens, tiled patios, vegetable plots, car parks and a football court here and there. Runs last and with its own dice, so that nothing else in the city moves. */
  courtyards() {
    const big = new Buckets<Obb>(40); for (const i of this.inst) { const m = PREFABS[i.n], q: Obb = [i.x, i.z, (m.w * i.s) / 2, (m.d * i.s) / 2, i.r]; if (m.w * m.d * i.s * i.s > 30) big.add(i.x, i.z, q); }
    const courts: Obb[] = [], TILE = pal('d8a58c c9b79c b7c0b2 d9c08e c98f7a e0d4bd');
    for (const b of this.blocks) {
      if (CIDADE.id === 'saotelmo' && perfilBairro(b.cx, b.cz)) continue;
      if (b.zone === 'parque' || b.zone === 'praca' || (!CIDADE.monta && b.cx > 380 && b.cx < 520 && b.cz > -110 && b.cz < 5)) continue;
      const r = new Rng(9000 + b.id * 31), d = this.net.dir(b.f.loop[0], 20), a = Math.atan2(-d[1], d[0]), O = { x: b.cx, z: b.cz, r: a }, used: Obb[] = [];
      const rect = (o: Obb): V2[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => this.local({ x: o[0], z: o[1], r: o[4] }, p * o[2], q * o[3])), inside = (o: Obb) => rect(o).every((p) => inPoly(b.inner, p[0], p[1]));
      const clear = (o: Obb, pad: number) => { if (used.some((q) => obbHit(o, q, 1))) return false; let ok = true; big.near(o[0], o[1], 44, (q) => { if (ok && obbHit(o, q, pad)) ok = false; }); return ok; };
      const lay = (o: Obb, k: Patch['k'], tint = NO) => { used.push(o); this.patches.push({ poly: rect(o), k, x: o[0], z: o[1], r: o[4], tint }); };
      // asphalt under the parked cars
      const lot = this.parked.filter((p) => p.k === 'lot' && inPoly(b.inner, p.x, p.z)).map((p) => { const c = Math.cos(a), s = Math.sin(a), x = p.x - b.cx, z = p.z - b.cz; return [x * c - z * s, x * s + z * c]; });
      if (lot.length > 2) { const U = lot.map((p) => p[0]), V = lot.map((p) => p[1]), u0 = Math.min(...U) - 1.8, u1 = Math.max(...U) + 1.8, v0 = Math.min(...V) - 3.4, v1 = Math.max(...V) + 3.4, c = this.local(O, (u0 + u1) / 2, (v0 + v1) / 2); for (let k = 1; k > 0.3; k -= 0.1) { const o: Obb = [c[0], c[1], ((u1 - u0) / 2) * k, ((v1 - v0) / 2) * k, a]; if (inside(o)) { lay(o, 'asfalto'); break; } } }
      const far = Math.max(...b.inner.map((p) => hypot(p[0] - b.cx, p[1] - b.cz))) - 4, cells: V2[] = []; for (let u = -92; u <= 92; u += 4) for (let v = -92; v <= 92; v += 4) { if (u * u + v * v > far * far) continue; const p = this.local(O, u, v); if (inPoly(b.inner, p[0], p[1])) cells.push(p); } cells.sort((p, q) => hypot(p[0] - b.cx, p[1] - b.cz) - hypot(q[0] - b.cx, q[1] - b.cz));
      if (r.chance(CIDADE.quadras ?? (b.zone === 'orla' ? 0.3 : 0.6))) { let best: Obb | null = null; for (const p of cells) { for (const t of [a, a + Math.PI / 2]) { const o: Obb = [p[0], p[1], 9.2, 15.7, t]; if (!best && clear(o, 0.6) && inside(o)) best = o; } if (best) break; } if (best) { courts.push(best); const q = { x: best[0], z: best[1], r: best[4] }; lay(best, 'quadra'); for (const s of [-1, 1]) { const p = this.local(q, 0, s * 13.6); this.put('cesta', p[0], p[1], best[4] + (s > 0 ? Math.PI : 0)); } for (const s of [-1, 1]) { const p = this.local(q, 8.7, s * 4); this.tryPut('banco', p[0], p[1], best[4] - Math.PI / 2, 0); } } }
      let n = 0; for (const [w, h] of [[8, 6], [6.5, 5], [5, 4], [3.6, 3.6], [4.4, 2.2]]) for (let k = 0; k < cells.length && n < 16; k++) {
        if (!cells.length) break; const p = cells[r.int(cells.length)], turn = r.chance(0.5), o: Obb = [p[0], p[1], turn ? h : w, turn ? w : h, a]; if (!inside(o) || !clear(o, 1.1)) continue; n++;
        const kind = b.zone === 'vila' ? r.weighted([['patio', 3], ['terreiro', 2.4]] as const) : b.zone === 'velha' || b.zone === 'sope' ? r.weighted([['jardim', 4], ['terreiro', 2.4], ['patio', 2]] as const) : r.weighted([['jardim', 6], ['patio', 2.4], ['terreiro', 0.6]] as const); lay(o, kind, kind === 'patio' ? r.pick(TILE) : NO);
        const q = { x: o[0], z: o[1], r: a }, at = (u: number, v: number) => this.local(q, u * o[2], v * o[3]), plant = (n: string, u: number, v: number, pad: number, s = 1) => { const e = at(u, v), m = PREFABS[n]; if (this.isFree([e[0], e[1], m.w * s * 0.3, m.d * s * 0.3, 0], pad)) this.put(n, e[0], e[1], r.next() * TAU, { list: this.plants, s, solid: m.h > 2 }); };
        if (kind === 'jardim') { const wide = o[2] * o[3] > 26; if (wide) for (const s of [-1, 1]) plant(r.pick(['arv_a', 'arv_f', 'arv_f', 'arv_c', 'arv_e', 'palm_b', 'coq_b']), s * r.range(0.35, 0.6), r.range(-0.5, 0.5), 0.4, r.range(0.8, 1.1)); else plant(r.pick(['arv_f', 'palm_b', 'arv_c', 'arv_e']), r.range(-0.3, 0.3), r.range(-0.3, 0.3), 0.3, r.range(0.75, 0.95)); for (let i = 0; i < (wide ? 6 : 4); i++) { const s = r.chance(0.5) ? 0.86 : -0.86, t = r.range(-0.85, 0.85); plant(r.pick(['flor_a', 'flor_b', 'mato_a']), i % 2 ? s : t, i % 2 ? t : s, 0, r.range(0.55, 0.85)); } if (wide) { const e = at(0, 0.62); this.tryPut('banco', e[0], e[1], a + Math.PI, 0.1); } }
        else if (kind === 'terreiro') { for (let i = 0; i < 4; i++) plant(r.pick(['banana', 'banana', 'mato_b', 'arv_f', 'flor_b']), r.range(-0.75, 0.75), r.range(-0.75, 0.75), 0, r.range(0.6, 0.95)); const e = at(r.range(-0.5, 0.5), r.range(-0.5, 0.5)); this.tryPut(r.pick(['barril', 'pallet', 'caixa']), e[0], e[1], r.next() * TAU, 0.1); }
        else { for (const [u, v] of [[-0.86, -0.82], [0.86, 0.82]]) { const e = at(u, v); this.tryPut('vaso', e[0], e[1], 0, 0); } for (let i = 0; i < (o[2] * o[3] > 26 ? 2 : 1); i++) { const e = at(r.range(-0.55, 0.55), r.range(-0.45, 0.45)); if (r.chance(0.7)) this.tryPut('mesa', e[0], e[1], r.next(), 0.2); else this.tryPut('guardasol', e[0], e[1], 0, 0.2, { c1: r.pick(PAL.velha) }); } }
      }
    }
    // nothing stands on the courts
    const off = (i: Inst) => { if (i.n === 'cesta' || i.n === 'banco') return true; for (const q of courts) if (Math.abs(i.x - q[0]) < 17 && Math.abs(i.z - q[1]) < 17 && obbHit([i.x, i.z, 0.6, 0.6, 0], q, 0)) return false; return true; }; this.inst = this.inst.filter(off); this.plants = this.plants.filter(off);
  }

  // ---- districts outside the grid
  airfield() {
    const y = RUNWAY.y, H = (n: string, x: number, z: number, r: number) => { const [c1, c2] = this.colours(n); return this.put(n, x, z, r, { y, c1, c2 }); };
    this.strips.push({ kind: 'pista', p: [[RUNWAY.x0, RUNWAY.z], [RUNWAY.x1, RUNWAY.z]], w: RUNWAY.w, y }, { kind: 'taxi', p: [[60, -802], [640, -802]], w: 15, y }, { kind: 'taxi', p: [[80, -802], [80, -856]], w: 13, y }, { kind: 'taxi', p: [[420, -802], [420, -856]], w: 13, y }, { kind: 'taxi', p: [[620, -802], [620, -856]], w: 13, y }, { kind: 'patio', p: [[330, -770], [660, -770]], w: 50, y });
    this.reserve([270, -870, 460, 30, 0]); this.reserve([350, -802, 300, 12, 0]); this.reserve([495, -770, 168, 27, 0]); for (const x of [80, 420, 620]) this.reserve([x, -828, 9, 30, 0]);
    for (let i = 0; i < 4; i++) { const h = H('han_a', 476 + i * 34, -731, Math.PI); if (i === 1) this.door('hangar', h, 4); } this.door('terminal', H('terminal', 390, -733, 0), 4); H('controle', 335, -733, 0); this.spots.aeroclube = this.spots.terminal;
    this.spots.pista = { x: 40, y, z: -870, r: Math.PI / 2 }; this.spots.aviao0 = { x: 510, y, z: -768, r: Math.PI }; this.spots.aviao1 = { x: 560, y, z: -768, r: Math.PI }; this.spots.jato = { x: 610, y, z: -768, r: Math.PI }; this.spots.heli0 = { x: 380, y, z: -770, r: Math.PI }; this.spots.heli1 = { x: 420, y, z: -770, r: Math.PI };
    for (let x = RUNWAY.x0; x <= RUNWAY.x1; x += 30) for (const s of [-1, 1]) this.put('luzpista', x, RUNWAY.z + s * (RUNWAY.w / 2 + 1), 0, { y, solid: false }); this.put('biruta', 250, -838, 0, { y }); this.put('biruta', 660, -838, 0, { y });
    for (let x = -150; x < 700; x += 3.05) { if (Math.abs(x - 390) < 34 || (x > 455 && x < 600) || Math.abs(x - 335) < 8) continue; this.put('cerca', x, -716.5, 0, { y: this.ter.y(x, -716.5), solid: false }); }
    for (const [x, z] of [[455, -745], [612, -742], [622, -742]]) this.tryPut('barril', x, z, 0, 0.2, { y }); for (let i = 0; i < 8; i++) this.parked.push({ x: 366 + i * 2.9 + (i > 3 ? 26 : 0), y: this.ter.y(390, -712), z: i > 3 ? -712 : -709.9 /* this side of the fence */, r: 0, k: 'lot' });
  }
  /** The commercial side of the airport. It is added last and draws its own lots, so that nothing else in the city moves. */
  aeroporto() {
    const keep = this.rng, r = (this.rng = new Rng(1906)), y = RUNWAY.y, A = 52, B = 374, put = (n: string, x: number, z: number, a = 0, o: Parameters<Layout['put']>[4] = {}) => this.put(n, x, z, a, { y, ...o }); this.inst = this.inst.filter((i) => !(i.n === 'cerca' && i.x > 108 && i.x < B && i.z < -700)); this.plants = this.plants.filter((i) => !(i.x > A - 4 && i.x < 666 && i.z > -811 && i.z < -742) && !(i.x > 104 && i.x < B + 6 && i.z >= -745 && i.z < -711) && !(Math.abs(i.z - RUNWAY.z) < RUNWAY.w / 2 + 2 && i.x > RUNWAY.x0 && i.x < RUNWAY.x1) && !(/* nothing tall below the approach */ i.x > 640 && Math.abs(i.z - RUNWAY.z) < 46 && /^(arv|palm|coq|arauc|banana)/.test(i.n)));
    this.strips.push({ kind: 'patio', p: [[A, -770], [330, -770]], w: 50, y }, { kind: 'patio', p: [[108, -735], [306, -735]], w: 20, y }, { kind: 'patio', p: [[108, -719], [382, -719]], w: 12, y }); for (let x = 108; x < B; x += 3.05) this.put('cerca', x, -712.4, 0, { y: this.ter.y(x, -712.4), solid: false }); this.put('cerca', 108, -714.2, Math.PI / 2, { y, solid: false });
    for (let i = 0; i < 5; i++) { const c = 139 + i * 34; put('saguao', c, -735.5); put('ponte', c, -743.5); this.guias.push([[c, -794], [c, -751.5]], [[c - 1.6, -752.2], [c + 1.6, -752.2]]); put('gerador_av', c - 4.6, -750.6, 0.25 + r.next() * 0.3); put('bagagem', c - 4.2, -774.2, r.range(-0.08, 0.08)); if (i % 2 === 0) put('tanque_av', c - 12.2, -756.8, Math.PI / 2 + r.range(-0.04, 0.04)); else put('rebocador', c - 11.5, -755.6, Math.PI / 2 + r.range(-0.1, 0.1)); for (const [a, b] of [[-13.4, -765.5], [13.4, -765.5], [-4.35, -757.6], [4.35, -757.2], [0, -778.4]]) put('cone', c + a, b); }
    // cargo stand at the far end: stairs instead of a bridge
    { const c = 84, z = -766; this.guias.push([[c, -794], [c, z + 11]], [[c - 1.6, z + 10.5], [c + 1.6, z + 10.5]]); put('escada_av', c + 1.52 + 0.05, z + 9.4, -Math.PI / 2); put('tanque_av', c - 13.2, z + 5.6, Math.PI / 2); put('bagagem', c - 4.2, z - 11, 0.06); put('rebocador', c + 9, z + 13.5, -Math.PI / 2); put('gerador_av', c - 4.4, z + 12, 0.4); for (const [a, b] of [[-13.4, -2.8], [13.4, -2.8], [0, -15.6]]) put('cone', c + a, z + b); for (let i = 0; i < 6; i++) put(r.pick(['caixa_g', 'pallet', 'caixa']), c - 26 + r.range(0, 7), -756 - i * 3.2, r.next() * 6); }
    for (const x of [60, 122, 190, 258, 318]) put('refletor', x, -746.4, Math.PI); for (const [x, k] of [[485, 'aviao2'], [535, 'aviao3'], [640, 'aviao4']] as const) this.spots[k] = { x, y, z: -768, r: Math.PI }; this.spots.heli2 = { x: 349, y, z: -770, r: Math.PI }; this.spots.heli3 = { x: 452, y, z: -770, r: Math.PI }; for (const x of [485, 510, 535, 560, 610, 640]) this.guias.push([[x, -794], [x, -757]]); this.spots.embarque = { x: 207, y, z: -721, r: 0 };
    for (let i = 0; i < 17; i++) { const x = 128 + i * 6.4; if (Math.abs(x - 207) < 9) continue; this.parked.push({ x, y, z: -715.4, r: Math.PI / 2, k: 'lot' }); } for (let i = 0; i < 9; i++) { const x = 122 + i * 21.2; put(i % 3 === 1 ? 'lixeira' : 'banco', x, -724.4, 0); } for (const x of [130, 172, 240, 284]) put('coq_' + r.pick(['a', 'b', 'c']), x, -713.8, r.next() * 6, { list: this.plants, solid: false }); put('ponto', 306, -723.6, 0); this.rng = keep;
  }
  /** Bicycles to borrow: racks along the promenade, at the square and at the park. */
  /** Nobody puts a bench or plants a tree right in front of a door that opens. */
  entradas() {
    const tira = new Set(['banco', 'hidrante', 'lixeira', 'orelhao', 'banca', 'rede', 'caixa', 'cesta', 'mesa', 'cadeira', 'cone', 'barreira']), fora = new Set<Inst>(), G = new Buckets<{ p: Inst; r: number }>(24); for (const p of this.inst) if (tira.has(p.n)) G.add(p.x, p.z, { p, r: Math.min(1.8, Math.max(PREFABS[p.n].w, PREFABS[p.n].d) / 2) }); for (const p of this.plants) G.add(p.x, p.z, { p, r: 0.35 });
    for (const i of this.inst) { const p = PREDIOS[i.n]; if (!p) continue; const xd = (p.porta[0] + p.porta[1]) / 2, face = p.est === 'pilotis' ? 2.535 : p.zc + p.d / 2 + (p.uso === 'firma' ? 1.5 : 0), c = Math.cos(i.r), s = Math.sin(i.r), x = i.x + (xd * c + face * s) * i.s, z = i.z + (-xd * s + face * c) * i.s; G.near(x, z, 6, (q) => { const X = q.p.x - x, Z = q.p.z - z, a = X * c - Z * s, b = X * s + Z * c; if (Math.abs(a) < 1 + q.r && b > -0.3 - q.r && b < 2.6 + q.r) fora.add(q.p); }); }
    this.inst = this.inst.filter((p) => !fora.has(p)); this.plants = this.plants.filter((p) => !fora.has(p));
  }
  /** The posts of the traffic lights, and the poles that carry a transformer: every few street lamps, never two close together. They come last and move nothing. */
  /** buildings that did not find enough room: for the tests */ apertos: string[] = [];
  /** the chairlift, in cities that have one */ cabo: import('../game/teleferico.ts').Cabo | null = null;
  /** elevated ways over a street: middle line, distance along it, height of the deck and of the ground below, width, where a pillar stands */ elevados: { p: V2[]; s: number[]; y: number[]; g: number[]; w: number; pilar: number[] }[] = [];
  trafos: { x: number; y: number; z: number; r: number; raio: number }[] = [];
  transformadores() {
    const keep = this.rng, r = (this.rng = new Rng(90417)), T = this.trafos; for (const q of this.signals) this.put('semaforo', q.x, q.z, q.r, { y: q.y, solid: false }); for (const p of [...this.inst]) { if ((p.n !== 'poste' && p.n !== 'poste_s') || r.next() < 0.45 || T.some((q) => hypot(q.x - p.x, q.z - p.z) < 74)) continue; const e = this.roadDist(p.x, p.z, false); if (e > 3.5 || this.net.nearestLane(p.x, p.z, undefined, 12) === null) continue; T.push({ x: p.x, y: p.y, z: p.z, r: p.r, raio: p.n === 'poste' ? 0.15 : 0.13 }); p.firme = true; this.put('trafo', p.x, p.z, p.r + Math.PI / 2, { y: p.y + 5.05, solid: false }); } // the old town with its lanterns and the hill have poles of concrete instead
    for (const z of ZONAS) { let n = T.filter((t) => Math.abs(t.x - z.x) < z.hx && Math.abs(t.z - z.z) < z.hz).length; if (n > 5) continue; for (const e of this.net.edges) for (const d of [0, 1]) { const he = e.id * 2 + d; if (n > 8 || e.bridge || e.cls === 'rod') continue; const s0 = Math.max(8, this.net.trimStart(he) + 6), s1 = e.len - this.net.trimEnd(he) - 9; for (let k = 0; k < 380 && n < 9; k++) { const s = s0 + (s1 - s0) * 0.55 + (k & 1 ? -1 : 1) * Math.ceil(k / 2) * 4.3; if (s < s0 || s > s1) { if (k > (s1 - s0) / 2.1 + 2) break; continue; } const p = this.net.at(he, s, e.hw + 0.8), t = this.net.dir(he, s); if (zonaDe(p[0], p[1]) !== z || T.some((q) => hypot(q.x - p[0], q.z - p[1]) < 78) || !this.isFree([p[0], p[1], 0.3, 0.3, 0], 0.25)) continue; const R = Math.atan2(t[0], t[1]), i = this.put('poste_c', p[0], p[1], R - Math.PI / 2); T.push({ x: i.x, y: i.y, z: i.z, r: R + Math.PI / 2, raio: 0.17 }); this.put('trafo', i.x, i.z, R + Math.PI, { y: i.y + 5.05, solid: false }); n++; } } }
    this.rng = keep;
  }
  /** The jumping school beside the airfield, and the wooden ramp of the hang glider on the hill. */
  private vooLivre() {
    const keep = this.rng; this.rng = new Rng(81177);
    const i = this.put('escola_salto', 440, -709.5, 0);
    this.spots.escola = { x: i.x - 1.5, y: i.y, z: i.z + 3.1, r: Math.PI };
    this.spots.escolaT = { x: i.x, y: i.y, z: i.z, r: i.r };
    const a = { x: -328, z: -200, r: Math.PI / 2 }, y = this.ter.y(a.x + 4.4, a.z);
    this.put('rampa_voo', a.x, a.z, a.r, { y }); this.spots.rampa = { x: a.x, y: y + 0.9, z: a.z, r: a.r };
    // Clear the fixed school lot and its door after wild() so the rest of the forest keeps its seed.
    const [w, d] = this.meias(i.n);
    this.plants = this.plants.filter(p => {
      if (Math.abs(p.x - i.x) < w + 1.5 && p.z > i.z - d - 1.5 && p.z < i.z + d + 3) return false;
      const dx = p.x - a.x, dz = p.z - a.z;
      return !(dx > -7 && dx < 70 && Math.abs(dz) < 5 + dx * 0.16 && p.y + 9 * p.s > y - 2 - dx * 0.35);
    });
    this.rng = keep;
  }
  /** The cruise ship "Rainha do Atlântico", port side to the quay, and what stands around its gangway. */
  navio() {
    const keep = this.rng, y = 3.4; this.rng = new Rng(60531); this.put('navio', CAIS.x, CAIS.z, CAIS.r, { y: 0 });
    this.spots.navio = { x: CAIS.x + 4, y, z: 636.5, r: 0 }; this.strips.push({ kind: 'patio', p: [[-112, 612], [18, 612]], w: 55, y });
    // cruise terminal: a tent over the queue, the sign, flower boxes, benches, lamps, palms, taxis waiting
    const P = (n: string, x: number, z: number, a: number, o: Parameters<Layout['put']>[4] = {}) => this.tryPut(n, x, z, a, 0, { y, ...o }), G = CAIS.x + 4, Q = Math.PI / 2; P('tenda', G, 629.2, 0); for (const [x, z, a] of [[-1.45, 636.4, Q], [1.45, 636.4, Q], [-1.45, 634.2, Q], [1.45, 634.2, Q], [-1.45, 632, Q], [1.45, 632, Q], [0.4, 630.6, 0], [-1.45, 628.6, 0], [0.5, 626.6, 0]]) this.put('fila', G + x, z, a, { y, solid: false }); P('totem', G + 7.6, 627, Math.PI); P('totem', -64, 634.5, Math.PI);
    /* a railing along the edge of the quay, open where the gangway comes down */ for (let k = 1; k < 25; k++) for (const s of [-1, 1]) this.put('guardrail', G + s * 4 * k, 639.2, 0, { y });
    for (const x of [-96, -84, -72, -52, -40, -28, 4, 14]) P('jardineira', x, 633.2, 0); for (const x of [-90, -46, -34, -20, 9]) P('banco', x, 633.4, Math.PI); for (let x = -100; x <= 12; x += 14) { P('lanterna', x, 630.4, 0); P(x % 28 ? 'palm_b' : 'coq_c', x + 7, 629.6, x, { list: this.plants, s: 1.15 }); } for (const [x, z] of [[-17, 629], [-15.6, 630], [6.4, 631.6], [-11.4, 631.4]]) P('malas', x, z, x); for (const [x, z] of [[-24, 628], [-76, 628]]) P('lixeira', x, z, 0);
    for (let i = 0; i < 5; i++) this.parked.push({ x: -30 - i * 6.4, y, z: 624.4, r: Q, k: i < 3 ? 'taxi' : 'lot' }); for (let i = 0; i < 8; i++) this.parked.push({ x: -36 + i * 3.1, y, z: 603, r: Math.PI, k: 'lot' }); this.reserve([-43, 624.4, 17, 1.4, 0]); this.reserve([-25, 603, 13, 2.8, 0]); this.rng = keep;
  }
  /** Where trips to other cities begin: the gantry over the highway and the bus station beside the airfield. */
  private saidas() { const keep = this.rng; this.rng = new Rng(4040); trevo(this, -430, -583, [-1, 0.3]); rodoviaria(this, -20, -696, 0, this.ter.y(-20, -696) + 0.02); this.rng = keep; }
  bicicletario() {
    const put = (x: number, z: number, r: number, n: number) => { const c = Math.cos(r), s = Math.sin(r); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.82, u = x + c * a, v = z - s * a; if (this.isFree([u, v, 0.35, 0.9, r], 0.05)) this.bikes.push({ x: u, y: this.ground(u, v), z: v, r }); } };
    for (const e of this.net.edges) if (e.name === 'Av. Beira-Mar' && e.len > 40 && e.id % 2 === 0) { const h = e.id * 2 + (this.ter.shore(...(this.net.at(e.id * 2, e.len / 2, 30).slice(0, 2) as [number, number])) < this.ter.shore(...(this.net.at(e.id * 2 + 1, e.len / 2, 30).slice(0, 2) as [number, number])) ? 0 : 1), p = this.net.at(h, e.len * 0.62, e.hw + 5.2), t = this.net.dir(h, e.len * 0.62); put(p[0], p[1], Math.atan2(-t[1], t[0]), 4); } const q = this.spots.praca; if (q) put(q.x + 3, q.z + 7, 0.3, 3); const f = this.spots.embarque; if (f) put(f.x + 22, f.z - 2.4, 0, 3);
  }
  harbour() {
    const r = this.rng, y = 3.4, H = (n: string, x: number, z: number, a: number, s = 1) => { const [c1, c2] = this.colours(n); return this.put(n, x, z, a, { y, c1, c2, s }); };
    for (const x of [130, 262, 394]) H('guindaste', x, 621, 0); this.door('galpao', H('gal_a', 46, 520, 0), 4); H('gal_a', 92, 520, 0); H('gal_b', 470, 519, 0); H('silo', 440, 512, 0); H('silo', 440, 526, 0); H('gal_b', -60, 604, Math.PI / 2 * 3); this.spots.porto = { x: 120, y, z: 575, r: 0 };
    for (let row = 0; row < 4; row++) for (let i = 0; i < 40; i++) { const x = 136 + i * 7.1, z = 512 + row * 21.5; if (i % 9 === 8 || r.chance(0.12) || (row === 3 && i % 9 > 5)) continue; if (!this.isFree([x, z, 3.05, 2.6, 0], 0.1)) continue; const h = 1 + r.int(3 - (row === 3 ? 1 : 0)); for (const k of [-1, 1]) for (let q = 0; q < h; q++) this.put('container', x, z + k * 1.28, Math.PI / 2, { y: y + q * 2.6, c1: r.pick(PAL.cont), solid: q === 0 }); }
    for (let i = 0; i < 26; i++) { const x = r.range(20, 480), z = r.range(588, 634), n = r.pick(['caixa_g', 'caixa', 'pallet', 'barril', 'cone', 'cavalete']); if (Math.min(...[130, 262, 394].map((q) => Math.abs(x - q))) > 13) this.tryPut(n, x, z, r.next() * 6, 0.6, { y }); }
    for (let x = -280; x <= 500; x += 15.6) this.tryPut('fradinho', x, 638.4, 0, 0, { y, s: 1.3 }); for (let x = 10; x < 500; x += 34) this.tryPut('poste_s', x, 584, 0, 0.4, { y }); this.put('gerador', 20, 606, 0, { y });
    this.piers.push({ x: -150, z: 640, r: 0, len: 46, w: 4, y: 1.7 }); this.spots.traineira = { x: -144, y: 0, z: 666, r: 0 }; this.spots.pierKenji = { x: -150, y: 1.7, z: 650, r: 0 };
    marinaTelmo(this);
    const entrada = this.cais[0];
    this.spots.cais = { x: entrada.x, y: this.ter.y(entrada.x, entrada.z - 9), z: entrada.z - 9, r: 0 };
    this.spots.marina = { x: 650, y: this.ter.y(650, 508), z: 508, r: 0 }; this.spots.jet0 = { x: 580, y: 0, z: 566, r: 0 }; this.spots.jet1 = { x: 626, y: 0, z: 566, r: 0 };
    for (let i = 0; i < 12; i++) this.tryPut(i % 3 ? 'coq_a' : 'palm_b', 556 + i * 18, 512, r.next() * 6, 0.6, { list: this.plants }); this.tryPut('kiosk', 700, 511, 0, 0.4, { c1: C('2a9d8f') }); this.tryPut('kiosk', 610, 511, 0, 0.4, { c1: C('e9c46a') });
  }
  private beach() {
    const r = this.rng, he = this.net.edges.filter((e) => e.name === 'Av. Beira-Mar').map((e) => e.id * 2 + 1);
    for (const h of he) { const e = this.net.edges[h >> 1], mid = e.len / 2; for (let s = 6; s < e.len - 5; s += 12.5) { const p = this.net.at(h, s, e.hw + 9.6); this.tryPut('coq_' + 'abc'[r.int(3)], p[0], p[1], r.next() * TAU, 0.4, { list: this.plants, s: r.range(0.95, 1.25) }); } const k = this.net.at(h, mid, e.hw + 8), t = this.net.dir(h, mid), yaw = Math.atan2(-t[1], t[0]); if (e.id % 2 === 0) this.tryPut('kiosk', k[0], k[1], yaw, 0.3, { c1: r.pick(PAL.hotel2) }); for (const [q, n] of [[0.22, 'banco'], [0.36, 'lixeira'], [0.64, 'banco'], [0.78, 'orelhao'], [0.3, 'banco']] as const) { const w = this.net.at(h, e.len * q, e.hw + 7); this.tryPut(n, w[0], w[1], yaw, 0.4); } }
    const xs = (z: number) => { let x = 860; while (this.ter.shore(x, z) > 0 && x < 1000) x += 2; return x; };
    for (let z = -540; z < 440; z += 5.6) { const w = xs(z); for (let k = 0; k < 4; k++) { const x = w - r.range(13, 42), q = z + r.range(-2, 2); if (r.chance(0.4) || this.roadDist(x, q) < 9) continue; if (this.tryPut('guardasol', x, q, r.next() * 6, 0.9, { c1: r.pick(PAL.hotel2), c2: 0xffffff })) for (const s of [-1, 1]) if (r.chance(0.75)) this.tryPut('cadeira', x + s * 0.9, q + 0.8, Math.PI / 2 + r.range(-0.3, 0.3), 0, { c1: r.pick(PAL.hotel2) }); } }
    for (const z of [-420, -260, -90, 90, 260]) { const w = xs(z); this.put('salvavidas', w - 17, z + 30, Math.PI / 2, { c1: C('e76f51') }); this.tryPut('volei', w - 30, z, 0, 0.5); if (z !== 90) this.tryPut('volei', w - 30, z + 13, 0, 0.5); }
    for (let z = -590; z < 470; z += 3.4) { const x = 828 + r.range(0, 9); if (this.ter.shore(x, z) > 45 && this.roadDist(x, z) > 1) this.tryPut('restinga', x, z, r.next() * 6, -0.2, { list: this.plants, solid: false, s: r.range(0.9, 1.6) }); } this.spots.praia = { x: xs(20) - 25, y: 1.4, z: 20, r: Math.PI / 2 }; for (const z of [-330, -30, 200]) { this.spots['jetp' + z] = { x: xs(z) + 7, y: 0, z, r: Math.PI / 2 }; }
    for (let i = 0; i < 9; i++) this.put('boia', 960 + 14 * Math.sin(i), -480 + i * 110, 0, { y: 0, solid: false });
  }
  private wetland() {
    const r = this.rng; const { main, kind } = coastline(); let k = 0; for (let i = 0; i < main.length; i += 1) { if (kind[i] !== 3) continue; const p = main[i], q = main[(i + 1) % main.length], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l; if (k++ % 2 === 0) { const x = p[0] - nx * 3, z = p[1] - nz * 3, n = r.pick(['pal_a', 'pal_b', 'pal_c']), [c1, c2] = this.colours(n), a = Math.atan2(-nx, -nz); if (this.isFree([x, z, 4, 4.5, a], 0.7)) { this.put(n, x, z, a, { y: 0.15, c1, c2 }); if (r.chance(0.6)) this.put('canoa', x - nx * 9, z - nz * 9, a + r.range(-0.5, 0.5), { y: -0.12, c1: r.pick(PAL.velha), solid: false }); } } for (let j = 0; j < 4; j++) { const o = r.range(-16, 26), x = p[0] + nx * o + r.range(-6, 6), z = p[1] + nz * o + r.range(-6, 6); if (this.roadDist(x, z) > 2) this.tryPut('mangue', x, z, r.next() * 6, -0.6, { list: this.plants, y: Math.max(-0.7, this.ter.y(x, z)), s: r.range(0.8, 1.35) }); } }
    this.spots.mangue = { x: -470, y: this.ter.y(-470, 372), z: 372, r: 0 }; this.reserve([-470, 372, 5.5, 5, 0]);
  }
  /** Highest free spot near a point. */
  spotNear(x: number, z: number, n: string, clear = 3): V2 { const m = PREFABS[n]; let best: V2 = [x, z], bs = -1e9; for (let k = 0; k < 120; k++) { const a = k * 2.4, q = Math.sqrt(k) * 3.4, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (this.roadDist(px, pz) < Math.max(m.w, m.d) / 2 + clear || !this.isFree([px, pz, m.w / 2, m.d / 2, 0], 1)) continue; const s = this.ter.y(px, pz) - q * 0.12 - this.ter.slope(px, pz) * 14; if (s > bs) { bs = s; best = [px, pz]; } } return best; }
  private outskirts() {
    const r = this.rng, f = this.put('farol', -932, 912, Math.PI * 0.8, { y: 32 }); this.door('farol', f, 3); let p = this.spotNear(-1040, -30, 'sirene'); const s = this.put('sirene', p[0], p[1], 0.7, { y: this.ter.y(p[0], p[1]) - 0.3 }); this.door('sirene', s, 4);
    for (const [k, x, z] of [['sirene2', 745, 500], ['sirene3', -20, 512], ['sirene4', -640, -560], ['sirene5', 175, -640]] as const) { p = this.spotNear(x, z, 'sirene', 2); this.door(k, this.put('sirene', p[0], p[1], 0, { y: this.ter.y(p[0], p[1]) - 0.2 }), 4); }
    // island estate
    const c = ISLE; const m = this.building('mansao', c.x + 5, c.z - 8, Math.PI); this.door('mansao', m, 5); this.spots.isle = this.spots.mansao; this.strips.push({ kind: 'patio', p: [[c.x + 58, c.z + 4], [c.x + 82, c.z + 4]], w: 24, y: this.ter.y(c.x + 70, c.z + 4) }); this.spots.helipad = { x: c.x + 70, y: this.ter.y(c.x + 70, c.z + 4), z: c.z + 4, r: 0 }; this.reserve([c.x + 70, c.z + 4, 14, 14, 0]);
    let pz = c.z - 120; while (this.ter.y(c.x - 4, pz) > 0.4) pz -= 2; this.piers.push({ x: c.x - 4, z: pz + 6, r: Math.PI, len: 44, w: 3.4, y: 1.5 }); this.spots.pierIlha = { x: c.x - 4, y: 1.5, z: pz - 30, r: Math.PI }; this.spots.lanchaIlha = { x: c.x + 1.5, y: 0, z: pz - 26, r: Math.PI }; for (let a = 0; a < TAU; a += 0.085) { const x = c.x + Math.cos(a) * 88, z = c.z + Math.sin(a) * 84; if (Math.abs(x - c.x + 4) < 7 && z < c.z) continue; this.tryPut(r.chance(0.4) ? 'coq_c' : r.chance(0.5) ? 'palm_b' : 'arv_f', x, z, r.next() * 6, 0.4, { list: this.plants }); } for (const q of [-1, 1]) for (let i = 0; i < 4; i++) this.tryPut('lanterna', c.x - 4 + q * 5, c.z - 34 - i * 17, 0, 0.2);
    // lookouts along the mountain road, each with a bench, a railing and a stunt ramp nearby
    for (const [k, x, z] of [['mirante', -1022, 175], ['mirante2', -1010, -400], ['mirante3', -985, 60]] as const) { p = this.spotNear(x, z, 'kiosk', 2); this.spots[k] = { x: p[0], y: this.ter.y(p[0], p[1]), z: p[1], r: Math.PI / 2 }; this.put('banco', p[0], p[1], -Math.PI / 2, {}); this.tryPut('lixeira', p[0] + 2, p[1] + 2, 0, 0.1); this.tryPut('orelhao', p[0] - 3, p[1] + 3, 1, 0.1); }
    for (const [x, z, n] of [[250, -632, 'outdoor'], [560, -632, 'outdoor'], [-250, -600, 'outdoor'], [-690, -380, 'outdoor'], [-735, 160, 'outdoor'], [-690, 560, 'outdoor'], [40, -632, 'outdoor']] as const) { p = this.spotNear(x, z, n, 2); const L = this.net.nearestLane(p[0], p[1]); const q = this.net.laneAt(L!.lane, L!.s); this.put(n, p[0], p[1], Math.atan2(q[0] - p[0], q[2] - p[1]) + 0.35, { y: this.ter.y(p[0], p[1]) - 0.1 }); }
    const g = this.put('posto', -690, -330 + 20, Math.PI / 2, { y: this.ter.y(-690, -310), c1: C('2a9d8f') }); void g; this.inst.pop(); // highway station kept for a later expansion
  }

  /** Morro da Candeia: homes stepped on the slope between the loops of the road, stairways, football pitch and cable car. */
  private hillside() {
    const r = this.rng, h = HILLS[0], cx = h.x, cz = h.z;
    for (let k = 0; k < 7; k++) {
      const a = -0.9 + k * 0.62, p: V2[] = [];
      for (let q = 48; q < 262; q += 6) {
        const w = a + Math.sin(q / 30 + k) * 0.05;
        p.push([cx + Math.cos(w) * q, cz + Math.sin(w) * q]);
      }
      for (let i = 1; i < p.length; i++) {
        const [x, z] = p[i - 1], [u, v] = p[i];
        this.reserve([(x + u) / 2, (z + v) / 2, 1.5, 3.2, Math.atan2(u - x, v - z)]);
      }
      // Extend the upper alley through the gap by the cable car after
      // marking the original lots, so the seeded houses stay in place.
      if (k === 0) p.unshift([-338, -130], [-331, -132], [-324, -133]);
      this.strips.push({ kind: 'escada', p, w: 2.4 });
    }
    // Descend obliquely to the south touchline, clear of the goal and pitch.
    this.strips.push({ kind: 'escada', w: 2.4, p: [
      [-225, -149], [-214, -150], [-205, -153], [-195, -157], [-185, -161], [-178, -168], [-175, -176], [-175, -183],
    ] });
    this.reserve([-191, -200, 38, 30, 0]); for (const s of [-1, 1]) this.put('trave', PITCH.x + s * PITCH.l, PITCH.z, (s * -Math.PI) / 2, { y: PITCH.y, solid: false }); this.spots.campo = { x: -191, y: 58, z: -200, r: 0 }; this.put('bola', PITCH.x, PITCH.z, 0, { y: PITCH.y, solid: false });
    const st = this.spotNear(-345, -150, 'estacao', 1.5), sb = this.spotNear(-92, -205, 'estacao', 2), ya = Math.atan2(sb[0] - st[0], sb[1] - st[1]); this.spots.bondeTopo = this.door('bondeTopo', this.put('estacao', st[0], st[1], ya, { y: this.ter.y(st[0], st[1]) + 0.6, c1: C('e9c46a') }), 1); this.spots.bondeBase = this.door('bondeBase', this.put('estacao', sb[0], sb[1], ya + Math.PI, { y: this.ter.y(sb[0], sb[1]) + 0.6, c1: C('e9c46a') }), 1);
    const homes = ['mor_a', 'mor_b', 'mor_c', 'mor_d', 'mor_e', 'mor_f'], put = (x: number, z: number, a: number, pad: number) => { const sl = this.ter.slope(x, z); if (sl > 0.98 || this.roadDist(x, z) < 4.3) return false; const n = sl > 0.5 ? r.pick(['mor_a', 'mor_b', 'mor_c']) : r.pick(homes), m = PREFABS[n], s = r.range(0.93, 1.06), b: Obb = [x, z, (m.w * s) / 2, (m.d * s) / 2, a]; if (!this.isFree(b, pad)) return false; let hi = -1e9, lo = 1e9; for (const [p, q] of [[-3, 3], [3, 3], [-3, -3], [3, -3]]) { const y = this.ter.y(...this.local({ x, z, r: a }, p, q)); hi = Math.max(hi, y); lo = Math.min(lo, y); } if (hi - lo > 4.9) return false; const [c1, c2] = this.colours(n); this.put(n, x, z, a, { s, y: Math.min(hi - 0.15, lo + 2.8), c1, c2 }); return true; };
    for (const e of this.net.edges) if (e.name === 'Estrada da Candeia') for (const d of [0, 1]) for (let s = 8; s < e.len - 6; s += 7.6) { const p = this.net.at(e.id * 2 + d, s, e.hw + 5.6 + r.range(0, 1)), t = this.net.dir(e.id * 2 + d, s); if (r.chance(0.86) && this.ter.y(p[0], p[1]) > 14) put(p[0], p[1], Math.atan2(t[1], -t[0]) + r.range(-0.07, 0.07), 0.25); }
    for (let q = 30; q < 285; q += 8.3) for (let a = 0; a < TAU; a += 7.7 / q) { const w = a + r.range(-0.15, 0.15) * (8 / q), x = cx + Math.cos(w) * (q + r.range(-1, 1)), z = cz + Math.sin(w) * (q + r.range(-1, 1)); if (this.ter.y(x, z) < 15 || fbm2(x / 60 + 5, z / 60, 2) < (Math.cos(w) > -0.25 ? 0.2 : 0.44) || r.chance(0.06)) continue; put(x, z, Math.atan2(x - cx, z - cz) + r.range(-0.12, 0.12), r.range(0.3, 0.9)); }
    this.spots.morro = { x: -338, y: this.ter.y(-338, -128), z: -128, r: 0 };
  }

  /** Finish the alleys after placing houses and trees so the existing neighbourhood,
   * rooftops and mission locations keep the same seed. */
  private acessosCandeia() {
    // Wild rocks and roadside barriers are placed outside the lot reservation system.
    const passagens = new Buckets<Obb>(16);
    for (const { kind, p, w } of this.strips) if (kind === 'escada') {
      for (let i = 1; i < p.length; i++) {
        const [x, z] = p[i - 1], dx = p[i][0] - x, dz = p[i][1] - z;
        const trecho: Obb = [x + dx / 2, z + dz / 2, w / 2, hypot(dx, dz) / 2, Math.atan2(dx, dz)];
        passagens.add(trecho[0], trecho[1], trecho);
        this.reserve(trecho); // Keep doorsteps clear of the full route, including both extensions.
      }
    }
    const livre = (o: Inst) => {
      const m = PREFABS[o.n], trunk = m.g === 'flora' && m.h > 2 && !o.n.startsWith('ped_');
      const b: Obb = [o.x, o.z, (trunk ? .55 : m.w / 2) * o.s, (trunk ? .55 : m.d / 2) * o.s, o.r];
      let ok = true;
      passagens.near(o.x, o.z, 7 + hypot(b[2], b[3]), p => { if (obbHit(b, p, .15)) ok = false; });
      return ok;
    };
    this.plants = this.plants.filter(o => Math.abs(o.x + 350) > 280 || Math.abs(o.z + 100) > 280 || livre(o));
    this.inst = this.inst.filter(o => o.n !== 'guardrail' || livre(o));
  }

  // ---- pavements
  furniture(novas = false) {
    const r = this.rng, KEEP = /orelhao|hidrante|banca|cacamba|cavalete|cone/, doors = Object.values(this.spots); // nothing bulky in front of doors and story places
    for (let he = 0; he < this.net.edges.length * 2; he++) {
      if (CIDADE.id === 'saotelmo' && viaNova(this.net.edges[he >> 1].name) !== novas) continue;
      const e = this.net.edges[he >> 1], wk = e.walk[he & 1], y = (p: number[]) => p[2] + (wk ? 0.15 : 0), t0 = this.net.trimStart(he) + 1, t1 = e.len - this.net.trimEnd(he) - 1, yaw = (s: number) => { const t = this.net.dir(he, s); return Math.atan2(t[1], -t[0]); }; if (e.bridge) continue;
      const mid = this.net.at(he, e.len / 2, e.hw + 2), est = novas ? perfilBairro(mid[0], mid[1]) : CIDADE.rua?.(mid[0], mid[1]), old = est ? est.antiga : mid[1] > 245 && mid[0] < 385;
      if (!wk) { // guard rails on the drop side of open roads
        for (let s = Math.max(3, this.net.trimStart(he) + 3); s < e.len - this.net.trimEnd(he) - 3; s += 4) { const p = this.net.at(he, s, e.hw + 0.7), q = this.net.at(he, s, e.hw + 9); if (p[2] - this.ter.y(q[0], q[1]) > 2 && this.roadDist(q[0], q[1]) > 2) this.put('guardrail', p[0], p[1], yaw(s) + Math.PI, { y: p[2] - 0.05, solid: false }); } if (e.cls === 'rod') for (let s = 20 + (he & 1) * 25; s < e.len - 10; s += 50) { const p = this.net.at(he, s, e.hw + 1.7); this.tryPut('poste_s', p[0], p[1], yaw(s), 0, { y: p[2] - 0.1 }); } continue; }
      // lamps: both sides of avenues, alternating on streets, lanterns in the old town
      const gap = e.cls === 'av' ? 28 : 34, off = e.hw + 0.75; for (let s = t0 + 5 + (e.cls === 'av' ? 0 : (he & 1) * 15); s < t1 - 3; s += old ? 21 : gap) { const p = this.net.at(he, s, off); if (novas && !this.isFree([p[0], p[1], 0.25, 0.25, 0])) continue; this.put(old ? 'lanterna' : 'poste_s', p[0], p[1], yaw(s), { y: y(p) }); }
      const item = (n: string, s: number, o: number, turn = 0, opt = {}) => {
        if (s < t0 + 2 || s > t1 - 2) return null;
        // The stone lanes have no parking strip for skips or road works.
        if (novas && e.cls === 'pedra' && o < e.hw) { r.next(); return null; }
        const p = this.net.at(he, s, o);
        if (KEEP.test(n) && doors.some((d) => Math.hypot(d.x - p[0], d.z - p[1]) < 11)) { r.next(); return null; }
        return this.tryPut(n, p[0], p[1], yaw(s) + turn, 0.15, { y: y(p), ...opt });
      };
      const trees = est?.quanto ?? (old ? 0.25 : e.cls === 'av' ? 0.95 : 0.7), kinds = est ? est.arvores : mid[0] > 640 ? ['coq_a', 'coq_c', 'palm_a'] : mid[1] < -300 ? ['arv_f', 'arv_c', 'arv_e', 'arv_e', 'arv_a'] : ['arv_c', 'arv_e', 'arv_e', 'arv_f', 'palm_a', 'arv_a']; if (wk < 8) for (let s = t0 + 12; s < t1 - 6; s += 14) if (r.chance(trees)) { const n = r.pick(kinds), p = this.net.at(he, s, e.hw + 0.95), m = 0.45; if (this.isFree([p[0], p[1], m, m, 0], 0.5)) { if (this.diante(p[0], p[1])) { r.next(); r.next(); continue; } this.put(n, p[0], p[1], r.next() * TAU, { y: y(p), list: this.plants, solid: false, s: r.range(0.72, 0.95) }); this.reserve([p[0], p[1], m, m, 0]); } }
      item('lixeira', t0 + r.range(6, 9), off); if (r.chance(0.5)) item('hidrante', r.range(t0, t1), off); if (r.chance(0.35)) item('orelhao', r.range(t0, t1), off + 0.3, Math.PI); if (r.chance(0.25)) { const s = r.range(t0 + 8, t1 - 8), i = item('banca', s, e.hw + (wk < 3.6 ? 1.1 : 1.4) /* on a narrow pavement it stands at the kerb, so that one gets past behind it */, Math.PI, { c1: r.pick(PAL.hotel2) }); if (i) this.bancas.push({ i, he, s }); } if (r.chance(0.6)) item('banco', r.range(t0, t1), off + 0.2, Math.PI); if (r.chance(0.18) && e.cls !== 'av') { const s = r.range(t0 + 6, t1 - 6); item('cacamba', s, e.hw - 1.05, 0, { y: this.net.at(he, s)[2] }); /* Ground.settle puts its feet on the road */ } if (e.cls === 'av' && r.chance(0.55)) { const q = item('ponto', clamp(e.len * 0.62, t0 + 8, t1 - 8), e.hw + 1.5, Math.PI); if (q) this.spots['ponto' + he] = { x: q.x, y: q.y, z: q.z, r: q.r }; } if (r.chance(0.4)) for (let k = 0; k < 3; k++) item('fradinho', t0 + 1.6 + k * 1.5, e.hw + 0.4); if (!old && r.chance(0.16) && e.cls !== 'av') { const s = r.range(t0 + 10, t1 - 10); for (const k of [0, 1, 2]) item(k === 1 ? 'cavalete' : 'cone', s + k * 1.7, e.hw - 1.4, 0, { y: this.net.at(he, s)[2], c1: C('e76f51') }); }
      // sign posts and signals at the far corner
      const n = this.net.nodes[this.net.target(he)]; if (n.sig) { const s = e.len - this.net.trimEnd(he) + 0.3, p = this.net.at(he, s, e.hw + 0.55), t = this.net.dir(he, s); this.signals.push({ x: p[0], y: y(p), z: p[1], r: Math.atan2(t[0], t[1]), he }); this.reserve([p[0], p[1], 0.3, 0.3, 0]); } else if (n.out.length > 2) { const s = e.len - this.net.trimEnd(he) - 5.2, p = this.net.at(he, s, e.hw + 0.5), t = this.net.dir(he, s); this.tryPut('pare', p[0], p[1], Math.atan2(-t[0], -t[1]), 0, { y: y(p) }); } if (n.out.length > 2 && r.chance(0.5)) { const p = this.net.at(he, t1 - 3, e.hw + 0.6); this.tryPut('rua', p[0], p[1], yaw(t1 - 3), 0, { y: y(p) }); }
      // kerbside parking on two-lane streets
      if (e.cls === 'rua') for (let s = t0 + 9; s < t1 - 9; s += 6.3) if (r.chance(old ? 0.35 : 0.5)) { const p = this.net.at(he, s, e.hw - 1.15), t = this.net.dir(he, s); if (this.isFree([p[0], p[1], 1, 2.4, Math.atan2(t[0], t[1])], 0.2)) this.parked.push({ x: p[0], y: p[2], z: p[1], r: Math.atan2(t[0], t[1]), k: 'rua' }); }
      if (e.cls === 'rua' && (est ? est.rede : !old && mid[0] < 160)) for (let s = t0 + 15; s < t1; s += 36) { const p = this.net.at(he, s, e.hw + 0.6); if ((he & 1) === 0) this.tryPut('rede', p[0], p[1], yaw(s) + Math.PI / 2, 0, { y: y(p) }); }
    }
  }

  // ---- open country
  wild() {
    // Preserve the sample points and density of São Telmo's original 2.6 km square.
    const r = this.rng, step = 9.5; for (let z = -1210; z < 1310; z += step) for (let x = -1260; x < 1260; x += step) {
      const px = x + r.range(-4, 4), pz = z + r.range(-4, 4), d = this.ter.shore(px, pz); if (d < 7) continue; const h = this.ter.y(px, pz), kind = this.ter.kindAt(px, pz); if (h < 1.2 || (kind === 0 && d < 58) || (kind === 2 && pz > 488 && px > -300)) continue; const rd = this.roadDist(px, pz); if (rd < 2.2) continue;
      if (perfilBairro(px, pz) && this.blockAt(px, pz)) continue;
      if (px > 150 && px < 830 && pz > -606 && pz < 490) { if (this.blockAt(px, pz)) continue; } else if (px > -72 && px < 170 && pz > -300 && pz < 490 && this.blockAt(px, pz)) continue; if (pz < -716 && px > -200 && px < 735 && pz > -1000 && !(pz < -915 && r.chance(0.15))) { if (r.chance(0.2) && this.isFree([px, pz, 1, 1, 0], 1)) this.put('capim', px, pz, r.next() * 6, { list: this.plants, solid: false, y: this.ter.y(px, pz), s: r.range(0.8, 1.5) }); continue; }
      const sl = this.ter.slope(px, pz), f = fbm2(px / 115 + 3, pz / 115 + 8, 3), isl = hypot(px - ISLE.x, pz - ISLE.z) < 200, up = h > 78; let p = clamp((f - 0.4) * 4.2, 0.05, 0.9); if (rd < 14) p *= 0.55; if (isl) p = 0.35; if (sl > 0.85) { if (r.chance(0.16)) this.put(r.pick(['ped_a', 'ped_b', 'ped_d']), px, pz, r.next() * 6, { list: this.plants, solid: false, y: this.ter.y(px, pz) - 0.7, s: r.range(0.8, 1.7) }); continue; }
      if (r.chance(p)) { const n = up ? r.weighted([['arauc', 4], ['arv_d', 2], ['arv_a', 1.5], ['arv_e', 1]] as const) : r.weighted([["arv_a", 4], ["arv_b", 1], ["arv_d", 4], ["arv_c", 0.9], ["arv_e", 2.4], ['palm_a', 1.6], ['banana', 1.1], ['coq_b', isl ? 5 : 0.5]] as const); if (this.isFree([px, pz, 1.6, 1.6, 0], 0.8)) { this.put(n, px, pz, r.next() * TAU, { list: this.plants, solid: false, y: this.ter.y(px, pz) - 0.12 - sl * 0.4, s: r.range(0.85, 1.4) }); this.reserve([px, pz, 0.9, 0.9, 0]); } }
      else if (r.chance(0.42)) { const n = r.weighted([['mato_a', 3], ['mato_b', 3], ['flor_a', 0.8], ['flor_b', 0.8], ['ped_c', 0.5], ['ped_a', 0.35], ['capim_b', 3], ['capim', 3]] as const); if (this.isFree([px, pz, 0.8, 0.8, 0], 0.5)) this.put(n, px, pz, r.next() * TAU, { list: this.plants, solid: false, y: this.ter.y(px, pz) - 0.08 - (n.startsWith('ped') ? 0.2 : 0), s: r.range(0.8, 1.5) }); }
    }
    void noise2; void segT; void PLACES;
  }

  // ---- Brazil: added last, so that everything above stays where it was
  /** One food stall for each state, on the free ground nearest to its wished place, facing the street. */
  private feira() { SABORES.forEach((s, k) => { if (!this.sabor(k, s.at)) throw new Error('no room for the stall of ' + s.uf); }); }
  /** The stall of one state (its place in SABORES) on the free ground nearest to `at`. */
  sabor(k: number, at: V2): boolean {
    const s = SABORES[k], L = (x: number, z: number, r: number, a: number, b: number): V2 => [x + a * Math.cos(r) + b * Math.sin(r), z - a * Math.sin(r) + b * Math.cos(r)], doors = Object.entries(this.spots).filter(([k]) => !k.startsWith('ponto')).map(([, s]) => s);
    {
      const n = 'sab_' + s.k; let got: { x: number; z: number; r: number; y: number } | null = null;
      for (let j = 0; j < 3300 && !got; j++) { const i = j % 1100, lax = Math.floor(j / 1100); // first level ground with an open way to the street, then steeper places
        const a = i * 2.39996, q = Math.sqrt(i) * 1.25, x = at[0] + Math.cos(a) * q, z = at[1] + Math.sin(a) * q; if (this.ter.shore(x, z) < 5 || doors.some((d) => hypot(d.x - x, d.z - z) < 6.5) || (x > 424 && x < 516 && z > 154 && z < 236)) continue;
        const l = this.net.nearestLane(x, z); if (!l) continue; const p = this.net.laneAt(l.lane, l.s), r = Math.atan2(p[0] - x, p[2] - z), c = L(x, z, r, 0, 0.95); if (!this.isFree([c[0], c[1], 1.5, 2.15, r], 0.12)) continue;
        const pts = [[-1.3, -1], [1.3, -1], [-1.3, 0.8], [1.3, 0.8], [-1.1, 2.9], [1.1, 2.9]].map(([u, v]) => L(x, z, r, u, v)); if (pts.some((t) => this.roadDist(t[0], t[1]) < 0.12)) continue; const ys = pts.map((t) => this.ground(t[0], t[1])), y = (ys[0] + ys[1] + ys[2] + ys[3]) / 4; if (Math.max(...ys) - Math.min(...ys) > 0.62 + lax * 0.3) continue;
        let ok = true; for (let d = 3.4; d < 15 - lax * 5 && ok; d += 0.8) { const t = L(x, z, r, 0, d); if (this.roadDist(t[0], t[1]) < 0) break; if (!this.isFree([t[0], t[1], 0.4, 0.4, 0], 0) || this.ter.slope(t[0], t[1]) > 0.75) ok = false; } if (ok) got = { x, z, r, y };
      }
      if (!got) return false; const { x, z, r, y } = got; this.put(n, x, z, r, { y, c1: s.c1, c2: s.c2, solid: false }).k = k; const c = L(x, z, r, 0, 0.95); this.reserve([c[0], c[1], 1.5, 2.15, r]); this.sabores.push({ x, y, z, r, n: k }); return true;
    }
  }
  /** Bunting, frevo umbrellas, wish ribbons, sailing rafts, flags and a few animals nobody owns. */
  private festa() {
    const wall = (x: number, z: number) => !this.isFree([x, z, 0.25, 0.25, 0], 0), at = (n: string, x: number, z: number, r: number, o: Parameters<Layout['put']>[4] & { pad?: number; near?: number } = {}) => { const m = PREFABS[n], w = m.w / 2, d = m.d / 2; for (let i = 0; i < 260; i++) { const a = i * 2.39996, q = Math.sqrt(i) * (o.near ?? 0.6), u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (this.isFree([u, v, w, d, r], o.pad ?? 0.15) && this.roadDist(u, v) > Math.min(w, d) && this.ter.slope(u, v) < 0.3) return this.put(n, u, v, r, o); } return null; };
    const old = new Set(['Rua da Matriz', 'Beco das Rendeiras', 'Rua do Sol', 'Rua Direita', 'Rua dos Pescadores', 'Rua Treze de Maio']);
    for (const e of this.net.edges) if (old.has(e.name)) { const h = e.id * 2, W = e.hw + Math.max(...e.walk) + 0.5; for (let s = this.net.trimStart(h) + 7; s < e.len - this.net.trimEnd(h) - 5; s += 11) { const p = this.net.at(h, s, 0), q = this.net.dir(h, s), ax = -q[1], az = q[0]; if (wall(p[0] + ax * (W + 1), p[1] + az * (W + 1)) && wall(p[0] - ax * (W + 1), p[1] - az * (W + 1))) this.put(e.name === 'Rua do Sol' ? 'varal_s' : 'varal_b', p[0], p[1], Math.atan2(-az, ax), { y: p[2] + 6.5 + 0.35 * Math.sin(s), s: (W * 2) / 13, solid: false }); } }
    const ig = this.inst.find((i) => i.n === 'igreja')!, F = (a: number, b: number): V2 => [ig.x + a * Math.cos(ig.r) + b * Math.sin(ig.r), ig.z - a * Math.sin(ig.r) + b * Math.cos(ig.r)]; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const [x, z] = F(s * (4.9 + k * 2.42), 13.6); this.put('fitas', x, z, ig.r, {}); }
    const sq = this.blocks.find((b) => b.zone === 'praca'); if (sq) { at('boi', sq.cx + 13, sq.cz + 12, 0.5, { near: 1 }); at('mastro', sq.cx + 34, sq.cz, -Math.PI / 2, { near: 1 }); } const d = this.spots.delegacia, t = this.spots.terminal; at('mastro', d.x - 9, d.z - 2, 0, { near: 1 }); at('mastro', t.x - 22, t.z + 1, 0, { near: 1 });
    const xs = (z: number) => { let x = 850; while (this.ter.shore(x, z) > 0 && x < 1000) x += 1; return x; }; for (const [z, c] of [[-470, 'f4f1ea'], [-452, 'e8792b'], [-150, 'f3c22c'], [150, 'f4f1ea'], [168, '37a6c8'], [392, 'd94f3d']] as const) at('jangada_v', xs(z) - 9, z, Math.PI / 2 + 0.22 * Math.sin(z), { c1: C(c), near: 0.7 });
    for (const [x, z, r] of [[190, 372, 1.2], [70, 324, 0.4], [612, 470, 2.4], [252, 392, 3.6], [-44, 340, 5], [330, 470, 0.9]] as const) this.dog(x, z, r); for (const [x, z, r] of [[-452, 392, 0.6], [-449, 394, 2.2], [-456, 395, 4], [-505, 386, 1], [-502, 388, 3.4], [-540, 372, 5.2]] as const) at('capivara', x, z, r, { near: 0.9, pad: 0.05, s: 0.92 + 0.12 * Math.abs(Math.sin(x + z)) });
  }
  /** A dog asleep against the wall side of a pavement. */
  dog(x: number, z: number, r: number) { let b: [number, number, number, number] | null = null, bd = 1e9; for (const w of this.net.walks) { if (w.cross >= 0 || w.he < 0) continue; for (const p of w.p) { const q = hypot(p[0] - x, p[1] - z); if (q < bd) { const e = this.net.edges[w.he >> 1], s = clamp(this.along(e.p, p[0], p[1]), 8, e.len - 8), he = w.he, u = he & 1 ? e.len - s : s, a = this.net.at(he, u, e.hw + e.walk[he & 1] - 0.5); if (!this.isFree([a[0], a[1], 0.45, 0.55, 0], 0.02)) continue; bd = q; b = [a[0], a[1], a[2] + 0.15, r]; } } } if (b) this.caes.push({ x: b[0], z: b[1], y: b[2], r: b[3] }); }
  /** Where the dogs of the street have their beds. */
  caes: { x: number; y: number; z: number; r: number }[] = [];
  private along(p: V2[], x: number, z: number) { let s = 0, b = 0, d = 1e9; for (let i = 0; i + 1 < p.length; i++) { const l = hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), t = clamp(((x - p[i][0]) * (p[i + 1][0] - p[i][0]) + (z - p[i][1]) * (p[i + 1][1] - p[i][1])) / (l * l), 0, 1), q = hypot(p[i][0] + (p[i + 1][0] - p[i][0]) * t - x, p[i][1] + (p[i + 1][1] - p[i][1]) * t - z); if (q < d) { d = q; b = s + l * t; } s += l; } return b; }
}

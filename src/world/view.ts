// Puts the generated world on screen: scenery batches, terrain, roads, sea, sky, lamps, signals, signs, grass.
import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, DynamicDrawUsage, ShaderMaterial, type Camera, type Vector4 } from 'three';
import { CIDADE, SIZE, X0, Z0, CELL, N } from './map.ts';
import { faixaExterna, horizonte } from './horizonte.ts';
import { Ground } from './ground.ts';
import { Grass } from './grass.ts';
import { SceneryContacts } from './contacts.ts';
import { PREFABS, type Inst, type Layout } from './layout.ts';
import type { RoadNet } from './roads.ts';
import type { Terrain } from './terrain.ts';
import { Buckets } from '../core/math.ts';
import { GeoPool, StaticBatch } from '../gfx/batch.ts';
import { ChunkBatch, groundBatch, terrainBatch } from '../gfx/chunks.ts';
import type { Geo } from '../gfx/glb.ts';
import { TOM, U, mats } from '../gfx/materials.ts';
import type { Pipeline } from '../gfx/pipeline.ts';
import { biomeMap, heightTexture, lampMap, rgba, type Lamp } from '../gfx/textures.ts';
import { hideSigns, folhaUpa, signAtlas, signMesh } from '../gfx/signs.ts';
import { APARELHO } from '../core/aparelho.ts';
import { seaGrid, type Bacia, type Sea } from './sea.ts';
import { PISCINA } from './casco.ts';

export const LEAFY = new Set(['coq_a', 'coq_b', 'coq_c', 'palm_a', 'palm_b', 'banana', 'arv_a', 'arv_b', 'arv_c', 'arv_d', 'arv_e', 'arv_f', 'arauc', 'arauc_b', 'arauc_j', 'macieira', 'hort_sa', 'hort_sb', 'mangue', 'mato_a', 'mato_b', 'flor_a', 'flor_b', 'capim', 'capim_b', 'restinga', 'vaso', /* other biomes */ 'cer_a', 'cer_b', 'cer_c', 'buriti', 'carnauba', 'caranda', 'acai', 'seca_a', 'seca_b', 'juazeiro', 'caju', 'cipreste', 'platano', 'hort_a', 'hort_b', 'sama', 'mata_a', 'videira', 'ipe_r', 'ipe_a', 'aguape', 'buriti_l', 'jucara_l', 'caju_l', 'salsa_p', 'arv_mg', 'acai_nz', 'sama_nz', 'cer_ga', 'cer_gb', 'cer_gc', 'buri_g', 'soja_q']);
/** Street furniture that gives way when hit by a vehicle. */
export const LOOSE = new Set(['hidrante', 'orelhao', 'lixeira', 'pare', 'rua', 'cone', 'barreira', 'cavalete', 'banco', 'caixa', 'caixa_g', 'barril', 'barraca', 'barraca_j', 'barraca_k', 'guardasol', 'cadeira', 'mesa', 'fradinho', 'cesta', 'pallet', 'bola', 'poste_s', 'lanterna']);
export type Lib = Map<string, Geo>;
const quad = (g: BufferGeometry) => { g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };

export class WorldView {
  private updateNearby?: () => void;
  ground: Ground; solid!: StaticBatch; plants!: StaticBatch; slot!: Int32Array; plantSlot!: Int32Array; plantRef: Inst[] = []; solidRef: Inst[] = []; lamps: Lamp[] = []; bio!: Uint8Array; grass: Grass | null = null; private tlc!: InstancedBufferAttribute; private tl: { he: number; i: number }[] = []; private t = 0; net: RoadNet; ter: Terrain; lay: Layout;
  constructor(net: RoadNet, ter: Terrain, lay: Layout) { this.net = net; this.ter = ter; this.lay = lay; this.ground = new Ground(net, ter, lay); this.ground.settle(lay.inst.filter((i) => i.n === 'cacamba'), 1.25, 0.7); }

  signs: BufferGeometry | null = null;
  signOff(i: Inst, off: boolean) { if (this.signs) hideSigns(this.signs, i, off); }
  /** `small`: half-size sign atlas for weak machines. */
  async build(p: Pipeline, lib: Lib, a2c: boolean, small = false) {
    TOM.forEach((c, i) => U.uTom.value[i].set(...(CIDADE.tons?.[i] ?? c))); /* lakes and rivers have no surf */ if (!CIDADE.costa.length) U.uTom.value[9].z = 1; U.uFolha.value.set(...(CIDADE.folha ?? [1, 1, 1])); (U.uEnc.value as Vector4).set(...(CIDADE.encontro ?? [0, 0, 0, 0]));
    const inv = 1 / SIZE, M = (N + 1) * CELL; (U.uMap.value as Vector4).set(X0, Z0, inv, 3.1); (U.uMapS.value as Vector4).set(X0 - CELL / 2, Z0 - CELL / 2, 1 / M, faixaExterna()); U.uDepth.value = heightTexture(this.ter); this.bio = biomeMap(this.ter, this.lay); U.uBio.value = rgba(this.bio, N + 1); const lm = lampMap(this.ter, this.lay, APARELHO.movel && small ? 512 : 1024); U.uLamp.value = lm.tex; this.lamps = lm.lamps;
    const env = (vs: ShaderMaterial): ShaderMaterial => { const m = new ShaderMaterial({ uniforms: vs.uniforms, vertexShader: vs.vertexShader, fragmentShader: vs.fragmentShader, defines: { ...vs.defines, SHQ: 0, NPL: 0, NSL: 0, PROBE: 1 }, side: vs.side, transparent: vs.transparent, depthWrite: vs.depthWrite }); delete m.defines.ENVMAP; return m; };
    const list: Inst[] = [], green: Inst[] = []; for (const i of [...this.lay.inst, ...this.lay.plants]) (LEAFY.has(i.n) ? green : list).push(i); /* the leaves of a house are a model of their own */ for (const i of [...list]) if (lib.has(i.n + '_f.0')) green.push({ ...i, n: i.n + '_f' }); this.solidRef = list; this.plantRef = green;
    const pool = (names: Set<string>) => { const l: { key: string; g: Geo }[] = []; for (const [key, g] of lib) if (names.has(g.name)) l.push({ key, g }); return new GeoPool(l); };
    const flags = this.lay.spots.amanha ? ['MUSEU'] : [];
    const wm = mats.world(...flags); this.solid = new StaticBatch(pool(new Set(list.map((i) => i.n))), wm, list.length, false); this.slot = this.solid.fill(list); p.add(this.solid, { depth: mats.depth('PLACED', ...flags), env: env(wm) });
    const gm = mats.ground(), gb: ChunkBatch = groundBatch(this.ground.chunks.values(), gm); p.add(gb, { env: env(gm), far: false }); const tm = mats.terrain(), tb = terrainBatch(this.ter, tm); p.add(tb, { depth: mats.depth(), env: env(tm) }); const hz = horizonte(this.ter); if (hz) { const g = new BufferGeometry(), lm = mats.terrain('LONGE'); g.setAttribute('position', new BufferAttribute(hz.pos, 3)); g.setAttribute('normal', new BufferAttribute(hz.nor, 4, true)); g.setIndex(new BufferAttribute(hz.idx, 1)); const m = new Mesh(g, lm); m.frustumCulled = false; p.add(m, { env: env(lm), far: false }); }
    const names = [...new Set(this.net.edges.map((e) => e.name))], at = await signAtlas(names, small ? 0.5 : 1, this.lay.imoveis); U.uAtlas.value = at.tex; const sm = mats.sign(), sg = new Mesh(signMesh(this.lay, at.cells, this.net, names), sm); this.signs = sg.geometry; sg.frustumCulled = false; p.add(sg, { env: env(sm) }); { const f = folhaUpa(this.lay, small ? 0.5 : 1); if (f) { const um = mats.sign({ uAtlas: { value: f.tex } }), ug = new Mesh(f.geo, um); ug.frustumCulled = false; p.add(ug, { env: env(um) }); } }
    const lf = mats.leaf(a2c); this.plants = new StaticBatch(pool(new Set(green.map((i) => i.n))), lf, green.length, true); this.plantSlot = this.plants.fill(green); p.add(this.plants, { depth: mats.depth('PLACED', 'LEAF'), env: env(lf) });
    if (p.q.shq > 0 || p.q.shadow > 0) {
      const detail = p.q.shq === 0 ? 'baixo' : small || p.q.shq === 1 ? 'medio' : 'alto';
      this.grass = new Grass(this.ter, this.ground, list, this.bio, detail, a2c);
      p.add(this.grass);
    }
    const contacts = new SceneryContacts(
      { items: list, slot: this.slot, hidden: this.solid.hidden },
      { items: green, slot: this.plantSlot, hidden: this.plants.hidden }, this.ter, small,
    );
    p.add(contacts.shadow.mesh);
    this.updateNearby = () => {
      contacts.update(p.longe ?? p.cam.position);
      this.grass?.update(p.cam.position);
    };
    const sky = mats.sky(), sk = new Mesh(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), sky);
    sk.frustumCulled = false;
    sk.onBeforeRender = (_r, _s, c: Camera) => {
      // Only the orientation matters. Keep subpixel stars steady far from town.
      U.uIVP.value.copy(c.matrixWorld).setPosition(0, 0, 0).multiply(c.projectionMatrixInverse);
    };
    p.add(sk, { env: env(sky) });
    const bacias: Bacia[] = [];
    for (const i of this.lay.inst) if (i.n === 'navio') {
      bacias.push({ x: i.x, z: i.z, y: i.y + PISCINA.y, r: i.r, hx: PISCINA.hx, hz: PISCINA.hz });
      for (const x of [-7.4, 7.4]) {
        const c = Math.cos(i.r), s = Math.sin(i.r);
        bacias.push({ x: i.x + c*x - 14*s, z: i.z - s*x - 14*c, y: i.y + PISCINA.y + .74,
          r: i.r, hx: 1.23, hz: 1.23, redonda: true });
      }
    }
    const wt = mats.water(), sea = new Mesh(seaGrid(110, 128, 5200, bacias), wt); sea.visible = true; sea.frustumCulled = false; p.add(sea, { env: env(wt) }, 1); this.makeSignals(p); this.makeHalos(p);
  }
  setSea(s: Sea) { U.uWv.value = s.wv; U.uWp.value = s.wp; }

  /** Lit discs on every traffic light, recoloured a few times per second. */
  private makeSignals(p: Pipeline) {
    const pos: number[] = [], sig = this.lay.signals, tl = PREFABS.semaforo.tl!; for (const s of sig) { const c = Math.cos(s.r), q = Math.sin(s.r); for (const l of tl) { pos.push(s.x + l[0] * c + (l[2] - 0.05) * q, s.y + l[1], s.z - l[0] * q + (l[2] - 0.05) * c, 0.14); this.tl.push({ he: s.he, i: l[3] }); } } this.tlp = pos;
    const g = quad(new InstancedBufferGeometry()) as InstancedBufferGeometry; g.setAttribute('iP', new InstancedBufferAttribute(new Float32Array(pos), 4)); this.tlc = new InstancedBufferAttribute(new Float32Array(this.tl.length * 4), 4); this.tlc.setUsage(DynamicDrawUsage); g.setAttribute('iC', this.tlc); g.instanceCount = this.tl.length; const m = new Mesh(g, mats.halo(0, 2.6, 0.03)); m.frustumCulled = false; p.add(m, {}, 3); this.halos.push(m.material as ShaderMaterial);
  }
  private halos: ShaderMaterial[] = []; private haloC: InstancedBufferAttribute | null = null;
  /** Puts out (or relights) the lamp of a post that was knocked down. */
  lampOff(x: number, z: number, off: boolean) { const c = this.haloC; if (!c) return; const a = c.array as Float32Array; this.lamps.forEach((l, i) => { if (Math.hypot(l.x - x, l.z - z) >= 2.6) return; if (off) this.quebradas.add(i); else this.quebradas.delete(i); a[i * 4 + 3] = off || this.semLuz(l.x, l.z) ? 0 : 1.5; }); c.needsUpdate = true; }
  private quebradas = new Set<number>(); /** part of town where the electricity is off: centre and half size */ escuro: { x: number; z: number; hx: number; hz: number } | null = null; private tlp: number[] = [];
  semLuz(x: number, z: number) { const e = this.escuro; return !!e && Math.abs(x - e.x) < e.hx && Math.abs(z - e.z) < e.hz; }
  /** Cuts the electricity of a part of town (null = everything works again): street lamps, signals, windows and signs. */
  corta(e: { x: number; z: number; hx: number; hz: number } | null) { if (e) (U.uApg.value as Vector4).set(e.x, e.z, e.hx, e.hz); U.uApgK.value = e ? 1 : 0; this.t = 0; if (this.escuro === e) return; this.escuro = e; this.net.apagado = e ? (x, z) => this.semLuz(x, z) : null; const c = this.haloC; if (!c) return; const a = c.array as Float32Array; this.lamps.forEach((l, i) => { a[i * 4 + 3] = this.quebradas.has(i) || this.semLuz(l.x, l.z) ? 0 : 1.5; }); c.needsUpdate = true; }
  private makeHalos(p: Pipeline) {
    const n = this.lamps.length, pos = new Float32Array(n * 4), col = new Float32Array(n * 4), lin = (v: number) => Math.pow(v / 255, 2.2); this.lamps.forEach((l, i) => { pos.set([l.x, l.y - 0.1, l.z, /* the lamp itself is behind something: light, but no halo */ l.nua ? 0 : l.y - this.ter.y(l.x, l.z) > 5 ? 0.85 : 0.42], i * 4); col.set([lin((l.c >> 16) & 255), lin((l.c >> 8) & 255), lin(l.c & 255), 1.5], i * 4); });
    const g = quad(new InstancedBufferGeometry()) as InstancedBufferGeometry; g.setAttribute('iP', new InstancedBufferAttribute(pos, 4)); g.setAttribute('iC', (this.haloC = new InstancedBufferAttribute(col, 4))); g.instanceCount = n; const m = new Mesh(g, mats.halo(1, 1)); m.frustumCulled = false; p.add(m, {}, 3); this.halos.push(m.material as ShaderMaterial);
  }
  private grid: Buckets<number> | null = null; private street = /^(poste|poste_s|lanterna)$/;
  /** Picks the street lamp that throws shadows around a point; its weight fades before another one takes over. */
  hero(x: number, y: number, z: number, night: number): { x: number; y: number; z: number; r: number; h: number } | null {
    const W = U.uHL.value as Vector4; W.w = 0; if (night < 0.55) return null; if (!this.grid) { this.grid = new Buckets<number>(24); this.lamps.forEach((l, i) => { if (this.street.test(this.lay.inst[l.src].n)) this.grid!.add(l.x, l.z, i); }); }
    let b = -1, d1 = 1e9, d2 = 1e9, s1 = -1; const alive = this.haloC?.array as Float32Array | undefined, seen: [number, number][] = []; this.grid.near(x, z, 26, (i) => { const l = this.lamps[i]; if (alive && alive[i * 4 + 3] <= 0) return; const d = Math.hypot(l.x - x, l.z - z); if (y > l.y - 0.4 || l.y - y > 14) return; seen.push([d, i]); if (d < d1) { d1 = d; b = i; s1 = l.src; } }); if (b < 0) return null; const L = this.lamps[b]; let twin = false, dt = 1e9; for (const [d, i] of seen) { if (i === b) continue; if (this.lamps[i].src === s1) { twin = true; dt = Math.min(dt, d); } else d2 = Math.min(d2, d); }
    const rr = L.r * 1.5, sm = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); }, w = sm((d2 - d1) / 3.5) * (twin ? sm((dt - d1) / 1.3) : 1) * sm((rr - d1) / 5) * sm((night - 0.55) / 0.3); if (w < 0.01) return null; const h = Math.max(1.5, L.y - this.ter.y(L.x, L.z)), lin = (v: number) => Math.pow(v / 255, 2.2), g = (Math.min(1, 0.35 + h * 0.1) / 2.2) * (U.uMap.value as Vector4).w * night * (twin ? 1.7 : 1), c = U.uHC.value as Vector4; W.set(L.x, L.y, L.z, w); c.set(lin((L.c >> 16) & 255) * g, lin((L.c >> 8) & 255) * g, lin(L.c & 255) * g, rr * rr); U.uHH.value = h * h; return { x: L.x, y: L.y, z: L.z, r: Math.min(rr, 18), h };
  }
  update(time: number, dt: number, pixelAt1m: number) {
    this.updateNearby?.();
    for (const h of this.halos) (h.uniforms.uHalo.value as Vector4).x = pixelAt1m; this.t -= dt; if (this.t > 0) return; this.t = 0.15; const a = this.tlc.array as Float32Array; this.tl.forEach((q, i) => { const o = i * 4, on = this.net.signal(q.he, time) === q.i && !(this.escuro && this.semLuz(this.tlp[o], this.tlp[o + 2])); a[o] = q.i === 2 ? 0.05 : 1; a[o + 1] = q.i === 0 ? 0.05 : q.i === 1 ? 0.55 : 1; a[o + 2] = q.i === 2 ? 0.35 : 0.02; a[o + 3] = on ? 1.6 : 0; }); this.tlc.needsUpdate = true;
  }
}

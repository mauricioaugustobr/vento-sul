import { readFileSync } from 'node:fs';
import { Matrix4 } from 'three';
import { expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { GeoPool, type PoolItem } from '../src/gfx/batch.ts';
import { farois, luzesDeBordo, projetor } from '../src/gfx/farois.ts';
import { Fleet, Look } from '../src/gfx/fleet.ts';
import { Fx } from '../src/gfx/fx.ts';
import { parseGLB, type Geo } from '../src/gfx/glb.ts';
import { Q, U } from '../src/gfx/materials.ts';
import { prepararCabines, prepararParabrisa, varredura } from '../src/gfx/parabrisa.ts';
import { MODEL, SPEC } from '../src/physics/specs.ts';
import { Wheel } from '../src/physics/wheel.ts';

async function malhas(id: string) {
  const b = readFileSync('public/assets/v/' + id + '.glb');
  return parseGLB(Uint8Array.from(b).buffer, true);
}

it('mantém o arco dos limpadores no para-brisa, sem cobrir faróis, janelas laterais ou teto panorâmico', async () => {
  for (const id of Object.keys(SPEC).filter(id => SPEC[id].kind === 'carro')) {
    const modelos = await malhas(id);
    for (const lod of [0, 1]) {
      const g = modelos.find(m => m.lod === lod && (m.name === 'glass' || m.name === 'bodyglass'))!;
      const { pbr, idx, pos } = g, antes = pbr.slice(), key = id + '.' + lod;
      prepararParabrisa(id, g);
      let minX = 255, minY = 255, maxX = 0, maxY = 0, minZ = Infinity, maxZ = -Infinity, lentes = 0, mistos = 0;
      for (let i = 0; i < g.nv; i++) {
        const off = 4*i, tag = pbr[off+3];
        if (antes[off+3] === 255 && tag !== 255) lentes++;
        if (tag !== 64 && tag !== 96) continue;
        minX = Math.min(minX, pbr[off]); maxX = Math.max(maxX, pbr[off]);
        minY = Math.min(minY, pbr[off+1]); maxY = Math.max(maxY, pbr[off+1]);
        minZ = Math.min(minZ, pos[i*3+2]); maxZ = Math.max(maxZ, pos[i*3+2]);
      }
      for (let i = 0; i < idx.length; i += 3) {
        const a = pbr[4*idx[i]+3], b = pbr[4*idx[i+1]+3], c = pbr[4*idx[i+2]+3];
        if (a !== b || b !== c) mistos++;
      }
      expect(lentes + mistos, key).toBe(0);
      expect(maxX - minX, key).toBeGreaterThan(220);
      expect(maxY - minY, key).toBeGreaterThan(220);
      expect(maxZ - minZ, key).toBeLessThan(1.3);
    }
  }
});

it('marca peças inteiras para os espelhos e o descanso das palhetas ao instalar a cabine, inclusive no slot móvel', async () => {
  for (const id of ['sp01', 'sp08', 'sp11', 'sp21', 'br111', 'joaninha', 'circular', 'arraia']) {
    const solid: PoolItem[] = [], clear: PoolItem[] = [];
    for (const g of await malhas(id)) {
      const key = '@' + id + '/' + g.name + '.' + g.lod;
      (g.name.includes('glass') ? clear : solid).push({ key, g });
    }
    prepararCabines(solid, clear);
    const body = solid.find(item => item.g.name === 'body' && item.g.lod === 0)!;
    const before = body.g.pos.slice();
    const offset = solid.slice(0, solid.indexOf(body)).reduce((n, item) => n + item.g.nv, 0);
    const pool = new GeoPool(solid);
    const attr = pool.geometry.getAttribute('_pbr').array;
    const pos = pool.geometry.getAttribute('position').array;
    const idx = pool.geometry.getIndex()!.array;
    let moved = 0;
    for (let i = 0; i < before.length; i++) {
      if (before[i] === pos[3*offset+i]) continue;
      // Only the end of a wiper projected onto a scoop may move in Z.
      expect(i % 3, id).toBe(2);
      expect(attr[4*(offset+Math.floor(i/3))+2], id).toBe(52);
      expect(pos[3*offset+i], id).toBeLessThan(before[i]);
      moved++;
    }
    if (id === 'sp08') expect(moved, id).toBeGreaterThan(0);
    else expect(moved, id).toBe(0);
    let mixed = 0, blades = 0;
    const mirrors = new Set<number>();
    for (let i = 0; i < idx.length; i += 3) {
      const a = attr[4*idx[i]+2], b = attr[4*idx[i+1]+2], c = attr[4*idx[i+2]+2];
      if (a < 51 && b < 51 && c < 51) continue;
      if (a !== b || b !== c) mixed++;
      if (a === 51) mirrors.add(attr[4*idx[i]+3]);
      if (a === 52) blades++;
    }
    expect(mixed, id).toBe(0);
    if (id === 'arraia') {
      expect(blades, id).toBe(0);
      expect(solid.some(item => item.prepare)).toBe(false);
    } else {
      expect(blades, id).toBeGreaterThan(10);
      if (id !== 'circular') expect(mirrors, id).toEqual(new Set([0, 128, 255]));
      for (const item of solid) if (item.prepare) {
        expect(item.g.lod).toBe(0);
        expect(['body','doorL','doorR']).toContain(item.g.name);
      }
    }
    pool.geometry.dispose();
  }
});

it('acompanha a intensidade da chuva sem depender dos quadros e completa o último ciclo ao secar', () => {
  function avanca(fps: number, rain: number) {
    let phase: number | undefined;
    for (let i = 0; i < fps/2; i++) phase = varredura(phase, 1/fps, rain, 20);
    return phase;
  }
  expect(avanca(60, 0)).toBeUndefined();
  expect(avanca(30, .65)).toBeCloseTo(avanca(120, .65)!);
  expect(avanca(60, 1)).toBeGreaterThan(avanca(60, .65)!);
  expect(varredura(.6, .1, 0, 0)).toBeGreaterThan(.6);
  expect(varredura(.99, .1, 0, 0)).toBeUndefined();
});

it('o esterçamento e a deformação de cada pneu seguem os próprios contatos, sem girar a pinça com o disco', async () => {
  const id = 'sp08', geo = new Map<string, Geo>();
  for (const key of ['wheels', id]) for (const g of await malhas(key)) {
    geo.set((key === id ? id + '/' : 'w_') + g.name + '.' + g.lod, g);
  }
  const f = new Fleet(geo, 1), a = new Look(f, id, 0xfaed12, 0, { hero: true });
  const rodas = a.wheels.map(({x,y,z,r,w}, i) => {
    const q = new Wheel({ x,y,z,r,w,load:300,freq:1.5,zeta:.32,up:.15,mu:1,off:0,inertia:1 });
    q.om = i * 8;
    q.touch = i !== 3;
    q.flat = i === 2;
    q.fz = (i + 1) * 300 * 9.81;
    q.steer = [.39,.28,0,0][i];
    return q;
  });
  a.pose(new Matrix4(), { rodas, dirt:.88, wipe:.24, steer:.32, spin:2.8, hubs:null, bars:0, rotor:0 });
  const mat = f.body.mat;
  for (const [i,w] of a.wheels.entries()) {
    expect(mat[w.i*16+3]).toBeCloseTo(-1 - [.022,.043,.18,0][i]);
    expect(mat[w.i*16+11]).toBe(rodas[i].om);
    expect(mat[w.i*16]).toBeCloseTo((w.right ? -1 : 1)*w.w*Math.cos(rodas[i].steer));
    expect(mat[w.pinca*16]).toBeCloseTo(mat[w.i*16]);
  }
  for (const p of a.parts) {
    expect(p.b.mat[p.i*16+3]).toBeCloseTo(1 + .88/3);
    if (p.b === f.glass) expect(p.b.mat[p.i*16+11]).toBeCloseTo(2.24);
    if (p.n === 'body') expect(p.b.mat[p.i*16+11]).toBe(3);
  }
  a.free();
});

it('o farol do jogador mantém a prioridade no preset baixo, abre dois focos no alto e acompanha a moto', () => {
  const f = new Fx(null, .1), pos = { x:0, y:0, z:0 };
  const setup = (id: string, steer = 0) => ({
    id, hero:true, kind:SPEC[id].kind, look:{ projetor:projetor(id) },
    g:{ fx:f, preset:{ q:{ nsl:Q.NSL } } }, v:{ model:MODEL[id], spec:SPEC[id] },
    steer, M:new Matrix4(), dist:5, at(x:number,y:number,z:number,p:typeof pos) { return Object.assign(p,{x,y,z}); },
  } as unknown as Auto);
  const old = Q.NSL;
  const draw = () => f.update(1/60, .01, 0, pos);
  const S = U.uSL.value, D = U.uSLD.value, E = U.uSLC.value;
  try {
    Q.NSL = 1;
    f.begin();
    f.spot(0, 0, .1, 0, 0, 1, 60, .8, 15, 15, 15, 7);
    farois(setup('sp08'), 1);
    draw();
    expect(S[2]).toBeGreaterThan(1);
    expect(Math.abs(S[0])).toBeLessThan(.01);
    expect(S[7]).toBe(0);
    expect(D[3]).toBeLessThan(0);
    expect(E[2]).toBeGreaterThan(E[0]);
    Q.NSL = 4;
    f.begin();
    farois(setup('br001'), 1);
    draw();
    expect(S[0]).toBeGreaterThan(.3);
    expect(S[4]).toBeLessThan(-.3);
    expect(D[0]).toBeGreaterThan(0);
    expect(D[4]).toBeLessThan(0);
    expect(E[2]).toBeLessThan(E[0]);
    f.begin();
    farois(setup('ferrao', .3), 1);
    draw();
    expect(D[0]).toBeGreaterThan(.25);
    expect(S[7]).toBe(0);
    f.begin();
    luzesDeBordo(setup('arraia'));
    luzesDeBordo(setup('traineira'));
    draw();
    expect(S[3]).toBe(0);
  } finally { Q.NSL = old; }
});

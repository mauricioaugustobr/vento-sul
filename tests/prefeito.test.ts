import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { parseGLB } from '../src/gfx/glb.ts';
import atlas from '../src/gfx/atlas.json';
import { leve } from '../tools/leves.ts';
import { B, RigDef } from '../src/actors/rig.ts';
import { Anim } from '../src/actors/motion.ts';

const file = (name: string) => readFileSync(new URL('../public/assets/p/' + name, import.meta.url));
const unpack = (b: Buffer) => parseGLB(Uint8Array.from(b).buffer);

it('preserva a malha do prefeito, a faixa e o rosto animado no computador e no celular', async () => {
  const glb = file('prefeito.glb');
  for (const mobile of [false, true]) {
    const meshes = await unpack(mobile ? leve('p', glb) : glb);
    expect(meshes.map(m => m.lod)).toEqual(mobile ? [1, 2] : [0, 1, 2]);
    const bones = meshes[0].ex.bones;
    expect(bones[B.head]).toBe('head');
    for (const g of meshes) {
      const { idx, joints, weights, uv, pos, pbr } = g;
      const visible = new Set(idx);
      const links = new Set<number>(), layers = new Set<number>();
      let invalid = 0;
      for (const v of visible) {
        const k = v * 4, kind = pbr[k + 2];
        if (v >= g.nv || !Number.isFinite(pos[3*v]+pos[3*v+1]+pos[3*v+2])) invalid++;
        let total = 0;
        for (let i = k; i < k+4; i++) if (weights![i]) {
          total += weights![i];
          if (joints![i] >= bones.length) invalid++;
          if (kind === 43) links.add(joints![i]);
        }
        if (total !== 255) invalid++;
        if (kind >= 43 && kind <= 45) {
          layers.add(kind);
          if (pbr[k+3] !== atlas.layers) invalid++;
          const u = uv![2*v]/65535, t = uv![2*v+1]/65535;
          if (kind === 45 && (u > .33 || t < .67 || t > .99)) invalid++;
          if (kind === 43 && pos[3*v+1] > 1.71 && t > .4) invalid++;
        }
      }
      expect(invalid).toBe(0);
      expect(layers).toEqual(new Set([43,44,45]));
      for (const bone of [B.neck,B.head,B.jaw,B.lipU,B.lipL,B.lipR,B.browL,B.browR]) expect(links.has(bone)).toBe(true);
    }
  }
});

it('move o topete de forma gradual sem arrastar a raiz nem o rosto nos três níveis de detalhe', async () => {
  const meshes = await unpack(file('prefeito.glb'));
  const { bones, parent } = meshes[0].ex;
  expect(bones[B.hair]).toBe('hair');
  expect(parent[B.hair]).toBe(B.head);
  for (const bone of [B.eyeL, B.eyeR, B.lids, B.browL, B.browR, B.jaw, B.lipL, B.lipR, B.lipU]) {
    expect(parent[bone]).not.toBe(B.hair);
  }
  expect(meshes.map(g => g.lod)).toEqual([0, 1, 2]);
  for (const { idx, pos, pbr, joints, weights, lod } of meshes) {
    const partial = new Set<number>();
    let roots = 0, peak = 0, leaks = 0;
    for (const v of new Set(idx)) {
      let hair = 0, head = 0;
      for (let i = v * 4; i < v * 4 + 4; i++) {
        if (joints![i] === B.hair) hair += weights![i];
        if (joints![i] === B.head) head += weights![i];
      }
      const y = pos[v * 3 + 1], z = pos[v * 3 + 2];
      // Allow 0.1 mm for GLB position quantization at the hairline.
      if (pbr[v * 4 + 2] === 47) {
        if (y < 1.6879 || head + hair !== 255) leaks++;
        continue;
      }
      if (hair && (pbr[v * 4 + 2] !== 43 || y < 1.7239 || head + hair !== 255)) leaks++;
      if (pbr[v * 4 + 2] !== 43 || z < .08) continue;
      if (y > 1.71 && y < 1.724 && head === 255) roots++;
      if (hair && head) partial.add(hair);
      peak = Math.max(peak, hair);
    }
    expect(leaks, 'rosto e corpo, nível ' + lod).toBe(0);
    expect(roots, 'raiz, nível ' + lod).toBeGreaterThan(0);
    expect(partial.size, 'gradação, nível ' + lod).toBeGreaterThan(2);
    expect(peak, 'topete, nível ' + lod).toBeGreaterThan(63);
  }
});

it('mantém cada fio do prefeito conectado da raiz à ponta e separado dos vizinhos', async () => {
  const minimum = [320, 100, 30];
  for (const { idx, nv, uv, pbr, lod } of await unpack(file('prefeito.glb'))) {
    // Meshopt reorders vertices. Follow triangle edges, never vertex order or
    // seed alone (two seeds can coincide after 14-bit UV quantization).
    const links = new Map<number, number[]>();
    for (let v = 0; v < nv; v++) if (pbr[v * 4 + 2] === 47) links.set(v, []);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      if (!links.has(a) && !links.has(b) && !links.has(c)) continue;
      if (!links.has(a) || !links.has(b) || !links.has(c)) throw Error('Fio soldado ao corpo, nível ' + lod);
      links.get(a)!.push(b, c);
      links.get(b)!.push(c, a);
      links.get(c)!.push(a, b);
    }
    const seeds = new Set<number>(), visited = new Set<number>();
    let strands = 0, broken = 0;
    for (const first of links.keys()) {
      if (visited.has(first)) continue;
      const seed = uv![first * 2 + 1], pending = [first], rings = new Map<number, number>();
      seeds.add(seed);
      strands++;
      while (pending.length) {
        const v = pending.pop()!;
        if (visited.has(v)) continue;
        visited.add(v);
        const u = uv![v * 2];
        rings.set(u, (rings.get(u) ?? 0) + 1);
        if (uv![v * 2 + 1] !== seed) broken++;
        for (const n of links.get(v)!) if (!visited.has(n)) pending.push(n);
      }
      // Each tube needs its own triangular root and tip. A loose segment
      // cannot borrow either end from another component of the same seed.
      const levels = [...rings.keys()];
      if (Math.min(...levels) > 4 || Math.max(...levels) < 65531 ||
          [...rings.values()].some(count => count !== 3)) broken++;
    }
    expect(broken, 'continuidade dos fios, nível ' + lod).toBe(0);
    expect(strands, 'quantidade de fios, nível ' + lod).toBeGreaterThanOrEqual(minimum[lod]);
    expect(seeds.size, 'variação dos fios, nível ' + lod).toBeGreaterThanOrEqual(.9 * strands);
  }
});

it('reage à caminhada e ao vento, amortece a virada e volta ao repouso', async () => {
  const [g] = await unpack(file('prefeito.glb'));
  const { r, topete: hair } = new Anim(new RigDef('prefeito', g));
  if (!hair) throw Error('Falta a animação do topete');
  expect(new Anim(new RigDef('outro', g)).topete).toBeUndefined();
  const dt = 1 / 60, q = B.hair * 4, m = B.hair * 3;
  const pose = (i: number, speed = 0, turn = 0, look = 0) => {
    r.clear();
    hair.pose(r, dt, i * dt, i * dt, 0, speed, turn, look);
    return r.q[q + 2];
  };
  expect(pose(0)).toBeCloseTo(0, 7);
  const walk = Array.from({ length: 60 }, (_, i) => pose(i, 1.3));
  expect(Math.max(...walk) - Math.min(...walk)).toBeGreaterThan(.02);
  for (const yaw of [0, Math.PI]) {
    hair.wind(16, 0, yaw);
    for (let i = 0; i < 60; i++) pose(i);
    expect(r.q[q + 2] * Math.cos(yaw)).toBeLessThan(-.005);
  }
  pose(60, 2, 6, 1);
  expect(r.q[q + 1]).toBeLessThan(0);
  expect(Math.hypot(...r.q.slice(q, q + 3))).toBeLessThan(.081);
  expect(Math.abs(r.mv[m + 1])).toBeLessThan(.006);
  expect(r.q.slice(B.head * 4, B.head * 4 + 4)).toEqual(new Float32Array([0, 0, 0, 1]));
  hair.wind(0, 0, 0);
  for (let i = 0; i < 90; i++) pose(i);
  expect(Math.hypot(...r.q.slice(q, q + 3), r.mv[m + 1])).toBeLessThan(.00001);
});

it('fecha as pálpebras sobre os dois olhos móveis nas três malhas', async () => {
  const meshes = await unpack(file('prefeito.glb'));
  const [, py, pz] = meshes[0].ex.joints.lids;
  for (const { idx, pos, pbr, joints, weights } of meshes) {
    // Rotate each upper lid around the shared horizontal axis. For a single
    // pivot the dual-quaternion blend reduces to this interpolated angle.
    const closed = Float32Array.from(pos);
    const eyes = new Set<number>();
    for (const v of new Set(idx)) {
      const k = 4*v;
      if (pbr[k+2] === 48) eyes.add(joints![k]);
      for (let b = k; b < k+4; b++) {
        if (joints![b] !== B.lids || !weights![b]) continue;
        const w = weights![b]/255, half = .615/2;
        const rot = 2*Math.atan2(w*Math.sin(half), 1-w+w*Math.cos(half));
        const y = pos[3*v+1]-py, z = pos[3*v+2]-pz;
        closed[3*v+1] = py+y*Math.cos(rot)-z*Math.sin(rot);
        closed[3*v+2] = pz+y*Math.sin(rot)+z*Math.cos(rot);
      }
    }
    expect(eyes).toEqual(new Set([B.eyeL, B.eyeR]));
    for (const side of [-1, 1]) {
      const ray = new Ray(new Vector3(.034*side, py, .3), new Vector3(0,0,-1));
      const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
      for (const surface of [pos, closed]) {
        let closest = -Infinity, material = 0;
        for (let k = 0; k < idx.length; k+=3) {
          const kind = pbr[4*idx[k]+2];
          if (kind !== 43 && kind !== 48) continue;
          a.fromArray(surface, 3*idx[k]);
          b.fromArray(surface, 3*idx[k+1]);
          c.fromArray(surface, 3*idx[k+2]);
          if (ray.intersectTriangle(a,b,c,false,hit) && hit.z > closest) {
            closest = hit.z;
            material = kind;
          }
        }
        expect(material).toBe(surface === pos ? 48 : 43);
      }
    }
  }
});

it('mantém o relevo dos olhos e das bochechas nas três distâncias de câmera', async () => {
  // Sample the actual triangulated surface. Vertices move as the mesh is
  // simplified, so using just the nearest vertex biases the coarser models.
  for (const { idx, pos, pbr } of await unpack(file('prefeito.glb'))) {
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
    const depth = (x: number, y: number) => {
      const ray = new Ray(new Vector3(x, y, .3), new Vector3(0, 0, -1));
      let z = -Infinity;
      for (let k = 0; k < idx.length; k += 3) {
        // The cornea is a separate surface in the opening between the lids.
        const kind = pbr[idx[k]*4+2];
        if (kind !== 43 && kind !== 48) continue;
        a.fromArray(pos, idx[k]*3);
        b.fromArray(pos, idx[k+1]*3);
        c.fromArray(pos, idx[k+2]*3);
        if (ray.intersectTriangle(a, b, c, false, hit)) z = Math.max(z, hit.z);
      }
      expect(Number.isFinite(z)).toBe(true);
      return z * 1000;
    };
    const nose = depth(0, 1.611);
    for (const x of [-.035, .035]) {
      const brow = depth(x, 1.676), eye = depth(x, 1.657), cheek = depth(x, 1.634);
      // Distances in mm from the supplied profile and the corrected model.
      expect(Math.abs((nose - eye) - 45)).toBeLessThan(5);
      expect(Math.abs((brow - eye) - 11)).toBeLessThan(4);
      expect(Math.abs((cheek - eye) - 6)).toBeLessThan(4);
    }
  }
});

it.each([256, 512, 1024])('carrega o retrato e o brasão com máscara na resolução %i', async (s) => {
  const colour = sharp(file('t'+s+'/prefeitoc.webp'));
  const maps = sharp(file('t'+s+'/prefeiton.webp'));
  expect(await colour.metadata()).toMatchObject({width:s, height:s});
  expect(await maps.metadata()).toMatchObject({width:s, height:s*5});
  const data = await maps.greyscale().raw().toBuffer();
  const sample = (layer: number, u: number, v: number) => data[(s*layer + Math.floor(v*s))*s+Math.floor(u*s)];
  // The forehead and ears receive soft skin lighting. Keep hair and iris
  // out of it, preserving the independent mask for blinking.
  expect(sample(1,.5,.21)).toBeGreaterThan(225);
  expect(sample(1,.51,.79)).toBeGreaterThan(225);
  expect(sample(1,.5,.06)).toBeLessThan(20);
  expect(sample(1,.606,.32)).toBeLessThan(20);
  expect(sample(4,.606,.32)).toBeGreaterThan(230);
  expect(sample(2,.36,.79)).toBeLessThan(sample(2,.382,.78)-30);
  const alpha = (u: number, v: number) => sample(3,u,v);
  expect(alpha(.17,.84)).toBeGreaterThan(235);
  expect(alpha(.027,.69)).toBeLessThan(20);
});

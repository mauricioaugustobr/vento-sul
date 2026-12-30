import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { parseGLB } from '../src/gfx/glb.ts';
import atlas from '../src/gfx/atlas.json';
import { leve } from '../tools/leves.ts';
import { B } from '../src/actors/rig.ts';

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

it('mantém o relevo dos olhos e das bochechas nas três distâncias de câmera', async () => {
  // Sample the actual triangulated surface. Vertices move as the mesh is
  // simplified, so using just the nearest vertex biases the coarser models.
  for (const { idx, pos, pbr } of await unpack(file('prefeito.glb'))) {
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
    const depth = (x: number, y: number) => {
      const ray = new Ray(new Vector3(x, y, .3), new Vector3(0, 0, -1));
      let z = -Infinity;
      for (let k = 0; k < idx.length; k += 3) {
        if (pbr[idx[k]*4+2] !== 43) continue;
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
  const alpha = (u: number, v: number) => data[(s*3 + Math.floor(v*s))*s+Math.floor(u*s)];
  expect(alpha(.17,.84)).toBeGreaterThan(235);
  expect(alpha(.027,.69)).toBeLessThan(20);
});

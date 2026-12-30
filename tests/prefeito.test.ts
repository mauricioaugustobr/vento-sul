import { readFileSync } from 'node:fs';
import sharp from 'sharp';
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

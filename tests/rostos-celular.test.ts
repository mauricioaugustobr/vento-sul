import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { APARELHO } from '../src/core/aparelho.ts';
import { Loader } from '../src/core/assets.ts';
import { GeoPool, PLACA, type PoolItem } from '../src/gfx/batch.ts';
import { parseGLB } from '../src/gfx/glb.ts';
import { faz } from '../tools/leves.ts';

const elenco = ['teo', 'nando', 'binho', 'zefa', 'kenji', 'iara', 'valadares', 'brito', 'dico'];
const arquivo = (path: string) => readFileSync(new URL('../public/assets/' + path, import.meta.url));

it.each([
  { modo: 'celular', movel: true, fraco: false, recuperacao: false, teto: 2500, perto: true },
  { modo: 'celular em qualidade baixa', movel: true, fraco: false, recuperacao: false, teto: 1200, perto: true },
  { modo: 'celular com pouca memória', movel: true, fraco: true, recuperacao: false, teto: 1200, perto: false },
  { modo: 'recuperação', movel: true, fraco: false, recuperacao: true, teto: 0, perto: false },
  { modo: 'computador', movel: false, fraco: false, recuperacao: false, teto: 0, perto: true },
])('mantém os rostos corretos nos buffers de renderização em $modo', async ({ movel, fraco, recuperacao, teto, perto }) => {
  const original = { ...APARELHO }, simples = PLACA.simples;
  try {
    Object.assign(APARELHO, { movel, fraco });
    const loader = new Loader(!recuperacao), list: PoolItem[] = [];
    PLACA.simples = movel ? (g, key) => loader.simplifica(g, key, teto) : null;
    for (const id of [...elenco, 'prefeito', 'cop_m']) {
      const path = loader.modeloPessoa(id);
      const completo = !movel || id === 'teo' || id === 'nando' || (perto && elenco.includes(id));
      expect(path).toBe((completo ? 'p/' : 'm/p/') + id + '.glb');
      const b = path.startsWith('m/') ? faz(path.slice(2)) : arquivo(path);
      for (const g of await parseGLB(Uint8Array.from(b).buffer)) list.push({ key: id + '/' + g.name + '.' + g.lod, g });
    }
    // A full GLB alone is insufficient if GeoPool aliases body.0 to body.1.
    const pool = new GeoPool(list, true), idx = pool.geometry.index!.array, pbr = pool.geometry.getAttribute('_pbr').array;
    for (const [i, id] of elenco.entries()) {
      const close = pool.ids.get(id + '/body.0')!, medium = pool.ids.get(id + '/body.1')!;
      expect(close, id).toBeDefined();
      expect(medium, id).toBeDefined();
      expect(close !== medium, id).toBe(perto);
      let skin = false, mouth = false, eyes = false;
      const start = pool.start[close] / 4;
      for (let j = start; j < start + pool.count[close]; j++) {
        const k = idx[j] * 4, kind = pbr[k + 2];
        if (kind === 10 && pbr[k + 3] === 23 + i) skin = true;
        if (kind === 42) mouth = true;
        if (kind === 49) eyes = true;
      }
      expect({ skin, mouth, eyes }, id).toEqual({ skin: true, mouth: perto, eyes: perto });
    }
  } finally {
    Object.assign(APARELHO, original);
    PLACA.simples = simples;
  }
});

it.each([256, 512])('tem todas as folhas do elenco no atlas móvel de %i px', async size => {
  for (let i = 0; i < elenco.length; i++) for (const tipo of ['c', 'n']) {
    const path = 'p/t' + size + '/' + (23 + i) + tipo + '.webp';
    expect(await sharp(arquivo(path)).metadata(), path).toMatchObject({ width: size, height: size * (tipo === 'c' ? 1 : 5) });
  }
});

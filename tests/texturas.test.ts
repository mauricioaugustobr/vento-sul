import { ShaderMaterial, Texture, WebGLRenderTarget } from 'three';
import { expect, it, vi } from 'vitest';
import { liberaMateriais, mats, U } from '../src/gfx/materials.ts';

it('libera painéis e placas da cidade uma só vez, preservando as texturas da sessão', () => {
  const detalhe = new Texture(), atlas = new Texture(), placa = new Texture();
  const rt = new WebGLRenderTarget(8, 8);
  const n = [detalhe, atlas, placa, rt.texture].map(t => vi.spyOn(t, 'dispose'));
  U.uDet.value = detalhe;
  try {
    for (let i = 1; i <= 3; i++) {
      U.uAtlas.value = atlas;
      const normal = mats.sign({ uAtlas: { value: placa } });
      const sonda = new ShaderMaterial({ uniforms: { uAtlas: { value: placa },
        uTela: { value: rt.texture }, uCopiada: { value: detalhe } } });
      const liberou = vi.spyOn(normal, 'dispose');
      liberaMateriais([normal, sonda, normal]);
      expect(liberou).toHaveBeenCalledTimes(1);
      expect(n.map(t => t.mock.calls.length)).toEqual([0, i, i, 0]);
      expect(U.uAtlas.value).toBeNull();
      expect(U.uDet.value).toBe(detalhe);
    }
  } finally {
    U.uDet.value = null;
    detalhe.dispose();
    rt.dispose();
  }
});

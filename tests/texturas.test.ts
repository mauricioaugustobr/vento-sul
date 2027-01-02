import { DataArrayTexture, ShaderMaterial, Texture, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { expect, it, vi } from 'vitest';
import { liberaMateriais, mats, U } from '../src/gfx/materials.ts';
import { peopleTextures } from '../src/gfx/textures.ts';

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

it('preserva os dois rostos HD entre cidades e cai para a folha de 512 sem recarregar o elenco', async () => {
  const base = new DataArrayTexture(null, 512, 512, 33), normal = new DataArrayTexture(null, 512, 512, 33);
  const cor = new DataArrayTexture(null, 1024, 1024, 2), relevo = new DataArrayTexture(null, 1024, 1024, 2);
  U.uTA.value = base; U.uTB.value = normal;
  U.uFaceA.value = cor; U.uFaceB.value = relevo;
  const descartes = [base, normal, cor, relevo].map(t => vi.spyOn(t, 'dispose'));
  const renderer = { capabilities: { maxTextureSize: 8192 }, getContext: vi.fn() } as unknown as WebGLRenderer;
  const progresso = vi.fn();
  try {
    for (let i = 0; i < 3; i++) {
      await peopleTextures(renderer, 512, 4, true, progresso, true);
      const material = mats.crowd(false);
      expect(material.defines.ROSTO_HD).toBe(1);
      expect(material.uniforms.uFaceA.value).toBe(cor);
      expect(material.uniforms.uFaceB.value).toBe(relevo);
      liberaMateriais([material]);
      expect(descartes.map(t => t.mock.calls.length)).toEqual([0, 0, 0, 0]);
      expect(progresso).toHaveBeenLastCalledWith(1);
    }
    renderer.capabilities.maxTextureSize = 4096;
    await peopleTextures(renderer, 512, 4, true, progresso, true);
    const material = mats.crowd(false);
    expect(material.defines.ROSTO_HD).toBeUndefined();
    expect(material.uniforms.uTA.value).toBe(base);
    expect(material.uniforms.uFaceA.value).toBeNull();
    expect(material.uniforms.uFaceB.value).toBeNull();
    expect(descartes.map(t => t.mock.calls.length)).toEqual([0, 0, 1, 1]);
    expect(renderer.getContext).not.toHaveBeenCalled();
    expect(progresso).toHaveBeenLastCalledWith(1);
    liberaMateriais([material]);
  } finally {
    U.uTA.value = U.uTB.value = U.uFaceA.value = U.uFaceB.value = null;
    base.dispose();
    normal.dispose();
  }
});

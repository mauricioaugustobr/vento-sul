import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Mesh, MeshBasicMaterial, type WebGLRenderTarget } from 'three';
import { PRESETS } from '../src/core/settings.ts';
import { Pipeline } from '../src/gfx/pipeline.ts';
import { U } from '../src/gfx/materials.ts';

// Keep Three's real cameras, textures and projection matrices. Intercept
// only the GL boundary to check the draw schedule without a GPU on CI.
vi.mock('three', async (original) => {
  const three = await original<typeof import('three')>();
  class Renderer {
    coordinateSystem = three.WebGLCoordinateSystem;
    info = { reset() {} };
    getContext() {
      return { getExtension: () => null, drawElements() {}, getInternalformatParameter: () => [4, 2] };
    }
    setPixelRatio() {}
    setSize() {}
    setRenderTarget() {}
    clear() {}
    render() {}
  }
  return { ...three, WebGLRenderer: Renderer };
});

function setup(name: keyof typeof PRESETS, desktop = true) {
  const pipe = new Pipeline({} as HTMLCanvasElement, PRESETS[name].q, desktop);
  pipe.resize(960, 540);
  const target = vi.spyOn(pipe.r, 'setRenderTarget');
  return {
    pipe,
    frame() {
      target.mockClear();
      pipe.render(1);
      return target.mock.calls.map(([rt]) => rt as WebGLRenderTarget | null);
    },
  };
}

beforeEach(() => {
  U.uSun.value.set(.3, .8, .5).normalize();
  U.uAtm.value.set(.001, .01, 0, 0);
  U.uCloud.value.set(.2, .1, 1, 0);
});

describe('passagens gráficas', () => {
  it('reserva a névoa submersa para mergulhos, mesmo em um túnel abaixo do nível do mar', () => {
    const { pipe, frame } = setup('baixa');
    pipe.cam.position.y = -3;
    frame();
    expect(U.uDive.value.w).toBe(0);
    pipe.final.uniforms.uG.value.z = 1;
    frame();
    expect(U.uDive.value.w).toBeGreaterThan(0);
    expect(U.uDive.value.z).toBeGreaterThan(U.uDive.value.x);
    pipe.final.uniforms.uG.value.z = 0;
    frame();
    expect(U.uDive.value.w).toBe(0);
  });

  it('atualiza as seis faces em um corte e uma por quadro durante a viagem', () => {
    const { pipe, frame } = setup('alta');
    const faces = () => frame().filter(rt => rt?.texture === U.uEnv.value).length;
    expect(faces()).toBe(6);
    pipe.probePos.x += 2;
    expect(faces()).toBe(1);
    pipe.probePos.z += 80;
    expect(faces()).toBe(6);
    expect(faces()).toBe(1);
    U.uAtm.value.w = 1;
    expect(faces()).toBe(6);
    U.uAtm.value.z = .95;
    expect(faces()).toBe(6);
    expect(faces()).toBe(1);
  });

  it('usa o disco solar visível e retira a dispersão à noite ou de costas para o sol', () => {
    const { pipe, frame } = setup('ultra');
    const disc = pipe.final.uniforms.uDisc;
    U.uSun.value.set(0, .1, -1).normalize();
    frame();
    expect(disc.value.x).toBeCloseTo(.5);
    expect(disc.value.y).toBeGreaterThan(.5);
    expect(disc.value.z).toBeGreaterThan(0);
    U.uAtm.value.w = 1;
    frame();
    expect(disc.value.z).toBe(0);
    U.uAtm.value.w = 0;
    pipe.cam.rotateY(Math.PI);
    frame();
    expect(disc.value.z).toBe(0);
  });

  it('reutiliza a sombra estática ao girar a câmera e exclui os objetos móveis', () => {
    const { pipe, frame } = setup('baixa');
    const car = new Mesh();
    pipe.add(car, { depth: new MeshBasicMaterial() });
    const visible: boolean[] = [];
    vi.spyOn(pipe.r, 'render').mockImplementation((scene) => {
      if (scene === pipe.scene) visible.push(car.visible);
    });
    const shadow = () => frame().filter(rt => rt?.depthTexture === U.uS0.value).length;
    expect(shadow()).toBe(1);
    expect(visible).toEqual([false, true]);
    pipe.cam.rotateY(1.9);
    expect(shadow()).toBe(0);
    pipe.focus.z += 21;
    expect(shadow()).toBe(1);
    U.uSun.value.set(.7, .4, 0).normalize();
    expect(shadow()).toBe(1);
    U.uAtm.value.w = 1;
    pipe.focus.x += 25;
    expect(shadow()).toBe(0);
    expect(U.uSh.value.w).toBe(0);
  });

  it('libera os reflexos e a oclusão ao trocar de perfil e preserva a recuperação leve', () => {
    const { pipe, frame } = setup('alta', false);
    frame();
    expect(pipe.final.defines.PUDDLES).toBe(1);
    expect(pipe.final.uniforms.tD.value).toBeTruthy();
    pipe.quality(PRESETS.media.q);
    frame();
    expect(pipe.final.defines.PUDDLES).toBeUndefined();
    expect(pipe.final.defines.AO).toBeUndefined();
    expect(pipe.final.uniforms.tD.value).toBeNull();
    expect(U.uEnv.value).toBeNull();
    pipe.quality({ ...PRESETS.baixa.q, shadow: 0 });
    expect(frame()).toHaveLength(2); // scene and final colour pass
    expect(U.uS0.value).toBeNull();
    expect(U.uS1.value).toBeNull();
    expect(pipe.final.uniforms.uE.value.y).toBe(0);
    expect(pipe.final.defines.EDGE_AA).toBe(1);
  });
});

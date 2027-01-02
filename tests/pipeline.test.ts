import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Matrix4, Mesh, MeshBasicMaterial, RedFormat, Vector3, type PerspectiveCamera, type WebGLRenderTarget } from 'three';
import { PRESETS } from '../src/core/settings.ts';
import { ajustarMovel, escalaMovel } from '../src/core/qualidadeMovel.ts';
import { Pipeline } from '../src/gfx/pipeline.ts';
import { U } from '../src/gfx/materials.ts';

// Keep Three's real cameras, textures and projection matrices. Intercept
// only the GL boundary to check the draw schedule without a GPU on CI.
vi.mock('three', async (original) => {
  const three = await original<typeof import('three')>();
  class Renderer {
    coordinateSystem = three.WebGLCoordinateSystem;
    info = { reset() {} };
    renderLists = { dispose() {} };
    resetState() {}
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
  it('usa duas resoluções de sombra no celular e só reconstrói a imagem com escala reduzida', () => {
    const { pipe, frame } = setup('alta', false);
    const look = structuredClone(PRESETS.alta);
    ajustarMovel(look, 'alta', 0);
    const k = escalaMovel('alta', 0, 844, 390, 3);
    look.q.scale = k;
    pipe.quality(look.q);
    const size = vi.spyOn(pipe.r, 'setSize');
    pipe.resize(844, 390);
    const full = frame();
    expect(size).toHaveBeenLastCalledWith(1948, 900, false);
    expect(pipe.size.toArray()).toEqual([1948, 900]);
    expect(pipe.samples).toBe(0);
    expect(pipe.final.defines).toMatchObject({ EDGE_AA: 1, AO: 1, PUDDLES: 1, SHARP: 1 });
    expect(U.uSh.value.x).toBeCloseTo(1 / 1536, 8);
    expect(U.uSh.value.y).toBeCloseTo(1 / 1024, 8);
    for (const [depth, width] of [[U.uS0.value, 1536], [U.uS1.value, 1024]] as const) {
      const rt = full.find(t => t?.depthTexture === depth)!;
      expect(rt.width).toBe(width);
      expect(rt.texture.format).toBe(RedFormat);
    }
    expect(full.at(-1)).toBeNull();
    expect(full.at(-2)?.width).not.toBe(1948);

    look.q.scale = k * .7;
    pipe.resize(844, 390, true, k);
    expect(size).toHaveBeenLastCalledWith(Math.round(844 * k * .7 * 1.32), 832, false);
    const reduzida = frame();
    expect(reduzida.at(-1)).toBeNull();
    const rt = reduzida.at(-2)!;
    expect(rt.depthBuffer).toBe(false);
    expect([rt.width, rt.height]).toEqual(pipe.size.toArray());
    const dispose = vi.spyOn(rt, 'dispose');
    const base = escalaMovel('alta', 0, 700, 312, 3);
    look.q.scale = base;
    pipe.resize(700, 312, false, base);
    expect(dispose).toHaveBeenCalledOnce();
    expect(pipe.size.toArray()).toEqual([2019, 900]);
    look.q.scale = base * .85;
    pipe.resize(312, 700, true, base);
    const target = frame().at(-2)!;
    expect(target.width).toBe(765);
    const liberar = vi.spyOn(target, 'dispose');
    pipe.sairDaCidade();
    expect(liberar).toHaveBeenCalledOnce();
  });

  it('continua atualizando reflexos no celular com intervalos e invalida o cubo em cortes de câmera', () => {
    const { pipe, frame } = setup('media', false);
    const look = structuredClone(PRESETS.media);
    ajustarMovel(look, 'media', 0);
    pipe.quality(look.q);
    const faces = () => frame().filter(t => t && t.texture === U.uEnv.value).length;
    expect(faces()).toBe(6);
    expect(faces() + faces()).toBe(1);
    pipe.probePos.x += 25;
    expect(faces()).toBe(6);
    U.uAtm.value.z = .95;
    expect(faces()).toBe(6);
  });

  it('troca somente o MSAA opcional pelo filtro de bordas quando o PC perde fluidez', () => {
    const { pipe } = setup('media');
    const mid = { ...PRESETS.media.q };
    pipe.quality(mid);
    expect(pipe.samples).toBe(4);
    mid.scale *= .78;
    pipe.resize(960, 540, true);
    expect(pipe.samples).toBe(0);
    expect(pipe.final.defines.EDGE_AA).toBe(1);
    mid.scale = PRESETS.media.q.scale;
    pipe.resize(960, 540, true);
    expect(pipe.samples).toBe(0);
    pipe.quality(PRESETS.media.q);
    expect(pipe.samples).toBe(4);
    expect(pipe.final.defines.EDGE_AA).toBeUndefined();
    const high = { ...PRESETS.alta.q };
    pipe.quality(high);
    high.scale *= .78;
    pipe.resize(960, 540, true);
    expect(pipe.samples).toBe(4);
    expect(setup('media', false).pipe.samples).toBe(0);
  });
  it('reserva a cópia do fundo no mergulho ao nadador perto da superfície e exclui os túneis', () => {
    const prev = U.uNadador.value.clone();
    try {
      for (const quality of ['alta', 'media'] as const) {
        const { pipe } = setup(quality);
        U.uNadador.value.set(1, 0, 1, 0);
        pipe.cam.position.set(0, -3, 0);
        pipe.final.uniforms.uG.value.z = 0;
        pipe.render(1, -20);
        expect(U.uDive.value.w).toBe(0);
        expect(U.uRefr.value.w).toBe(0);
        pipe.cam.position.y = -.7;
        pipe.final.uniforms.uG.value.z = 1;
        pipe.render(1, -20);
        expect(U.uDive.value.w).toBeGreaterThan(0);
        expect(U.uRefr.value.w).toBe(quality === 'alta' ? 1 : 0);
        U.uNadador.value.z = 0;
        pipe.render(1, -20);
        expect(U.uRefr.value.w).toBe(0);
        pipe.cam.position.y = 2;
        pipe.final.uniforms.uG.value.z = 0;
        pipe.render(1, -20);
        expect(U.uRefr.value.w).toBe(1);
      }
    } finally {
      U.uNadador.value.copy(prev);
    }
  });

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

  it('limita o custo das nuvens por perfil e desliga o volume no mergulho e na recuperação', () => {
    const { pipe, frame } = setup('alta');
    const clouds = () => frame().filter((rt): rt is WebGLRenderTarget => rt !== null && rt.texture === U.uCloudView.value);
    const first = clouds();
    expect(first).toHaveLength(1);
    expect(pipe.final.defines.CLOUD_SHADOW).toBe(1);
    expect([first[0].width, first[0].height]).toEqual([480,270]);
    pipe.final.uniforms.uG.value.z = 1;
    expect(clouds()).toHaveLength(0);
    pipe.final.uniforms.uG.value.z = 0;
    const field = U.uCumulus.value;
    pipe.quality(PRESETS.ultra.q);
    pipe.resize(3840, 2160);
    const high = clouds()[0];
    expect(high.width).toBe(960);
    expect(U.uCumulus.value).toBe(field);
    const disposed = vi.spyOn(high, 'dispose');
    pipe.quality(PRESETS.media.q);
    expect(disposed).toHaveBeenCalledTimes(1);
    const medium = clouds()[0];
    expect([medium.width, medium.height]).toEqual([416,234]);
    const disposeMedium = vi.spyOn(medium, 'dispose');
    pipe.quality(PRESETS.baixa.q);
    expect(disposeMedium).toHaveBeenCalledTimes(1);
    const low = clouds()[0];
    expect([low.width, low.height]).toEqual([232,130]);
    pipe.resize(390,844);
    const portrait = clouds()[0];
    expect([portrait.width, portrait.height]).toEqual([82,178]);
    expect(U.uCumulus.value).toBe(field);
    pipe.quality({ ...PRESETS.baixa.q, shadow: 0 });
    expect(clouds()).toHaveLength(0);
    expect(U.uCloudView.value).toBeNull();
    expect(pipe.final.defines.CLOUD_SHADOW).toBeUndefined();
    expect(U.uSkyPixel.value.length()).toBe(0);
  });

  it('dispersa os faróis no ar úmido com a mesma direção da pista, sem vazar para o mergulho', () => {
    const { pipe, frame } = setup('alta');
    const u = pipe.final.uniforms, range = U.uSL.value, aim = U.uSLD.value;
    const prev = [range[3], aim[3], U.uRainRate.value];
    try {
      range[3] = 60;
      aim[3] = -.82;
      U.uAtm.value.x = .00036;
      U.uRainRate.value = 0;
      frame();
      expect(u.uMist.value).toBe(0);
      expect(u.uAim.value[3]).toBeCloseTo(-.82);
      U.uAtm.value.x = .0027;
      frame();
      expect(u.uMist.value).toBeGreaterThan(.002);
      expect(u.uBeam.value).toHaveLength(8);
      expect(u.uPower.value.buffer).toBe(U.uSLC.value.buffer);
      range[3] = 0;
      frame();
      expect(u.uMist.value).toBe(0);
      U.uRainRate.value = 1;
      range[3] = 60;
      frame();
      expect(u.uMist.value).toBeGreaterThan(0);
      pipe.final.uniforms.uG.value.z = 1;
      frame();
      expect(u.uMist.value).toBe(0);
      pipe.final.uniforms.uG.value.z = 0;
      pipe.quality(PRESETS.media.q);
      frame();
      expect(u.uMist.value).toBe(0);
    } finally {
      [range[3], aim[3], U.uRainRate.value] = prev;
    }
  });

  it.each(['baixa', 'media', 'alta'] as const)('acompanha o trânsito atrás da cabine em %s sem realimentar a textura', name => {
    const { pipe, frame } = setup(name);
    const main = new MeshBasicMaterial(), tile = new MeshBasicMaterial();
    const pickup = new Mesh(), road = new Mesh(undefined, main), effect = new Mesh();
    pipe.add(pickup, { traffic: true });
    pipe.add(road, { env: tile });
    pipe.add(effect);
    const pose = new Matrix4().makeRotationY(Math.PI / 2).setPosition(2, 1, -15);
    pipe.cam.position.set(2, 2.25, -15);
    let captures = 0;
    vi.spyOn(pipe.r, 'render').mockImplementation((scene, camera) => {
      if (scene !== pipe.scene || (camera as PerspectiveCamera).far !== 280) return;
      captures++;
      expect(U.uRearView.value).toBeNull();
      expect(U.uRearOn.value).toBe(0);
      expect(pickup.visible).toBe(true);
      expect(road.visible).toBe(true);
      expect(effect.visible).toBe(false);
      expect((camera as PerspectiveCamera).near).toBeGreaterThan(2.22);
      expect(camera.getWorldDirection(new Vector3()).x).toBeCloseTo(-1);
    });
    U.uTime.value = 42;
    frame();
    expect(captures).toBe(0);
    pipe.retrovisor(pose, 4.44);
    const current = frame().find(rt => rt && rt.texture === U.uRearView.value)!;
    expect(current.width).toBe(3 * current.height);
    expect(current.width).toBeLessThanOrEqual(336);
    expect(captures).toBe(1);
    expect(U.uCam.value).toEqual(pipe.cam.position);
    expect(road.material).toBe(main);
    expect(effect.visible).toBe(true);
    expect(U.uRearOn.value).toBe(1);
    frame();
    expect(captures).toBe(1);
    U.uTime.value += .12;
    frame();
    expect(captures).toBe(2);
    pipe.retrovisor(null);
    frame();
    expect(captures).toBe(2);
    expect(U.uRearView.value).toBeNull();
    const dispose = vi.spyOn(current, 'dispose');
    pipe.quality({ ...PRESETS.baixa.q, shadow: 0 });
    pipe.retrovisor(pose, 4.44);
    frame();
    expect(dispose).toHaveBeenCalledOnce();
    expect(U.uRearOn.value).toBe(0);
    expect(captures).toBe(2);
  });
});

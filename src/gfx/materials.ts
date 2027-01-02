// Shared uniforms and the material factory. Every material points at the same uniform objects, so one write reaches all shaders.
import { AddEquation, CustomBlending, DoubleSide, FrontSide, Matrix4, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Texture, Vector2, Vector3, Vector4, ZeroFactor, type IUniform, type Material, type ShaderMaterialParameters } from 'three';
import * as G from './glsl.ts';

export const MAXPL = 8, MAXSL = 6;
const v3 = (x = 0, y = 0, z = 0): IUniform<Vector3> => ({ value: new Vector3(x, y, z) }), v4 = (x = 0, y = 0, z = 0, w = 0): IUniform<Vector4> => ({ value: new Vector4(x, y, z, w) }), tex = (): IUniform<Texture | null> => ({ value: null });
export const TOM: [number, number, number][] = [[0.052, 0.088, 0.02], [0.175, 0.215, 0.062], [0.27, 0.235, 0.1], [0.14, 0.085, 0.045], [0.36, 0.235, 0.135], [0.5, 0.4, 0.26], [0.74, 0.62, 0.44], [0.004, 0.03, 0.046], [0.045, 0.29, 0.27], [1, 0, 0], [0.004, 0.03, 0.046], [0.045, 0.29, 0.27], /* rock: how green, how red */ [0, 0, 0]];
const iniciais = () => ({
  // The solar disc keeps its real elevation even when the moon lights the scene.
  uSolar: v3(.4, .8, .3), uRainRate: { value: 0 }, uSkyShift: v4(), uSkyTime: { value: 0 }, uCumulus: tex(),
  uCloudView: tex(), uSkyPixel: v4(), uProbeOrigin: v3(), uLightning: v3(),
  uRearView: tex(), uRearOn: { value: 0 },
  uPainel: v4(), uHull: { value: new Float32Array(16) }, uWash: { value: new Float32Array(16) }, uBoats: { value: 0 }, uDive: v4(), uFundoAgua: tex(), uRefr: v4(), uNadador: v4(), uBracadas: { value: new Float32Array(16) },
  uSun: v3(0.4, 0.8, 0.3), uSunC: v3(3.4, 3.1, 2.6), uZen: v3(0.13, 0.33, 0.8), uHor: v3(0.58, 0.74, 0.92), uGlow: v3(1, 0.9, 0.7), uAmbT: v3(0.4, 0.55, 0.85), uAmbS: v3(0.4, 0.45, 0.5), uAmbB: v3(0.18, 0.17, 0.15), uCam: v3(),
  uAtm: v4(0.0006, 0.01, 0, 0), /** part of town without electricity */ uApg: v4(0, 0, 0, 0), uApgK: { value: 0 } as IUniform<number>, uWind: v4(0.8, 0.6, 1, 0.5), uTime: { value: 0 } as IUniform<number>, uS0: tex(), uS1: tex(), uSM0: { value: new Matrix4() }, uSM1: { value: new Matrix4() }, uSh: v4(1 / 2048, 1 / 2048, 1, 0),
  uLamp: tex(), uHL: v4(), uHC: v4(0, 0, 0, 1), uHH: { value: 1 } as IUniform<number>, uMap: v4(), uMapS: v4(), uDet: tex(), uBio: tex(), uLeaf: tex(), uDepth: tex(), uEnv: tex(), uAtlas: tex(), uBones: tex(), uDent: tex(), uTA: tex(), uTB: tex(), uTC: tex(), uFaceA: tex(), uFaceB: tex(), /** whose head is left out (x, y, z: base of the skull at rest, w: row), for the view from inside a vehicle */ uSemC: v4(0, 0, 0, -1),
  uPL: { value: new Float32Array(MAXPL * 4) }, uPLC: { value: new Float32Array(MAXPL * 3) }, uSL: { value: new Float32Array(MAXSL * 4) }, uSLD: { value: new Float32Array(MAXSL * 4) }, uSLC: { value: new Float32Array(MAXSL * 3) },
  uInP: v4(), uInQ: v4(), uInA: v3(0.7, 0.62, 0.5), uHoP: { value: new Float32Array(8) }, uHoQ: { value: new Float32Array(8) }, /** plane of the mirror in the lift */ uEsp: v4(0, 0, 1, 0), uFlash: v4(), uC1: v3(1, 1, 1), uC2: v3(1, 1, 1), uState: { value: 0 }, uWv: { value: new Float32Array(24) }, uWp: { value: new Float32Array(24) }, uSeaAmp: { value: 0.6 }, uCloud: v4(0.35, 0.6, 1, 0), uMoon: v3(0, 1, 0), uIVP: { value: new Matrix4() }, uGr: v4(0.9, 60, 0.7, 1), uHalo: v4(0.001, 1, 1, 0), uAdd: { value: 0 }, uSee: v4(), /** colours of the land being played: grass dark, light, dry; earth dark, light; sand dark, light; water deep, shallow; (muddiness of the water, share of the distant land covered by forest); water beyond the meeting line deep, shallow */ uTom: { value: TOM.map((c) => new Vector3(...c)) } as IUniform<Vector3[]>, /** line where two waters meet: a point and the direction of the second one */ uEnc: v4(), /** tint of the leaves */ uFolha: v3(1, 1, 1),
});
export const U = iniciais();
/** Shader uniform containers are also used by the vehicle and character
 * renderers. Keep their identity, but never reuse the previous city's values. */
const daSessao = new Set(['uDet','uLeaf','uTA','uTB','uTC','uFaceA','uFaceB','uCumulus']);
export function liberaMateriais(materiais: Iterable<Material> = []) {
  // Several materials bind a private canvas under the same uAtlas name as the
  // street signs. Track texture identity, including overrides on probe passes.
  const texturas = new Set<Texture>(), guardar = (t: unknown) => {
    if (t instanceof Texture && !t.isRenderTargetTexture) texturas.add(t);
  };
  for (const m of new Set<Material>([...lit, ...materiais])) {
    const uniforms = (m as ShaderMaterial).uniforms;
    if (uniforms) for (const u of Object.values(uniforms)) guardar(u.value);
    m.dispose();
  }
  lit.clear();
  for (const [nome, u] of Object.entries(iniciais())) {
    if (daSessao.has(nome)) continue;
    const anterior = U[nome as keyof typeof U];
    guardar(anterior.value);
    anterior.value = u.value;
  }
  // The character layers, custom shirt prints and detail maps survive a trip,
  // including when a local sampler also happened to reference one of them.
  for (const nome of daSessao) {
    const t = U[nome as keyof typeof U].value;
    if (t instanceof Texture) texturas.delete(t);
  }
  for (const t of texturas) t.dispose();
}
/** Quality-dependent defines, shared by all lit materials. */
export const Q = { SHQ: 2, NPL: 6, NSL: 4, env: true, cached: false };
const lit = new Set<ShaderMaterial>();
function defs(m: ShaderMaterial, own: string[]) { m.defines = { SHQ: Q.SHQ, NPL: Q.NPL, NSL: Q.NSL }; if (Q.env) m.defines.ENVMAP = 1; if (Q.cached) m.defines.CACHED_SHADE = 1; for (const d of own) m.defines[d] = 1; }
export function applyQuality() { for (const m of lit) { defs(m, m.userData.own as string[]); m.needsUpdate = true; } }

export function make(vs: string, fs: string, own: string[] = [], o: ShaderMaterialParameters = {}, extra: Record<string, IUniform> = {}): ShaderMaterial {
  const m = new ShaderMaterial({ uniforms: { ...U, ...extra } as unknown as Record<string, IUniform>, vertexShader: vs, fragmentShader: fs, side: FrontSide, ...o }); m.userData.own = own; m.toneMapped = false; defs(m, own); lit.add(m); m.addEventListener('dispose', () => lit.delete(m)); return m;
}
const premul = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } as ShaderMaterialParameters;

export const mats = {
  world: (...flags: string[]) => make(G.OBJ_VERT, G.OBJ_FRAG, ['BUILD', 'PROP', 'CLOTHW', ...flags]), /** rooms: never cut by their own doorways */ casa: () => make(G.OBJ_VERT, G.OBJ_FRAG, ['BUILD', 'PROP', 'CASA']),
  dyn: () => make(G.OBJ_VERT, G.OBJ_FRAG, ['CAR', 'PROP', 'DENT']), /** furniture: nothing moves in the wind and nothing is car paint */ movel: () => make(G.OBJ_VERT, G.OBJ_FRAG, ['PROP']),
  glass: () => make(G.OBJ_VERT, G.OBJ_FRAG, ['CAR', 'GLASS', 'DENT'], { transparent: true, depthWrite: false, side: DoubleSide }),
  crowd: (a2c: boolean) => make(G.OBJ_VERT, G.OBJ_FRAG, U.uFaceA.value && U.uFaceB.value ? ['SKIN', 'ROSTO_HD'] : ['SKIN'], { side: DoubleSide, alphaToCoverage: a2c }),
  plain: (extra: Record<string, IUniform> = {}) => make(G.OBJ_VERT, G.OBJ_FRAG, ['PROP', 'CLOTHW'], {}, extra),
  leaf: (a2c: boolean) => make(G.LEAF_VERT, G.LEAF_FRAG, [], { side: DoubleSide, alphaToCoverage: a2c }),
  grass: (a2c: boolean) => make(G.GRASS_VERT, G.GRASS_FRAG, [], { side: DoubleSide, alphaToCoverage: a2c }),
  terrain: (...own: string[]) => make(G.TERRAIN_VERT, G.TERRAIN_FRAG, own), ground: () => make(G.GROUND_VERT, G.GROUND_FRAG),
  // Premultiplied colour. On the shore, uncovered samples keep their
  // own colour. Alpha below one still marks water for the reflections.
  water: () => make(G.WATER_VERT, G.WATER_FRAG, [], {
    transparent: true, depthWrite: true, side: DoubleSide, forceSinglePass: true,
    blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: ZeroFactor, blendDstAlpha: OneMinusSrcAlphaFactor,
  }),
  sky: () => make(G.SKY_VERT, G.SKY_FRAG, [], { depthWrite: false }), sign: (extra: Record<string, IUniform> = {}) => make(G.SIGN_VERT, G.SIGN_FRAG, [], {}, extra), /** billboards and screens */ tela: (extra: Record<string, IUniform> = {}) => make(G.SIGN_VERT, G.TELA_FRAG, [], {}, extra),
  smoke: () => make(G.SPR_VERT, G.SPR_FRAG, [], premul, { uAdd: { value: 0 } }), spark: () => make(G.SPR_VERT, G.SPR_FRAG, [], premul, { uAdd: { value: 1 } }), halo: (night: number, gain: number, pull = 0.6) => make(G.HALO_VERT, G.HALO_FRAG, [], premul, { uHalo: { value: new Vector4(0.001, gain, night, pull) } }),
  depth: (...own: string[]) => make(G.DEPTH_VERT, G.DEPTH_FRAG, own, { side: own.includes('LEAF') || own.includes('SKIN') ? DoubleSide : FrontSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2 }),
};
export const fsMat = (fs: string, uniforms: Record<string, IUniform>, defines: Record<string, number> = {}) => new ShaderMaterial({ vertexShader: G.FS_VERT, fragmentShader: fs, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
export { Vector2 };

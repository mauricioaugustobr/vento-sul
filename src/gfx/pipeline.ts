// Frame graph: near and far shadow maps, reflection probe, HDR scene, bloom and the final film pass.
import { BufferAttribute, BufferGeometry, Camera, CubeCamera, DepthTexture, HalfFloatType, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Matrix4, Mesh, NearestFilter, OrthographicCamera, PerspectiveCamera, RedFormat, RGBAFormat, Scene, UnsignedByteType, UnsignedIntType, Vector2, Vector3, Vector4, WebGLCubeRenderTarget, WebGLRenderer, WebGLRenderTarget, type Material, type ShaderMaterial } from 'three';
import { AMPLIAR_FRAG, AO_BLUR, AO_FRAG, CLOUD_FRAG, DOWN_FRAG, FINAL_FRAG, FUNDO_AGUA, SKY_VERT, UP_FRAG } from './glsl.ts';
import { BatchBase, LOD, LOTE, PASS, PLACA, STATS, StaticBatch, juntaIguais } from './batch.ts';
import { Q, U, applyQuality, fsMat, liberaMateriais } from './materials.ts';
import { reflexoNadador, refracao } from './mar.ts';
import { volumeNuvens } from './nuvens.ts';
import { sceneSamples } from './samples.ts';

/** Meshes carry their substitutes for the special passes in userData. */
export interface Passes { depth?: Material; env?: Material; far?: boolean; traffic?: boolean }
export interface Quality { scale: number; shadow: number; farShadow?: number; shq: 0 | 1 | 2; env: boolean; msaa: number; npl: number; nsl: number; bloom: number; sharp: boolean; /** samples of the ambient occlusion pass, 0 = off */ ao: number }
const BIAS = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export class Pipeline {
  /** Where detail is measured from when the picture is taken with a long lens from far away. */ longe: { x: number; y: number; z: number } | null = null;
  r: WebGLRenderer; scene = new Scene(); cam = new PerspectiveCamera(60, 1.6, 0.3, 7000); q: Quality; size = new Vector2(1, 1);
  private items: { m: Mesh; main: Material; p: Passes }[] = []; private sh: { rt: WebGLRenderTarget; cam: OrthographicCamera; half: number; res: number }[] = []; private hdr!: WebGLRenderTarget; private down: WebGLRenderTarget[] = []; private up: WebGLRenderTarget[] = [];
  private fs: Mesh; private fsScene = new Scene(); private fsCam = new Camera(); private mDown = fsMat(DOWN_FRAG, { tA: { value: null }, uP: { value: new Vector4() } }); private mUp = fsMat(UP_FRAG, { tA: { value: null }, tB: { value: null }, uP: { value: new Vector4() } });
  final = fsMat(FINAL_FRAG, { tA: { value: null }, tB: { value: null }, uE: { value: new Vector4(1, 0.05, 0.22, 1.015) }, uG: { value: new Vector4(1.025, 0.010, 0, 0) }, uTint: { value: new Vector3(1, 1, 1) }, uTime: U.uTime, uRes: { value: new Vector2() }, tD: { value: null }, tO: { value: null }, uNF: { value: new Vector2(0.3, 7000) }, uUp: { value: new Vector3() }, uTan: { value: new Vector2() }, uDisc: { value: new Vector3() }, uScatter: U.uGlow, uEye: { value: this.cam.matrixWorld }, uDet: U.uDet });
  private mAO = fsMat(AO_FRAG, { tD: { value: null }, uP: { value: new Vector4() }, uQ: { value: new Vector4(0.3, 7000, 1.15, 2.1) } }, { NS: 12 }); private mBlur = fsMat(AO_BLUR, { tA: { value: null }, uP: { value: new Vector4() } }); private ao: WebGLRenderTarget[] = []; /** Street lamp whose shadows are drawn at night, its reach and height. */ lamp: { x: number; y: number; z: number; r: number; h: number } | null = null; private lampCam = new PerspectiveCamera(120, 1, 0.5, 30);
  private cube: WebGLCubeRenderTarget | null = null; private probe: CubeCamera | null = null; private face = 0; private frame = 0; private farPos = new Vector3(1e9, 0, 0); private farSun = new Vector3(); private w = 0; private h = 0; /** Point the shadows gather around. */ focus = new Vector3(); probePos = new Vector3();

  private ampliacao?: WebGLRenderTarget;
  private ampliar = fsMat(AMPLIAR_FRAG, { tImage: { value: null }, uStep: { value: new Vector2() } });
  private fundo?: WebGLRenderTarget;
  private cloudView?: WebGLRenderTarget;
  private cloudLight = fsMat(CLOUD_FRAG, U);
  private copiarFundo = fsMat(FUNDO_AGUA, { tA: { value: null }, tD: { value: null }, uNF: { value: new Vector2() } });
  private probeLight = new Vector3();
  private probeNight = -1;
  private probeWet = -1;
  private rearTarget?: WebGLRenderTarget;
  private rearCamera = new PerspectiveCamera(2 * Math.atan(.25) * 180 / Math.PI, 3, 2.5, 280);
  private rearBody: Matrix4 | null = null;
  private rearTime = -Infinity;
  private rearLength = 0;
  private supported: number[] = [];
  private desktop: boolean;
  private extraMSAA = false;
  private baseScale = 1;
  get samples() { return this.hdr?.samples ?? 0; }
  samplesAt(w: number, h: number) {
    // Use the preset's initial resolution, so reducing the dynamic scale to
    // recover frame rate never accidentally switches on more expensive AA.
    return sceneSamples(this.supported, this.q.msaa, this.extraMSAA, Math.round(w * this.baseScale) * Math.round(h * this.baseScale));
  }
  constructor(canvas: HTMLCanvasElement, q: Quality, desktop = false, renderer?: WebGLRenderer) {
    this.cloudLight.vertexShader = SKY_VERT;
    // Views of the first two real headlights, updated by the same lighting
    // queue as the road. No allocation or extra light pass per frame.
    Object.assign(this.final.uniforms, {
      uMist: { value: 0 }, uHL: U.uHL, uHC: U.uHC, uHH: U.uHH, uS0: U.uS0, uSM0: U.uSM0,
      uBeam: { value: U.uSL.value.subarray(0, 8) },
      uAim: { value: U.uSLD.value.subarray(0, 8) },
      uPower: { value: U.uSLC.value.subarray(0, 6) },
    });
    this.r = renderer ?? new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' }); this.r.outputColorSpace = LinearSRGBColorSpace; this.r.autoClear = false; this.r.sortObjects = false; this.r.info.autoReset = false; PLACA.gl = this.r.getContext() as WebGL2RenderingContext; PLACA.mexeu = () => this.r.resetState(); if (!renderer) juntaIguais(PLACA.gl); this.scene.matrixWorldAutoUpdate = true;
    this.desktop = desktop;
    const gl = PLACA.gl;
    const counts = (format: number): Int32Array => gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES) ?? new Int32Array();
    const depth = counts(gl.DEPTH_COMPONENT24);
    this.supported = Array.from(counts(gl.RGBA16F)).filter(n => depth.includes(n));
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.fs = new Mesh(g, this.mDown); this.fs.frustumCulled = false; this.fsScene.add(this.fs); this.q = q; this.quality(q);
  }
  add(m: Mesh, p: Passes = {}, order = 0) { m.frustumCulled = m.frustumCulled && !(m as { isBatchedMesh?: boolean }).isBatchedMesh; m.renderOrder = order; this.items.push({ m, main: m.material as Material, p }); this.scene.add(m); }
  remove(m: Mesh) { this.items = this.items.filter((i) => i.m !== m); this.scene.remove(m); }

  /** Release only the retiring region. The canvas, its WebGL context and the
   * already installed multi-draw hooks stay alive for the whole session. */
  sairDaCidade() {
    this.releaseRear();
    this.r.setRenderTarget(null);
    const materiais = new Set<Material>([this.mDown, this.mUp, this.mAO, this.mBlur, this.final, this.ampliar, this.copiarFundo, this.cloudLight]);
    const geometrias = new Set<BufferGeometry>([this.fs.geometry]);
    for (const { m, main, p } of this.items) {
      geometrias.add(m.geometry);
      if (m instanceof BatchBase) m.liberaTexturas();
      materiais.add(main);
      if (p.depth) materiais.add(p.depth);
      if (p.env) materiais.add(p.env);
    }
    liberaMateriais(materiais);
    for (const g of geometrias) g.dispose();
    for (const rt of [...this.down, ...this.up, ...this.ao, this.hdr, this.fundo, this.cube, this.cloudView, this.ampliacao]) rt?.dispose();
    for (const s of this.sh) s.rt.dispose();
    this.items.length = 0;
    this.scene.clear();
    this.fsScene.clear();
    LOTE.n = null;
    LOD.detail = 0;
    PASS.id = 0;
    PLACA.mexeu = () => {};
    this.r.renderLists.dispose();
    this.r.resetState();
  }

  quality(q: Quality) {
    this.releaseRear();
    this.baseScale = q.scale;
    this.extraMSAA = this.desktop;
    this.q = q;
    Q.SHQ = q.shq; Q.NPL = q.npl; Q.NSL = q.nsl; Q.env = q.env;
    Q.cached = q.shq === 0 && q.shadow > 0;
    if (q.shq > 0 || Q.cached) U.uCumulus.value ??= volumeNuvens();
    applyQuality();
    for (const s of this.sh) s.rt.dispose();
    this.sh = [];
    // One small, reusable sun map on Low. No depth targets at all if a
    // memory-constrained device is restarting in recovery mode.
    const spans = q.shq > 0 ? [46, 230] : Q.cached ? [56] : [];
    for (const half of spans) {
      // Only the depth is sampled. Allocate a single colour channel on a phone.
      const res = this.sh.length ? q.farShadow || q.shadow : q.shadow;
      const rt = new WebGLRenderTarget(res, res, {
        format: this.desktop ? RGBAFormat : RedFormat, type: UnsignedByteType, minFilter: NearestFilter, magFilter: NearestFilter, generateMipmaps: false,
      });
      const d = new DepthTexture(res, res, UnsignedIntType);
      d.compareFunction = LessEqualCompare;
      d.minFilter = d.magFilter = LinearFilter;
      rt.depthTexture = d;
      const cam = new OrthographicCamera(-half, half, half, -half, 1, 900);
      this.sh.push({ rt, cam, half, res });
    }
    U.uS0.value = this.sh[0]?.rt.depthTexture ?? null;
    U.uS1.value = this.sh[1]?.rt.depthTexture ?? null;
    const texel = 1 / Math.max(q.shadow, 1);
    U.uSh.value.set(texel, this.sh[1] ? 1 / this.sh[1].res : texel, 1, 0);
    this.farPos.x = 1e9;
    this.cube?.dispose();
    this.cube = null;
    this.probe = null;
    this.frame = this.face = 0;
    U.uEnv.value = null;
    if (q.env) { this.cube = new WebGLCubeRenderTarget(128, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter }); this.probe = new CubeCamera(0.5, 3000, this.cube); this.probe.coordinateSystem = this.r.coordinateSystem; this.probe.updateCoordinateSystem(); U.uEnv.value = this.cube.texture; }
    if (this.w) this.resize(this.w, this.h, true);
  }
  resize(w: number, h: number, force = false, baseScale = this.baseScale) {
    if (!force && w === this.w && h === this.h && this.baseScale === baseScale) return;
    this.baseScale = baseScale;
    // A sustained frame-rate drop already cost us resolution. Use the
    // edge pass for optional desktop AA until the next quality selection.
    // Re-enabling coverage at every recovery would oscillate on some GPUs.
    if (this.q.scale < this.baseScale) this.extraMSAA = false;
    this.w = w; this.h = h;
    const s = this.q.scale, W = Math.max(2, Math.round(w * s)), H = Math.max(2, Math.round(h * s));
    // Reconstruct after glare, fog and ambient occlusion. No extra pass at
    // full resolution, on desktop, or in low-memory recovery mode.
    const ampliar = !this.desktop && this.q.sharp && s < baseScale * .96;
    const carga = !this.desktop && s < baseScale * .9;
    LOD.detail = carga ? Math.min(.7, baseScale / s - 1) : 0;
    const saida = Math.max(1, ampliar ? Math.min(baseScale, s * 1.32) : s);
    this.r.setPixelRatio(1);
    this.r.setSize(Math.round(w * saida), Math.round(h * saida), false);
    this.size.set(W, H); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    this.ampliacao?.dispose();
    this.ampliacao = ampliar ? new WebGLRenderTarget(W, H, {
      type: UnsignedByteType, depthBuffer: false, generateMipmaps: false,
      minFilter: LinearFilter, magFilter: LinearFilter,
    }) : undefined;
    this.ampliar.uniforms.tImage.value = this.ampliacao?.texture ?? null;
    this.ampliar.uniforms.uStep.value.set(1 / W, 1 / H);
    this.hdr?.dispose();
    this.cloudView?.dispose();
    this.cloudView = undefined;
    U.uCloudView.value = null;
    U.uSkyPixel.value.set(0, 0, 0, 0);
    if (this.q.shq > 0 || this.q.shadow > 0) {
      // Reduce the number of rays first. Near the horizon, too few samples
      // along each ray would turn even a thick cloud into horizontal bands.
      const low = this.q.shq === 0, mid = this.q.shq === 1, ultra = this.q.ao >= 16;
      const limit = low ? 232 : mid ? 416 : ultra ? 960 : 704;
      const k = Math.min(carga ? .31 : low ? .34 : mid ? .4 : .5, limit / Math.max(W, H));
      this.cloudLight.defines.SKY_SAMPLES = low ? 12 : mid ? 16 : ultra ? 28 : 21;
      this.cloudLight.needsUpdate = true;
      const x = Math.max(1, Math.round(W * k)), y = Math.max(1, Math.round(H * k));
      this.cloudView = new WebGLRenderTarget(x, y, {
        type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter,
        depthBuffer: false, generateMipmaps: false,
      });
      U.uCloudView.value = this.cloudView.texture;
      U.uSkyPixel.value.set(1 / W, 1 / H, .5 / x, .5 / y);
    }
    this.fundo?.dispose();
    this.fundo = undefined;
    U.uFundoAgua.value = null;
    U.uRefr.value.set(0, 0, 0, 0);
    for (const t of [...this.down, ...this.up, ...this.ao]) t.dispose();
    this.down = []; this.up = []; this.ao = [];
    this.hdr = new WebGLRenderTarget(W, H, {
      type: HalfFloatType, samples: this.samplesAt(w, h), minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false,
    });
    if (this.q.ao > 0 || this.q.shadow > 0) {
      const d = new DepthTexture(W, H, UnsignedIntType);
      d.minFilter = d.magFilter = NearestFilter; this.hdr.depthTexture = d;
    }
    if (this.q.ao > 0) {
      // Contact shadows are depth-aware on reconstruction. Reduce their
      // cost before taking fine detail away from the material pass.
      const divisor = carga ? 3 : 2;
      for (let i = 0; i < 2; i++) {
        this.ao.push(new WebGLRenderTarget(Math.max(1, Math.floor(W / divisor)), Math.max(1, Math.floor(H / divisor)), {
          type: HalfFloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter,
          depthBuffer: false, generateMipmaps: false,
        }));
      }
      if (this.mAO.defines.NS !== this.q.ao) {
        this.mAO.defines.NS = this.q.ao;
        this.mAO.needsUpdate = true;
      }
      this.final.defines.AO = 1;
    } else {
      delete this.final.defines.AO;
      this.final.uniforms.tD.value = this.final.uniforms.tO.value = null;
    }
    if (this.q.bloom > 0) {
      const divisor = carga ? 3 : 2;
      let a = Math.floor(W / divisor), b = Math.floor(H / divisor);
      const o = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, generateMipmaps: false } as const;
      for (let i = 0; i < 6 && a > 6 && b > 6; i++) {
        this.down.push(new WebGLRenderTarget(a, b, o));
        a >>= 1; b >>= 1;
      }
      // Upsampling starts one level above the last downsample.
      for (const level of this.down.slice(0, -1)) this.up.push(new WebGLRenderTarget(level.width, level.height, o));
    }
    (this.final.uniforms.uRes.value as Vector2).set(W, H);
    const flags = this.final.defines;
    if (this.q.env && this.ao.length) flags.PUDDLES = 1; else delete flags.PUDDLES;
    if (this.q.sharp) flags.SHARP = 1; else delete flags.SHARP;
    if (!this.hdr.samples) flags.EDGE_AA = 1; else delete flags.EDGE_AA;
    this.final.needsUpdate = true;
    this.mAO.uniforms.tColour = { value: this.ao.length ? this.hdr.texture : null };
    this.final.uniforms.uCloudView = U.uCloudView;
    if (this.cloudView) flags.CLOUD_SHADOW = 1; else delete flags.CLOUD_SHADOW;
  }

  /** Near shadow map seen from a street lamp that looks straight down. */
  private lampShadow() {
    const l = this.lamp!, c = this.lampCam; c.fov = Math.min(140, (2 * Math.atan(l.r / l.h) * 180) / Math.PI); c.near = l.h > 5 ? 0.6 : 0.5; c.far = l.h + 9; c.updateProjectionMatrix(); c.up.set(0, 0, 1); c.position.set(l.x, l.y, l.z); c.lookAt(l.x, l.y - 1, l.z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); U.uSM0.value.multiplyMatrices(BIAS, c.projectionMatrix).multiply(c.matrixWorldInverse); this.depths(0, c);
  }
  private depths(i: number, c: OrthographicCamera | PerspectiveCamera) {
    // Pass 2 selects the simplest meshes. Never bake a moving car or a
    // person into the cached shadows of buildings and vegetation.
    const cached = this.q.shq === 0;
    PASS.id = cached ? 2 : i + 1;
    for (const it of this.items) {
      it.m.userData.v = it.m.visible;
      const casts = cached ? it.m instanceof StaticBatch : i === 0 || it.p.far !== false;
      if (it.p.depth && casts) it.m.material = it.p.depth;
      else it.m.visible = false;
    }
    this.r.setRenderTarget(this.sh[i].rt);
    this.r.clear(true, true, false);
    this.r.render(this.scene, c);
    this.restore();
  }
  private shadow(i: number) {
    if (this.q.shq > 0 && i === 0 && this.lamp && U.uHL.value.w > 0) { this.lampShadow(); return; }
    const s = this.sh[i], c = s.cam, L = U.uSun.value, tx = (s.half * 2) / s.res; c.up.set(0, 1, 0); if (Math.abs(L.y) > 0.985) c.up.set(0, 0, 1); c.position.set(0, 0, 0).addScaledVector(L, 1); c.lookAt(0, 0, 0); c.updateMatrixWorld();
    // snap the centre to whole texels so that shadow edges do not crawl
    const e = c.matrixWorld.elements, f = this.focus, fw = this.q.shq === 0 ? 0 : i ? 40 : 17, d = this.cam.getWorldDirection(new Vector3()); d.y = 0; d.normalize(); const p = new Vector3(f.x + d.x * fw, f.y, f.z + d.z * fw), a = Math.round((p.x * e[0] + p.y * e[1] + p.z * e[2]) / tx) * tx, b = Math.round((p.x * e[4] + p.y * e[5] + p.z * e[6]) / tx) * tx, z = p.x * e[8] + p.y * e[9] + p.z * e[10];
    c.position.set(e[0] * a + e[4] * b + e[8] * (z + 560), e[1] * a + e[5] * b + e[9] * (z + 560), e[2] * a + e[6] * b + e[10] * (z + 560)); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); (i ? U.uSM1 : U.uSM0).value.multiplyMatrices(BIAS, c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.depths(i, c);
  }
  private restore() { for (const it of this.items) { it.m.material = it.main; it.m.visible = it.m.userData.v as boolean; } PASS.id = 0; }
  /** Share a single narrow, time-limited road view among the three mirrors.
   * The body is the interpolated transform used to draw the vehicle. */
  retrovisor(body: Matrix4 | null, length = 0) {
    if (!body || !this.q.shadow) {
      this.rearBody = null;
      U.uRearOn.value = 0;
      U.uRearView.value = null;
      return;
    }
    if (body !== this.rearBody) this.rearTime = -Infinity;
    this.rearBody = body;
    this.rearLength = length;
  }
  private releaseRear() {
    this.retrovisor(null);
    this.rearTarget?.dispose();
    this.rearTarget = undefined;
  }
  private rear() {
    const body = this.rearBody;
    if (!body) return;
    const now = U.uTime.value, level = this.q.shq;
    const hz = level > 1 && (this.desktop || this.q.scale >= this.baseScale * .9) ? 24 : level ? 15 : 10;
    if (now >= this.rearTime && now - this.rearTime < 1 / hz &&
        this.rearCamera.position.distanceToSquared(this.cam.position) < 144) return;
    if (!this.rearTarget) {
      const h = level > 1 ? 112 : level ? 72 : 48;
      this.rearTarget = new WebGLRenderTarget(3 * h, h, {
        type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false,
      });
    }
    const c = this.rearCamera;
    c.position.setFromMatrixPosition(body);
    c.position.y = this.cam.position.y;
    c.quaternion.setFromRotationMatrix(body);
    // The car faces +Z in model space. The camera faces -Z. Place the
    // near plane just beyond the bumper to omit the vehicle and its cabin.
    c.near = Math.max(.6, this.rearLength * .53);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    PASS.id = 3;
    PASS.x = c.position.x; PASS.y = c.position.y; PASS.z = c.position.z;
    U.uCam.value.copy(c.position);
    U.uRefr.value.w = 0;
    U.uRearOn.value = 0;
    U.uRearView.value = null; // the traffic batch also contains mirror surfaces
    for (const { m, main, p } of this.items) {
      m.userData.v = m.visible;
      if (p.env) m.material = this.q.env ? p.env : main;
      else if (!p.traffic) m.visible = false;
    }
    try {
      this.r.setRenderTarget(this.rearTarget);
      this.r.clear(true, true, false);
      this.r.render(this.scene, c);
      this.rearTime = now;
      U.uRearView.value = this.rearTarget.texture;
      U.uRearOn.value = 1;
    } finally {
      this.restore();
      PASS.x = this.cam.position.x; PASS.y = this.cam.position.y; PASS.z = this.cam.position.z;
      U.uCam.value.copy(this.cam.position);
    }
  }
  private reflect() {
    U.uProbeOrigin.value.copy(this.probePos);
    const camera = this.probe!, target = this.cube!, light = U.uSunC.value;
    const { w: night, z: wet } = U.uAtm.value;
    // Refresh the whole environment on the first frame, a cut to a new
    // location or a sudden change of time/weather. Otherwise amortise a
    // single face per frame, even during the first six frames of gameplay.
    const reset = this.frame === 0 || camera.position.distanceToSquared(this.probePos) > 12 * 12 ||
      this.probeLight.distanceToSquared(light) > .36 ||
      Math.abs(this.probeNight - night) > .16 || Math.abs(this.probeWet - wet) > .32;
    // A distant reflection can be refreshed at a lower cadence. Still
    // invalidate all faces on a cut, weather change or large displacement.
    if (!reset && !this.desktop && (this.q.shq < 2 || this.q.scale < this.baseScale * .86) && this.frame % 2) return;
    this.probeLight.copy(light);
    this.probeNight = night;
    this.probeWet = wet;
    camera.position.copy(this.probePos);
    camera.updateMatrixWorld(true);
    U.uCam.value.copy(this.probePos);
    PASS.id = 3; PASS.x = this.probePos.x; PASS.y = this.probePos.y; PASS.z = this.probePos.z;
    for (const it of this.items) {
      it.m.userData.v = it.m.visible;
      if (it.p.env) it.m.material = it.p.env;
      else it.m.visible = false;
    }
    const count = reset ? 6 : 1;
    for (let k = 0; k < count; k++) {
      const face = this.face;
      this.face = (face + 1) % 6;
      // The last render generates mipmaps for all six faces together.
      target.texture.mipmapsAutoUpdate = k === count - 1;
      this.r.setRenderTarget(target, face);
      this.r.clear(true, true, false);
      this.r.render(this.scene, camera.children[face] as PerspectiveCamera);
    }
    this.restore();
  }
  private pass(m: ShaderMaterial, to: WebGLRenderTarget | null) { this.fs.material = m; this.r.setRenderTarget(to); this.r.render(this.fsScene, this.fsCam); }

  /** Split the scene at the water line without drawing any geometry twice.
   * The opaque pass has the original depth of limbs, hulls and sand. */
  private superficie(c: PerspectiveCamera, peso: number) {
    const { r, hdr, size } = this;
    if (!this.fundo) {
      // Cap the copy on supersampled/4K displays. Keep 1:1 pixels on Low.
      const s = Math.min(1, 1920 / Math.max(size.x, size.y));
      this.fundo = new WebGLRenderTarget(Math.round(size.x * s), Math.round(size.y * s), {
        type: HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: LinearFilter, magFilter: LinearFilter,
      });
    }
    for (const { m, main } of this.items) {
      m.userData.v = m.visible;
      if (main.transparent) m.visible = false;
    }
    try {
      r.render(this.scene, c);
      const u = this.copiarFundo.uniforms;
      u.tA.value = hdr.texture;
      u.tD.value = hdr.depthTexture;
      u.uNF.value.set(c.near, c.far);
      this.pass(this.copiarFundo, this.fundo);
      U.uFundoAgua.value = this.fundo.texture;
      U.uRefr.value.set(1 / size.x, 1 / size.y, c.projectionMatrix.elements[5], peso);
      for (const { m, main } of this.items) m.visible = main.transparent && m.userData.v;
      r.setRenderTarget(hdr);
      r.render(this.scene, c);
    } finally { this.restore(); }
  }

  render(exposure: number, margem = Infinity) {
    const r = this.r, c = this.cam; r.info.reset(); STATS.tris = STATS.inst = 0; c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); const p = new Vector3().setFromMatrixPosition(c.matrixWorld); this.scene.updateMatrixWorld(); const o = this.longe ?? p; PASS.x = o.x; PASS.y = o.y; PASS.z = o.z; U.uCam.value.copy(p);
    const sun = U.uSun.value, dive = U.uDive.value;
    // The same switch drives the camera, the water surface and the fog on
    // submerged objects. Air stays clear in tunnels below sea level.
    if (this.final.uniforms.uG.value.z > .01) {
      const colours = U.uTom.value, deep = colours[7], reef = colours[8];
      const light = (.14 + U.uAmbT.value.y * .45 + U.uSunC.value.y * Math.max(0, sun.y) * .17)
        * Math.exp(.072 * Math.min(0, p.y));
      dive.set((deep.x + reef.x * .57) * light, (deep.y + reef.y * .53) * light,
        (deep.z + reef.z * .46) * light, .052 * Math.max(.8, colours[9].x));
    } else dive.set(0, 0, 0, 0);
    if (this.q.shq > 0) {
      this.shadow(0);
      if (this.frame % 10 === 0 || this.farPos.distanceToSquared(this.focus) > 324 || this.farSun.distanceToSquared(sun) > 1e-5) {
        this.shadow(1);
        this.farPos.copy(this.focus);
        this.farSun.copy(sun);
      }
    } else if (this.sh.length) {
      // The map is world-aligned, so turning the camera costs nothing.
      const strength = Math.min(1, Math.max(0, (sun.y - .055) * 8)) * (1 - U.uAtm.value.w);
      U.uSh.value.w = strength * (.83 - .32 * U.uCloud.value.x);
      if (this.frame === 0 || (strength > .01 &&
          (this.farPos.distanceToSquared(this.focus) > 100 || this.farSun.distanceToSquared(sun) > .00005))) {
        this.shadow(0);
        this.farPos.copy(this.focus);
        this.farSun.copy(sun);
      }
    }
    if (this.q.env && this.cube) { this.reflect(); PASS.x = o.x; PASS.y = o.y; PASS.z = o.z; U.uCam.value.copy(p); }
    if (this.rearBody) this.rear();
    if (this.cloudView && dive.w <= 0) {
      U.uIVP.value.copy(c.matrixWorld).setPosition(0, 0, 0).multiply(c.projectionMatrixInverse);
      this.pass(this.cloudLight, this.cloudView);
    }
    const peso = dive.w > 0 && this.q.shq > 1
      ? reflexoNadador(p, U.uNadador.value)
      : refracao(margem, p.y, dive.w > 0);
    this.apresentar(this.scene, c, exposure, peso);
  }

  /** Shared HDR / lens pass, also used when following intercity transport. */
  apresentar(cena: Scene, c: PerspectiveCamera, exposure: number, agua = 0) {
    const r = this.r;
    r.setRenderTarget(this.hdr);
    r.clear(true, true, false);
    U.uRefr.value.w = 0;
    if (agua > 0 && this.hdr.depthTexture && cena === this.scene) this.superficie(c, agua);
    else r.render(cena, c);
    if (this.ao.length) {
      const [A, B] = this.ao, u = this.mAO.uniforms, D = this.hdr.depthTexture;
      const projection = c.projectionMatrix.elements, tanX = 1 / projection[0], tanY = 1 / projection[5];
      u.tD.value = D;
      (u.uP.value as Vector4).set(1 / this.size.x, 1 / this.size.y, tanX, tanY);
      (u.uQ.value as Vector4).x = c.near; (u.uQ.value as Vector4).y = c.far;
      this.pass(this.mAO, A);
      const matrix = c.matrixWorld.elements;
      (this.final.uniforms.uUp.value as Vector3).set(matrix[1], matrix[5], matrix[9]);
      (this.final.uniforms.uTan.value as Vector2).set(tanX, tanY);
      // Clip the real light direction with the same projection as the
      // scene. A moon, overcast sky or sun behind the eye contributes zero.
      const disc = this.final.uniforms.uDisc.value as Vector3;
      disc.copy(U.uSun.value).transformDirection(c.matrixWorldInverse);
      if (disc.z < -.05 && U.uCloud.value.x < .84 && U.uAtm.value.w < .48) {
        const x = .5 - .5 * disc.x / (disc.z * tanX), y = .5 - .5 * disc.y / (disc.z * tanY);
        const field = Math.min(1, Math.max(0, (.56 - Math.max(Math.abs(x - .5), Math.abs(y - .5))) * 7));
        const clear = Math.min(1, (.84 - U.uCloud.value.x) * 2.5);
        disc.set(x, y, field * clear * (1 - U.uAtm.value.w / .48));
      } else disc.set(0, 0, 0);
      const b = this.mBlur.uniforms; b.tA.value = A.texture; (b.uP.value as Vector4).set(1 / A.width, 0, 0, 0); this.pass(this.mBlur, B); b.tA.value = B.texture; (b.uP.value as Vector4).set(0, 1 / A.height, 0, 0); this.pass(this.mBlur, A); this.final.uniforms.tO.value = A.texture; this.final.uniforms.tD.value = D; (this.final.uniforms.uNF.value as Vector2).set(c.near, c.far);
    }
    let src = this.hdr; const f = this.final.uniforms;
    const pools = U.uSL.value, aim = U.uSLD.value;
    const beams = pools[3] > 0 && aim[3] < 0 || pools[7] > 0 && aim[7] < 0;
    const haze = .00165 * U.uRainRate.value + 1.68 * Math.max(0, U.uAtm.value.x - .00059);
    f.uMist.value = this.final.defines.PUDDLES && cena === this.scene && f.uG.value.z <= .01 &&
      (beams || this.lamp && U.uHL.value.w > .001) ? Math.min(.0046, haze) : 0;
    if (this.down.length) {
      this.down.forEach((t, i) => { const u = this.mDown.uniforms; u.tA.value = src.texture; (u.uP.value as Vector4).set(1 / src.width, 1 / src.height, 0.85 / exposure, i === 0 ? 1 : 0); this.pass(this.mDown, t); src = t; });
      for (let i = this.down.length - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.tA.value = src.texture; u.tB.value = this.down[i].texture; (u.uP.value as Vector4).set(1 / src.width, 1 / src.height, 0.85, 0); this.pass(this.mUp, this.up[i]); src = this.up[i]; } f.tB.value = src.texture; (f.uE.value as Vector4).y = this.q.bloom; } else { f.tB.value = this.hdr.texture; (f.uE.value as Vector4).y = 0; }
    f.tA.value = this.hdr.texture; (f.uE.value as Vector4).x = exposure;
    this.pass(this.final, this.ampliacao ?? null);
    if (this.ampliacao) this.pass(this.ampliar, null);
    this.frame++;
  }
}

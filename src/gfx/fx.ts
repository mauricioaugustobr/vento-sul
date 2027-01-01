// Particles, tyre marks, bullet marks, lamp halos, rain and the dynamic lights chosen for each frame.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type ShaderMaterial, type Vector4 } from 'three';
import { clamp, lerp } from '../core/math.ts';
import { COMMON, WAVES } from './glsl.ts';
import { MAXPL, MAXSL, Q, U, make, mats } from './materials.ts';
import type { Pipeline } from './pipeline.ts';
import { Raios } from './raios.ts';

const quad = () => { const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const rnd = Math.random, spread = (s: number) => (rnd() - 0.5) * 2 * s;
export interface P { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; life?: number; s0?: number; s1?: number; r?: number; g?: number; b?: number; a?: number; drag?: number; grav?: number; spin?: number; /** drawn as a line along its velocity, this many seconds long */ streak?: number; /** fade a droplet into the moving sea */ seaSpray?: boolean; /** seconds before it fades in fully */ fade?: number; bounce?: boolean; wind?: number }
const F = 20; // numbers per particle

/** Fixed-size particle pool drawn as one instanced quad. */
class Pool {
  d: Float32Array; n = 0; cap: number; iP: InstancedBufferAttribute; iC: InstancedBufferAttribute; iD: InstancedBufferAttribute; g: InstancedBufferGeometry; mesh: Mesh; floor: ((x: number, z: number) => number) | null = null;
  constructor(cap: number, m: ShaderMaterial) { this.cap = cap; this.d = new Float32Array(cap * F); const A = () => { const a = new InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(DynamicDrawUsage); return a; }; this.g = quad(); this.g.setAttribute('iP', (this.iP = A())); this.g.setAttribute('iC', (this.iC = A())); this.g.setAttribute('iD', (this.iD = A())); this.g.instanceCount = 0; this.mesh = new Mesh(this.g, m); this.mesh.frustumCulled = false; }
  add(p: P) {
    let i = this.n; if (i >= this.cap) i = (rnd() * this.cap) | 0; else this.n++; const d = this.d, o = i * F, s0 = p.s0 ?? 0.1; d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = p.vx ?? 0; d[o + 4] = p.vy ?? 0; d[o + 5] = p.vz ?? 0; d[o + 6] = 0; d[o + 7] = p.life ?? 1; d[o + 8] = s0; d[o + 9] = p.s1 ?? s0; d[o + 10] = p.r ?? 1; d[o + 11] = p.g ?? 1; d[o + 12] = p.b ?? 1; d[o + 13] = p.a ?? 1; d[o + 14] = p.drag ?? 0; d[o + 15] = p.grav ?? 0; d[o + 16] = p.seaSpray ? -1 : (p.streak ?? 0); d[o + 17] = p.fade ?? 0.08; d[o + 18] = rnd() * 6.28; d[o + 19] = (p.bounce ? 100 : 0) + (p.wind ?? 0) + (p.spin ?? 0) * 0.001;
  }
  update(dt: number) {
    const { d } = this, P = this.iP.array as Float32Array, C = this.iC.array as Float32Array, D = this.iD.array as Float32Array, W = U.uWind.value as Vector4; let n = this.n;
    for (let i = 0; i < n; i++) {
      let o = i * F; d[o + 6] += dt; if (d[o + 6] >= d[o + 7]) { n--; if (i < n) { d.copyWithin(o, n * F, n * F + F); i--; } continue; } o = i * F; const k = Math.exp(-d[o + 14] * dt), flag = d[o + 19], b = flag >= 50, w = b ? flag - 100 : flag; d[o + 3] = (d[o + 3] - W.x * W.z * w * 2.2) * k + W.x * W.z * w * 2.2; d[o + 4] = d[o + 4] * k - d[o + 15] * dt; d[o + 5] = (d[o + 5] - W.y * W.z * w * 2.2) * k + W.y * W.z * w * 2.2; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      if (b && this.floor && d[o + 4] < 0) { const f = this.floor(d[o], d[o + 2]); if (d[o + 1] < f + 0.02) { d[o + 1] = f + 0.02; d[o + 4] *= -0.35; d[o + 3] *= 0.6; d[o + 5] *= 0.6; } }
      const t = d[o + 6] / d[o + 7], q = i * 4, a = Math.min(1, d[o + 6] / Math.max(1e-3, d[o + 17] * d[o + 7])) * (1 - t) * (1 + t * 0.4); P[q] = d[o]; P[q + 1] = d[o + 1]; P[q + 2] = d[o + 2]; P[q + 3] = lerp(d[o + 8], d[o + 9], 1 - (1 - t) * (1 - t)); C[q] = d[o + 10]; C[q + 1] = d[o + 11]; C[q + 2] = d[o + 12]; C[q + 3] = d[o + 13] * a; const st = d[o + 16];
      // iD.z > 0 identifies a streak, 0 a billboard, -1 a water-clipped billboard.
      if (st > 0) { const f = d[o + 4] < 0 ? -st : st; D[q] = 0; D[q + 1] = d[o + 3] * f; D[q + 2] = d[o + 4] * f + 2; D[q + 3] = d[o + 5] * f; } else { D[q] = d[o + 18] + d[o + 6] * 0.35 * (d[o + 18] > 3.14 ? 1 : -1); D[q + 1] = 0; D[q + 2] = st; D[q + 3] = d[o + 18]; }
    }
    this.n = n; this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of [this.iP, this.iC, this.iD]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}

const MARK_VERT = /* glsl */ `
${COMMON}
attribute vec4 aC; attribute vec3 aU; varying vec3 vP; varying vec4 vC; varying vec3 vU; void main(){ vP=position; vC=aC; vU=aU; vec4 p=viewMatrix*vec4(position,1.); p.xyz*=.9985; gl_Position=projectionMatrix*p; }`;
const MARK_FRAG = /* glsl */ `precision highp float;
${COMMON}
uniform highp sampler2DArray uDet; varying vec3 vP; varying vec4 vC; varying vec3 vU; void main(){ float a=vC.a, n=texture(uDet,vec3(vP.xz*.9,5.)).b; if(vU.z>.5){ float r=length(vU.xy); a*=smoothstep(1.,.55,r+(n-.5)*.5); } else a*=smoothstep(1.,.6,abs(vU.x))*(.55+.75*n); a*=1.-clamp(length(vP-uCam)/150.,0.,1.); if(a<.01) discard; vec3 c=toLin(vC.rgb)*(uAmbT+uSunC*.4); gl_FragColor=vec4(applyFog(c,vP)*a,a); }`;
/** Quads laid on surfaces: tyre marks, bullet holes, scorched ground. The oldest are overwritten. */
class Marks {
  pos: Float32Array; col: Float32Array; uv: Float32Array; i = 0; cap: number; g = new BufferGeometry(); mesh: Mesh; private lo = 1e9; private hi = -1; private at: BufferAttribute[];
  constructor(cap: number) {
    this.cap = cap; this.pos = new Float32Array(cap * 12); this.col = new Float32Array(cap * 16); this.uv = new Float32Array(cap * 12); const ix = new Uint16Array(cap * 6); for (let k = 0; k < cap; k++) ix.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
    this.at = [new BufferAttribute(this.pos, 3), new BufferAttribute(this.col, 4), new BufferAttribute(this.uv, 3)]; for (const a of this.at) a.setUsage(DynamicDrawUsage); this.g.setAttribute('position', this.at[0]); this.g.setAttribute('aC', this.at[1]); this.g.setAttribute('aU', this.at[2]); this.g.setIndex(new BufferAttribute(ix, 1)); const m = make(MARK_VERT, MARK_FRAG, [], { ...PREMUL, side: 2 }); this.mesh = new Mesh(this.g, m); this.mesh.frustumCulled = false;
  }
  private next() { const i = this.i; this.i = (i + 1) % this.cap; this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); return i; }
  /** One stretch of a tyre mark, from edge pair a to edge pair b. */
  strip(ax: number, ay: number, az: number, bx: number, by: number, bz: number, hw: number, a0: number, a1: number, c = 0x101010) {
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * hw, nz = (dx / l) * hw, i = this.next(), p = i * 12; this.pos.set([ax + nx, ay, az + nz, ax - nx, ay, az - nz, bx - nx, by, bz - nz, bx + nx, by, bz + nz], p); this.uv.set([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], p); this.paint(i, c, a0, a1);
  }
  /** A round spot of radius r on a surface with normal n. */
  spot(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, a: number, c = 0x0a0a0a) {
    let ux = ny, uy = -nx, uz = 0; if (Math.abs(nz) > 0.9) { ux = 1; uy = 0; uz = 0; } let l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; let vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux; l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l; const i = this.next(), p = i * 12, e = 0.012, X = x + nx * e, Y = y + ny * e, Z = z + nz * e; let k = p; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.pos[k] = X + (ux * s + vx * t) * r; this.pos[k + 1] = Y + (uy * s + vy * t) * r; this.pos[k + 2] = Z + (uz * s + vz * t) * r; this.uv[k] = s; this.uv[k + 1] = t; this.uv[k + 2] = 1; k += 3; } this.paint(i, c, a, a);
  }
  private paint(i: number, c: number, a0: number, a1: number) { const o = i * 16, r = (c >> 16) / 255, g = ((c >> 8) & 255) / 255, b = (c & 255) / 255; for (let k = 0; k < 4; k++) { this.col[o + k * 4] = r; this.col[o + k * 4 + 1] = g; this.col[o + k * 4 + 2] = b; this.col[o + k * 4 + 3] = k < 2 ? a0 : a1; } }
  flush() { if (this.hi < 0) return; const n = this.hi - this.lo + 1; for (const [a, w] of [[this.at[0], 12], [this.at[1], 16], [this.at[2], 12]] as const) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * w, n * w); a.needsUpdate = true; } this.lo = 1e9; this.hi = -1; }
  clear() { this.col.fill(0); this.lo = 0; this.hi = this.cap - 1; }
}
import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ZeroFactor } from 'three';
const PREMUL = { transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor } as const;

const WAKE_VERT = /* glsl */ `
${COMMON}
uniform vec4 uMapS;
${WAVES}
attribute vec4 aC;
attribute vec3 aU;
varying vec3 vP, vU;
void main(){
  float age=max(uTime-aC.z,0.);
  if(age>8.5||aC.w<0.){
    gl_Position=vec4(2.,2.,2.,1.); vP=vec3(0.); vU=vec3(0.); return;
  }
  float width=aU.z+age*aU.y/(1.+age*.075);
  vec2 q=position.xz+aC.xy*aU.x*width;
  float d=seaDepth(q);
  vec4 w=waves(q,uTime,seaMask(d));
  vP=vec3(q.x,w.x+.036+length(q-uCam.xz)*.00088,q.y);
  vU=vec3(aU.x,age,aC.w*exp(-age*.33)*(1.-smoothstep(5.1,7.8,age))*smoothstep(-.05,.3,d));
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
const WAKE_FRAG = /* glsl */ `precision highp float;
${COMMON}
uniform highp sampler2DArray uDet;
varying vec3 vP, vU;
void main(){
  if(vU.z<.01) discard;
  float age=vU.y;
  vec4 coarse=texture(uDet,vec3(vP.xz*.185+uTime*vec2(.014,.027),5.));
  vec4 fine=texture(uDet,vec3(vP.zx*.59-uTime*vec2(.057,.038),13.));
  float chop=.52*coarse.b+.28*fine.b+.2*fine.a;
  float u=abs(vU.x+(coarse.b-.5)*.27+(fine.b-.5)*.19);
  float wash=1.-smoothstep(.07,.56,u);
  float crest=1.-smoothstep(.017,.245,abs(u-.68-.16*(coarse.b-.5)));
  float threads=smoothstep(.27,.74,chop+.13*coarse.a+.07*vU.z);
  float edge=1.-smoothstep(.65,.99,abs(vU.x));
  float turbulent=(.17+.63*wash+.68*crest)*(.23+.83*threads);
  float alpha=clamp(edge*turbulent*vU.z*smoothstep(.008,.19,age),0.,.85);
  vec3 l=vec3(.72,.85,.87)*(uSunC*max(uSun.y,.08)*.51+uAmbT);
  gl_FragColor=vec4(applyFog(l,vP)*alpha,alpha);
}`;
/** A strip with a centre seam follows the curvature of the waves. */
interface WakePoint { x: number; z: number; nx: number; nz: number; t: number; k: number; w: number; spread: number }
class Wakes {
  private readonly cap = 520;
  private i = 0;
  private used = 0;
  private latest = -Infinity;
  private pos = new Float32Array(this.cap * 18);
  private col = new Float32Array(this.cap * 24);
  private uv = new Float32Array(this.cap * 18);
  private g = new BufferGeometry();
  private at: BufferAttribute[];
  private last = new Map<number, WakePoint>();
  readonly mesh: Mesh;
  constructor() {
    const ix = new Uint16Array(this.cap * 12);
    for (let k = 0; k < this.cap; k++) {
      const i = 6 * k;
      ix.set([i, i+1, i+4, i, i+4, i+3, i+1, i+2, i+5, i+1, i+5, i+4], k * 12);
    }
    this.at = [new BufferAttribute(this.pos, 3), new BufferAttribute(this.col, 4), new BufferAttribute(this.uv, 3)];
    for (const a of this.at) a.setUsage(DynamicDrawUsage);
    this.g.setAttribute('position', this.at[0]); this.g.setAttribute('aC', this.at[1]); this.g.setAttribute('aU', this.at[2]);
    this.g.setIndex(new BufferAttribute(ix, 1)); this.g.setDrawRange(0, 0);
    this.mesh = new Mesh(this.g, make(WAKE_VERT, WAKE_FRAG, [], { ...PREMUL, side: 2 }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  private edge(first: number, q: WakePoint) {
    for (let j = 0; j < 3; j++) {
      const v = 3 * (first + j), c = 4 * (first + j);
      this.pos[v] = q.x; this.pos[v + 2] = q.z;
      this.uv[v] = j - 1; this.uv[v + 1] = q.spread; this.uv[v + 2] = q.w;
      this.col[c] = q.nx; this.col[c + 1] = q.nz; this.col[c + 2] = q.t; this.col[c + 3] = q.k;
    }
  }
  add(id: number, x: number, z: number, w: number, k: number, t: number, speed: number) {
    const q = this.last.get(id);
    if (!q && k <= 0) return;
    let spread = clamp(speed * .14, .55, 3.8);
    if (!q || Math.hypot(x - q.x, z - q.z) > 25 || t - q.t > 1.5 || t < q.t) {
      if (k <= 0) { this.last.delete(id); return; }
      this.last.set(id, { x, z, nx: 0, nz: 0, t, k: 0, w, spread });
      return;
    }
    if (k <= 0) {
      // Taper only the end that was still in the water. The next contact
      // starts a separate strip, even if the boat lands a few metres away.
      this.last.delete(id);
      if (!q.k) return;
      const length = clamp(q.spread * .55, .8, 1.85);
      x = q.x + q.nz * length; z = q.z - q.nx * length;
      w = q.w * .48; spread = q.spread * .45;
    }
    const dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz);
    if (l < .72) return;
    const nx = -dz / l, nz = dx / l;
    if (!q.nx && !q.nz) { q.nx = nx; q.nz = nz; }
    const i = this.i;
    this.edge(i * 6, q);
    q.x = x; q.z = z; q.nx = nx; q.nz = nz; q.w = w; q.t = t; q.k = k; q.spread = spread;
    this.edge(i * 6 + 3, q);
    this.i = (i + 1) % this.cap;
    this.used = Math.min(this.cap, this.used + 1);
    this.g.setDrawRange(0, this.used * 12);
    this.latest = t;
    this.mesh.visible = true;
    for (const a of this.at) {
      const n = a.itemSize * 6;
      a.addUpdateRange(i * n, n); a.needsUpdate = true;
    }
  }
  update(t: number) {
    if (this.mesh.visible && (t - this.latest > 8 || t < this.latest)) {
      this.mesh.visible = false;
      this.i = this.used = 0;
      this.g.setDrawRange(0, 0);
    }
    for (const [id, q] of this.last) if (t - q.t > 1.5 || t < q.t) this.last.delete(id);
  }
}

const RAIN_VERT = /* glsl */ `
${COMMON}
attribute vec4 iR; uniform vec4 uRain, uInP, uInQ; uniform vec3 uRainV; varying float vA; varying vec2 vU; void main(){ vec3 B=vec3(26.,16.,26.), vel=vec3(uWind.x*uWind.z*2.6,-9.5-iR.w*3.,uWind.y*uWind.z*2.6), c=uCam+uRainV; vec3 p=mod(iR.xyz*B+vel*uTime-c,B)-B*.5+c; vec3 rel=normalize(vel-uRain.yzw), f=normalize(uCam-p), s=normalize(cross(rel,f)); float d=length(uCam-p); vec3 q=p+rel*position.y*(.24+.1*iR.w)+s*position.x*(.0035+d*.00055); vA=step(iR.w,uRain.x)*smoothstep(.6,2.5,d)*smoothstep(13.,8.,d); if(uInQ.x>0.){ vec3 i=q-uInP.xyz, e=uInQ.xyz-abs(vec3(i.x*uInP.w-i.z*uInQ.w,i.y,i.x*uInQ.w+i.z*uInP.w)); vA*=step(min(e.x,min(e.y,e.z)),0.); } vU=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); if(vA<=0.) gl_Position=vec4(2.,2.,2.,1.); }`;
const RAIN_FRAG = /* glsl */ `precision highp float;
${COMMON}
varying float vA; varying vec2 vU; void main(){ float a=vA*(1.-abs(vU.x))*(1.-vU.y*vU.y)*.34; vec3 c=uHor*.8+uAmbT*.55+vec3(.02); gl_FragColor=vec4(c*a,a*.6); }`;

interface PL { x: number; y: number; z: number; range: number; r: number; g: number; b: number; w: number }
interface SL extends PL { dx: number; dy: number; dz: number; cos: number }
export class Fx {
  smoke: Pool; spark: Pool; marks: Marks; wakes = new Wakes(); raios = new Raios(PREMUL); private halo: { g: InstancedBufferGeometry; p: InstancedBufferAttribute; c: InstancedBufferAttribute; n: number; cap: number; m: Mesh }; private rainM: Mesh; private uRain = { value: { x: 0, y: 0, z: 0, w: 0 } as unknown as Vector4 }; private uRainV = { value: { x: 0, y: 0, z: 0 } }; private pl: PL[] = []; private sl: SL[] = []; private flashes: (PL & { t: number; life: number })[] = []; cam = { x: 0, y: 0, z: 0 }; detail = 1; private rainN: number; roof = 0;
  constructor(p: Pipeline | null, scale = 1) {
    this.smoke = new Pool(Math.round(1100 * scale), mats.smoke()); this.spark = new Pool(Math.round(900 * scale), mats.spark()); this.marks = new Marks(2200); const cap = 220, g = quad(), A = () => { const a = new InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(DynamicDrawUsage); return a; }, P = A(), C = A(); g.setAttribute('iP', P); g.setAttribute('iC', C); g.instanceCount = 0; const hm = mats.halo(0, 1, 0.12), m = new Mesh(g, hm); m.frustumCulled = false; this.halo = { g, p: P, c: C, n: 0, cap, m };
    this.rainN = Math.round(3800 * scale); const rg = quad(), R = new Float32Array(this.rainN * 4); for (let i = 0; i < R.length; i++) R[i] = rnd(); rg.setAttribute('iR', new InstancedBufferAttribute(R, 4)); rg.instanceCount = this.rainN; this.rainM = new Mesh(rg, make(RAIN_VERT, RAIN_FRAG, [], { ...PREMUL, side: 2 }, { uRain: this.uRain, uRainV: this.uRainV } as never)); this.rainM.frustumCulled = false; this.rainM.visible = false;
    if (p) { p.add(this.marks.mesh, {}, 1); p.add(this.wakes.mesh, {}, 2); p.add(this.smoke.mesh, {}, 4); p.add(this.spark.mesh, {}, 5); p.add(m, {}, 6); p.add(this.rainM, {}, 7); p.add(this.raios.mesh, {}, 5); }
  }
  /** Call once per frame, before lights and halos are added. */
  begin() { this.pl.length = this.sl.length = 0; this.halo.n = 0; }
  light(x: number, y: number, z: number, range: number, r: number, g: number, b: number, w = 1) { this.pl.push({ x, y, z, range, r, g, b, w }); }
  spot(x: number, y: number, z: number, dx: number, dy: number, dz: number, range: number, cos: number, r: number, g: number, b: number, w = 1) { this.sl.push({ x, y, z, dx, dy, dz, range, cos, r, g, b, w }); }
  /** A light that fades by itself (gunshots, explosions, lightning). */
  flash(x: number, y: number, z: number, range: number, r: number, g: number, b: number, life: number) { this.flashes.push({ x, y, z, range, r, g, b, w: 6, t: 0, life }); }
  glow(x: number, y: number, z: number, size: number, r: number, g: number, b: number, a = 1) { const h = this.halo; if (h.n >= h.cap) return; const o = h.n++ * 4, P = h.p.array as Float32Array, C = h.c.array as Float32Array; P[o] = x; P[o + 1] = y; P[o + 2] = z; P[o + 3] = size; C[o] = r; C[o + 1] = g; C[o + 2] = b; C[o + 3] = a; }

  update(dt: number, px: number, rain: number, camV: { x: number; y: number; z: number }) {
    this.wakes.update(U.uTime.value);
    this.smoke.update(dt); this.spark.update(dt); this.raios.update(dt); this.marks.flush(); const h = this.halo; ((h.m.material as ShaderMaterial).uniforms.uHalo.value as Vector4).x = px; h.g.instanceCount = h.n; h.m.visible = h.n > 0; if (h.n) for (const a of [h.p, h.c]) { a.clearUpdateRanges(); a.addUpdateRange(0, h.n * 4); a.needsUpdate = true; }
    const w = rain * this.detail; this.rainM.visible = w > 0.02; const R = this.uRain.value; R.x = w; R.y = clamp(camV.x, -60, 60); R.z = clamp(camV.y, -60, 60); R.w = clamp(camV.z, -60, 60);
    for (let i = this.flashes.length - 1; i >= 0; i--) { const f = this.flashes[i]; f.t += dt; if (f.t >= f.life) { this.flashes.splice(i, 1); continue; } const k = (1 - f.t / f.life) ** 2; this.pl.push({ ...f, r: f.r * k, g: f.g * k, b: f.b * k }); }
    // the closest and strongest lights win the few slots the shaders have
    const c = this.cam;
    // A negative distance-to-edge used to turn a high priority into a
    // penalty inside the light's reach. Always rank by positive cost.
    const score = (l: PL) => {
      const d2 = (l.x - c.x) ** 2 + (l.y - c.y) ** 2 + (l.z - c.z) ** 2;
      return (1 + d2 / Math.max(l.range * l.range, .01)) / Math.max(l.w, .01);
    };
    const pick = <T extends PL>(l: T[], n: number) => {
      if (l.length > n) {
        l.sort((a, b) => score(a) - score(b));
        l.length = n;
      }
      return l;
    };
    const A = U.uPL.value, B = U.uPLC.value, pl = pick(this.pl, Math.min(MAXPL, Q.NPL)), sl = pick(this.sl, Math.min(MAXSL, Q.NSL));
    for (let i = 0; i < MAXPL; i++) { const l = pl[i], o = i * 4; if (!l) { A[o + 3] = 0; continue; } A[o] = l.x; A[o + 1] = l.y; A[o + 2] = l.z; A[o + 3] = l.range; B[i * 3] = l.r; B[i * 3 + 1] = l.g; B[i * 3 + 2] = l.b; }
    const S = U.uSL.value, D = U.uSLD.value, E = U.uSLC.value; for (let i = 0; i < MAXSL; i++) { const l = sl[i], o = i * 4; if (!l) { S[o + 3] = 0; continue; } S[o] = l.x; S[o + 1] = l.y; S[o + 2] = l.z; S[o + 3] = l.range; D[o] = l.dx; D[o + 1] = l.dy; D[o + 2] = l.dz; D[o + 3] = l.cos; E[i * 3] = l.r; E[i * 3 + 1] = l.g; E[i * 3 + 2] = l.b; }
  }

  /** Trail left by a boat; `id` identifies the boat. */
  wake(id: number, p: { x: number; z: number }, w: number, k: number, v: { x: number; z: number }) {
    this.wakes.add(id, p.x, p.z, w, k, U.uTime.value, Math.hypot(v.x, v.z));
  }

  // ---- ready-made effects
  puff(x: number, y: number, z: number, n: number, size: number, c: [number, number, number], a = 0.5, up = 0.8, life = 1.4, v = 0.8) { for (let i = 0; i < n * this.detail; i++) this.smoke.add({ x: x + spread(size * 0.4), y: y + rnd() * size * 0.4, z: z + spread(size * 0.4), vx: spread(v), vy: up * (0.5 + rnd()), vz: spread(v), life: life * (0.6 + rnd() * 0.8), s0: size * 0.4, s1: size * (1.2 + rnd()), r: c[0], g: c[1], b: c[2], a, drag: 1.4, wind: 0.6 }); }
  sparks(x: number, y: number, z: number, n: number, v = 5, nx = 0, ny = 1, nz = 0) { for (let i = 0; i < n * this.detail; i++) this.spark.add({ x, y, z, vx: nx * v * rnd() + spread(v * 0.6), vy: ny * v * rnd() + rnd() * v * 0.5, vz: nz * v * rnd() + spread(v * 0.6), life: 0.18 + rnd() * 0.5, s0: 0.013, s1: 0.004, r: 9, g: 5, b: 1.8, a: 1, grav: 11, streak: 0.022, bounce: true, fade: 0 }); }
  /** Burning gunpowder: a jet of gold that goes on glowing while it falls. (dx, dy, dz) is where it blows, v how hard. */
  jato(x: number, y: number, z: number, dx: number, dy: number, dz: number, n: number, v: number) { for (let i = 0; i < n * this.detail; i++) { const k = v * (0.35 + rnd() * 0.75); this.spark.add({ x, y, z, vx: dx * k + spread(v * 0.24), vy: dy * k + spread(v * 0.22) + rnd() * v * 0.12, vz: dz * k + spread(v * 0.24), life: 0.35 + rnd() * rnd() * 1.5, s0: 0.024, s1: 0.007, r: 11, g: 5.8, b: 1.9, a: 1, grav: 6, drag: 1.1, streak: 0.03, bounce: true, fade: 0 }); } this.spark.add({ x: x + dx * 0.15, y, z: z + dz * 0.15, vx: dx * 3, vy: 0, vz: dz * 3, life: 0.09, s0: 0.26, s1: 0.5, r: 7, g: 3.6, b: 1.3, a: 0.8, fade: 0 }); }
  splash(x: number, y: number, z: number, k: number, vx = 0, vz = 0) { const n = Math.min(26, 5 + k * 5) * this.detail; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, s = k * (0.3 + rnd() * 0.6); this.smoke.add({ x: x + Math.cos(a) * 0.3, y, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * s * 0.55 + vx * 0.4, vy: s * (0.7 + rnd() * 0.9), vz: Math.sin(a) * s * 0.55 + vz * 0.4, life: 0.5 + rnd() * 0.6, s0: 0.1, s1: 0.35 + k * 0.1, r: 0.95, g: 0.98, b: 1, a: 0.5, drag: 0.5, grav: 8 }); } }
  fire(x: number, y: number, z: number, s: number, vx = 0, vz = 0) { this.spark.add({ x: x + spread(s * 0.5), y, z: z + spread(s * 0.5), vx: vx + spread(0.4), vy: 1.6 + rnd() * 1.8, vz: vz + spread(0.4), life: 0.35 + rnd() * 0.4, s0: s * (0.5 + rnd() * 0.4), s1: s * 0.12, r: 2.6, g: 0.85, b: 0.16, a: 0.55, drag: 0.6, wind: 0.4 }); if (rnd() < 0.42) this.smoke.add({ x: x + spread(s * 0.4), y: y + s * 0.7, z: z + spread(s * 0.4), vx, vy: 2.2 + rnd(), vz, life: 1.8 + rnd() * 1.4, s0: s * 0.5, s1: s * 2.6, r: 0.07, g: 0.065, b: 0.06, a: 0.42, drag: 0.5, wind: 0.8, fade: 0.2 }); }
  explosion(x: number, y: number, z: number, s = 1) {
    this.flash(x, y + 1.5, z, 34 * s, 90, 46, 16, 0.55); for (let i = 0; i < 26 * this.detail; i++) { const a = rnd() * 6.28, e = rnd() * 1.4, v = (3 + rnd() * 8) * s; this.spark.add({ x, y: y + 0.6, z, vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + 1, vz: Math.sin(a) * Math.cos(e) * v, life: 0.35 + rnd() * 0.5, s0: 0.9 * s, s1: 2.3 * s, r: 5, g: 1.7, b: 0.35, a: 0.7, drag: 4.2, fade: 0 }); }
    for (let i = 0; i < 30 * this.detail; i++) { const a = rnd() * 6.28, v = (2 + rnd() * 6) * s; this.smoke.add({ x: x + spread(1), y: y + 0.5 + rnd() * 1.5, z: z + spread(1), vx: Math.cos(a) * v, vy: 2.5 + rnd() * 5, vz: Math.sin(a) * v, life: 2.2 + rnd() * 2.6, s0: 0.9 * s, s1: (3.4 + rnd() * 2.6) * s, r: 0.09, g: 0.08, b: 0.075, a: 0.62, drag: 1.7, wind: 0.7, fade: 0.03 }); } this.sparks(x, y + 0.8, z, 46, 15 * s);
  }
  /** Bullet trail from a to b. */
  tracer(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c?: [number, number, number]) { const d = Math.hypot(bx - ax, by - ay, bz - az); if (d < 2) return; const v = Math.min(260, d / 0.03), k = v / d; this.spark.add({ x: ax, y: ay, z: az, vx: (bx - ax) * k, vy: (by - ay) * k, vz: (bz - az) * k, life: d / v, s0: c ? 0.03 : 0.014, s1: c ? 0.024 : 0.012, r: c ? c[0] : 3.4, g: c ? c[1] : 2.6, b: c ? c[2] : 1.4, a: 1, streak: c ? 0.026 : 0.012, fade: 0 }); }
  muzzle(x: number, y: number, z: number, dx: number, dy: number, dz: number, s = 1) { for (let i = 0; i < 4; i++) this.spark.add({ x: x + dx * 0.08 * i * s, y: y + dy * 0.08 * i * s, z: z + dz * 0.08 * i * s, vx: dx * 3, vy: dy * 3, vz: dz * 3, life: 0.045 + rnd() * 0.02, s0: 0.13 * s * (1 - i * 0.18), s1: 0.05, r: 8, g: 4.6, b: 1.5, a: 1, fade: 0 }); this.smoke.add({ x: x + dx * 0.2, y: y + dy * 0.2, z: z + dz * 0.2, vx: dx * 1.5, vy: 0.5, vz: dz * 1.5, life: 0.5, s0: 0.05, s1: 0.28, r: 0.7, g: 0.7, b: 0.72, a: 0.2, drag: 3 }); this.flash(x + dx * 0.3, y + dy * 0.3, z + dz * 0.3, 9, 14, 8, 3, 0.07); }
  /** Forked bolt from the clouds; everything round the place is lit for a moment. */
  bolt(x: number, y: number, z: number, forca = 1) { this.raios.cai(x, y, z, undefined, forca); this.flash(x, y + 8, z, 90, 160 * forca, 190 * forca, 300 * forca, 0.42); }
}

// Lightning: a channel that breaks and splits on its way down, a hot thread inside a blue glow. A faint leader feels its way to the ground, then two to four strokes run through the same path.
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, type ShaderMaterialParameters } from 'three';
import { COMMON } from './glsl.ts';
import { make, U } from './materials.ts';

const VERT = /* glsl */ `
${COMMON}
attribute vec4 iA; attribute vec4 iB; varying vec4 vU; void main(){ vec3 a=iA.xyz, b=iB.xyz, t=b-a, m=mix(a,b,position.y*.5+.5); float l=max(length(t),1e-4); t/=l; vec3 q=uCam-m; float d=length(q), w=max(iA.w,d*.0011)*13.; vec3 s=normalize(cross(t,q)+vec3(1e-5)); m+=(t*position.y+s*position.x)*w; vU=vec4(position.x,position.y>0.?l/w+1.:-1.,l/w,iB.w*exp(-d*uAtm.x*.45)); gl_Position=projectionMatrix*viewMatrix*vec4(m,1.); if(iB.w<=0.) gl_Position=vec4(2.,2.,2.,1.); }`;
/** Thread and glow are what a glowing line gives off, added up along the stretch: where two stretches meet, one takes over from the other, and no elbow shows. Lengths in widths of the glow. */
const FRAG = /* glsl */ `precision highp float; varying vec4 vU; void main(){ float x=abs(vU.x), y=vU.y, e=vU.z-y, r=length(vec2(x,y-clamp(y,0.,vU.z))), q=x*x+.0144, v=max(0.,1.-r*r), G=.5*(e/sqrt(e*e+q)+y/sqrt(y*y+q)), c=smoothstep(.115,.031,x)*max(0.,.5*(e/sqrt(e*e+.0015)+y/sqrt(y*y+.0015))); gl_FragColor=vec4((vec3(.93,.95,1.)*c*15.+vec3(.40,.50,1.)*(.0374/q*G*v*v))*vU.w,0.); }`;
interface Trecho { a: [number, number, number]; b: [number, number, number]; /** half the width of the thread, light, how far along the way down (0 at the cloud) */ w: number; k: number; u: number }
interface Raio { S: Trecho[]; t: number; /** when each stroke comes and how strong it is */ golpes: [number, number][]; fim: number }
const CAP = 720, LIDER = 0.085, rnd = Math.random, spread = (s: number) => (rnd() - 0.5) * 2 * s;

/** A crooked path from a to b: the middle of every stretch is pushed aside, less and less. */
function torto(a: [number, number, number], b: [number, number, number], n: number, k: number): [number, number, number][] {
  let P: [number, number, number][] = [a, b]; for (let i = 0; i < n; i++) { const Q: [number, number, number][] = [P[0]]; for (let j = 1; j < P.length; j++) { const p = P[j - 1], q = P[j], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * k; Q.push([(p[0] + q[0]) / 2 + spread(l), (p[1] + q[1]) / 2 + spread(l * 0.35), (p[2] + q[2]) / 2 + spread(l)], q); } P = Q; } return P;
}
export class Raios {
  mesh: Mesh; vivos: Raio[] = []; private A: InstancedBufferAttribute; private B: InstancedBufferAttribute; private g = new InstancedBufferGeometry();
  constructor(blend: ShaderMaterialParameters) {
    const at = () => { const a = new InstancedBufferAttribute(new Float32Array(CAP * 4), 4); a.setUsage(DynamicDrawUsage); return a; }, g = this.g; g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', (this.A = at())); g.setAttribute('iB', (this.B = at())); g.instanceCount = 0; this.mesh = new Mesh(g, make(VERT, FRAG, [], { ...blend, side: 2 })); this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** Down it comes on x, y, z, out of clouds at the height of alto. */
  cai(x: number, y: number, z: number, alto = 430 + rnd() * 120, forca = 1) {
    if (this.vivos.length > 2) this.vivos.shift(); const S: Trecho[] = [], a = rnd() * 6.28, r = 60 + rnd() * 150, P = torto([x + Math.cos(a) * r, alto, z + Math.sin(a) * r], [x, y, z], 6, 0.19), n = P.length - 1, H = alto - y;
    U.uLightning.value.fromArray(P[0]);
    const poe = (Q: [number, number, number][], w0: number, w1: number, k0: number, k1: number) => { for (let i = 1; i < Q.length; i++) { const t = i / (Q.length - 1), u = (alto - Q[i][1]) / H; S.push({ a: Q[i - 1], b: Q[i], w: w0 + (w1 - w0) * t, k: (k0 + (k1 - k0) * t) * Math.min(1, u * 5 + 0.05), u }); } };
    poe(P, 0.42, 0.34, 1, 1); const galhos = 3 + ((rnd() * 4) | 0);
    for (let i = 0; i < galhos; i++) { const j = ((0.12 + 0.66 * rnd()) * n) | 0, p = P[j], q = P[Math.min(n, j + 2)], l = (p[1] - y) * (0.25 + 0.45 * rnd()), e = rnd() * 6.28, f = 0.35 + rnd() * 0.75, dx = (q[0] - p[0]) * 0.5 + Math.cos(e) * l * f, dz = (q[2] - p[2]) * 0.5 + Math.sin(e) * l * f, G = torto(p, [p[0] + dx, Math.max(y + 6, p[1] - l), p[2] + dz], 4, 0.21), k = 0.16 + rnd() * 0.3; poe(G, 0.24, 0.06, k, 0.02); if (rnd() < 0.55) { const o = G[(G.length * (0.3 + rnd() * 0.3)) | 0], v = l * 0.35, h = rnd() * 6.28; poe(torto(o, [o[0] + Math.cos(h) * v, Math.max(y + 8, o[1] - v * 0.8), o[2] + Math.sin(h) * v], 3, 0.22), 0.14, 0.04, k * 0.6, 0.01); } }
    const golpes: [number, number][] = [[LIDER, forca]]; let t = LIDER; for (let i = 1 + ((rnd() * 3) | 0); i > 0; i--) golpes.push([(t += 0.06 + rnd() * 0.13), forca * (0.45 + rnd() * 0.45)]); this.vivos.push({ S, t: 0, golpes, fim: t + 0.42 });
  }
  update(dt: number) {
    let n = 0; const A = this.A.array as Float32Array, B = this.B.array as Float32Array;
    for (let i = this.vivos.length - 1; i >= 0; i--) {
      const R = this.vivos[i]; R.t += dt; if (R.t >= R.fim) { this.vivos.splice(i, 1); continue; } let I = 0; for (const [t, k] of R.golpes) if (R.t >= t) I = Math.max(I, k * (0.86 * Math.exp(-(R.t - t) / 0.05) + 0.14 * Math.exp(-(R.t - t) / 0.16))); const desce = R.t / LIDER;
      for (const s of R.S) { if (n >= CAP) break; const k = R.t < LIDER ? (s.u < desce ? 0.05 + 0.14 * Math.exp(-(desce - s.u) * 9) : 0) * Math.sqrt(s.k) : I * s.k; const o = n++ * 4; A[o] = s.a[0]; A[o + 1] = s.a[1]; A[o + 2] = s.a[2]; A[o + 3] = s.w; B[o] = s.b[0]; B[o + 1] = s.b[1]; B[o + 2] = s.b[2]; B[o + 3] = k; }
    }
    this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) for (const a of [this.A, this.B]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; }
  }
}

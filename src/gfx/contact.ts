// Soft contact shadows. They seat people and vehicles on the ground where the sun does not reach: in the shade, under clouds, at night.
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from 'three';
import { COMMON } from './glsl.ts';
import { make } from './materials.ts';
import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ZeroFactor } from 'three';

const VERT = /* glsl */ `
${COMMON}
attribute vec4 iP,iQ,iN; varying vec2 vU; varying vec3 vS; varying float vA; // place and strength | half size, cos, sin | slope x z, softness
void main(){ vec2 l=position.xy*(iQ.xy+iN.z); vec3 w=vec3(l.x*iQ.z+l.y*iQ.w,0.,-l.x*iQ.w+l.y*iQ.z); w.y=-(iN.x*w.x+iN.y*w.z); vec3 P=iP.xyz+w; vU=l; vS=vec3(iQ.xy,iN.z); vA=iP.w*(1.-clamp(fogAmt(P)*1.6,0.,1.)); vec4 v=viewMatrix*vec4(P,1.); v.xyz*=1.-min(.05,.075/max(length(v.xyz),.1)); gl_Position=projectionMatrix*v; }`;
const FRAG = /* glsl */ `precision highp float; varying vec2 vU; varying vec3 vS; varying float vA;
void main(){ vec2 q=abs(vU)-vS.xy; float d=length(max(q,0.))+min(max(q.x,q.y),0.), a=smoothstep(vS.z,-min(min(vS.x,vS.y)*.85,.30),d); gl_FragColor=vec4(0.,0.,0.,a*a*(3.-2.*a)*vA); }`;

export class Contact {
  mesh: Mesh; n = 0; cap: number; private a: InstancedBufferAttribute[]; private g = new InstancedBufferGeometry();
  constructor(cap = 220) {
    this.cap = cap; this.g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.a = ['iP', 'iQ', 'iN'].map((n) => { const b = new InstancedBufferAttribute(new Float32Array(cap * 4), 4); b.setUsage(DynamicDrawUsage); this.g.setAttribute(n, b); return b; });
    this.mesh = new Mesh(this.g, make(VERT, FRAG, [], { transparent: true, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor })); this.mesh.frustumCulled = false; this.g.instanceCount = 0;
  }
  begin() { this.n = 0; }
  /** A soft rounded rectangle on the ground: half sizes, heading, slope of the ground (normal x and z over y). */
  add(x: number, y: number, z: number, hx: number, hz: number, yaw: number, soft: number, k: number, nx = 0, nz = 0) { if (this.n >= this.cap || k < 0.02) return; const o = this.n++ * 4, [p, q, n] = this.a.map((b) => b.array as Float32Array); p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = k; q[o] = hx; q[o + 1] = hz; q[o + 2] = Math.cos(yaw); q[o + 3] = Math.sin(yaw); n[o] = nx; n[o + 1] = nz; n[o + 2] = soft; }
  flush() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } }
}

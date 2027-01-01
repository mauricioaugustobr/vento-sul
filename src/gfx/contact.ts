// Soft contact shadows. They seat people and vehicles on the ground where the sun does not reach: in the shade, under clouds, at night.
import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from 'three';
import type { Model } from '../physics/specs.ts';
import { COMMON } from './glsl.ts';
import { make } from './materials.ts';
import { AddEquation, CustomBlending, OneFactor, OneMinusSrcAlphaFactor } from 'three';

const VERT = /* glsl */ `
${COMMON}
attribute vec4 iP,iQ,iN; varying vec2 vU; varying vec3 vS; varying float vA; // place and strength | half size, cos, sin | slope x z, softness
attribute vec4 iTire; flat varying vec4 vTire; // half track, front z, rear z, inverse shadow radius
#if SHQ==0
flat varying vec3 vCast;
#endif
void main(){
  vec2 l=position.xy*(iQ.xy+iN.z);
#if SHQ==0
  // The cached map has no moving vehicles. Project a low chassis and
  // a narrower roof onto the same sloping quad as the tyre shadows.
  vCast=vec3(0.);
  if(iTire.w>0.){
    float light=smoothstep(.04,.24,uSun.y)*smoothstep(.09,1.2,uSunC.g)*(1.-uAtm.w);
    vec2 sun=vec2(uSun.x*iQ.z-uSun.z*iQ.w,dot(uSun.xz,iQ.wz));
    vCast=vec3(-sun*min(1.5*iQ.x,1.8)/max(.48,uSun.y)*step(.01,light),light);
    l+=.5*(vCast.xy+position.xy*abs(vCast.xy));
  }
#endif
  vec3 w=vec3(l.x*iQ.z+l.y*iQ.w,0.,-l.x*iQ.w+l.y*iQ.z);
  w.y=-(iN.x*w.x+iN.y*w.z);
  vU=l; vTire=iTire; vS=vec3(iQ.xy,iN.z);
  vA=iP.w*(1.-clamp(fogAmt(iP.xyz+w)*1.6,0.,1.));
  vec3 v=mat3(viewMatrix)*((iP.xyz-cameraPosition)+w);
  v*=1.-min(.05,.075/max(length(v),.1));
  gl_Position=projectionMatrix*vec4(v,1.);
}`;
const FRAG = /* glsl */ `precision highp float; varying vec2 vU; varying vec3 vS; varying float vA;
flat varying vec4 vTire;
#if SHQ==0
flat varying vec3 vCast;
#endif
void main(){
  vec2 q=abs(vU)-vS.xy;
  float d=length(max(q,0.))+min(max(q.x,q.y),0.);
  float a=1.-smoothstep(-min(min(vS.x,vS.y)*.85,.30),vS.z,d);
  a=a*a*(3.-2.*a);
  if(vTire.w>0.){
    // Mirror the nearest axle across the centreline. All four patches fit in the chassis quad.
    vec2 dz=abs(vU.y-vTire.yz);
    vec2 p=vec2(abs(vU.x)-vTire.x,.78*min(dz.x,dz.y))*vTire.w;
    float tire=1.-smoothstep(.04,1.,dot(p,p));
    a=mix(a*.9,1.,tire);
#if SHQ==0
    vec2 chassis=abs(vU-vCast.xy*.36)-vS.xy*vec2(.89,.91);
    vec2 roof=abs(vU-vCast.xy*.79)-vS.xy*vec2(.77,.53);
    float edge=min(length(max(chassis,0.)),length(max(roof,0.)));
    a+=vCast.z*(1.-a)*.78*(1.-smoothstep(.03,.31,edge));
#endif
  }
  gl_FragColor=vec4(0.,0.,0.,a*vA);
}`;

export class Contact {
  mesh: Mesh; n = 0; cap: number; private a: InstancedBufferAttribute[]; private g = new InstancedBufferGeometry();
  constructor(cap = 220) {
    this.cap = cap; this.g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.a = ['iP', 'iQ', 'iN', 'iTire'].map((n) => { const b = new InstancedBufferAttribute(new Float32Array(cap * 4), 4); b.setUsage(DynamicDrawUsage); this.g.setAttribute(n, b); return b; });
    // Reduce the strength of a wet reflection together with the contact
    // shadow. Alpha 1 stays exactly 1 on dry, opaque ground.
    this.mesh = new Mesh(this.g, make(VERT, FRAG, [], { transparent: true, depthWrite: false, side: 2, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor })); this.mesh.frustumCulled = false; this.g.instanceCount = 0;
  }
  begin() { this.n = 0; }
  /** A soft rounded rectangle on the ground: half sizes, heading, slope of the ground (normal x and z over y). */
  add(x: number, y: number, z: number, hx: number, hz: number, yaw: number, soft: number, k: number, nx = 0, nz = 0, model?: Model) {
    if (this.n >= this.cap || k < 0.02) return;
    const i = this.n++;
    this.a[0].setXYZW(i, x, y, z, k);
    this.a[1].setXYZW(i, hx, hz, Math.cos(yaw), Math.sin(yaw));
    this.a[2].setXYZ(i, nx, nz, soft);
    if (model?.axles && model.track && model.ww) this.a[3].setXYZW(i, model.track, model.axles[0], model.axles[1], 1 / (model.ww * .5 + .16));
    else this.a[3].setXYZW(i, 0, 0, 0, 0);
  }
  flush() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const b of this.a) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } }
}

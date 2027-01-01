// Translucent markers standing in the world: goal circles, race gates and sky rings, all wearing the windsock's stripes.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, Vector4, type ShaderMaterial, type ShaderMaterialParameters } from 'three';
import { sat } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import { make } from './materials.ts';

const VERT = /* glsl */ `uniform vec3 uCam; attribute vec4 aS; varying vec4 vS; varying float vD; void main(){ vS=aS; vec4 w=modelMatrix*vec4(position,1.); vD=distance(w.xyz,uCam); gl_Position=projectionMatrix*viewMatrix*w; }`;
// aS: x along the stripes, y height 0..1, z kind (0 column, 1 striped solid, 2 soft curtain), w spare
export const MARKER_FRAG = /* glsl */ `
precision highp float;
uniform vec4 uMk, uMc;
uniform float uTime;
varying vec4 vS;
varying float vD;
void main(){
  // With MSAA the fragment centre can fall just above the cylinder even
  // when one sample is covered. A negative base here poisons the HDR pass.
  float h=clamp(vS.y,0.,1.), w=max(.00001,fwidth(vS.x)*1.2);
  float day=1./max(.001,uMk.x), near=smoothstep(uMk.w*.35,max(uMk.w,.001),vD);
  float far=1.-smoothstep(900.,1500.,vD);
  vec3 c=uMc.rgb;
  float a;
  if(vS.z<.5){
    float base=1.-smoothstep(.1,.115,h);
    float s=fract(vS.x+h*4.+uTime*.12), st=smoothstep(.25-w,.25+w,abs(s-.5));
    c=mix(c,vec3(.95,.97,.95),base*st);
    a=base*.92+(1.-base)*pow(max(0.,1.-h),2.2)*.34;
    a+=(1.-smoothstep(.105,.13,h))*smoothstep(.085,.105,h)*.3;
    a*=mix(.35,1.,near);
  } else if(vS.z<1.5){
    float s=fract(vS.x-uTime*.25), st=smoothstep(.25-w,.25+w,abs(s-.5));
    c=mix(c,vec3(.95,.97,.95),st);
    a=.94;
  } else {
    a=.13*(1.-h*.8);
  }
  a=clamp(a*uMk.y*far,0.,1.);
  if(a<.01) discard;
  gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2))*a*day*uMk.z,a);
}`;
const premul = { transparent: true, depthWrite: false, side: DoubleSide, premultipliedAlpha: true } as ShaderMaterialParameters;

function build(f: (v: (x: number, y: number, z: number, s: number, h: number, k: number) => number, q: (a: number, b: number, c: number, d: number) => void) => void): BufferGeometry { const P: number[] = [], S: number[] = [], I: number[] = []; f((x, y, z, s, h, k) => { P.push(x, y, z); S.push(s, h, k, 0); return P.length / 3 - 1; }, (a, b, c, d) => I.push(a, b, c, a, c, d)); const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aS', new BufferAttribute(new Float32Array(S), 4)); g.setIndex(I); return g; }
/** Upright cylinder without caps, radius and height 1. */
const column = () => build((v, q) => { const n = 48; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2; for (const h of [0, 0.1, 0.13, 0.35, 1]) v(Math.cos(a), h, Math.sin(a), (i / n) * 9, h, 0); } for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; q(a, a + 5, a + 6, a + 1); } });
/** Two striped poles joined by a windsock-like band, half width 1 (scaled) and real height in metres. */
const gate = (w: number) => build((v, q) => {
  const H = 5.2, tube = (path: [number, number][], r0: (t: number) => number, turns: number) => { const n = 10; path.forEach(([x, y], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, r = r0(i / (path.length - 1)); for (let j = 0; j <= n; j++) { const an = (j / n) * Math.PI * 2; v(x + nx * Math.cos(an) * r, y + ny * Math.cos(an) * r, Math.sin(an) * r, (i / (path.length - 1)) * turns, 0, 1); } }); const base = (path.length - 1) * (n + 1); void base; };
  const add = (path: [number, number][], r0: (t: number) => number, turns: number, at: number) => { tube(path, r0, turns); const n = 11; for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < 10; j++) { const a = at + i * n + j; q(a, a + n, a + n + 1, a + 1); } return at + path.length * n; };
  // the poles lean outwards a little and curve into the band above
  const N = 34, path: [number, number][] = []; for (let i = 0; i <= N; i++) { const t = i / N; if (t < 0.25) path.push([-w, H * 0.78 * (t / 0.25)]); else if (t > 0.75) path.push([w, H * 0.78 * ((1 - t) / 0.25)]); else { const u = (t - 0.25) / 0.5, e = -Math.cos(u * Math.PI); path.push([w * e, H * 0.78 + Math.pow(Math.sin(u * Math.PI), 0.55) * H * 0.22]); } } let k = add(path, () => 0.17, 14, 0);
  const a = v(-w, 0, 0, 0, 0, 2), b = v(w, 0, 0, 0, 0, 2), c = v(w, H, 0, 0, 1, 2), d = v(-w, H, 0, 0, 1, 2); void k; q(a, b, c, d);
});
/** Ring of radius 1 facing +z. */
const ring = () => build((v, q) => { const n = 72, m = 10, r = 0.05; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j <= m; j++) { const b = (j / m) * Math.PI * 2; v(c * (1 + r * Math.cos(b)), s * (1 + r * Math.cos(b)), Math.sin(b) * r * 1.7, (i / n) * 18, 0, 1); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; q(a, a + m + 1, a + m + 2, a + 1); } });

interface Item { m: Mesh; mk: Vector4; mc: Vector4; t: 'c' | 'g' | 'r'; w: number }
const col = new Color();
export class Markers {
  g: Game; private pool: Item[] = []; private geo = new Map<string, BufferGeometry>();
  constructor(g: Game) { this.g = g; }
  private take(t: Item['t'], w: number, used: Set<Item>): Item {
    for (const i of this.pool) if (i.t === t && i.w === w && !used.has(i)) { used.add(i); return i; } const k = t + w; let G = this.geo.get(k); if (!G) { G = t === 'c' ? column() : t === 'r' ? ring() : gate(w); this.geo.set(k, G); } const mk = new Vector4(1, 1, 1, 1), mc = new Vector4(1, 1, 1, 1), mat: ShaderMaterial = make(VERT, MARKER_FRAG, [], premul, { uMk: { value: mk }, uMc: { value: mc } }), m = new Mesh(G, mat); m.frustumCulled = false; this.g.pipe!.add(m, {}, 3); const i: Item = { m, mk, mc, t, w }; this.pool.push(i); used.add(i); return i;
  }
  update(hide: boolean) {
    const g = this.g, D = g.dir; if (!g.pipe) return; const used = new Set<Item>(), ex = g.env.exposure, e = g.eye; if (!hide && D) for (const q of D.marks()) {
      if (q.kind === 'inimigo' || q.kind === 'pessoa' || q.kind === 'carro' || q.kind === 'ajuda') continue; const m = q.m, race = m?.yaw !== undefined, d = Math.hypot(q.x - e.x, q.z - e.z); if (d > (race ? 1400 : 500) || used.size > 14) continue; const story = q.kind === 'anel' || (!!D.run && !D.run.def.side) || q.kind === 'missao', c = story ? '#ff6f2c' : '#ffc83d'; let i: Item;
      if (q.kind === 'anel') { i = this.take('r', 1, used); i.m.position.set(q.x, q.y, q.z); i.m.rotation.set(-(m?.tilt ?? 0), m?.yaw ?? 0, 0, 'YXZ'); i.m.scale.setScalar(q.r); } else if (race) { i = this.take('g', Math.round(q.r), used); i.m.position.set(q.x, q.y - 0.05, q.z); i.m.rotation.set(0, m!.yaw!, 0); i.m.scale.setScalar(1); } else { if (!q.beam && q.kind !== 'lugar' && q.kind !== 'entrega') continue; i = this.take('c', 1, used); i.m.position.set(q.x, q.y + 0.02, q.z); i.m.rotation.set(0, 0, 0); const h = q.r > 6 ? 5 : q.r > 2.4 ? 3 : 1.9; i.m.scale.set(q.r, h, q.r); }
      col.set(c); i.mc.set(col.r ** (1 / 2.2), col.g ** (1 / 2.2), col.b ** (1 / 2.2), 1); i.mk.set(ex, (m?.next ? 0.34 : 1) * sat((race ? 1400 : 500 - d) / 60), 0.82, q.kind === 'anel' || race ? 0.1 : Math.min(4, q.r * 1.4)); i.m.updateMatrixWorld();
    } for (const i of this.pool) i.m.visible = used.has(i);
  }
}

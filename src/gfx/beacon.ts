// The lighthouse at night: two rotating shafts of light and the flash of the lens when it looks at you. And the spotlight on the shoulder of Cristo Luz: a single shaft that wanders to and fro over the town.
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, Vector4, type ShaderMaterialParameters } from 'three';
import type { Game } from '../game/game.ts';
import { make } from './materials.ts';

const LEN = 340, R0 = 0.55, R1 = 15, SEG = 26, RINGS = 7, TURN = (Math.PI * 2) / 11;
const VERT = /* glsl */ `uniform vec3 uCam; varying float vT, vE; void main(){ vec4 w=modelMatrix*vec4(position,1.); vT=abs(position.z)/${LEN.toFixed(1)}; vec3 n=normalize(mat3(modelMatrix)*normal), v=normalize(uCam-w.xyz); vE=abs(dot(n,v)); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */ `precision highp float; uniform vec4 uBe; varying float vT, vE; void main(){ float a=pow(max(1.-vT,0.),2.2)*smoothstep(0.,.012,vT)*vE*vE*uBe.x; if(a<.0015) discard; gl_FragColor=vec4(vec3(1.,.93,.74)*a*uBe.y,0.); }`;

/** How high the lamp of each lighthouse stands. */
const LENTE: Record<string, number> = { farol: 34.1, farol_pb: 20.6, farol_pv: 12.3 };

export class Beacon {
  private m: Mesh | null = null; private k = new Vector4(0, 1, 0, 0); private at: { x: number; y: number; z: number; r?: number }[] = []; private g: Game;
  constructor(g: Game) {
    this.g = g; for (const i of g.lay.inst) if (LENTE[i.n]) this.at.push({ x: i.x, y: i.y + LENTE[i.n], z: i.z }); else if (i.n === 'cristo_lz') { const s = Math.sin(i.r), c = Math.cos(i.r); this.at.push({ x: i.x + 5.45 * c + 0.7 * s, y: i.y + 24.25, z: i.z - 5.45 * s + 0.7 * c, r: i.r }); } if (!g.pipe || !this.at.length) return;
    const P: number[] = [], N: number[] = [], I: number[] = []; for (const s of [-1, 1]) { const o = P.length / 3; for (let j = 0; j <= RINGS; j++) { const t = (j / RINGS) ** 1.6, r = R0 + (R1 - R0) * t; for (let i = 0; i <= SEG; i++) { const a = (i / SEG) * Math.PI * 2; P.push(Math.cos(a) * r, Math.sin(a) * r, s * t * LEN); N.push(Math.cos(a), Math.sin(a), 0); } } for (let j = 0; j < RINGS; j++) for (let i = 0; i < SEG; i++) { const a = o + j * (SEG + 1) + i, b = a + SEG + 1; I.push(a, b, b + 1, a, b + 1, a + 1); } }
    const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); q.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); q.setIndex(I);
    const m = new Mesh(q, make(VERT, FRAG, [], { transparent: true, depthWrite: false, side: DoubleSide, premultipliedAlpha: true } as ShaderMaterialParameters, { uBe: { value: this.k } })); m.frustumCulled = false; m.visible = false; m.position.set(this.at[0].x, this.at[0].y, this.at[0].z); if (this.at[0].r !== undefined) q.setDrawRange(I.length / 2, I.length / 2); this.m = m; g.pipe.add(m, {}, 3);
  }
  update() {
    const m = this.m, g = this.g, p = this.at[0]; if (!m) return; const n = Math.max(0, (g.env.night - 0.3) / 0.7), e = g.eye, dx = e.x - p.x, dy = e.y - p.y, dz = e.z - p.z, d = Math.hypot(dx, dy, dz); m.visible = n > 0 && d < 2600; if (!m.visible) return;
    const um = p.r !== undefined, a = um ? p.r! + 0.95 * Math.sin(g.time * 0.23) : g.time * TURN; m.rotation.set(um ? 0.10 + 0.05 * Math.sin(g.time * 0.37) : 0, a, 0, 'YXZ'); const fog = Math.min(2.2, 0.8 + g.env.rain * 0.7 + (g.env.weather === 'neblina' ? 1 : 0)); this.k.x = n * 0.22 * fog; this.k.y = 1.5 / g.env.exposure;
    // the lens flashes when the beam sweeps over the camera
    const c0 = (dx * Math.sin(a) + dz * Math.cos(a)) / (Math.hypot(dx, dz) || 1), c = um ? Math.max(0, c0) : Math.abs(c0), f = Math.pow(c, 260), s = Math.max(1.6, d * 0.011); g.fx.glow(p.x, p.y, p.z, s * (1 + f * 5), 3.4, 3, 2.1, n * (0.35 + f * 0.65));
  }
}

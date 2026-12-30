import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial, SRGBColorSpace, Vector3 } from 'three';
import type { Person } from '../actors/person.ts';
import { B } from '../actors/rig.ts';
import { U } from '../gfx/materials.ts';
import type { Pipeline } from '../gfx/pipeline.ts';

// Desenho simplificado para uma bandeirola de 75 cm. Um único atlas para
// o grupo todo, com o brasão no encontro das duas faixas azuis.
function tecido() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#fefcf6'; g.fillRect(0, 0, 384, 256);
  g.strokeStyle = '#218bd4'; g.lineWidth = 35; g.lineCap = 'square';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(384, 256); g.moveTo(384, 0); g.lineTo(0, 256); g.stroke();
  g.translate(192, 128);
  const vermelho = '#c33332', azul = '#105caa', prata = '#f8f6e9';
  const forma = (cor: string, d: string) => {
    const path = new Path2D(d); g.fillStyle = cor; g.fill(path);
    g.strokeStyle = '#762f36'; g.lineWidth = 1.6; g.stroke(path);
  };
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    forma(vermelho, 'M21 -14 Q43 -36 45 -9 Q45 8 35 14 Q33 23 54 17 L47 28 L53 36 Q15 33 29 3 Q41 -19 21 -8Z');
    forma(vermelho, 'M1 28 Q22 41 38 27 L47 37 Q19 50 1 35Z');
    g.restore();
  }
  forma(azul, 'M-24 -20 H24 V9 Q23 26 0 33 Q-23 26 -24 9Z');
  forma(prata, 'M-24 -22 L-28 -41 H-21 V-35 H-14 V-43 H-6 V-36 H5 V-43 H14 V-35 H21 V-41 H28 L24 -22Z');
  g.lineWidth = 3.5; g.strokeStyle = prata; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-14, 18); g.lineTo(14, -9); g.moveTo(14, 18); g.lineTo(-14, -9);
  g.moveTo(0, 22); g.lineTo(0, -14); g.stroke();
  g.fillStyle = prata; g.fillRect(-16, 1, 32, 6); g.fillRect(-3, -9, 6, 25);
  g.fillStyle = vermelho; g.beginPath(); g.arc(0, 4, 5, 0, 2 * Math.PI); g.fill();
  const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace;
  return tex;
}

// A haste e o pano usam a mesma malha. A coordenada U negativa identifica a
// haste rígida, que fica fora do movimento das dobras.
function malha() {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    for (let j = 0; j <= 4; j++) {
      const v = j / 4, k = pos.length / 3;
      pos.push(0.75 * u, 0.72 + 0.5 * v, 0); uv.push(u, v);
      if (i && j) idx.push(k - 6, k - 1, k, k - 6, k, k - 5);
    }
  }
  for (let i = 0; i <= 8; i++) {
    const a = i * Math.PI / 4, x = 0.013 * Math.cos(a), z = 0.013 * Math.sin(a), k = pos.length / 3;
    pos.push(x, -0.22, z, x, 1.26, z); uv.push(-1, 0, -1, 1);
    if (i) idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return geo;
}

const vert = /* glsl */ `
uniform float uTime;
uniform vec4 uWind;
varying vec2 vUv;
varying vec3 vWorld;
void main(){
  vec3 p=position;
  float u=max(0.,uv.x), t=uTime*(4.1+uWind.z) + modelMatrix[3].x*.26 + modelMatrix[3].z*.48;
  p.z+=u*(.087*sin(8.*u-t+uv.y*.8)+.032*sin(15.*u-t*1.6-uv.y));
  p.y+=u*(.028*sin(6.2*u-t*.83)-.066*u);
  vUv=uv;
  vWorld=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;
const frag = /* glsl */ `
uniform sampler2D pano;
uniform vec3 uSun, uSunC, uAmbS;
varying vec2 vUv;
varying vec3 vWorld;
void main(){
  vec3 n=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
  vec3 cor=vUv.x<0.?vec3(.42,.23,.08):texture2D(pano,vUv).rgb;
  vec3 luz=uAmbS*(.85+.2*n.y)+uSunC*(.065+.235*abs(dot(n,uSun)));
  gl_FragColor=vec4(cor*luz,1.);
}`;

export class Bandeiras {
  private pipe: Pipeline;
  private geo = malha();
  private mapa = tecido();
  private mat = new ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: DoubleSide, toneMapped: false,
    uniforms: { pano: { value: this.mapa }, uTime: U.uTime, uWind: U.uWind, uSun: U.uSun, uSunC: U.uSunC, uAmbS: U.uAmbS },
  });
  private malhas = new Map<Person, Mesh>();

  constructor(pipe: Pipeline) { this.pipe = pipe; }

  add(p: Person, lado: number) {
    const m = new Mesh(this.geo, this.mat), sinal = Math.sign(lado);
    const a = [0, 0, 0], b = [0, 0, 0], x = new Vector3(), y = new Vector3(), z = new Vector3();
    // A malha acompanha o centro da pegada de cada mão depois de Person.tick,
    // inclusive nas curvas e nos quadros em que a animação distante é pulada.
    m.onBeforeRender = () => {
      const r = p.an.r;
      r.point(B.handL, 0.545 * 0.074 - 0.839 * 0.028, -0.839 * 0.074 - 0.545 * 0.028, 0, a);
      r.point(B.handR, -0.545 * 0.074 + 0.839 * 0.028, -0.839 * 0.074 - 0.545 * 0.028, 0, b);
      const base = sinal > 0 ? b : a;
      y.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).multiplyScalar(sinal);
      if (y.y < 0.15) y.set(0, 1, 0);
      y.normalize();
      const rumo = p.yaw + sinal * 0.55;
      x.set(sinal * Math.cos(rumo), 0, -sinal * Math.sin(rumo));
      z.crossVectors(x, y).normalize(); x.crossVectors(y, z);
      m.matrixWorld.makeBasis(x, y, z).setPosition(base[0], base[1], base[2]);
    };
    this.malhas.set(p, m); this.pipe.add(m);
  }

  update() {
    for (const [p, m] of this.malhas) {
      m.visible = !p.hidden && !p.gone && !p.down && p.dist < 87;
      m.position.set(p.p.x, p.p.y + 1.2, p.p.z); // posição aproximada para o teste de frustum
    }
  }

  remove(p: Person) {
    const m = this.malhas.get(p);
    if (m) { this.pipe.remove(m); this.malhas.delete(p); }
  }

  dispose() {
    for (const p of this.malhas.keys()) this.remove(p);
    this.mapa.dispose(); this.mat.dispose(); this.geo.dispose();
  }
}

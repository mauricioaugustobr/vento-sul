import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three';
import { hash2, lerp, Rng } from '../core/math.ts';
import { mats } from '../gfx/materials.ts';
import { T, type Ground } from './ground.ts';
import type { Inst } from './layout.ts';
import { CELL, N, X0, Z0 } from './map.ts';
import { PREFABS } from './prefabs.ts';
import type { Terrain } from './terrain.ts';

type Soil = Pick<Terrain, 'y' | 'mask'>;
type Building = Pick<Inst, 'x' | 'z' | 'n' | 'r' | 's'>;

/** A tuft of tapered blades. Each has an anchored base, a flexible joint and a tip. */
function tuft(count: number) {
  const rng = new Rng(842), pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), width = rng.range(.03, .055);
    const lean = rng.range(.16, .65), h = rng.range(.93, 1.23) - lean * .53;
    const vertex = (t: number, w: number) => {
      const r = .06 + lean * t * (.25 + .75 * t);
      pos.push(c * r - s * w, t * h, s * r + c * w);
      uv.push(i / count, t);
    };
    const k = pos.length / 3;
    vertex(0, -width); vertex(0, width);
    vertex(.55, -.77 * width); vertex(.55, .77 * width);
    vertex(1, 0);
    idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

/** The biome grid alone misses narrow steps and paths. Retain just the projections
 * touching grass, before the source chunks are released. Lawns carry their own
 * height plane; pavement, stairs, buildings and other hard surfaces veto roots. */
function footprints(ground: Pick<Ground, 'chunks'>, buildings: Building[], bio: Uint8Array) {
  // Several cells can share one triangle. A pair of integers links each
  // occupied cell to its faces without retaining the whole ground mesh.
  const cells = new Map<number, number>(), links: number[] = [0, 0], planes: number[] = [], stride = N + 1;
  function triangle(p: number[], a: number, b: number, c: number, lawn: boolean) {
    const x = p[a], z = p[a + 2], u = p[b] - x, v = p[b + 2] - z, r = p[c] - x, s = p[c + 2] - z;
    const det = u * s - v * r;
    if (Math.abs(det) < 1e-5) return;
    const pad = lawn ? 0 : .2;
    const i0 = Math.max(0, Math.floor((x + Math.min(0, u, r) - pad - X0) / CELL));
    const i1 = Math.min(N - 1, Math.floor((x + Math.max(0, u, r) + pad - X0) / CELL));
    const j0 = Math.max(0, Math.floor((z + Math.min(0, v, s) - pad - Z0) / CELL));
    const j1 = Math.min(N - 1, Math.floor((z + Math.max(0, v, s) + pad - Z0) / CELL));
    let f = -1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * stride + i, q = k * 4 + 2;
      if (!(bio[q] || bio[q + 4] || bio[q + stride * 4] || bio[q + stride * 4 + 4])) continue;
      if (f < 0) {
        f = planes.length;
        const d = pad / Math.abs(det);
        planes.push(x, z, s / det, -r / det, -v / det, u / det,
          -d * Math.hypot(s, r), -d * Math.hypot(v, u), 1 + d * Math.hypot(u - r, v - s),
          lawn ? p[a + 1] : Infinity, p[b + 1] - p[a + 1], p[c + 1] - p[a + 1]);
      }
      const prev = cells.get(k) ?? 0;
      cells.set(k, links.length);
      links.push(prev, f);
    }
  }
  for (const { m } of ground.chunks.values()) {
    for (let i = 0; i < m.idx.length; i += 3) {
      const a = m.idx[i];
      triangle(m.pos, a * 3, m.idx[i + 1] * 3, m.idx[i + 2] * 3, (m.g[a * 4 + 3] & 31) === T.lawn);
    }
  }
  for (const obj of buildings) {
    const { w, d } = PREFABS[obj.n];
    if (w * d * obj.s * obj.s < 8) continue;
    const c = Math.cos(obj.r), s = Math.sin(obj.r), p: number[] = [];
    const a = w * obj.s / 2, b = d * obj.s / 2;
    for (const x of [-a, a]) for (const z of [-b, b]) p.push(obj.x + c * x + s * z, 0, obj.z - s * x + c * z);
    triangle(p, 0, 3, 6, false); triangle(p, 3, 6, 9, false);
  }
  return { cells, next: new Uint32Array(links), plane: new Float32Array(planes) };
}

/** A single instanced draw. Only rebuild the roots when entering a new terrain
 * cell. The seed belongs to the world, so old and new patches match exactly. */
export class Grass extends Mesh<InstancedBufferGeometry> {
  private roots: InstancedBufferAttribute;
  private faces: ReturnType<typeof footprints>;
  private bio: Uint8Array;
  private ter: Soil;
  private radius: number;
  private perSide: number;
  private lastX = NaN;
  private lastZ = NaN;

  constructor(ter: Soil, ground: Pick<Ground, 'chunks'>, buildings: Building[], bio: Uint8Array, small: boolean, a2c: boolean) {
    const mat = mats.grass(a2c);
    super(tuft(small ? 5 : 7), mat);
    this.frustumCulled = false;
    this.bio = bio;
    this.ter = ter;
    this.faces = footprints(ground, buildings, bio);
    this.radius = small ? 2 : 4;
    this.perSide = small ? 12 : 15;
    const n = this.perSide * (2 * this.radius + 1), far = CELL * this.radius;
    mat.uniforms.uGr = { value: new Vector4(far * .64, far, 0, 0) };
    this.roots = new InstancedBufferAttribute(new Float32Array(n * n * 4), 4).setUsage(DynamicDrawUsage);
    this.geometry.setAttribute('iRoot', this.roots);
    this.geometry.instanceCount = 0;
  }

  update(eye: { x: number; z: number }) {
    const cx = Math.floor((eye.x - X0) / CELL), cz = Math.floor((eye.z - Z0) / CELL);
    if (!this.visible || (cx === this.lastX && cz === this.lastZ)) return;
    this.lastX = cx; this.lastZ = cz;
    const { radius, perSide: n, bio, roots, ter } = this, stride = N + 1;
    const { cells, next, plane } = this.faces;
    let count = 0;
    for (let j = Math.max(0, cz - radius); j <= Math.min(N - 1, cz + radius); j++)
      for (let i = Math.max(0, cx - radius); i <= Math.min(N - 1, cx + radius); i++) {
        const k = j * stride + i, q = k * 4 + 2, p = q + stride * 4;
        if (!(bio[q] || bio[q + 4] || bio[p] || bio[p + 4])) continue;
        const head = cells.get(k) ?? 0;
        for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
          const ix = i * n + a, iz = j * n + b;
          const u = (a + hash2(ix + 179, iz)) / n, v = (b + hash2(ix, iz - 97)) / n;
          const density = lerp(lerp(bio[q], bio[q + 4], u), lerp(bio[p], bio[p + 4], u), v) / 255;
          if (hash2(ix, iz) >= density * 1.18) continue;
          const x = X0 + (i + u) * CELL, z = Z0 + (j + v) * CELL;
          let y = -Infinity;
          for (let link = head; link; link = next[link]) {
            const f = next[link + 1], dx = x - plane[f], dz = z - plane[f + 1];
            const m = plane[f + 2] * dx + plane[f + 3] * dz, l = plane[f + 4] * dx + plane[f + 5] * dz;
            if (m < plane[f + 6] || l < plane[f + 7] || m + l > plane[f + 8]) continue;
            y = Math.max(y, plane[f + 9] + m * plane[f + 10] + l * plane[f + 11]);
            if (y === Infinity) break;
          }
          if (y === Infinity) continue;
          const lawn = y !== -Infinity;
          // The terrain mesh dips under roads. Keep the entire boundary
          // triangle clear so a root cannot hover over that transition.
          if (!lawn) {
            if (ter.mask[k] || ter.mask[k + stride + 1] || ter.mask[k + (u > v ? 1 : stride)]) continue;
            y = ter.y(x, z);
            if (y <= .1) continue;
          }
          const height = (lawn ? .18 : .27 + density * .19) * (.58 + .6 * hash2(iz, ix));
          roots.setXYZW(count++, x, y, z, height);
        }
      }
    this.geometry.instanceCount = count;
    roots.clearUpdateRanges();
    if (count) { roots.addUpdateRange(0, count * 4); roots.needsUpdate = true; }
  }
}

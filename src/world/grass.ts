import { BufferAttribute, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Vector4 } from 'three';
import { clamp, hash2, lerp, noise2, Rng } from '../core/math.ts';
import { mats } from '../gfx/materials.ts';
import type { Auto } from '../actors/auto.ts';
import type { Person } from '../actors/person.ts';
import type { Player } from '../actors/player.ts';
import { T, type Ground } from './ground.ts';
import type { Inst } from './layout.ts';
import { CELL, N, X0, Z0 } from './map.ts';
import { PREFABS } from './prefabs.ts';
import { RastroGrama } from './rastroGrama.ts';
import type { Terrain } from './terrain.ts';

type Soil = Pick<Terrain, 'y' | 'mask'>;
type Building = Pick<Inst, 'x' | 'z' | 'n' | 'r' | 's'>;
type GrassDetail = 'baixo' | 'medio' | 'alto';
const density = {
  baixo: { blades: 3, radius: 2, perSide: 10 },
  medio: { blades: 5, radius: 2, perSide: 12 },
  alto: { blades: 7, radius: 4, perSide: 15 },
};

/** Trade two long shoots for six shorter ones, with the original triangle
 * budget. Separate their roots and roll the upper edge of each long blade. */
function tuft(count: number) {
  const rng = new Rng(842), pos: number[] = [], uv: number[] = [], stem: number[] = [], idx: number[] = [];
  for (let i = 0; i < count + 4; i++) {
    const short = i >= count - 2;
    const a = i * 2.4 + rng.range(-.25, .25), c = Math.cos(a), s = Math.sin(a);
    const width = rng.range(.025, .049), twist = rng.range(-.77, .77);
    const lean = rng.range(.15, .57), h = (rng.range(.96, 1.28) - lean * .37) * (short ? rng.range(.45, .78) : 1);
    const base = short ? rng.range(.19, .36) : rng.range(.04, .19);
    const vertex = (t: number, side: number) => {
      const r = base + h * lean * t * (.16 + .84 * t), w = width * side * (1 - .53 * t);
      pos.push(c * r - Math.sin(a + twist * t) * w, t * h, s * r + Math.cos(a + twist * t) * w);
      uv.push(i / (count + 4), t);
      stem.push(c * base - s * w, s * base + c * w, side);
    };
    const k = pos.length / 3;
    vertex(0, -1); vertex(0, 1);
    if (!short) { vertex(.58, -1); vertex(.58, 1); }
    vertex(1, 0);
    idx.push(k, k + 1, k + 2);
    if (!short) idx.push(k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setAttribute('aStem', new BufferAttribute(new Float32Array(stem), 3));
  g.setIndex(idx);
  return g;
}

// Positions are deterministic. Walkable surfaces can veto the exact same
// roots at load time as would be tested during play, one bit per root.
const rootU = (a: number, ix: number, iz: number, n: number) => (a + hash2(ix + 179, iz)) / n;
const rootV = (b: number, ix: number, iz: number, n: number) => (b + hash2(ix, iz - 97)) / n;

/** The biome grid alone misses narrow steps and paths. Retain the height
 * planes for raised lawns. Paving, stairs and buildings need only a mask. */
function footprints(ground: Pick<Ground, 'chunks'>, buildings: Building[], bio: Uint8Array, n: number) {
  const cells = new Map<number, number>(), links: number[] = [0, 0], planes: number[] = [], stride = N + 1;
  // Each occupied cell has one lawn list head and a packed exclusion mask.
  // Record zero is shared by every empty cell in the countryside.
  const words = 1 + Math.ceil(n * n / 32);
  let blocked = new Uint32Array(2048 * words);
  function slot(k: number) {
    const old = cells.get(k);
    if (old !== undefined) return old;
    const head = (cells.size + 1) * words;
    if (head === blocked.length) {
      const next = new Uint32Array(blocked.length * 2);
      next.set(blocked);
      blocked = next;
    }
    cells.set(k, head);
    return head;
  }
  function triangle(p: number[], a: number, b: number, c: number, lawn: boolean) {
    const x = p[a], z = p[a + 2], u = p[b] - x, v = p[b + 2] - z, r = p[c] - x, s = p[c + 2] - z;
    const det = u * s - v * r;
    if (Math.abs(det) < 1e-5) return;
    const pad = lawn ? 0 : .2;
    const i0 = Math.max(0, Math.floor((x + Math.min(0, u, r) - pad - X0) / CELL));
    const i1 = Math.min(N - 1, Math.floor((x + Math.max(0, u, r) + pad - X0) / CELL));
    const j0 = Math.max(0, Math.floor((z + Math.min(0, v, s) - pad - Z0) / CELL));
    const j1 = Math.min(N - 1, Math.floor((z + Math.max(0, v, s) + pad - Z0) / CELL));
    const ax = Math.fround(x), az = Math.fround(z);
    const mx = Math.fround(s / det), mz = Math.fround(-r / det);
    const lx = Math.fround(-v / det), lz = Math.fround(u / det);
    const d = pad / Math.abs(det);
    const minM = Math.fround(-d * Math.hypot(s, r)), minL = Math.fround(-d * Math.hypot(v, u));
    const maxSum = Math.fround(1 + d * Math.hypot(u - r, v - s));
    // Reject whole cells on the far side of an edge before visiting roots.
    const mReach = CELL * (Math.max(0, mx) + Math.max(0, mz));
    const lReach = CELL * (Math.max(0, lx) + Math.max(0, lz));
    const sReach = CELL * (Math.min(0, mx + lx) + Math.min(0, mz + lz));
    const step = CELL / n, sx = mx + lx, sz = mz + lz;
    let f = -1;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * stride + i, q = k * 4 + 2;
      if (!(bio[q] || bio[q + 4] || bio[q + stride * 4] || bio[q + stride * 4 + 4])) continue;
      const ox = X0 + i * CELL - ax, oz = Z0 + j * CELL - az;
      const m0 = mx * ox + mz * oz, l0 = lx * ox + lz * oz;
      if (m0 + mReach < minM || l0 + lReach < minL || m0 + l0 + sReach > maxSum) continue;
      const head = slot(k);
      if (lawn) {
        if (f < 0) {
          f = planes.length;
          planes.push(ax, az, mx, mz, lx, lz, p[a + 1], p[b + 1] - p[a + 1], p[c + 1] - p[a + 1]);
        }
        const prev = blocked[head];
        blocked[head] = links.length;
        links.push(prev, f);
        continue;
      }
      // Clip each row to the three half planes. Widen by a subcell's
      // support in each direction before testing the exact jittered point.
      for (let row = 0; row < n; row++) {
        const h = row * step;
        const a = minM - m0 - mz * h - mReach / n;
        const b = minL - l0 - lz * h - lReach / n;
        const c = maxSum - m0 - l0 - sz * h - sReach / n;
        let left = 0, right = n - 1;
        if (mx > 0) left = Math.max(left, a / (mx * step));
        else if (mx < 0) right = Math.min(right, a / (mx * step));
        else if (a > 0) continue;
        if (lx > 0) left = Math.max(left, b / (lx * step));
        else if (lx < 0) right = Math.min(right, b / (lx * step));
        else if (b > 0) continue;
        if (sx < 0) left = Math.max(left, c / (sx * step));
        else if (sx > 0) right = Math.min(right, c / (sx * step));
        else if (c < 0) continue;
        for (let col = Math.ceil(left); col <= right; col++) {
          const bit = row * n + col, word = head + 1 + (bit >>> 5), mask = 1 << (bit & 31);
          if (blocked[word] & mask) continue;
          const ix = i * n + col, iz = j * n + row;
          const dx = X0 + (i + rootU(col, ix, iz, n)) * CELL - ax;
          const dz = Z0 + (j + rootV(row, ix, iz, n)) * CELL - az;
          const m = mx * dx + mz * dz, l = lx * dx + lz * dz;
          if (m >= minM && l >= minL && m + l <= maxSum) blocked[word] |= mask;
        }
      }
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
  return { cells, blocked: blocked.slice(0, (cells.size + 1) * words),
    next: new Uint32Array(links), plane: new Float32Array(planes) };
}

/** A single instanced draw. Only rebuild the roots when entering a new terrain
 * cell. The seed belongs to the world, so old and new patches match exactly. */
export class Grass extends Mesh<InstancedBufferGeometry> {
  private roots: InstancedBufferAttribute;
  private slopes: InstancedBufferAttribute;
  private rastro: RastroGrama;
  private faces: ReturnType<typeof footprints>;
  private bio: Uint8Array;
  private ter: Soil;
  private radius: number;
  private perSide: number;
  private lastX = NaN;
  private lastZ = NaN;

  constructor(ter: Soil, ground: Pick<Ground, 'chunks'>, buildings: Building[], bio: Uint8Array, detail: GrassDetail, a2c: boolean) {
    const mat = mats.grass(a2c);
    const { blades, radius, perSide } = density[detail];
    super(tuft(blades), mat);
    this.frustumCulled = false;
    this.bio = bio;
    this.ter = ter;
    this.faces = footprints(ground, buildings, bio, perSide);
    this.radius = radius;
    this.perSide = perSide;
    const n = this.perSide * (2 * this.radius + 1), far = CELL * this.radius;
    mat.uniforms.uGr = { value: new Vector4(far * .64, far, 0, 0) };
    this.roots = new InstancedBufferAttribute(new Float32Array(n * n * 4), 4).setUsage(DynamicDrawUsage);
    this.slopes = new InstancedBufferAttribute(new Int8Array(n * n * 2), 2, true).setUsage(DynamicDrawUsage);
    this.rastro = new RastroGrama(n, this.perSide);
    this.geometry.setAttribute('iRoot', this.roots);
    this.geometry.setAttribute('iSlope', this.slopes);
    this.geometry.setAttribute('iBend', this.rastro.dobra);
    this.geometry.instanceCount = 0;
  }

  contato(t: number, jogador: Pick<Player, 'me' | 'walker'>, pessoas: readonly Person[], autos: readonly Auto[]) {
    if (this.visible && this.geometry.instanceCount) this.rastro.atualizar(t, this.roots, this.radius * CELL + 1, jogador, pessoas, autos);
  }

  update(eye: { x: number; z: number }) {
    const cx = Math.floor((eye.x - X0) / CELL), cz = Math.floor((eye.z - Z0) / CELL);
    if (!this.visible || (cx === this.lastX && cz === this.lastZ)) return;
    this.lastX = cx; this.lastZ = cz;
    this.rastro.remontar();
    const { radius, perSide: n, bio, roots, slopes, ter } = this, stride = N + 1;
    const { cells, blocked, next, plane } = this.faces;
    let count = 0;
    for (let j = Math.max(0, cz - radius); j <= Math.min(N - 1, cz + radius); j++)
      for (let i = Math.max(0, cx - radius); i <= Math.min(N - 1, cx + radius); i++) {
        const k = j * stride + i, q = k * 4 + 2, p = q + stride * 4;
        if (!(bio[q] || bio[q + 4] || bio[p] || bio[p + 4])) continue;
        const head = cells.get(k) ?? 0;
        const x0 = X0 + i * CELL, z0 = Z0 + j * CELL;
        const h00 = ter.y(x0,z0), h10 = ter.y(x0 + CELL,z0);
        const h01 = ter.y(x0,z0 + CELL), h11 = ter.y(x0 + CELL,z0 + CELL);
        for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
          const bit = b * n + a;
          if (blocked[head + 1 + (bit >>> 5)] & (1 << (bit & 31))) continue;
          const ix = i * n + a, iz = j * n + b;
          const u = rootU(a, ix, iz, n), v = rootV(b, ix, iz, n);
          const density = lerp(lerp(bio[q], bio[q + 4], u), lerp(bio[p], bio[p + 4], u), v) / 255;
          if (hash2(ix, iz) >= density * 1.18) continue;
          const x = X0 + (i + u) * CELL, z = Z0 + (j + v) * CELL;
          let y = -Infinity, dx = 0, dz = 0;
          for (let link = blocked[head]; link; link = next[link]) {
            const f = next[link + 1], a = x - plane[f], b = z - plane[f + 1];
            const m = plane[f + 2] * a + plane[f + 3] * b, l = plane[f + 4] * a + plane[f + 5] * b;
            if (m < 0 || l < 0 || m + l > 1) continue;
            const h = plane[f + 6] + m * plane[f + 7] + l * plane[f + 8];
            if (h <= y) continue;
            y = h;
            dx = plane[f + 2] * plane[f + 7] + plane[f + 4] * plane[f + 8];
            dz = plane[f + 3] * plane[f + 7] + plane[f + 5] * plane[f + 8];
          }
          const lawn = y !== -Infinity;
          // The terrain mesh dips under roads. Keep the entire boundary
          // triangle clear so a root cannot hover over that transition.
          if (!lawn) {
            if (ter.mask[k] || ter.mask[k + stride + 1] || ter.mask[k + (u > v ? 1 : stride)]) continue;
            y = ter.y(x, z);
            if (y <= .1) continue;
            dx = (u > v ? h10 - h00 : h11 - h01) / CELL;
            dz = (u > v ? h11 - h10 : h01 - h00) / CELL;
          }
          const patch = lawn ? .5 : noise2(x * .52, z * .52);
          const height = (lawn ? .18 : .275 + density * .20) * (.49 + .48 * hash2(iz, ix) + .35 * patch);
          this.rastro.raiz(ix, iz, count);
          // Two signed bytes keep the outer shoots on the same inclined
          // triangle as the root, even on a raised or sloping lawn.
          slopes.setXY(count, clamp(dx,-1,1), clamp(dz,-1,1));
          roots.setXYZW(count++, x, y, z, height);
        }
      }
    this.geometry.instanceCount = count;
    for (const attrib of [roots, slopes]) {
      attrib.clearUpdateRanges();
      if (count) { attrib.addUpdateRange(0, count * attrib.itemSize); attrib.needsUpdate = true; }
    }
  }
}

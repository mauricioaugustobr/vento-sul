import { Data3DTexture, LinearFilter, RedFormat, RepeatWrapping, UnsignedByteType } from 'three';
import { Rng, sat } from '../core/math.ts';

// All three axes repeat, even in a reflection probe. Use the same seed
// and cell counts on phones and PCs so lowering the resolution cannot
// move a shadow or change the weather.
const ease = (t: number) => t * t * (3 - 2 * t);

// Every axis uses the same grid. Compute the weights once per octave,
// then interpolate an entire row before expanding it into texels.
function axis(n: number, side: number) {
  const index = new Uint16Array(side), blend = new Float64Array(side);
  for (let i = 0; i < side; i++) {
    const u = (i + .5) * n / side;
    index[i] = Math.floor(u);
    blend[i] = ease(u - index[i]);
  }
  return { index, blend };
}

/** A broad weather front broken up by smaller convective cells. The unused
 * alpha of detail layer 1 carries the column density on all surfaces. */
export function cobertura(out: Uint8Array, side: number) {
  const rng = new Rng(1819), area = side * side, field = new Float32Array(area);
  for (const [n, weight] of [[5, .49], [11, .46], [24, .29], [52, .14], [109, .06]]) {
    const grid = Float32Array.from({length: n * n}, () => rng.next() - .5);
    const { index, blend } = axis(n, side);
    const values = new Float64Array(n + 1);
    for (let y = 0; y < side; y++) {
      const j = index[y], b = blend[y];
      const row = j * n, next = (j + 1) % n * n;
      for (let i = 0; i < n; i++) values[i] = grid[row + i] * (1 - b) + grid[next + i] * b;
      values[n] = values[0];
      for (let x = 0; x < side; x++) {
        const i = index[x], a = blend[x];
        field[y * side + x] += (values[i] * (1 - a) + values[i + 1] * a) * weight;
      }
    }
  }
  // Round the edges, with a different centre and radius for each updraft.
  const n = 21;
  const cells = Float32Array.from({length: 3 * n * n}, () => rng.next());
  // A halo removes two modulo operations per neighbour per pixel.
  const padded = new Float64Array(3 * (n + 2) ** 2);
  for (let b = -1; b <= n; b++) for (let a = -1; a <= n; a++) {
    const k = 3 * ((a + n) % n + n * ((b + n) % n));
    const t = 3 * (a + 1 + (b + 1) * (n + 2));
    padded[t] = a + cells[k];
    padded[t + 1] = b + cells[k + 1];
    padded[t + 2] = .73 + cells[k + 2];
  }
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const u = (x + .5) * n / side, v = (y + .5) * n / side;
    const i = Math.floor(u), j = Math.floor(v);
    let near = 1;
    for (let b = j; b <= j + 2; b++) for (let a = i; a <= i + 2; a++) {
      const k = 3 * (a + (n + 2) * b);
      const dx = u - padded[k], dy = v - padded[k + 1];
      near = Math.min(near, (dx * dx + dy * dy) * padded[k + 2]);
    }
    const p = y * side + x;
    out[(area + p) * 4 + 3] = Math.round(255 * sat(.47 + field[p] * .83 + .21 * (.28 - near)));
  }
}

/** Tileable 3D erosion field, 256 KiB, once per session outside recovery.
 * It is sampled only by the visible sky, never by geometry or cube faces. */
export function volumeNuvens() {
  const side = 64, size = side ** 3, rng = new Rng(719);
  const field = new Float32Array(size);
  for (const [n, weight] of [[4, .86], [8, .51], [16, .28], [32, .16]]) {
    const grid = Float32Array.from({length: n ** 3}, () => rng.next() - .5);
    const { index, blend } = axis(n, side);
    const frac = new Float32Array(blend), values = new Float64Array(n + 1);
    for (let z = 0; z < side; z++) {
      const l0 = index[z] * n * n, l1 = ((index[z] + 1) % n) * n * n;
      for (let y = 0; y < side; y++) {
        const j = index[y] * n, k = ((index[y] + 1) % n) * n;
        const a = (1 - frac[y]) * (1 - frac[z]), b = frac[y] * (1 - frac[z]);
        const c = (1 - frac[y]) * frac[z], d = frac[y] * frac[z];
        for (let i = 0; i < n; i++) values[i] = a * grid[l0 + j + i] + b * grid[l0 + k + i]
          + c * grid[l1 + j + i] + d * grid[l1 + k + i];
        values[n] = values[0];
        for (let x = 0; x < side; x++) {
          const i = index[x];
          field[(z * side + y) * side + x] += weight * (values[i] * (1 - frac[x]) + values[i + 1] * frac[x]);
        }
      }
    }
  }
  const bytes = new Uint8Array(size);
  for (let i = 0; i < size; i++) bytes[i] = Math.round(255 * sat(.5 + field[i]));
  const t = new Data3DTexture(bytes, side, side, side);
  t.format = RedFormat;
  t.type = UnsignedByteType;
  t.magFilter = t.minFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

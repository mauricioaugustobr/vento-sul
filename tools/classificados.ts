// node tools/classificados.ts [br001 br002 ...]
// A tiny offline studio for the phone. The pictures use the game's
// finished meshes, paint colours and wheels, with no browser or GPU.
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { COR_PINCA } from '../src/physics/esportivos.ts';
import { ANUNCIOS } from '../src/game/classificados.ts';
import { parseGLB, type Geo } from '../src/gfx/glb.ts';
import type { Model } from '../src/physics/specs.ts';
import models from '../src/physics/models.json' with { type: 'json' };

const dir = fileURLToPath(new URL('../public/assets/', import.meta.url));
const stride = 6;
const sat = (v: number) => Math.max(0, Math.min(1, v));
const yaw = 1.01, pitch = .235, sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
const eye = [sy * cp, sp, cy * cp];
const read = (id: string, group = 'v') => {
  const b = readFileSync(dir + group + '/' + id + '.glb');
  return parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
};
const wheels = await read('wheels');

/** Orthographic three-quarter view. Project the corners and shade them
 * before rasterization. Glazed areas reflect two wide studio panels. */
function project(g: Geo, paint: number[], origin: number[], scale: number[]) {
  const p = new Float32Array(g.nv * stride), { pos, nor, pbr, col } = g;
  for (let i = 0; i < g.nv; i++) {
    const j = 3 * i, k = 4 * i, a = stride * i, kind = pbr[k + 2];
    const x = pos[j] * scale[0] + origin[0], y = pos[j + 1] * scale[1] + origin[1], z = pos[j + 2] * scale[2] + origin[2];
    const front = sy * x + cy * z;
    p[a] = cy * x - sy * z;
    p[a + 1] = sp * front - cp * y;
    p[a + 2] = cp * front + sp * y;
    const nx = nor[k] / scale[0], ny = nor[k + 1] / scale[1], nz = nor[k + 2] / scale[2];
    const n = 1 / (Math.hypot(nx, ny, nz) || 1), u = nx * n, v = ny * n, w = nz * n;
    const ao = col[k + 3] / 255, metal = pbr[k + 1] / 255, rough = pbr[k] / 255;
    const facing = sat(u * eye[0] + v * eye[1] + w * eye[2]);
    const h = 2 * v * facing - sp, side = 2 * u * facing - eye[0];
    const sky = sat((h + .32) * 1.7), key = sat(.12 * u + .79 * v + .63 * w);
    const diffuse = (.75 + key * .45 + .12 * v) * (.46 + .54 * ao);
    const strip = sat(1 - Math.abs(h - .19) * 6) + .7 * sat(1 - Math.abs(side + .65) * 9);
    const shine = (1 - rough) ** 2 * (sky * 53 + strip * 145 + 65 * (1 - facing) ** 3);
    const rgb = paint[kind - 1];
    for (let c = 0; c < 3; c++) {
      const base = col[k + c] * (rgb === undefined ? 1 : ((rgb >> (16 - 8 * c)) & 255) / 255);
      const lit = base * diffuse * (1 - .54 * metal) + (shine + metal * (sky * 85 + strip * 55)) * (.5 + .5 * ao);
      p[a + c + 3] = kind === 3 ? 20 + 8 * c + sky * (50 + 10 * c) + strip * 45 : kind === 4 ? Math.max(185 + c * 10, lit) : lit;
    }
  }
  return { p, idx: g.idx };
}

function draw(car: ReturnType<typeof project>[], width: number) {
  const W = width * 3, H = W / 2;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (const { p } of car) for (let j = 0; j < p.length; j += stride) {
    left = Math.min(left, p[j]); right = Math.max(right, p[j]);
    top = Math.min(top, p[j + 1]); bottom = Math.max(bottom, p[j + 1]);
  }
  const size = Math.min(W * .97 / (right - left), H * .94 / (bottom - top));
  const depth = new Float32Array(W * H).fill(-Infinity), img = new Uint8ClampedArray(W * H * 4);
  for (const { p, idx } of car) {
    for (let j = 0; j < p.length; j += stride) {
      p[j] = W / 2 + (p[j] - (left + right) / 2) * size;
      p[j + 1] = H / 2 + (p[j + 1] - (top + bottom) / 2) * size;
    }
    for (let j = 0; j < idx.length; j += 3) {
      const a = stride * idx[j], b = stride * idx[j + 1], c = stride * idx[j + 2];
      const x0 = p[a], x1 = p[b], x2 = p[c], y0 = p[a + 1], y1 = p[b + 1], y2 = p[c + 1];
      const d = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(d) < 1e-5) continue;
      const xmin = Math.ceil(Math.min(x0, x1, x2)), xmax = Math.floor(Math.max(x0, x1, x2));
      const ymin = Math.ceil(Math.min(y0, y1, y2)), ymax = Math.floor(Math.max(y0, y1, y2));
      for (let y = ymin; y <= ymax; y++) for (let x = xmin; x <= xmax; x++) {
        const v = ((x - x0) * (y2 - y0) - (x2 - x0) * (y - y0)) / d;
        const w = ((x1 - x0) * (y - y0) - (x - x0) * (y1 - y0)) / d, u = 1 - v - w;
        if (u < 0 || v < 0 || w < 0) continue;
        const k = y * W + x, z = u * p[a + 2] + v * p[b + 2] + w * p[c + 2];
        if (z <= depth[k]) continue;
        depth[k] = z;
        for (let i = 0; i < 3; i++) img[k * 4 + i] = u * p[a + 3 + i] + v * p[b + 3 + i] + w * p[c + 3 + i];
        img[k * 4 + 3] = 255;
      }
    }
  }
  return sharp(Buffer.from(img.buffer), { raw: { width: W, height: H, channels: 4 } }).resize(width).webp({ quality: 88 });
}

async function shot(key: string) {
  const [id, kit] = key.split('+'), m = (models as unknown as Record<string, Model>)[id];
  const parts = (await read(id)).filter(g => g.lod === 0 && g.name !== 'box' &&
    (g.name.startsWith('kit_') ? g.name === 'kit_' + kit : g.name !== 'carga' || kit === 'escada'));
  const car = parts.map(g => project(g, ANUNCIOS[key].cores, g.ex.pivot ?? [0, 0, 0], [1, 1, 1]));
  if (kit === 'escada') {
    // The ladder is a prop, carried horizontally as in Escadas.lying.
    for (const g of await read('escada', 'b')) if (!g.lod) {
      for (const [v, step] of [[g.pos, 3], [g.nor, 4]] as const) {
        for (let i = 0; i < v.length; i += step) {
          v[i] = -v[i];
          const h = v[i + 1]; v[i + 1] = v[i + 2]; v[i + 2] = h;
        }
      }
      car.push(project(g, [], [0, 1.604, g.name === 'escada_b' ? -3.13 : -2.83], [1, 1, 1]));
    }
  }
  if (m.wheel) {
    const rim = wheels.find(g => g.name === m.wheel && g.lod === 0)!;
    const cor = COR_PINCA[m.wheel], pinca = cor !== undefined ? wheels.find(g => g.name === 'pinca' && !g.lod) : undefined;
    const hubs = m.axles?.flatMap(z => [[m.track!, m.wr!, z], [-m.track!, m.wr!, z]]) ?? m.wheels!;
    for (const hub of hubs) {
      const sign = hub[0] < 0 ? -1 : 1;
      car.push(project(rim, [0xaaaaaa, 0x202022], hub, [m.ww! * sign, m.wr!, m.wr! * sign]));
      if (pinca) car.push(project(pinca, [cor!, 0x202022], hub, [m.ww! * sign, m.wr! * sign, m.wr!]));
    }
  }
  // A ficha dos esportivos mostra a imagem ampliada, inclusive em telas de alta densidade.
  await draw(car, ANUNCIOS[key].tipo === 'esportivo' ? 768 : 192).toFile(dir + 'classificados/' + key + '.webp');
}

mkdirSync(dir + 'classificados', { recursive: true });
const ids = process.argv.slice(2);
for (const key of ids.length ? ids : Object.keys(ANUNCIOS)) await shot(key);

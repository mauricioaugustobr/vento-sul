// Top-down picture of the generated city: node tools/layoutview.ts out.png [x0 z0 x1 z1]
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { Layout, PREFABS } from '../src/world/layout.ts';
import { X0, Z0, SIZE } from '../src/world/map.ts';
import sharp from 'sharp';
const net = new RoadNet(), ter = new Terrain(net), t0 = performance.now(), L = new Layout(net, ter), t1 = performance.now();
const [out, ...v] = process.argv.slice(2), box = v.length >= 4 ? v.slice(0, 4).map(Number) : [X0, Z0, X0 + SIZE, Z0 + SIZE], W = 1500, k = W / (box[2] - box[0]), H = Math.round((box[3] - box[1]) * k), px = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = box[0] + i / k, z = box[1] + j / k, h = ter.y(x, z), s = ter.y(x + 4, z) - ter.y(x - 4, z) + ter.y(x, z + 4) - ter.y(x, z - 4), o = (j * W + i) * 3; const c = h < 0 ? [60, 110, 150] : ter.kindAt(x, z) === 0 && h < 4 && ter.shore(x, z) < 60 ? [226, 208, 160] : [120, 150, 95], q = h < 0 ? 1 : 1 - s * 0.05; for (let a = 0; a < 3; a++) px[o + a] = Math.max(0, Math.min(255, c[a] * q)); }
const P = (p: number[][]) => p.map((q) => `${((q[0] - box[0]) * k).toFixed(1)},${((q[1] - box[1]) * k).toFixed(1)}`).join(' '), inb = (x: number, z: number, m = 30) => x > box[0] - m && x < box[2] + m && z > box[1] - m && z < box[3] + m;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
for (const b of L.blocks) svg += `<polygon points="${P(b.poly)}" fill="#d8d2c4"/><polygon points="${P(b.inner)}" fill="${{ centro: '#c8c8c8', velha: '#d9c9a9', vila: '#b9d0a8', orla: '#d6cdb8', sope: '#c9c4b4', marina: '#cbd3d6', parque: '#8fbf7a', praca: '#e0cfae' }[b.zone]}"/>`;
for (const e of net.edges) { const a: number[][] = [], b: number[][] = []; for (let s = 0; ; s = Math.min(s + 5, e.len)) { a.push(net.at(e.id * 2, s, e.hw)); b.push(net.at(e.id * 2, s, -e.hw)); if (s >= e.len) break; } svg += `<polygon points="${P([...a, ...b.reverse()])}" fill="#4a4a50"/>`; }
for (const s of L.strips) svg += `<polyline points="${P(s.p)}" fill="none" stroke="${s.kind === 'escada' ? '#ddd' : '#555'}" stroke-width="${s.w * k}"/>`;
for (const s of L.piers) { const x2 = s.x + Math.sin(s.r) * s.len, z2 = s.z + Math.cos(s.r) * s.len; svg += `<polyline points="${P([[s.x, s.z], [x2, z2]])}" stroke="#a87" stroke-width="${s.w * k}"/>`; }
for (const i of L.inst) { if (!inb(i.x, i.z)) continue; const m = PREFABS[i.n], c = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => L.local(i, (a * m.w * i.s) / 2, (b * m.d * i.s) / 2)), f = L.local(i, 0, (m.d * i.s) / 2); svg += `<polygon points="${P(c)}" fill="#${(i.c1 & 0xffffff).toString(16).padStart(6, '0')}" stroke="#222" stroke-width=".7"/><circle cx="${(f[0] - box[0]) * k}" cy="${(f[1] - box[1]) * k}" r="${Math.min(3, k)}" fill="red"/>`; }
for (const i of L.plants) if (inb(i.x, i.z)) svg += `<circle cx="${(i.x - box[0]) * k}" cy="${(i.z - box[1]) * k}" r="${Math.max(0.8, PREFABS[i.n].w * i.s * k * 0.4)}" fill="#2f7a3a" fill-opacity=".55"/>`;
for (const p of L.parked) if (inb(p.x, p.z)) svg += `<polygon points="${P([[-0.9, 2.2], [0.9, 2.2], [0.9, -2.2], [-0.9, -2.2]].map(([a, b]) => L.local(p, a, b)))}" fill="#36c"/>`;
for (const [n, p] of Object.entries(L.spots)) if (inb(p.x, p.z) && !/ponto|viatura/.test(n)) svg += `<circle cx="${(p.x - box[0]) * k}" cy="${(p.z - box[1]) * k}" r="3" fill="#f0f"/><text x="${(p.x - box[0]) * k + 5}" y="${(p.z - box[1]) * k + 4}" font-size="12" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width=".35">${n}</text>`;
svg += '</svg>'; await sharp(px, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(out);
const cnt: Record<string, number> = {}; for (const i of [...L.inst, ...L.plants]) cnt[i.n] = (cnt[i.n] ?? 0) + 1; console.log((t1 - t0) | 0, 'ms', 'inst', L.inst.length, 'plants', L.plants.length, 'parked', L.parked.length, 'signals', L.signals.length); console.log(Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([a, b]) => a + ':' + b).join(' '));

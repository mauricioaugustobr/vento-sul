// Draws the generated map to an SVG/PNG for review: node tools/mapview.ts out.png [x0 z0 x1 z1]
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { coastline, X0, Z0, SIZE, PLACES } from '../src/world/map.ts';
import { abreCidade } from '../src/world/cidades/index.ts';
import sharp from 'sharp';
await abreCidade(process.env.CIDADE ?? 'saotelmo');
const t0 = performance.now(); const net = new RoadNet(); const t1 = performance.now(); const ter = new Terrain(net); const t2 = performance.now();
const [out, ...v] = process.argv.slice(2), box = v.length >= 4 ? v.slice(0, 4).map(Number) : [X0, Z0, X0 + SIZE, Z0 + SIZE], W = 1500, k = W / (box[2] - box[0]), H = Math.round((box[3] - box[1]) * k), px = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = box[0] + i / k, z = box[1] + j / k, h = ter.y(x, z), s = ter.y(x + 4, z) - ter.y(x - 4, z) + ter.y(x, z + 4) - ter.y(x, z - 4), o = (j * W + i) * 3; let c = h < 0 ? [40 + Math.max(-16, h) * 1.5 + 30, 90 + Math.max(-16, h) * 3, 140 + Math.max(-16, h) * 3] : ter.shore(x, z) < 60 && ter.kindAt(x, z) === 0 && h < 4 ? [226, 208, 160] : [110 + h * 0.5, 145 + h * 0.2, 90 + h * 0.4]; const q = h < 0 ? 1 : 1 - s * 0.055; for (let a = 0; a < 3; a++) px[o + a] = Math.max(0, Math.min(255, c[a] * q)); }
const P = (p: number[][]) => p.map((q) => `${((q[0] - box[0]) * k).toFixed(1)},${((q[1] - box[1]) * k).toFixed(1)}`).join(' ');
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
for (const f of net.faces) if (f.block) svg += `<polygon points="${P(f.poly)}" fill="#cfcac0" stroke="#666" stroke-width=".5"/><polygon points="${P(f.inner)}" fill="#b9d0a8" stroke="none"/>`;
for (const e of net.edges) { const a: number[][] = [], b: number[][] = []; for (let s = e.trim[0]; ; s = Math.min(s + 5, e.len - e.trim[1])) { a.push(net.at(e.id * 2, s, e.hw)); b.push(net.at(e.id * 2, s, -e.hw)); if (s >= e.len - e.trim[1]) break; } svg += `<polygon points="${P([...a, ...b.reverse()])}" fill="${e.bridge ? '#d06030' : '#4a4a50'}"/>`; }
for (const n of net.nodes) { let h = n.out[0].he ^ 1; const p: number[][] = []; for (let i = 0; i < n.out.length; i++) { const c = net.corners[h], e = net.edges[h >> 1]; p.push(net.at(h, e.len - net.trimEnd(h), e.hw), net.at(h, e.len - c.s1, e.hw), ...c.arc, net.at(c.nx, c.s2, net.edges[c.nx >> 1].hw), net.at(c.nx, net.trimStart(c.nx), net.edges[c.nx >> 1].hw)); h = c.nx ^ 1; } svg += `<polygon points="${P(p)}" fill="${n.sig ? '#6a5a5a' : '#5a5a60'}"/>`; }
if (k > 1.2) { for (const l of net.lanes) { const p: number[][] = []; for (let i = 0; i < l.p.length; i += 3) p.push([l.p[i], l.p[i + 2]]); svg += `<polyline points="${P(p)}" fill="none" stroke="${l.edge < 0 ? '#ff0' : '#0ff'}" stroke-width=".8"/>`; } for (const w of net.walks) svg += `<polyline points="${P(w.p)}" fill="none" stroke="${w.cross >= 0 ? '#f0f' : '#f55'}" stroke-width=".8"/>`; }
for (const q of Object.values(PLACES)) svg += `<circle cx="${(q.x - box[0]) * k}" cy="${(q.z - box[1]) * k}" r="4" fill="red"/><text x="${(q.x - box[0]) * k + 6}" y="${(q.z - box[1]) * k + 4}" font-size="13" font-family="sans-serif" fill="#fff" stroke="#000" stroke-width=".3">${q.n}</text>`;
void coastline; svg += '</svg>';
await sharp(px, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svg) }]).png().toFile(out);
console.log('net', (t1 - t0) | 0, 'ms terrain', (t2 - t1) | 0, 'ms', 'nodes', net.nodes.length, 'edges', net.edges.length, 'faces', net.faces.length, 'blocks', net.faces.filter((f) => f.block).length, 'lanes', net.lanes.length, 'walks', net.walks.length, 'km', (net.edges.reduce((a, e) => a + e.len, 0) / 1000).toFixed(1));
let mg = 0; for (const e of net.edges) for (let i = 1; i < e.y.length; i++) { const g = Math.abs(e.y[i] - e.y[i - 1]) / (e.s[i] - e.s[i - 1]); if (g > 0.2) console.log('steep', e.name, g.toFixed(2), e.p[i].map(Math.round)); mg = Math.max(mg, g); } console.log('max grade', mg.toFixed(3));

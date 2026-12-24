// Turns the meshes of tools/people/build.py into game files: three levels of detail per character, quantised and compressed,
// plus the texture layers as WebP in two sizes. Usage: node tools/people/lod.mjs [ids...] [--tex]
import { Document, NodeIO, Logger, Verbosity } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder, prune } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier as S } from 'meshoptimizer';
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..'), raw = join(here, '.cache/raw'), out = join(root, 'public/assets/p');
await Promise.all([MeshoptEncoder.ready, S.ready]); mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
/** Per group: most triangles and largest error (metres) for each level. */
const PLAN = { skin: [[14000, 0.00012], [1900, 0.004], [420, 0.02]], cloth: [[9000, 0.0006], [2300, 0.005], [620, 0.025]], hair: [[8200, 0.0004], [1100, 0.008], [300, 0.03]], eye: [[420, 0.0003], [72, 0.004], [16, 0.02]], lash: [[340, 0.0003], [56, 0.004], [0, 1]], gear: [[5200, 0.0003], [2100, 0.003], [420, 0.015]] };
/** What the simplified models do with a surface that lies under another one: how far it moves in (metres). */
const TUCK = [0, 0.007, 0.014], REACH = 0.03, STRIP = 0.026;

/** Layers: 0 = in sight, 1 = just under a garment or a piece of gear, 2 = well under it (never seen, so left out of the simplified models). */
function covered(d) {
  const part = new Int16Array(d.idx.length / 3), rank = { skin: 0, cloth: 1, gear: 2 }, kind = []; let o = 0; d.groups.forEach(([g, n], i) => { part.fill(i, o, o + n); kind.push(rank[g] ?? -1); o += n; });
  const C = 0.03, key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, cells = new Map(), c = (v) => Math.floor(v / C), P = d.pos, T = d.idx;
  for (let t = 0; t < part.length; t++) { if (kind[part[t]] < 1) continue; const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, e = T[t * 3 + 2] * 3, lo = [0, 1, 2].map((k) => c(Math.min(P[a + k], P[b + k], P[e + k]) - 1e-4)), hi = [0, 1, 2].map((k) => c(Math.max(P[a + k], P[b + k], P[e + k]) + 1e-4)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), l = cells.get(k); l ? l.push(t) : cells.set(k, [t]); } }
  const of = new Int16Array(d.n).fill(-1); for (let t = 0; t < part.length; t++) for (let k = 0; k < 3; k++) of[T[t * 3 + k]] = part[t]; const out = new Uint8Array(d.n);
  const hit = (t, x, y, z, nx, ny, nz) => { const a = T[t * 3] * 3, b = T[t * 3 + 1] * 3, e = T[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[e] - P[a], vy = P[e + 1] - P[a + 1], vz = P[e + 2] - P[a + 2], hx = ny * vz - nz * vy, hy = nz * vx - nx * vz, hz = nx * vy - ny * vx, q = ux * hx + uy * hy + uz * hz; if (Math.abs(q) < 1e-12) return false; const f = 1 / q, sx = x - P[a], sy = y - P[a + 1], sz = z - P[a + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) return false; const kx = sy * uz - sz * uy, ky = sz * ux - sx * uz, kz = sx * uy - sy * ux, w = f * (nx * kx + ny * ky + nz * kz); if (w < 0 || u + w > 1) return false; const s = f * (vx * kx + vy * ky + vz * kz); return s > 0.0004 && s < REACH; };
  for (let i = 0; i < d.n; i++) { const p = of[i], k = kind[p]; if (p < 0 || k < 0 || k > 1) continue; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = d.nor[i * 3], ny = d.nor[i * 3 + 1], nz = d.nor[i * 3 + 2], seen = new Set(); for (const s of [0, 0.35, 0.7, 1]) seen.add(key(c(x + nx * REACH * s), c(y + ny * REACH * s), c(z + nz * REACH * s))); search: for (const q of seen) for (const t of cells.get(q) ?? []) { if (part[t] === p || kind[part[t]] < k) continue; if (hit(t, x, y, z, nx, ny, nz)) { out[i] = 1; break search; } } }
  // well under: nothing in sight of the same garment (or of the skin) within a strip along the opening
  const open = new Map(), S2 = STRIP; for (let i = 0; i < d.n; i++) { if (out[i] || of[i] < 0) continue; const k = key(Math.floor(P[i * 3] / S2), Math.floor(P[i * 3 + 1] / S2), Math.floor(P[i * 3 + 2] / S2)), l = open.get(k); l ? l.push(i) : open.set(k, [i]); }
  for (let i = 0; i < d.n; i++) { if (!out[i]) continue; const X = Math.floor(P[i * 3] / S2), Y = Math.floor(P[i * 3 + 1] / S2), Z = Math.floor(P[i * 3 + 2] / S2); let near = false; for (let x = -1; x < 2 && !near; x++) for (let y = -1; y < 2 && !near; y++) for (let z = -1; z < 2 && !near; z++) for (const j of open.get(key(X + x, Y + y, Z + z)) ?? []) if (kind[of[j]] === kind[of[i]] && Math.hypot(P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]) < S2) { near = true; break; } if (!near) out[i] = 2; }
  return out;
}

function level(d, L) {
  const idx = [], groups = new Map(); let o = 0; for (const [g, n] of d.groups) { const a = groups.get(g) ?? []; let part = d.idx.subarray(o, o + n * 3); if (L && (g === 'skin' || g === 'cloth')) part = part.filter((_, i) => { const t = o + i - (i % 3); return d.cov[d.idx[t]] < 2 || d.cov[d.idx[t + 1]] < 2 || d.cov[d.idx[t + 2]] < 2; }); a.push(part); groups.set(g, a); o += n * 3; }
  for (const [g, list] of groups) {
    const [max, err] = PLAN[g][L]; if (!max) continue; const src = new Uint32Array(list.reduce((s, a) => s + a.length, 0)); let k = 0; for (const a of list) { src.set(a, k); k += a.length; }
    const goal = Math.min(src.length, max * 3 - (max * 3) % 3), A = new Float32Array(d.n * 5); for (let i = 0; i < d.n; i++) { A[i * 5] = d.nor[i * 3]; A[i * 5 + 1] = d.nor[i * 3 + 1]; A[i * 5 + 2] = d.nor[i * 3 + 2]; A[i * 5 + 3] = d.uv[i * 2] * 4; A[i * 5 + 4] = d.uv[i * 2 + 1] * 4; }
    const w = L === 0 ? 0.35 : 0.2, [r] = S.simplifyWithAttributes(src, d.pos, 3, A, 5, [w, w, w, 0.5, 0.5], null, L === 0 && g !== 'gear' ? Math.min(goal, Math.floor(src.length * 0.2 / 3) * 3) : goal, err, ['ErrorAbsolute', ...(g === 'hair' && L ? [] : [])]); let res = r;
    if (L === 0 && res.length > goal) [res] = S.simplifyWithAttributes(src, d.pos, 3, A, 5, [w, w, w, 0.5, 0.5], null, goal, 0.01, ['ErrorAbsolute']);
    if (L > 0 && res.length > goal * 1.25) [res] = S.simplifyWithAttributes(src, d.pos, 3, A, 5, [0.05, 0.05, 0.05, 0.2, 0.2], null, goal, 0.2, ['ErrorAbsolute']);
    for (const i of res) idx.push(i);
  }
  return new Uint32Array(idx);
}
async function one(id) {
  const j = JSON.parse(readFileSync(join(raw, id + '.json'), 'utf8')), b = readFileSync(join(raw, id + '.bin')), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), get = (k, T) => new T(ab, j.buf[k][0], j.buf[k][1]);
  const d = { n: j.n, groups: j.groups, pos: get('pos', Float32Array), nor: get('nor', Float32Array), uv: get('uv', Float32Array), col: get('col', Uint8Array), pbr: get('pbr', Uint8Array), j: get('j', Uint8Array), w: get('w', Uint8Array), idx: get('idx', Uint32Array) };
  d.cov = covered(d); const doc = new Document(), buf = doc.createBuffer(), sc = doc.createScene(), tri = []; doc.setLogger(new Logger(Verbosity.ERROR));
  for (let L = 0; L < 3; L++) {
    const idx = level(d, L), map = new Int32Array(d.n).fill(-1); let m = 0; for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (map[v] < 0) map[v] = m++; idx[i] = map[v]; } tri.push(idx.length / 3);
    const pick = (a, s, T, U = T) => { const r = new U(m * s); for (let v = 0; v < d.n; v++) if (map[v] >= 0) for (let c = 0; c < s; c++) r[map[v] * s + c] = a[v * s + c]; return r; }, acc = (a, t, nrm = false) => doc.createAccessor().setArray(a).setType(t).setNormalized(nrm).setBuffer(buf);
    const p = doc.createPrimitive().setIndices(acc(m < 65536 ? new Uint16Array(idx) : idx, 'SCALAR')).setAttribute('POSITION', acc(pick(L ? d.pos.map((v, k) => (d.cov[(k / 3) | 0] ? v - d.nor[k] * TUCK[L] : v)) : d.pos, 3, Float32Array), 'VEC3')).setAttribute('NORMAL', acc(pick(d.nor, 3, Float32Array), 'VEC3')).setAttribute('TEXCOORD_0', acc(pick(d.uv, 2, Float32Array), 'VEC2')).setAttribute('COLOR_0', acc(pick(d.col, 4, Uint8Array), 'VEC4', true)).setAttribute('_PBR', acc(pick(d.pbr, 4, Uint8Array), 'VEC4', true)).setAttribute('JOINTS_0', acc(pick(d.j, 4, Uint8Array), 'VEC4')).setAttribute('WEIGHTS_0', acc(pick(d.w, 4, Uint8Array), 'VEC4', true));
    const n = doc.createNode('body.' + L).setMesh(doc.createMesh('body.' + L).addPrimitive(p)); if (L === 0 && j.ex) n.setExtras(j.ex); sc.addChild(n);
  }
  doc.getRoot().getAsset().generator = 'vento-sul';
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14, pattern: /^(POSITION|NORMAL|TEXCOORD)(_\d+)?$/ }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER }); await io.write(join(out, id + '.glb'), doc); console.log(id, 'triangles', tri.join(' / '), 'KB', (statSync(join(out, id + '.glb')).size / 1024) | 0);
}
async function textures() {
  const src = join(here, '.cache/atlas'), n = readdirSync(src).filter((f) => f.endsWith('_c.png')).length; let kb = 0;
  for (const size of [1024, 512]) { const dir = join(out, 't' + size); mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) if (parseInt(f) >= n) rmSync(join(dir, f));
    await Promise.all(Array.from({ length: n }, async (_, i) => { const q = String(i).padStart(2, '0'), a = join(dir, q + 'c.webp'), b = join(dir, q + 'n.webp'); await sharp(join(src, q + '_c.png')).resize(size, size).webp({ quality: size > 600 ? 84 : 88, smartSubsample: true, effort: 5 }).toFile(a); await sharp(join(src, q + '_n.png')).resize(size, size * 5).toColourspace('b-w').webp({ quality: 82, effort: 5 }).toFile(b); kb += (statSync(a).size + statSync(b).size) / 1024; })); }
  writeFileSync(join(root, 'src/gfx/atlas.json'), JSON.stringify({ layers: n }) + '\n'); console.log('texture layers', n, 'KB', kb | 0);
}
const args = process.argv.slice(2), tex = args.includes('--tex'), ids = args.filter((a) => a[0] !== '-');
await Promise.all([...(ids.length || tex ? ids : readdirSync(raw).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))).map(one), ...(tex || !ids.length ? [textures()] : [])]);

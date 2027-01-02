// Compresses the Blender exports in assets-src/ into public/assets/ (quantisation + meshopt).
// Usage: node tools/pack.mjs [v|b ...]   (v = vehicles, b = buildings and props; people are packed by tools/people/lod.mjs)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder, prune, dedup } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Logger, Verbosity } from '@gltf-transform/core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), from = process.env.ASSETS ?? join(root, 'assets-src'), json = (f) => JSON.parse(readFileSync(join(root, f), 'utf8'));
// only what is in assets-src is packed again; everything else keeps the files and the metadata it already has
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const kinds = process.argv.slice(2).length ? process.argv.slice(2) : ['v', 'b'];
// The simplifier can collapse an instrument LED to a plane, keeping the
// back face. Point its luminous surface toward the driver (local -Z).
// The remaining trim, glass and exterior lamps retain their own winding.
function faceInstruments(doc) {
  const node = doc.getRoot().listNodes().find(n => n.getName() === 'body.0');
  for (const part of node.getMesh().listPrimitives()) {
    const pbr = part.getAttribute('_PBR').getArray(), pos = part.getAttribute('POSITION').getArray();
    const normals = part.getAttribute('NORMAL').getArray(), indices = part.getIndices().getArray();
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i+1], c = indices[i+2];
      if (pbr[a*4+2] !== 50 || pbr[b*4+2] !== 50 || pbr[c*4+2] !== 50) continue;
      const area = (pos[b*3]-pos[a*3]) * (pos[c*3+1]-pos[a*3+1])
                 - (pos[c*3]-pos[a*3]) * (pos[b*3+1]-pos[a*3+1]);
      if (area <= 0) continue;
      indices[i+1] = c;
      indices[i+2] = b;
      for (const v of [a,b,c]) if (normals[v*3+2] > 0) {
        for (let j = 0; j < 3; j++) normals[v*3+j] *= -1;
      }
    }
  }
}

let total = 0;
await Promise.all(kinds.map(async (k) => {
  const src = join(from, k), out = join(root, 'public/assets', k);
  mkdirSync(out, { recursive: true });
  let sum = 0;
  for (const f of readdirSync(src).filter((f) => f.endsWith('.glb'))) {
    const doc = await io.read(join(src, f));
    if (k === 'v' && /^sp\d\d\.glb$/.test(f)) faceInstruments(doc);
    doc.setLogger(new Logger(Verbosity.ERROR)); doc.getRoot().getAsset().generator = 'vento-sul';
    // quantisation rewrites node transforms, so moving parts keep their pivot in the metadata
    for (const n of doc.getRoot().listNodes()) { const t = n.getTranslation(); if (k === 'v' && Math.hypot(...t) > 1e-4) n.setExtras({ ...n.getExtras(), pivot: t.map((q) => +q.toFixed(4)) }); }
    await doc.transform(
      prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), dedup(),
      reorder({ encoder: MeshoptEncoder }),
      quantize({ quantizePosition: k === 'b' ? 14 : 13, quantizeNormal: 8, quantizeColor: 8, quantizeWeight: 8, quantizeGeneric: 8, pattern: /^(POSITION|NORMAL|TEXCOORD|JOINTS|WEIGHTS)(_\d+)?$/ }),
    );
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
    await io.write(join(out, f), doc);
    sum += statSync(join(out, f)).size;
  }
  total += sum;
  console.log(k, readdirSync(out).length, 'files', (sum / 1048576).toFixed(2), 'MB');
}));
if (kinds.includes('v')) {
  const meta = json('src/physics/models.json'), src = join(from, 'v');
  for (const f of readdirSync(src).filter((f) => f.endsWith('.glb') && f !== 'wheels.glb')) { const b = readFileSync(join(src, f)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), n = j.nodes.find((q) => q.name === 'body.0'), o = { ...(n.extras ?? j.meshes[n.mesh].extras) }; o.parts = [...new Set(j.nodes.map((q) => q.name.split('.')[0]))]; meta[f.replace('.glb', '')] = JSON.parse(JSON.stringify(o, (key, v) => (typeof v === 'number' ? +v.toFixed(3) : v))); }
  writeFileSync(join(root, 'src/physics/models.json'), JSON.stringify(meta)); console.log('vehicles', Object.keys(meta).length);
}
if (kinds.includes('b')) {
  // footprints, colliders, sign anchors and lights, so that the world can be generated without loading any model
  const meta = json('src/world/prefabs.json'), src = join(from, 'b'), fresh = new Set();
  for (const f of readdirSync(src).filter((f) => f.endsWith('.glb'))) {
    const b = readFileSync(join(src, f)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    for (const n of j.nodes) { const [name, L] = n.name.split('.'), m = j.meshes[n.mesh], t = j.accessors[m.primitives[0].indices].count / 3, e = n.extras ?? m.extras ?? {}; if (!fresh.has(name)) { fresh.add(name); meta[name] = { g: f.replace('.glb', ''), t: [] }; } const o = meta[name]; o.t[L] = t; for (const k of ['w', 'd', 'h', 'col', 'hul', 'signs', 'lights', 'tl', 'wire', 'ramp']) if (e[k] !== undefined) o[k] = e[k]; }
  }
  writeFileSync(join(root, 'src/world/prefabs.json'), JSON.stringify(meta));
  console.log('prefabs', Object.keys(meta).length, (statSync(join(root, 'src/world/prefabs.json')).size / 1024) | 0, 'KB');
  if (existsSync(join(from, 'leaves.png'))) { const f = join(from, 'leaves.png'), q = { quality: 88, alphaQuality: 94 }; await sharp(f).webp(q).toFile(join(root, 'public/assets/leaves.webp')); /* half the size for phones */ await sharp(f).resize({ width: 1024 }).webp(q).toFile(join(root, 'public/assets/leaves_m.webp')); }
  console.log('leaves', (statSync(join(root, 'public/assets/leaves.webp')).size / 1024) | 0, 'KB');
}
console.log('total', (total / 1048576).toFixed(2), 'MB');

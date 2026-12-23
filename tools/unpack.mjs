// Writes plain GLB copies of the game's models, without compression, for Blender, Unity, Godot and other programs.
// Usage: node tools/unpack.mjs [out-folder] [v|p|b ...]     v = vehicles, p = people, b = buildings and props
// The game keeps colour and ambient occlusion in COLOR_0 (occlusion in alpha) and roughness, metalness and material kind in _PBR.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2), kinds = args.filter((a) => /^[vpb]$/.test(a)), out = args.find((a) => !/^[vpb]$/.test(a)) ?? 'modelos', src = new URL('../public/assets/', import.meta.url).pathname;
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }); let n = 0, size = 0;
for (const k of kinds.length ? kinds : ['v', 'p', 'b']) {
  mkdirSync(join(out, k), { recursive: true });
  for (const f of readdirSync(join(src, k)).filter((q) => q.endsWith('.glb'))) {
    const doc = await io.read(join(src, k, f)); await doc.transform(dequantize({ pattern: /^(POSITION|NORMAL|TEXCOORD|WEIGHTS)(_\d+)?$/ })); for (const e of doc.getRoot().listExtensionsUsed()) if (e instanceof EXTMeshoptCompression || e instanceof KHRMeshQuantization) e.dispose();
    const to = join(out, k, f); await io.write(to, doc); n++; size += statSync(to).size;
  }
}
console.log(`${n} files in ${out}, ${(size / 1048576).toFixed(1)} MB`);

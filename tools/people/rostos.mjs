// Head pass over the packed game meshes. Use the original cast as input, not a
// previous sculpt. From repo root, with Node 22+ and Blender 5 on PATH:
//   node tools/people/rostos.mjs prepare 1e0307d
//   blender -b -t 4 -noaudio --factory-startup --python-exit-code 1 -P tools/people/rostos.py
//   node tools/people/rostos.mjs pack
// Omit the revision to use clean exports from lod.mjs and dico.mjs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO, Logger, Verbosity } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..');
const cache = join(here, '.cache/rostos'), assets = 'public/assets/p/';
const cast = (process.env.ONLY ? process.env.ONLY.split(',').filter(Boolean) : ['teo','nando','binho','zefa','kenji','iara','valadares','brito','dico']);
const [, , action, ref] = process.argv;
const source = file => ref ? execFileSync('git', ['show', ref + ':' + assets + file], { cwd: root, maxBuffer: 5000000 }) : readFileSync(join(root, assets, file));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
mkdirSync(cache, { recursive: true });

// Read the stored attributes directly. The runtime loader adjusts lip weights
// and creates incisors on decode. Neither belongs in the exported mesh.
function unpack(node) {
  const p = node.getMesh().listPrimitives()[0], raw = name => [...p.getAttribute(name).getArray()];
  const scale = node.getScale(), offset = node.getTranslation();
  const pos = raw('POSITION').map((v,i) => Math.max(-1,v/32767)*scale[i%3]+offset[i%3]);
  return { lod:Number(node.getName().split('.')[1]), pos, nor:raw('NORMAL').map(v=>Math.max(-1,v/127)),
    uv:raw('TEXCOORD_0').map(v=>v/65535), idx:[...p.getIndices().getArray()], col:raw('COLOR_0'),
    pbr:raw('_PBR'), joints:raw('JOINTS_0'), weights:raw('WEIGHTS_0') };
}
async function pack(id, { extras, meshes }) {
  const doc = new Document().setLogger(new Logger(Verbosity.WARN)), buffer = doc.createBuffer(), scene = doc.createScene();
  const attr = (data, type, norm = false) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm);
  for (const g of meshes) {
    const name = 'body.' + g.lod, count = g.pos.length / 3;
    if (count >= 65536 || !g.pos.every(Number.isFinite) || g.idx.some(i => i < 0 || i >= count)) throw Error(name + ': invalid geometry');
    const p = doc.createPrimitive().setIndices(attr(new Uint16Array(g.idx), 'SCALAR'))
      .setAttribute('POSITION', attr(new Float32Array(g.pos), 'VEC3'))
      .setAttribute('NORMAL', attr(new Float32Array(g.nor), 'VEC3'))
      .setAttribute('TEXCOORD_0', attr(new Float32Array(g.uv), 'VEC2'))
      .setAttribute('COLOR_0', attr(new Uint8Array(g.col), 'VEC4', true))
      .setAttribute('_PBR', attr(new Uint8Array(g.pbr), 'VEC4', true))
      .setAttribute('JOINTS_0', attr(new Uint8Array(g.joints), 'VEC4'))
      .setAttribute('WEIGHTS_0', attr(new Uint8Array(g.weights), 'VEC4', true));
    const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p));
    if (g.lod === 0) node.setExtras(extras);
    scene.addChild(node);
  }
  doc.getRoot().getAsset().generator = 'vento-sul';
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({quantizePosition:14, quantizeNormal:8, quantizeTexcoord:14, pattern:/^(POSITION|NORMAL|TEXCOORD)(_\d+)?$/}));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
  const bin = await io.writeBinary(doc);
  writeFileSync(join(root, assets, id + '.glb'), bin);
  console.log(id, meshes.map(m => m.idx.length/3), bin.length);
}
// The top two islands on sheet 15 are the leads, rotated 90° in atlas space.
// Separate chroma at cheek scale from the fine relief of pores, brows and lips.
// Keep the existing packed normals, beard coverage and tint masks intact.
async function complexion() {
  const size = 1024, input = join(cache, '15c.webp');
  const raw = {width:size,height:size,channels:3};
  const [tex, fine, broad] = await Promise.all([0,1.25,9].map(sigma=>{
    const image = sharp(input);
    return (sigma ? image.blur(sigma) : image).raw().toBuffer();
  }));
  const out = Buffer.from(tex), sat = v => Math.min(1, Math.max(0,v));
  const fade = t => sat(t)**2*(3-2*sat(t));
  const bell = (a,b) => Math.exp(-a*a-b*b);
  for (let y=5; y<530; y++) for (let x=5; x<1019; x++) {
    const i=3*(y*size+x), male=x>=512, u=x-(male?508:0), v=Math.abs(y-268);
    const limit = fade((u-50)/58)*fade((460-u)/55)*fade((224-v)/72);
    const eye = bell((u-203)/25,(v-65)/39), lip = bell((u-339)/21,v/60);
    const cheek = bell((u-248)/36,(v-87)/49), tip = bell((u-271)/17,v/29);
    const beard = male ? fade((u-264)/69)*fade((v-54)/38)+fade((u-358)/35)*fade((86-v)/35) : 0;
    const skin=limit*fade((fine[i]-112)/78)*(1-.97*eye)*(1-.92*lip)*(1-.73*sat(beard));
    const tint=[3.8*cheek+2.4*tip,-2.4*cheek-1.2*tip,-1.8*cheek-1.5*tip];
    for(let k=0;k<3;k++) {
      const q=i+k;
      const even=broad[q]*.47+fine[q]*.28+201*.25+(tex[q]-fine[q])*.95;
      const pigment=(k===0?2.5:-2)*lip + tint[k]*skin;
      const shade=male ? (sat(beard)*.08+.06*bell((u-307)/12,v/45)) : .025*bell((u-178)/15,(v-67)/47);
      out[q]=Math.round(255*sat(((tex[q]+(even-tex[q])*skin+pigment)*(1-limit*shade))/255));
    }
  }
  // Skin markings go into the diffuse atlas. Stable across poses and MIP levels.
  let seed=123;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(const origin of [0,508]) for(let a=0; a<135; a++) {
    const x=origin+225+random()*36, y=268+(random()>.5?1:-1)*(35+random()*84);
    const size=.4+random()*.95, depth=5+random()*17;
    for(let j=Math.floor(y)-3;j<=y+3;j++) for(let i=Math.floor(x)-3;i<=x+3;i++) {
      const weight=depth*bell((i-x)/size,(j-y)/size), offset=3*(1024*j+i);
      for(let k=0;k<3;k++) out[offset+k]=Math.max(0, Math.round(out[offset+k]-weight*(k===0?.76:1.)));
    }
  }
  for(const width of [1024,512,256]) {
    await sharp(out,{raw}).resize(width).webp({quality:92,smartSubsample:true,effort:5})
      .toFile(join(root,assets,'t'+width,'15c.webp'));
  }
}
if (action==='prepare') {
  writeFileSync(join(cache,'15c.webp'),source('t1024/15c.webp'));
  writeFileSync(join(cache,'cast.json'),JSON.stringify(cast));
}
if (action==='pack' || action==='texture') {
  if (!process.env.ONLY) await complexion();
}
for (const id of action==='texture' ? [] : cast) {
  const path = join(cache, id);
  if (action === 'prepare') {
    const buf = source(id + '.glb');
    const doc = await io.readBinary(buf);
    const model = doc.getRoot().listNodes().filter(node => node.getName().startsWith('body.'));
    const extras = model.find(node => node.getName()==='body.0').getExtras();
    writeFileSync(path + '.json', JSON.stringify({ extras, meshes:model.map(unpack) }));
  } else if (action === 'pack') await pack(id, JSON.parse(readFileSync(path + '-final.json', 'utf8')));
  else throw Error('Expected prepare or pack');
}
if (action==='pack') execFileSync(process.execPath, [join(here,'costura.mjs'), ...cast.map(id=>id+'.glb')], {stdio:'inherit'});

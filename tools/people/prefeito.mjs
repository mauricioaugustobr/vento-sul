// node tools/people/prefeito.mjs [directory with the five turnarounds]
// Omitting the directory rebuilds geometry and uses the existing texture sheets.
// Clothes and portrait of Guanabela's mayor. Keep the original cast, atlas,
// expressions and walking rig intact. All tailoring runs at build time.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO, Logger, Verbosity } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { parseGLB } from '../../src/gfx/glb.ts';

import { preparar, rosto, acabamento } from './prefeito-rosto.mjs';
import { faixa } from './prefeito-faixa.mjs';
import { camisa } from './prefeito-camisa.mjs';
import { calca } from './prefeito-calca.mjs';

if (process.argv[2]) await preparar(process.argv[2]);
const file = id => fileURLToPath(new URL('../../public/assets/p/' + id + '.glb', import.meta.url));
const bytes = readFileSync(file('p_shirt'));
const cast = await parseGLB(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const rig = structuredClone(cast[0].ex);
// Pivot inside the crown, below the swept fringe.
rig.joints.hair = [0, 1.718, .051];
const rgb = n => [n >> 16, n >> 8 & 255, n & 255];
[0xbe8a6c, 0xb4aba4, 0x253958, 0xd5d5ce, 0x633f30, 0xede3c7, 0x523427].forEach((n,i) => {
  rig.slots[i+10] = rgb(n).map(k => k / 255);
});
const doc = new Document().setLogger(new Logger(Verbosity.WARN));
const buffer = doc.createBuffer(), scene = doc.createScene();
const attr = (data, type, norm = false) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm);
const clamp = t => Math.min(1, Math.max(0,t));
const fade = (a,b,n) => { const t=clamp((n-a)/(b-a)); return t*t*(3-2*t); };
const shade = (color,k) => rgb(color).map(c=>Math.round(Math.min(255,c*k)));
const norm = v => { const l=Math.hypot(...v)||1; return v.map(c=>c/l); };
const tau=Math.PI*2;

function build(g) {
  const lod=g.lod, pos=[], nor=[], uv=[], col=[], pbr=[], joints=[], weights=[], idx=[];
  const arm = (side,t) => [side*(.33881+.1384*t),1.20117-.22666*t,.01957+.03783*t];
  // Retain the neck, hands, wrists and the underlying navy overshirt.
  const remap=new Int32Array(g.nv).fill(-1);
  for (let i=0; i<g.nv && g.pbr[4*i+2]!==19; i++) {
    const k=4*i, [x,y,z]=g.pos.subarray(3*i,3*i+3), ax=Math.abs(x);
    let [r,m,kind,layer]=g.pbr.subarray(k,k+4), [a,b,c,oc]=g.col.subarray(k,k+4);
    if (!(kind===12 || (kind===10 && (layer===3 || layer===18)))) continue;
    if (kind===10 && y<1.12 && ax<.245) continue;
    remap[i]=pos.length/3;
    let X=x,Y=y,Z=z, bones=g.joints.subarray(k,k+4), mix=g.weights.subarray(k,k+4);
    if (kind===12) {
      // The original plaid is on the shared atlas. Give this overshirt its
      // own pigment and keep the woven folds and the occlusion at the seams.
      const grain=.98+.028*Math.sin(1500*x+256*y)+.025*Math.cos(1070*y-550*z);
      [a,b,c]=shade(layer===2 ? 0x243653 : 0x2e415e,grain);
      r=207; m=0; kind=44; layer=0;
      // Gather the sleeve above mid-forearm. Keep its folds tied to the elbow.
      if(ax>.29 && y<1.24){
        const s=Math.sign(x), t=((ax-.33881)*.1384-(y-1.20117)*.22666+(z-.01957)*.03783)/.072;
        if(t>.055){
          const d=Math.min(t,.055+(t-.055)*.47), p=arm(s,t), q=arm(s,d);
          X+=q[0]-p[0]; Y+=q[1]-p[1]; Z+=q[2]-p[2];
          if(t>.29) {bones=[s>0?10:17,0,0,0];mix=[255,0,0,0];}
        }
      }
      Z-=(.038*fade(.078,.048,ax)*fade(1.39,1.45,y)+.014*fade(.064,.043,ax))*fade(.035,.071,z);
    } else if(kind===10 && ax>.37 && y>.928 && y<1.05) {
      // Unshadow the area of wrist previously hidden by the long sleeve.
      oc=Math.max(oc,Math.round(231*fade(.928,.966,y)));
    }
    pos.push(X,Y,Z); nor.push(...norm([...g.nor.subarray(k,k+3)]));
    uv.push(g.uv[2*i]/65535,g.uv[2*i+1]/65535);
    col.push(a,b,c,oc); pbr.push(r,m,kind,layer);
    joints.push(...bones); weights.push(...mix);
  }
  for(let i=0;i<g.ni;i+=3){
    const a=remap[g.idx[i]],b=remap[g.idx[i+1]],c=remap[g.idx[i+2]];
    if(a>=0&&b>=0&&c>=0) idx.push(a,b,c);
  }

  // At each point on the shirt, sample its front or back triangle in bind
  // pose. Transfer its skin weights so cloth and embroidery travel together.
  const tris=[];
  for (let i=0;i<idx.length;i+=3) {
    const [a,b,c]=idx.slice(i,i+3);
    if (pbr[4*a+2]!==44 || Math.abs(pos[3*a])>.29) continue;
    const x=pos[3*a], y=pos[3*a+1], dx=pos[3*b]-x, dy=pos[3*b+1]-y, ex=pos[3*c]-x, ey=pos[3*c+1]-y;
    const det=dx*ey-dy*ex;
    if (Math.abs(det)>1e-9) tris.push({a,b,c,x,y,dx,dy,ex,ey,det});
  }
  function cloth(x,y,side) {
    let best=-Infinity, hit;
    for (const {a,b,c,x:X,y:Y,dx,dy,ex,ey,det} of tris) {
      const u=((x-X)*ey-(y-Y)*ex)/det, v=((y-Y)*dx-(x-X)*dy)/det, w=1-u-v;
      if (u<-.0001||v<-.0001||w<-.0001) continue;
      const depth=side*(pos[3*a+2]*w+pos[3*b+2]*u+pos[3*c+2]*v);
      if (depth>best) { best=depth; hit=[[a,w],[b,u],[c,v]]; }
    }
    const bones=new Map();
    if (hit) {
      for (const [i,t] of hit) for(let j=4*i;j<4*i+4;j++)
        if (weights[j]) bones.set(joints[j],(bones.get(joints[j])||0)+weights[j]*t);
    } else {
      const t=fade(1.01,1.22,y);
      bones.set(0,1-t); bones.set(2,t);
    }
    const influences=[...bones].filter(([,w])=>w>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
    const total=influences.reduce((sum,[,w])=>sum+w,0);
    const ids=[0,0,0,0], ws=[0,0,0,0];
    influences.forEach(([id,w],i)=>{ids[i]=id;ws[i]=Math.round(255*w/total)});
    ws[0]+=255-ws.reduce((a,b)=>a+b);
    const fall=fade(1.34,1.52,y), radial=Math.sqrt(Math.max(.06,1-(x/.202)**2));
    const base=side>0 ? .029+(.128-.103*fall)*radial : -.021+(.105+.024*fade(1.14,.97,y)-.027*fall)*radial;
    const depth=Math.max(base,best);
    const normal=norm([x*3.8,fall*.93-.18*fade(1.24,1.02,y),side]);
    return {p:[x,y,side*depth],normal,ids,ws,best};
  }
  const vertex=(sample,color,lift=0,k=1,met=0)=>{
    const i=pos.length/3, {p,normal,ids,ws}=sample;
    pos.push(...p.map((v,j)=>v+normal[j]*lift)); nor.push(...normal);
    uv.push(0,0); col.push(...shade(color,k),255); pbr.push(met?91:196,met,met?42:44,0);
    joints.push(...ids); weights.push(...ws); return i;
  };
  // SKIN is double sided. A single winding avoids coplanar, flickering triangles.
  const tri=(a,b,c)=>{
    const d=(i,j)=>[0,1,2].map(k=>pos[3*i+k]-pos[3*j+k]);
    const [x,y,z]=d(b,a),[u,v,w]=d(c,a);
    const flip=(y*w-z*v)*nor[3*a]+(z*u-x*w)*nor[3*a+1]+(x*v-y*u)*nor[3*a+2]<0;
    if(flip)idx.push(a,c,b); else idx.push(a,b,c);
  };
  function panel(n,m,fn){
    let last;
    for(let j=0;j<=m;j++){
      const row=[];
      for(let i=0;i<=n;i++){
        const k=row[i]=fn(i/n,j/m);
        if(i&&j){tri(last[i-1],last[i],k);tri(last[i-1],k,row[i-1])}
      }
      last=row;
    }
  }
  // Elbow to wrist, with a soft taper and a double fold at the cuff.
  for (const side of [-1,1]) {
    const ring=(u,t,rad,color,k)=>{
      const a=u*tau, normal=norm([side*.854*Math.cos(a),.52*Math.cos(a)+.16*Math.sin(a),.987*Math.sin(a)]);
      const p=arm(side,t).map((x,i)=>x+normal[i]*rad*(i===2?.89:1));
      const twist=Math.round(255*fade(.48,.91,t));
      const i=vertex({p,normal,ids:[side>0?10:17,side>0?41:42,0,0],ws:[255-twist,twist,0,0]},color,0,k);
      if (color!==0xffffff) pbr[4*i+2]=44;
      else {
        // Same skin material and texture island as the wrist.
        pbr.splice(i*4,4,128,0,10,3);
        uv.splice(i*2,2,.614+.011*t,.111+.033*u);
        col.splice(i*4,4,255,255,255,Math.round(248*k));
      }
      return i;
    };
    const n=[20,12,8][lod];
    panel(n,10,(u,v)=>ring(u,.39+.56*v,.047-.015*fade(.15,.79,v)-.009*fade(.75,1,v),0xffffff,.66+.34*fade(.12,.50,v)));
    panel(n,8,(u,v)=>ring(u,.33+.235*v,.057+.003*Math.sin(v*9+u*tau)-.008*fade(.79,1,v),0x2e415e,.9+.10*Math.cos(10*v)));
    panel(n,1,(u,v)=>ring(u,.565-v*.022,.049-.012*v,0x172941,.86));
  }
  const context={g,rig,lod,vertex,panel,tri,pos,nor,uv,col,pbr,joints,weights,idx,cloth};
  camisa(context);
  const band=pos.length/3;
  faixa(context);
  const top=pos.length/3;
  calca(context);
  const trousers=pos.length/3;
  rosto(context);
  acabamento(context);
  // Match the straighter, longer cut of the reference jacket. Apply the
  // same fit to embroidery, button plackets and lining in bind space.
  for(let i=0;i<top;i++){
    const k=4*i, j=3*i, x=pos[j], y=pos[j+1], z=pos[j+2], ax=Math.abs(x);
    if(pbr[k+2]===10)continue;
    const torso=i>=band?1:fade(.315,.212,ax), waist=fade(1.425,1.02,y)*torso;
    pos[j]*=1+torso*(.084*fade(1.501,1.329,y)+.05*fade(1.34,1.1,y));
    pos[j+1]-=.044*waist;
    pos[j+2]*=1+.124*waist;
    // A little ease over the advancing thigh prevents the hem cutting in.
    pos[j+2]+=.016*fade(.02,.092,z)*fade(1.04,.944,y)*torso;
    if(i<band){
      const shade=fade(.15,.074,ax)*fade(1.323,1.464,y);
      col[k+3]=Math.round(col[k+3]*(1-.28*shade));
    }
  }

  // Tuck the top of the trousers under the jacket. Anchor the waistband
  // to the pelvis, letting the thigh carry progressively more below the hem.
  for(let i=top;i<trousers;i++){
    const k=i*4, j=i*3, t=fade(.771,.92,pos[j+1]);
    if(!t)continue;
    pos[j]*=1-.07*t; pos[j+2]*=1-.23*t;
    const hip=k+joints.slice(k,k+4).indexOf(0);
    if(hip<k || hip>=k+4)continue;
    for(let l=k;l<k+4;l++)if(joints[l]===22 || joints[l]===26){
      const w=Math.round(weights[l]*.74*t);
      weights[l]-=w; weights[hip]+=w;
    }
  }

  if(!uv.every(n=>n>=0&&n<=1)) throw Error('UV outside texture sheet');
  if(!nor.every(Number.isFinite) || weights.some(w=>w<0||w>255)) throw Error('Invalid normal or weight');
  console.log('body.'+lod, pos.length/3, 'vertices,', idx.length/3, 'triangles');
  if(pos.length/3>=65536||!pos.every(Number.isFinite)||idx.some(i=>i>=pos.length/3))throw Error('Invalid mesh');
  const p = doc.createPrimitive().setIndices(attr(new Uint16Array(idx),'SCALAR'))
    .setAttribute('POSITION',attr(new Float32Array(pos),'VEC3'))
    .setAttribute('NORMAL',attr(new Float32Array(nor),'VEC3'))
    .setAttribute('TEXCOORD_0',attr(new Float32Array(uv),'VEC2'))
    .setAttribute('COLOR_0',attr(new Uint8Array(col),'VEC4',true))
    .setAttribute('_PBR',attr(new Uint8Array(pbr),'VEC4',true))
    .setAttribute('JOINTS_0',attr(new Uint8Array(joints),'VEC4'))
    .setAttribute('WEIGHTS_0',attr(new Uint8Array(weights),'VEC4',true));
  const name='body.'+lod, node=doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p));
  if(!lod)node.setExtras(rig);
  scene.addChild(node);
}
for(const g of cast)build(g);
await MeshoptEncoder.ready;
doc.getRoot().getAsset().generator='vento-sul';
await doc.transform(reorder({encoder:MeshoptEncoder}),
  quantize({quantizePosition:14,quantizeNormal:8,quantizeTexcoord:14,pattern:/^(POSITION|NORMAL|TEXCOORD)(_\d+)?$/}));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
await io.write(file('prefeito'),doc);

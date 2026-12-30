// node tools/people/prefeito.mjs
// Clothes and portrait of Guanabela's mayor. Keep the original cast, atlas,
// expressions and walking rig intact. All tailoring runs at build time.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO, Logger, Verbosity } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { parseGLB } from '../../src/gfx/glb.ts';

const file = id => fileURLToPath(new URL('../../public/assets/p/' + id + '.glb', import.meta.url));
const bytes = readFileSync(file('p_shirt'));
const cast = await parseGLB(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const rig = structuredClone(cast[0].ex);
const rgb = n => [n >> 16, n >> 8 & 255, n & 255];
[0xbe8a6c, 0xb4aba4, 0x253958, 0xd5d5ce, 0x633f30, 0xede3c7, 0x523427].forEach((n,i) => {
  rig.slots[i+10] = rgb(n).map(k => k / 255);
});
const doc = new Document().setLogger(new Logger(Verbosity.WARN));
const buffer = doc.createBuffer(), scene = doc.createScene();
const attr = (data, type, norm = false) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data).setNormalized(norm);
const clamp = t => Math.min(1, Math.max(0,t));
const fade = (a,b,n) => { const t=clamp((n-a)/(b-a)); return t*t*(3-2*t); };
const bell = (x,y) => Math.exp(-x*x-y*y);
const shade = (color,k) => rgb(color).map(c=>Math.round(Math.min(255,c*k)));
const norm = v => { const l=Math.hypot(...v)||1; return v.map(c=>c/l); };
const blue=0x2179b6, navy=0x173e60, cream=0xfff9ed, gold=0xdca958;
const tau=Math.PI*2;

function build(g) {
  const lod=g.lod, pos=[], nor=[], uv=[], col=[], pbr=[], joints=[], weights=[], idx=[];
  const arm = (side,t) => [side*(.33881+.1384*t),1.20117-.22666*t,.01957+.03783*t];
  // The loader attaches teeth at runtime. Do not bake a second copy.
  for (let i=0; i<g.nv && g.pbr[4*i+2]!==19; i++) {
    const k=4*i, [x,y,z]=g.pos.subarray(3*i,3*i+3), ax=Math.abs(x);
    let [r,m,kind,layer]=g.pbr.subarray(k,k+4), [a,b,c,oc]=g.col.subarray(k,k+4);
    let X=x,Y=y,Z=z, bones=g.joints.subarray(k,k+4), mix=g.weights.subarray(k,k+4);
    if (kind===12) {
      // The original plaid is on the shared atlas. Give this overshirt its
      // own pigment and keep the woven folds and the occlusion at the seams.
      const grain=.98+.028*Math.sin(1500*x+256*y)+.025*Math.cos(1070*y-550*z);
      [a,b,c]=shade(layer===2 ? 0x203550 : 0x293e5a,grain);
      r=207; m=0; kind=42; layer=0;
      // Gather the sleeve above mid-forearm. Keep its folds tied to the elbow.
      if(ax>.29 && y<1.24){
        const s=Math.sign(x), t=((ax-.33881)*.1384-(y-1.20117)*.22666+(z-.01957)*.03783)/.072;
        if(t>.055){
          const d=Math.min(t,.055+(t-.055)*.47), p=arm(s,t), q=arm(s,d);
          X+=q[0]-p[0]; Y+=q[1]-p[1]; Z+=q[2]-p[2];
          if(t>.29) {bones=[s>0?10:17,0,0,0];mix=[255,0,0,0];}
        }
      }
      Z-=.019*fade(.065,.032,ax)*fade(1.365,1.42,y)*fade(.035,.078,z);
    } else if(kind===10 && ax>.37 && y>.928 && y<1.05) {
      // Unshadow the area of wrist previously hidden by the long sleeve.
      oc=Math.max(oc,Math.round(231*fade(.928,.966,y)));
    } else if (kind===11) {
      const brow=layer!==4, side=fade(.043,.078,ax), quiff=fade(1.69,1.777,y)*fade(-.03,.11,z);
      const streak=.10*Math.sin(370*x+96*y)+.065*Math.cos(860*x-70*z);
      const silver=brow ? .11 : .37+.39*side+.18*fade(1.71,1.79,y)+streak;
      [a,b,c]=shade(0xfff9f4,silver);
      if (!brow) {
        X=x-.022*quiff;
        Y=y+(.009-.008*x/.08)*quiff-.003*fade(1.715,1.786,y);
        Z=z+.01*quiff;
      } else {
        Y=y+.003+.0025*bell((ax-.035)/.021,0)+(y-1.665)*.27;
        Z+=.0015;
      }
    } else if (kind===10 && y>1.525 && ax<.1) {
      // Slightly broader cheeks, defined jaw and pepper-grey moustache.
      const cheek=bell((ax-.047)/.024,(y-1.622)/.035)*fade(.072,.11,z);
      const chin=fade(1.62,1.55,y)*fade(1.527,1.555,y)*fade(.045,.098,z);
      X+=Math.sign(x)*(.0045*cheek+.005*chin);
      Y-=.005*chin; Z+=.0025*cheek+.004*chin;
      if (layer===20) {
        const moustache=bell(x/.036,(y-1.597)/.008);
        const beard=fade(1.635,1.59,y)*fade(.117,.151,z)*fade(.041,.016,ax);
        const brow=bell((ax-.033)/.022,(y-1.669)/.005);
        const gray=1-(.10*moustache+.18*beard+.5*brow)+.07*chin*Math.sin(988*x);
        [a,b,c]=shade(0xffffff,gray);
      }
    }
    pos.push(X,Y,Z); nor.push(...norm([...g.nor.subarray(k,k+3)]));
    uv.push(g.uv[2*i]/65535,g.uv[2*i+1]/65535);
    col.push(a,b,c,oc); pbr.push(r,m,kind,layer);
    joints.push(...bones); weights.push(...mix);
  }
  const count=pos.length/3;
  for (let i=0;i<g.ni;i+=3) if(g.idx[i]<count) idx.push(g.idx[i],g.idx[i+1],g.idx[i+2]);

  // At each point on the shirt, sample its front or back triangle in bind
  // pose. Transfer its skin weights so cloth and embroidery travel together.
  const tris=[];
  for (let i=0;i<idx.length;i+=3) {
    const [a,b,c]=idx.slice(i,i+3);
    if (g.pbr[4*a+2]!==12 || Math.abs(pos[3*a])>.29) continue;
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
    return {p:[x,y,side*depth],normal,ids,ws};
  }
  const vertex=(sample,color,lift=0,k=1,met=0)=>{
    const i=pos.length/3, {p,normal,ids,ws}=sample;
    pos.push(...p.map((v,j)=>v+normal[j]*lift)); nor.push(...normal);
    uv.push(0,0); col.push(...shade(color,k),255); pbr.push(met?91:196,met,42,0);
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
      if (color===0xffffff) {
        // Same skin material and texture island as the wrist.
        pbr.splice(i*4,4,128,0,10,3);
        uv.splice(i*2,2,.614+.011*t,.111+.033*u);
        col.splice(i*4,4,255,255,255,Math.round(248*k));
      }
      return i;
    };
    const n=[20,12,8][lod];
    panel(n,10,(u,v)=>ring(u,.39+.54*v,.047-.016*fade(.16,.95,v)-.007*fade(.77,1,v),0xffffff,.66+.34*fade(.12,.50,v)));
    panel(n,8,(u,v)=>ring(u,.33+.235*v,.057+.003*Math.sin(v*9+u*tau)-.008*fade(.79,1,v),0x304763,.9+.10*Math.cos(10*v)));
    panel(n,1,(u,v)=>ring(u,.565-v*.022,.049-.012*v,0x172941,.86));
  }
  const steps=[30,18,9][lod], width=v=>.064-.017*v+.009*Math.sin(v*6);
  const vest=(u,v)=>{
    const y=.963+(.502+.031*u*u)*v;
    const q=cloth(u*width(v),y,1);
    // A round-neck T-shirt bridges the opening between the two collar tips.
    if (y>1.372) {
      const k=fade(1.372,1.447,y);
      q.p[2]=Math.max(q.p[2],.146-(y-1.372)*.44);
      q.ids=[2,3,0,0]; q.ws=[255-Math.round(k*20),Math.round(k*20),0,0];
    }
    return q;
  };
  panel([10,6,4][lod],steps,(u,v)=>vertex(vest(2*u-1,v),0xf4f0e7,.006,.975+.022*Math.sin(17*u+2*v)));
  for(const side of [-1,1]){
    panel(2,steps,(u,v)=>vertex(vest(side*(.98+.18*u),v),0x213652,.008+.003*Math.sin(Math.PI*u),.85+.25*u));
  }
  if(lod!==2){
    panel(16,1,(u,v)=>vertex(vest(2*u-1,1-v*.013),0xe0ddda,.008));
    // Pocket and a rolled welt on the overshirt.
    panel(5,7,(u,v)=>vertex(cloth(.084+u*.068,1.222+.09*v+.012*Math.abs(2*u-1)*(1-v),1),0x2b435e,.004));
    panel(5,1,(u,v)=>vertex(cloth(.084+u*.068,1.306+.006*v,1),0x37506b,.005));
  }

  // The sash curves from the right shoulder around the opposite hip.
  const ribbon=(s,t,side)=>{
    const x=-.139+.155*t+.158*t*t, y=1.479-.494*t;
    const a=Math.atan((.155+.316*t)/.516), w=.042*(1-.48*fade(.81,1,t));
    const sample=cloth(x+s*w*Math.cos(a),y+s*w*Math.sin(a)*fade(0,.18,t),side);
    if(t<.12){
      const f=fade(.12,0,t);
      sample.p[1]+=.014*s*f;
      sample.p[2]=sample.p[2]*(1-f)+side*(side>0?.078:.065)*f;
      if(t<.045){sample.ids=[15,2,0,0];sample.ws=[178,77,0,0];}
    }
    return sample;
  };
  const bands=[[-1,-.46,blue],[-.46,.46,cream],[.46,1,blue]];
  for(const [a,b,color] of bands){
    const n=lod===0?3:2;
    for(const side of [1,-1]){
      panel(n,steps,(u,t)=>{
        const s=a+(b-a)*u, fold=Math.cos(s*3.25+t*3);
        return vertex(ribbon(s,t,side),color,(side>0?.015:.006)+.0018*fold,.958+.04*fold);
      });
    }
    panel(n,8,(u,t)=>{
      const s=a+(b-a)*u, q=ribbon(s,0,1), arc=Math.PI*t;
      const p=[q.p[0]-.003,q.p[1]+.007+.035*Math.sin(arc),.009+.082*Math.cos(arc)];
      return vertex({...q,p,normal:[-.25,Math.sin(arc),Math.cos(arc)]},color);
    });
    // Continue the cloth around the hip under the rosette.
    panel(n,9,(u,t)=>{
      const s=a+(b-a)*u, q=ribbon(s,1,t<.5?1:-1);
      const angle=Math.PI*t;
      const p=[.174+.029*Math.sin(angle),.985+.018*s,.026+.089*Math.cos(angle)];
      return vertex({...q,p,normal:[Math.sin(angle),0,Math.cos(angle)],ids:[0,0,0,0],ws:[255,0,0,0]},color);
    });
    // Two free ends below the knot, bound in gold.
    for(const side of [-1,1]) {
      const tail=(u,t)=>{
        const s=a+(b-a)*u, x=.187+.019*s+side*(.008+.022*t), y=.996-.175*t+.004*s;
        return {p:[x,y,.117+.022*Math.sin(2.2*t)-side*.006],normal:[0,0,1],ids:[0,0,0,0],ws:[255,0,0,0]};
      };
      panel(1,5,(u,t)=>vertex(tail(u,t),color));
      panel(1,1,(u,t)=>vertex(tail(u,.94+t*.06),gold,.001));
    }
  }
  const knot={p:[.184,.995,.122],normal:[.42,0,.908],ids:[0,0,0,0],ws:[255,0,0,0]};
  function disk(sample,r,color,h,flute=false){
    const n=lod===2?10:32;
    const c=vertex(sample,color,h+.002);
    let last;
    for(let i=0;i<=n;i++){
      const a=tau*i/n, k=flute&&i%2 ? .87 : 1, x=r*Math.cos(a)*k, y=r*Math.sin(a)*k;
      const v=vertex({...sample,p:[sample.p[0]+x,sample.p[1]+y,sample.p[2]-x*sample.normal[0]]},color,h,k);
      if(i)tri(c,last,v);last=v;
    }
  }
  disk(knot,.043,navy,.001,true);disk(knot,.037,blue,.005,true);disk(knot,.025,cream,.009,true);
  disk(knot,.013,gold,.013);disk(knot,.009,blue,.016);
  if(lod<2){
    for(const v of [.12,.31,.69,.87]) disk(vest(-1.06,v),.0045,0x6d7787,.013);
    // An embroidered, crowned shield with leaf branches and a tiny RIO monogram.
    function stitch(x,y,w,h,color,lift=0){
      panel(1,1,(u,v)=>vertex(ribbon(x+(u-.5)*w,y+(v-.5)*h,1),color,.023+lift));
    }
    stitch(0,.31,.85,.056,navy);
    stitch(0,.31,.72,.047,0x45bada,.001);
    stitch(0,.31,.13,.042,cream,.002);
    stitch(0,.309,.59,.009,cream,.0022);
    stitch(0,.278,.89,.01,gold,.001);
    if(!lod){
      for(let j=-2;j<=2;j++)stitch(j*.18,.27,.095,.011,gold,.001);
      for(const d of [-1,1])for(let i=0;i<6;i++)stitch(d*(.35+.2*Math.sin(i*.52)),.293+i*.011,.13,.008,0x397558,.001);
      const rows=['110010111','101010101','110010101','101010101','101010111'];
      rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1') stitch((x-4)*.092,.36+y*.004,.095,.0041,navy)}));
    }
  }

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

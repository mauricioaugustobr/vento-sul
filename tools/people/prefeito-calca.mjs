// Tailor the cast's dress trousers in bind pose. Only the generated mayor
// contains these changes. The office worker and the shared atlas stay intact.
import { readFileSync } from 'node:fs';
import { parseGLB } from '../../src/gfx/glb.ts';

const src = readFileSync(new URL('../../public/assets/p/p_office.glb', import.meta.url));
const office = await parseGLB(src.buffer.slice(src.byteOffset, src.byteOffset + src.length));
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const mix = (a,b,t) => a + t*(b-a);
function fade(a,b,x) {
  const t = Math.min(1,Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}

export function calca({ rig,lod,vertex,panel,tri,pos,nor,col,pbr,uv,idx }) {
  const cloth = office.find(g => g.lod === lod);
  const bone = n => rig.bones.indexOf(n);
  const ankle = rig.joints.footL;
  const knee = rig.joints.shinL;
  const base = office[0].ex.joints;
  const bones = office[0].ex.bones.map(bone);
  const ids = new Map(), boundary = new Map(), weld = new Map(), hem = new Map();
  const linen = (sample,k,oc) => {
    const i = vertex(sample,0xe6e2d9,0,k);
    pbr[i*4] = 208;
    pbr[i*4+2] = 44;
    col[i*4+3] = Math.round(oc);
    return i;
  };
  for (let i=0;i<cloth.nv;i++) {
    const b=i*4;
    if (cloth.pbr[b+2] !== 13) continue;
    const [x,y,z] = cloth.pos.subarray(3*i,3*i+3);
    const s = Math.sign(x);
    const low = fade(.39,.13,y), high = fade(.76,1.02,y);
    const shin = fade(base.shinL[1],base.footL[1],y);
    const center = mix(base.shinL[0],base.footL[0],shin);
    const leg = Math.abs(x)-center;
    // Straighter cut below the knee, a gentle break at the instep, and
    // a narrower seat under the open overshirt. Keep the crotch welded.
    const dx = mix(knee[0],ankle[0],shin)-center;
    const tuck = fade(.976,1.043,y);
    const X = x*(1-.022*high-.086*tuck)+s*(dx*fade(0,.055,Math.abs(x))+.21*leg*low);
    const Y = y-.031*high-.011*low;
    const dz = mix(knee[2]-base.shinL[2],ankle[2]-base.footL[2],shin);
    const seat = fade(.72,.884,y)*fade(1.031,.94,y)*fade(.045,-.055,z);
    const Z = z*(1-.073*high-.059*low-.08*tuck)+dz+.005*low-.012*seat;
    const [nx,ny,nz] = cloth.nor.subarray(b,b+3);
    const crease = Math.exp(-((leg/.018)**2))*fade(.83,.68,y)*fade(.1,.27,y)*fade(30,115,nz);
    const normal = unit([nx/(1+.21*low)+24*s*Math.sign(leg)*crease,ny,nz]);
    const joints = [...cloth.joints.subarray(b,b+4)].map(id=>bones[id]);
    const ws = Array.from(cloth.weights.subarray(b,b+4));
    const j = linen({p:[X,Y,Z],normal,ids:joints,ws},1+.028*crease,130+.49*cloth.col[b+3]);
    uv[j*2] = cloth.uv[i*2]/65535;
    uv[j*2+1] = cloth.uv[i*2+1]/65535;
    ids.set(i,j);
    if (y<.16) {
      // A UV split is not an open edge of the garment.
      const key=[x,y,z].map(v=>Math.round(v*1e4)).join(',');
      if (!weld.has(key)) weld.set(key,i);
      hem.set(i,weld.get(key));
    }
  }
  // The outseam crosses the folds at an angle. Attach it to the exact
  // triangles it crosses and interpolate their bone weights at each edge.
  const stitches = new Map();
  const plane = i => pos[3*i+2]-.046*pos[3*i+1]+.03;
  function stitch(a,b) {
    const key=Math.min(a,b)*cloth.nv+Math.max(a,b);
    if (stitches.has(key)) return stitches.get(key);
    const A=ids.get(a), B=ids.get(b), t=plane(A)/(plane(A)-plane(B));
    const interpolate = v=>[0,1,2].map(i=>mix(v[3*A+i],v[3*B+i],t));
    const [x,y,z]=interpolate(pos), n=unit(interpolate(nor));
    if (Math.abs(x)<.14 || y>.962) return;
    const byBone = new Map();
    for (const [j,k] of [[a,1-t],[b,t]]) for(let i=4*j;i<4*j+4;i++) {
      const id=bones[cloth.joints[i]];
      byBone.set(id,(byBone.get(id)||0)+k*cloth.weights[i]);
    }
    const skin=[...byBone].sort((a,b)=>b[1]-a[1]).slice(0,4);
    while (skin.length<4) skin.push([0,0]);
    const ws=skin.map(v=>Math.round(v[1]));
    ws[0]+=255-ws.reduce((a,b)=>a+b);
    const oc=mix(col[4*A+3],col[4*B+3],t);
    const row=[-1,0,1].map(d=>{
      const h=d===0 ? .00085 : .0005;
      const p=[x+n[0]*h,y+n[1]*h,z+d*.00145+n[2]*h];
      const normal=unit([n[0],n[1],n[2]+d*.038]);
      return linen({p,normal,ids:skin.map(v=>v[0]),ws},d===0 ? .963 : 1,oc);
    });
    stitches.set(key,row);
    return row;
  }
  // Follow the actual open edges of the cuffs after simplification. A folded
  // inner lip shadows the sock when the foot lifts during the march.
  for (let i=0;i<cloth.ni;i+=3) {
    const abc = Array.from(cloth.idx.subarray(i,i+3));
    if (!abc.every(id=>ids.has(id))) continue;
    idx.push(...abc.map(id=>ids.get(id)));
    if (lod===0) {
      const side=abc.filter(a=>plane(ids.get(a))>0);
      if (side.length===1 || side.length===2) {
        const [one,b,c]=[...abc].sort((a,b)=>Number(side.includes(a))-Number(side.includes(b)));
        const A=stitch(one,c), B=stitch(b,side.length===1 ? c : one);
        if (A && B) for(let j=1;j<3;j++) {
          tri(A[j-1],B[j-1],A[j]); tri(A[j],B[j-1],B[j]);
        }
      }
    }
    for (let j=0;j<3;j++) {
      const a=hem.get(abc[j]), b=hem.get(abc[(j+1)%3]);
      if (a==null || b==null || a===b) continue;
      const key=Math.min(a,b)*cloth.nv+Math.max(a,b);
      if (!boundary.delete(key)) boundary.set(key,[a,b]);
    }
  }
  const rim = new Map();
  function fold(i) {
    if (rim.has(i)) return rim.get(i);
    const j=ids.get(i), [x,y,z]=pos.slice(j*3,j*3+3), s=Math.sign(x);
    const sample = {
      ids:[...cloth.joints.subarray(4*i,4*i+4)].map(id=>bones[id]),
      ws:Array.from(cloth.weights.subarray(4*i,4*i+4)),
    };
    // Split the normals at the hem. In double-sided lighting an ivory
    // underside sharing the outside normals flashes as the ankle rotates.
    const p=[x,y-.006,z], normal=unit([x-s*ankle[0],-.004,z-ankle[2]]);
    const lip=linen({...sample,p,normal},.97,col[4*j+3]);
    const inner=[mix(s*ankle[0],x,.34),y+.012,mix(ankle[2],z,.34)];
    const lining = q => linen({...sample,p:q,normal:[0,-1,0]},.32,105);
    const edge=[j,lip,lining(p),lining(inner)];
    rim.set(i,edge);
    return edge;
  }
  for (const [a,b] of boundary.values()) {
    const A=fold(a), B=fold(b);
    for (const i of [1,3]) {
      tri(A[i-1],B[i-1],A[i]);
      tri(A[i],B[i-1],B[i]);
    }
  }

  for (const side of [-1,1]) {
    const suffix = side>0 ? 'L' : 'R';
    const shin=bone('shin'+suffix), foot=bone('foot'+suffix), toe=bone('toe'+suffix);
    const heading = (rig.joints.toeL[0]-ankle[0])/(rig.joints.toeL[2]-ankle[2]);
    // Shoe last in millimetres. The arch rises between the stacked heel
    // and the ball of the foot, then the sole curves up towards the toe.
    // Columns: z, half width, sole underside, upper height, coarsest LOD.
    const profile = [
      [-96, 4,0,52,2],[-94,15,0,75,0],[-88,29,0,86,1],[-79,37,0,89,0],
      [-65,41,0,91,2],[-41,43,0,90,0],[-19,44,0,96,2],[-17,44,10,97,2],
      [  0,45,9,106,0],[ 22,47,6,109,1],[ 41,49,3,103,2],[ 49,50,2,98,0],
      [ 58,51,1,92,1],[ 67,52,0,86,0],[ 75,53,0,81,2],[ 91,54,0,74,1],
      [106,54,0,68,2],[122,52,1,63,0],[135,49,2,59,1],[147,45,3,56,2],
      [157,40,4,53,0],[166,33,6,50,1],[173,25,8,45,2],[177,16,9,39,0],
      [179, 5,10,32,2],
    ].filter(row=>row[4]>=lod);
    const m=profile.length-1, n=[18,10,6][lod];
    const sample = (x,y,z,[nx,ny,nz],sock=false) => {
      const w = Math.round(255*(sock ? fade(63,162,y) : fade(71,139,z)));
      const p=[side*(ankle[0]+x*.001+heading*(z*.001-ankle[2])),y*.001,z*.001];
      return { p,normal:unit([side*nx,ny,nz-heading*nx]),ids:[foot,sock?shin:toe,0,0],ws:[255-w,w,0,0] };
    };
    const leather = (s,color,k=1,lift=0,r=117) => {
      const i=vertex(s,color,lift,k);
      pbr[4*i]=r;
      pbr[4*i+2]=42;
      return i;
    };
    panel([16,9,6][lod],2,(u,t)=>{
      const a=u*2*Math.PI, x=Math.cos(a), z=Math.sin(a);
      const s=sample(33*x,54+118*t,42*z+ankle[2]*1000,[x,0,z],true);
      return leather(s,0x382822,.8,0,195);
    });
    const floor = ([z,w,y]) => y+12+fade(38,-18,z)*(11-y*.85);
    const upper = (j,t) => {
      const row=profile[j], [z,w,,h]=row, a=t*Math.PI/2;
      const x=Math.sin(a), y=Math.cos(a);
      const prev=profile[Math.max(0,j-1)], next=profile[Math.min(m,j+1)];
      const dz=next[0]-prev[0], slope=(next[3]-prev[3])/dz;
      const nx=x*(h-floor(row))/w, ny=y**1.4;
      return sample(w*x,mix(floor(row),h,y**.65),z,[nx,ny,-x*nx*(next[1]-prev[1])/dz-ny*slope]);
    };
    const rows = [];
    for(let j=0;j<=m;j++) {
      const row=rows[j]=[], [z]=profile[j];
      for(let i=0;i<=n;i++) {
        const t=i*2/n-1;
        const shade=.94+.085*(1-t*t)-.19*fade(75,24,z)-.11*fade(.8,1,Math.abs(t));
        row[i]=leather(upper(j,t),0x603c2d,shade);
        if(j && i) {
          tri(rows[j-1][i-1],rows[j-1][i],row[i]);
          tri(rows[j-1][i-1],row[i],row[i-1]);
        }
      }
    }
    // Close the front and heel even on the silhouette LOD.
    for(const j of [0,m]) for(let i=1;i<n;i++) tri(rows[j][0],rows[j][i],rows[j][i+1]);
    // Continuous perimeter, with a narrow contrasting welt above the sole.
    const layers = [
      [1.00,0,0x241c1a,2],[1.055,.11,0x342621,1],[1.057,.66,0x392622,2],
      [1.07,.72,0x543426,0],[1.07,.84,0x82533b,0],[1.04,.95,0x513021,1],
    ].filter(a=>a[3]>=lod);
    const outer = rows.map((r,j)=>[j,-1,r[0]]).concat(rows.map((r,j)=>[j,1,r[n]]).reverse());
    const sole = outer.map(([j,sign,top])=>{
      const row=profile[j], [z,w,y]=row;
      const a=profile[Math.max(0,j-1)], b=profile[Math.min(m,j+1)];
      const nz=(a[1]-b[1])/(b[0]-a[0]);
      return [...layers.map(([scale,t,c])=>leather(sample(sign*w*scale,mix(y,floor(row),t),z,[sign,t===0?-.68:.08,nz]),c,1,0,162)),top];
    });
    for(let i=0;i<sole.length;i++) {
      const a=sole[i], b=sole[(i+1)%sole.length];
      for(let j=1;j<a.length;j++) {
        tri(a[j-1],b[j-1],a[j]); tri(a[j],b[j-1],b[j]);
      }
    }
    const underside = i=>sole[sole.length-1-i][0];
    for(let i=1;i<=m;i++) {
      tri(sole[i-1][0],sole[i][0],underside(i));
      tri(sole[i-1][0],underside(i),underside(i-1));
    }
    if (lod===2) continue;
    // Saddle strap across the instep. Sample the same cross-sections and
    // foot weights as the upper so the strap follows the flex of the shoe.
    const saddle=profile.map(([z],j)=>z>=58&&z<=91 ? j : -1).filter(j=>j>=0);
    const blend=(a,b,t)=>{
      const p=a.p.map((x,k)=>mix(x,b.p[k],t));
      const normal=unit(a.normal.map((x,k)=>mix(x,b.normal[k],t)));
      const w=Math.round(mix(a.ws[1],b.ws[1],t));
      return {p,normal,ws:[255-w,w,0,0],ids:a.ids};
    };
    const bands=lod===0?[0,.06,.22,.41,.485,.515,.59,.80,.94,1]:[0,.5,1];
    panel(n,bands.length-1,(u,v)=>{
      const f=bands[Math.round(v*(bands.length-1))], t=2*u-1;
      const d=f*(saddle.length-1), i=Math.min(saddle.length-2,Math.floor(d));
      const s=blend(upper(saddle[i],t),upper(saddle[i+1],t),d-i);
      const slit=Math.abs(f-.5)<.035 && Math.abs(t)<.23;
      const k=f===0||f===1 ? .60 : .96+.11*Math.cos(f*Math.PI*2);
      return leather(s,slit ? 0x301b11 : 0x644133,k,.001+.0023*fade(0,.06,Math.min(f,1-f)));
    });
    // Raised apron and fine contrasting thread along its U-shaped edge.
    const track = profile.map(([z],j)=>z>=91&&z<=166 ? j : -1).filter(j=>j>=0);
    const arc=track.map(j=>[j,-.60]).concat([[track.at(-1),-.3],[track.at(-1),0],[track.at(-1),.3]],track.map(j=>[j,.60]).reverse());
    const seam = (i,t) => {
      const [j,u]=arc[i], [z]=profile[j];
      const bend=fade(147,166,z);
      const offset=u+t*.043*(1-bend);
      const curve=.89*(1-(u/.60)**2)+t*.33;
      const s=upper(j,offset);
      return bend && curve ? blend(s,upper(j+Math.sign(curve),offset),Math.abs(curve)*bend) : s;
    };
    panel(2,arc.length-1,(u,v)=>leather(seam(Math.round(v*(arc.length-1)),2*u-1),u===.5?0x885c41:0x4a2d23,1,u===.5?.0028:.0002));
    if (lod===0) {
      for(let j=1;j<arc.length;j++) {
        const a=seam(j-1,0), b=seam(j,0);
        const dist=Math.hypot(...a.p.map((x,k)=>x-b.p[k]));
        const count=Math.max(1,Math.round(dist/.006));
        for(let i=0;i<count;i++) panel(1,1,(u,v)=>{
          const t=(i+.16+.68*v)/count, q=seam(j-1,(u-.5)*.45), r=seam(j,(u-.5)*.45);
          return leather(blend(q,r,t),0xa37959,1,.00315,182);
        });
      }
    }
  }
}

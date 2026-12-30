// The five references are registered in the pixel coordinates of portrait 5.
// Shape and UV baking share the same cross sections. No camera-facing planes.
import sharp from 'sharp';
import { fios } from './prefeito-fios.mjs';
import { olhos, orbita } from './prefeito-olhos.mjs';
import { orelhas } from './prefeito-orelhas.mjs';
import { nariz, narizAO } from './prefeito-nariz.mjs';
import { labios, boca } from './prefeito-boca.mjs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import atlas from '../../src/gfx/atlas.json' with { type:'json' };
const PI=Math.PI, layer=atlas.layers;
const mix=(a,b,t)=>a+(b-a)*t, sat=t=>Math.max(0,Math.min(1,t));
const smooth=(a,b,t)=>{const q=sat((t-a)/(b-a)); return q*q*(3-2*q)};
const bell=(x,y=0)=>Math.exp(-x*x-y*y);
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(k=>k/l)};
const blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
// y, frontal half width, rear silhouette, face plane, nasal bridge, centre x offset.
// Positions here in portrait pixels, converted to metres before packing.
const profile=[
  [104, .18, 1087,1088,0,-6], [108,29,1048,1128,0,-5],
  [116,47,1019,1151,0,-3], [130,64,997,1165,0,-4],
  [146,75,979,1170,0,-6], [158,85,969,1169,0,-3],
  [170,90,965,1161,0,0], [188,91,961,1168,0,1],
  [209,88,961,1174,0,1], [222,86,963,1178,1,0],
  [230,84,964,1178,4,0], [239,82,966,1167,9,0],
  [248,80,968,1161,14,0], [263,80,973,1161,23,0],
  [275,79,978,1162,29,0], [286,78,982,1163,35,0],
  [293,77,985,1164,35,0], [298,76,987,1166,28,0],
  [302,76,989,1169,9,0], [312,75,994,1184,2,0],
  [318,74,997,1182,0,0], [324,72,1002,1175,0,0],
  [330,71,1010,1179,0,0], [337,69,1022,1173,0,0],
  [347,64,1047,1176,0,0], [358,57,1065,1180,0,0],
  [370,45,1088,1179,0,0], [379,33,1110,1175,0,0],
  [385,19,1124,1165,0,0], [388,.16,1146,1147,0,0],
];
function section(y){
  let i=1;
  while(i<profile.length-1 && profile[i][0]<y) i++;
  const a=profile[i-1], b=profile[i], l=profile[Math.max(i-2,0)], r=profile[Math.min(i+1,profile.length-1)];
  const h=b[0]-a[0], t=sat((y-a[0])/h);
  return a.map((x,j)=>mix(x,b[j],t*t*(3-2*t))+
    h*t*(1-t)*((1-t)*(b[j]-l[j])/(b[0]-l[0])-t*(r[j]-x)/(r[0]-a[0])));
}
function angle(u){const a=(u-.5)*2*PI;return a-.49*Math.sin(a)}
// Keep the multi-view texture registration independent from the final relief.
function referencePoint(u,y,row=section(y)){
  const [,w,rear,face,nose,offset]=row, a=angle(u), c=Math.cos(a);
  let x=offset+w*Math.sin(a);
  const X=Math.abs(x);
  // Muzzle and brow ridges affect the centre of the face, not the temples.
  const plane=1160+13*smooth(260,353,y);
  const weight=smooth(188,227,y)*smooth(376,342,y);
  const cheek=mix(face,plane,weight);
  const mid=mix(rear,cheek,.45);
  let z=c<0 ? mix(mid,rear,-c) : mix(mid,cheek,Math.pow(c,.79));
  if(c>0){
    const front=smooth(.06,.48,c);
    const bridge=nose*bell(x/(12+4*smooth(256,286,y)))+12*bell((X-15)/7,(y-292)/9);
    const orbit=-11*bell((X-35)/18,(y-245)/11)+3.6*bell((X-35)/12,(y-247)/6)
      +3.5*bell((X-37)/21,(y-228)/8)+4.9*bell((X-49)/22,(y-270)/18);
    const mouth=-7*smooth(12,42,X)*bell((y-317)/17)+3*bell((X-14)/11,(y-319)/5)
      -2.6*bell((X-29)/5,(y-313+(30-X)*1.1)/15);
    const relief=(face-cheek)*bell(x/mix(62,27,smooth(225,300,y)));
    z+=(relief+bridge+orbit+mouth)*front;
  }
  // Raised, combed waves with an asymmetric part along the hair line.
  const wave=smooth(104,122,y)*smooth(183,151,y);
  const f=(Math.sin(x*.127+y*.083+Math.sin(y*.055)*2)*1.75+Math.cos(x*.23+y*.08)*.75)*wave;
  z+=f*c; x+=f*Math.sin(a);
  return [x,y,z];
}
// The reference already includes shadow below the brows. Give the orbital
// rim a continuous transition into the cheekbone, including the outer cheek
// visible in three-quarter view. Work in mm, leaving the nose tip and chin.
function point(u,y){
  const p=referencePoint(u,y), x=p[0], X=Math.abs(x);
  const front=smooth(.08,.54,Math.cos(angle(u)));
  if(!front || y<180 || y>360) return p;
  const w=front*smooth(180,207,y)*smooth(360,330,y);
  const brow=-4*bell(x/62,(y-224)/13);
  const eye=6.9*bell((X-35)/20,(y-245)/11);
  const cheek=8.1*bell((X-44)/29,(y-276)/36)
    +5.6*bell((X-43)/30,(y-310)/27)-1.8*bell((X-49)/22,(y-270)/17);
  const base=4.6*bell(x/16,(y-303)/5)+1.9*bell(x/21,(y-324)/4);
  p[2]+=w*(brow+eye+cheek*smooth(0,23,X)+base);
  p[0]+=w*3.3*(x/61)*bell((y-278)/46);
  return labios(...nariz(...p,front),front);
}
const xyz=([x,y,z])=>[x*.001,1.658+(246-y)*.001,(z-1024)*.001];
const st=(u,y)=>[u,.012+.625*(y-104)/284];
function normal(fn,u,v,du,dv){
  const [x,y,z]=fn(u+du,v).map((x,i)=>x-fn(u-du,v)[i]);
  const [a,b,c]=fn(u,v+dv).map((x,i)=>x-fn(u,v-dv)[i]);
  return unit([b*z-c*y,c*x-a*z,a*y-b*x]);
}
function faceWeights(x,y,z,lower){
  const X=Math.abs(x), ids=[4,5,x>0?33:34,35];
  const ws=[255,0,0,0];
  if (y<179) {
    // In portrait coordinates y increases downwards. Anchor the hairline
    // above the forehead and taper the short hair towards the nape.
    const front=smooth(1020,1140,z);
    const tips=smooth(mix(179,164,front),116,y);
    const wave=Math.sin(x*.127+y*.083+Math.sin(y*.055)*2);
    ids[1]=30; // hair, relative to head
    ws[1]=Math.round(246*tips*mix(.27,1,front)*(.94+.06*wave));
  } else if (y<263) {
    ids[1]=x>0?7:36;
    ws[1]=Math.round(172*bell((X-35)/23,(y-226)/10)*smooth(1100,1140,z));
  } else {
    const front=smooth(1030,1150,z), open=smooth(294,363,y);
    const corner=bell((X-26)/15,(y-324)/13)*front;
    const mouth=smooth(31,14,X)*smooth(1130,1160,z);
    const upper=!lower && y<=324;
    ws[2]=Math.round(155*corner);
    ws[3]=upper?Math.round(186*mouth*bell(X/21,(y-324)/9)):0;
    ws[1]=Math.round((255-ws[2]-ws[3])*mix(open*.79*front,upper?0:.96,mouth));
  }
  ws[0]=255-ws[1]-ws[2]-ws[3];
  return {ids,ws};
}

export function rosto(context){
  const {lod,vertex,panel,uv,pbr,tri}=context;
  function skin(p,n,t,weight){
    const i=vertex({p,normal:n,...weight},0xffffff);
    uv[2*i]=t[0]; uv[2*i+1]=t[1];
    pbr[4*i]=172; pbr[4*i+2]=43; pbr[4*i+3]=layer;
    return i;
  }
  // Refine only the facial features, leaving the back of the skull light.
  // Join different row counts with a zipper so no T-junctions open in motion.
  const n=[88,60,36][lod], refinement=[3,2,2][lod];
  const rows=[...new Set([...profile.map(r=>r[0]),227,235,245,247,250,258,280,307,322,326])].sort((a,b)=>a-b);
  const upper=[], lower=[];
  const surface=(u,y,below)=>{
    const p=point(u,y);
    const lid=orbita(p,y,below);
    return {p,lid};
  };
  let prev;
  for(let j=0;j<rows.length-1;j++){
    const l=rows[j], h=rows[j+1], eyes=l>=235&&l<258, mouth=l>=307&&l<337;
    const step=l>=286&&l<302?[.66,1.22,1.92][lod]
      : eyes||mouth||l>=280&&l<307 ? [1.27,1.75,2.8][lod]
      : l>=222&&l<347?[2.95,4.4,6][lod]:[4.2,6.2,12][lod];
    const m=Math.ceil((h-l)/step);
    for(let k=0;k<=m;k++){
      const cut=l===247||l===324;
      if(j&&k===0&&!cut)continue;
      const y=mix(l,h,k/m), row=[], below=l>=247, bottom=l>=324;
      const us=[];
      let margin;
      for(let a=0;a<n;a++){
        const d=Math.abs((a+.5)/n-.5);
        const extent=y>=230&&y<=263?.205:y>=275&&y<=337?.15:0;
        // Keep the dense grid under the nose, not on the nape.
        if(lod===0&&y>=226&&y<=339&&d>.25&&a%2)continue;
        const count=y>=286&&y<=302&&d<.09?[5,3,3][lod]:d<extent?refinement:1;
        for(let b=0;b<count;b++)us.push((a+b/count)/n);
      }
      us.push(1);
      for(const u of us){
        const {p,lid}=surface(u,y,below), [x,,z]=p;
        const get=(s,t)=>xyz(surface(s,t,below).p);
        const nostril=y>286&&y<302&&Math.abs(x)<22;
        const N=normal(get,u,y,nostril?.00125:.0025,nostril?.34:y>=226&&y<=340?.66:2.3);
        const weight=faceWeights(x,y,z,bottom);
        if(lid?.lid){
          const w=Math.round(255*lid.lid);
          weight.ids[2]=6;weight.ws[2]=w;
          weight.ws[1]=Math.min(255-w,weight.ws[1]);
          weight.ws[0]=255-w-weight.ws[1];
        }
        const i=skin(xyz(p),N,st(u,lid?.row??y),weight);
        if(lid){
          const shade=Math.round(255*(1-lid.lash*(below?.21:.63)));
          context.col.fill(shade,4*i,4*i+3);
        }
        context.col[4*i+3]=Math.round(255*(lid?.ao??1)*narizAO(x,y,z,z>1120?1:0));
        if(y===247&&lid&&Math.abs(Math.abs(x)-34)<16){
          // Return the lash line into the socket so oblique views see a
          // waterline instead of the cut edge of a paper-thin surface.
          const q=xyz(p);
          q[2]-=.004;
          q[1]+=(below?-1:1)*.00045;
          const normal=unit([0,below?1:-1,.35]);
          const at=vertex({p:q,normal,...weight},below?0x98574c:0x45211b);
          pbr[4*at+2]=42;
          if(margin){
            tri(margin.i,margin.at,i);
            tri(i,margin.at,at);
          }
          margin={i,at};
        }else margin=null;
        if(y===324&&Math.abs(x)<=34&&z>1130)(bottom?lower:upper).push(i);
        row.push({u,i});
      }
      if(prev&&!(cut&&k===0)){
        let a=0,b=0;
        while(a+1<prev.length||b+1<row.length){
          const i=prev[a].i, j=row[b].i;
          if((prev[a+1]?.u??2)<=(row[b+1]?.u??2))tri(i,j,prev[++a].i);
          else tri(i,j,row[++b].i);
        }
      }
      prev=row;
    }
  }
  olhos(context);
  boca(context,upper,lower);
  orelhas(context);
  fios(context,(u,y)=>{
    const q=point(u,y);
    return {p:xyz(q),...faceWeights(...q,false)};
  });
  // Underlap the shirt and the jaw when the character nods or looks sideways.
  panel([40,24,14][lod],12,(u,v)=>{
    const a=u*2*PI, c=Math.cos(a), s=Math.sin(a), k=Math.round(smooth(.28,.82,v)*255);
    const r=.072-.006*smooth(.1,.5,v)-.021*smooth(.62,1,v);
    const depth=.024+.011*v+c*(r+.004)+.012*smooth(.38,.85,v)
      +.013*smooth(-.2,-.96,c)*(1-smooth(.38,.69,v));
    return skin([r*s,1.438+.19*v,depth],unit([s,.03,c]),
      [.35+.064*u,.685+.265*(1-v)],{ids:[3,4,0,0],ws:[255-k,k,0,0]});
  });
}

// Reserve the bottom-left third of the additional sheet for embroidery.
export function acabamento({uv,pbr,pos}){
  for(let k=0;k<pbr.length;k+=4)if(pbr[k+2]===44){
    const j=k/4*3;
    pbr[k+3]=layer;
    uv[k/2]=.5+.91*pos[j];
    uv[k/2+1]=.046+(1.55-pos[j+1])*.64;
  }
  for(let k=0;k<pbr.length;k+=4)if(pbr[k+2]===45){
    pbr[k+3]=layer; uv[k/2]=.015625+uv[k/2]*.3125; uv[k/2+1]=.671875+uv[k/2+1]*.3125;
  }
}

function colour({data,info:{width:w,height:h}},x,y){
  const i=Math.max(0,Math.min(w-2,Math.floor(x))), j=Math.max(0,Math.min(h-2,Math.floor(y)));
  const a=sat(x-i), b=sat(y-j), k=(i+j*w)*3, l=k+w*3;
  return [0,1,2].map(d=>mix(mix(data[k+d],data[k+3+d],a),mix(data[l+d],data[l+3+d],a),b));
}
const hair=[54,48,44], beard=[103,96,90];
function edge(rgb,fill){
  const [r,g,b]=rgb;
  // Reject the neutral cyclorama behind the hair and ears at the silhouette.
  return blend(rgb,fill,smooth(143,192,Math.min(g,b))*smooth(-28,-4,b-r));
}
function project(refs,u,y,row){
  const [right,,back,left,face]=refs;
  const [x,,z]=referencePoint(u,y,row), a=Math.abs(angle(u)), X=Math.abs(x);
  const scalp=y<184 || (y<310 && z<1080);
  const fill=scalp ? hair : y>287 ? beard : [180,123,95];
  // The front photograph includes a stripe of silver hair at the temple.
  // Draw that boundary from the profile only, with skin under its edge.
  const templeInset=smooth(47,67,X)*smooth(166,191,y)*smooth(237,214,y);
  const front=edge(colour(face,231+x*(.988-.16*templeInset),y),fill);
  // Register the profiles at the tragus. Ears have their own separate islands.
  // At the temples the profile photo sees the hairline further back
  // than a frontal projection. Register the sideburn before blending.
  const hairline=smooth(143,176,y)*smooth(258,223,y);
  let Z=z-16*hairline*smooth(1070,1113,z);
  if(y>228&&y<312)Z+=smooth(228,246,y)*smooth(312,298,y)*smooth(1079,1064,z)*smooth(1010,1030,z)*(z<1045?1019-z:1073-z);
  const side=edge(colour(face,Z,y),fill);
  const other=edge(x<0?colour(right,465+(Z-1046)*.69,y*.687):colour(left,490-(Z-1046)*.69,y*.687),fill);
  const temple=blend(side,other,.21*smooth(1155,1080,z)*smooth(344,280,y));
  // Use the back plate for the nape. Fade behind the ear, never over the eyes.
  const nape=edge(colour(back,480-x*.67,Math.min(219,y*.676)),fill);
  const towardSide=mix(smooth(1.25,1.7,a),smooth(.59,1.01+.12*hairline,a),smooth(32,49,X));
  let rgb=blend(front,temple,towardSide);
  if(y<165) rgb=blend(rgb,temple,smooth(.44,1.4,a)*.5);
  // All longitudes meet at the crown. Don't project the pale studio
  // backdrop into this small cap when the profile is tangent to the camera.
  rgb=blend(rgb,hair,smooth(117,104,y)*smooth(81,150,rgb[1]));
  rgb=blend(rgb,nape,smooth(1.94,2.56,a)*smooth(350,314,y));
  if(y>326) rgb=blend(rgb,beard,smooth(327,360,y)*smooth(1.35,2.8,a)*.66);
  // Retain small iris highlights, and store a lid mask for the blink shader.
  const eye=smooth(1.08,.65,Math.hypot((X-35)/18,(y-247)/7.5))*smooth(.9,.54,a);
  // Compensate for portrait shading baked into the eye socket and the
  // hollow below the malar ridge. The renderer adds its own shadow there.
  // Exclude hair, eyebrows, iris and beard from the diffuse correction.
  const skin=smooth(12,42,rgb[0]-rgb[2])*smooth(1.38,.85,a);
  const socket=bell((X-34)/25,(y-247)/18)*smooth(227,239,y);
  const hollow=bell((X-47)/23,(y-295)/25);
  const fillLight=skin*(1-.96*eye)*(27*socket+22*hollow)*smooth(195,85,rgb[1]);
  return [rgb[0]+fillLight,rgb[1]+fillLight,rgb[2]+fillLight*.9,eye];
}

// Re-register the fabric from the two full-length plates in the rig's
// rest pose. Use lightness only so the cloth still receives scene light.
function fabric(refs,x,y) {
  const X=Math.abs(x);
  if(X>.51||y<.08||y>1.55)return 128;
  const [,front,back]=refs;
  let f=0;
  if(y<.93 && X<.23){
    const t=sat((y-.09)/.85), section=.133-.034*t;
    // Both outside legs use the unobstructed knee. The other leg is
    // partially hidden by the fringe in the front reference.
    const sx=480-(82-17*t+sat((X-section)/.15+.5)*(70+26*t)-(35+13*t));
    const sy=1143-t*440+(x>0?Math.sin(t*7)*14:0);
    const [r,g,b]=colour(front,sx,sy);
    const opacity=smooth(.05,.1,X)*smooth(.93,.865,y)*smooth(.09,.14,y);
    f=(g-210)*2.3*opacity*smooth(30,12,r-b);
  } else if(X>.205){
    const a=(X-.167)*.59+(1.43-y)*.81, b=(X-.167)*.81-(1.43-y)*.59;
    const d=Math.min(.34,Math.max(.01,a*.855)), k=Math.max(-.049,Math.min(.044,b));
    const [,g,B]=colour(front,332-351*d-457*k,336+503*d-328*k);
    f=(g-58)*3.8*smooth(9,20,B-g)*smooth(.195,.245,X)*smooth(.405,.322,a);
  } else if(y>.943){
    // Select the clear side of the back, avoiding the white ceremonial band.
    const t=sat((y-.95)/.535), px=480+x*560, py=687-414*t;
    const line=327+256*t;
    const sample=px>line-58&&px<line+58 ? (line>478 ? 355+X*277 : 592-X*185) : px;
    const [,g,b]=colour(back,sample,py);
    f=(g-60)*3.1*smooth(12,23,b-g)*smooth(.944,1.01,y)*smooth(1.499,1.413,y);
  }
  return Math.round(127.5+Math.min(87,Math.max(-93,f)));
}

async function shield(size){
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256">
  <defs>
    <linearGradient id="thread" x2="1" y2=".25">
      <stop stop-color="#aa772d"/><stop offset=".32" stop-color="#f1d692"/>
      <stop offset=".7" stop-color="#c69541"/><stop offset="1" stop-color="#fce4a0"/>
    </linearGradient>
  </defs>
  <g stroke="#97692a" fill="url(#thread)" stroke-width="3" stroke-linejoin="round">
    <path d="M72 57L59 24 87 40 94 17 115 37 128 10 141 37 162 17 169 40 197 24 184 57Z"/>
    <path d="M70 49Q128 41 186 49L182 65H74Z"/>
    <path d="M23 59Q128 46 233 59L224 155Q218 205 128 248Q38 205 32 155Z"/>
  </g>
  <g fill="#fcdf9b" stroke="#906326" stroke-width="2">${[59,94,128,162,197].map((x,i)=>'<circle r="5" cx="'+x+'" cy="'+[24,17,10,17,24][i]+'"/>').join('')}</g>
  <path fill="#9fc6df" stroke="#e5cf98" stroke-width="3" d="M31 67Q128 54 225 67L216 155Q211 199 128 238Q45 199 40 155Z"/>
  <g text-anchor="middle" font-family="Arial, sans-serif" fill="#183e65" font-weight="bold">
    <text x="128" y="108" font-size="22">PREFEITURA</text>
    <text x="126" y="181" font-size="86" stroke="#183e65" stroke-width="2">Rio</text>
  </g></svg>`;
  return sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
}
// Remove broad changes in photographic exposure before applying game lights.
// A skin-weighted neighbourhood keeps the eye sockets and the beard out of
// the colour estimate. Preserve local detail (pores, lines, lips and stubble).
async function diffuse(data,skin,S){
  const sums=Buffer.alloc(S*S*3);
  for(let i=0;i<skin.length;i++){
    const k=i*3;
    sums[k]=Math.round(data[k+1]*skin[i]/255);
    sums[k+1]=skin[i];
  }
  const low=await sharp(sums,{raw:{width:S,height:S,channels:3}}).blur(16).raw().toBuffer();
  for(let i=0;i<skin.length;i++){
    const k=i*3, w=skin[i]/255;
    if(!w)continue;
    const mean=low[k]*255/Math.max(low[k+1],1);
    const g=data[k+1], amount=w*smooth(12,90,low[k+1]);
    const correction=Math.max(-36,Math.min(36,(129-mean)*.51))+(129-g)*.09;
    // Rein in the orange cast of highlights and the red of shaded temples.
    const tone=[g+52,g,g-26];
    for(let c=0;c<3;c++){
      const value=mix(data[k+c],tone[c],.30*w)+amount*correction;
      data[k+c]=Math.round(Math.min(255,Math.max(0,value)));
    }
  }
}
export async function preparar(dir){
  const refs=await Promise.all([1,2,3,4,5].map(async n=>{
    const pic=await sharp(join(dir,n+'-Foto-'+n+'.jpg')).removeAlpha().raw().toBuffer({resolveWithObject:true});
    const {width,height}=pic.info;
    if(width!==(n===5?1280:960)||height!==(n===5?720:1280)) throw Error('Unexpected turnaround size: '+n);
    return pic;
  }));
  const S=1024, L=S*S, data=Buffer.alloc(L*3), mask=Buffer.alloc(L), alpha=Buffer.alloc(L,255);
  const crest=await shield(320), folds=Buffer.alloc(L,128);
  const skin=Buffer.alloc(L), ao=Buffer.alloc(L,255);
  for(let j=0;j<S;j++){
    const v=(j+.5)/S, y=Math.min(388,Math.max(104,104+284*(v-.012)/.625)), row=section(y);
    for(let i=0;i<S;i++){
      const u=(i+.5)/S,k=i+j*S;
      folds[k]=fabric(refs,(u-.5)/.91,1.55-(v-.046)/.64);
      let rgb;
      if(v<.655){
        rgb=project(refs,u,y,row);
        mask[k]=Math.round(rgb[3]*255);
        const warm=smooth(14,53,rgb[0]-rgb[2])*smooth(54,109,rgb[0]);
        skin[k]=Math.round(255*warm*(1-rgb[3]));
        ao[k]=Math.round(255-17*rgb[3]);
      } else if(u<.344){
        const x=i-16,Y=j-688;
        const p=4*(x+Y*320);
        alpha[k]=x<0||x>=320||Y<0||Y>=320?0:crest[p+3];
        rgb=alpha[k]>20?[crest[p],crest[p+1],crest[p+2]]:[182,145,72];
      } else if(u<.421){
        const a=(u-.35)/.064*2*PI,c=Math.cos(a),s=Math.sin(a);
        const vNeck=sat((v-.746)/.168);
        const col=colour(refs[4],177+110*(.5+.5*s),393+45*vNeck);
        const side=edge(colour(refs[4],1031+c*19+7*vNeck,325+40*vNeck),[149,94,68]);
        // The collar and beard on the plates are not neck albedo. Keep
        // only skin detail and let the jaw cast a graded contact shadow.
        const neck=blend(side,col,smooth(-.15,.71,c));
        const detail=smooth(22,53,neck[0]-neck[2])*smooth(75,139,neck[0]);
        const tendon=bell((Math.abs(s)-.67+.34*vNeck)/.145);
        const throat=bell(s/.19,(vNeck-.54)/.22)*smooth(.33,.9,c);
        const form=6*tendon+5*throat-6*bell((Math.abs(s)-.77+.34*vNeck)/.09);
        rgb=blend([182,132,105],neck,.40*detail).map(q=>q+form);
        skin[k]=255;
        const chin=smooth(.882,.802,v+.041*(1-c));
        ao[k]=Math.round(253-77*chin-24*smooth(.86,.94,v));
      } else {
        const a=u>.69, z=1015+66*(u-(a?.71:.43))/.24, yy=238+84*(v-.687)/.28;
        const side=a ? colour(refs[0],465+(z-1045)*.69,yy*.685) : colour(refs[3],489-(z-1045)*.69,yy*.685);
        rgb=blend(edge(colour(refs[4],z,yy),[165,100,78]),edge(side,[165,100,78]),.32);
        skin[k]=Math.round(255*smooth(11,41,rgb[0]-rgb[2]));
      }
      for(let d=0;d<3;d++)data[k*3+d]=Math.min(255,Math.round(rgb[d]));
    }
  }
  await diffuse(data,skin,S);
  // Red is reserved for cloth folds. Green holds the portrait's skin mask.
  for(const size of [1024,512,256]){
    const folder=fileURLToPath(new URL('../../public/assets/p/t'+size+'/',import.meta.url));
    const channel=src=>sharp(src,{raw:{width:S,height:S,channels:1}}).resize(size,size).greyscale().raw().toBuffer();
    const maps=Buffer.concat([await channel(folds),await channel(skin),await channel(ao),await channel(alpha),await channel(mask)]);
    await sharp(data,{raw:{width:S,height:S,channels:3}}).resize(size,size).sharpen({sigma:.8,m1:.55,m2:1.15}).webp({quality:97,smartSubsample:true}).toFile(join(folder,'prefeitoc.webp'));
    await sharp(maps,{raw:{width:size,height:size*5,channels:1}}).webp({lossless:true}).toFile(join(folder,'prefeiton.webp'));
  }
}

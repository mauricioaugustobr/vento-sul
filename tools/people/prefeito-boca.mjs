// Portrait coordinates in millimetres, Y down, Z towards the viewer.
const ramp=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const bell=(a,b=0)=>Math.exp(-a*a-b*b);
const unit=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};

export function labios(x,y,z,front){
  if(!front || y<=306 || y>=356 || Math.abs(x)>41)return [x,y,z];
  const X=Math.abs(x), d=y-324, w=front*ramp(306,311,y)*ramp(356,348,y)*ramp(41,32,X);
  // Follow the cupid's bow into both corners. The two halves of the
  // vermilion share this exact curve at rest, even when sampled coarsely.
  const bow=.50*bell(x/4.7)-.72*bell((X-8)/4.8)+1.1*bell((X-28)/6);
  const span=ramp(30,12,X), dip=bell((X-7.5)/5.2);
  const philtrum=(1.1*dip-1.2*bell(x/3.3))*bell((y-313)/6);
  const upper=(2.8+.75*dip+.48*bell(x/5))*bell((d+3.2+.75*dip)/2.6);
  const lower=3.35*bell((d-4.5)/4.1)-1.75*bell((d-14)/4.8);
  const seam=-1.35*bell(d/1.35);
  const corner=-2.3*bell((X-27)/4.2,(d-1)/3.8);
  return [x,y+w*bow*bell(d/7.5),z+w*(philtrum+span*(upper+lower+seam)+corner)];
}

// The inner lips and the back of the mouth share a continuous mesh. Each
// return inherits its outside edge's exact weights, including the lip corners.
export function boca({lod,vertex,panel,pos,pbr,col,joints,weights},upper,lower){
  if(upper.length!==lower.length || upper.length<3)throw Error('Missing lip edges');
  const enamel=0xcebda6, shadow=0x38151a, jaw=5, head=4;
  const fixed=bone=>({ids:[bone,0,0,0],ws:[255,0,0,0]});
  function inside(p,normal,rig,tint,occlusion,roughness=.95){
    const i=vertex({p,normal:unit(normal),...rig},tint);
    pbr[4*i]=Math.round(roughness*255);
    pbr[4*i+2]=42;
    col[4*i+3]=Math.round(occlusion*255);
    return i;
  }
  // Use all lip vertices at the front. Duplicate the cut only for its
  // change of material, keeping the position and skinning coincident.
  const rings=[4,3,2][lod];
  panel(upper.length-1,2*rings,(u,v)=>{
    const k=Math.round(u*(upper.length-1)), sign=v<.5?1:-1;
    const i=(sign>0?upper:lower)[k], x=pos[3*i], y=pos[3*i+1], z=pos[3*i+2];
    const t=1-Math.abs(2*v-1), side=Math.min(1,Math.abs(x)/.034);
    const depth=.023-.006*side, fold=Math.sin(t*Math.PI);
    const p=[x*(1-.14*t*t),y+sign*.0058*fold*(1-.75*side),z-depth*t];
    const rig=t===1?{ids:[head,jaw,0,0],ws:[128,127,0,0]}:
      {ids:joints.slice(i*4,i*4+4),ws:weights.slice(i*4,i*4+4)};
    const tint=t===0?0x793a36:t<.5?shadow:0x200e12;
    return inside(p,[x*14,-sign*(1-t),.24+t],rig,tint,.18+.53*(1-t));
  });

  // Separate incisors and canines along curved dental arches. Round off
  // each cutting edge, darkening its sides where adjacent crowns meet.
  const cuts=[[0,.0084,.0149,.0207],[0,.0058,.0117]];
  for(const side of [-1,1])for(let row=0;row<2;row++){
    const sign=row?-1:1, rig=fixed(row?jaw:head);
    const edges=cuts[row], count=lod===2?(row?1:2):edges.length-1;
    for(let tooth=0;tooth<count;tooth++){
      const l=edges[tooth],r=edges[tooth+1];
      panel([7,4,3][lod],[4,2,1][lod],(u,v)=>{
        const a=2*u-1, end=Math.abs(a)**4;
        const x=side*((r+l)/2+(r-l)*a*(.495-.046*(1-v)**3));
        const y=(row?1.5776:1.5786)+sign*(.00046*end+.00035*tooth+.0086*v);
        const z=(row?.1405:.143)-18*x*x-.001*end-.0012*(1-v)**6-.0015*v*v;
        const normal=[x*36+side*.54*a**3,-sign*.73*(1-v)**4,1];
        return inside([x,y,z],normal,rig,enamel,(row?.38:.58)*(1-.48*end)*(1-.65*v),.78);
      });
    }
  }
}

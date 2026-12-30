// Swept locks drawn on the same (longitude, portrait row) surface as the
// head. Each fibre is its own tapered triangular tube, including on mobile.
const mix = (a,b,t) => a+(b-a)*t;
const norm = v => { const d=Math.hypot(...v)||1; return v.map(x=>x/d); };
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
const along = (p,d,s) => p.map((x,i)=>x+d[i]*s);
const diff = (a,b) => a.map((x,i)=>x-b[i]);
const curve = (a,b,c,d,t) => (1-t)**3*a+3*t*(1-t)**2*b+3*t*t*(1-t)*c+t**3*d;

export function fios({lod,vertex,tri,uv,pbr},scalp) {
  const steps=[9,9,6][lod], copies=[5,1,1][lod];
  // Keep the same guide and the same free end when switching LOD.
  for(let lock=0;lock<148;lock++){
    if(lod===2 && lock%3)continue;
    let seed=Math.imul(0x9e3779b9,lock+1);
    const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const signed=()=>2*rng()-1;
    const crest=lock<64, side=lock>=99, sign=lock%2?1:-1;
    const a=rng(), b=rng();
    let U,Y;
    if(crest){
      // The part breaks toward the temple. Keep the centre fuller, sweeping
      // across and back without ending in a straight line above the brow.
      const u=.296+.358*a, h=120+39*b;
      const d=(u>.605?.75:-1)*(.10+.099*rng());
      U=[u,u+d*.11,u+d*.72,u+d];
      Y=[h,h-24-8*a,109+19*b,111+24*b+9*rng()];
    }else if(!side){
      // Stagger the sweep across the crown so the part is not a sharp ridge.
      const u=.5+sign*(.012+.29*a);
      U=[u,u+sign*.075,u+sign*.182,u+sign*.24];
      Y=[115+29*b,105+11*b,107+13*a,123+27*b];
    }else{
      // Silver threads start behind the hairline, above the ears.
      const u=.5+sign*(.248+.125*a), h=131+69*b;
      U=[u,u+sign*.045,u+sign*.091,u+sign*.124];
      Y=[h,h-19,h-18,h-1+9*a];
    }
    const free=rng()<.17;
    // Preserve the original seed sequence for the shape and colour of each
    // lock, skipping the former length and flexibility samples.
    rng();
    const phase=rng(), pale=side?.45:.19;
    for(let fibre=0;fibre<copies;fibre++){
      const drift=signed()*.012, spread=signed()*3.6;
      rng();
      const end=(.78+.22*rng())*(fibre===0?1:.96);
      const w=(.000155+.00019*rng())*[1,1.76,2.16][lod];
      const silver=rng()<pale;
      const gray=Math.round(silver?93+49*rng():32+47*rng());
      const color=(gray+4)*65536+gray*256+gray-(silver?3:5);
      const strandId=(phase+.045*signed()+1)%1;
      const lift=(free?8.6:1.3)+signed()*1.9, fan=signed()*.017;
      const strand=[];
      for(let j=0;j<=steps;j++){
        const t=j/steps, s=t*end;
        const u=curve(...U,s)+drift+fan*t*t;
        const raw=curve(...Y,s)+spread+Math.sin(s*7+phase*6)*1.35;
        const y=106+Math.log1p(Math.exp((raw-106)/2.8))*2.8;
        const p=scalp(u,y);
        const n=norm([p[0]*1.36,p[1]-1.69,(p[2]-.05)*1.08]);
        // Start inside the surface. Arch out, then free only the last third.
        const h=-.0027*(1-t)**6+.0021*Math.sin(t*Math.PI)+.001*lift*t*t;
        strand.push({p:along(p,n,h),n});
      }
      // Smooth changes of direction where the guide crosses the crown.
      // Leave both ends fixed and project the curve just above the scalp.
      for(let pass=0;pass<3;pass++){
        const points=strand.map(s=>s.p);
        for(let j=1;j<steps;j++){
          const {p,n}=strand[j];
          const avg=points[j-1].map((v,i)=>(v+points[j+1][i])*.5);
          const delta=diff(avg,p);
          const inset=Math.min(0,delta.reduce((a,v,i)=>a+v*n[i],0));
          strand[j].p=along(p,along(delta,n,-.72*inset),.63);
        }
      }
      let prev;
      for(let j=0;j<=steps;j++){
        const t=j/steps, {p,n}=strand[j];
        const tangent=norm(diff(strand[Math.min(j+1,steps)].p,strand[Math.max(0,j-1)].p));
        const sideAxis=norm(cross(tangent,n)), up=norm(cross(sideAxis,tangent));
        const radius=w*(1-.80*t**2.3), ring=[];
        for(let i=0;i<3;i++){
          const theta=i*2*Math.PI/3;
          const normal=along(up.map(k=>k*Math.cos(theta)),sideAxis,Math.sin(theta));
          const k=vertex({p:along(p,normal,radius),normal,ids:[4,0,0,0],ws:[255,0,0,0]},color,0,.76+.24*t);
          uv[k*2]=t; uv[k*2+1]=strandId;
          pbr[4*k]=194; pbr[4*k+2]=47;
          ring.push(k);
        }
        if(prev)for(let i=0;i<3;i++){
          const k=(i+1)%3;
          tri(prev[i],prev[k],ring[i]); tri(ring[i],prev[k],ring[k]);
        }
        prev=ring;
      }
    }
  }
}

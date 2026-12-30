import atlas from '../../src/gfx/atlas.json' with { type:'json' };

const bell=(x,y=0)=>Math.exp(-x*x-y*y);
function fade(a,b,v){
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
}

// Signed depth of one continuous pinna. Distances use the portrait's mm
// scale, centred at (1048,272), with positive z towards the nose and y down.
function surface(a,b){
  const r=Math.sin(b), h=Math.cos(b), t=r*Math.sin(a);
  const y=34*t;
  const z=8*t+23*r*(1-.17*t)*Math.cos(a);
  const front=fade(-.03,.37,h);
  const base=79.3-.202*z-.077*y+8.4*h*(1.5-.5*h*h);

  // The rolled outer rim fades into the lobe and turns inward at its root.
  const roll=fade(26,12,y)*fade(13,1,z+.58*y);
  const rim=bell((r-.874)/.112)*roll;
  const groove=bell((r-.688)/.089)*roll;
  const root=bell((z+.51*y-1.8)/3.7,(y+12)/7.8);

  // Antihelix: a curved stem splits into superior and inferior crura,
  // with the triangular fossa between them and the scapha above the rim.
  const fork=fade(-15,-6,y);
  const stem=bell((z+8.4-.046*(y+1)**2)/3.9,(y-2)/12.7)*fork;
  const superior=bell((z+8.7+.12*y)/3.5,(y+15)/7.7)*(1-fork);
  const inferior=bell((y+11+.64*(z+3))/2.75,(z+3)/5.8);
  const fossa=bell((z+2)/4.1,(y+18)/4.7);

  // The floor of the concha lies behind both cartilaginous flaps.
  const bowl=bell((z-2)/9.9,(y-2)/10.8);
  const canal=bell((z-7.1-.31*y)/3.9,(y-4)/5.4);
  const tragus=bell((z-13-.18*y)/3.85,(y-1)/7.4);
  const antitragus=bell((z-4)/5.5,(y-12)/3.4);
  const notch=bell((z-10.2)/3,(y-11)/3.6);
  const lobe=bell((z-8)/10,(y-24)/8.3);
  const relief=4.25*rim-1.6*groove+2.9*root+3.3*(stem+superior)
    +2.35*inferior-1.5*fossa-3.75*bowl-1.46*canal
    +4.2*tragus+2.65*antitragus-1.8*notch+2.45*lobe;
  const shade=1-front*(.065*groove+.04*fossa+.082*bowl+.14*canal+.08*notch);
  return {p:[base+front*relief,-y,z],shade};
}

// Differentiate the same folded surface on both sides of the helix.
function normal(a,b){
  const d=.024;
  const difference=(v,w)=>v.p.map((q,k)=>q-w.p[k]);
  const [x,y,z]=difference(surface(a,b+d),surface(a,b-d));
  const [i,j,k]=difference(surface(a+d,b),surface(a-d,b));
  const n=[y*k-z*j,z*i-x*k,x*j-y*i], len=Math.hypot(...n);
  return n.map(q=>q/len);
}

export function orelhas({lod,vertex,tri,uv,pbr}){
  const n=[48,32,20][lod], outer=[23,16,10][lod], inner=[8,6,4][lod];
  for(const side of [-1,1]){
    // Every ring shares its seam and both poles are single vertices.
    const emit=(a,b)=>{
      const {p:[x,y,z],shade}=surface(a,b);
      const N=normal(a,Math.max(.001,Math.min(Math.PI-.001,b)));
      N[0]*=side;
      const p=[side*x*.001,1.632+y*.001,.024+z*.001];
      const i=vertex({p,normal:N,ids:[4,0,0,0],ws:[255,0,0,0]},0xffffff,0,shade);
      uv[2*i]=(side>0?.43:.71)+.24*(z+33)/66;
      uv[2*i+1]=.687+.28*(34-y)/84;
      pbr[4*i]=172; pbr[4*i+2]=43; pbr[4*i+3]=atlas.layers;
      return i;
    };
    const pole=emit(0,0);
    let prev;
    for(let j=1;j<outer+inner;j++){
      const t=j/outer;
      const b=Math.PI*.5*(j<=outer?t*(.69+.31*t):1+(j-outer)/inner);
      const ring=Array.from({length:n},(_,i)=>emit(i*2*Math.PI/n,b));
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        if(!prev) tri(pole,ring[i],ring[k]);
        else {
          tri(prev[i],ring[i],ring[k]);
          tri(prev[i],ring[k],prev[k]);
        }
      }
      prev=ring;
    }
    const back=emit(0,Math.PI);
    for(let i=0;i<n;i++)tri(prev[i],back,prev[(i+1)%n]);
  }
}

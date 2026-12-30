// Eyes and eyelids use the same centre of rotation, in portrait millimetres.
// The inner edges are part of the face mesh. The eye can turn freely behind them.
const axis=34, back=116.1, radius=16.45, half=14.2, centre=247;
const sat=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const bell=x=>Math.exp(-x*x);

export function orbita(p,y,lower){
  const x=Math.abs(p[0])-axis, z=p[2]-1024;
  if(z<100 || Math.abs(x)>24 || y<227 || y>271)return;
  const t=x/half, d=Math.abs(y-centre);
  const aperture=Math.max(0,1-t*t)**.72;
  const top=(4.35-.48*t)*aperture, bottom=(3.58+.35*t)*aperture;
  const extent=lower?bottom:-top;
  const fade=smooth(19,0,d), corner=smooth(20.5,14.4,Math.abs(x));
  const dy=y-centre+fade*(extent+corner*(.32-.53*t));
  const r=Math.sqrt(Math.max(0,radius**2-x*x-dy*dy));
  const rim=Math.sqrt(Math.max(0,17.48**2-x*x-dy*dy));
  const duct=smooth(6,15,-x);
  const taper=Math.max(rim,9.2-.29*Math.abs(dy))+2.7*duct;
  // An everted edge, a small waterline and the crease under the brow.
  const along=smooth(20,13,Math.abs(x));
  const thickness=(lower?.53:.76)*bell((d-1.65)/1.55)-.28*bell(d/.68);
  const fold=lower?-.68*bell((d-7)/2.2):-1.20*bell((d-6.3)/1.6);
  const depth=mix(z,back+taper,corner*smooth(8,0,d))+(thickness+fold)*along;
  p[1]=centre+dy;
  p[2]=1024+Math.max(depth,r>0?back+r+.51:0);
  // Rotate around the common X axis. The required angle is smaller at
  // both canthi, which stay attached even during a full blink.
  const chord=Math.sqrt(Math.max(1,17.4**2-x*x));
  const angle=Math.asin(sat(top/chord))+Math.asin(sat(bottom/chord));
  const lid=lower?0:sat((angle+.055*aperture)/.615)*smooth(12,0,d);
  const lash=along*bell(d/(lower?.95:1.35));
  // UV rows next to the lashes contain skin, never a second painted eye.
  const edge=(lower?8.5:8.3)*smooth(20,12,Math.abs(x))*smooth(15,0,d);
  return {lid,lash,row:y+(lower?1:-1)*edge,ao:1-.19*lash-.14*bell((d-6)/2)*along};
}

export function olhos({lod,rig,vertex,tri,pbr,uv}){
  const n=[36,24,16][lod];
  const y=(1904-centre)*.001;
  rig.joints.lids=[0,y,back*.001];
  for(const sign of [-1,1]){
    const id=sign>0?31:32;
    rig.joints[sign>0?'eyeL':'eyeR']=[sign*axis*.001,y,back*.001];
    // Concentric rings on the globe, from pupil through amber fibres and
    // the dark limbus to the sclera. The cornea rises above the iris.
    const rings=[
      [0,0x110e0e],[2.36,0x140f0e],[2.65,0x301d17],[3.55,0x593323],
      [4.92,0x4b2f21],[5.65,0x2c1d18],[6.04,0x2c201f],[6.48,0x927565],
      [8,0xc4aea1],[11,0xb59b90],[14,0xb28880],[16,0x995f56],
      [radius,0x724540],[-14,0x61332e],[-8,0x432826],[-.01,0x432826],
    ];
    let prev;
    for(const [r,rgb] of rings){
      const layer=[], pole=r===0||r===-.01;
      const h=Math.sign(r||1)*Math.sqrt(Math.max(0,radius**2-r*r));
      const cornea=r<0?0:.72*bell(r/4.8);
      for(let j=0;j<(pole?1:n);j++){
        const a=j*2*Math.PI/n, x=Math.abs(r)*Math.cos(a), dy=Math.abs(r)*Math.sin(a);
        const p=[(sign*axis+x)*.001,y+dy*.001,(back+h+cornea)*.001];
        const xyz=[x,dy,h], normal=xyz.map(v=>v/radius);
        const iris=r>=2.65&&r<=4.92;
        const stria=iris?1+.13*Math.cos(17*a)+.11*Math.sin(7*a+r):1;
        const i=vertex({p,normal,ids:[id,0,0,0],ws:[255,0,0,0]},rgb,0,stria);
        pbr[4*i]=86; pbr[4*i+2]=48;
        uv[2*i]=.5+x/(2*radius);uv[2*i+1]=.5+dy/(2*radius);
        layer.push(i);
      }
      if(prev)for(let i=0;i<n;i++){
        const k=(i+1)%n;
        if(prev.length===1)tri(prev[0],layer[i],layer[k]);
        else if(pole)tri(prev[i],layer[0],prev[k]);
        else {tri(prev[i],layer[i],layer[k]);tri(prev[i],layer[k],prev[k]);}
      }
      prev=layer;
    }
  }
}

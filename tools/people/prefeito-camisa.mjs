// Tailoring for the mayor. Measurements in the bind pose, in metres.
// Only the shirt has these additional layers. Their skin weights come from
// the underlying triangles so they follow the hips, spine and shoulders.
const clamp = v => Math.min(1, Math.max(0, v));
const smooth = (a,b,v) => { const t = clamp((v-a)/(b-a)); return t*t*(3-2*t); };
const mix = (a,b,t) => a*(1-t)+b*t;
const normal = (a,b,c) => { const l=Math.hypot(a,b,c); return [a/l,b/l,c/l]; };
const navy = 0x2e415e, cotton = 0xf8f5ed;

export function camisa({lod,cloth,vertex,panel,tri}) {
  const detail = (high,mid,low) => [high,mid,low][lod];
  const steps = detail(32,21,14);
  // Keep x/y identical on adjacent rows, even where the collar rolls over.
  // Close to the side seams the sampler's fallback ellipse extends beyond
  // the actual shirt. Use the hit depth there instead.
  function surface(x,y,side=1,fitted=false) {
    const q=cloth(x,Math.max(.948,y),side);
    q.p[1]=y;
    if(fitted && q.best>.01) q.p[2]=side*q.best;
    return q;
  }
  function sew(q,color,lift,k=1,metal=0) {
    q.p[2]+=lift*Math.sign(q.normal[2]);
    return vertex(q,color,0,k,metal);
  }
  function rowPanel(rows,segments,fn) {
    panel(rows.length-1,segments,(u,t)=>fn(...rows[Math.round(u*(rows.length-1))],t));
  }

  // The cotton T-shirt shows through a curved opening. Extend it behind the
  // plackets to avoid a blue sliver when the chest bends during a step.
  const edge = y => .04+.02*smooth(1.30,.932,y)+.037*smooth(1.335,1.48,y);
  function front(x,y) {
    const q=surface(x,y);
    if(y>1.37) {
      q.p[2]=Math.max(q.p[2],.148-.623*(y-1.37));
      if(q.best<0) {
        // The open neckline has no front triangle. Don't use weights
        // sampled from the back of the neck for these bridging vertices.
        const w=Math.round(38*smooth(1.41,1.495,y));
        q.ids=[2,3,0,0]; q.ws=[255-w,w,0,0];
      }
    }
    return q;
  }
  const hem = u => 1.002+.004*u*u;
  const neck = u => 1.454+.031*u*u;
  const cottonAt = (u,y) => front(u*(edge(y)+.003),y);
  const across=detail(14,8,6);
  panel(across,steps,(s,t)=>{
    const u=2*s-1, y=mix(hem(u),neck(u),t), shade=1-.25*Math.pow(u,8);
    const wrinkle=Math.sin(121*y+3*u)*smooth(1.195,1.014,y);
    const q=cottonAt(u,y);
    q.normal=normal(q.normal[0],q.normal[1]+.11*wrinkle,1);
    return sew(q,cotton,.005+.0009*wrinkle,shade*(.985+.026*wrinkle));
  });
  // Short length of exposed ivory trousers, with a recessed centre fly.
  panel(across,detail(4,2,1),(s,t)=>{
    const u=s*2-1,y=mix(.931,hem(u)+.003,t);
    return sew(cottonAt(u,y),0xe6e2d9,.004,.985-.22*u**6-.14*t**5);
  });
  if(lod<2) {
    panel(1,3,(s,t)=>sew(front((s-.5)*.0023,.933+.067*t),0xaca899,.005));
    panel(across,2,(s,t)=>{
      const u=s*2-1;
      return sew(cottonAt(u,hem(u)+.012*t),cotton,.0064-.0009*t,.88+.12*Math.sin(Math.PI*t)-.16*u**6);
    });
  }
  // Ribbed crew neck with an inset seam and a rounded lip.
  panel(detail(22,14,8),detail(4,2,1),(s,t)=>{
    const u=2*s-1,y=neck(u)-.014*(1-t),q=cottonAt(u,y);
    q.normal=normal(u*.34,.36+.65*t,1);
    return sew(q,cotton,.0061+.002*Math.sin(Math.PI*t),(.86+.14*smooth(0,.28,t))*(1-.18*u**6));
  });

  // Each facing includes a dark bevel at its open edge and two lines of
  // topstitching. Store profiles as [offset mm, depth mm, brightness].
  // The sash flattens the right lapel just below the turned collar.
  const clearance=q=>.011*smooth(-.076,-.096,q.p[0])*smooth(1.373,1.407,q.p[1]);
  const facing=detail(
    [[-3,3,.53],[0,8,.66],[1.8,9,1.14],[3.3,8,.84],[5,8,1],[24,7,1],[26,6,.73],[27.4,6,1.12],[31,2,.92]],
    [[-3,3,.57],[0,9,.83],[3,8,1.11],[23,7,1],[26,6,.76],[31,2,.97]],
    [[-3,3,.6],[0,9,.78],[10,8,1.1],[31,2,.95]]
  );
  for(const s of [-1,1]) {
    rowPanel(facing,steps,(mm,h,k,t)=>{
      const y=.932+.535*t;
      const q=front(s*(edge(y)+mm*.001),y);
      q.normal=normal(q.normal[0]+s*(mm<=0?-.55:mm>26?.27:.02),q.normal[1],1);
      return sew(q,navy,h*.001-clearance(q),k);
    });

    // Folded points sit above the sash at the wearer's right shoulder.
    // Lower cutting line rises near the neck and descends to a pointed
    // outer corner. A thin darker underside gives the tips real thickness.
    function collar(u,t,under=0) {
      const x=mix(.061+.076*u,.046+.04*u,t);
      const y=mix(1.454+.009*Math.sin(Math.PI*u)-.016*u,1.506+.015*u,t);
      const q=surface(s*x,y);
      const z=mix(.119-.016*u,.078-.027*u,t);
      q.p[2]=Math.max(z,q.p[2]+.006)+.014*Math.sin(Math.PI*t)-under;
      q.normal=normal(s*(u-.2)*.78,.55+t*.5-.16*Math.cos(u*5),1);
      return q;
    }
    const width=detail(10,6,3);
    panel(width,detail(7,4,3),(u,t)=>{
      return vertex(collar(u,t),0x304564,0,1.03+.06*Math.sin(Math.PI*t));
    });
    panel(width,1,(u,t)=>vertex(collar(u,0,.003*t),0x1a2942,0,1-.36*t));
    // Fold the upper edge back to the collar stand at the nape.
    panel(width,1,(u,t)=>{
      const q=collar(u,1);
      q.p[0]=mix(q.p[0],s*(.047+.03*u),t);
      q.p[1]+=t*.005;
      q.p[2]-=t*.028;
      q.normal=normal(s*u,.9,.3);
      return vertex(q,0x273955,0,1-.19*t);
    });
    panel(1,detail(7,4,3),(u,t)=>vertex(collar(0,t,.026*u),0x253550,0,1-.42*u));
    if(lod<2) {
      if(!lod) {
        panel(width,1,(u,t)=>vertex(collar(u,.052+.019*t,-.0012),0x304564,0,.82+.36*t));
        panel(1,7,(u,t)=>vertex(collar(.913+.025*u,.068+.93*t,-.0012),0x304564,0,.8+.36*u));
      }
      panel(1,5,(u,t)=>vertex(collar(1,t,.003*u),0x21344d));
      panel(6,7,(u,t)=>{
        const y=mix(1.363+.054*u,1.461-.007*u,t);
        const q=front(s*(edge(y)-.001+.031*u),y);
        q.normal=normal(s*(.14+.62*u),.49,1);
        const roll=.0082+(s<0?.0006:.005)*Math.sin(Math.PI*u);
        return sew(q,0x304464,roll-clearance(q),.8+.28*Math.sin(Math.PI*u));
      });
    }
  }

  // Four dark buttons with a raised rim, sunk centre and paired thread
  // holes. The corresponding horizontal buttonholes are on the other side.
  for(const y of [1.065,1.167,1.269,1.371]) {
    const x=edge(y)+.014;
    const q=front(-x,y);
    const n=detail(14,9,6);
    const button=(dx,dy,h,k,color=0x242631)=>{
      const p=[-x+dx,y+dy,q.p[2]+h-dx*q.normal[0]-dy*q.normal[1]];
      return vertex({...q,p},color,0,k,26);
    };
    const center=button(0,0,.0104,.9);
    let previous;
    for(const [r,h,k] of detail(
      [[.0048,.0104,1],[.0063,.0115,1.52],[.008,.0108,1.12],[.0089,.0075,.52]],
      [[.005,.0105,.9],[.0075,.011,1.42],[.0088,.0075,.59]],
      [[.009,.0108,1.1]]
    )) {
      const ring=[];
      for(let i=0;i<n;i++) {
        const a=i*2*Math.PI/n;
        ring.push(button(r*Math.cos(a),r*Math.sin(a),h,k*(1+.19*Math.sin(a))));
      }
      for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        if(previous) { tri(previous[i],ring[i],ring[j]);tri(previous[i],ring[j],previous[j]); }
        else tri(center,ring[i],ring[j]);
      }
      previous=ring;
    }
    if(!lod) for(const dx of [-.002,.002]) {
      panel(1,1,(u,t)=>button(dx+.002*(u-.5),.0025*(t-.5),.0108,.45));
    }
    if(lod<2) {
      panel(3,2,(u,t)=>{
        const dy=(t-.5)*(.003+.002*Math.sin(Math.PI*u));
        return sew(front(x+.017*(u-.5),y+dy),0x263650,.0089,t===.5?.48:1.22);
      });
    }
  }

  // Patch pockets hug the actual fabric around the waist. Dense outer
  // columns keep the curved lower corners and folded lips on the surface.
  for(const s of [-1,1]) {
    function pocket(u,t) {
      const bend=smooth(.2,0,t), side=2*u-1;
      const x=.102+.05*u+.01*(1-t)-.005*side*bend*bend;
      const y=.993+.155*t+.013*side**6*bend+.004*u;
      const q=surface(s*x,y,1,true);
      q.normal=normal(s*(.58+1.85*u*u),-.22+.17*t,1);
      return q;
    }
    const n=detail(10,6,4),m=detail(12,7,5);
    panel(n,m,(u,t)=>{
      const fold=Math.sin(Math.PI*u)*Math.sin(Math.PI*t);
      const edge=Math.min(u,1-u,t)===0;
      return sew(pocket(u,t),0x304360,(lod===2?.007:.0045)+.002*fold,edge?.69:.98+.04*fold);
    });
    if(lod<2) {
      panel(n,3,(u,t)=>sew(pocket(u,.925+.075*t),navy,.0055+.003*t,.8+.38*t));
      for(const right of [0,1]) {
        panel(1,m,(u,t)=>sew(pocket(Math.abs(right-.032-.02*u),t),navy,.0058,.78+.45*u));
      }
      if(!lod) panel(n,1,(u,t)=>sew(pocket(u,.02+.012*t),navy,.0058,.79+.39*t));
    }
  }

  // Back of the turned collar. Wrap it around the neck and under both points.
  panel(detail(36,24,12),detail(8,5,3),(u,v)=>{
    const a=(u-.5)*3.93, c=Math.cos(a),s=Math.sin(a), fall=smooth(.4,1,Math.abs(s));
    const p=[(.097-.016*v)*s,1.485+.063*v-.029*fall,.019-(.085-.032*v)*c+.036*fall];
    const w=Math.round(47*v), q={p,normal:normal(s,.52,-c),ids:[2,3,0,0],ws:[255-w,w,0,0]};
    return vertex(q,navy,0,.92+.13*v-.27*smooth(.16,0,v)+.05*Math.sin(8*v));
  });
  if(lod===2) return;
  // Shoulder yoke and turned-up hem on both sides of the overshirt.
  const seam=(x,y,side,t)=>sew(surface(x,y,side,true),navy,.003+.001*Math.sin(Math.PI*t),t===0?.64:t===1?1.02:1.21);
  panel(detail(36,20),2,(u,t)=>{
    const x=(u-.5)*.383;
    return seam(x,1.414-.024*(x/.19)**2+.004*t,-1,t);
  });
  panel(detail(32,18),2,(u,t)=>{
    const x=(u-.5)*.344;
    return seam(x,.974+.009*(x/.17)**2+.004*t,-1,t);
  });
  for(const s of [-1,1]) {
    panel(detail(13,8),2,(u,t)=>seam(s*(.086+u*.083),.956+.012*u+.004*t,1,t));
  }
}

// Ceremonial sash. Coordinates in metres, in the bind pose of p_shirt.
const tau = Math.PI * 2;
const blue = 0x4079af, white = 0xf7f5ed, gold = 0xd9ad62;
const stripes = [[-1, -.47, blue], [-.47, .47, white], [.47, 1, blue]];
const mix = (a,b,t) => a + (b-a)*t;
function smooth(t) {
  t = Math.max(0, Math.min(1,t));
  return t*t*(3-2*t);
}
function unit(v) {
  const length = Math.hypot(...v);
  return v.map(x => x / length);
}
const hips = {ids:[0,0,0,0], ws:[255,0,0,0]};

export function faixa({lod,cloth,vertex,panel,tri,uv,pbr}) {
  const steps = [46,26,13][lod], crown = [16,10,6][lod], bend = [20,12,6][lod];
  const detail = [4,2,1][lod];

  // The front and back meet at the exact same rows as the shoulder
  // arch and hip turn. Each shared edge carries the same skin weights.
  function body(s,t,side) {
    const a = Math.atan((.171+.198*t)/(.403-.018*t));
    const w = .045-.01*smooth((t-.74)/.26);
    const x = -.146+.171*t+.099*t*t+s*w*Math.cos(a);
    const y = 1.457-.403*t+.009*t*t+s*mix(.011,w*Math.sin(a),smooth(t/.16));
    const q = cloth(x,y,side);
    const ax = Math.abs(x), upper = smooth((y-1.32)/.15);
    const hip = smooth((t-.86)/.14);
    const bust = smooth((.095-ax)/.036);
    if (side>0) {
      // Lay the band over the raised placket, the welt of the pocket
      // and the edge of the round neck without crossing the buttons.
      const pocket = smooth((x-.057)/.027)*smooth((1.18-y)/.05);
      // The coarsest mesh has a flat facet at the sleeve join.
      if (lod===2 && y>1.405) q.p[2] = Math.max(q.p[2],.075-.5*(y-1.446));
      q.p[2] += .004+.008*bust+.006*pocket;
      q.p[2] += .004*smooth((.035-Math.abs(y-1.269))/.02)*smooth((.03-Math.abs(x+.054))/.016);
      const lapel = smooth((.113-ax)/.025)*smooth((y-1.35)/.043);
      q.p[2] += lapel*(lod===0 ? .011 : .015);
    } else {
      // Use the measured surface instead of the undershirt's depth
      // floor. The extra millimetres near the arm clear the yoke.
      if (q.best>.01) q.p[2] = -q.best;
      q.p[2] -= .004+.004*upper+(lod===2 ? .004*hip : 0);
    }
    const ripple = .0007*Math.cos(4*s+6*t)*Math.sin(Math.PI*t);
    q.p[2] += side*ripple;
    q.normal = unit([x*(side>0 ? 4.6 : 3.6),.88*upper-.12*hip,side]);
    if(hip>0) {
      const k = q.ids.indexOf(0);
      if (k>=0) {
        q.ws = q.ws.map(w=>Math.round(w*(1-hip)));
        q.ws[k] += 255-q.ws.reduce((a,b)=>a+b);
      }
      if (t===1) Object.assign(q,hips);
    }
    return q;
  }
  function shoulder(s,t) {
    const a = body(s,0,1), b = body(s,0,-1);
    const u = 1-t, h = 4*u*t;
    const p = [a.p[0]-.005*h, a.p[1]+(.046+.004*s)*h,
      mix(a.p[2],b.p[2],.47*t+.53*t*t*(3-2*t))];
    const normal = unit([-.29,.9+h*.3,1-2*t]);
    const skin = cloth(p[0],Math.min(p[1],1.476+.01*s),t<.5 ? 1 : -1);
    return {...skin,p,normal};
  }
  function turn(s,t) {
    const a = body(s,1,1), b = body(s,1,-1);
    const u = 1-t, h = 4*u*t;
    // The back runs around the left flank and gathers beneath the knot.
    const p = [
      a.p[0]+h*(.065-.019*s+.009*h*Math.max(0,-s)),
      a.p[1]-h*(.065-.006*s+(.01+.003*s)*h),
      mix(a.p[2],b.p[2],t*t*(3-2*t))
    ];
    const normal = unit([.55+Math.sin(Math.PI*t),-.09,Math.cos(Math.PI*t)]);
    return {...hips,p,normal};
  }
  // Use a continuous ring, including the very last segment over the
  // shoulder. The stripe boundaries duplicate colour, never position.
  const count = steps*2+crown+bend;
  const around = (s,j) => {
    if(j<=steps) return body(s,j/steps,1);
    j -= steps;
    if(j<bend) return turn(s,j/bend);
    j -= bend;
    if(j<=steps) return body(s,1-j/steps,-1);
    return shoulder(s,(count-steps-bend-j)/crown);
  };
  for (const [a,b,color] of stripes) {
    panel(detail,count,(u,v)=>{
      const s = mix(a,b,u), j = Math.round(v*count)%count, q = around(s,j);
      return vertex(q,color,0,.98+.025*Math.cos(4*s+tau*v*2));
    });
  }
  // Turned selvedges add thickness and a narrow woven highlight.
  for (const side of [-1,1]) {
    const edge = lod===0 ? [[.93,-.015,.45],[1,-.002,.68],[1,0,.89],[.982,.001,1.17],[.955,.0003,.94]]
                         : [[.94,-.015,.5],[1,0,1.05]];
    panel(edge.length-1,count,(u,v)=>{
      const [s,d,k] = edge[Math.round(u*(edge.length-1))];
      return vertex(around(side*s,Math.round(v*count)%count),blue,d,k);
    });
  }

  // The crowned Prefeitura Rio emblem is its own transparent atlas
  // layer. Project the square along the local axes of the front ribbon.
  const n = [14,8,3][lod];
  panel(n,n,(u,v)=>{
    const q = body((u-.5)*2.2,.373+(v-.5)*.21,1);
    const i = vertex(q,0xffffff,.003,1,45);
    uv[2*i] = u; uv[2*i+1] = v; pbr[4*i+2] = 45;
    return i;
  });

  // The rosette faces diagonally outward so it reads from both the
  // street and the player's side view. Local x is along the waist.
  const nx = .8, nz = .6;
  const knot = (x,y,d,h=0,k=0,l=1) => ({
    ...hips,p:[.178+x*nz+d*nx,1.005+y,.087-x*nx+d*nz],
    normal:unit([h*nz+l*nx,k,-h*nx+l*nz])
  });
  const flutes = [16,14,10][lod], pieces = flutes*(lod===0 ? 6 : 2);
  function pleat(u,r,d,m) {
    const a = tau*u, f = a*flutes, wave = Math.cos(f);
    const radius = r*(1+.04*wave);
    const x = Math.cos(a), y = Math.sin(a), tilt = .8*Math.sin(f);
    return knot(x*radius,y*radius,d+m*wave,-y*tilt,x*tilt);
  }
  // Each concentric tier overlaps the one beneath it, like a folded
  // ribbon, and has a shaded lip on its outside edge.
  const tier = (color,outer,inner,d,m) => {
    const base = color===blue ? .004 : .015;
    const rows = lod===0 ? [[outer-.003,base-d,.55],[outer-.001,-.005,.74],[outer,0,.96],[outer-.002,.001,1.12],
                             [inner+.004,.001,.88],[inner,0,.61]]
                          : [[outer-.002,base-d,.63],[outer-.001,.001,1.07],[inner,0,.78]];
    // A sewn backing closes the pleats, including the reverse side.
    const back = vertex(knot(0,0,base),color,0,.56);
    let previous;
    panel(pieces,rows.length-1,(u,v)=>{
      const [r,l,k] = rows[Math.round(v*(rows.length-1))];
      const shadow = 1+.13*Math.cos(u*tau*flutes);
      const i = vertex(pleat(u,r,d+l,v===0 ? 0 : m),color,0,k*shadow);
      if(v===0) { if(u) tri(back,previous,i); previous=i; }
      return i;
    });
  };
  tier(blue,.064,.036,.018,.005);
  tier(white,.046,.022,.024,.004);
  const cap = [48,28,14][lod];
  const rings = lod===0 ? [[.027,.024,.63],[.027,.031,1.12],[.025,.033,1.07],[.021,.034,1],[.01,.035,.96]]
                         : [[.027,.024,.67],[.026,.033,1.1],[.016,.035,.97]];
  const center = vertex(knot(0,0,.0355),blue);
  let last;
  panel(cap,rings.length-1,(u,v)=>{
    const [r,d,k] = rings[Math.round(v*(rings.length-1))];
    const a = tau*u, x = Math.cos(a), y = Math.sin(a);
    const i = vertex(knot(x*r,y*r,d,(1-v)*x,(1-v)*y),blue,0,k);
    if(v===1) { if(u) tri(center,last,i); last=i; }
    return i;
  });

  // Two separately cut ribbon tails fan out over the trousers. The
  // golden binding and individual cords share the same hem function.
  for(const side of [-1,1]) {
    const tail = (s,t,d=0) => {
      const x = .027*s+side*(.012+.028*t);
      const y = -.017-.132*t+.006*side*s;
      const wave = Math.sin(2.2*t);
      const q=knot(x,y,d+.009+.022*wave+.002*Math.cos(3*s+t)-.002*side,
        .18*Math.sin(3*s+t),.22*Math.cos(2.2*t));
      // Guide the free ends over the left leg without pulling on the rosette.
      const w=Math.round(181*smooth(t));
      q.ids=[0,22,0,0]; q.ws=[255-w,w,0,0];
      q.p[2]+=.014*t;
      return q;
    };
    for(const [a,b,color] of stripes) {
      panel(lod===0?3:1,[11,6,3][lod],(u,t)=>{
        const s = mix(a,b,u);
        return vertex(tail(s,t),color,0,.92+.08*Math.cos(3*s+t));
      });
    }
    panel([18,8,3][lod],lod===0?4:1,(u,v)=>{
      const q = tail(2*u-1,.944+.056*v,.001);
      return vertex(q,gold,0,1-.15*Math.cos(4*Math.PI*v),148);
    });
    if(lod===2) {
      panel(6,1,(u,v)=>{
        const q = tail(2*u-1,1);
        q.p[1] -= v*.042;
        return vertex(q,gold,0,.79+.17*Math.cos(6*Math.PI*u),120);
      });
    } else {
      const cords = lod===0?26:15;
      for(let j=0;j<cords;j++) {
        const s = (2*j+1)/cords-1;
        panel(lod===0?4:2,lod===0?2:1,(u,v)=>{
          const angle = (u-.5)*(lod===0?tau:Math.PI);
          const r = .027/cords;
          const q = tail(s+r*Math.sin(angle)/.027,1,.001+r*Math.cos(angle));
          q.p[0] += (.003*side+.001*Math.sin(j*5))*v;
          q.p[1] -= (.042+.0018*Math.sin(j*4))*v;
          q.p[2] += .002*v;
          q.normal = [Math.sin(angle)*nz+Math.cos(angle)*nx,0,
                     -Math.sin(angle)*nx+Math.cos(angle)*nz];
          return vertex(q,gold,0,.92+.13*Math.sin(j*25.5)+.07*v,132);
        });
      }
    }
  }
}

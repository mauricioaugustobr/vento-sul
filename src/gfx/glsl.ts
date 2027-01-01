// Shader library. Every surface in the game shares the same light, shadow, fog and sky code.
// Radiometric convention: light colours are irradiance divided by pi.

// Large world translations lose precision once the projection compresses
// view-space depth. Subtract the eye first, in metres, on every layer.
const PROJECT = /* glsl */ `
vec4 worldClip(vec3 p){
  return projectionMatrix*vec4(mat3(viewMatrix)*(p-cameraPosition),1.);
}
`;

export const COMMON = /* glsl */ `
#define PI 3.14159265
uniform vec3 uSun, uSunC, uZen, uHor, uGlow, uAmbT, uAmbS, uAmbB, uCam;
uniform vec4 uAtm;   // fog density, fog height falloff, wetness, night
uniform vec4 uDive;  // underwater scattering and extinction
uniform vec4 uApg; uniform float uApgK; // part of town without electricity: centre and half size, how dark
float luz(vec2 p){ vec2 d=abs(p-uApg.xy)-uApg.zw; return 1.-uApgK*smoothstep(5.,-5.,max(d.x,d.y)); }
uniform vec4 uWind;  // direction x z, strength, gust
uniform float uTime;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 toLin(vec3 c){ return c*(c*(c*.305306011+.682171111)+.012522878); }
vec3 skyCol(vec3 d){
  float y=clamp(d.y,0.,1.), h=exp(-y*6.3), s=dot(d,uSun);
  vec3 c=mix(uZen,uHor,h*.92+.08*(1.-y));
  float low=(1.-smoothstep(.08,.47,uSun.y))*(1.-uAtm.w);
  // Warm light stays near the sun. The opposite horizon keeps the cooler
  // shadow of the earth instead of taking on the same orange tint.
  float facing=smoothstep(-.9,.65,s);
  c+=uGlow*(pow(max(s,0.),6.)*(.13+.19*low)*(h+.25)+pow(max(s,0.),48.)*.41);
  c=mix(c,c*vec3(.63,.79,1.09)+uZen*.18,low*(1.-facing)*(.45+.55*h));
  return c;
}
vec3 skyRef(vec3 d,float r){ // reflection lookup: sky above, soft city and ground below
  vec3 c=skyCol(normalize(vec3(d.x,abs(d.y)+.02,d.z))); float g=1.-smoothstep(-.06-r*.25,.10+r*.35,d.y);
  c=mix(c,(uZen+uHor+uAmbT)*.36,r*r*.8); return mix(c,uAmbB*1.5+uAmbS*.22,g*.92);
}
float fogAmt(vec3 p){
  vec3 v=p-uCam; float d=length(v), b=uAtm.y, k=b*v.y;
  float i=abs(k)>1e-3?(1.-exp(-k))/k:1.;
  // Preserve contrast at the kerb and separate successive layers of hills in daylight.
  float depth=.55+.60*smoothstep(8.,155.,d)+.19*smoothstep(155.,520.,d);
  float air=mix(depth,1.,max(uAtm.w,smoothstep(.001,.0025,uAtm.x)));
  return 1.-exp(-uAtm.x*exp(-b*max(uCam.y,0.))*i*d*air);
}
vec3 waterHaze(vec3 dir){
  float zenith=clamp(dir.y*.5+.5,0.,1.);
  float light=pow(max(dot(dir,uSun),0.),8.)*(1.-uAtm.w);
  return uDive.rgb*(.48+zenith*1.14+light*.52);
}
vec3 applyFog(vec3 c,vec3 p){
#ifdef PROBE
  c=min(c,vec3(5.));
#else
  if(uDive.w>0.){
    vec3 ray=p-uCam;
    float dist=max(length(ray),.0001);
    vec3 trans=exp(-vec3(2.72,1.27,1.)*uDive.w*dist);
    vec3 light=mix(waterHaze(ray/dist),c*vec3(.62,.91,.98),trans);
    return clamp(light,vec3(0.),vec3(4e3));
  }
#endif
  vec3 v=normalize(p-uCam); float f=fogAmt(p); v.y=abs(v.y)*.6+.015; return min(max(vec3(0.),mix(c,skyCol(normalize(v)),clamp(f,0.,1.))),vec3(4e3)); } // nothing invalid may reach the picture: the bloom would spread it as a coloured glow
`;

// Project the eye and the sunlight onto the same wind-driven cloud deck.
// The bias in elevation compresses the distant horizon without a division by zero.
const CLOUDS = /* glsl */ `
uniform vec4 uCloud; // coverage, density, brightness, flash
vec2 cloudUV(vec3 origin,vec3 dir){
  vec2 p=origin.xz+dir.xz*(max(1150.-origin.y,0.)/(max(dir.y,0.)+.071));
  return p*.000063-uWind.xy*(uTime*.00042);
}
float cloudBody(vec2 p){ return textureLod(uDet,vec3(p,1.),2.).b; }
float cloudCover(float density){
  return smoothstep(.625-.397*uCloud.x,.785-.375*uCloud.x,density);
}
`;

export const LIGHT = /* glsl */ `
uniform highp sampler2DShadow uS0,uS1; uniform mat4 uSM0,uSM1; uniform vec4 uSh; // texel sizes, dynamic and cached strengths
uniform sampler2D uLamp; uniform vec4 uMap; // world origin x z, 1/size, lamp gain
uniform vec4 uHL, uHC; uniform float uHH; // nearest street lamp: place and weight | colour and squared reach | squared height
#if NPL>0
uniform vec4 uPL[NPL]; uniform vec3 uPLC[NPL];
#endif
#if NSL>0
uniform vec4 uSL[NSL]; uniform vec4 uSLD[NSL]; uniform vec3 uSLC[NSL];
#endif
#ifdef ENVMAP
uniform samplerCube uEnv;
#endif
uniform highp sampler2DArray uDet;
${CLOUDS}
float pcf(highp sampler2DShadow s,vec3 p,float r){
#if SHQ>1
  // Collapse a separable 1-2-1 tent into four bilinear depth comparisons.
  // Keep the centre at the true sub-texel position while the camera moves.
  vec2 f=fract(p.xy/uSh.x-.5);
  vec2 w=3.-2.*f, q=4.-w;
  vec2 lo=p.xy-((1.-f)/w+f)*r, hi=p.xy+(1.+f/q-f)*r;
  float a=textureLod(s,vec3(lo,p.z),0.)*w.x*w.y;
  a+=textureLod(s,vec3(hi.x,lo.y,p.z),0.)*q.x*w.y;
  a+=textureLod(s,vec3(lo.x,hi.y,p.z),0.)*w.x*q.y;
  a+=textureLod(s,vec3(hi,p.z),0.)*q.x*q.y;
  return a*.0625;
#else
  vec2 e=vec2(.56,-.56)*r;
  return .25*(textureLod(s,vec3(p.xy+e.xx,p.z),0.)+textureLod(s,vec3(p.xy+e.xy,p.z),0.)+
              textureLod(s,vec3(p.xy+e.yx,p.z),0.)+textureLod(s,vec3(p.xy+e.yy,p.z),0.));
#endif
}
float shadow(vec3 P,vec3 N){
#if SHQ>0
  float nl=max(dot(N,uSun),0.); if(nl<=0.) return 0.;
#ifdef SKIN
  vec3 o=(N*1.10+uSun*1.25)*.60; // keep smooth cheeks clear of low-res self-shadow mottling in direct sun
#else
  vec3 o=N*(1.-nl);
#endif
  vec3 p=(uSM0*vec4(P+o*.07,1.)).xyz, q=abs(p-.5)*2.; float m=uHL.w>0.?1.:max(q.x,q.y), a=1., b=1.;
#ifdef SKIN
  if(m<.98) a=.38*pcf(uS0,p,uSh.x*2.1)+.62*pcf(uS0,p,uSh.x*4.8); // light scatters under the skin: soft edges on faces
#else
  if(m<.98) a=pcf(uS0,p,uSh.x);
#endif
  if(m>.84){ p=(uSM1*vec4(P+o*.35,1.)).xyz; q=abs(p-.5)*2.; float k=max(q.x,q.y); if(k<.99&&p.z<1.) b=mix(pcf(uS1,p,uSh.y),1.,smoothstep(.86,.99,k)); a=m<.98?mix(a,b,smoothstep(.84,.98,m)):b; }
  float sun=mix(1.,a,uSh.z);
  // Only direct light passes through clouds. Keep the moon, lamps and bounce light intact.
  if(sun>0. && uAtm.w<.98){
    float cover=cloudCover(cloudBody(cloudUV(P,uSun)));
    sun*=1.-cover*(.25+.36*uCloud.y)*(1.-uAtm.w)*smoothstep(.025,.16,uSun.y);
  }
  return sun;
#elif defined(CACHED_SHADE) && !defined(PROBE)
  // One hardware-filtered comparison. Fade to the baked canopy towards
  // the edge, leaving the sun fully visible outside the local map.
  if(uSh.w<=.01||dot(N,uSun)<=0.) return 1.;
  vec3 p=(uSM0*vec4(P+N*.16+uSun*.08,1.)).xyz;
  vec2 edge=abs(p.xy-.5);
  float k=max(edge.x,edge.y);
  if(k>=.495||p.z>=1.) return 1.;
  float sh=textureLod(uS0,p,0.);
  return 1.-(1.-sh)*uSh.w*(1.-smoothstep(.315,.495,k));
#else
  return 1.;
#endif
}
float ggx(float nh,float a){ float a2=a*a, d=nh*nh*(a2-1.)+1.; return a2/(d*d); }
float vis(float nl,float nv,float a){ float k=a*.5+.0625; return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); }
vec2 envB(float r,float nv){ vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04),q=r*c0+c1; float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; return vec2(-1.04,1.04)*a+q.zw; }
vec3 envCol(vec3 r,float rough){
  // Matte surfaces see a broad hemisphere. Glass and polished paint
  // retain the directional detail of the probe or the sky.
  vec3 radiance=vec3(0.);
  if(rough<.84){
#ifdef ENVMAP
    radiance=textureLod(uEnv,r,rough*6.).rgb;
#else
    radiance=skyRef(r,rough);
#endif
  }
  if(rough>.55){
    vec3 sky=mix(uHor,uZen,smoothstep(0.,.78,r.y));
    sky=mix(sky,(uZen+uHor+uAmbT)*.36,rough*rough*.8);
    vec3 ground=uAmbB*1.5+uAmbS*.22;
    vec3 broad=mix(sky,ground,.92*(1.-smoothstep(-.06-.25*rough,.1+.35*rough,r.y)));
    radiance=mix(radiance,broad,smoothstep(.55,.84,rough));
  }
  return radiance;
}
// Mobile doesn't render a cubemap. Sample the same moving cloud bank as
// the sky, once per polished surface, and let the road darken the sills.
vec3 polished(vec3 P,vec3 R,float rough,float blur){
  vec3 c=envCol(R,rough);
#if !defined(ENVMAP) && !defined(PROBE)
  float sharp=1.-smoothstep(.12,.36,rough);
  float horizon=smoothstep(-.045-rough*.2,.025+rough*.23,R.y);
  c=mix(c,uAmbB*.49+uAmbS*.095,(1.-horizon)*sharp);
  if(R.y>.012&&sharp>0.){
    float bank=textureLod(uDet,vec3(cloudUV(P,R),1.),2.+blur*3.).b;
    float cover=mix(cloudCover(bank),bank,blur);
    vec3 lit=uAmbT*.87+uSunC*(.18+.23*max(dot(R,uSun),0.));
    vec3 cloud=mix(lit,uAmbS*.85,uCloud.y*.73)*uCloud.z;
    c=mix(c,cloud,(.83-.53*blur)*sharp*cover*smoothstep(.012,.17,R.y));
  }
#endif
  return c;
}
float lampSh(vec3 P,vec3 N){
#if SHQ>0
  vec4 q=uSM0*vec4(P+N*.05,1.); if(q.w<=.01) return 1.; vec3 p=q.xyz/q.w, k=abs(p-.5)*2.; float m=max(k.x,k.y); if(m>.99||p.z>=1.) return 1.; return mix(pcf(uS0,p,uSh.x*1.6),1.,smoothstep(.86,.99,m));
#else
  return 1.;
#endif
}
#ifdef SKIN
vec3 gT=vec3(0.); float gS=0.; // direction of the strand, how much this is hair
float gC=0., gO=0.; // how sharply the skin bends: 0 forehead, 1 nose and lips; the shells of the ears, where light goes through
#endif
struct Surf{ vec3 a; vec3 n; float r; float m; float ao; vec3 e; float cc; float trans; };
vec3 punct(Surf s,vec3 D,vec3 F0,vec3 V,vec3 L,vec3 c){
  float nl=dot(s.n,L);
  nl=mix(max(nl,0.),max(nl*.5+.5,0.)*.7,s.trans);
  if(nl<=0.) return vec3(0.);
  vec3 H=normalize(L+V);
  float nh=clamp(dot(s.n,H),0.,1.),a=max(s.r*s.r,.02);
  float nv=max(dot(s.n,V),.05);
  vec3 lobe=F0*min(ggx(nh,a)*vis(nl,nv,a),8.);
#ifdef CAR
  // Local lamps and passing headlights skim the outer lacquer as well
  // as the pigment underneath. Broaden their footprint to avoid pinpricks.
  if(s.cc>0.) lobe+=vec3(.052*s.cc*min(ggx(nh,.068)*vis(nl,nv,.068),18.));
#endif
  return c*nl*(D+lobe);
}
uniform vec4 uInP, uInQ; uniform vec3 uInA; // the inside of a building: centre and cosine, half size and sine of its turn, light in its rooms
float inside(vec3 P){ if(uInQ.x<=0.) return 0.; vec3 q=P-uInP.xyz; vec3 d=uInQ.xyz-abs(vec3(q.x*uInP.w-q.z*uInQ.w,q.y,q.x*uInQ.w+q.z*uInP.w)); return step(0.,min(d.x,min(d.y,d.z))); }
vec3 shade(Surf s,vec3 P){
  float ins=inside(P);
  vec3 V=normalize(uCam-P), N=s.n; float nv=clamp(dot(N,V),.02,1.); vec3 F0=mix(vec3(s.trans>.5?.028:.04),s.a,s.m), D=s.a*(1.-s.m), c=vec3(0.);
#ifdef SKIN
  // Skin lets light bleed past the terminator, red furthest; hair is lit as a bundle of strands.
  float sh=shadow(P,normalize(N+uSun*.5*s.trans))*(1.-.15*ins), a=max(s.r*s.r,.012), rl=dot(N,uSun), nl=max(rl,0.);
  // The brow and the folds of the ear stay shaded even on the low preset.
  sh*=mix(1.,.51+.39*smoothstep(.04,.89,s.ao),s.trans);
  vec3 sob=vec3(.232,.166,.126)*s.trans*vec3(mix(.96,1.32,gC),mix(.94,1.12,gC),.97);
  vec3 wr=clamp((rl+sob)/(1.+sob),0.,1.);
  // Subtle warm hemoglobin scatter right along the shadow terminator keeps shaded skin alive without orange banding.
  vec3 termGlow=vec3(.018,.006,.002)*s.trans*exp(-rl*rl*12.)*(.45+.55*gC)*smoothstep(.15,.85,s.ao);
  c+=uSunC*sh*D*(max(wr*mix(vec3(1.),wr,.22*s.trans)-nl,vec3(-.2*nl))+termGlow);
#else
  float rl=dot(N,uSun), nl=max(rl,0.);
  float sh=shadow(P,s.trans>0.&&rl<0.?-N:N)*(1.-.15*ins), a=max(s.r*s.r,.012);
#endif
  float coatR=.02;
#ifdef CAR
  // Use the same finish for the solar highlight and the filtered reflection.
  coatR=clamp(s.r*.31,.046,.25);
#endif
  if(sh>0.&&nl>0.){ vec3 H=normalize(uSun+V); float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.); float fk=pow(max(1.-vh,0.),5.); vec3 F=F0+(1.-F0)*fk*(1.-s.r*.7); c+=uSunC*nl*sh*(D+F*min(ggx(nh,a)*vis(nl,nv,a),40.)); if(s.cc>0.) c+=uSunC*nl*sh*s.cc*(.04+.96*fk)*min(ggx(nh,max(.004,coatR*coatR))*vis(nl,nv,.05),120.); }
#ifdef SKIN
  if(s.trans>.5){
    // the film of oil on forehead, nose and lips: a second, tighter highlight over the soft one,
    // broken up by micro-pore cavity (s.ao) so skin never reads as waxy plastic.
    float oleo=(.28+.50*smoothstep(-.15,.55,N.y))*(.52+.48*gC)*(1.-smoothstep(.41,.65,s.r))*smoothstep(.30,.96,s.ao);
    if(sh>0.&&nl>0.){
      vec3 H=normalize(uSun+V);
      float shine=ggx(clamp(dot(N,H),0.,1.),.122)*vis(nl,nv,.12);
      c+=uSunC*nl*sh*.022*oleo*.30*min(shine,25.);
    }
    // Deep crimson backlight transmitted only through thin outer ear cartilage.
    float tras=pow(max(dot(-N,uSun),0.),2.);
    if(gO*tras>.02) c+=uSunC*D*vec3(1.0,.21,.09)*gO*tras*.15*shadow(P+uSun*.09,uSun)*(1.-ins);
  }
#endif
#ifndef SKIN
  if(s.trans>0.) c+=uSunC*D*s.trans*max(-rl,0.)*.55*sh;
#endif
#ifdef SKIN
  if(gS>0.){ // two highlights along the hair: a clear one towards the tips, a coloured one towards the roots
    vec3 H=normalize(uSun+V), t1=normalize(gT+N*(.05+gS*.07-.035)), t2=normalize(gT-N*(.11-gS*.05)); float a1=dot(t1,H), a2=dot(t2,H), e=smoothstep(-.25,.35,dot(N,uSun))*sh, k1=pow(max(1.-a1*a1,0.),70.), k2=pow(max(1.-a2*a2,0.),14.); c+=uSunC*e*(vec3(.012)*k1*(.4+gS*.6)+D*k2*.64); float tl=dot(gT,uSun); c+=uSunC*sh*D*.30*max(sqrt(max(1.-tl*tl,0.))-nl,0.)*smoothstep(-.5,.4,dot(N,uSun)); }
#endif
  float u=N.y*.5+.5;
  vec3 am=mix(mix(uAmbB,uAmbS,smoothstep(0.,.55,u)),uAmbT,smoothstep(.45,1.,u));
  // Down-facing overhangs receive less skylight. Keep small facets on the
  // shaded side legible with the ambient sky, also on devices without maps.
  float ao=clamp(s.ao,0.,1.);
  float skyLight=.82+.18*u+.075*dot(N.xz,uSun.xz);
  am*=mix(skyLight,1.,uAtm.w);
  am=mix(am,uInA*(.70+.42*u),ins);
#ifdef SKIN
  // Diffuse skylight reaches the shaded cheek. Couple the fill to the
  // environment and occlusion so a dark room or night remains dark.
  float fill=.28*(1.-sh*nl)*smoothstep(.09,.86,nv)*s.trans;
  vec3 skyFill=mix(uAmbT,uInA,ins);
  c+=D*(am+skyFill*fill)*mix(vec3(ao),pow(max(vec3(ao),0.),vec3(.81,.92,1.)),s.trans);
#else
  c+=D*am*ao;
#endif
  vec3 R=reflect(-V,N);
#ifdef SKIN
  if(gS>0.){ vec3 b=cross(cross(gT,V),gT); R=reflect(-V,normalize(mix(N,b*sign(dot(b,N)+1e-4),.62)+gT*(gS-.5)*.22)); }
  vec2 eb=envB(s.r,max(nv,mix(.16,.36,s.trans))); float molhado=0.; // no bright seam along noses, cheeks and jaws
#else
  vec2 eb=envB(s.r,nv);
#endif
  float so=clamp(pow(max(nv+ao,0.),exp2(-16.*s.r-1.))-1.+ao,0.,1.); // ambient specular visibility
#ifdef SKIN
  if(s.m>.15&&s.m<.25) so*=.25; // strands shade each other from what they mirror
#endif
  #ifdef SKIN
  if(s.cc>0.){ // wet eye: lids and brow keep most of the sky out, one soft window of light stays
    vec3 up=vec3(0.,1.,0.)-V*V.y;
    up/=max(length(up),.0001);
    vec3 rt=cross(V,up);
    // Corneal reflection of a broad light source, with a small bright core.
    float w=dot(N,normalize(V+up*.08+rt*.165));
    vec3 windowLight=mix(uAmbT,uInA,ins)+uSunC*sh*.08;
    float catchlight=.036*smoothstep(.973,.997,w)+1.56*smoothstep(.9967,.99981,w);
    float lower=dot(N,normalize(V-up*.16-rt*.23));
    c+=windowLight*(catchlight+.15*smoothstep(.993,.9999,lower))*smoothstep(.22,.74,so);
    c+=envCol(R,.17)*(.017+.31*pow(max(1.-nv,0.),5.))*so*mix(.53,.21,smoothstep(-.1,.5,R.y));
    s.cc=0.; molhado=1.;
  }
  if(s.trans>.5) c+=D*am*ao*ao*pow(max(1.-nv,0.),3.)*.30; // down on the cheeks
#endif
#ifdef SKIN
  so*=1.-.82*molhado; so*=mix(1.,.45+.55*smoothstep(-.35,.25,R.y),s.trans); // chin and shoulders keep the light of the ground from the throat
#endif
  c+=mix(envCol(R,s.r),uInA*.8,ins*smoothstep(.30,.75,s.r))*(F0*eb.x+eb.y)*so;
  if(s.cc>0.){
    float fresnel=pow(max(1.-nv,0.),5.);
#ifdef CAR
    float f=min(s.cc*mix(.064,1.,fresnel),1.);
    // At grazing angles the coat masks the pigment and its broader reflection.
    c*=1.-f;
    // A dielectric coat reflects a strip of sky at the belt line even
    // where a dark building occupies the middle of the probe.
    float grazing=pow(max(1.-nv,0.),3.);
    c+=uAmbT*vec3(.82,.93,1.)*grazing*so*.044*max(N.y+.5,0.);
    c+=polished(P,R,coatR,.10)*f*so;
#else
    c+=envCol(R,coatR)*min(s.cc*mix(.04,1.,fresnel),1.)*so;
#endif
  }
  if(uAtm.w>.01&&ins<.5){
    // Make the baked pool and its shadow-casting lamp agree as the closest
    // light changes. Keep the pools warm without losing the blue skylight.
    float hg=P.y-textureLod(uLamp,(P.xz-uMap.xy)*uMap.z,0.).a*255.;
    vec3 lq=textureLod(uLamp,(P.xz+N.xz*3.4-uMap.xy)*uMap.z,0.).rgb;
    vec3 whiteBalance=vec3(.49,.57,.81);
    vec3 k=lq*lq*uMap.w*uAtm.w*(1.-smoothstep(4.5,11.,hg))*luz(P.xz)*whiteBalance;
    if(uHL.w>0.){
      vec3 L=uHL.xyz-P;
      float q=dot(L.xz,L.xz), f=max(1.-q/uHC.w,0.), e=f*f*uHH/(q*.55+uHH);
      if(e>.002&&L.y>.05){
        vec3 full=uHC.rgb*e*uHL.w*whiteBalance;
        k=max(k-full,0.);
        L=normalize(L);
        float ln=dot(N,L), n1=mix(max(ln,0.),max(ln*.5+.5,0.)*.62,s.trans);
        if(n1>0.){
          vec3 H=normalize(L+V);
          float sh1=lampSh(P,N);
          float glint=ggx(clamp(dot(N,H),0.,1.),a)*vis(n1,nv,a);
          c+=full*sh1*n1/max(L.y,.34)*(D+F0*min(glint,28.)*1.4);
        }
      }
    }
    c+=D*k*mix(.19,.96,clamp(N.y*.62+.38,0.,1.))*mix(.34,1.,ao)*mix(1.,.6,s.trans);
    c+=k*F0*(1.-s.r)*max(N.y,0.)*.46;
  }
#if NPL>0
  for(int i=0;i<NPL;i++){ vec4 p=uPL[i]; if(p.w<=0.) continue; vec3 L=p.xyz-P; float d2=dot(L,L), q=d2/(p.w*p.w); if(q>=1.) continue; float f=1.-q*q; c+=punct(s,D,F0,V,normalize(L),uPLC[i]*f*f/(1.+d2)); }
#endif
#if NSL>0
  for(int i=0;i<NSL;i++){ vec4 p=uSL[i]; if(p.w<=0.) continue; vec3 L=p.xyz-P; float d2=dot(L,L), q=d2/(p.w*p.w); if(q>=1.) continue; L*=inversesqrt(d2); float ca=dot(-L,uSLD[i].xyz), k=smoothstep(uSLD[i].w,uSLD[i].w+.16,ca); if(k<=0.) continue; float f=1.-q; c+=punct(s,D,F0,V,L,uSLC[i]*k*k*f*f*1.25/(5.+d2*.06)); }
#endif
  return c+s.e;
}
// detail height maps: rg = normal, b = height
vec3 det(vec2 uv,float l){ return texture(uDet,vec3(uv,l)).rgb; }
vec3 bump(vec3 n,vec3 t,vec3 b,vec3 d,float k){ vec2 q=(d.rg*2.-1.)*k; return normalize(n+t*q.x+b*q.y); }
vec4 cube(vec3 p,vec3 n,out vec3 T,out vec3 B){ vec3 a=abs(n); if(a.y>.62){ T=vec3(1.,0.,0.); B=vec3(0.,0.,1.); return vec4(p.xz,0.,0.); } if(a.x>a.z){ T=vec3(0.,0.,sign(n.x)); B=vec3(0.,1.,0.); return vec4(p.z*sign(n.x),p.y,1.,0.); } T=vec3(sign(n.z),0.,0.); B=vec3(0.,1.,0.); return vec4(p.x*sign(n.z),p.y,1.,0.); }
float wetness(vec3 N,vec3 P,float ao){ return uAtm.z*clamp(N.y*1.3+.25,0.,1.)*smoothstep(.15,.6,ao); }
`;

// Solar louvres. Turn each metal blade and its panel about the ridge.
// The piston foot stays on the eave. Use the same hinge in the shadow pass.
const ASAS = /* glsl */ `
#ifdef MUSEU
void inclinaAsa(inout vec3 p,inout vec3 n,vec4 material){
  if(material.w<.85 || abs(material.z*255.-39.)>.5 || p.y<10.) return;
  float farEnd=max(p.x-105.,0.)/65.;
  float height=18.5+1.15*(p.x/170.)*(p.x/170.)+3.55*pow(max(farEnd,0.),1.28);
  if(abs(material.y-.4)<.02 && p.y<height-17.3*(.213+.238*farEnd)) return;
  float side=sign(p.z);
  float open=(1.-uAtm.w)*clamp(.56+.48*uSun.y+.22*side*uSun.z,0.,1.);
  float angle=side*.46*(1.-open)*clamp((material.w-.86)/.14,0.,1.);
  float c=cos(angle),s=sin(angle);
  mat2 turn=mat2(c,s,-s,c);
  vec2 pivot=vec2(height-.19,.51*side);
  p.yz=pivot+turn*(p.yz-pivot);
  n.yz=turn*n.yz;
}
#endif
`;

/** Vertex head shared by batched, skinned and plain objects. Produces mat4 M and vec3 pos, nor in local space. */

export const OBJ_VERT = /* glsl */ `

#include <batching_pars_vertex>
#ifdef USE_BATCHING
/* a draw stands for all models of one kind: the list says where they begin, then which ones they are */ float indice(){ return getIndirectIndex(int(getIndirectIndex(gl_DrawID)+.5)+gl_InstanceID); }
#endif
${COMMON}
${ASAS}
attribute vec4 _pbr; attribute vec4 acol;
varying vec3 vP,vN,vLp,vLn,vLv; varying vec4 vC,vB; flat varying float vK; flat varying vec3 vC1,vC2; flat varying float vS; flat varying mat3 vR;
#ifdef SKIN
centroid varying vec2 vU; flat varying float vL; flat varying vec4 vExpr;
#endif
uniform vec3 uC1,uC2; uniform float uState;
#ifdef SKIN
uniform highp sampler2D uBones; uniform vec4 uEsp,uSemC; attribute vec4 skinIndex, skinWeight;
bool naCabeca(float j){ return j>3.5&&j<7.5||j>29.5&&j<36.5; } // head, jaw, eyes, brows, lips and hair
vec4 skQ,skD;
void bone(float j,float w,int r){ int x=int(j+.5)*2; vec4 a=texelFetch(uBones,ivec2(x,r),0),b=texelFetch(uBones,ivec2(x+1,r),0); if(dot(a,skQ)<0.) w=-w; skQ+=a*w; skD+=b*w; }
/** Dual quaternion skinning: joints keep their volume when they twist or bend. Returns the root of the person and the model size. */
vec4 skin(int r,inout vec3 p,inout vec3 n){
  skQ=vec4(0.); skD=vec4(0.); bone(skinIndex.x,skinWeight.x,r); if(skinWeight.y>0.) bone(skinIndex.y,skinWeight.y,r); if(skinWeight.z>0.) bone(skinIndex.z,skinWeight.z,r); if(skinWeight.w>0.) bone(skinIndex.w,skinWeight.w,r);
  vec4 o=texelFetch(uBones,ivec2(97,r),0); bool mi=o.w<0.; o.w=abs(o.w); float l=1./length(skQ); vec4 q=skQ*l,d=skD*l; p*=o.w; p+=2.*cross(q.xyz,cross(q.xyz,p)+q.w*p)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz)); n+=2.*cross(q.xyz,cross(q.xyz,n)+q.w*n);
  if(mi){ /* somebody in a mirror */ vec3 e=uEsp.xyz; p-=2.*(dot(p+o.xyz,e)-uEsp.w)*e; n-=2.*dot(n,e)*e; o.w=-o.w; } return o;
}
#endif
#ifdef DENT
uniform highp sampler2D uDent; // crash dents: xyz in local space, w = depth
#endif
void main(){
  vec3 pos=position, nor=normal; mat4 M=modelMatrix; float st=uState; vC1=uC1; vC2=uC2;
#ifdef SKIN
  int row=int(indice()+.5); M=mat4(1.);
  // Edit the locks in bind space. The original bone still swings the ponytail.
  if(abs(_pbr.z*255.-11.)<.5){
    float corte=texelFetch(uBones,ivec2(91,row),0).a;
    if(corte>1.5&&corte<4.5){
      // Weight the bind-space shape continuously across the two sets
      // of skinning weights where the strands meet the nape.
      vec3 raiz=vec3(0.,1.612,-.088);
      float f=1.-smoothstep(1.545,1.624,pos.y);
      if(corte>2.5&&corte<3.5) f=1.-smoothstep(1.578,1.668,pos.y);
      if(f>0.){
        vec3 p=pos-raiz;
        if(corte<2.5){ p.y*=.54; p.x*=.86; p.z*=.91; }
        else if(corte<3.5){
          float u=clamp(-p.y/.224,0.,1.);
          float cheio=sin(u*3.14159);
          p.x*=1.+.97*cheio;
          p.y=.012+.046*cos(u*3.14159);
          p.z=p.z*.65-.059*cheio;
        }else{
          p.x+=.075*clamp(-p.y*5.,0.,1.); p.z+=.032; p.y*=.83;
        }
        pos=mix(pos,raiz+p,f);
      }
    }else if(corte>4.5&&skinIndex.x==4.){
      float f=smoothstep(1.677,1.755,pos.y);
      if(corte<5.5){
        pos.y-=.015*f; pos.x*=1.-.061*f; pos.z=mix(pos.z,.055,.05*f);
      }else if(corte<6.5){
        pos.y+=f*(.028+.15*pos.x); pos.x+=.026*f;
      }else{
        pos.y+=f*.04*smoothstep(.024,.118,pos.z); pos.z-=.025*f; pos.x*=1.-.05*f;
      }
    }
  }
  if(abs(uSemC.w-float(row))<.5&&naCabeca(skinIndex.x)&&skinWeight.x>.3) pos=uSemC.xyz; vec4 ro=skin(row,pos,nor); M[3].xyz=ro.xyz; st=ro.w<0.?1.:0.; vU=uv; vL=floor(_pbr.w*255.+.5);
#elif defined(USE_BATCHING)
  float bi=indice(); mat4 I=getBatchingMatrix(bi); float md=I[0].w, dr=I[1].w; I[0].w=0.; I[1].w=0.; M=M*I;
  #ifdef DENT
  if(dr>.5){ int r=int(dr)-1; for(int k=0;k<6;k++){ vec4 q=texelFetch(uDent,ivec2(k,r),0); if(q.w<=0.) continue; float d=distance(pos,q.xyz), w=smoothstep(.95,.05,d); vec3 c=vec3(0.,q.y,q.z*.35)-q.xyz; pos+=normalize(c)*q.w*w*(.75+.5*h11(floor(position.x*9.)+floor(position.y*11.)*3.+floor(position.z*7.)*7.)); } }
  #else
  if(md>0.) pos*=smoothstep(md,md*.9,distance(uCam,M[3].xyz)*.98);
  #endif
  #ifdef USE_BATCHING_COLOR
  vec4 bc=getBatchingColor(bi); vC1=bc.rgb; float pk=floor(bc.a+.25), /* not .5: above 2^23 a float has no halves and pure white became black */ lo=mod(pk,65536.); st=floor(pk/65536.); vC2=toLin(vec3(floor(lo/2048.)/31.,mod(floor(lo/32.),64.)/63.,mod(lo,32.)/31.));
  #endif
#endif
  vK=floor(_pbr.z*255.+.5); vB=_pbr; vC=vec4(vK>19.5&&vK<20.5||vK>17.5&&vK<18.5?acol.rgb:toLin(acol.rgb),acol.a); vS=st;
#ifdef SKIN
  vC1=vK<16.5?texelFetch(uBones,ivec2(90+int(vK-9.5),row),0).rgb:vec3(.5); vC2=texelFetch(uBones,ivec2(vK<10.5?91:95,row),0).rgb; // own tint; second one is the hair colour on skin and the accent colour on clothes
  vExpr=vec4(texelFetch(uBones,ivec2(90,row),0).a,texelFetch(uBones,ivec2(93,row),0).a,texelFetch(uBones,ivec2(94,row),0).a,texelFetch(uBones,ivec2(95,row),0).a)-1.;
  if(abs(vK-10.)<.5) vB.w=texelFetch(uBones,ivec2(96,row),0).a-1.;
  if(abs(vK-48.)<.5){
    // Shadow cast by the upper lid stays above the eye as the iris turns.
    vec4 head=texelFetch(uBones,ivec2(8,row),0);
    vec3 en=ro.w<0.?reflect(nor,uEsp.xyz):nor;
    vB.w=(en+2.*cross(head.xyz,cross(head.xyz,en)-head.w*en)).y;
  }
  // Darken the enamel as the lips seal. Incisors follow only the head, so
  // its quaternion with the jaw's (bone 5) measures opening at any head tilt.
  if(vK>18.5&&vK<19.5) vB.w=smoothstep(.000003,.000055,1.-abs(dot(skQ,texelFetch(uBones,ivec2(10,row),0))));
  if(vK>17.5&&vK<18.5){ vec4 q=texelFetch(uBones,ivec2(92,row),0); vC1=q.rgb; vC2=vec3(q.a-2.); } // painted shirt: vC says where on the pattern, vC2 which layer (below zero: plain cloth)
#endif
  mat3 R=mat3(M); float s2=dot(R[0],R[0]);
#ifdef MUSEU
  inclinaAsa(pos,nor,_pbr);
#endif
#ifdef CLOTHW
  if(vK>26.5&&vK<27.5){ float w=uWind.z*(.5+.5*uWind.w), fl=_pbr.w>.55?1.:0.; vec3 o=M[3].xyz, d=dot(nor,vec3(.31,.2,.93))<0.?-nor:nor; // both faces of a sheet move the same way; flags swing more towards the free end
    pos+=d*mix(sin(uTime*4.+dot(pos,vec3(2.1,.7,1.7))+o.x)*.05*_pbr.w,sin(uTime*6.5-abs(pos.x)*3.1+pos.y*.9+o.x)*.085*clamp(abs(pos.x)*.6,0.,1.4),fl)*w; }
#endif
  vec4 w=M*vec4(pos,1.); vP=w.xyz; vN=R*nor; vLp=position; vLn=normal; vLv=pos-(transpose(R)*(uCam-M[3].xyz))/s2; vR=R/sqrt(s2);
#ifdef SKIN
  // The crowd's model matrix carries only translation. Iris parallax and
  // lighting need the rotation of the eye itself, including head and gaze.
  if(vK==16.){
    vec4 q=normalize(skQ);
    mat3 K=mat3(0.,q.z,-q.y, -q.z,0.,q.x, q.y,-q.x,0.);
    vR=mat3(1.)+2.*K*(K+mat3(q.w));
    if(st>.5) vR=(mat3(1.)-2.*outerProduct(uEsp.xyz,uEsp.xyz))*vR;
  }
#endif
  // Subtract the camera before adding local detail. At highway distances
  // baking the world translation into clip space can erase a headlight.
  vec3 eyeRelative=R*pos+(M[3].xyz-cameraPosition);
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*eyeRelative,1.);
}`;

export const OBJ_FRAG = /* glsl */ `
precision highp float; precision highp int;
${COMMON}
${LIGHT}
varying vec3 vP,vN,vLp,vLn,vLv; varying vec4 vC,vB; flat varying float vK; flat varying vec3 vC1,vC2; flat varying float vS; flat varying mat3 vR;
#ifdef SKIN
centroid varying vec2 vU; flat varying float vL; flat varying vec4 vExpr; uniform highp sampler2DArray uTA,uTB,uTC; // colour + tint mask or opacity; normal xy, shade, second mask
// Clothing coordinates follow the undeformed body. Cylinder wraps meet on
// the back and the two sleeves have their own grain. Keep the derivatives
// continuous when repeating one tile within the shared driver sheet.
vec3 dicoCloth(float panel) {
  bool pants=panel>2.5, sleeve=panel>.5&&panel<1.5;
  vec3 p=vLp;
  vec2 u=vec2(atan(p.x,(p.z-.02)*1.16)*.63661977+.5,(1.51-p.y)/.28);
  if(sleeve) u=vec2((p.z+.05)*3.65,(1.54-p.y+.55*abs(p.x))*3.65);
  if(pants) u=vec2((p.x+sign(p.x)*p.z*.31)*4.15+.5,(1.06-p.y)*4.15);
  vec2 tile=vec2(pants?512.:0.,0.);
  vec2 wh=vec2(512.,848.);
  vec2 size=vec2(1024.,848.), xy=(tile+1.5+fract(u)*(wh-3.))/size;
  vec3 ink=textureGrad(uTC,vec3(xy,2.),dFdx(u)*wh/size,dFdy(u)*wh/size).rgb;
  vec3 trim=vec3(.32,.055,.16);
  if(panel>1.5 && !pants) ink=trim;
  if(panel<.5 && p.z>.072 && p.y<1.47){
    float band=1.-smoothstep(.009,.012,abs(p.x));
    ink=mix(ink,trim,band*.85);
    float button=length(vec2(p.x,mod(p.y-1.067,.082)-.041));
    ink=mix(ink,vec3(1.,.90,.68),1.-smoothstep(.004,.006,button));
  }
  return toLin(ink);
}
vec3 nmap(vec3 N,vec3 P,vec2 uv,vec2 t){ vec3 a=dFdx(P),b=dFdy(P); vec2 c=dFdx(uv),d=dFdy(uv); vec3 e=cross(b,N),f=cross(N,a),T=e*c.x+f*d.x,B=e*c.y+f*d.y; float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); return normalize(N+(T*t.x-B*t.y)*k); }
#endif
#ifdef SKIN
/** A short coat, on the body as it was sculpted: hairs lie backwards along head and trunk and downwards on the legs. Seen from three sides and blended, because an animal has no seams. */
void pelagem(inout Surf s,vec3 n,float dist){
  float w=1.-smoothstep(3.5,11.,dist), perna=smoothstep(.41,.33,vLp.y), rabo=smoothstep(-.33,-.40,vLp.z); if(w<=0.) return;
  vec3 a=pow(abs(n),vec3(5.)); a/=a.x+a.y+a.z; vec3 p=vLp+vec3(.004,.003,.004)*sin(vLp.zxy*23.); float al=mix(p.z,p.y,max(perna,rabo));
  vec2 q0=vec2(mix(p.y,p.z,max(perna,rabo)),al), q1=vec2(p.x,p.z), q2=vec2(p.x,p.y);
  #define FIO(q) (det(vec2((q).x*11.,(q).y*1.5),0.).b*.62+det(vec2((q).x*4.1+.37,(q).y*.8),2.).b*.5)
  float f=0.; if(a.x>.02) f+=a.x*FIO(q0); if(a.y>.02) f+=a.y*FIO(q1); if(a.z>.02) f+=a.z*FIO(q2); f-=.52;
  s.a*=1.+f*.58*w; s.ao*=1.+f*.25*w; s.trans=.25;
  // which way a hair points now: the direction it has on the sculpture, carried over to the moving body
  vec3 g=mix(mix(vec3(0.,-.18,-1.),vec3(0.,-1.,-.12),perna),vec3(0.,.8,-.6),rabo), l1=dFdx(vLp), l2=dFdy(vLp); float A=dot(l1,l1), B=dot(l1,l2), C=dot(l2,l2), D=A*C-B*B, r1=dot(g,l1), r2=dot(g,l2);
  if(D>1e-20){ vec3 W=((C*r1-B*r2)*dFdx(vP)+(A*r2-B*r1)*dFdy(vP))/D; W-=s.n*dot(W,s.n); float l=length(W); if(l>1e-4){ gT=W/l; gS=clamp(.42+f*.7,.05,.9)*w; } }
}
#endif
uniform vec4 uFlash; // rgb tint and amount (hit feedback, ghosts)
float bit(float s,float b){ return mod(floor(s/b),2.); }
#ifdef CAR
uniform vec4 uPainel;
#endif
bool is(float k){ return abs(vK-k)<.5; }
#if defined(CAR) && SHQ>0
// Local projection keeps the water on each panel when a door opens.
// Limit individual drops to close views and fade below one pixel.
vec3 drops(vec3 n,vec3 local,float wet){
  vec3 T,B;
  vec2 xy=cube(vLp,local,T,B).xy*46.;
  float visible=1.-smoothstep(.30,1.29,length(fwidth(xy)));
  vec2 cell=floor(xy);
  float seed=h21(cell);
  vec2 delta=fract(xy)-.5-(fract(seed*vec2(59.1,31.3))-.5)*.54;
  delta.y*=.74+.26*abs(local.y);
  float bead=(1.-smoothstep(.004,.044,dot(delta,delta)))*smoothstep(.41,.64,seed);
  vec3 tilt=vR*(T*delta.x+B*delta.y);
  return normalize(n+tilt*(wet*visible*bead*.82));
}
#endif
// Window panes. Vertex data (tools/blender/arch.py, pane()): _pbr.xy place on the pane, _pbr.w random id, colour = packed size, room type, divisions, frame and tint.
// A furnished room behind the pane: q metres from its lower left corner, W x Hp its size, ty 0 home 1 office 2 shop 3 hall, rd the view ray (right, up, inwards), px metres per pixel. cv = curtain or blind right behind the glass.
vec3 room(vec2 q,float W,float Hp,float ty,float h,float pid,vec3 rd,float px,out vec4 cv){
  float sill=Hp<1.9?.95:.05, H=Hp+sill+.32, nr=W>5.6?floor(W/3.8+.5):1., Rw=nr>1.5?W/nr:W+1.1, ix=nr>1.5?floor(q.x/Rw):0.; h=h11(h*91.7+ix*7.31+vS*.373+1.7);
  vec3 r0=fract(h*vec3(57.31,113.7,31.7)); if(ty>1.5&&ty<2.5) h=h11(vS*.373+1.7);
  vec3 r=fract(h*vec3(57.31,113.7,31.7)), o=vec3(nr>1.5?q.x-ix*Rw:q.x+.55,q.y+sill,0.), c, e=vec3(0.); float D=ty<.5?3.2+r.x*1.6:ty<1.5?7.:ty<2.5?4.5+r.x*2.:8., nt=uAtm.w*luz(vP.xz), on;
  vec3 tt=vec3((rd.x>0.?Rw-o.x:o.x)/max(abs(rd.x),1e-4),(rd.y>0.?H-o.y:o.y)/max(abs(rd.y),1e-4),D/rd.z); float t=min(tt.x,min(tt.y,tt.z)); vec3 p=o+rd*t; bool top=t==tt.y&&rd.y>0., bot=t==tt.y&&rd.y<=0., back=t==tt.z;
  vec3 hue=.5+.5*cos(6.283*(r.y+vec3(0.,.33,.67))), lc=vec3(1.,.74,.44); cv=vec4(0.); vec2 g;
  #define LAY(Z) (o+rd*((Z)/rd.z))
  #define HIT(Z) ((Z)/rd.z<t)
  // Keep the occupancy and curtains of each window stable, even when a
  // chair is too small to resolve. Flatten the furniture before dropping it.
  float detail=1.-smoothstep(.11,.31,px);
  vec3 wall=vec3(.36,.34,.31);
  c=wall;
  if(ty<.5){ // home: sofa, picture, door, plant, curtains
    if(detail>0.){
      c=r.z<.3?vec3(.66,.60,.49):r.z<.55?vec3(.50,.57,.60):r.z<.8?vec3(.46,.52,.42):vec3(.62,.44,.34); if(top) c=vec3(.74); if(bot) c=mix(vec3(.21,.12,.07),vec3(.44,.41,.37),step(.5,r.x))*(.9+.1*step(.5,fract(p.x*3.+floor(p.z*1.2)*.5)));
      if(back){ float a=r.y*(Rw-1.); if(p.x>a&&p.x<a+.85&&p.y<2.1) c=mix(vec3(.27,.16,.09),vec3(.60,.58,.54),step(.6,r.x)); g=abs(p.xy-vec2(Rw*fract(r.y+.5),1.6)); if(g.x<.42&&g.y<.30) c=g.x>.37||g.y>.25?vec3(.10):mix(hue,vec3(.7,.6,.4),.4)*.6; }
      float xs=Rw*(.3+.4*r.x); vec3 so=mix(hue*.42,vec3(.42,.38,.33),.5); p=LAY(D*.74); if(HIT(D*.74)&&abs(p.x-xs)<1.&&p.y<.84){ c=so; t=D*.74/rd.z; } p=LAY(D*.56); if(HIT(D*.56)&&abs(p.x-xs)<1.05&&p.y<(abs(p.x-xs)>.85?.62:.44)){ c=so*1.12; t=D*.56/rd.z; }
      p=LAY(D*.34); g=(p.xy-vec2(r.z<.5?.45:Rw-.45,1.05))/vec2(.32,.52); if(HIT(D*.34)&&r.y>.35){ if(dot(g,g)<1.-.4*sin(g.x*9.+g.y*13.)){ c=vec3(.07,.15,.05); t=D*.34/rd.z; } else if(abs(g.x)<.45&&p.y<.5){ c=vec3(.45,.24,.15); t=D*.34/rd.z; } }
    }
    on=step(fract(r.z*7.3+r.x*3.1+floor(uTime/97.+r.y*9.)*.137),nt*.50); if(r.y>.86) lc=vec3(.35,.55,1.); else if(r.y>.6) lc=vec3(.95,.92,.84);
    vec2 w=q/vec2(W,Hp); float k=r.x<.28?0.:r.x<.66?max(step(w.x,.20+.24*r.y),step(.80-.24*r.z,w.x)):r.x<.80?step(w.x,.45+.3*r.y):r.x<.90?1.:step(1.-.25-.7*r.y,w.y); vec3 cc=r.z<.42?vec3(.76,.73,.67):r.z<.62?vec3(.64,.60,.52):r.z<.76?vec3(.52,.53,.54):mix(hue*.55+.12,vec3(.62,.56,.48),.58); cc*=r.x<.90?.80+.20*sin(q.x*37.+sin(q.y*2.1+r.x*9.)*.7)*smoothstep(.09,.02,px):.92; cv=vec4(cc,k*(r.x>.80&&r.x<.90?.82:1.));
  } else if(ty<1.5){ // office: desks, screens, light panels, blinds pane by pane
    if(detail>0.){
      c=vec3(.60,.60,.57); if(top){ c=vec3(.66); vec2 k=abs(fract(p.xz/vec2(1.8,2.2))-.5); if(k.x<.33&&k.y<.10) e=vec3(1.9); } if(bot) c=mix(vec3(.17,.19,.22),vec3(.30,.27,.23),step(.5,r.x)); if(back) c=mix(vec3(.32,.36,.38),vec3(.44,.31,.20),step(.55,r.y))*(.75+.25*step(.06,fract(p.x/1.2)));
      for(int k=0;k<2;k++){ float z=k==0?3.9:1.7; p=LAY(z); if(!HIT(z)) continue; float a=fract(p.x/1.9+r.y+z), b=fract(p.x/.95+r.x*3.+z); if(p.y<.74&&a<.86){ c=p.y>.69?vec3(.62,.58,.50):vec3(.30,.29,.28); e=vec3(0.); t=z/rd.z; } else if(p.y>.80&&p.y<1.16&&b>.2&&b<.72&&a<.86){ c=vec3(.03); e=vec3(.10,.22,.34)*.6; t=z/rd.z; } else if(p.y<1.02&&p.y>.42&&b>.80&&b<1.){ c=vec3(.05,.06,.08); e=vec3(0.); t=z/rd.z; } }
    }
    on=max(step(fract(r.z*7.3+floor(uTime/211.+r.y*9.)*.137),nt*.36),(1.-nt)*.30); lc=vec3(.90,.95,1.); float f=h11(pid*17.3+h*31.), dr=f<.38?0.:f<.62?.22:f<.82?.5:1.; float k=step(1.-dr,q.y/Hp); cv=vec4(vec3(.60,.60,.56)*(.84+.16*step(.35,fract(q.y*13.))*smoothstep(.06,.015,px)),k*.92);
  } else if(ty<2.5){ // shop: shelves on three sides, counter, posters
    if(detail>0.){
      vec3 wc=mix(vec3(.72,.70,.64),mix(hue,vec3(.7),.4),.22); c=wc; if(top){ c=vec3(.6); vec2 k=abs(fract(p.xz/1.3)-.5); if(dot(k,k)<.012) e=vec3(3.); } if(bot) c=vec3(.42,.39,.35)*(.86+.14*step(.5,fract((floor(p.x*2.)+floor(p.z*2.))*.5)));
      if(!top&&!bot&&p.y<2.35){ float sty=mod(vS,5.); vec2 a=vec2(back?p.x:p.z+7.,p.y); // 0 food, 1 clothes, 2 books, 3 pharmacy and services, 4 hardware
        if(sty>.5&&sty<1.5){ float x=a.x/.085, i=floor(x), m=h11(i+h*91.); bool up=p.y>1.35; float y=up?p.y-1.35:p.y; vec3 k=mix(vec3(.48,.43,.38),.5+.5*cos(6.283*(floor(h11(floor(i/4.)+h*17.)*5.)*.19+r.x+vec3(0.,.33,.67))),.30)*(.35+.6*fract(m*9.)); c=y>.20+.14*m&&y<.90?k*(.75+.25*sin(fract(x)*6.283)):abs(y-.94)<.016?vec3(.5):wc*.55; }
        else { vec2 z1=sty<.5?vec2(.10+.07*r.z,.43):sty<2.5?vec2(.044,.34):sty<3.5?vec2(.13,.40):vec2(.21,.50), s1=a/z1, id=floor(s1), f=fract(s1); float n=h21(id+floor(h*97.)), m=h21(vec2(floor(id.x/5.),id.y)+h*41.), v=fract(n*7.); vec3 rb=.5+.5*cos(6.283*(m+vec3(0.,.33,.67)));
          vec3 pc=sty<.5?mix(vec3(.66,.55,.42),rb,.08+.26*n)*(.45+.55*v):sty<2.5?mix(vec3(.46,.36,.27),.5+.5*cos(6.283*(n*3.+vec3(0.,.33,.67))),.28)*(.35+.55*v):sty<3.5?mix(vec3(.80,.82,.80),rb,.24)*(.7+.3*v):mix(vec3(.40,.41,.42),vec3(.72,.33,.06),step(.72,n))*(.5+.5*v);
          float hh=sty<.5?.35+.45*n:sty<2.5?.62+.3*n:sty<3.5?.25+.4*n:.3+.5*n; vec3 sh=sty<.5?vec3(.34,.23,.14):sty<2.5?vec3(.24,.15,.09):sty<3.5?vec3(.78):vec3(.22,.24,.26); c=f.y<.07?sh:f.y<hh&&f.x>.08&&f.x<.92&&fract(n*31.)>.12?pc:wc*(sty>2.5&&sty<3.5?.62:.34); }
        c=mix(c,vec3(.33,.30,.26),smoothstep(.10,.45,px)); }
      float z=D*.52; p=LAY(z); if(HIT(z)&&r0.y>.45){ float a=Rw*(.18+.3*r0.x), b=a+1.7; if(p.x>a&&p.x<b&&p.y<1.02){ c=p.y>.96?vec3(.70,.66,.58):mix(vec3(.36,.22,.13),hue*.4,step(.5,r.y)); e=vec3(0.); t=z/rd.z; } else if(abs(p.x-b+.35)<.17&&p.y<1.32&&p.y>1.){ c=vec3(.06); t=z/rd.z; } }
    }
    on=mix(.62,1.,nt)*step(.10,r.z); lc=mix(vec3(1.,.92,.80),vec3(.90,.96,1.),step(.6,r.y));
    g=q-vec2(W*(r0.x<.5?.24:.76),1.25); if(r0.z>.62&&abs(g.x)<.24&&abs(g.y)<.33) cv=vec4(g.y>.12?mix(vec3(.70,.08,.05),vec3(.95,.70,.06),step(.5,r.z)):vec3(.82,.80,.74)*(.45+.55*step(.35,fract(g.y*11.))),1.);
  } else { // hall: stone floor, wooden back wall, reception, plants
    if(detail>0.){
      c=vec3(.60,.56,.49); if(top){ c=vec3(.70); vec2 k=abs(fract(p.xz/2.4)-.5); if(dot(k,k)<.006) e=vec3(4.); } if(bot) c=vec3(.40,.37,.33)*(.9+.1*step(.02,min(fract(p.x/1.2),fract(p.z/1.2)))); if(back) c=vec3(.33,.19,.10)*(.8+.2*step(.05,fract(p.x/.6)))+vec3(.9,.7,.4)*.5*smoothstep(.12,.0,abs(p.y-H*.78));
      float z=5.2; p=LAY(z); if(HIT(z)&&abs(p.x-Rw*.5)<1.3&&p.y<1.1){ c=p.y>1.02?vec3(.66,.62,.55):vec3(.22,.14,.09); e=vec3(0.); t=z/rd.z; } z=1.5; p=LAY(z); g=(p.xy-vec2(fract(r.x*3.)<.5?.5:Rw-.5,1.25))/vec2(.45,.75); if(HIT(z)){ if(dot(g,g)<1.-.45*sin(g.x*11.+g.y*15.)){ c=vec3(.05,.13,.045); e=vec3(0.); t=z/rd.z; } else if(abs(g.x)<.4&&p.y<.55){ c=vec3(.52,.50,.46); e=vec3(0.); t=z/rd.z; } }
    }
    on=mix(.5,1.,nt); lc=vec3(1.,.82,.58);
  }
  on*=luz(vP.xz);
  c=mix(wall,c,detail);
  e*=detail;
  p=o+rd*mix(min(tt.x,min(tt.y,tt.z)),t,detail); vec3 l=p-vec3(Rw*.5,H-.35,min(D*.45,2.6)); float at=1.5/(1.+.32*dot(l,l)); c=mix(c,vec3(.30,.28,.25),smoothstep(.25,1.1,px));
  // Contact at the inside corners and skylight from the opening give
  // even unlit rooms a sense of depth, without drawing furniture geometry.
  vec3 face=min(p,vec3(Rw,H,D)-p);
  float second=max(min(face.x,face.y),min(max(face.x,face.y),face.z));
  float corner=mix(.56,1.,smoothstep(.0,.61,second));
  float level=.73+.27*smoothstep(.02,H,p.y);
  vec3 ambient=uAmbS*.43*exp(-max(p.z,0.)*.32);
  vec3 lit=c*(ambient+on*lc*at*(1.03+.34*r0.x))*corner*level;
  cv.rgb*=.42;
  vec3 glow=cv.rgb*on*lc*(.49+.52*at);
  return mix(lit+e*on*lc*.86,glow,cv.a);
}
/** Natural stone: bedding, cracks, stains, lichen on top and damp earth at the foot (h = height above the ground). */
uniform vec3 uTom[13];
/** The rock of the hills on a model, so that a cliff goes on where the ground ends; grass and moss lie on its ledges. The colour of the model tints it. Metal = 1 stands for granite: a bald grey dome without layers, with the dark tracks that rain leaves on it. */
void rocha(inout Surf s,vec3 P){
    float gn=s.m; vec3 n=s.n, w=abs(n); bool cima=w.y>.72; vec2 q=cima?P.xz:w.x>w.z?P.zy:P.xy; vec3 T=cima?vec3(1.,0.,0.):w.x>w.z?vec3(0.,0.,1.):vec3(1.,0.,0.), B=cima?vec3(0.,0.,1.):vec3(0.,1.,0.);
    vec3 rd=det(q*.16,4.), rf=det(q*.6+.4,4.), rl=det(q*.031,1.), rs=det(vec2(q.x*.21,q.y*.026),6.), mac=det(P.xz*.0085,1.), mid=det(P.xz*.045+.3,6.); float bd=.5+.5*sin(P.y*1.9+rl.b*9.+q.x*.05);
    vec3 a=mix(mix(vec3(.10,.082,.068),vec3(.15,.138,.125),gn),mix(vec3(.36,.31,.26),vec3(.43,.40,.36),gn),clamp(mix(rl.b,rd.b,.6)*.62+rf.b*.38,0.,1.))*(.70+.34*mac.b+.34*rl.b)*mix(.84+.26*bd,.95,gn); a=mix(a,a*vec3(1.18,.96,.74),smoothstep(.5,.8,rs.b)*.7); a*=mix(1.,.62,smoothstep(.62,.82,rs.r)*.8); if(gn>.5&&!cima){ vec3 rv=det(vec2(q.x*.052,q.y*.0062)+.37,6.), rw=det(vec2(q.x*.17,q.y*.013)+.11,6.); a*=mix(1.12,.44,smoothstep(.42,.64,rv.r*.72+rw.b*.28)); a=mix(a,a*vec3(1.16,.98,.80),smoothstep(.55,.8,rw.g)*.6); }
    vec3 tom=clamp(s.a*8.,.25,1.9); a*=tom; vec3 g=det(P.xz*.42,2.), relva=mix(uTom[0],uTom[1],g.b*.75+mac.b*.35); if(vB.w>.5) relva=mix(uTom[4]*.72,uTom[2]*.8,g.b*.6+mac.b*.4); /* the backlands: dust and straw instead of grass */ float sobe=smoothstep(.30,.75,n.y+(rd.b-.5)*.7)*(1.-.9*gn), musgo=smoothstep(.52,.86,rl.b*.55+rs.b*.3+mid.b*.3)*uTom[12].x*(1.-gn);
    a=mix(a,mix(vec3(.05,.07,.02),relva*.8,rd.b),musgo*(vB.w>.5?.0:.55)); a=mix(a,relva*mix(.7,1.,rf.b),sobe*.92); s.a=a; s.n=bump(n,T,B,mix((rd+rf)*.5,g,sobe),mix(1.15,.6,sobe)); s.r=mix(.8,.93,sobe); s.m=0.; }
void stone(inout Surf s,vec3 P,float h){
    vec3 T,B; vec4 q=cube(P,s.n,T,B); vec3 f=det(q.xy*.9,5.), c=det(q.xy*.31+.2,4.), m=det(q.xy*.11,1.), k=det(q.xy*.23+.6,6.); float up=s.n.y, bed=.5+.5*sin(P.y*5.5+m.b*7.+P.x*.4);
    s.a*=(.50+.42*f.b+.42*m.b)*mix(1.,.78+.3*bed,step(up,.6))*mix(1.,.55,smoothstep(.42,.14,c.b)*.8); s.a=mix(s.a,s.a*vec3(1.22,.98,.72),smoothstep(.45,.75,k.b)*.6);
    s.a=mix(s.a,vec3(.075,.095,.035)*(.6+.8*f.b),smoothstep(.55,.95,up+(k.b-.5)*1.1)*.62); s.a=mix(s.a,vec3(.42,.42,.36),smoothstep(.70,.78,det(q.xy*.55,13.).b)*smoothstep(.0,.5,up)*.35); s.a=mix(s.a,vec3(.085,.06,.036),smoothstep(.34,.0,h+(f.b-.5)*.3)*.7);
    s.n=bump(s.n,T,B,(f+c)*.5,.95); s.r=.9; }
float band(float d,float w,float fw,float avg){ return mix(clamp((w-d)/fw+.5,0.,1.),avg,clamp(fw/max(w,1e-3)*.25-.75,0.,1.)); }
/** Everything on a window pane: glass tint, reflection, frame, curtain and the room behind. */
void glass(inout Surf s,vec3 N,vec3 V,vec3 ln){
  float g=floor(vC.g*255.+.5), b=floor(vC.b*255.+.5), ty=mod(g,8.), k5=floor(g/8.), W=vC.r*vC.r*60., tn=floor(b/64.), u=vB.x, v=vB.y, id=floor(vB.w*255.+.5); vec3 T=normalize(vec3(ln.z,0.,-ln.x)+vec3(1e-5,0.,0.)), Tw=vR*T, Bw=vR*vec3(0.,1.,0.);
  vec3 f0=tn<.5?vec3(0.):tn<1.5?vec3(.19,.27,.28):tn<2.5?vec3(.32,.225,.14):vec3(.40,.47,.54), tr=tn<.5?vec3(.90):tn<1.5?vec3(.40,.60,.55):tn<2.5?vec3(.60,.42,.24):vec3(.24,.31,.36); s.m=0.; s.r=.6;
  if(ty>6.5){ // far curtain wall: storeys with spandrels
    float nf=max(1.,k5), n=max(1.,floor(W/1.5+.5)), sp=.12+.06*mod(b,8.), sc=mod(floor(b/8.),8.); vec2 f=vec2(u*n,v*nf), c=floor(f), w=max(fwidth(f),vec2(1e-4)); float y=f.y-c.y, k=mix(clamp((sp-y)/w.y+.5,0.,1.),sp,clamp(w.y*1.6-.5,0.,1.)), h=h21(c+vec2(id,vS*3.1)), lit=step(h,uAtm.w*luz(vP.xz)*.32);
    vec3 S=sc<.5?vec3(.42,.44,.45):sc<1.5?vec3(.44,.39,.30):sc<2.5?vec3(.68,.65,.58):sc<3.5?vec3(.05):vec3(.20,.19,.18); s.a=mix(tn<.5?vec3(.02):f0*(.85+.3*fract(h*7.)),S,k); s.m=tn<.5?0.:1.-k; s.cc=tn<.5?1.8*(1.-k):0.; s.r=mix(.06,.7,k); s.e=(vec3(.10)*uAmbS*fract(h*13.)+lit*vec3(.95,.86,.66)*.55)*tr*(1.-k); s.n=normalize(N+Tw*(fract(h*31.)-.5)*.02+Bw*(fract(h*57.)-.5)*.02); return;
  }
  if(ty>4.5){ // far row of windows in a wall
    float n=max(1.,mod(b,32.)), gp=.3+.1*floor(b/32.), f=u*n, c=floor(f), w=max(fwidth(f),1e-4), k=mix(clamp((gp*.5-abs(f-c-.5))/w+.5,0.,1.),gp,clamp(w*1.6-.5,0.,1.)), h=h21(vec2(c,id)+vS*3.1), lit=step(h,uAtm.w*luz(vP.xz)*.45);
    s.a=mix(ty<5.5?vC1*.86:vec3(.33,.125,.062),mix(vec3(.02),vec3(.34,.31,.26),step(.6,fract(h*7.))),k); s.r=mix(.9,.3,k); s.cc=1.9*k; s.e=(vec3(.10)*uAmbS*fract(h*13.)+lit*mix(vec3(1.,.70,.38),vec3(.85,.92,1.),step(.75,fract(h*31.)))*.5)*k; return;
  }
  float nx=mod(b,8.), tm=mod(floor(b/8.),2.), fr=mod(floor(b/16.),4.), Hp=.4+.2*k5, n=W>8.05?4.+2.*(nx+8.*tm):max(1.,nx), pw=W/n, pid=min(floor(u*n),n-1.); if(W>8.05) tm=0.; vec2 q=vec2(u*W,v*Hp), fw=max(fwidth(q),vec2(1e-4)); float px=max(fw.x,fw.y);
  float k=0.; if(fr>.5){ float eu=(.5-abs(u*n-pid-.5))*pw, ev=(.5-abs(v-.5))*Hp; if(tm>.5) ev=min(ev,abs(v-.72)*Hp); k=max(band(eu,.034,fw.x,.068/pw),band(ev,.036,fw.y,.072/Hp)); if(ty>3.5&&v<.93) k=0.; }
  vec3 fc=fr<1.5?vec3(.74,.73,.69):fr<2.5?vec3(.46,.48,.50):vec3(.045,.042,.040); float ph=h11(pid*3.71+id*.73+vS*1.9);
  if(ty>3.5){
    float jt=band((.5-abs(u*n-pid-.5))*pw,.010,fw.x,.02/pw);
    s.a=mix(mix(vec3(.084,.145,.154),vec3(.029,.059,.069),v),vec3(.24,.31,.31),jt);
    s.cc=1.83; s.r=.23;
  } else {
    vec3 rd=vec3(dot(vLv,T),vLv.y,-dot(vLv,ln));
    rd=normalize(vec3(rd.xy,max(rd.z,length(vLv)*.06)));
    vec4 cv;
    vec3 c=room(q,W,Hp,ty,id/256.,pid,rd,px,cv);
    if(tn<.5){
      // Curtains sit behind the glass. Retain their folds in sun and
      // let the street reflection take over at grazing angles.
      s.a=cv.rgb*cv.a*vec3(.64,.74,.78)+vec3(.0025,.004,.004);
      s.e=c*tr*vec3(.88,.97,1.);
      s.cc=mix(1.11,1.55,ph);
      s.r=.25+.07*ph;
    } else {
      s.a=f0*(.84+.21*ph); s.m=1.; s.r=.12;
      s.e=(c+cv.rgb*cv.a*(uAmbS*.8+uSunC*max(dot(N,uSun),0.)*.10))*tr;
    }
  }
  float ndv=clamp(dot(N,V),0.,1.);
  float grazing=pow(max(1.-ndv,0.),4.);
  vec2 border=min(q,vec2(W,Hp)-q);
  float recess=smoothstep(0.,.17+px,min(border.x,border.y));
  float near=1.-smoothstep(.09,.38,px);
  s.ao*=mix(1.,.55+.45*recess,near);
  s.e*=mix(1.,.46+.54*recess,near)*(1.-.90*grazing);
  s.a*=1.-.66*grazing;
  vec3 d=det(q*.11+id*.31,13.);
  float runoff=0.;
#if SHQ>0
  if(uAtm.z>.03 && near>.02){
    float streak=det(vec2(q.x*.74,q.y*.074+uTime*.023)+id*.13,1.).b;
    runoff=uAtm.z*smoothstep(.49,.81,streak)*near;
    s.r=mix(s.r,.18,runoff);
    s.e*=1.-.15*runoff;
  }
#endif
  s.a=mix(s.a,fc*(.76+.24*recess),k); s.m*=1.-k; s.r=mix(s.r,.50,k);
  s.e*=1.-k; s.cc*=1.-k*.9;
  vec2 bend=vec2(ph-.5,fract(ph*71.3)-.5)+(d.rg-.5)*(.27+.9*runoff);
  s.n=normalize(N+(Tw*bend.x+Bw*bend.y)*.018*(1.-k));
}
#ifdef BUILD
uniform vec4 uHoP[2], uHoQ[2]; // doorways cut into the fronts of buildings that can be entered
#if SHQ>0 && !defined(CASA)
uniform highp sampler2D uDepth;
// Match the two triangles in Terrain.y. Bilinear filtering would bend
// the contact line where the uphill corner meets a flat road.
float aboveGround(vec3 p){
  ivec2 last=textureSize(uDepth,0)-1;
  vec2 q=clamp((p.xz-uMap.xy)*uMap.z,0.,1.)*vec2(last);
  ivec2 a=min(ivec2(q),last-1);
  vec2 f=q-vec2(a);
  ivec2 b=a+(f.x>f.y?ivec2(1,0):ivec2(0,1));
  float low=texelFetch(uDepth,a,0).r, high=texelFetch(uDepth,a+1,0).r;
  return p.y-(low*(1.-max(f.x,f.y))+high*min(f.x,f.y)+texelFetch(uDepth,b,0).r*abs(f.x-f.y));
}
#endif
bool hole(vec3 p){ for(int i=0;i<2;i++){ if(uHoQ[i].x<=0.) continue; vec3 q=p-uHoP[i].xyz; vec3 d=uHoQ[i].xyz-abs(vec3(q.x*uHoP[i].w-q.z*uHoQ[i].w,q.y,q.x*uHoQ[i].w+q.z*uHoP[i].w)); if(min(d.x,min(d.y,d.z))>0.) return true; } return false; }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
float seam(vec2 f,vec2 w,float j){ vec2 d=.5-abs(f-.5), k=smoothstep(vec2(j)-w,vec2(j)+w,d); return min(k.x,k.y); }
/** Floors, walls and ceilings of rooms; the pattern number is in vB.w. */
/** Glazed tiles of the old ports: four of them make a star, a flower, a lattice or a diamond point (number in vB.w). c1 is the pigment on milk white, ochre comes with it; from afar the pattern turns into its mean colour. */
float az(float d,float w){ return clamp(.5-d/w,0.,1.); }
/* a monument clad in little triangles of soapstone, lit at night from its feet: two lamps in front, one behind */
/** The colours that Cristo Luz takes in turn at night. */
vec3 corLuz(float i){ i=mod(i,7.); return i<.5?vec3(1.,.96,.88):i<1.5?vec3(.22,.52,1.):i<2.5?vec3(.25,1.,.45):i<3.5?vec3(1.,.70,.18):i<4.5?vec3(1.,.32,.62):i<5.5?vec3(.62,.36,1.):vec3(.18,.95,.92); }
void holofote(inout Surf s,vec3 ln,float dist){ vec3 T,B; vec4 q=cube(vLp,ln,T,B); float m=det(q.xy*.16,6.).b*.6+det(q.xy*.05,15.).b*.4, pt=smoothstep(60.,14.,dist)*step(vB.w,.5)*(1.-vB.w); /* only the Redeemer wears little triangles of soapstone */ s.a*=.74+.44*m; if(pt>0.){ vec2 g=vec2(q.x*2.6-q.y*1.5,q.y*3.), c=floor(g), f=fract(g); float a=step(1.,f.x+f.y), h=h21(c*1.7+a*13.3), e=min(min(min(f.x,f.y),min(1.-f.x,1.-f.y)),abs(f.x+f.y-1.)*.7), w=fwidth(g.x)+.02; s.a*=mix(1.,(.88+.22*h)*mix(.80,1.,smoothstep(0.,w*1.5,e)),pt); s.r=clamp(s.r+(h-.5)*.16*pt,.3,1.); }
  float nt=uAtm.w*luz(vP.xz); if(nt<.01) return; vec3 d=vec3(-12.,1.,14.)-vLp; float l=length(d), k=max(0.,dot(ln,d)/l*.86+.14)*smoothstep(66.,6.,l); d=vec3(12.,1.,14.)-vLp; l=length(d); k+=max(0.,dot(ln,d)/l*.86+.14)*smoothstep(66.,6.,l); d=vec3(0.,1.,-15.)-vLp; l=length(d); k+=.8*max(0.,dot(ln,d)/l*.86+.14)*smoothstep(66.,6.,l); vec3 lz=vec3(.95,.98,1.); if(vB.w>.7&&vB.w<.9){ float t=uTime/36., i=floor(t); lz=mix(corLuz(i),corLuz(i+1.),smoothstep(.88,1.,fract(t)))*.62; } s.e+=s.a*lz*(.35+.65*s.ao)*k*nt*.95; }
#ifdef MUSEU
// Museu do Amanhã. The last material channel selects the pool, paving,
// white structure, glazing or polished steel, all in the same world batch.
void museu(inout Surf s,vec3 V,float dist){
  float night=uAtm.w*luz(vP.xz);
  vec2 p=vLp.xz;
  if(vB.w>.85){
    if(vB.y<.3) s.e=s.a*(.55+.45*s.ao)*(uAmbS*.2+night*vec3(.07,.10,.135));
  }else if(vB.w>.7){
    // The facets catch the cooler light underneath the sculpture.
    s.e=s.a*night*(.11+.49*max(-s.n.y,0.));
  }else if(vB.w>.5){
    float rim=clamp(1.-dot(V,s.n),0.,1.);
    s.cc=.62;
    s.a*=.84+.35*rim;
    float band=smoothstep(.6,5.,vLp.y)*(1.-smoothstep(6.,15.,vLp.y));
    s.e=vec3(1.,.75,.52)*night*(.018+.10*band)*s.ao;
  }else if(vB.w>.3){
    // Grazing uplights under the ribs. Leave the top of the canopy dark.
    float h=smoothstep(2.,15.,vLp.y);
    float wash=.58+.42*cos(p.x*.91+p.y*.28);
    vec3 light=mix(vec3(1.,.80,.60),vec3(.62,.87,1.),h);
    float bounce=(1.-smoothstep(.08,.84,s.n.y))*(.48+.52*s.ao);
    s.e=s.a*bounce*(light*night*(.14+.18*wash)+uAmbS*.23);
  }else if(vB.w>.1){
    // Light limestone flags instead of the damp rock of the breakwater.
    if(s.n.y>.85){
      vec2 uv=vP.xz/vec2(2.4,1.2);
      vec2 tile=floor(uv);
      vec2 q=abs(fract(uv)-.5);
      vec2 w=max(fwidth(uv),vec2(.001));
      vec2 seam=smoothstep(.5-w,.5+.2*w,q);
      float joint=max(seam.x,seam.y)*(1.-smoothstep(15.,54.,dist));
      vec3 grain=det(vP.xz*.46,6.);
      float tone=fract(dot(tile,vec2(.3183,.813)));
      s.a*=.77+.20*grain.z+.11*tone-.21*joint;
      s.n=normalize(s.n+vec3(grain.x-.5,0.,grain.y-.5)*.052);
      float interior=(1.-smoothstep(11.8,13.,abs(p.y)))*(1.-smoothstep(100.,103.,abs(p.x-2.5)));
      float strip=1.-smoothstep(0.,4.,abs(abs(p.y)-8.7));
      s.e+=night*interior*s.a*vec3(1.,.79,.62)*(.055+.094*strip);
    }
  }else{
    // A shallow basin. Intersect the reflected ray with the canopy and the
    // folded star. No texture of the scene or additional camera is needed.
    vec3 a=det(p*vec2(.24,.72)+uTime*vec2(.032,-.042),2.);
    vec3 b=det(p.yx*vec2(.32,.88)+uTime*vec2(-.045,.03),2.);
    float f=1.-smoothstep(42.,200.,dist);
    vec2 d=((a.xy-.5)+(b.yx-.5))*.092*f;
    s.n=normalize(vec3(d.x,1.,d.y));
    s.a=mix(vec3(.11,.38,.35),vec3(.33,.59,.52),.50+f*(a.b+b.b-1.)*.56);
    s.r=.12+.09*(1.-f);
    s.ao=1.;
    s.e=night*vec3(.009,.078,.088);
#if SHQ>0
    vec3 ray=reflect(-V,s.n);
    vec2 q=p+ray.xz*(16./max(.042,ray.y));
    float roof=(1.-smoothstep(16.1,17.7,abs(q.y)))*(1.-smoothstep(167.,170.,abs(q.x)));
    float ribs=.5+.5*cos((q.x+abs(q.y)*.38)*5.54);
    float edge=pow(clamp(1.-dot(V,s.n),0.,1.),3.);
    float blades=roof*(.61+.24*ribs);
    s.a=mix(s.a,vec3(.64,.73,.78),blades*(.34+.54*edge));
    s.e+=night*vec3(.08,.12,.14)*blades;
    if(p.x>105.){
      vec3 delta=vec3(151.,3.65,0.)-vLp;
      vec3 star=ray*max(0.,dot(delta,ray))-delta;
      vec3 axis=normalize(vec3(ray.z,0.,-ray.x)+vec3(.0001,0.,0.));
      float angle=atan(dot(star,axis),dot(star,cross(axis,ray))+.0001);
      float fold=abs(fract(angle*1.27324+.5)-.5)*2.;
      float facet=1.-smoothstep(3.86,4.36,length(star)*(1.+fold*1.05));
      s.a=mix(s.a,mix(vec3(.05,.16,.22),vec3(.44,.56,.58),fold),facet*.84);
      s.ao-=facet*.35;
      s.e+=vec3(.07,.10,.15)*night*facet*fold;
    }
#endif
  }
}
#endif
void azulejo(inout Surf s,vec3 ln,float dist){
  const float L=.32; vec3 T,B; vec2 p=cube(vLp,ln,T,B).xy, uv=p/L, fw=max(fwidth(uv),vec2(1e-5)); float w=max(fw.x,fw.y), k=floor(vB.w*255.+.5), perto=smoothstep(.55,.16,w); vec2 f=fract(uv)-.5, a=abs(f), m=floor(uv*2.), e=.5-abs(fract(uv*2.)-.5); float r=length(f), c=length(a-.5), pg, oc=0., md, h=h21(m+k*7.+vS*31.), bx=0., by=0.;
  if(k<.5){ float q=min(max(a.x,a.y)-.205,(a.x+a.y)*.7071-.205); pg=max(max(az(abs(q)-.030,w),az(r-.060,w)),max(az(abs(c-.20)-.024,w),az(c-.090,w))); pg=max(pg,az(min(a.x,a.y)-.012,w)*step(.27,r)*step(r,.40)); oc=az(abs(r-.118)-.020,w); md=.36; }
  else if(k<1.5){ float u=(a.x+a.y)*.7071, v=(a.x-a.y)*.7071; pg=az((length(vec2((u-.20)/.150,v/.068))-1.)*.068,w); pg=max(pg,az(abs((length(vec2((max(a.x,a.y)-.19)/.125,min(a.x,a.y)/.055))-1.)*.055)-.013,w)); oc=max(az(r-.058,w),az(c-.066,w)); pg=max(pg,az(abs(c-.165)-.032,w)); md=.38; }
  else if(k<2.5){ float d=abs(a.x+a.y-.5)*.7071, q=min(max(a.x,a.y)-.085,(a.x+a.y)*.7071-.085); pg=max(max(az(d-.050,w),az(abs(d-.092)-.011,w)),az(q,w)); oc=max(az(length(a-vec2(.5,0.))-.055,w),az(length(a-vec2(0.,.5))-.055,w)); md=.42; }
  else { float d=(a.x+a.y-.5)*.7071, lado=az(f.x*sign(f.y),w); pg=mix(lado,1.-lado,az(d,w)); oc=az(abs(d)-.030,w); pg*=1.-oc; md=.47; vec2 g=d<0.?sign(f):-sign(f); bx=g.x*.20; by=g.y*.20; }
  vec3 leite=mix(vec3(.80,.78,.70),vec3(.70,.70,.66),h), tinta=vC1*(.78+.5*det(uv*.9+h,5.).b), ocre=vec3(.70,.43,.10), t=mix(mix(leite,tinta,pg),ocre,oc), longe=mix(mix(vec3(.77,.75,.68),vC1,md),ocre,.05); float j=smoothstep(.030+w*2.,.012,min(e.x,e.y))*perto, falta=step(.988,h21(m*1.7+k+3.))*perto;
  vec3 pl=det(p*1.3,6.); t=mix(longe,t,perto); t=mix(t,t*.55,j); t=mix(t,vec3(.46,.41,.34)*(.7+.6*pl.b),falta); vec3 g=det(vec2(p.x*.11,vLp.y*.035)+vS*.13,1.); t*=1.-smoothstep(.45,.85,g.b)*.22-smoothstep(1.1,0.,vLp.y)*.18*g.b*step(-.5,vLp.y); s.a*=t; s.r=mix(.20+.16*pl.b,.9,max(j*.8,falta)); s.cc=.9*(1.-falta)*(1.-j);
  vec2 o=(vec2(h,h21(m+11.))-.5)*.05+vec2(bx,by)*perto; s.n=normalize(vR*normalize(ln+(T*o.x+B*o.y)*perto*(1.-falta))); if(!gl_FrontFacing) s.n=-s.n; }
/** Slabs of slate set as they came, irregular polygons in greys, browns and rust with dark joints; or, on edge, narrow upright strips. */
void lascas(inout Surf s,vec3 ln,float dist,bool pe){
  vec3 T,B; vec2 p=cube(vLp,ln,T,B).xy, c=pe?vec2(.062,.34):vec2(.44), u=p/c, w=max(fwidth(u),vec2(1e-5)); float px=max(w.x,w.y), near=smoothstep(34.,7.,dist), d1=9., d2=9., t=0.; vec2 g1=vec2(0.);
  if(pe){ float k=floor(u.x); vec2 v=vec2(u.x,u.y+h11(k*3.7)*5.), f=fract(v), q=min(f,1.-f); d2=min(q.x*.45,q.y*2.2); d1=0.; t=h21(floor(v)+3.); g1=vec2(f.x-.5,0.); }
  else { vec2 i0=floor(u), f0=fract(u); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(float(x),float(y)); float h=h21(i0+o), k=h11(h*71.3+1.7); vec2 q=o+vec2(h,k)*.86+.07-f0; float l=length(q); if(l<d1){ d2=d1; d1=l; t=fract(k*7.3+h*3.1); g1=q; } else d2=min(d2,l); } }
  float e=d2-d1, j=mix(.86,smoothstep(.025,.075+px*1.5,e),smoothstep(.55,.12,px)); vec3 g=det(p*.8+t*5.,5.), m=det(p*.21,1.); vec3 tom=pe?mix(vec3(.78,.76,.72),vec3(1.22,1.10,.92),t):t<.42?vec3(.74,.86,.92):t<.74?vec3(1.02,.88,.78):vec3(1.24,.94,.75);
  s.a*=mix(vec3(.95,.90,.86),tom,smoothstep(.9,.2,px))*(.62+.46*g.b+.26*m.b)*mix(.30,1.,j); s.r=clamp(s.r+.20*(g.b-.5),.3,1.); vec2 k2=-g1*near*(pe?.5:.16)*smoothstep(.0,.3,.5-e*.6); s.n=normalize(vR*bump(normalize(ln+T*k2.x+B*k2.y),T,B,g,.9*near)); if(dot(s.n,uCam-vP)<0.&&!gl_FrontFacing) s.n=-s.n;
}
/** Ashlar: courses of squared stone, each block a little lighter or darker than the next, lime in the joints. */
void cantaria(inout Surf s,vec3 ln,float dist){ if(vB.w>.45){ lascas(s,ln,dist,vB.w<.8); return; }
  vec3 T,B; vec2 p=cube(vLp,ln,T,B).xy, fw=max(fwidth(p),vec2(1e-5)); float w=max(fw.x,fw.y), near=smoothstep(46.,9.,dist), h=.42, r=floor(p.y/h), L=.62+.34*h11(r*1.7+3.), x=p.x/L+h11(r*3.1)*7.; vec2 f=vec2(fract(x)*L,fract(p.y/h)*h), q=min(f,vec2(L,h)-f); float d=min(q.x,q.y), t=h21(vec2(floor(x),r)+7.), k=mix(.90,smoothstep(.006,.016+w*1.4,d),smoothstep(.20,.05,w));
  vec3 g=det(p*.55+t*3.,5.), m=det(p*.09,1.), l=det(p*.21+.4,6.); s.a*=(.76+.40*t)*(.70+.38*g.b+.26*m.b)*mix(.46,1.,k); s.a=mix(s.a,s.a*vec3(1.14,.98,.80),step(.7,h11(t*91.))*.75); s.a=mix(s.a,s.a*.62,smoothstep(.60,.80,l.b)*.45); s.r=clamp(s.r+.16*(g.b-.5),.3,1.);
  vec2 bz=(1.-smoothstep(vec2(0.),vec2(.030),q))*sign(f*2.-vec2(L,h))*near; s.n=normalize(vR*bump(normalize(ln+(T*bz.x+B*bz.y)*.26),T,B,g,.75*near)); if(dot(s.n,uCam-vP)<0.&&!gl_FrontFacing) s.n=-s.n;
}
void casa(inout Surf s,vec3 ln,float dist){
  vec3 T,B; vec4 cq=cube(vLp,ln,T,B); vec2 p=cq.xy, fw=max(fwidth(p),vec2(1e-5)); float id=floor(vB.w*15.94+.5), near=smoothstep(26.,5.,dist), bk=0.; vec3 d=vec3(.5), a=s.a;
  if(id<.5){ float g=vn(p*.55)*.7+vn(p*1.7+7.)*.3; s.a*=.975+.045*g; s.r=clamp(s.r+.10*(g-.5),.1,1.); }
  else if(id<1.5){ float cs=.30; vec2 q=p/cs, c=floor(q), f=fract(q); vec2 w=fw/cs; if(mod(c.x+c.y,2.)>.5){ f=f.yx; w=w.yx; } float n=5., k=floor(f.y*n), r=h21(c*3.7+k*1.31), e=smoothstep(.0,.02+w.y*n,.5-abs(fract(f.y*n)-.5))*smoothstep(0.,.006+w.x,.5-abs(f.x-.5)); vec3 g=det(vec2(f.x*.13+r*7.,(f.y+k*.2+r)*.9),2.); s.a*=(.66+.44*r)*(.72+.56*g.b)*mix(.45,1.,mix(.9,e,near)); s.r=clamp(s.r+.16*(.5-g.b),.12,1.); }
  else if(id<2.5){ vec2 q=p/.8; float r=h21(floor(q)), e=seam(fract(q),fw/.8,.0022); vec3 g=det(p*.23+r,1.); s.a*=(.96+.05*r)*(.94+.12*g.b)*mix(.62,1.,mix(.985,e,near)); s.r=mix(.6,s.r,e); }
  else if(id<3.5){ vec2 q=p/vec2(.15,.15), f=fract(q); float r=h21(floor(q)), e=seam(f,fw/.15,.018); s.a=mix(vec3(.52,.51,.48),s.a*(.95+.07*r),mix(.93,e,near)); s.r=mix(.8,s.r,e); vec2 b=smoothstep(.40,.5,abs(f-.5))*sign(f-.5)*near; s.n=normalize(vR*normalize(ln+(T*b.x+B*b.y)*.16)); }
  else if(id<4.5){ vec2 q=p/1.2; float e=seam(fract(q),fw/1.2,.0022); vec3 g=det(p*.7,6.); s.a*=.90+.16*g.b; if(near>.01){ vec2 u=p/.030, c=floor(u), f=fract(u); float d1=9., h1=0., d2=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(float(x),float(y)); float h=h21(c+o), k=h11(h*71.3+1.7); vec2 w=o+vec2(h,k)-f; float l=abs(w.x)*.55+abs(w.y)*.55+length(w)*.5+h*.25; if(l<d1){ d2=d1; d1=l; h1=k; } else d2=min(d2,l); } float chip=smoothstep(.05,.14,d2-d1)*smoothstep(1.,.35,max(fw.x,fw.y)/.030)*near; vec3 k=h1<.22?s.a*.22:h1<.36?vec3(.86,.83,.76):h1<.46?s.a*vec3(1.05,.62,.42):h1<.60?s.a*.62:s.a; s.a=mix(s.a,k,chip*.8); } s.a=mix(vec3(.55,.40,.16),s.a,mix(.99,e,near)); s.m=mix(.8,0.,mix(1.,e,near)); }
  else if(id<5.5){ vec2 q=p/.20, f=fract(q)-.5, z=abs(f); float w=max(fw.x,fw.y)/.20*1.2, l=length(z-.5), o1=smoothstep(.36+w,.36-w,l), o2=smoothstep(.30+w,.30-w,z.x+z.y), rg=smoothstep(.035+w,.035-w,abs(l-.36)), pt=smoothstep(.045+w,.045-w,abs(z.x-z.y))*step(.10,z.x)*step(z.x,.34); vec3 cr=vec3(.80,.75,.64), dk=vec3(.055,.065,.075); vec3 k=mix(cr,a,o1); k=mix(k,dk,rg); k=mix(k,dk,o2); k=mix(k,cr,smoothstep(.13+w,.13-w,z.x+z.y)); k=mix(k,a,pt*(1.-o2)); float r=h21(floor(q)), e=seam(fract(q),fw/.20,.006); vec3 g=det(p*.8,6.); s.a=mix(mix(cr*.55+a*.25,k,near*.75+.25)*(.86+.12*r+.14*g.b),vec3(.25),1.-mix(.985,e,near)); }
  else if(id<6.5){ d=det(p*7.,15.); s.a*=.70+.60*d.b*near+.30*(1.-near); s.r=1.; bk=.35; }
  else if(id<7.5){ float cs=.14, q=p.x/cs, c=floor(q), r=h11(c*1.7), e=smoothstep(.010,.010+fw.x/cs*1.5,.5-abs(fract(q)-.5)); vec3 g=det(vec2(p.y*.35+r*5.,p.x*2.6+r),2.); s.a*=(.80+.30*r)*(.70+.60*g.b)*mix(.35,1.,mix(.95,e,near)); s.r=clamp(s.r+.18*(.5-g.b),.15,1.); }
  else if(id<8.5){ float q=p.x/.16; vec2 f=fract(p/vec2(.16,.22)+vec2(0.,floor(q)*.5))-.5; float st=smoothstep(.25-fw.x/.16,.25+fw.x/.16,abs(fract(q)-.5)), m=smoothstep(.09+fw.x*4.,.09-fw.x*4.,length(f*vec2(1.,1.4))); s.a*=mix(.90,1.,st)*(1.-m*.16*near)*(.97+.05*vn(p*.8)); }
  else if(id<9.5){ vec2 q=p/vec2(1.2,.9); float r=h21(floor(q)), e=seam(fract(q),fw/vec2(1.2,.9),.0014); vec2 u=p*.75+r*9.; float w=vn(u*1.3)*.6+vn(u*2.9+4.)*.28+vn(u*6.1+9.)*.12, c=vn(u*.6+w*1.7), v=pow(max(1.-abs(c-.5)*2.4,0.),9.), v2=pow(max(1.-abs(vn(u*1.7+w*2.3+20.)-.5)*3.,0.),14.); s.a=mix(s.a*(.94+.09*w),s.a*vec3(.50,.47,.45),clamp(v*.55+v2*.4,0.,.8)*(.35+.65*near))*mix(.66,1.,mix(.99,e,near)); }
  else if(id<10.5){ d=det(vec2(p.x*.25,p.y*9.),2.); s.a*=.86+.26*d.b; s.r=clamp(s.r+.22*(d.b-.5),.12,1.); }
  else if(id<11.5){ vec2 q=p/.625, f=fract(q); float e=seam(f,fw/.625,.020); vec3 g=det(p*4.2,15.); s.a=mix(vec3(.80),s.a*(1.-.30*smoothstep(.62,.72,g.b)*near),mix(.94,e,near)); s.r=.95; }
  else if(id<12.5){ vec2 q=p/vec2(.24,.075); q.x+=floor(q.y)*.5; float r=h21(floor(q)), e=seam(fract(q),fw/vec2(.24,.075),.06); d=det(p*1.7,8.); s.a=mix(vec3(.50,.47,.42),s.a*(.70+.5*r)*(.75+.5*d.b),mix(.85,e,near)); bk=.5; }
  else if(id<13.5){ vec3 g=det(p*.13,1.), h=det(p*.9,6.); s.a*=.68+.42*g.b+.22*h.b; s.r=clamp(s.r+.35*(g.b-.5),.12,1.); }
  else if(id<14.5){ vec2 q=p/.5; q.x+=mod(floor(q.y),2.)*.5; vec2 f=fract(q)-.5; float l=abs(f.x)+abs(f.y)*.8, w=max(fw.x,fw.y)*3., r1=smoothstep(.40+w,.40-w,l), r2=smoothstep(.30+w,.30-w,l), r3=smoothstep(.14+w,.14-w,l); vec3 k=mix(a*.42,vec3(.62,.45,.20),r1); k=mix(k,a,r2); k=mix(k,vec3(.70,.60,.42),r3); d=det(p*7.,15.); s.a=k*(.74+.5*d.b*near+.25*(1.-near)); s.r=1.; bk=.3; }
  else { float cs=.12, q=p.y/cs, c=floor(q), r=h11(c*2.3), e=smoothstep(.03,.03+fw.y/cs*1.5,.5-abs(fract(q)-.5)); vec3 g=det(vec2(p.x*.4+r*5.,p.y*3.+r),2.); s.a*=(.80+.28*r)*(.68+.6*g.b)*mix(.22,1.,mix(.92,e,near)); s.r=clamp(s.r+.15*(.5-g.b),.2,1.); }
  if(bk>0.){ s.n=normalize(vR*bump(ln,T,B,d,bk*near)); } if(dot(s.n,uCam-vP)<0.&&!gl_FrontFacing) s.n=-s.n;
}
#endif
// Planed timber: streaks along the axis written in the model (x, z or y of the object).
vec4 wood(vec3 p,float ex){ float a=ex<.375?p.x:ex<.625?p.z:p.y, c=ex<.375?p.y*1.3+p.z:ex<.625?p.x*1.1+p.y:p.x+p.z*1.2; vec3 d=det(vec2(a*.55,c*5.5),2.), e=det(vec2(a*.32,c*2.3+floor(c*9.)*.37),1.); return vec4(d.xy,d.b*.55+e.b*.45,e.b); }
void main(){
  vec3 N=normalize(vN);
#ifdef SKIN
  if(gl_FrontFacing==(vS>.5)) N=-N; // in a mirror front and back change places
#else
  if(!gl_FrontFacing) N=-N;
#endif
  vec3 ln=normalize(vLn), V=normalize(uCam-vP), T,B; Surf s; s.a=max(vC.rgb,0.); s.n=N; s.r=clamp(vB.x,0.,1.); s.m=clamp(vB.y,0.,1.); s.ao=clamp(vC.a,0.,1.); /* values run past the ends of a triangle where it covers only part of a pixel */ s.e=vec3(0.); s.cc=0.; s.trans=0.;
  float dist=length(uCam-vP), dk=smoothstep(140.,30.,dist);
#ifdef BUILD
#ifndef CASA
  if(hole(vP)) discard;
#endif
  if(vK>32.5&&vK<33.5){ /* falling water: veils that run down over each other, torn at their edges */ float h=vLp.x*.9+vLp.z*.55, y=vLp.y, w0=vB.w, f=det(vec2(h*.10,y*.020+uTime*.13),6.).b*.5+det(vec2(h*.31+.3,y*.042+uTime*.24),5.).b*.34+det(vec2(h*.9,y*.085+uTime*.40),2.).b*.24; if(f<w0) discard; float w=smoothstep(w0,w0+.24,f); s.a=mix(vec3(.27,.39,.44),vec3(.88,.92,.94),w); s.r=.4; s.m=0.; s.trans=.4; s.ao=1.; }
#ifdef MUSEU
  else if(vK>38.5&&vK<39.5) museu(s,V,dist);
#endif
  else if(vK>36.5) holofote(s,ln,dist); else if(vK>35.5) azulejo(s,ln,dist); else if(vK>34.5) cantaria(s,ln,dist); else if(vK>33.5) rocha(s,vP); else if(vK>30.5) casa(s,ln,dist); else
  if(vK>19.5&&vK<20.5){
    glass(s,N,V,ln);
  } else if(vK<.5&&vB.w>.27&&vB.w<.33) stone(s,vP,max(vLp.y,0.));
  else if(vK>23.5&&vK<24.5&&vB.w>.2){ vec4 d=wood(vLp,vB.w); s.a*=.62+.72*d.z; s.r=clamp(s.r+.2*(.5-d.w),.2,1.); }
  else if(vK>20.5&&vK<22.5||vK>28.5||vK>23.5&&vK<24.5){
    vec4 q=cube(vLp,ln,T,B); vec3 tint=vK<21.5&&vK>20.5?vC1:vK<22.5&&vK>21.5?vC2:vec3(1.); s.a*=tint; float l=6.,k=.30,sc=.34; if(vK>29.5){ l=7.; k=.8; sc=.82; } else if(vK>28.5){ l=8.; k=.9; sc=.62; if(abs(ln.y)>.3) q.xy=abs(ln.x)>abs(ln.z)?vec2(vLp.z,vLp.x*sign(ln.x)*1.1):vec2(vLp.x,vLp.z*sign(ln.z)*1.1); } else if(vK>23.5){ l=9.; k=.7; sc=.7; }
    vec3 d=det(q.xy*sc,l);
    float wall=1.-step(22.5,vK);
    s.a*=mix(1.,.62+.62*d.b,vK>28.5?.85:.34*dk);
    vec3 g=det(vec2(q.x*.11,vLp.y*.035)+vS*.13,1.);
    float vertical=1.-abs(ln.y);
    float height=vLp.y;
#if SHQ>0 && !defined(CASA)
    if((wall>.5||is(30.)) && vertical>.52 && height<3. && dk>.02 && uMap.z>0.){
      // On a level pavement use the doorstep. On a hillside follow the soil.
      float ground=aboveGround(vP);
      height=mix(height,ground,dk*smoothstep(.15,.5,abs(ground-height)));
    }
#endif
    float foot=(1.-smoothstep(.06,.91,height))*vertical*step(-.5,height);
    if(is(30.)){
      // The brick tile has five stretchers across and fourteen staggered courses.
      // Use the same recessed joint for mortar, occlusion and the bevel normal.
      vec2 cell=q.xy*sc*vec2(5.,14.);
      float detail=1.-smoothstep(.14,.70,length(fwidth(cell)));
      cell.x+=.5*mod(floor(cell.y),2.);
      float fired=h21(floor(cell)+vS);
      float mortar=(1.-smoothstep(.24,.67,d.b))*detail;
      s.a*=mix(vec3(1.),mix(vec3(.88,.75,.69),vec3(1.10,1.18,1.20),fired),detail);
      s.a=mix(s.a,vec3(.24,.215,.18)*(.75+.49*g.b),mortar*.88);
      s.ao*=1.-mortar*.29;
      k*=.34+.66*detail;
    }
    float gr=smoothstep(.46,.88,g.b)*.24+foot*(.22+.24*g.b);
    s.a*=1.-gr*mix(.6,1.,wall);
    // Damp masonry absorbs light near the ground even without a shadow map.
    float damp=wall*vertical*foot*clamp(.32+.68*uAtm.z+.38*(g.b-.5),0.,1.);
    s.a*=1.-vec3(.25,.21,.15)*damp;
    s.ao*=1.-foot*.49;
#if SHQ>0
    if(wall>.5 && vertical>.52 && dk>.02){
      // Rain washes the pigment in vertical streaks, accumulating at the base.
      vec3 patina=det(vec2(q.x*.29+vS,vLp.y*.025+vS*.12),6.);
      float streak=smoothstep(.56,.87,.73*patina.b+.27*g.b);
      float water=(1.-smoothstep(.05,.40,height+(g.b-.5)*.27))*foot;
      s.a*=1.-dk*streak*(.115+.075*uAtm.z);
      s.a=mix(s.a,s.a*vec3(.56,.57,.47),water);
      s.r=mix(s.r,.59,.28*streak);
      // Fine aggregate shows through worn paint, especially under the sills.
      float nearWall=1.-smoothstep(6.,25.,dist);
      if(nearWall>0.){
        vec3 grain=det(q.xy*2.3+vS*.17,6.);
        float wear=smoothstep(.65,.86,.62*d.b+.38*patina.b+.16*(1.-s.ao)+.08*foot);
        s.a=mix(s.a,vec3(.32,.30,.26)*(.67+.58*grain.b),wear*nearWall*.52);
        d.rg=mix(d.rg,grain.rg,nearWall*(.22+.47*wear));
        k+=nearWall*(.13+.19*wear);
      }
    }
#endif
    vec3 bn=bump(ln,T,B,d,k*dk*(1.-.34*wall));
    s.n=normalize(vR*bn); if(!gl_FrontFacing) s.n=-s.n;
    s.r=clamp(s.r+.08*(1.-d.b)-foot*.22*uAtm.z,.2,1.);
  } else
#endif
#ifdef CAR
  if(vK<2.5&&vK>.5){
    // Door meshes have their own origins. Use panel slope to keep the shading continuous.
    float sky=smoothstep(-.35,.36,ln.y);
    // The upper two state bits are accumulated dirt. Fresh paint and
    // cars cleaned by heavy rain must remain completely free of mud.
    float dl=floor(vS/64.)/3., dirt=0.;
    if(dl>0.&&vB.w<=.25){
      float w=det(vLp.xz*.7+vLp.yy*.3,5.).b;
      float splash=w+(1.-smoothstep(.1,.75,vLp.y))*.34;
      dirt=smoothstep(1.02-dl*.8,1.3-dl*.8,splash)*smoothstep(0.,.62,dl);
    }
    vec3 pigment=s.a*(vK<1.5?vC1:vC2);
    float value=max(pigment.r,max(pigment.g,pigment.b));
    float metallic=mix(.42,.27,smoothstep(.05,.70,value));
    float coat=(1.-dirt)*(.81+.19*sky);
    // Sky-facing panels pick up a cooler light, the sill picks up the road.
    pigment*=mix(vec3(.63,.62,.61),vec3(.97,.985,1.),sky);
    // A pearlescent base coat loses chroma towards the edge of a panel.
    float edge=1.-smoothstep(.12,.75,abs(dot(s.n,V)));
    pigment=mix(pigment,vec3(value)*vec3(.69,.78,.86),.09*edge);
    s.a=mix(pigment,vec3(.16,.12,.08),dirt*.75);
    s.ao*=.69+.31*sky;
    s.cc=coat*(1.+.13*uAtm.z);
    s.r=mix(clamp(s.r+.062*(1.-sky)+.072*(1.-dk),.265,.94),.84,dirt);
    s.m=metallic*(1.-dirt);
#if SHQ>0
    // Flakes are below the clearcoat and fixed in panel space. Stop
    // modulating the base when the aggregate is finer than one pixel.
    float resolution=1.-smoothstep(.0015,.007,length(fwidth(vLp)));
    if(resolution>.01){
      vec2 panel=cube(vLp,ln,T,B).xy;
      float grain=textureLod(uDet,vec3(panel*1.27,0.),0.).b;
      s.a*=1.+(grain-.5)*resolution*metallic*.48;
    }
    if(uAtm.z>.04&&dist<10.) s.n=drops(s.n,ln,uAtm.z*(1.-smoothstep(4.,10.,dist)));
#endif
  }
  else if(is(50.)){
    // Backlit dashboard, visible through the windscreen as well as in first person.
    int channel=int(floor(vB.w*255.+.5));
    int lamps=int(uPainel.w);
    bool lit;
    if(channel<21) lit=((int(uPainel.z)>>channel)&1)!=0;
    else if(channel<27) lit=((lamps>>(channel-21))&1)!=0;
    else if(channel<39) lit=channel-27<((lamps>>6)&15);
    else lit=channel<46&&(((lamps>>10)>>(channel-39))&1)!=0;
    bool on=lamps!=0&&distance(vP.xz,uPainel.xy)<1.85&&lit;
    s.e=on?s.a*mix(1.15,.38,uAtm.w):vec3(0.);
    s.a=vec3(.004,.013,.024);
    s.ao=1.;
  }
  else if(vK<3.5&&vK>2.5){ s.a=vec3(.009,.014,.017); s.r=.11; s.cc=.22; }
  else if(vK<9.5&&vK>3.5){
    float bl=step(.5,fract(uTime*1.5));
    vec3 e=vec3(0.);
    s.r=.145; s.cc=.57;
    if(vK<4.5) e=vec3(1.,.93,.78)*bit(vS,1.)*9.;
    else if(vK<5.5) e=vec3(1.,.022,.013)*(bit(vS,1.)*1.14+bit(vS,2.)*5.);
    else if(vK<6.5) e=vec3(1.,.026,.012)*bit(vS,2.)*6.;
    else if(vK<7.5) e=vec3(1.,.42,.03)*bit(vS,4.)*bl*6.;
    else if(vK<8.5) e=vec3(1.,.42,.03)*bit(vS,8.)*bl*6.;
    else e=vec3(1.)*bit(vS,16.)*4.;
    float groove=vLp.y*480.;
    float ribs=cos(groove)*(1.-smoothstep(.55,2.8,fwidth(groove)));
    s.a*=.86+.13*ribs;
    s.e=e*(.35+.65*s.a/max(max(s.a.r,s.a.g),max(s.a.b,.02)))*(1.+.13*ribs);
  }
  else if(vK>17.5&&vK<19.5){ float ph=fract(uTime*1.7+(vK>18.5?.5:0.)), f=step(ph,.5)*step(.3,fract(ph*8.)); s.e=(vK<18.5?vec3(1.,.55,.05):vec3(.12,.45,1.))*f*bit(vS,32.)*14.; }
  else
#endif
#ifdef SKIN
  float al=1.; vec4 tc=texture(uTA,vec3(vU,vL)), tn=texture(uTB,vec3(vU,vL)); vec2 nt=tn.rg*2.-1.; s.ao*=tn.b; bool hair=vK>10.5&&vK<11.5, eye=vK>15.5&&vK<16.5;
  bool bicho=vK>39.5; /* animals: 40 a short coat, 41 what is wet (eyes, nose), 42 anything else; their colour is in the corners */
  if(abs(vK-43.)<.5){
    // The green plane separates skin from hair, beard and iris.
    float skin=tn.g;
    s.a=tc.rgb; s.trans=.76*skin; s.r=mix(.80,.65,skin);
    gC=skin*clamp(length(fwidth(N))/max(length(fwidth(vP)),1e-5)*.0125-.12,0.,1.);
    gO=skin*step(.68,vU.y)*step(.425,vU.x)*.54;
  } else if(abs(vK-48.)<.5){
    // Physical eyelids occlude the turning cornea. Keep the corners shaded.
    float rim=smoothstep(.16,.46,distance(vU,vec2(.5)));
    s.a=vec3(.71-.36*smoothstep(-.08,.24,vB.w)); s.r=.54;
    s.ao=.86-.42*rim; s.cc=1.;
  } else if(abs(vK-44.)<.5){
    vec3 d=det(cube(vLp,ln,T,B).xy*19.,15.);
    float fold=tn.r-.5, near=1.-smoothstep(1.6,6.,dist);
    s.a=vec3((1.+.6*(d.b-.5)*near)*(1.+fold*.84));
    s.a*=mix(vec3(1.13,1.,.90),vec3(1.),smoothstep(.035,.22,vC.r));
    s.ao=vC.a;
  } else if(abs(vK-45.)<.5){
    if(tc.a<.42) discard;
    s.a=tc.rgb; s.r=.58;
  } else if(abs(vK-47.)<.5){
    // Pigment is per fibre. Avoid the sheet's fabric normal and metal channels.
    s.a=vec3(1.); s.ao=mix(.68,1.,vU.x); s.r=.76;
  } else if(abs(vK-49.)<.5){
    // Wet tear meniscus and lacrimal caruncle: glossy translucent tissue catching a fine sky glint.
    s.a=vec3(1.); s.ao=clamp(vC.a,0.,1.); s.r=.085; s.trans=.45; s.cc=1.; nt=vec2(0.);
  } else if(bicho){
    s.a=vec3(1.); s.ao=clamp(vC.a,0.,1.); nt=vec2(0.); if(vK<40.5) pelagem(s,ln,dist); else if(vK<41.5) s.cc=1.;
  }
  else if(vK<10.5){
    float beard=tn.a*(1.+.18*(1.-tn.a));
    s.a=tc.rgb*mix(vec3(1.),2.*mix(vC1,vC2,beard),tc.a);
    s.trans=1.-beard*.8;
    // very dark skin still returns light: a lift that fades out towards the middle tones
    s.a*=1.+.42*(1.-smoothstep(.012,.085,dot(s.a,vec3(.3,.6,.1))))*(1.-beard);
    s.a*=1.-.27*smoothstep(.20,.52,dot(s.a,vec3(.3,.6,.1)))*(1.-beard); // fair skin is still darker than a white shirt
    gC=clamp(length(fwidth(N))/max(length(fwidth(vP)),1e-5)*.0125-.12,0.,1.);
    gO=smoothstep(.073,.085,abs(vLp.x))*smoothstep(1.595,1.615,vLp.y)*(1.-smoothstep(1.69,1.71,vLp.y))*step(vLp.z,.055);
    float rain=uAtm.z*(1.-inside(vP));
    float film=clamp(.84*s.r+.165-.042*gC,.435,.77);
    s.r=mix(film-.064*rain,.95,beard);
    float w=1.-smoothstep(.9,3.6,dist);
    if(w>0.){
      // Pores keep their size, whatever room a face or a neck has on its sheet: two octaves are blended by how large a tile comes out on the body.
      float lado=sqrt(length(cross(dFdx(vP),dFdy(vP)))/max(abs(dFdx(vU).x*dFdy(vU).y-dFdx(vU).y*dFdy(vU).x),1e-12))/25., oit=clamp(log2(lado/.0125),0.,3.99), oi=floor(oit);
      vec4 pores=mix(texture(uDet,vec3(vU*25.*exp2(oi),16.)),texture(uDet,vec3(vU*25.*exp2(oi+1.),16.)),smoothstep(.2,.8,oit-oi));
      float blush=texture(uDet,vec3(vU*9.,16.)).a-.5;
      // Dedicated cast sheets (layers 23..31) already bake regional 1024px pores & cavity; keep a fine micro-grain complement.
      float heroSheet=step(22.5,vL)*step(vL,31.5);
      float skin=w*(1.-beard);
      nt+=(pores.rg*2.-1.)*mix(.40,.16,heroSheet)*skin;
      s.r=clamp(s.r+(.60-pores.b)*mix(.24,.12,heroSheet)*skin,.385,1.);
      s.a*=(1.+(pores.b-.62)*mix(.19,.08,heroSheet)*skin)*(1.+blush*skin*vec3(.045,-.042,-.040));
      // Real-time expression-driven micro-wrinkles & emotional flush in bind-pose head coordinates.
      vec3 fp=vLp-vec3(0.,1.655,.123);
      float faceFront=smoothstep(-.015,.012,fp.z)*smoothstep(-.10,-.07,fp.y)*skin;
      if(faceFront>.01){
        float fr=clamp(vExpr.y,0.,1.), su=clamp(-vExpr.y,0.,1.), sm=clamp(vExpr.x,0.,1.), fl=clamp(vExpr.w,0.,1.);
        if(fr>.02){
          // Subtle glabella "11" vertical frown furrows between the brows.
          float gx=abs(fp.x)-.0062;
          float gMask=exp(-gx*gx/.000014)*exp(-pow(abs(fp.y-.019)/.009,2.))*faceFront;
          float w11=sin(fp.x*480.);
          nt.y+=w11*fr*gMask*.16;
          s.ao*=1.-.10*fr*gMask*max(-w11,0.);
        }
        if(su>.02){
          // Delicate, natural horizontal forehead creases when raising brows (never loud stripes!).
          float fhMask=exp(-pow(abs(fp.x)/.030,2.))*exp(-pow(abs(fp.y-.045)/.013,2.))*faceFront;
          float wl=sin(fp.y*460.+cos(fp.x*60.)*.9);
          nt.x+=wl*su*fhMask*.075;
          s.ao*=1.-.035*su*fhMask*max(-wl,0.);
        }
        if(sm>.02){
          // Subtle Duchenne crow's feet at outer eye corners + natural nasolabial smile crease.
          vec2 cf=vec2(abs(fp.x)-.048,fp.y+.003);
          float cfMask=exp(-dot(cf/vec2(.011,.010),cf/vec2(.011,.010)))*faceFront;
          float ang=atan(cf.y,max(cf.x,.001));
          float cr=sin(ang*14.);
          nt.x+=cr*sm*cfMask*.11;
          s.ao*=1.-.05*sm*cfMask*max(-cr,0.);
          float nlD=abs(fp.x)-(.019+.42*max(-.034-fp.y,0.));
          float nlMask=exp(-nlD*nlD/.000012)*(1.-smoothstep(-.038,-.028,fp.y))*smoothstep(-.076,-.055,fp.y)*faceFront;
          nt.y+=sign(fp.x)*sm*nlMask*.13;
          s.ao*=1.-.08*sm*nlMask;
        }
        if(fl>.02){
          // Subtle hemoglobin blush on cheekbones & ears during strong emotion.
          float ch=exp(-pow(abs(abs(fp.x)-.038)/.026,2.)-pow(abs(fp.y+.024)/.020,2.))*faceFront;
          s.a*=1.+fl*ch*vec3(.045,-.030,-.032);
        }
      }
    }
    // Nails in millimetres on Téo's bind mesh. vLp is mirrored for the
    // second hand and the skinning moves the paint with each finger joint.
    if(vB.w>.5&&abs(vLp.x)>.416&&vLp.y<.925){
      vec3 p=vec3(abs(vLp.x),vLp.yz)*1000.;
      float id=vB.w;
      bool polegar=p.z>117.;
      vec3 alvo=polegar?vec3(447.,890.,134.):p.z>92.?vec3(503.,843.,107.):
        p.z>72.?vec3(505.,831.,83.):p.z>49.?vec3(498.,838.,61.):vec3(484.,861.,39.);
      vec3 r=p-alvo;
      vec2 uv=polegar?r.xy/vec2(6.7,8.1):r.zy/vec2(5.6,7.9);
      float curva=dot(uv*uv,uv*uv);
      float face=polegar?min(r.z+5.,vLn.z*9.):min(r.x+3.5,abs(vLn.x)*12.);
      float esmalte=(1.-smoothstep(.68,1.05,curva))*smoothstep(.12,1.65,face);
      vec3 cor=id<1.5?vec3(.53,.009,.044):id<2.5?vec3(.162,.016,.128):
        id<3.5?vec3(.99,.316,.182):id<4.5?vec3(.01,.235,.252):
        id<5.5?vec3(.93,.849,.754):vec3(.822,.048,.207);
      s.a=mix(s.a,cor,esmalte); s.r=mix(s.r,.19,esmalte); s.trans*=1.-esmalte;
    }
  }
  else if(hair||vK>30.5){
    al=tc.a;
    bool curl=hair&&vB.y>.004;
    if(curl) al-=vB.y;
    float w=max(fwidth(al)*1.3,tn.a>.5?.9:curl?.12:.34);
    al=clamp((al-(tn.a>.5?.49:.386))/w+.5+(h21(gl_FragCoord.xy)-.5)*.085,0.,1.);
    if(al<.1) discard;
    bool st=hair&&tn.a>.1&&tn.a<.4;
    // grey and white hair is grey between its strands too, not black
    float claro=hair?smoothstep(.10,.36,dot(vC1,vec3(.333))):0.;
    s.a=(st?vec3(mix(tc.r,.13+.52*tc.r,claro)):tc.rgb)*(hair?2.*vC1:vec3(1.));
    if(st){
      vec2 q=normalize(tc.gb*2.-1.+1e-4);
      float an=.5*atan(q.y,q.x);
      vec2 d=vec2(cos(an),sin(an));
      vec3 p1=dFdx(vP), p2=dFdy(vP);
      vec2 u1=dFdx(vU), u2=dFdy(vU);
      vec3 W=(p1*u2.y-p2*u1.y)*d.x+(p2*u1.x-p1*u2.x)*d.y;
      float wl=length(W);
      if(wl>1e-12){
        W/=wl; W=W-N*dot(W,N);
        gT=W/max(length(W),1e-3); gS=clamp(tc.r*1.1,.02,1.);
      }
    }
    if(hair){
      s.r=clamp(vB.x+.19,.43,.89); s.m=.18; s.a*=1.09;
      float wetHair=uAtm.z*(1.-inside(vP));
      s.r*=1.-.21*wetHair;
      s.a*=1.-.18*wetHair;
      // Close-up fibres follow the crown in the unposed mesh, so they don't
      // drift when the head turns. Fade before the strands become subpixel.
      if(st&&dist<3.&&vB.x<.6){
        vec3 q=vLp-vec3(0.,1.664,.056);
        float angle=atan(q.x,max(q.y,-.012)+.027);
        float flow=angle+.055*sin(5.*angle+17.*q.z)+.055*sin(1.7*angle-31.*q.z);
        float fade=(1.-smoothstep(.9,3.,dist))*(1.-smoothstep(.012,.037,fwidth(flow)));
        float fibre=sin(193.*flow+2.*sin(31.*flow))+sin(347.*flow+sin(angle*63.));
        float lock=sin(flow*69.+.75*sin(flow*13.));
        float pattern=fade*(.11*fibre+.15*lock)*(1.-.75*claro);
        s.a*=1.+pattern;
        s.r=clamp(s.r-.22*pattern,.42,.82);
        gS=clamp(gS+pattern,.02,1.);
      }
      if(vB.x>.75){ s.m=0.; s.ao*=.5; s.a*=1.5; }
    }
  }
  else if(vK>18.5&&vK<19.5){
    // Upper incisors use their ivory vertex tint and mouth occlusion, no atlas.
    s.a=vec3(.60,.565,.50); s.ao=vC.a*.8; nt=vec2(0.);
  }
  else if(eye){
    // Where the iris lies on the sheet, the same for everybody; p: from its middle to its rim = 1, left and up on the face.
    const vec2 CI=vec2(.0864,.4034); const float RI=.0345;
    vec2 p=(CI-vU).yx/RI; float r0=length(p); vec3 vl=V*vR, sl=uSun*vR;
    // It lies behind the cornea: looked at from the side, it moves away under the dome.
    vec2 q=p-vl.xy/max(vl.z,.45)*.30*max(1.-.85*r0*r0,0.);
    vec4 ti=mix(tc,texture(uTA,vec3(CI-q.yx*RI,vL)),1.-smoothstep(.96,1.06,r0));
    float rq=length(q), perto=1.-smoothstep(1.1,3.2,dist), pr=mix(.29,.47,max(uAtm.w,inside(vP)*.6)), borda=fwidth(rq)+.03, pupila=smoothstep(pr-borda,pr+borda,rq), an=atan(q.y,q.x+1e-5);
    s.a=ti.rgb*mix(vec3(1.),2.*vC1,ti.a);
    // fibres, warm collarette ring, crisp dark limbal ring, caustic scatter away from the sun, dynamic pupil
    float fibra=.48*sin(an*41.+2.2*sin(rq*8.+an*3.))+.34*sin(an*73.+rq*11.)+.18*sin(an*19.-rq*5.);
    fibra*=1.-smoothstep(.018,.064,fwidth(an));
    float collarette=exp(-pow(abs(rq-(pr+.16))/.085,2.))*ti.a*perto;
    s.a*=1.+ti.a*(.24*fibra*perto*smoothstep(pr,pr+.12,rq)*(1.-smoothstep(.82,1.,rq))+.68*smoothstep(.25,.82,rq)*max(dot(q/max(rq,.01),-sl.xy),0.)*step(0.,sl.z));
    s.a*=1.+collarette*vec3(.24,.15,.04);
    s.a*=mix(1.,1.-.68*smoothstep(.76,1.02,rq),ti.a); s.a*=mix(1.,mix(.02,1.,pupila),smoothstep(.4,.6,ti.a));
    s.cc=1.; nt=vec2(0.);
    // Dynamic cast shadow from the upper lid (deepens as the eyelid blinks or squints); natural warm sclera.
    float lidSh=clamp(vExpr.z,0.,1.);
    s.a*=mix(vec3(1.),vec3(.24,.19,.18),smoothstep(.04-.20*lidSh,.48-.16*lidSh,ln.y));
    s.a*=mix(vec3(.68,.55,.52),vec3(1.),smoothstep(-.62,-.20,ln.y));
    s.a*=mix(vec3(.80,.58,.54),vec3(1.),max(ti.a,1.-smoothstep(.46,.92,abs(ln.x))));
    s.a*=mix(vec3(.92,.89,.86),vec3(1.26,1.18,1.10),ti.a);
    s.ao=mix(.38,1.,s.ao)*.95;
  }
  else {
    if(vK>17.5&&vK<18.5&&vC2.x>1.5) s.a=dicoCloth(floor(vC.b*3.984+.5));
    else if(vK>17.5&&vK<18.5){
      float p=floor(vC.b*3.984+.5);
      vec2 uv=vec2((mod(p,2.)+clamp(vC.r,.002,.998))*.5,(p<1.5?clamp(vC.g,.002,.998)*608.:608.+clamp(vC.g,.004,.996)*240.)/848.);
      vec3 k=texture(uTC,vec3(uv,max(vC2.x,0.))).rgb;
      s.a=tc.rgb*2.*(vC2.x<-.5?vC1:toLin(k));
    } else s.a=tc.rgb*mix(vec3(1.),2.*mix(vC1,vC2,tn.a),tc.a);
    vec4 q=cube(vLp,ln,T,B);
    float weave=(1.-smoothstep(1.5,7.,dist))*step(s.m,.5)*step(.45,s.r);
    vec3 d=det(q.xy*21.,15.);
    float fine=1.-smoothstep(.001,.011,length(fwidth(q.xy)));
    s.a*=1.+.31*(d.b-.5)*weave;
    nt+=(d.rg*2.-1.)*.175*weave*fine;
    float wetFabric=uAtm.z*(1.-inside(vP))*step(s.m,.5);
    s.a*=1.-.24*wetFabric;
    s.r=mix(s.r,.62,.54*wetFabric);
    // Woven cloth scatters light along its outline. No sheen on buckles,
    // exposed skin or printed details smaller than a pixel.
    float rim=pow(clamp(1.-dot(N,V),0.,1.),3.);
    vec3 thread=mix(s.a,vec3(dot(s.a,vec3(.25,.65,.1))),.38);
    s.e=thread*mix(uAmbT,uInA,inside(vP))*rim*weave*s.ao*(.38-.22*wetFabric);
  }
  if(vK<17.5||vK>18.5) s.a*=max(vC.rgb,0.); if(!eye&&!bicho) s.n=nmap(N,vP,vU,nt*(1.05-.25*length(nt)));
#else
  { if(is(1.)||is(21.)) s.a*=vC1; else if(is(2.)||is(22.)) s.a*=vC2; else if(is(25.)){ s.e=mix(vC.rgb*uAtm.w*11.,vC.rgb*uInA*5.,inside(vP))*luz(vP.xz)*(1.-vB.w); } else if(is(26.)){ s.e=mix(vC.rgb*uAtm.w*1.2,vC.rgb*uInA*1.7,inside(vP))*luz(vP.xz); } else if(is(28.)){ s.e=vC.rgb*(8.+4.*sin(uTime*23.+vLp.y*30.)); } else if(is(27.)){ s.a*=s.m>.5?vC2:vC1; s.m=0.; s.trans=.45; float w=smoothstep(9.,2.,dist); if(w>0.){ vec4 q=cube(vLp,ln,T,B); s.a*=1.+.34*(det(q.xy*9.,15.).b-.5)*w; } } else if(is(3.)){ s.a*=.2; s.r=.07; } else if(is(36.)){ s.a*=mix(vec3(.77,.75,.68),vC1,.42); s.r=.35; } else if(is(24.)&&vB.w>.2){ vec4 d=wood(vLp,vB.w); s.a*=.62+.72*d.z; s.r=clamp(s.r+.2*(.5-d.w),.2,1.); } else if(is(24.)||is(29.)||is(30.)){ vec4 q=cube(vLp,ln,T,B); vec3 d=det(q.xy*.7,vK>29.5?7.:vK>28.5?8.:9.); s.a*=.55+.75*d.b; }
#ifdef PROP
    else if(vK<30.5&&dist<40.&&s.m<.5){ vec4 q=cube(vLp,ln,T,B); vec3 d=det(q.xy*.9,6.); s.a*=.86+.28*mix(.5,d.b,dk); s.r=clamp(s.r+.12*(d.b-.5),.05,1.); }
#endif
  }
  float w=wetness(N,vP,s.ao)*(1.-inside(vP)); s.r=mix(s.r,.10,w*.75*(1.-s.m)); s.a*=1.-w*.35*step(s.cc,.5);
#endif
  vec3 c=shade(s,vP);
#ifdef SKIN
  // Skylight softens the portrait without baking sunlight into shaded skin,
  // hair or the night scene. Direct light and its shadows come from shade().
  if(abs(vK-43.)<.5) c=mix(c,s.a*uAmbS*s.ao,.27);
  if(abs(vK-48.)<.5) c*=.78;
#endif
  c=mix(c,uFlash.rgb,uFlash.a);
#ifdef SKIN
  // Only the throat has a dark vertex tint among skin surfaces (face.py).
  // Occlude reflections as well as albedo so the sky cannot light its inside.
  if(vK<10.5&&vC.r<.2) c*=vec3(.16,.06,.045)*(.5+3.*vC.r);
  if(vK>18.5&&vK<19.5) c*=vB.w;
  gl_FragColor=vec4(applyFog(c,vP),al);
#else
  gl_FragColor=vec4(applyFog(c,vP),1.);
#endif
#ifdef GLASS
  // The vehicle state carries the lights and dirt. Only the back face sees the cabin.
  bool dentro=!gl_FrontFacing, clearPane=vB.w>.5; // clear lamp covers and building windows
  vec3 pane=N;
#if SHQ>0
  if(!dentro&&!clearPane&&uAtm.z>.04&&dist<10.) pane=drops(N,ln,uAtm.z*(1.-smoothstep(4.,10.,dist)));
#endif
  vec3 R=reflect(-V,pane);
  float edge=pow(clamp(1.-dot(pane,V),0.,1.),5.);
  float fr=mix(clearPane?.04:.073,1.,edge)*(dentro?.20:1.);
  vec3 g=dentro?uAmbS*.028:polished(vP,R,clearPane?.06:.105,.06);
  if(!dentro){
    g+=uSunC*pow(max(dot(R,uSun),0.),830.)*shadow(vP,N)*18.;
    if(!clearPane) g=g*vec3(.86,.97,1.)+uAmbS*.095;
  }
  float al=clearPane?min(fr+.07,1.):mix(dentro?.20:.35,1.,fr);
  gl_FragColor=vec4(applyFog(g*(fr/al),vP),al);
#endif
}`;

/** The leaf atlas: two rows of tiles as wide as high (kind 23), below them the strip of the araucaria (kind 38). */
const FOLHAS = /* glsl */ `
bool eFolha(float k){ return (k>22.5&&k<23.5)||k>37.5; }
vec2 folhaUV(vec2 u,float k){ return vec2(u.x,k>37.5?(2.+u.y)/3.:u.y*(2./3.)); }
`;
// Use identical wind displacement in the colour and shadow passes.
const WIND_VERT = /* glsl */ `
vec3 sway(vec3 world,vec3 o,vec3 pos,float k,float flex){
  float ph=dot(o.xz,vec2(.13,.17)), hgt=max(world.y-o.y,0.);
  float gust=.55+.45*sin(uTime*.6+o.x*.03+o.z*.02);
  float bend=uWind.z*gust*.0035*hgt*min(hgt,8.)*.6;
  world.xz+=uWind.xy*min(bend,hgt*.35)*(1.+.25*sin(uTime*2.1+ph*6.));
  if(eFolha(k)){
    float a=flex*(.05+.11*uWind.z);
    world+=a*vec3(sin(uTime*2.7+pos.x*1.9+ph*9.),.6*sin(uTime*3.3+pos.z*2.3+ph*5.),cos(uTime*2.3+pos.y*1.7+ph*7.));
  }
  return world;
}
`;
export const LEAF_VERT = /* glsl */ `
${PROJECT}

#include <batching_pars_vertex>
#ifdef USE_BATCHING
/* a draw stands for all models of one kind: the list says where they begin, then which ones they are */ float indice(){ return getIndirectIndex(int(getIndirectIndex(gl_DrawID)+.5)+gl_InstanceID); }
#endif
${COMMON}
${FOLHAS}
${WIND_VERT}
attribute vec4 _pbr; attribute vec4 acol; varying vec3 vP,vN,vLp; varying vec4 vC; varying vec2 vU; flat varying float vK; varying float vD;
void main(){
  mat4 M=modelMatrix; 
#ifdef USE_BATCHING
  float bi=indice(); mat4 I=getBatchingMatrix(bi); float md=I[0].w; I[0].w=0.; I[1].w=0.; M=M*I;
#else
  float md=0.;
#endif
  vec3 pos=position; if(md>0.) pos*=smoothstep(md,md*.86,distance(uCam,M[3].xyz)); vK=floor(_pbr.z*255.+.5); vC=vec4(toLin(acol.rgb),acol.a); vU=folhaUV(_pbr.xy,vK);
  vec4 w=M*vec4(pos,1.);
  w.xyz=sway(w.xyz,M[3].xyz,pos,vK,_pbr.w);
  vP=w.xyz; vN=mat3(M)*normal; vLp=position; vD=distance(uCam,vP); gl_Position=worldClip(vP);
}`;
export const LEAF_FRAG = /* glsl */ `
precision highp float;
${COMMON}
${LIGHT}
${FOLHAS}
uniform sampler2D uLeaf; uniform vec4 uSee; uniform vec3 uFolha; varying vec3 vP,vN,vLp; varying vec4 vC; varying vec2 vU; flat varying float vK; varying float vD;
void main(){
  Surf s; s.n=normalize(vN); s.a=max(vC.rgb,0.); s.ao=clamp(vC.a,0.,1.); s.r=.62; s.m=0.; s.e=vec3(0.); s.cc=0.; s.trans=0.; float al=1.;
  if(eFolha(vK)){
    if(uSee.w>0.){ // let leaves between the eye and its subject give way
      vec3 a=uSee.xyz-uCam, q=vP-uCam;
      vec3 dir=a/max(.001,length(a));
      float t=dot(q,dir);
      if(smoothstep(.55,1.,length(q-dir*t)/uSee.w+max(0.,t-length(a)+.8))<fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))) discard;
    }
    vec4 t=texture(uLeaf,vU);
    float w=max(fwidth(t.a),.0001);
    vec3 gn=cross(dFdx(vP),dFdy(vP));
    float fc=abs(dot(normalize(gn+1e-9),normalize(uCam-vP)));
    float bloom=step(1./3.,vU.y)*step(vU.y,2./3.)*step(vU.x,.5), pine=step(37.5,vK);
    float palm=step(.5,vU.x)*(1.-step(1./3.,vU.y));
    float edge=mix(.31,.115,max(palm,pine));
    al=clamp((t.a-.42+.029*palm)/w*.7+.5,0.,1.)*smoothstep(.025,edge,fc);
    if(al<.35) discard;
    vec3 lt=toLin(t.rgb);
    float keepTint=max(bloom,pine);
    lt=mix(vec3(dot(lt,vec3(.32,.58,.10))),lt,.68+.32*keepTint);
    vec3 pigment=mix(vec3(dot(s.a,vec3(.3,.6,.1))),s.a,.74+.14*keepTint);
    // The tips receive more skylight. The centre of a crown stays deep
    // green even where several fronds face straight up at the sun.
    float tip=smoothstep(.29,.99,s.ao);
    vec3 hue=mix(vec3(.71,.86,.83),vec3(.98,1.01,.89),tip);
    s.a=pigment*lt*mix(mix(1.56,.78,pine),.87,bloom)*mix(uFolha,vec3(1.),keepTint*.6)*hue+.002;
    s.a*=mix(.45,.98,tip)*(1.-.14*bloom);
    s.ao=mix(.14,.96,s.ao);
    // The thin outer leaves transmit light when looking into the sun.
    float back=smoothstep(.61,.98,dot(normalize(vP-uCam),uSun));
    s.a*=1.+vec3(.36,.25,.07)*back*tip*(1.-uAtm.w);
    s.trans=mix(mix(.70,.24,pine),.47,bloom);
    s.r=mix(.72,.94,pine);
    // Preserve the fold of each frond on the underside as well. A broad
    // lobe of transmitted light replaces the flat, bright back of a card.
    vec3 up=vec3(0.,1.,0.);
    if(!gl_FrontFacing) s.n=mix(s.n,vec3(s.n.x,-abs(s.n.y),s.n.z),.62+.33*palm);
    s.n=normalize(s.n+up*(.21+.09*tip));
  } else {
    vec3 T,B; vec4 q=cube(vLp,s.n,T,B);
    bool bark=vK>.5;
    vec3 d=det(bark?q.xy*vec2(1.45,.52):q.xy*.8,4.);
    s.a*=bark?.45+.84*d.b:.5+.85*d.b;
    if(bark){
      float root=1.-smoothstep(.0,1.48,vLp.y+.24*d.b);
      s.a*=mix(vec3(.99,.98,.96),vec3(.52,.50,.41),root);
      s.ao*=1.-.42*root;
    }
    s.n=bump(s.n,T,B,d,bark?.57:.44);
    s.r=bark?.92:.85;
  }
  float w=wetness(s.n,vP,s.ao); s.r=mix(s.r,.22,w*.7); s.a*=1.-w*.25;
  gl_FragColor=vec4(applyFog(shade(s,vP),vP),al);
}`;

/** Depth-only versions for the shadow passes. */
export const DEPTH_VERT = /* glsl */ `
#ifdef MUSEU
uniform vec3 uSun;
uniform vec4 uAtm;
#endif
${ASAS}

#include <batching_pars_vertex>
#ifdef USE_BATCHING
/* a draw stands for all models of one kind: the list says where they begin, then which ones they are */ float indice(){ return getIndirectIndex(int(getIndirectIndex(gl_DrawID)+.5)+gl_InstanceID); }
#endif
${FOLHAS}
attribute vec4 _pbr, acol; varying vec2 vU; varying float vK; flat varying float vL; uniform vec4 uWind; uniform float uTime; uniform vec4 uInP,uInQ;
#ifdef LEAF
${WIND_VERT}
#endif
#ifdef SKIN
uniform highp sampler2D uBones; attribute vec4 skinIndex, skinWeight;
vec4 skQ,skD;
void bone(float j,float w,int r){ int x=int(j+.5)*2; vec4 a=texelFetch(uBones,ivec2(x,r),0),b=texelFetch(uBones,ivec2(x+1,r),0); if(dot(a,skQ)<0.) w=-w; skQ+=a*w; skD+=b*w; }
/** Dual quaternion skinning: joints keep their volume when they twist or bend. Returns the root of the person and the model size. */
vec4 skin(int r,inout vec3 p,inout vec3 n){
  skQ=vec4(0.); skD=vec4(0.); bone(skinIndex.x,skinWeight.x,r); if(skinWeight.y>0.) bone(skinIndex.y,skinWeight.y,r); if(skinWeight.z>0.) bone(skinIndex.z,skinWeight.z,r); if(skinWeight.w>0.) bone(skinIndex.w,skinWeight.w,r);
  vec4 o=texelFetch(uBones,ivec2(97,r),0); bool mi=o.w<0.; o.w=abs(o.w); float l=1./length(skQ); vec4 q=skQ*l,d=skD*l; p*=o.w; p+=2.*cross(q.xyz,cross(q.xyz,p)+q.w*p)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz)); n+=2.*cross(q.xyz,cross(q.xyz,n)+q.w*n);
  return o;
}
#endif
void main(){ mat4 M=modelMatrix; vec3 pos=position; vU=vec2(0.); vK=0.; vL=0.;
#ifdef LEAF
  vK=floor(_pbr.z*255.+.5); vU=folhaUV(_pbr.xy,vK);
#endif
#ifdef SKIN
  int row=int(indice()+.5); vec3 nn=normal; M=mat4(1.); M[3].xyz=skin(row,pos,nn).xyz; vU=uv; vK=floor(_pbr.z*255.+.5); vL=floor(_pbr.w*255.+.5);
#elif defined(PLACED)
  mat4 I=getBatchingMatrix(indice()); I[0].w=0.; I[1].w=0.; M=M*I;
#endif
#ifdef MUSEU
  vec3 face=normal;
  inclinaAsa(pos,face,_pbr);
#endif
  vec4 w=M*vec4(pos,1.);
#if defined(PLACED) && !defined(LEAF)
  if(uInQ.x>0.&&abs(_pbr.z*255.-20.)<.5){ /* the sun shines through the windows of the storey somebody is on: decided by the middle of the pane, so that it goes as a whole */
    vec3 e=pos-vec3(normal.z,0.,-normal.x)*(_pbr.x-.5)*acol.r*acol.r*60.; e.y-=(_pbr.y-.5)*(floor(acol.g*31.875+.01)*.2+.4); vec3 q=(M*vec4(e,1.)).xyz-uInP.xyz, d=uInQ.xyz+.35-abs(vec3(q.x*uInP.w-q.z*uInQ.w,q.y,q.x*uInQ.w+q.z*uInP.w)); if(min(d.x,min(d.y,d.z))>0.){ gl_Position=vec4(2.,2.,2.,1.); return; } }
#endif
#ifdef LEAF
  w.xyz=sway(w.xyz,M[3].xyz,pos,vK,_pbr.w);
#endif
  gl_Position=projectionMatrix*viewMatrix*w; }`;
export const DEPTH_FRAG = /* glsl */ `
precision highp float; varying vec2 vU; varying float vK; flat varying float vL; uniform sampler2D uLeaf; uniform highp sampler2DArray uTA;
${FOLHAS}
void main(){
#ifdef SKIN
  if((abs(vK-11.)<.5||abs(vK-45.)<.5||(vK>30.5&&vK<39.5))&&texture(uTA,vec3(vU,vL)).a<.42) discard;
#endif
#ifdef LEAF
  if(eFolha(vK)&&texture(uLeaf,vU).a<.4) discard;
#endif
  gl_FragColor=vec4(1.); }`;

// ---- natural terrain
// The light travelling over a field follows the same gust as the individual blades.
const GRASS_WIND = /* glsl */ `
float grassGust(vec2 q){
  return sin(dot(q,uWind.xy)*.53-uTime*1.75+sin(q.y*.17-uTime*.6));
}
float grassLight(vec2 q){
  return 1.+.085*grassGust(q)*min(1.5,uWind.z)*(.76+.24*uWind.w);
}`;

export const TERRAIN_VERT = /* glsl */ `
${PROJECT}
${COMMON}
varying vec3 vP,vN; void main(){ vP=position; vN=normal; gl_Position=worldClip(position); gl_Position.z+=2.5e-6*gl_Position.w; }`;
export const TERRAIN_FRAG = /* glsl */ `
precision highp float;
${COMMON}
${LIGHT}
${GRASS_WIND}
uniform sampler2D uBio; uniform vec4 uMapS; uniform vec3 uTom[13]; varying vec3 vP,vN; // biome map: sand, dirt, grass, canopy shade
void main(){
  if(inside(vP)>.5) discard;
  vec3 n=normalize(vN); vec4 b=texture(uBio,(vP.xz-uMapS.xy)*uMapS.z); float dist=length(uCam-vP), near=smoothstep(90.,12.,dist);
#ifdef LONGE
  { vec3 q=det(vP.xz*.0021,1.); b=vec4(0.,smoothstep(.60,.82,q.b)*.7,1.,.55*smoothstep(.42,.60,det(vP.xz*.0062+.2,6.).b)); }
#endif
  vec3 mac=det(vP.xz*.0085,1.), mid=det(vP.xz*.045+.3,6.); vec3 g=det(vP.xz*.42,2.), g2=det(vP.zx*.13,2.); float gh=mix(g2.b,g.b,.35+.4*near);
  float dry=smoothstep(.56,.92,mac.b*.6+mid.b*.55);
  vec3 grass=mix(uTom[0],uTom[1],clamp(gh*.61+mac.b*.36+.12*mid.b,0.,1.));
  grass=mix(grass,uTom[2],dry*.49);
  grass*=mix(vec3(.66,.82,.86),vec3(.98,.93,.89),dry)*(.79+.41*mid.b);
  vec3 nn=mix(g2,g,.48);
#ifndef LONGE
  // Break up the repeating close-up texture without sliding the roots or the earth.
  grass*=mix(1.,grassLight(vP.xz),near*b.b);
  float turf=near*smoothstep(.62,.89,n.y);
  nn.rg=mix(nn.rg,vec2(.5),.34*turf);
  grass*=1.+turf*(.25*(g2.b-g.b)-.12*b.b);
#endif
  vec3 di=det(vP.xz*.36,5.); vec3 dirt=mix(uTom[3],uTom[4],di.b); vec3 sa=det(vP.xz*.33,3.), sb=det(vP.xz*.06,3.); vec3 sand=mix(uTom[5],uTom[6],sa.b*.6+sb.b*.4);
  vec3 a=grass; float r=.92; float dw=clamp(b.g*1.7-.35+(di.b-.5)*.9,0.,1.); a=mix(a,dirt,dw); nn=mix(nn,di,dw); a*=mix(1.,.55,b.a*(1.-near*.35)); float sw=smoothstep(.35,.65,b.r+(sa.b-.5)*.25); a=mix(a,sand,sw); nn=mix(nn,sa,sw);
  float slope=1.-n.y, rk=smoothstep(.20,.34,slope+(mid.b-.5)*.12)*(1.-smoothstep(.70,.88,b.r)); /* a dune is sand all the way down */ vec3 T=vec3(1.,0.,0.),B=vec3(0.,0.,1.); if(rk>.01){ vec3 w=abs(n); vec2 q=w.x>w.z?vP.zy:vP.xy; vec3 rd=det(q*.16,4.), rf=det(q*.6+.4,4.); vec3 rl=det(q*.031,1.), rs=det(vec2(q.x*.21,q.y*.026),6.); float bd=.5+.5*sin(vP.y*1.9+rl.b*9.+q.x*.05); vec3 rock=mix(vec3(.10,.082,.068),vec3(.36,.31,.26),clamp(mix(rl.b,rd.b,.35+.35*near)*.62+rf.b*.38,0.,1.))*(.70+.34*mac.b+.34*rl.b)*(.84+.26*bd); rock=mix(rock,rock*vec3(1.18,.96,.74),smoothstep(.5,.8,rs.b)*.7); rock*=mix(1.,.66,smoothstep(.62,.82,rs.r)*.8); { float ms=uTom[12].x*smoothstep(4.5,9.,vP.y); rock=mix(rock,rock*vec3(1.45,.82,.5),uTom[12].y); rock=mix(rock,mix(vec3(.10,.12,.05),mix(uTom[0],uTom[1],rd.b)*.85,ms),smoothstep(.55-.5*ms,.85-.42*ms,mid.b*.7+rf.b*.3)*(.45+.5*ms)); } a=mix(a,rock,rk); nn=mix(nn,(rd+rf)*.5,rk); vec3 t2=w.x>w.z?vec3(0.,0.,1.):vec3(1.,0.,0.); T=normalize(mix(T,t2,rk)); B=normalize(mix(B,vec3(0.,1.,0.),rk)); r=mix(r,.8,rk); }
#ifdef LONGE
  { vec3 c=det(vP.xz*.021,2.), c2=det(vP.xz*.0067,6.); a=mix(a,mix(uTom[0]*.42,uTom[1]*.62,c.b*.7+c2.b*.4),clamp(uTom[9].y+smoothstep(.45,.60,c2.b)*.55,0.,1.)*(1.-rk)); }
#endif
  // A smooth, compact strip of wet sand at the waterline, fading into dry grain.
  float tide=vP.y+(sb.b-.48)*.29+(mac.b-.5)*.36;
  float wetb=1.-smoothstep(.08,.97,tide);
  float sandWet=sw*wetb;
  a*=mix(1.,.87+.19*(mac.b-.5)+.16*(mid.b-.5),sw);
  a*=mix(1.,mix(.59,.46,sw),wetb);
#if SHQ>0 && !defined(PROBE) && !defined(LONGE)
  // The converging sunlight belongs to the seabed, so it stays below the
  // translucent waves and is visible to a swimmer looking down as well.
  if(vP.y<.02&&vP.y>-5.&&dist<70.&&uSun.y>.02){
    float path=-vP.y;
    vec2 q=(vP.xz+uSun.xz*path*.34)*.168;
    vec2 bend=(mid.rg-.5)*.046+sin(vP.zx*2.3+uTime*1.3)*.008;
    float a0=textureLod(uDet,vec3(q+bend+uTime*vec2(.031,-.013),5.),0.).a;
    float a1=textureLod(uDet,vec3(q.yx*.86-bend-uTime*vec2(.021,.034),5.),0.).a;
    float focus=smoothstep(0.,.32,path)*(1.-smoothstep(1.1,4.7,path));
    float energy=clamp(uSunC.y*uSun.y*.83,0.,1.)*focus*(1.-smoothstep(20.,66.,dist));
    energy*=1.-.74*clamp(uTom[9].x-1.,0.,1.);
    a*=mix(vec3(1.),vec3(.81,1.04,.97)*(.78+.46*(a0+a1)+1.05*a0*a1),energy);
  }
#endif
  // The mirror is at the water surface. Keep the immersed sand diffuse.
  r=mix(r,.32,wetb*smoothstep(-.22,.08,vP.y));
  float relief=mix(.25,.81,near)*mix(1.,.64-.42*wetb,sw);
  Surf s; s.a=a; s.n=bump(n,T,B,nn,relief); s.r=r; s.m=0.; s.ao=1.-b.a*.35; s.e=vec3(0.); s.cc=0.; s.trans=0.;
  float w=wetness(s.n,vP,1.)*(1.-sandWet); s.r=mix(s.r,.3,w*.6); s.a*=1.-w*.35;
  gl_FragColor=vec4(applyFog(shade(s,vP),vP),1.);
}`;

// ---- roads, pavements, plazas, runways. aG = lateral metres, distance from start, distance to end, packed type
export const GROUND_VERT = /* glsl */ `
${PROJECT}
${COMMON}
attribute vec4 aG; attribute vec4 acol; varying vec3 vP,vN; varying vec3 vG; flat varying float vT; varying vec4 vC;
void main(){ vP=position; vN=normal; vG=aG.xyz; vT=aG.w; vC=vec4(toLin(acol.rgb),acol.a); gl_Position=worldClip(position); float t=mod(floor(aG.w+.5),32.), o=t<6.5?0.:t<7.5?3.:t<8.5?2.:t<9.5?1.:t<15.5?0.:t<16.5?1.:t<18.5?1.:t<20.5?4.:t>22.5?4.:0.; if(aG.w>31.5&&(t<.5||t>9.5)) o=2.5; gl_Position.z-=o*1.1e-6*gl_Position.w; }`;
export const GROUND_FRAG = /* glsl */ `
precision highp float;
${COMMON}
${LIGHT}
${GRASS_WIND}
uniform vec3 uTom[13]; varying vec3 vP,vN; varying vec3 vG; flat varying float vT; varying vec4 vC;
uniform sampler2D uBio; uniform vec4 uMapS;
float aa(float d,float w){ return clamp(.5-d/w,0.,1.); }
float line(float x,float c,float hw){ float w=max(fwidth(x),1e-4); return aa(abs(x-c)-hw,w)*min(1.,hw*2.4/w+.15); }
float dash(float s,float on,float per){ float w=max(fwidth(s),1e-4), q=mod(s,per); return aa(abs(q-per*.5)-on*.5,w); }
void main(){
  if(inside(vP)>.5) discard;
  vec3 N=normalize(vN), P=vP; float tf=floor(vT+.5), t=mod(tf,32.), fl=floor(tf/32.), dist=length(uCam-P), near=1.-smoothstep(20.,110.,dist); Surf s; s.m=0.; s.e=vec3(0.); s.cc=0.; s.trans=0.; s.ao=clamp(vC.a,0.,1.); vec3 T,B; vec4 cu=cube(P,N,T,B); float pud=0.;
  // Share the pixel footprint for the low-frequency binder, patches and
  // colour variation. Keep the full anisotropic filter on the aggregate.
  vec2 footprint=fwidth(P.xz);
  float lod=log2(max(max(footprint.x,footprint.y)*float(textureSize(uDet,0).x)*.68,.001));
  vec3 mac=textureLod(uDet,vec3(P.xz*.021,1.),lod-5.57).rgb, d;
  if(t<9.5){ // asphalt: 0 plain, 1 avenue, 2 street, 3 highway, 4 mountain road, 5 junction, 6 bridge, 7 runway, 8 taxiway, 9 yard
    vec2 uv=P.xz;
    d=det(uv*.52,0.);
    float e=textureLod(uDet,vec3(uv*.055,0.),lod-4.18).b;
    float grit=textureLod(uDet,vec3(uv*.19,5.),lod-2.4).b;
    float age=textureLod(uDet,vec3(uv*.013+.37,6.),lod-6.27).b;
    float x=vG.x, ax=abs(x), mk=0., ye=0., relief=.235;
    float water=.68*mac.b+.21*age+.13*e+.065*grit, wear=smoothstep(.25,.75,grit*.6+d.b*.5);
    // The aggregate is smaller than the paint flecks. Put the larger tonal
    // variation in the binder, with dark, slightly cooler stretches of fresh tar.
    vec3 a=mix(vec3(.052,.055,.061),vec3(.147,.143,.135),d.b*.34+mac.b*.44+grit*.22);
    a=mix(a,vec3(.063,.066,.072),smoothstep(.57,.70,age)*.54); s.r=.825;
    if(t>.5&&t<4.5||t>5.5&&t<6.5){
      float c0=mod(fl,2.), c1=mod(floor(fl/2.),2.), S=vG.y, E=vG.z; float zs=0., in0=c0*step(S,5.2), in1=c1*step(E,5.2);
      // Keep in sync with CLS in world/map.ts. Fade into the common junction material.
      float lane=t==1.?3.4:t==2.?3.3:t==4.?3.4:3.8, road=smoothstep(.1,4.,min(S,E));
      float city=step(t,2.), worn=t==2.?1.:t==4.?.82:t==1.?.48:.16;
      vec2 px=max(fwidth(vG.xy),vec2(.002));
      float fine=near*(1.-smoothstep(.12,.55,px.x)), traffic=step(ax,t==1.?lane*2.:lane)*road;
      float lateral=(fract(x/lane)-.5)*lane, tracks=(1.-smoothstep(.09,.48,abs(abs(lateral)-.78+(age-.5)*.23)))*traffic*fine;
      a*=mix(vec3(1.),mix(vec3(.80,.82,.85),vec3(1.13,1.08,1.02),worn),road)*(1.-tracks*(.24-.10*e));
      s.r+=road*(.09*worn-.055+.10*(e-.4))-.105*tracks;
      relief-=.07*tracks+.045*(1.-worn)*road;
      water+=.046*tracks-.025*traffic*(1.-worn);
      // Unpainted seams between successive asphalt passes collect binder.
      // Follow the lane across bends, antialias and fade at distance.
      float seam=abs(lateral+.47*lane+.21*(age-.5)+.06*(grit-.5));
      float tar=1.-smoothstep(.007,.028+px.x,seam);
      tar*=traffic*fine*min(1.,.043/px.x)*smoothstep(.28,.63,mac.b);
      a*=1.-tar*(.30+.20*worn);
      s.r-=.16*tar;
      water+=.06*tar;
      // The shoulder collects dust. A narrow concrete gutter meets the raised urban kerb.
      if(t!=6.){
        float edge=(t==1.?7.5:t==2.?5.7:t==3.?6.:4.)-ax;
        float dirt=(1.-smoothstep(.05,.56+.47*grit,edge))*(.38+.62*mac.b)*road;
        float gutter=aa(edge-.255+(e-.4)*.10,px.x+.035)*city*fine*road;
        a=mix(a,vec3(.20,.146,.091)*(.56+grit),dirt*.52);
        if(city<.5){
          float gravel=(1.-smoothstep(-.08,.34,edge+.32*(grit-.48)))*road;
          a=mix(a,mix(uTom[3],uTom[4],grit)*(.62+.53*mac.b),gravel*.72);
          a*=1.-.18*gravel*smoothstep(.31,.66,d.b);
          water-=gravel*.12;
        }
        a=mix(a,vec3(.205,.193,.168)*(.57+grit),gutter);
        a*=1.-.54*(1.-smoothstep(0.,.15,edge))*city*fine*road;
        s.r+=.045*dirt-.09*gutter;
        water+=.13*gutter+.035*dirt;
      }
#if SHQ>0
      // Lane-local repairs follow bends. Stagger the cuts and fade subpixel tar seams.
      float along=(.71*S-.29*E+dot(P.xz,vec2(.137,.193)))/19.;
      float seed=h21(vec2(floor(x/lane),floor(along))+17.);
      vec3 r=fract(seed*vec3(13.71,41.37,83.19));
      vec2 offset=vec2(lateral,(fract(along)-.5)*19.)-(r.xy-.5)*vec2(1.04,7.);
      vec2 cut=abs(offset)-vec2(.52+.51*r.z,1.05+3.4*r.x)+(e-.4)*.09+(grit-.5)*.045;
      float repair=traffic*step(seed,.12+.45*worn)*fine*(1.-smoothstep(.35,1.8,px.y));
      vec2 coverage=clamp(.5-cut/(px+.035),0.,1.);
      float fill=coverage.x*coverage.y*repair;
      float joint=(1.-smoothstep(.0,.045,abs(max(cut.x,cut.y))))*repair*(1.-smoothstep(.03,.27,max(px.x,px.y)));
      a*=1.-fill*(.15+.19*r.y)-.21*joint;
      s.r-=.115*fill+.08*joint; relief-=.10*fill; water-=.065*fill;
#endif
      ye=line(ax,.13,.055)*step(3.,t)+line(ax,.13,.06)*step(t,2.5); if(t>1.5&&t<2.5) ye=line(x,0.,.06)*dash(S,2.6,6.);
      if(t<1.5){ mk=line(ax,3.4,.055)*dash(S,2.4,6.4); mk=max(mk,line(ax,6.95,.05)); } if(t>2.5) mk=line(ax,lane+.06,.065);
      mk*=1.-in0-in1; ye*=1.-in0-in1; float z=c1*step(.7,E)*step(E,4.1)+c0*step(.7,S)*step(S,4.1); if(z>0.){ float q=mod(x+.31,1.22); zs=aa(abs(q-.61)-.31,max(fwidth(x),1e-4)); mk=max(mk,zs*min(z,1.)); }
      float st=c1*line(E,5.0,.19)*step(.08,sign(vG.x)*1.); st=max(st,c0*line(S,5.0,.19)*step(.08,-vG.x)); mk=max(mk,st*step(ax,t<1.5?6.9:3.35));
    } else if(t>4.5&&t<5.5){ if(fl>.5){ vec2 l=abs(vG.xy), q=vec2(vG.x+vG.y,vG.x-vG.y)*.70711; float w=max(fwidth(q.x),1e-4), b=max(l.x,l.y); ye=max(aa(abs(mod(q.x,2.2)-1.1)-.06,w),aa(abs(mod(q.y,2.2)-1.1)-.06,w))*step(b,vG.z); ye=max(ye,aa(abs(b-vG.z)-.07,w)); } }
    else if(t>6.5&&t<7.5){ mk=line(ax,14.6,.35); mk=max(mk,line(x,0.,.22)*dash(vG.y,30.,50.)*step(60.,vG.y)*step(60.,vG.z)); float m=min(vG.y,vG.z); if(m>6.&&m<32.){ float q=mod(ax,2.7); mk=max(mk,aa(abs(q-1.35)-.75,max(fwidth(x),1e-4))*step(ax,13.5)*step(1.2,ax)); } if(m>120.&&m<142.) mk=max(mk,aa(abs(ax-6.)-1.6,.05)); a*=1.-.35*smoothstep(7.,1.5,abs(ax-2.4))*smoothstep(20.,120.,m)*smoothstep(330.,140.,m); }
    else if(t>7.5&&t<8.5) ye=line(x,0.,.09);
    else if(t>8.5) { a=mix(a,vec3(.24,.23,.215)*(.6+.6*det(P.xz*.2,1.).b),.8); vec2 q=abs(fract(P.xz/6.)-.5)*6.; float j=max(aa(3.-max(q.x,q.y)-.012,.02),0.)*0.; a*=1.-.5*smoothstep(.05,.0,3.-max(q.x,q.y))*near-j; }
    float wr=mix(.92,.51,wear*near), paint=clamp(max(mk,ye),0.,1.);
    wr*=1.-.24*near*wear*(1.-smoothstep(.20,.58,d.b));
    a=mix(a,vec3(.62,.62,.60),mk*wr); a=mix(a,vec3(.70,.42,.035),ye*wr*(1.-mk));
    s.r=mix(s.r,.56,paint*wr); s.a=a*(.74+.38*mac.b);
    relief=max(.045,relief);
    // Aggregate smaller than a pixel contributes to roughness instead of sparkling in motion.
    float grain=1.-smoothstep(.009,.055,length(footprint));
    s.r=min(1.,s.r+.045*(1.-grain)*(1.-paint));
    s.n=bump(N,T,B,d,relief*near*mix(.15,.95,grain)*(1.-.6*paint));
    pud=smoothstep(.545,.675,water);
  } else { // 10 kerb, 11 portuguese waves, 12 pavers, 13 setts, 14 lawn, 15 concrete, 16 plaza stone, 17 wood, 18 stairs, 19 helipad, 20 court
    vec2 p=N.y>.6?P.xz:cu.xy; s.r=.84; float k=.8;
    if(t<10.5){
      d=det(p*.5,1.); s.a=mix(vec3(.26,.25,.235),vec3(.50,.48,.45),d.b);
      // vG.y follows the kerb continuously around corners, across both faces.
      float fw=max(fwidth(vG.y),.002), joint=aa(abs(fract(vG.y+.23)-.5)-.009,fw)*min(1.,.024/fw);
      float base=(1.-smoothstep(.085,.22,vG.x))*(1.-smoothstep(.0,.35,N.y));
      float stone=h11(floor(vG.y-.27));
      s.a*=1.+near*(.13*(stone-.5)-.54*joint-base*(.19+.34*mac.b));
      s.ao*=1.-.22*joint*near;
      k=.43;
    }
    else if(t<11.5){ d=det(p*.62,11.); float u=vG.y*.42, v=vG.x; float w=sin(u*1.7)*.62+sin(u*.85+1.)*.22, q=fract((v+w)*.5), W=max(fwidth((v+w)*.5),1e-3); float bw=smoothstep(.5-W,.5+W,abs(q*2.-1.)); s.a=mix(vec3(.055,.055,.06),vec3(.62,.60,.55),bw)*(.45+.65*d.b); k=.6; s.r=.62; }
    else if(t<12.5){ d=det(p*.55,12.); s.a=mix(vec3(.20,.185,.17),vec3(.45,.42,.385),d.b)*mix(vec3(1.),vec3(1.12,.92,.80),step(.86,h21(floor(p*.18)))*.6); }
    else if(t<13.5){ d=det(p*.52,10.); s.a=mix(vec3(.06,.052,.045),vec3(.40,.35,.295),d.b); k=1.1; s.r=.75; }
    else if(t<14.5){
      d=det(p*.5,2.); vec3 m=det(p*.06,1.);
      s.a=mix(uTom[0]*.9,uTom[1]*vec3(.86,1.,.89),d.b*.65+m.b*.4);
      s.a=mix(s.a,uTom[2],smoothstep(.72,1.,m.b)*.4)*mix(1.,grassLight(p),near);
      s.r=.95; k=.52;
    }
    else if(t<15.5){
      d=det(p*.34,1.);
      vec2 block=p/2.4, grid=fract(block), fw=max(fwidth(p),vec2(.003));
      vec2 seam=min(grid,1.-grid)*2.4;
      vec2 line=clamp(.5-(seam-.011)/fw,0.,1.)*min(vec2(1.),.038/fw);
      float slab=h21(floor(block));
      float rim=(1.-smoothstep(.016,.058,min(seam.x,seam.y)))*near;
      s.a=mix(vec3(.215,.21,.19),vec3(.44,.43,.415),d.b)*(.89+.17*slab);
      s.a*=1.+.09*rim-.50*max(line.x,line.y)*near;
      s.ao*=1.-rim*.12;
      d.rg+=sign(grid-.5)*(1.-smoothstep(vec2(.012),vec2(.049),seam))*.11;
      k=.35;
    }
    else if(t<16.5){ d=det(p*.62,11.); vec2 q=p*.125; float r=length(fract(q)-.5), W=max(fwidth(q.x)*1.5,1e-3), c=smoothstep(.38-W,.38+W,r)-smoothstep(.46-W,.46+W,r)+smoothstep(.16+W,.16-W,r); s.a=mix(vec3(.60,.57,.50),vec3(.30,.13,.09),clamp(c,0.,1.))*(.45+.65*d.b); k=.6; s.r=.66; }
    else if(t<17.5){
      d=det(vec2(vG.y,vG.x)*.42,9.);
      s.a=mix(vec3(.10,.07,.045),vec3(.42,.32,.22),d.b); k=.82;
      if(N.y>.72){
        float plank=vG.y*5., px=max(fwidth(plank),.001);
        float gap=abs(fract(plank+.5)-.5);
        float seam=1.-smoothstep(.013-px*.5,.027+px*.5,gap);
        float tint=fract(floor(plank)*.61803399);
        float clear=1.-smoothstep(.17,.82,px);
        s.a*=1.+clear*(.19*(tint-.5)-seam*.54);
        s.r=mix(.79,.55,d.b);
      }else s.a*=mix(.42,.92,smoothstep(.02,.87,P.y));
    }
    else if(t<18.5){
      // Distance to the actual lip and inside corner of this step. The leading
      // edge catches the sun, the sheltered corner collects dirt and moisture.
      d=det(p*.37,1.);
      float face=1.-step(.5,N.y), side=smoothstep(.76,1.,abs(vG.x));
      float lip=(1.-smoothstep(.008,.042,vG.y))*near;
      float corner=(1.-smoothstep(.0,.10,vG.z))*near;
      float wear=smoothstep(.28,.76,d.b*.68+mac.b*.32);
      s.a=mix(vec3(.21,.193,.165),vec3(.43,.406,.36),d.b);
      s.a*=1.+lip*(.15+.24*wear)-corner*.23-.12*face-.14*side;
      s.ao*=1.-corner*.23-side*.09;
      s.r=.86-.15*lip-.07*wear;
      k=.42;
    }
    else if(t<19.5){ d=det(P.xz*.36,0.); float r=length(vG.xy), W=max(fwidth(r),1e-3); s.a=mix(vec3(.05),vec3(.12),d.b); float m=aa(abs(r-9.)-.3,W); vec2 h=abs(vG.xy); m=max(m,step(h.x,3.)*step(h.y,4.)*max(step(2.1,h.x),step(h.y,.5))); s.a=mix(s.a,vec3(.75,.72,.62),m*.9); }
    else if(t>23.5){ /* waves over a whole square, as in the port of the two rivers */ d=det(p*.62,11.); float u=p.x*.30, v=p.y*.40, w=sin(u*1.1)*.9+sin(u*.53+1.)*.35, q=fract((v+w)*.5), W=max(fwidth((v+w)*.5),1e-3), bw=smoothstep(.5-W,.5+W,abs(q*2.-1.)); bw=mix(bw,.55,smoothstep(.25,.6,W)); s.a=mix(vec3(.05,.05,.055),vec3(.60,.58,.53),bw)*(.45+.65*d.b); k=.6; s.r=.62; }
    else if(t>22.5){ d=det(p*.5,5.); if(smoothstep(1.,.55,abs(vG.x)+(d.b-.5)*1.1)*(.35+det(p*.05,1.).b)<.42) discard; s.a=mix(vec3(.34,.29,.23),vec3(.62,.60,.55),d.b); s.r=.95; }
    else if(t>20.5){ d=det(p*.36,5.); vec3 e=det(p*.07,5.); s.a=mix(uTom[3]*.9,uTom[4]*1.03,d.b*.6+e.b*.4); if(t<21.5){ float tr=smoothstep(.55,.2,abs(abs(vG.x)-1.35)); s.a*=1.-.22*tr; s.a=mix(s.a,vec3(.10,.13,.04)*(.6+d.b),smoothstep(.5,.1,abs(vG.x))*.5*step(.4,e.b)); } s.r=.95; }
    else { d=det(p*.33,1.); vec2 q=vG.xy; float W=max(fwidth(q.x),1e-3); vec3 c=abs(q.x)<7.5&&abs(q.y)<14.?vec3(.09,.22,.30):vec3(.34,.14,.07); float m=max(aa(abs(abs(q.x)-7.4)-.05,W)*step(abs(q.y),13.9),aa(abs(abs(q.y)-13.9)-.05,W)*step(abs(q.x),7.4)); m=max(m,line(q.y,0.,.05)*step(abs(q.x),7.4)); m=max(m,aa(abs(length(q)-1.8)-.05,W)); s.a=mix(c*(.7+.5*d.b),vec3(.75),m*.9); k=.3; }
    s.a*=.78+.36*mac.b;
    if(vG.z<-.5&&N.y>.72){
      // Only the pavement abutting a kerb carries the -1 marker.
      float contact=(1.-smoothstep(.16,.38,vG.x))*near;
      s.a*=1.-contact*(.07+.17*mac.b);
      s.ao*=1.-.15*contact;
    }
    if(t>10.5&&t<17.5){
      float sat=max(vC.r,max(vC.g,vC.b))-min(vC.r,min(vC.g,vC.b));
      s.a=mix(s.a*vC.rgb,vC.rgb*(.79+.22*d.b),smoothstep(.55,.85,sat));
    }
    float resolved=1.-smoothstep(.008,.087,length(fwidth(p)));
    s.n=bump(N,T,B,d,k*near*mix(.29,.84,resolved));
    pud=smoothstep(.58,.77,mac.b)*.68;
  }
  float w=uAtm.z*max(N.y,0.);
  float p=pud*smoothstep(.21,.9,w);
  float paved=1.-step(20.5,t);
  if(t==14.||t==17.) paved=0.;
  s.a*=1.-w*(.36+.17*paved);
  s.r=mix(s.r,.275,w*.78);
  // Attenuate tiny light sources in ripples smaller than a pixel.
  float rainBlur=smoothstep(.013,.092,max(footprint.x,footprint.y));
  s.r=mix(s.r,.125+.085*rainBlur,p);
  s.n=normalize(mix(s.n,N,p*.96));
  if(p>.01&&w>.6&&rainBlur<1.){
    vec3 rp=textureLod(uDet,vec3(P.xz*1.3+uTime*vec2(.21,.13),13.),lod+.38).rgb;
    s.n=normalize(s.n+vec3(rp.r-.5,0.,rp.g-.5)*.048*p*(1.-rainBlur));
#if SHQ>0
    // Expanding rings stay anchored in the puddle. Their radius plus
    // jitter never reaches a cell boundary, so no neighbour loop is needed.
    vec2 cell=P.xz*1.78;
    float seed=h21(floor(cell));
    float phase=fract(seed+uTime*(1.84+.63*seed));
    vec2 delta=fract(cell)-.5-.26*(fract(seed*vec2(7.21,19.53))-.5);
    float radius=length(delta);
    float wave=(radius-.29*phase)/.054;
    float ring=wave*(1.-smoothstep(0.,1.,abs(wave)));
    float intensity=.18*ring*p*(1.-phase)*(1.-rainBlur)*smoothstep(.61,.91,w);
    s.n=normalize(s.n+vec3(delta.x,0.,delta.y)*intensity/max(.025,radius));
#endif
  }
  // Reuse the terrain's baked canopy on streets and walks, including the shadowless preset.
  if(t<5.5||(t>=10.&&t<=18.)){
    float canopy=textureLod(uBio,(P.xz-uMapS.xy)*uMapS.z,0.).a;
    s.ao*=1.-.40*canopy;
#if SHQ==0
    s.a*=1.-.37*canopy;
#endif
  }
  // The scene target is RGBA16F. Opaque pavement can store the strength of
  // the water film above 1 in alpha. No additional geometry pass or target.
  float film=0.;
#ifdef ENVMAP
  if(w>.1&&paved>0.){
    film=mix(.18+.14*d.b,.96,p)*smoothstep(.10,.88,w)*(1.-smoothstep(37.,82.,dist));
  }
#endif
  gl_FragColor=vec4(applyFog(shade(s,P),P),1.+film);
}`;

// ---- sea. The same wave sum runs on the CPU for buoyancy (see world/sea.ts)
export const WAVES = /* glsl */ `
#define NW 6
uniform vec4 uWv[NW]; uniform vec4 uWp[NW]; uniform highp sampler2D uDepth; uniform float uSeaAmp; // direction*k, omega, amplitude | phase
vec4 waves(vec2 p,float t,float m){ float h=0.; vec2 g=vec2(0.); for(int i=0;i<NW;i++){ vec4 w=uWv[i]; float a=dot(p,w.xy)-w.z*t+uWp[i].x, e=exp(sin(a)-1.); h+=w.w*(e-.4658); g+=w.w*e*cos(a)*w.xy; }
  // Local wind waves, with a bounded height on rough days. Their slope
  // comes from the same phases as the surface used for buoyancy.
  vec2 A=vec2(2.83,-.96), B=vec2(1.42,4.29);
  vec2 ang=vec2(dot(p,A),dot(p,B))-t*vec2(5.414,6.658);
  // Fade the capillary band before single pixels cover whole wave periods.
  float r=.025*m/(m+.14)*(1.-smoothstep(17.,61.,length(p-uCam.xz)));
  vec2 dh=cos(ang)*vec2(r,.52*r);
  return vec4(h*m+dot(sin(ang),vec2(r,.52*r)),g*m+A*dh.x+B*dh.y,m);
}
float seaDepth(vec2 p){
  vec2 uv=(p-uMapS.xy)*uMapS.z;
  float d=-texture(uDepth,uv).r;
  vec2 edge=abs(uv-0.5);
  return mix(d,32.,smoothstep(.5+3700.*uMapS.z,.5+4100.*uMapS.z,max(edge.x,edge.y)));
}
float seaMask(float d){
  float shoal=smoothstep(-.16,.62,d)*(1.-smoothstep(.62,3.6,d));
  return uSeaAmp*(.10+.90*smoothstep(1.,13.,d)+.21*shoal);
}
`;
export const WATER_VERT = /* glsl */ `
${PROJECT}
${COMMON}
uniform vec4 uMapS;
${WAVES}
varying vec3 vP;
varying vec4 vW;
void main(){
  if(position.y>0.){
    vP=position;
    vW=vec4(0.,0.,0.,-1.);
    gl_Position=worldClip(vP);
    return;
  }
  vec3 p=vec3(position.x+uCam.x,0.,position.z+uCam.z);
  float far=1.-smoothstep(250.,700.,length(position.xz));
  vW=waves(p.xz,uTime,seaMask(seaDepth(p.xz))*far);
  p.y=vW.x; vP=p;
  gl_Position=worldClip(p);
}`;
// Capture linear HDR and positive eye depth before drawing the water. The
// packed image is independent of the MSAA/depth attachments being written.
export const FUNDO_AGUA = /* glsl */ `
precision highp float;
varying vec2 vU;
uniform sampler2D tA;
uniform highp sampler2D tD;
uniform vec2 uNF;
void main(){
  float d=texture(tD,vU).r;
  float z=uNF.x*uNF.y/mix(uNF.y,uNF.x,d);
  gl_FragColor=vec4(texture(tA,vU).rgb,min(z,16000.));
}`;
export const WATER_FRAG = /* glsl */ `
precision highp float;
${COMMON}
${LIGHT}
uniform vec3 uTom[13]; uniform vec4 uEnc; uniform vec4 uMapS;
${WAVES}
varying vec3 vP; varying vec4 vW;
#ifndef PROBE
uniform highp sampler2D uFundoAgua;
uniform vec4 uRefr, uNadador, uBracadas[4];
uniform int uBoats;
uniform vec4 uHull[4],uWash[4];
// Darkness under a hull, scallops of water at the sides and the bow wave.
// All of them are evaluated on the displaced surface, never on a flat decal.
vec2 hullWater(vec2 q,float noise,float t){
  vec2 result=vec2(0.);
  for(int i=0;i<4;i++){
    if(i>=uBoats) break;
    vec4 h=uHull[i], w=uWash[i];
    vec2 d=q-h.xy;
    if(dot(d,d)>69.) continue;
    float side=abs(dot(d,w.xy)), along=dot(d,h.zw);
    float fade=1.-smoothstep(21.,42.,w.z);
    float edge=length(vec2(side,along*mix(.67,1.17,smoothstep(-.6,.7,along))))-1.;
    float contact=(1.-smoothstep(-.28,.61,edge))*smoothstep(-1.43,-.83,along);
    // As the bow rises out of the water, the two breaking waves start
    // farther aft. Keep the shading under the full length of the hull.
    float nose=max(along,0.);
    float wash=abs(edge+nose*(.04+.53*w.w)-.045-.072*sin(along*14.+t*3.)-.34*(noise-.5));
    float rim=(1.-smoothstep(.02,.22+.16*w.w,wash))*smoothstep(-1.1,-.66,along);
    float froth=rim*(.12+.76*w.w)*smoothstep(.34,.72,noise+.10*w.w);
    // Continue the wash under the stern into the first few metres of the
    // moving trail. A stationary boat only has a thin waterline.
    float stern=max(-along-.76,0.)/max(length(h.zw),.1);
    float outflow=side/(.81+stern*.24);
    float churn=smoothstep(.48,1.,-along)*(1.-smoothstep(.64,4.2,stern));
    froth+=w.w*churn*(1.-smoothstep(.28,1.27,outflow))*smoothstep(.22,.68,noise);
    result=max(result,vec2(contact,froth)*fade);
  }
  return result;
}
#endif
void main(){
  vec2 q=vP.xz;
  bool basin=vW.w<0.;
  float dist=length(uCam-vP), t=uTime, bed=seaDepth(q), depth=basin?1.38:max(bed+vP.y,0.);
  float nearWave=1.-smoothstep(12.,140.,dist), midWave=1.-smoothstep(70.,820.,dist);
#if SHQ==0 || defined(PROBE)
  vec4 w=vW;
#else
  vec4 w=basin?vW:waves(q,t,seaMask(bed)*midWave);
#endif
  vec3 V=normalize(uCam-vP);
  // Stretch the fine chop across the wind. Two rotations and relative speeds
  // stop the surface from reading as a single scrolling noise texture.
  vec2 wind=uWind.xy;
  vec2 uv=vec2(dot(q,wind),dot(q,vec2(-wind.y,wind.x)));
  float gust=.82+.23*uWind.w+.11*min(uWind.z,2.);
  vec4 a=texture(uDet,vec3(uv*vec2(.059,.039)-t*vec2(.028,.006),13.));
  vec4 b=texture(uDet,vec3(q.yx*vec2(.105,.146)-t*vec2(.022,-.024)+(a.rg-.5)*.018,13.));
  vec4 c=texture(uDet,vec3(uv*vec2(.49,.25)-t*vec2(.096,.014)+(b.gr-.5)*.023,13.));
  vec2 rip=(a.rg-.5)*.52*midWave+(b.gr-.5)*.42*midWave+(c.rg-.5)*.41*nearWave;
  rip*=gust*(.42+.53*min(uSeaAmp,1.3))*(.58+.42*smoothstep(0.,.42,depth));
#ifndef PROBE
  // Gravity ripples that are shorter than the buoyancy grid, running across
  // the wind and around the swimmer, with no change to the mean sea level.
  float swell=(.046+.064*min(uSeaAmp,1.45))*gust*(1.-smoothstep(6.,43.,dist));
  vec2 crossWind=vec2(-wind.y,wind.x);
  vec2 rippleUV=uv+sin(uv.yx*vec2(.93,.62)+vec2(-t*.94,t*.57))*.12+(a.rg-.5)*.98;
  vec2 small=texture(uDet,vec3(rippleUV*vec2(.23,.16)-t*vec2(.11,.03),13.)).rg-.5;
  vec3 wavePhase=vec3(dot(rippleUV,vec2(5.3,1.7)),dot(rippleUV,vec2(8.3,-3.7)),dot(rippleUV,vec2(4.8,8.6)));
  vec3 waves3=sin(wavePhase+vec3(13.*b.b,4.8*c.b,8.8*a.b)-t*vec3(7.38,9.43,9.83));
  vec2 fine=vec2(dot(waves3,vec3(.64,.46,.22)),dot(waves3,vec3(.23,-.21,.47)));
  rip+=swell*(wind*fine.x+crossWind*fine.y+small*1.5);
  if(basin) rip*=.47;
  float broken=0.;
  vec2 delta=q-uNadador.xy;
  if(uNadador.z>0. && dot(delta,delta)<9.){
    float d=length(delta);
    float rings=sin(d*15.-t*8.9+1.9*b.b)+.46*sin(d*23.-t*13.4+4.6*c.b);
    rip+=delta/max(d,.08)*rings*(.044+.034*uNadador.w)*uNadador.z*(1.-smoothstep(.29,2.6,d));
  }
  if(dist<26.){
    for(int i=0;i<4;i++){
      vec4 entry=uBracadas[i];
      float age=t-entry.z;
      if(age<0.||age>1.48||entry.w<.001) continue;
      vec2 dir=q-entry.xy;
      float d=length(dir), radius=d-.085-1.18*age;
      float push=(1.-smoothstep(.0,.32,abs(radius)))*(1.-smoothstep(.05,1.48,age))*entry.w;
      rip+=dir/max(.04,d)*sin(radius*29.+c.b)*.17*push;
      broken+=push*(1.-smoothstep(.06,.45,age))*smoothstep(.38,.7,c.b);
    }
  }
#endif
  if(uAtm.z>.55) rip+=(det(q*.9+t*vec2(.31,-.17),13.).rg-.5)*.42*nearWave;
  vec3 N=normalize(vec3(-w.y-rip.x,1.,-w.z-rip.y));
  float nv=clamp(dot(N,V),.02,1.);
  float F=(.021+.979*pow(max(1.-nv,0.),5.))*mix(.62,.96,midWave);
  vec3 R=reflect(-V,N); R.y=abs(R.y)+.006; R=normalize(R);
#ifdef ENVMAP
  vec3 sky=skyRef(R,.09);
  float shore=(1.-smoothstep(43.,163.,dist))*(1.-smoothstep(9.,16.,depth));
  if(shore>.01) sky=mix(sky,envCol(R,.14+.08*uAtm.z),.65*shore);
#else
  // Average the cloud layer as the wavelets become smaller than a pixel.
  vec3 sky=polished(vP,R,.09+.085*uAtm.z,.98-.36*nearWave);
#endif
  float sh=shadow(vP,vec3(0.,1.,0.));
  vec3 sun=uSunC*sh, amb=uAmbT;
  float en=0.;
  if(dot(uEnc.zw,uEnc.zw)>.1){
    float line=dot(q-uEnc.xy,uEnc.zw)+(det(q*.011,1.).b-.5)*46.+(det(q*.05+t*.01,5.).b-.5)*16.;
    en=smoothstep(-7.,7.,line);
  }
  vec3 deep=mix(uTom[7],uTom[10],en), shal=mix(uTom[8],uTom[11],en);
  float fresh=uTom[9].z, murk=clamp(uTom[9].x-1.,0.,1.);
  float clearSea=(1.-fresh)*(1.-murk);
  vec3 lit=amb*.88+sun*max(uSun.y,0.)*.62;
  float crest=basin?0.:smoothstep(.035,.96,vP.y/(uSeaAmp+.05));
  // Green light travels farther through clean, sunlit shallows. Let river
  // sediment and the two-colour confluences retain the palette of their city.
  if(basin){ murk=0.;clearSea=0.; }
  float clearWater=1.-.76*murk;
  float shoal=exp(-depth*mix(.20,.09,clearWater));
  vec3 lagoon=mix(shal,vec3(.247,.448,.205),clearWater*(.92-.44*fresh));
  lagoon=mix(lagoon,vec3(.117,.428,.349),clearSea*(.42+.44*(1.-shoal)));
  vec3 body=(basin?vec3(.021,.278,.36):mix(deep,lagoon,shoal))*lit;
  float through=pow(max(dot(uSun,-V),0.),3.)*crest;
  body+=shal*sun*(.10*crest+.57*through)*(.35+.65*clearSea);
  body*=1.+.21*(a.b-.5)*midWave;
  float resolved=0.;
#ifndef PROBE
  // The nearest opaque object along this pixel may be a swimmer even if
  // the water below is very deep. Use metres *behind* the surface, never
  // treat the sea-floor height as the thickness in front of an arm.
  resolved=uRefr.w*(1.-smoothstep(56.,104.,dist));
  if(resolved>.001){
    vec2 pixel=gl_FragCoord.xy*uRefr.xy;
    vec4 back=texture(uFundoAgua,pixel);
    float plane=max(-(viewMatrix*vec4(vP,1.)).z,.01);
    float rayScale=dist/plane;
    float gap=max(back.a-plane,0.)*rayScale;
    // Project the angular difference between Snell rays on the moving
    // surface and on its tangent plane. Never pull the sky, dry shore or
    // the above-water part of a person into that refracted sample.
    vec3 T=refract(-V,N,.7502);
    vec3 T0=refract(-V,vec3(0.,1.,0.),.7502);
    // The moving silhouette of a swimmer lies across two very different
    // depth samples (body and seabed). Project a continuous plane through
    // the swimmer so that both sides of a limb bend by the same amount.
    float lateral=dot(V.xz,V.xz);
    float perto=uNadador.z*(1.-smoothstep(1.45,2.78,length(delta)))
                *(1.-smoothstep(5.6,10.2,dist))*smoothstep(.15,.58,lateral);
    float mergulho=max(0.,dot(delta,V.xz)/max(.18,lateral));
    vec3 desvio=T-T0+(T0+V)*(.49*perto);
    vec3 bend=mat3(viewMatrix)*desvio;
    vec2 slope=(pixel-.5)*2./uRefr.z; slope.x*=uRefr.y/uRefr.x;
    vec2 shift=(bend.xy+bend.z*slope)*vec2(uRefr.x/uRefr.y,1.)*.5*uRefr.z;
    float alcance=mix(gap,mergulho,perto);
    float alvo=max(plane,.01)+perto*mergulho*.86;
    shift*=min(.49,min(1.9,.105+alcance*.94)/alvo)*smoothstep(0.,.078,alcance);
    // Fit the ray to the portion of the scene available in this frame.
    // A texture clamp would repeat the bottom scanline as long streaks.
    vec2 room=max(mix(pixel,1.-pixel,step(vec2(0.),shift))-uRefr.xy,vec2(0.));
    vec2 extent=abs(shift);
    vec2 safe=min(extent,room*.46);
    vec2 excess=extent-safe;
    shift=sign(shift)*(safe+excess*room*.36/(room*.36+excess+1e-5));
    vec4 displaced=texture(uFundoAgua,pixel+shift);
    float warp=smoothstep(.008,.05,displaced.a-plane)*(1.-smoothstep(40.,74.,displaced.a-plane));
    // Keep both sides of depth discontinuities intact. A large wave must
    // neither duplicate a hand on the sand nor cut a hole in a moving leg.
    warp*=1.-(1.-perto)*smoothstep(.27,.91,abs(back.a-displaced.a)*rayScale);
    float path=mix(gap,max(0.,displaced.a-plane)*rayScale,warp);
    path=clamp(path*(.79+.21*nv+.34*perto),0.,54.);
    vec3 sampleRGB=mix(back.rgb,displaced.rgb,warp);
    // Wavelength-dependent extinction and light scattered back to the eye.
    // Keep familiar sediment colours at estuaries and in the two-tone rivers.
    vec3 sigma=vec3(.52,.266,.371)*mix(1.,2.35,murk)*clamp(uTom[9].x,.68,1.32);
    sigma*=mix(vec3(1.),vec3(.91,.77,.66),clearSea);
    vec3 transmit=exp(-sigma*path);
    vec3 tint=mix(vec3(1.),vec3(.58,.84,.83),smoothstep(0.,.43,path));
    if(basin){
      tint=mix(vec3(1.),vec3(.31,.83,.99),smoothstep(0.,.78,path));
      transmit=exp(-vec3(.71,.23,.15)*path);
    }
    body=mix(body,sampleRGB*tint,transmit);
  }
#endif
  vec3 col=mix(body,sky,F);
  vec3 H=normalize(uSun+V);
  // Keep the broad reflection soft, with fine sun glitter on capillary waves.
  float nh=clamp(dot(N,H),0.,1.), al=mix(.052,.010,nearWave)+.024*uAtm.z;
  vec3 cap=normalize(N+vec3(c.r-.5,0.,c.g-.5)*.085*nearWave);
  float hc=clamp(dot(cap,H),0.,1.);
  float fh=.021+.979*pow(max(1.-dot(V,H),0.),5.);
  float lobe=ggx(hc,al)*.16+ggx(nh,.083)*.015;
  col+=sun*min(lobe*fh,14.)*max(uSun.y+.04,0.);
  if(uAtm.w>.01){
    vec3 l=texture(uLamp,(q+N.xz*14.-uMap.xy)*uMap.z).rgb;
    col+=l*l*uMap.w*uAtm.w*(.065+.45*F);
  }
  // Lines of surf advance towards the depth contours. The lip thins into
  // islands of foam, followed by a faint veil of receding water.
  float noise=det(q*.42-t*vec2(.04,.021),5.).b;
  float lace=.38*b.b+.36*noise+.26*c.b;
  float net=.36*a.a+.38*b.a+.26*c.a;
  float run=depth+.125*(a.b-.5)+.112*(b.b-.5)+.036*sin(t*1.9+q.y*.29);
  float lip=1.-smoothstep(.035,.155,run);
  float phase=run*7.3+t*1.54+(a.b-.5)*2.5+.48*sin(dot(q,vec2(.35,.24))-t*.34);
  float fold=.5+.5*sin(phase);
  float breaker=smoothstep(.44,.99,fold)*(1.-smoothstep(.21,1.57,depth));
  float swash=lip*smoothstep(.28,.61,lace+.16*net)+breaker*smoothstep(.40,.79,lace+.34*net);
  float foam=swash*clearSea*smoothstep(.03,.37,uSeaAmp)*mix(.44,1.,smoothstep(.54,1.3,uSeaAmp));
  foam+=crest*crest*smoothstep(.45,.76,lace+.23*net)*smoothstep(.42,1.24,uSeaAmp);
#ifndef PROBE
  foam+=broken*.73;
  if(!basin&&uBoats>0&&dist<52.){
    vec2 hull=hullWater(q,lace+.12*(net-.4),t);
    col*=1.-.51*hull.x;
    foam+=hull.y;
  }
#endif
  foam=clamp(foam*midWave,0.,1.);
  col=mix(col,vec3(.72,.83,.84)*(sun*max(uSun.y,.05)*.53+amb),foam*.91);
#if NPL>0
  for(int i=0;i<NPL;i++){ vec4 p=uPL[i]; if(p.w<=0.) continue; vec3 L=p.xyz-vP; float d2=dot(L,L),k=max(1.-d2/(p.w*p.w),0.); col+=uPLC[i]*k*k/(1.+d2)*(.06+pow(max(dot(N,normalize(normalize(L)+V)),0.),60.)*3.); }
#endif
  float trans=exp(-depth*mix(.31,.72,murk)*uTom[9].x/(.46+.54*nv));
  // Clamp source alpha even on floating point targets. Thin the swash out
  // over wet sand, with a footprint for shorelines seen nearly edge-on.
  float lipWidth=.068+min(fwidth(depth)*.65,.105);
  float opacity=(1.-trans*(1.-F)*(1.-foam)*(1.-resolved))*smoothstep(0.,lipWidth,depth);
#ifndef PROBE
  if(uDive.w>0.){
    // Snell's window. At shallow angles the surface reflects the water
    // below it instead of showing the air above.
    vec3 air=refract(-V,-N,1.333);
    float cone=smoothstep(.662,.745,-dot(V,N));
    vec3 above=skyCol(air)+uSunC*pow(max(dot(air,uSun),0.),155.)*1.8;
    col=mix(uDive.rgb*(.88+.65*a.b),above*vec3(.43,.82,.94),cone*.77);
    col+=foam*amb*.49;
    opacity=1.;
  }
#endif
  opacity=clamp(opacity,0.,1.);
  col=applyFog(col,vP);
#ifndef PROBE
  col*=opacity;
#endif
  gl_FragColor=vec4(col,opacity);
}`;

export const SKY_VERT = /* glsl */ `varying vec3 vD; uniform mat4 uIVP; void main(){ vec4 p=uIVP*vec4(position.xy,1.,1.); vec4 q=uIVP*vec4(position.xy,-1.,1.); vD=p.xyz/p.w-q.xyz/q.w; gl_Position=vec4(position.xy,1.,1.); }`;
export const SKY_FRAG = /* glsl */ `
precision highp float;
${COMMON}
uniform highp sampler2DArray uDet;
${CLOUDS}
uniform vec3 uMoon; varying vec3 vD;
float cloudDetail(vec2 p){ return texture(uDet,vec3(p,1.)).b; }
vec3 cloudSky(vec3 clear,vec3 d,float s){
  vec2 p=cloudUV(uCam,d);
  float body=cloudBody(p);
  // Light enters each bank from the sunward edge. Two heights produce
  // different parallax when the camera travels across the city.
  float detail=cloudDetail(p*2.41+.31), fine=cloudDetail(p*6.17+.77);
  float field=.64*body+.24*detail+.12*fine;
  float cover=cloudCover(field);
  float thick=smoothstep(.42,.81,field+.20*(uCloud.y-.55));
  vec2 toLight=uSun.xz*.022;
  float slope=body-cloudBody(p+toLight);
#if SHQ>0 && !defined(PROBE)
  float lobe=detail-cloudDetail(p*2.41+.31+toLight*.69);
  slope+=lobe*.48+(body-cloudBody(p+toLight*2.8))*.37;
  vec2 high=p*vec2(.47,1.76)+vec2(.73,.81)+uWind.xy*uTime*.00019;
  float veil=smoothstep(.53,.84,cloudDetail(high)*.75+fine*.25);
  clear=mix(clear,uAmbT+uSunC*.19,veil*.29*smoothstep(.05,.37,d.y));
#endif
  float edge=clamp(.72+slope*1.43-.75*thick,0.,1.);
  float silver=pow(max(s,0.),12.)*(1.-thick);
  vec3 shade=mix(uAmbS,uZen,.45)*vec3(.74,.85,1.)*mix(.91,.43,thick);
  vec3 sunlit=uAmbT*1.04+uSunC*.46+uGlow*(silver+.18)*(1.-uAtm.w);
  vec3 base=mix(shade,sunlit,edge)*uCloud.z;
  base+=uGlow*silver*(1.-.56*cover)+vec3(.8,.85,1.)*uCloud.w*(.4+field);
  float above=smoothstep(.009,.144,d.y);
  return mix(clear,base,cover*above*.965);
}
void main(){
  vec3 d=normalize(vD); vec3 c=skyCol(vec3(d.x,max(d.y,0.),d.z)); float s=dot(d,uSun);
  float nt=uAtm.w, up=smoothstep(-.02,.12,d.y);
#ifndef PROBE
  if(nt>.02&&d.y>0.){
    vec3 q=d*159., i=floor(q), f=fract(q)-.5;
    float seed=h21(i.xy+i.z*37.1);
    float st=step(.994,seed)*(1.-smoothstep(.06,.34,length(f)))*(.71+.23*sin(uTime*.81+seed*900.));
    c+=mix(vec3(.72,.85,1.),vec3(1.,.87,.76),h21(i.xy))*st*nt*.92*up*max(1.-uCloud.x,0.);
    float m=dot(d,uMoon);
    c+=vec3(.72,.84,1.)*(smoothstep(.99985,.99991,m)*2.2+pow(max(m,0.),900.)*.14+pow(max(m,0.),19.)*.032)*nt;
  }
  c+=uSunC*(smoothstep(.99985,.99995,s)*23.+pow(max(s,0.),360.)*.23)*(1.-smoothstep(.45,.85,uCloud.x))*(1.-nt);
#endif
#ifndef PROBE
  if(uDive.w>0.){ gl_FragColor=vec4(waterHaze(d),1.); return; }
#endif
  if(d.y>.005) c=cloudSky(c,d,s);
  c=mix(c,skyCol(normalize(vec3(d.x,.015,d.z))),1.-smoothstep(-.02,.045,d.y));
  c+=vec3(.7,.75,1.)*uCloud.w*.25;
  gl_FragColor=vec4(c,1.);
}`;

// ---- post-processing
export const FS_VERT = /* glsl */ `varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const DOWN_FRAG = /* glsl */ `precision highp float; varying vec2 vU; uniform sampler2D tA; uniform vec4 uP; // texel, threshold, first
vec3 g(vec2 o){ vec3 c=min(max(texture(tA,vU+o*uP.xy).rgb,0.),vec3(60.)); if(uP.w>.5){ float l=max(c.r,max(c.g,c.b)); c*=max(l-uP.z,0.)/max(l,1e-4); c/=1.+l*.06; } return c; }
void main(){ vec3 c=g(vec2(0.))*.125+(g(vec2(-2.,2.))+g(vec2(2.,2.))+g(vec2(-2.,-2.))+g(vec2(2.,-2.)))*.03125+(g(vec2(0.,2.))+g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.)))*.0625+(g(vec2(-1.,1.))+g(vec2(1.,1.))+g(vec2(-1.,-1.))+g(vec2(1.,-1.)))*.125; gl_FragColor=vec4(max(c,0.),1.); }`;
export const UP_FRAG = /* glsl */ `precision highp float; varying vec2 vU; uniform sampler2D tA,tB; uniform vec4 uP;
void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ float w=float((2-abs(i))*(2-abs(j)))/16.; c+=texture(tA,vU+vec2(float(i),float(j))*uP.xy).rgb*w; } gl_FragColor=vec4(texture(tB,vU).rgb+c*uP.z,1.); }`;
/** Ambient occlusion from the depth of the picture at half size: contact shadows in every corner. Writes occlusion and distance. */
export const AO_FRAG = /* glsl */ `precision highp float; varying vec2 vU; uniform highp sampler2D tD; uniform vec4 uP,uQ; // texel, half field of view (x, y) | near, far, radius, strength
float lz(vec2 u){ float d=textureLod(tD,u,0.).r; return uQ.x*uQ.y/(uQ.y-d*(uQ.y-uQ.x)); }
vec3 at(vec2 u){ float z=lz(u); return vec3((u*2.-1.)*uP.zw*z,-z); }
void main(){
  vec3 p=at(vU); float z=-p.z; if(z>85.){ gl_FragColor=vec4(1.,min(z,6e4),0.,1.); return; }
  vec2 e=uP.xy; vec3 r=at(vU+vec2(e.x,0.))-p, l=p-at(vU-vec2(e.x,0.)), t=at(vU+vec2(0.,e.y))-p, b=p-at(vU-vec2(0.,e.y)), n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
  float R=uQ.z, sr=clamp(R/(z*uP.w*2.),e.y*4.,.20), g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0.; vec2 as=vec2(uP.w/uP.z,1.)*sr;
  for(int i=0;i<NS;i++){ float a=(float(i)+.6)/float(NS), th=g+a*6.2832*3.; vec3 v=at(vU+vec2(cos(th),sin(th))*as*a*a)-p; float vv=dot(v,v), f=max(1.-vv/(R*R),0.); o+=f*f*max((dot(v,n)-.012-.0016*z)/sqrt(vv+.0004),0.); }
  gl_FragColor=vec4(mix(clamp(1.-o*uQ.w/float(NS),0.,1.),1.,smoothstep(45.,85.,z)),z,0.,1.);
}`;
export const AO_BLUR = /* glsl */ `precision highp float; varying vec2 vU; uniform sampler2D tA; uniform vec4 uP; // step
void main(){ vec2 c=texture(tA,vU).rg; float s=c.r*.30, w=.30; for(int i=-3;i<=3;i++){ if(i==0) continue; vec2 q=texture(tA,vU+uP.xy*float(i)).rg; float k=exp(-float(i*i)*.16)*.30*max(0.,1.-abs(q.g-c.g)/(.03+c.g*.035)); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`;
// Puddles and nearby water reuse the colour and depth drawn for ambient occlusion.
// A miss (including an object just outside the screen) leaves the probe intact.
const PUDDLES = /* glsl */ `
#ifdef PUDDLES
uniform vec3 uUp;
uniform mat4 uEye;
uniform highp sampler2DArray uDet;
vec3 pointAt(vec2 u,float z){ return vec3((u*2.-1.)*uTan*z,-z); }
vec2 screenPoint(vec3 v){ return .5-.5*v.xy/(v.z*uTan); }
vec3 wetReflection(vec2 u,vec3 base,float z,float alpha){
  bool sea=alpha<.85;
  float film=sea?smoothstep(.17,.92,1.-alpha):clamp(alpha-1.,0.,1.);
  if(film<.025||z>(sea?48.:82.)||uG.z>.01) return base;
  vec3 p=pointAt(u,z);
  vec3 n=uUp;
  if(sea){
    // The grid gets coarser with distance. Differentiating its depth would
    // expose each triangle in the reflection. Sample continuous ripples
    // in the same world coordinates and at the same speed as the surface.
    vec2 q=(uEye*vec4(p,1.)).xz;
    vec2 wave=textureLod(uDet,vec3(q.yx*vec2(.105,.146)-uTime*vec2(.022,-.024),13.),.65).gr-.5;
    vec2 fine=textureLod(uDet,vec3(q*.38+uTime*vec2(.06,.02),13.),1.1).rg-.5;
    vec2 tilt=wave*.30+fine*.155;
    tilt+=.024*sin(q*vec2(.76,1.11)+q.yx*.16+uTime*vec2(1.25,-1.44));
    n=normalize(uUp+vec3(tilt.x,0.,tilt.y)*mat3(uEye));
  }else{
    // Use the actual grade of the road. Reject the normal at a kerb or tyre.
    vec2 ux=u+vec2(2./uRes.x,0.), uy=u+vec2(0.,2./uRes.y);
    vec3 dx=pointAt(ux,sceneDepth(ux))-p, dy=pointAt(uy,sceneDepth(uy))-p;
    n=cross(dx,dy);
    n*=inversesqrt(max(dot(n,n),1.e-18));
    if(dot(n,uUp)<.938) n=uUp;
  }
  vec3 ray=normalize(p);
  float nv=clamp(dot(n,-ray),0.,1.);
  if(nv<.018) return base;
  vec3 r=reflect(ray,n);
  float stride=max(.108,z*.037);
  float a=0., b=stride;
  vec2 hit=vec2(0.);
  float gap=0.;
  bool found=false;
  for(int i=0;i<10;i++){
    vec3 v=p+r*b;
    if(v.z>-.25) break;
    vec2 uv=screenPoint(v);
    if(any(greaterThan(abs(uv-.5),vec2(.5)))) break;
    float d=sceneDepth(uv);
    if(-v.z>d && d>min(z,-v.z)-.065){
      hit=uv; gap=-v.z-d;
      found=true;
      break;
    }
    a=b;
    b=b*1.57+stride;
    if(sea&&b>31.) break;
  }
  if(!found) return base;
  // Bisect the first crossing and reject the silhouettes of objects that
  // hide the true reflection. A smooth fade suppresses disocclusion seams.
  for(int j=0;j<4;j++){
    float m=(a+b)*.5;
    vec3 v=p+r*m;
    vec2 uv=screenPoint(v);
    float d=sceneDepth(uv);
    if(-v.z>d && d>min(z,-v.z)-.065){ b=m; hit=uv; gap=-v.z-d; }
    else a=m;
  }
  vec2 edge=min(hit,1.-hit);
  float fade=smoothstep(.0,.054,min(edge.x,edge.y))*(1.-smoothstep(.31,1.6,gap));
  if(sea) fade*=smoothstep(.03,.33,b)*(1.-smoothstep(12.,30.,b))*(1.-smoothstep(26.,48.,z));
  else fade*=smoothstep(.12,.76,b)*(1.-smoothstep(29.,72.,b));
  float fresnel=.137+.60*pow(max(1.-nv,0.),4.);
  float spread=sea?1.55+.14*b:mix(4.1,1.4,film);
  vec2 tap=vec2(.32,1.)*spread/uRes;
  vec4 centre=textureLod(tA,hit,0.);
  if(sea) fade*=smoothstep(.28,.95,centre.a)*(1.-smoothstep(.05,.63,gap));
  if(fade<.002) return base;
  vec3 echo=.50*centre.rgb
           +.25*textureLod(tA,hit+tap,0.).rgb
           +.25*textureLod(tA,hit-tap,0.).rgb;
  if(sea) return mix(base,min(echo,vec3(3.1)),fade*fresnel*film*.88);
  return mix(base,base*.37+min(echo,vec3(4.)),fade*fresnel*film);
}
#endif
`;

export const FINAL_FRAG = /* glsl */ `precision highp float; varying vec2 vU; uniform sampler2D tA,tB; uniform vec4 uE; uniform vec4 uG; uniform vec3 uTint; uniform float uTime; uniform vec2 uRes;
#ifdef AO
uniform highp sampler2D tD; uniform sampler2D tO; uniform vec2 uNF,uTan;
uniform vec3 uDisc,uScatter;
vec3 sunHaze(vec2 u,float z){
  if(uDisc.z<=.001||uG.z>.01) return vec3(0.);
  vec2 toward=uDisc.xy-u;
  float angle=length(toward*2.*uTan);
  if(angle>.49) return vec3(0.);
  // Atmospheric scattering around the solar disc. Sample only the visible
  // sky between this point and the sun so leaves and roofs can cut the light.
  float span=smoothstep(1.,18.,z);
  float seed=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float light=0.;
  for(int i=0;i<9;i++){
    float t=(float(i)+.21+.57*seed)/9.;
    float depth=textureLod(tD,u+t*toward*(.58+.42*span),0.).r;
    light+=smoothstep(.99986,.99999,depth);
  }
  float glare=1./(1.+52.*angle*angle);
  float air=(.46+.54*span)*(.017+.069*glare)*(1.-smoothstep(.19,.49,angle));
  return uScatter*(uDisc.z*air*light/9.);
}
float sceneDepth(vec2 u){
  float d=textureLod(tD,u,0.).r;
  return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));
}
${PUDDLES}
float occ(vec2 u,float z){
  if(z>85.) return 1.;
  ivec2 m=textureSize(tO,0);
  vec2 q=u*vec2(m)-.5, i=floor(q), f=q-i;
  float s=0.,w=0.;
  for(int k=0;k<4;k++){
    vec2 o=vec2(float(k&1),float(k>>1)), b=mix(1.-f,f,o);
    vec2 t=texelFetch(tO,clamp(ivec2(i+o),ivec2(0),m-1),0).rg;
    float g=(b.x*b.y+.004)/(.02+abs(t.g-z)/z*6.);
    s+=t.r*g; w+=g;
  }
  return s/w;
}
#endif
 // exposure, bloom, vignette, saturation | contrast, grain, underwater, desaturate
vec3 tm(vec3 x){ // filmic curve with gentle hue preservation
  mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), Bm=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=A*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(Bm*x,0.,1.); }
// Detect steps in a bounded brightness range: a specular highlight should not
// drag the outline of a coat into the sky. The input is still linear HDR.
float edgeLuma(vec3 c){
  float v=max(0.,dot(c,vec3(.25,.65,.10))*uE.x);
  return sqrt(v/(v+.34));
}
float edgeAt(vec2 uv){return edgeLuma(textureLod(tA,uv,0.).rgb);}
vec3 resolveEdges(vec2 u,vec3 c){
  vec2 dx=vec2(1./uRes.x,0.),dy=vec2(0.,1./uRes.y);
  vec3 north=texture(tA,u+dy).rgb,south=texture(tA,u-dy).rgb;
  vec3 east=texture(tA,u+dx).rgb,west=texture(tA,u-dx).rgb;
  float m=edgeLuma(c),n=edgeLuma(north),s=edgeLuma(south),e=edgeLuma(east),w=edgeLuma(west);
  float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w)));
  float edge=smoothstep(.72,1.45,(hi-lo)/max(.048,.125*hi));
  vec3 base=c;
#ifdef SHARP
  // Keep the cloth weave and face detail, without adding a rim at silhouettes.
  vec3 k=c-(north+south+east+west)*.25;
  base=max(c+clamp(k*.35,-.06*(c+.02),.06*(c+.02))*(1.-edge),0.);
#endif
#ifndef EDGE_AA
  return base;
#else
  if(edge<=.001)return base;
  float ne=edgeAt(u+dy+dx),nw=edgeAt(u+dy-dx),se=edgeAt(u-dy+dx),sw=edgeAt(u-dy-dx);
  float acrossY=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e);
  float acrossX=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s);
  bool horizontal=acrossY>acrossX;
  vec2 normal=horizontal?dy:dx,tangent=horizontal?dx:dy;
  float a=horizontal?n:e,b=horizontal?s:w;
  if(abs(m-b)>abs(m-a)){normal=-normal;a=b;}
  float mid=.5*(m+a),threshold=max(.012,abs(m-a)*.26);
  // Follow the edge to the nearest end of a stair. Only blend toward the
  // other side when the end actually turns that way, preserving straight seams.
  vec2 start=u+normal*.5;
  float pos=1.,neg=1.,pa=edgeAt(start+tangent)-mid,na=edgeAt(start-tangent)-mid;
  for(int i=0;i<2;i++){
    float jump=i==0?1.5:2.5;
    if(abs(pa)<threshold){pos+=jump;pa=edgeAt(start+tangent*pos)-mid;}
    if(abs(na)<threshold){neg+=jump;na=edgeAt(start-tangent*neg)-mid;}
  }
  if(abs(pa)<threshold)pos+=3.;
  if(abs(na)<threshold)neg+=3.;
  float turn=pos<neg?pa:na;
  float span=(turn*(m-mid)<0.)?.5-min(pos,neg)/(pos+neg):0.;
  float mean=(2.*(n+s+w+e)+ne+nw+se+sw)/12.;
  float coverage=smoothstep(.18,.76,abs(mean-m)/max(.001,hi-lo));
  float offset=max(span,.39*coverage);
  vec3 other=max(textureLod(tA,u+normal*offset,0.).rgb,0.);
  return mix(base,other,edge);
#endif
}
void main(){
  vec2 u=vU;
  if(uG.z>0.) u+=vec2(sin(u.y*22.+uTime*2.),cos(u.x*19.+uTime*1.7))*.004*uG.z;
  vec4 scene=texture(tA,u);
  vec3 c=max(scene.rgb,0.);
#if defined(SHARP) || defined(EDGE_AA)
  c=resolveEdges(u,c);
#endif
#ifdef AO
  float z=sceneDepth(u);
#ifdef PUDDLES
  c=wetReflection(u,c,z,scene.a);
#endif
  float brightness=dot(c,vec3(.3,.5,.2))*uE.x;
  c*=mix(occ(u,z),1.,smoothstep(.55,2.6,brightness)*.72);
  c+=sunHaze(u,z);
#endif
  c+=texture(tB,u).rgb*uE.y;
  vec2 q=vU-.5; q.x*=uRes.x/uRes.y;
  c*=1.-uE.z*smoothstep(.25,1.05,length(q));
  c=mix(c,c*vec3(.83,.96,1.),uG.z);
  c*=uE.x*uTint;
  float sceneY=dot(c,vec3(.2126,.7152,.0722));
  // Soft shoulder before the film curve. Bright plaster, clouds and
  // white paint retain their colour, while lamps still reach peak white.
  c*=1.-.19*smoothstep(.65,3.8,sceneY)+.19*smoothstep(4.,14.,sceneY);
  c=mix(c*.85,tm(c),smoothstep(0.,.184,sceneY));
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uE.w*(1.-uG.w)); c=max(c,0.); c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*c*(3.-2.*c),(uG.x-1.)*3.5);
  // Stable interleaved dither keeps sky gradients clean in motion.
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  c+=(noise-.5)*uG.y*.48; gl_FragColor=vec4(c,1.); }`;

// ---- sprites (smoke, sparks, splashes), ribbons (tyre marks) and signs
export const SPR_VERT = /* glsl */ `
${PROJECT}
${COMMON}
uniform vec4 uMapS;
${WAVES}
varying float vClearance;
attribute vec4 iP; attribute vec4 iC; attribute vec4 iD; varying vec2 vU; varying vec4 vC; varying vec3 vP; flat varying float vT;
void main(){ vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 p=position.xy; float c=cos(iD.x), s=sin(iD.x); if(iD.z>0.){ vec3 v=vec3(iD.y,iD.z-2.,iD.w); vec3 f=normalize(uCam-iP.xyz); vec3 a=normalize(v+1e-4), b=normalize(cross(f,a)); /* this way round the strip looks at the camera: the other way it was culled, and no spark was ever seen */ vP=iP.xyz+a*p.x*length(v)+b*p.y*iP.w; } else { p=mat2(c,s,-s,c)*p; vP=iP.xyz+(r*p.x+u*p.y)*iP.w; } vU=position.xy; vC=iC; if(iD.z<=0.) vC.a*=smoothstep(iP.w*.2,iP.w*1.1+.25,distance(iP.xyz,uCam)); vT=iD.z>0.?-1.:iD.w;
  // Only sea spray samples the surface. Interpolate the four signed heights
  // before fading in the fragment shader so oblique views have no cut edge.
  vClearance=1.;
  if(iD.z<0.){
    float h=waves(vP.xz,uTime,seaMask(seaDepth(vP.xz))).x;
    vClearance=(vP.y-h)/(.12+.22*iP.w);
  }
  gl_Position=worldClip(vP); }`;
export const SPR_FRAG = /* glsl */ `
precision highp float;
${COMMON}
varying float vClearance;
uniform highp sampler2DArray uDet; uniform sampler2D uLamp; uniform vec4 uMap; uniform float uAdd; varying vec2 vU; varying vec4 vC; varying vec3 vP; flat varying float vT;
void main(){ float r=length(vU); if(r>1.) discard; float n=vT<0.?.5:texture(uDet,vec3(vU*.23+vT*.37,5.)).b*.6+texture(uDet,vec3(vU*.55+vT*.71,1.)).b*.5;
  if(uAdd>.5){ float f=1.-clamp(fogAmt(vP),0.,1.); if(vT<0.){ float a=pow(max(1.-r,0.),1.6); gl_FragColor=vec4(vC.rgb*vC.a*a*(1.+2.*smoothstep(.5,0.,r))*f,0.); return; }
    float a=smoothstep(1.,.1,r+(n-.5)*1.25), k=smoothstep(.35,1.,a*(.55+n*.9)); vec3 c=vC.rgb*mix(vec3(.55,.3,.22),vec3(1.,1.15,1.6),k)*(.35+1.9*k*k)*a*vC.a; gl_FragColor=vec4(c*f,a*vC.a*.5); return; }
  float a=(1.-smoothstep(.25,1.,r+(n-.5)*.7))*vC.a*smoothstep(.015,1.,vClearance); float l=.62+.38*vU.y;
  // Spray scatters more skylight than the heavier dust.
  vec3 am=uAmbT*.9+uAmbS*.5;
  float spray=step(.86,vC.b)*step(.025,vC.b-vC.r);
  am=mix(am,vec3(dot(am,vec3(.3,.5,.2))),.69*uAtm.w*(1.-spray));
  vec4 lm=texture(uLamp,(vP.xz-uMap.xy)*uMap.z);
  am+=lm.rgb*lm.rgb*uMap.w*uAtm.w*mix(vec3(.33,.36,.43),vec3(.14,.18,.26),spray)
     *(1.-smoothstep(3.,11.,vP.y-lm.a*255.))*luz(vP.xz);
  vec3 c=toLin(vC.rgb)*(am+uSunC*.42*l);
  // drops of water (and not smoke) open the light at 42 degrees round the point opposite the sun: a rainbow, where a real one would stand
  if(vC.b>.95){ float q=(degrees(acos(clamp(-dot(normalize(vP-uCam),uSun),-1.,1.)))-39.4)/3.8; if(q>0.&&q<1.) c+=max(vec3(0.),1.-abs(vec3(q)-vec3(.80,.52,.24))*vec3(4.2,3.6,3.8))*uSunC*.62*(1.-uAtm.w)*smoothstep(0.,40.,distance(vP,uCam)); }
  gl_FragColor=vec4(applyFog(c,vP)*a,a); }`;
export const SIGN_VERT = /* glsl */ `
${PROJECT}
${COMMON}
varying vec3 vP,vN; varying vec2 vU; attribute float aE; varying float vE; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vN=mat3(modelMatrix)*normal; vU=uv; vE=aE; gl_Position=worldClip(vP); }`;
export const SIGN_FRAG = /* glsl */ `
precision highp float;
${COMMON}
${LIGHT}
uniform sampler2D uAtlas; varying vec3 vP,vN; varying vec2 vU; varying float vE;
void main(){ vec4 t=texture(uAtlas,vU); if(t.a<.4) discard; Surf s; s.a=toLin(min(t.rgb/max(t.a,.5),1.)); s.n=normalize(vN); s.r=.45; s.m=0.; s.ao=1.; s.cc=0.; s.trans=0.; s.e=s.a*vE*1.7*mix(uAtm.w,uInA.g*1.4,inside(vP))*luz(vP.xz); gl_FragColor=vec4(applyFog(shade(s,vP),vP),1.); }`;


/** Advertising: printed paper with its own lamps (vE below 2) or a screen of small lights (2 and above), whose dots show from close by. */
export const TELA_FRAG = /* glsl */ `
precision highp float;
${COMMON}
${LIGHT}
uniform sampler2D uAtlas; varying vec3 vP,vN; varying vec2 vU; varying float vE;
void main(){ float l=luz(vP.xz); Surf s; s.n=normalize(vN); s.m=0.; s.ao=1.; s.cc=0.; s.trans=0.;
  if(vE<1.9){ vec3 c=toLin(texture(uAtlas,vU).rgb); s.a=c*.9; s.r=.6; s.e=c*vE*1.5*uAtm.w*l; }
  else { vec2 t=vec2(textureSize(uAtlas,0)), q=vU*t, w=fwidth(q); float m=smoothstep(.5,.16,max(w.x,w.y)), d=smoothstep(.47,.24,length(fract(q)-.5))*2.5; vec3 c=toLin(mix(texture(uAtlas,vU).rgb,textureLod(uAtlas,(floor(q)+.5)/t,0.).rgb,m)); s.a=vec3(.018); s.r=.55; s.e=c*(vE-2.)*mix(1.,d,m)*mix(1.7,.9,uAtm.w)*l; }
  gl_FragColor=vec4(applyFog(shade(s,vP),vP),1.); }`;

/** The roots are fixed in world space. A gust travels downwind across many
 * tufts, with a faster flutter that is different for each blade. */
export const GRASS_VERT = /* glsl */ `
${PROJECT}
${COMMON}
${GRASS_WIND}
attribute vec4 iRoot; // ground xyz and tuft height
uniform vec4 uGr;
uniform vec3 uTom[13];
varying vec3 vP,vN;
varying vec4 vC;
void main(){
  vec2 q=iRoot.xz;
  float fade=1.-smoothstep(uGr.x,uGr.y,distance(uCam,iRoot.xyz));
  if(fade<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float seed=h21(q), a=seed*6.2831853, c=cos(a), s=sin(a);
  mat2 rot=mat2(c,s,-s,c);
  float phase=dot(q,uWind.xy);
  float gust=.5+.5*grassGust(q);
  float ripple=sin(phase*1.76-uTime*3.7+seed*.72);
  float flutter=sin(uTime*5.6+a+uv.x*9.7);
  float strength=uWind.z*(.76+.24*uWind.w);
  float sway=min(.72,strength*(.16+.24*gust+.11*ripple+.046*flutter));
  vec2 bend=uWind.xy*sway+vec2(-uWind.y,uWind.x)*(.045*strength*(ripple+flutter));
  float t=uv.y, scale=iRoot.w*fade;
  vec2 off=rot*position.xz+bend*(t*t);
  float y=position.y*(1.-.54*dot(bend,bend)*t);
  vP=iRoot.xyz+vec3(off.x,y,off.y)*scale-vec3(0.,.029,0.);
  vN=normalize(vec3(off.x,1.,off.y));
  float dry=.5+.5*sin(q.x*.17+q.y*.12+sin(q.y*.37));
  float variation=fract(uv.x*3.7+seed);
  vec3 green=mix(uTom[0],uTom[1],.28+.57*variation)*vec3(.84,1.,.94);
  vec3 tint=mix(green,uTom[2],(.25*dry*dry+.13*variation)*(.28+.72*t));
  vC=vec4(tint*mix(.44,1.34,t),.38+.62*t);
  gl_Position=worldClip(vP);
}`;
export const GRASS_FRAG = /* glsl */ `
precision highp float;
${COMMON}
${LIGHT}
varying vec3 vP,vN;
varying vec4 vC;
void main(){
  if(inside(vP)>.5) discard;
  Surf s;
  s.a=vC.rgb*(1.-uAtm.z*.25); s.n=normalize(vN); s.r=.9-.24*uAtm.z;
  s.m=0.; s.ao=clamp(vC.a,0.,1.); s.e=vec3(0.); s.cc=0.; s.trans=.26;
  gl_FragColor=vec4(applyFog(shade(s,vP),vP),1.);
}`;

/** Halos of street lamps and vehicle lights: additive, never smaller than a pixel so that the city glows from afar. */
export const HALO_VERT = /* glsl */ `
${COMMON}
attribute vec4 iP; attribute vec4 iC; uniform vec4 uHalo; varying vec2 vU; varying vec3 vC; // pixel size at 1 m, gain, night only
void main(){ vec4 v=viewMatrix*vec4(iP.xyz,1.); float d=length(iP.xyz-uCam), r=max(iP.w,d*uHalo.x*1.7), k=pow(max(min(iP.w/r,1.),0.),1.35); v.xyz-=normalize(v.xyz)*min(uHalo.w,d*.2); v.xy+=position.xy*r; vU=position.xy; vC=iC.rgb*iC.a*k*uHalo.y*mix(1.,uAtm.w,uHalo.z)*(1.-clamp(fogAmt(iP.xyz)*.8,0.,1.)); gl_Position=projectionMatrix*v; if(vC.r+vC.g+vC.b<.004) gl_Position=vec4(2.,2.,2.,1.); }`;
export const HALO_FRAG = /* glsl */ `
precision highp float;
varying vec2 vU;
varying vec3 vC;
void main(){
  // Preserve the integrated light of a distant lamp without turning
  // nearby fixtures into opaque discs. The softer lobe is the haze.
  float r2=dot(vU,vU);
  float footprint=dot(fwidth(vU),fwidth(vU))*.12;
  float width=.010+footprint;
  float core=.031/width*exp2(-r2/width);
  float haze=.32/(1.+r2*31.);
  gl_FragColor=vec4(vC*(core+haze)*(1.-smoothstep(.38,1.,r2)),0.);
}`;

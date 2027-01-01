// node tools/acessos.ts [city ids...] regenerates approaches in local metres.
// node tools/acessos.ts --check [city ids...] audits the saved geometry.
// Run after tools/eixos.ts. The original street grid stays unchanged.
import { readFileSync, writeFileSync } from 'node:fs';
import { Buckets, obbHit, type Obb } from '../src/core/math.ts';
import { abreCidade, DESTINOS } from '../src/world/cidades/index.ts';
import { CIDADE, X0, Z0, SIZE } from '../src/world/map.ts';
import { RoadNet } from '../src/world/roads.ts';
import { Terrain } from '../src/world/terrain.ts';
import { Layout } from '../src/world/layout.ts';
import { Ground } from '../src/world/ground.ts';
import { PREFABS } from '../src/world/prefabs.ts';
import { horizonte } from '../src/world/horizonte.ts';
import { TRECHO, vizinhas } from '../src/world/rodovias.ts';
import { naRodovia } from '../src/world/leito.ts';
import { regiao } from '../src/world/mundo.ts';

type P = [number, number, number]; // local x, y, z
type Acesso = { p:P[]; metros:number; limpar?:number[] };
type Rampa = { x:number; y:number; z:number; a:number; edge:number; custo:number };
type Obstaculo = { box:Obb; topo:number; rua?:number; planta?:number };
type Tri = { ax:number; az:number; bx:number; bz:number; cx:number; cz:number;
  y:number; dx:number; dz:number; sinal:number };
const arquivo = new URL('../src/world/acessos.json',import.meta.url);
const { abs, max, min, hypot, sin, cos, atan2, PI } = Math;
const volta=(a:number)=>atan2(sin(a),cos(a));
const mm=(t:number)=>Math.round(t*1000)/1000;
const dist=(a:P,b:P)=>hypot(a[0]-b[0],a[2]-b[2]);
const tamanho=(p:P[])=>p.slice(1).reduce((m,b,i)=>m+hypot(dist(p[i],b),b[1]-p[i][1]),0);
const altura=45, largura=5, reta=180;
// Two inland regions have plateaus in all directions up to the outermost
// ring. Move the centre of the town out of their way, not the highways.
const distanciaTrevo=(id:string)=>['pequinopolis','cuiabrasa'].includes(id)?8400:7000;

/** Interpolate the triangles of the real distant collider. They get wider
 * near the horizon and may differ considerably from a fresh noise sample. */
function terreno(ter:Terrain) {
  const malha=horizonte(ter), tris=new Buckets<Tri>(140);
  if(malha){
    const {pos:p,idx}=malha;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      const ax=p[a],az=p[a+2],bx=p[b],bz=p[b+2],cx=p[c],cz=p[c+2],y=p[a+1];
      const u=bx-ax,v=bz-az,w=cx-ax,q=cz-az,det=u*q-w*v;
      if(abs(det)<1e-5)continue;
      const dx=((p[b+1]-y)*q-(p[c+1]-y)*v)/det;
      const dz=(u*(p[c+1]-y)-w*(p[b+1]-y))/det;
      tris.addBox(min(ax,bx,cx),min(az,bz,cz),max(ax,bx,cx),max(az,bz,cz),
        {ax,az,bx,bz,cx,cz,y,dx,dz,sinal:Math.sign(det)});
    }
  }
  return (x:number,z:number)=>{
    const borda=max(X0-x,Z0-z,x-X0-SIZE,z-Z0-SIZE);
    let h=borda<=0?ter.y(x,z):0;
    if(malha&&borda>=-15)for(const t of tris.at(x,z)){
      const {ax,az,bx,bz,cx,cz,sinal}=t;
      if(((bx-ax)*(z-az)-(bz-az)*(x-ax))*sinal<-.00001||
         ((cx-bx)*(z-bz)-(cz-bz)*(x-bx))*sinal<-.00001||
         ((ax-cx)*(z-cz)-(az-cz)*(x-cx))*sinal<-.00001)continue;
      h=max(h,t.y+t.dx*(x-ax)+t.dz*(z-az));
    }
    return h;
  };
}

/** Clearance for the full deck, including the guardrails. Preserve the
 * runway and the final approach. Candangópolis also needs a height limit. */
function obstaculos(lay:Layout) {
  const grade=new Buckets<Obstaculo>(28);
  const incluir=(box:Obb,topo:number,rua?:number,planta?:number)=>{
    const [x,z,w,d]=box,r=hypot(w,d)+14;
    grade.addBox(x-r,z-r,x+r,z+r,{box,topo,rua,planta});
  };
  for(const [i,q] of [...lay.inst,...lay.plants].entries()){
    const planta=i>=lay.inst.length?i-lay.inst.length:undefined;
    const m=PREFABS[q.n];
    incluir([q.x,q.z,m.w*q.s*.5,m.d*q.s*.5,q.r],q.y+m.h*q.s,undefined,planta);
    for(const [x,y,z,w,h,d,a] of m.col??[]){
      const c=cos(q.r),s=sin(q.r);
      incluir([q.x+q.s*(x*c+z*s),q.z+q.s*(z*c-x*s),w*q.s,d*q.s,q.r+(a??0)],q.y+(y+h)*q.s,undefined,planta);
    }
  }
  for(const q of lay.bases)incluir([q.x,q.z,q.hx,q.hz,q.r],q.y+q.hy);
  for(const q of lay.parked)incluir([q.x,q.z,1.4,3.5,q.r],q.y+3.8);
  for(const q of Object.values(lay.spots))if(q)incluir([q.x,q.z,4,4,0],q.y+6);
  for(const e of lay.net.edges)for(let i=1;i<e.p.length;i++){
    const [x,z]=e.p[i-1],[u,v]=e.p[i];
    incluir([(x+u)/2,(z+v)/2,e.hw+max(...e.walk)+2,hypot(u-x,v-z)/2,atan2(u-x,v-z)],
      max(e.y[i],e.y[i-1])+(e.bridge?45:6.5),e.id);
  }
  for(const q of lay.elevados)for(let i=1;i<q.p.length;i++){
    const [x,z]=q.p[i-1],[u,v]=q.p[i];
    incluir([(x+u)/2,(z+v)/2,14,hypot(u-x,v-z)/2,atan2(u-x,v-z)],max(q.y[i],q.y[i-1])+8);
  }
  const t=CIDADE.pista;
  const final=CIDADE.id==='candangopolis'?510:800;
  if(t)incluir([(t.x1+t.x0)/2,t.z,(t.x1-t.x0)/2+final,t.w/2+36,0],Infinity);
  return grade;
}

/** Candidate T junctions only on the open shoulder. Use a level stretch
 * so both edges of the new 10 m deck meet the old asphalt flush. */
function bocas(net:RoadNet,lay:Layout) {
  const r:Rampa[]=[], antiga=lay.spots.estrada;
  for(const e of net.edges){
    if(e.bridge||!['rod','est'].includes(e.cls))continue;
    for(const lado of [0,1]){
      if(e.walk[lado])continue;
      const h=e.id*2+lado;
      for(let m=net.trimStart(h)+17;m<e.len-net.trimEnd(h)-17;m+=5){
        const [x,z,y]=net.at(h,m,e.hw-1.45);
        const [dx,dz]=net.dir(h,m);
        const delta=max(...[-6,-3,3,6].map(s=>abs(net.at(h,m+s)[2]-y)));
        if(delta>.052)continue;
        const custo=(e.cls==='rod'?0:350)+hypot(antiga.x-x,antiga.z-z)*.31+
          delta*7800-.21*hypot(x,z-50);
        r.push({x,z,y:y+.021,a:atan2(dx,-dz),edge:e.id,custo});
      }
    }
  }
  return r;
}

/** The city lies on the open side of the highway fan. Check not just
 * tangent bearings but the first bends, on the actual metric alignment. */
function orientacoes(id:string,chao:Chao,ampliar=false){
  const o=regiao(id).saida,raio=distanciaTrevo(id);
  const opcoes=Array.from({length:144},(_,i)=>({a:i*PI/72,d:Infinity,angulo:PI}));
  for(const t of vizinhas(id))for(let m=100;m<17000;m+=100){
    const pt=naRodovia(t.via,t.volta?TRECHO-m:m),x=pt.x-o.x,z=pt.z-o.z;
    for(const q of opcoes){
      if(m===100)q.angulo=min(q.angulo,abs(volta(q.a-atan2(-z,-x))));
      q.d=min(q.d,hypot(x+raio*cos(q.a),z+raio*sin(q.a)));
    }
  }
  const limite=min(5700,max(2850,max(...opcoes.map(q=>q.d))*(ampliar ? .45 : .9)));
  const livres=opcoes.filter(q=>q.d>=limite&&q.angulo>.33);
  // Even a road well outside the city can meet a mountain of its distant
  // mesh. Check the deck width of each incoming highway in the local frame.
  if(CIDADE.longe){
    for(const t of vizinhas(id))for(let m=0;m<16000;m+=20){
      const q=naRodovia(t.via,t.volta?TRECHO-m:m);
      for(let i=livres.length-1;i>=0;i--){
        const a=livres[i].a,x=raio*cos(a)+q.x-o.x,z=50+raio*sin(a)+q.z-o.z;
        if(abs(x)>5500||abs(z)>5500)continue;
        for(const w of [-14,0,14])if(chao(x+w*cos(q.yaw),z+w*sin(q.yaw))>q.y-3.5){
          livres.splice(i,1);break;
        }
      }
    }
  }
  return livres
    .map(q=>({...q,custo:(raio-q.d)*.21+max(0,1.4-q.angulo)*410}));
}

/** A straight apron, then a tangent quadratic bend and a long gentle S
 * leading into a straight, level approach to the interchange. */
function tracado(r:Rampa,a:number,alcance:number,raio:number) {
  const dx=cos(r.a), dz=sin(r.a),t=alcance;
  const x=r.x+(t+30)*dx,z=r.z+(t+30)*dz;
  const X=raio*cos(a),Z=50+raio*sin(a);
  const d=hypot(X-x,Z-z), u=(X-x)/d, v=(Z-z)/d;
  // The harbour or the runway can put the entrance over 1 km off-axis.
  // Keep a full carriageway between neighbouring arms of a busy junction.
  const o=regiao(CIDADE.id).saida, ang=atan2(v,u);
  let esquerda=-PI,direita=PI;
  for(const t of vizinhas(CIDADE.id)){
    const q=naRodovia(t.via,t.volta?TRECHO-100:100);
    const giro=volta(atan2(o.z-q.z,o.x-q.x)-ang);
    if(giro<0)esquerda=max(esquerda,giro);
    else direita=min(direita,giro);
  }
  const centralizar=min(-esquerda,direita)<.38;
  const novo=ang+(esquerda+direita)/2;
  const U=centralizar?cos(novo):u,V=centralizar?sin(novo):v;
  const p:P[]=[];
  for(let s=0;s<30;s+=5)p.push([r.x+dx*s,0,r.z+dz*s]);
  const n=Math.ceil(2*t/5);
  for(let j=0;j<n;j++){
    const f=j/n,b=(1-f)**2*t,c=f*f*t;
    p.push([x-b*dx+c*u,0,z-b*dz+c*v]);
  }
  const N=Math.ceil((d-t-reta)/17);
  for(let j=0;j<N;j++){
    const f=j/N,s=t+(d-t-reta)*f,desvio=sin(PI*f)**2*sin(2*PI*f)*175;
    const f2=max(0,1-(d-s-reta)/2600),ajuste=(s-d)*f2*f2*(3-2*f2);
    p.push([x+u*s-v*desvio+ajuste*(U-u),0,z+v*s+u*desvio+ajuste*(V-v)]);
  }
  for(let s=reta;s>=0;s-=15)p.push([X-U*s,0,Z-V*s]);
  return p;
}

const subida=(s:number)=>s<16?s*s/32:s-8;
const menor=(a:number,b:number)=>min(a,b)-max(0,5-abs(a-b))**2/20;
type Chao=ReturnType<typeof terreno>;
type Grade=ReturnType<typeof obstaculos>;
const limite=.088;
function naAproximacao(p:P[]) {
  const pista=CIDADE.pista;
  return pista&&p.some(([x,y,z])=>abs(z-pista.z)<pista.w/2+36&&
    y+5>pista.y+max(pista.x0-x,x-pista.x1)*.052);
}
/** Check a corridor, not just the centre line. Given the two fixed end
 * heights, every obstacle imposes a lower bound on the maximum grade. */
function perfil(p:P[],r:Rampa,grade:Grade,chao:Chao) {
  const s=[0];
  for(let i=1;i<p.length;i++)s.push(s[i-1]+dist(p[i],p[i-1]));
  const fim=p.length<=8?9000:s.at(-1)!-reta;
  const plantas=new Map<number,[number,number]>();
  let g=.032,h=max(r.y,altura)+5;
  for(let i=0;i<p.length-1;i++){
    const [x,,z]=p[i],[bx,,bz]=p[i+1],dx=bx-x,dz=bz-z,d=s[i+1]-s[i];
    const cx=x+dx/2,cz=z+dz/2;
    const box:Obb=[cx,cz,largura+.7,d/2+.3,atan2(dx,dz)];
    for(const q of grade.at(cx,cz)){
      if(q.rua===r.edge&&s[i]<20||!obbHit(box,q.box))continue;
      if(q.planta!==undefined){
        const antiga=plantas.get(q.planta);
        plantas.set(q.planta,[min(i,antiga?.[0]??i),max(q.topo,antiga?.[1]??0)]);
        continue;
      }
      const topo=q.topo+1.25;
      g=max(g,(topo-r.y)/max(.01,subida(s[i])),(topo-altura)/max(.01,subida(fim-s[i+1])));
      h=max(h,topo+4);
      if(g>limite)return;
    }
    const n=Math.ceil(d/(s[i]<90?1.2:s[i]<1800?3:5));
    for(let j=0;j<n;j++){
      const m=s[i]+d*j/n;
      let y=0;
      for(let w=-5;w<=5;w+=2.5)y=max(y,chao(x+dx*j/n-w*dz/d,z+dz*j/n+w*dx/d));
      y+=min(2.2,.0006*max(0,m-8)**2);
      if(m<8&&y>r.y+limite*subida(m)+.018)return;
      if(m>=8)g=max(g,(y-r.y)/subida(m),(y-altura)/max(.01,subida(max(0,fim-m))));
      h=max(h,y+4);
      if(g>limite)return;
    }
  }
  g=min(limite,g+.006);
  for(let i=0;i<p.length;i++){
    p[i][1]=menor(h,menor(r.y+g*subida(s[i]),altura+g*subida(max(0,fim-s[i]))));
    // Follow the EPIA below the western glide path before climbing onto
    // the plateau. Leave room for vehicles and the rail on the deck.
    if(CIDADE.id==='candangopolis')p[i][1]=menor(p[i][1],28+.046*subida(max(0,s[i]-475)));
  }
  if(naAproximacao(p))return;
  const limpar=[...plantas].filter(([, [i,h]])=>h+1>min(p[i][1],p[i+1][1])).map(([id])=>id).sort((a,b)=>a-b);
  return {p,g,h,plantas:limpar.length,limpar};
}

function gerar(id:string,net:RoadNet,ter:Terrain,lay:Layout,ampliar=false):Acesso {
  const grade=obstaculos(lay),chao=terreno(ter);
  const opcoes=orientacoes(id,chao,ampliar);
  const candidatos:{r:Rampa;a:number;custo:number}[]=[];
  for(const r of bocas(net,lay)){
    const ponta:P[]=[];
    for(let s=0;s<=30;s+=5)ponta.push([r.x+cos(r.a)*s,0,r.z+sin(r.a)*s]);
    const livre=perfil(ponta,r,grade,chao);
    if(!livre)continue;
    for(const o of opcoes){
      const ang=abs(volta(r.a-o.a));
      if(ang>1.88)continue;
      const custo=r.custo+o.custo+ang*310+livre.plantas*135;
      candidatos.push({r,a:o.a,custo});
    }
  }
  candidatos.sort((a,b)=>a.custo-b.custo);
  let melhor:{p:P[];g:number;h:number;plantas:number;limpar:number[];custo:number;r:Rampa;a:number}|undefined;
  let validos=0;
  for(const {r,a,custo} of candidatos){
    if(melhor&&(custo>=melhor.custo||validos>=120))break;
    if(!conectado(net,r,lay))continue;
    for(const t of [300,180,510]){
      const p=tracado(r,a,t,distanciaTrevo(id));
      const q=perfil(p,r,grade,chao);
      if(!q)continue;
      validos++;
      const v=custo+q.plantas*37+max(0,q.g-.04)*3500+max(0,q.h-50)*3+abs(t-300)*.2;
      if(!melhor||v<melhor.custo)melhor={...q,r,a,custo:v};
      if(!q.plantas&&q.g<.05)break;
    }
  }
  // Where the runway occupies the widest gap, try the next free sector.
  if(!melhor&&!ampliar)return gerar(id,net,ter,lay,true);
  if(!melhor)throw Error(id+' - nenhuma saída entre '+candidatos.length+' combinações');
  const {p,g,h,plantas,r,a,limpar}=melhor;
  for(const t of p)for(let i=0;i<3;i++)t[i]=mm(t[i]);
  const metros=mm(tamanho(p));
  console.log(id,net.edges[r.edge].name,p[0],mm(a*180/PI),metros,mm(g*100)+'%',mm(h),'plantas',plantas);
  return {p,metros,...(plantas?{limpar}:{})};
}

const ligacoes=new WeakMap<Rampa,boolean>();
function conectado(net:RoadNet,r:Rampa,lay:Layout) {
  const salvo=ligacoes.get(r);
  if(salvo!==undefined)return salvo;
  const ida=net.nearestLane(r.x,r.z,[sin(r.a),-cos(r.a)])?.lane;
  const volta=net.nearestLane(r.x,r.z,[-sin(r.a),cos(r.a)])?.lane;
  const ok=ida!==undefined&&volta!==undefined&&
    [lay.spots.rodoviaria,lay.spots.embarque,{x:0,z:0}].every(q=>{
      const l=net.nearestLane(q.x,q.z)!.lane;
      return net.route(l,ida).at(-1)===ida&&net.route(volta,l).at(-1)===l;
    });
  ligacoes.set(r,ok);return ok;
}

/** Walk both edges of the saved strip against the terrain, distant mesh,
 * street furniture, planted trunks and solid components of structures. */
function conferir(id:string,via:Acesso,net:RoadNet,ter:Terrain,lay:Layout) {
  const {p,metros}=via;
  const r=bocas(net,lay).find(r=>hypot(r.x-p[0][0],r.z-p[0][2])<.002);
  if(!r||!conectado(net,r,lay))throw Error(id+' - acesso urbano interrompido');
  if(naAproximacao(p))throw Error(id+' - acesso na aproximação do aeroporto');
  const fim=p.at(-1)!;
  if(abs(hypot(fim[0],fim[2]-50)-distanciaTrevo(id))>.002||fim[1]!==altura||
     abs(tamanho(p)-metros)>.001)throw Error(id+' - trevo ou distância inválida');
  const tirar=new Set(via.limpar);
  if([...tirar].some(i=>!lay.plants[i]))throw Error(id+' - vegetação desatualizada');
  lay.plants=lay.plants.filter((_,i)=>!tirar.has(i));
  const grade=obstaculos(lay),chao=terreno(ter);
  for(const [x,y,z,w,h,d,a] of new Ground(net,ter,lay).boxes){
    const m=hypot(w,d)+14;
    grade.addBox(x-m,z-m,x+m,z+m,{box:[x,z,w,d,a],topo:y+h});
  }
  let g=0,retorno=0,obstaculo=-Infinity,desnivel=-Infinity,encosta=-Infinity;
  const hub=regiao(id).saida;
  for(const t of vizinhas(id)){
    for(let m=0;m<16000;m+=20){
      const q=naRodovia(t.via,t.volta?TRECHO-m:m);
      for(const w of [-12,0,12]){
        const x=fim[0]+q.x-hub.x+cos(q.yaw)*w,z=fim[2]+q.z-hub.z+sin(q.yaw)*w;
        encosta=max(encosta,chao(x,z)-q.y);
      }
    }
  }
  for(let i=0;i<p.length-1;i++){
    const [x,y,z]=p[i],[bx,by,bz]=p[i+1],dx=bx-x,dz=bz-z,d=dist(p[i],p[i+1]);
    if(!(d>0&&d<=20))throw Error(id+' - amostragem inválida');
    const cx=x+dx/2,cz=z+dz/2;
    const box:Obb=[cx,cz,largura+.1,d/2+.05,atan2(dx,dz)];
    for(const q of grade.at(cx,cz)){
      if(q.rua===r.edge&&i<4||!obbHit(box,q.box))continue;
      obstaculo=max(obstaculo,q.topo-min(y,by));
    }
    g=max(g,abs(by-y)/d);
    const n=Math.ceil(d*2);
    for(let j=0;j<n;j++)for(let w=-5;w<=5;w+=1){
      const h=chao(x+dx*j/n-w*dz/d,z+dz*j/n+w*dx/d)-(y+(by-y)*j/n);
      if(i<3)desnivel=max(desnivel,h);
      else retorno=max(retorno,h);
    }
  }
  console.log(id,'inclinação',mm(g*100),'desnível',mm(desnivel),'terreno',mm(retorno),
    'obstáculos',Number.isFinite(obstaculo)?mm(obstaculo):'livre','rodovias',mm(encosta));
  if(g>.089||desnivel>.06||retorno>.01||obstaculo>0||encosta>0)
    throw Error(id+' - conflito no acesso');
}

const conferirTudo=process.argv.includes('--check');
const somente=process.argv.slice(2).filter(q=>q!=='--check');
for(const id of somente)if(!DESTINOS.some(d=>d.id===id))throw Error('Cidade desconhecida '+id);
const acessos:Record<string,Acesso>=conferirTudo||somente.length?JSON.parse(readFileSync(arquivo,'utf8')):{};
let falha=false;
for(const {id} of DESTINOS){
  if(somente.length&&!somente.includes(id))continue;
  await abreCidade(id);
  const net=new RoadNet(), ter=new Terrain(net), lay=new Layout(net,ter);
  try{
    if(conferirTudo)conferir(id,acessos[id],net,ter,lay);
    else acessos[id]=gerar(id,net,ter,lay);
  }
  catch(e){falha=true;console.error(String(e));}
}
if(falha)process.exitCode=1;
else {
  if(!conferirTudo)writeFileSync(arquivo,JSON.stringify(acessos)+'\n');
  console.log(Object.keys(acessos).length,'acessos no mapa,',mm(Object.values(acessos).reduce((m,r)=>m+r.metros,0)),'m');
}

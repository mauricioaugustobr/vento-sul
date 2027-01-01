import { noMundo, porto, REGIOES, type Ponto } from './mundo.ts';

const dist = (a:Ponto,b:Ponto) => Math.hypot(b.x-a.x,b.z-a.z);
const margem = 200;
// Static chart in world metres. The rendered terrain extends 4.1 km
// beyond the local square, except at São Telmo, which has no outer mesh.
const costas = REGIOES.map(r=>{
  const id=r.cidade.id, c=r.centro;
  const raio=r.local.tamanho/2+(id==='saotelmo'?0:4100)+margem;
  const quinas=[-1,1].flatMap(a=>[-1,1].map(b=>({
    x:c.x+a*(raio+250), z:c.z+b*(raio+250),
  })));
  // Leave the berth straight, then follow the surveyed deep-water channel.
  // Two harbours have islands immediately south of the docks.
  const cais=porto(id);
  const curva=cais&&{x:cais.x,z:cais.z+46};
  const boca=curva&&(id==='saotelmo'?noMundo(id,{x:5528.947,z:5547.747}):
    id==='santaladeira'?noMundo(id,{x:4804.513,z:6072.311}):{x:curva.x,z:curva.z+7000});
  return {id,c,raio,quinas,canal:cais&&curva&&boca?{cais,curva,boca}:undefined};
});
type Costa=typeof costas[number];
const borda=(p:Ponto,q:Costa)=>Math.max(Math.abs(p.x-q.c.x),Math.abs(p.z-q.c.z))-q.raio;

// First rectangular land exclusion along a segment (slab intersection).
function obstaculo(a:Ponto,b:Ponto) {
  let primeiro:Costa|undefined, minimo=1;
  for(const q of costas){
    let t0=0,t1=1;
    for(const k of ['x','z'] as const){
      const x=q.c[k]-a[k],v=b[k]-a[k];
      if(!v){if(Math.abs(x)>=q.raio)t1=-1;continue;}
      const u=x/v,r=q.raio/Math.abs(v);
      t0=Math.max(t0,u-r); t1=Math.min(t1,u+r);
    }
    if(t0<t1&&t0<minimo){primeiro=q;minimo=t0;}
  }
  return primeiro;
}

// A visible leg is final. When it is blocked, try the corners of the
// first obstruction in order of estimated total distance. The regions
// are far enough apart that consecutive corners of a box are visible.
function largo(a:Ponto,b:Ponto):Ponto[]{
  type Passo={p:Ponto; custo:number; estimativa:number; anterior?:Passo};
  const fila:Passo[]=[{p:a,custo:0,estimativa:dist(a,b)}];
  const fechado=new Set<Ponto>();
  while(fila.length){
    fila.sort((u,v)=>v.estimativa-u.estimativa);
    const atual=fila.pop()!;
    if(fechado.has(atual.p))continue;
    fechado.add(atual.p);
    const q=obstaculo(atual.p,b);
    if(!q){
      const fim=[b];
      for(let i=atual;i.anterior;i=i.anterior)fim.unshift(i.p);
      return fim;
    }
    for(const p of q.quinas){
      if(fechado.has(p)||obstaculo(atual.p,p))continue;
      const custo=atual.custo+dist(atual.p,p);
      fila.push({p,custo,estimativa:custo+dist(p,b),anterior:atual});
    }
  }
  return [];
}

/** Global GPS waypoints, excluding the vessel position and ending at the berth. */
export function rotaMar(p:Ponto,id:string):Ponto[]{
  const destino=costas.find(q=>q.id===id)?.canal;
  if(!destino)return [];
  const {cais,curva,boca}=destino;
  const rota:Ponto[]=[];
  const por=(q:Ponto)=>{
    if(dist(rota.at(-1)??p,q)>1e-5)rota.push({...q});
  };
  let inicio=p;
  for(const q of costas){
    const canal=q.canal;
    if(canal){
      const a=canal.curva,b=canal.boca;
      const dx=(b.x-a.x)/7000,dz=(b.z-a.z)/7000;
      const m=(p.x-a.x)*dx+(p.z-a.z)*dz;
      const lado=Math.abs((p.x-a.x)*dz-(p.z-a.z)*dx);
      const noCais=dist(p,canal.cais)<80&&p.z<a.z-8;
      const noCanal=noCais||(m>=-15&&m<=7000&&lado<100);
      if(noCanal&&q.id===id){
        if(!noCais&&dist(p,a)>10)por(a);
        por(cais);
        return rota;
      }
      if(noCanal&&m<6950){
        if(noCais)por(a);
        por(b);
        inicio=b;
        break;
      }
    }
    // A boat off course inside the coastal buffer must first clear it
    // on its own side, even when approaching the port from behind.
    if(borda(p,q)<0){
      const x=p.x-q.c.x,z=p.z-q.c.z;
      inicio=Math.abs(x)>Math.abs(z)?
        {x:q.c.x+Math.sign(x)*(q.raio+200),z:p.z}:
        {x:p.x,z:q.c.z+(Math.sign(z)||1)*(q.raio+200)};
      por(inicio);
      break;
    }
  }
  if(dist(inicio,boca)>60)for(const v of largo(inicio,boca))por(v);
  por(curva);por(cais);
  return rota;
}

// Spatial index shared by the driver's GPS, the minimap and the toll booths.
// All distances here are world metres, never distances inside a menu or a timer.
import { clamp } from '../core/math.ts';
import { acesso, REGIOES, type Ponto } from './mundo.ts';
import { marcas, naRodovia } from './leito.ts';
import { RODOVIAS, TRECHO, type Rodovia } from './rodovias.ts';

export type Pista = { via:Rodovia; m:number; lado:number; d:number; y:number };
export type Rampa = { id:string; i:number; t:number; d:number; y:number; m:number };
const key = (x:number,z:number)=>x*1e5+z;
const quadrantes=new Map<number, {via:Rodovia;m:number}[]>();
const tamanho=2000;
for(const via of RODOVIAS) {
  const pts=marcas(via);
  for(let m=0;m<TRECHO;m+=1000){
    const i=m/500, k=key(Math.floor(pts[i]/tamanho),Math.floor(pts[i+1]/tamanho));
    if(!quadrantes.has(k))quadrantes.set(k,[]);
    quadrantes.get(k)!.push({via,m});
  }
}
export function proximas(p:Ponto, raio:number) {
  const lista=new Map<Rodovia,{de:number;ate:number}>();
  const r=raio+1002;
  for(let i=Math.floor((p.x-r)/tamanho);i<=Math.floor((p.x+r)/tamanho);i++)
    for(let j=Math.floor((p.z-r)/tamanho);j<=Math.floor((p.z+r)/tamanho);j++)
      for(const {via,m} of quadrantes.get(key(i,j))??[]){
        const pts=marcas(via);
        if((pts[m/500]-p.x)**2+(pts[m/500+1]-p.z)**2>r*r)continue;
        const q=lista.get(via);
        if(!q)lista.set(via,{de:m,ate:m+1000});
        else {q.de=Math.min(q.de,m);q.ate=Math.max(q.ate,m+1000);}
      }
  return lista;
}
function proj(p:Ponto, a:Ponto, b:Ponto){
  const dx=b.x-a.x,dz=b.z-a.z;
  return clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
}
export function naPista(p:Ponto, raio=22):Pista|undefined{
  let melhor:Pista|undefined,limite=raio*raio;
  // Refine only the closest interval. At 100 m the maximum deviation from
  // a chord is well below the width of a motorway lane.
  for(const [via,{de,ate}] of proximas(p,raio)){
    let min=Infinity,inicio=0,a=naRodovia(via,de);
    for(let m=de;m<ate;m+=100){
      const b=naRodovia(via,m+100),t=proj(p,a,b);
      const d=(p.x-a.x-(b.x-a.x)*t)**2+(p.z-a.z-(b.z-a.z)*t)**2;
      if(d<min){min=d;inicio=m;}
      a=b;
    }
    if(min>(raio+6)**2)continue;
    a=naRodovia(via,inicio);
    for(let m=inicio;m<inicio+100;m+=10){
      const b=naRodovia(via,m+10),t=proj(p,a,b);
      const x=p.x-a.x-(b.x-a.x)*t,z=p.z-a.z-(b.z-a.z)*t,d=x*x+z*z;
      if(d<limite){
        const q=naRodovia(via,m+t*10);
        limite=d;
        melhor={via,m:m+t*10,lado:x*Math.cos(q.yaw)+z*Math.sin(q.yaw),d:Math.sqrt(d),y:q.y};
      }
      a=b;
    }
  }
  return melhor;
}
const medidas = new Map<string,number[]>();
export function comprimentos(id:string) {
  let l=medidas.get(id);
  if(l)return l;
  const ps=acesso(id);
  l=[0];
  for(let i=1;i<ps.length;i++){
    const a=ps[i-1],b=ps[i];
    l.push(l[i-1]+Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y));
  }
  medidas.set(id,l);
  return l;
}
export function naRampa(p:Ponto,raio=12):Rampa|undefined{
  let melhor:Rampa|undefined,limite=raio*raio;
  for(const r of REGIOES){
    if(Math.abs(r.centro.x-p.x)>13000||Math.abs(r.centro.z-p.z)>13000)continue;
    const id=r.cidade.id,ps=r.acesso;
    for(let i=0;i<ps.length-1;i++){
      const a=ps[i],b=ps[i+1];
      if(Math.abs(p.x-a.x)>raio+45||Math.abs(p.z-a.z)>raio+45)continue;
      const t=proj(p,a,b);
      const d=(p.x-a.x-(b.x-a.x)*t)**2+(p.z-a.z-(b.z-a.z)*t)**2;
      if(d<limite){
        const l=comprimentos(id);
        limite=d;
        melhor={id,i,t,d:Math.sqrt(d),y:a.y+(b.y-a.y)*t,m:l[i]+(l[i+1]-l[i])*t};
      }
    }
  }
  return melhor;
}

export function pontoAcesso(id:string,m:number,lado=0){
  const ps=acesso(id),l=comprimentos(id);
  let i=0,j=ps.length-1;
  while(j-i>1){const meio=(i+j)>>1;if(l[meio]<m)i=meio;else j=meio;}
  const t=clamp((m-l[i])/(l[j]-l[i]||1),0,1),a=ps[i],b=ps[j];
  const yaw=Math.atan2(b.z-a.z,b.x-a.x);
  return {x:a.x+(b.x-a.x)*t-lado*Math.sin(yaw),z:a.z+(b.z-a.z)*t+lado*Math.cos(yaw),y:a.y+(b.y-a.y)*t};
}

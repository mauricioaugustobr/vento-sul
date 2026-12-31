// Metric road centre lines. Integrate a unit tangent (not an offset sine
// on top of the requested length). A bend still counts as exactly 100 km.
// The renderer and the driving model interpolate the very same points.
import { clamp, lerp, smooth, TAU } from '../core/math.ts';
import { localNaRota, TRECHO, type Caminho, type Rodovia } from './rodovias.ts';

export type Chao = {
  x:number; y:number; z:number; yaw:number; slope:number;
};
const PASSO=10, N=TRECHO/PASSO, CAMPOS=5;
const curvas=new Map<number,Float64Array>();
/** Towns and tolls are straight, level approaches. */
function fora(m:number) {
  return smooth(460,1780,Math.min(m,TRECHO-m,Math.abs(m-25000),Math.abs(m-75000)));
}
export function bioma(uf:string): 'mata'|'sertao'|'cerrado'|'serra'|'litoral' {
  if('AC AP AM PA RO'.split(' ').includes(uf))return 'mata';
  if('CE PI PB RN PE'.split(' ').includes(uf))return 'sertao';
  if('RS SC PR MG SP'.split(' ').includes(uf))return 'serra';
  if('RR TO MS MT GO DF MA'.split(' ').includes(uf))return 'cerrado';
  return 'litoral';
}
function tabela(v:Rodovia){
  const key=v.semente, gravado=curvas.get(key);
  if(gravado)return gravado;
  const dados=new Float64Array((N+1)*CAMPOS);
  const angulo=(m:number)=>fora(m)*(
    .22*Math.sin(TAU*m/(6191+key%2453)+key)+
    .102*Math.sin(TAU*m/(2440+key%533)+key*.75)+
    .037*Math.cos(TAU*m/(1142+key%422)+key*.38));
  const montanha=bioma(v.a.uf)==='serra'||bioma(v.b.uf)==='serra';
  const h=(m:number)=>fora(m)*(montanha?1.29:.88)*(
    10*Math.sin(TAU*m/(7311+key%873)+key)+
    4.7*Math.cos(TAU*m/(3504+key%791)+key*.14)+
    1.1*Math.sin(TAU*m/(996+key%780)+key*.32));
  for(let k=1;k<=N;k++){
    const p=k*CAMPOS, j=p-CAMPOS, m=k*PASSO;
    const y=h(m), dy=y-dados[j+1], a=angulo(m-PASSO/2);
    const plano=Math.sqrt(PASSO*PASSO-dy*dy);
    dados[p]=dados[j]+Math.sin(a)*plano;
    dados[p+1]=y;
    dados[p+2]=dados[j+2]-Math.cos(a)*plano;
    dados[p+3]=angulo(m);
    dados[p+4]=(h(m+1)-h(m-1))*.5;
  }
  // Retain only the most recently travelled links, even when every route
  // has been explored on a phone with a small memory budget.
  if(curvas.size>=12)curvas.delete(curvas.keys().next().value!);
  curvas.set(key,dados);
  return dados;
}

export class Leito {
  readonly caminho:Caminho;
  readonly registros: { dados:Float64Array; inicioX:number; inicioZ:number; volta:boolean }[];
  constructor(rota:Caminho) {
    if(!rota.metros)throw new RangeError('Trecho vazio');
    this.caminho=rota;
    let x=0,z=0;
    this.registros=rota.trechos.map(t=>{
      const dados=tabela(t.via), dx=dados[N*CAMPOS], dz=dados[N*CAMPOS+2];
      const r={dados,inicioX:t.volta?x+dx:x,inicioZ:t.volta?z+dz:z,volta:t.volta};
      x+=dx;z+=dz;
      return r;
    });
  }
  ponto(m:number,lateral=0):Chao {
    const total=this.caminho.metros, s=clamp(m,0,total), i=Math.min(Math.floor(s/TRECHO),this.registros.length-1);
    const {dados,inicioX,inicioZ,volta}=this.registros[i];
    const k=volta?-1:1;
    const u=(volta?TRECHO-(s-i*TRECHO):s-i*TRECHO)/PASSO, a=Math.min(N-1,Math.floor(u)), t=u-a;
    const p=a*CAMPOS, fim=p+CAMPOS;
    const x=inicioX+k*lerp(dados[p],dados[fim],t);
    const z=inicioZ+k*lerp(dados[p+2],dados[fim+2],t);
    const yaw=lerp(dados[p+3],dados[fim+3],t);
    return {x:x+lateral*Math.cos(yaw),z:z+lateral*Math.sin(yaw)-(m-s),y:lerp(dados[p+1],dados[fim+1],t),
      yaw,slope:k*lerp(dados[p+4],dados[fim+4],t)};
  }
  curva(m:number) {
    return (this.ponto(m+9).yaw-this.ponto(m-9).yaw)/18;
  }
  paisagem(m:number){
    const {t,marco}=localNaRota(this.caminho,m);
    const uf=marco<TRECHO/2?t.via.a.uf:t.via.b.uf;
    return {uf,marca:marco,bioma:bioma(uf),semente:t.via.semente};
  }
}


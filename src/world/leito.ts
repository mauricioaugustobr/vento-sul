// Metric road centre lines. Integrate a unit tangent (not an offset sine
// on top of the requested length). A bend still counts as exactly 100 km.
// The renderer and the driving model interpolate the very same points.
import { clamp, lerp } from '../core/math.ts';
import { localNaRota, TRECHO, type Caminho, type Rodovia } from './rodovias.ts';

import { CAMPOS, N, PASSO, perfil, bioma } from './eixo.ts';
import { regiao } from './mundo.ts';
import eixos from './eixos.json' with { type: 'json' };
export { bioma };

export type Chao = {
  x:number; y:number; z:number; yaw:number; slope:number;
};
const curvas = new Map<number,Float64Array>();
const ajustes: Record<string, {amplitude:number; giro:number; km:number[]}> = eixos;

export function marcas(v:Rodovia):readonly number[] {
  return ajustes[v.numero].km;
}

function tabela(v:Rodovia){
  const key=v.semente, gravado=curvas.get(key);
  if (gravado) return gravado;
  const dados=perfil(v,ajustes[v.numero].amplitude);
  if(curvas.size>=12)curvas.delete(curvas.keys().next().value!);
  curvas.set(key,dados);
  return dados;
}

/** Fixed world position of a milestone, measured from the official start. */
export function naRodovia(v:Rodovia, marco:number, lateral=0):Chao {
  const dados=tabela(v), giro=ajustes[v.numero].giro;
  const u=clamp(marco,0,TRECHO)/PASSO, a=Math.min(N-1,Math.floor(u)), t=u-a;
  const i=a*CAMPOS, j=i+CAMPOS;
  const valor=(f:number)=>lerp(dados[i+f],dados[j+f],t);
  const x=valor(0), z=valor(2), yaw=valor(3)+giro;
  const c=Math.cos(giro), s=Math.sin(giro), o=regiao(v.a.id).saida;
  return { x:o.x+c*x-s*z+lateral*Math.cos(yaw), y:valor(1),
    z:o.z+s*x+c*z+lateral*Math.sin(yaw), yaw, slope:valor(4) };
}

export function posicaoNaRota(rota:Caminho, metros:number, lateral=0):Chao {
  const {t,marco}=localNaRota(rota,clamp(metros,0,rota.metros));
  const q=naRodovia(t.via,marco,t.volta?-lateral:lateral);
  if(t.volta) {q.yaw+=Math.PI; q.slope=-q.slope;}
  return q;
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
  mundo(m:number,lateral=0):Chao {
    return posicaoNaRota(this.caminho,m,lateral);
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

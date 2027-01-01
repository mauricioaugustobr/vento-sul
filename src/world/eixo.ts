// A road has one three-dimensional centreline. The map, traffic and vehicle
// sample the same 10 m chords. Only the origin and heading change on screen.
import { smooth, TAU } from '../core/math.ts';
import { TRECHO, type Rodovia } from './rodovias.ts';

export const PASSO=10, N=TRECHO/PASSO, CAMPOS=5;
export function bioma(uf:string): 'mata'|'sertao'|'cerrado'|'serra'|'litoral' {
  if('AC AP AM PA RO'.split(' ').includes(uf))return 'mata';
  if('CE PI PB RN PE'.split(' ').includes(uf))return 'sertao';
  if('RS SC PR MG SP'.split(' ').includes(uf))return 'serra';
  if('RR TO MS MT GO DF MA'.split(' ').includes(uf))return 'cerrado';
  return 'litoral';
}
function fora(m:number) {
  return smooth(460,1780,Math.min(m,TRECHO-m,Math.abs(m-25000),Math.abs(m-75000)));
}

export function perfil(v: Rodovia, amplitude: number) {
  const key = v.semente;
  const dados = new Float64Array((N+1)*CAMPOS);
  const voltas = 4;
  const angulo=(m:number)=>fora(m)*(
    .22*Math.sin(TAU*m/(6191+key%2453)+key)+
    .102*Math.sin(TAU*m/(2440+key%533)+key*.75)+
    .037*Math.cos(TAU*m/(1142+key%422)+key*.38)+
    amplitude*smooth(600,13200,Math.min(m,TRECHO-m))*Math.sin(voltas*TAU*m/TRECHO));
  const montanha=bioma(v.a.uf)==='serra'||bioma(v.b.uf)==='serra';
  const h=(m:number)=>45+
    fora(m)*(montanha?1.29:.88)*(
      10*Math.sin(TAU*m/(7311+key%873)+key)+
      4.7*Math.cos(TAU*m/(3504+key%791)+key*.14)+
      1.1*Math.sin(TAU*m/(996+key%780)+key*.32));
  dados[1]=45;
  for(let k=1;k<=N;k++){
    const p=k*CAMPOS, j=p-CAMPOS, m=k*PASSO;
    const y=h(m), dy=y-dados[j+1], t=angulo(m-PASSO/2);
    const plano=Math.sqrt(PASSO*PASSO-dy*dy);
    dados[p]=dados[j]+Math.sin(t)*plano;
    dados[p+1]=y;
    dados[p+2]=dados[j+2]-Math.cos(t)*plano;
    dados[p+3]=angulo(m);
    dados[p+4]=(h(m+1)-h(m-1))*.5;
  }
  return dados;
}

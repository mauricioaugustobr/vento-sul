// The long spans between junctions carry little islands. Gaps cut through
// the full width of the land allow a boat to cross the highway in either
// direction. The same sampled shore is used for planting and collision.
import { lerp, Rng, smooth, TAU } from '../core/math.ts';
import { bioma } from '../world/eixo.ts';
import { TRECHO, type Rodovia } from '../world/rodovias.ts';
import { Mesher, T } from '../world/ground.ts';
import type { StaticBatch } from './batch.ts';
import { local, type Secao } from './pistaSinais.ts';

const vegetacao = {
  mata:['arv_a','arv_b','arv_c','arv_f','palm_a','sama','acai'],
  serra:['arauc','arv_a','arv_b','arv_d','arauc_b','cipreste'],
  sertao:['arv_d','seca_a','seca_b','arv_f','mato_b'],
  cerrado:['arv_b','arv_d','arv_e','cer_a','cer_b','buriti'],
  litoral:['coq_b','coq_a','palm_a','arv_a','arv_b','arv_d'],
};
const cores={mata:0xbfd698,serra:0xc3ddc3,sertao:0xffc588,cerrado:0xfddd91,litoral:0xd4e899};
const margem=(m:number)=>Math.min(m-7140,TRECHO-m-7140,Math.abs(m-3000*Math.round(m/3000))-152);
export const ponte=(m:number)=>margem(m)<22;
const faixa=[11.6,15,22,33,49,77,112,152,200,258,318];
type Planta=Parameters<StaticBatch['fill']>[0][number];

/** A paved rest pull-off, alternating carriageways. Keep each apron
 * inside a single 500 m chunk and away from bridges and toll booths. */
export function descanso(pontos:Secao[],via:Rodovia){
  const p=pontos[Math.floor(pontos.length/2)];
  const i=(p.m-10250-(via.semente%3)*500)/6000;
  if(!Number.isInteger(i)||i<0||i>13)return;
  const lado=(i+via.semente)%2?1:-1;
  return {p:{...p,y:p.y-.11,yaw:p.yaw+(lado<0?Math.PI:0)},lado,cor:(i+via.semente)%3};
}
export type Descanso=NonNullable<ReturnType<typeof descanso>>;

export function ilhas(pontos:Secao[],via:Rodovia,area?:Descanso,pool?:StaticBatch['pool']) {
  const piso=new Mesher(), patio=new Mesher(), lista:Planta[]=[];
  if(pontos.every(p=>margem(p.m)<-65))return {piso,lista,patio};
  const key=via.semente, r=new Rng(key+pontos[0].m);
  const aqui=(m:number)=>bioma((m<TRECHO/2?via.a:via.b).uf);
  const altura=(p:Secao,l:number)=>{
    const a=Math.abs(l), m=p.m;
    const borda=255+31*Math.sin(m*.015+key)+17*Math.cos(m*.006+key*.21+l*.011);
    const v=smooth(0,1,Math.min(margem(m)/149+0.2,(borda-a)/122+0.2));
    const relevo=Math.sin(m*.031+key+l*.051)*.19+Math.cos(m*.017-l*.029)*.28+
      Math.sin(m*.004+l*.026+key)*.36+.17;
    const fator=aqui(m)==='serra'?.59:aqui(m)==='sertao'?.13:.28;
    const y=-12+(p.y+11.84+smooth(17,72,a)*relevo*Math.min(a,141)*fator)*v;
    if(!area||l*area.lado<0)return y;
    const plano=lerp(p.y-.022,area.p.y,smooth(12,33,a));
    return lerp(y,plano,smooth(120,60,Math.abs(m-area.p.m))*smooth(132,77,a));
  };
  const disponiveis=(nomes:string[])=>nomes.filter(n=>pool?.ids.has(n+'.0'));
  const arvores=disponiveis(vegetacao[aqui(pontos[0].m)]);
  const arbustos=disponiveis(['mato_a','mato_b','capim_b','capim']);
  for(const lado of [-1,1]){
    const n=faixa.length;
    for(let i=0;i<pontos.length;i++){
      const p=pontos[i];
      const perfil=faixa.map(l=>local(p,l*lado,altura(p,l*lado)-p.y));
      const noPatio=area&&area.lado===lado&&Math.abs(p.m-area.p.m)<=60;
      for(let j=0;j<n;j++){
        const [x,y,z]=perfil[j];
        const tipo=y<3||j<=1?T.shoulder:T.lawn;
        const k=piso.v(x,y,z,0,1,0,faixa[j],p.m,0,tipo,cores[aqui(p.m)]);
        if(noPatio&&j<=5){
          const t=patio.v(x,y,z,0,1,0,faixa[j],p.m,0,j<3?T.plain:T.yard);
          if(j&&t>=6){
            if(lado>0){patio.tri(t-7,t-6,t);patio.tri(t-7,t,t-1);}
            else {patio.tri(t-7,t,t-6);patio.tri(t-7,t-1,t);}
            continue;
          }
        }
        if(i===0||j===0)continue;
        const a=k-n-1, b=k-n,c=k-1;
        if(lado>0){piso.tri(a,b,k);piso.tri(a,k,c);}
        else {piso.tri(a,k,b);piso.tri(a,c,k);}
        if(!pool || j>7 || j<2 || y<4 || margem(p.m)<92)continue;
        // Interpolate the actual surface of the two triangles, not a
        // continuous approximation which would float over steeper hills.
        const especies=j<3?arbustos:arvores;
        if(!especies.length)continue;
        const aridez=aqui(p.m)==='sertao'?.33:1;
        const total=aridez*(j<=3?.75:j>=6?1.62:1.14);
        for(let q=r.next();q<total;q++){
          const u=r.next(),v=r.next(),base=piso.pos;
          const xy=(d:number)=>base[3*a+d]*(1-Math.max(u,v))+base[3*b+d]*Math.max(0,u-v)+
            base[3*c+d]*Math.max(0,v-u)+base[3*k+d]*Math.min(u,v);
          const px=xy(0),pz=xy(2),py=xy(1);
          if(py<2)continue;
          lista.push({n:r.pick(especies),x:px,y:py-.12,z:pz,r:r.range(0,TAU),
            s:r.range(.73,1.39),seed:r.next(),c1:0xffffff,c2:0xffffff});
        }
      }
    }
  }
  return {piso,lista,patio};
}

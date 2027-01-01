// node tools/eixos.ts — after a change of world coordinates or roads.
// Fit the large bends to the separation of the two gates without ever
// stretching the 100,000 metres. Keep a point per km for the distant view.
import { writeFileSync } from 'node:fs';
import { regiao } from '../src/world/mundo.ts';
import { RODOVIAS } from '../src/world/rodovias.ts';
import { CAMPOS, N, PASSO, perfil } from '../src/world/eixo.ts';

const saida: Record<string, { amplitude: number; giro: number; km: number[] }> = {};
for (const v of RODOVIAS) {
  const a = regiao(v.a.id).saida, b = regiao(v.b.id).saida;
  const dx = b.x - a.x, dz = b.z - a.z, alvo = Math.hypot(dx, dz);
  let lo = 0, hi = 1.55;
  const sinal = v.semente % 2 ? -1 : 1;
  const fim = N * CAMPOS;
  for (let i = 0; i < 39; i++) {
    const m = (lo+hi) / 2, p = perfil(v, m*sinal);
    if (Math.hypot(p[fim],p[fim+2]) > alvo) lo = m;
    else hi = m;
  }
  const amplitude = (lo+hi)/2*sinal, p = perfil(v, amplitude);
  const giro = Math.atan2(dz,dx) - Math.atan2(p[fim+2],p[fim]);
  const c = Math.cos(giro), s = Math.sin(giro);
  const km: number[] = [];
  for(let k=0;k<=N;k+=1000/PASSO){
    const x=p[k*CAMPOS],z=p[k*CAMPOS+2];
    km.push(Math.round(a.x+c*x-s*z), Math.round(a.z+s*x+c*z));
  }
  const erro=Math.hypot(p[fim],p[fim+2])-alvo;
  if(!Number.isFinite(erro)||Math.abs(erro)>.00001) throw new Error(v.numero+' '+erro);
  saida[v.numero]={amplitude,giro,km};
}
writeFileSync(new URL('../src/world/eixos.json', import.meta.url), '{\n'+Object.entries(saida).map(([k,v])=>'  '+JSON.stringify(k)+':'+JSON.stringify(v)).join(',\n')+'\n}\n');
console.log(RODOVIAS.length+' eixos, '+RODOVIAS.length*100+' km');

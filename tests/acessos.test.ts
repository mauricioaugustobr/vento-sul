import { expect, it } from 'vitest';
import { comprimentos, naPista, naRampa, pontoAcesso } from '../src/world/malha.ts';
import { REGIOES, cidadeNoPonto } from '../src/world/mundo.ts';

it('links the 28 towns to the highway deck with measurable two-way approaches',()=>{
  expect(REGIOES).toHaveLength(28);
  for(const r of REGIOES){
    const id=r.cidade.id,p=r.acesso,s=comprimentos(id);
    expect(cidadeNoPonto(p[0])?.cidade.id,id).toBe(id);
    expect(r.metrosAcesso,id).toBeGreaterThan(4500);
    expect(s.at(-1),id).toBeCloseTo(r.metrosAcesso,3);
    expect(Math.hypot(p.at(-1)!.x-r.saida.x,p.at(-1)!.z-r.saida.z),id).toBeLessThan(.001);
    let inclinacao=0,passo=0,menorRaio=Infinity;
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i],dx=b.x-a.x,dz=b.z-a.z;
      const d=Math.hypot(dx,dz);
      passo=Math.max(passo,s[i]-s[i-1]);
      inclinacao=Math.max(inclinacao,Math.abs(b.y-a.y)/d);
      if(i>1){
        const c=p[i-2],u=a.x-c.x,v=a.z-c.z;
        const ang=Math.abs(Math.atan2(u*dz-v*dx,u*dx+v*dz));
        menorRaio=Math.min(menorRaio,(Math.hypot(u,v)+d)/(2*ang));
      }
    }
    expect(inclinacao,id).toBeLessThan(.09);
    expect(passo,id).toBeLessThanOrEqual(20);
    expect(menorRaio,id).toBeGreaterThan(100);
    for(const lado of [-2.2,2.2])for(const m of [5,150,r.metrosAcesso*.5,r.metrosAcesso-70]){
      const q=naRampa(pontoAcesso(id,m,lado));
      expect(q?.id,id).toBe(id);
      expect(q?.m,id).toBeCloseTo(m,0);
    }
  }
});

it('keeps a clear entrance between the arms of each interchange and avoids crossing other roads',()=>{
  for(const r of REGIOES){
    const id=r.cidade.id,final=r.metrosAcesso;
    const a=pontoAcesso(id,final-140),b=pontoAcesso(id,final-70);
    expect([a.y,b.y],id).toEqual([45,45]);
    expect(Math.hypot(a.x-r.saida.x,a.z-r.saida.z),id).toBeCloseTo(140,2);
    // The last 60 m belong to the common deck. Outside it, the two
    // half-widths (5 m and 12 m) plus a margin must fit between axes.
    for(const q of r.acesso)if(Math.hypot(q.x-r.saida.x,q.z-r.saida.z)>65){
      if(naPista(q,20))throw Error('Unexpected crossing at '+id+' '+q.x+', '+q.z);
    }
  }
});

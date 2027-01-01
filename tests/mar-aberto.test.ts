import { expect, it } from 'vitest';
import { rotaMar } from '../src/world/marAberto.ts';
import { noMundo, porto, REGIOES, type Ponto } from '../src/world/mundo.ts';

const destinos=REGIOES.filter(r=>porto(r.cidade.id));
const distancia=(a:Ponto,b:Ponto)=>Math.hypot(a.x-b.x,a.z-b.z);
const caixa=(a:Ponto,b:Ponto)=>{
  for(const r of REGIOES){
    const d=r.local.tamanho/2+(r.cidade.id==='saotelmo'?0:4100);
    if(Math.max(Math.min(a.x,b.x)-r.centro.x,r.centro.x-Math.max(a.x,b.x),
      Math.min(a.z,b.z)-r.centro.z,r.centro.z-Math.max(a.z,b.z))>d)continue;
    const n=Math.ceil(distancia(a,b)/150);
    for(let j=0;j<=n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n;
      if(Math.max(Math.abs(x-r.centro.x),Math.abs(z-r.centro.z))<d)
        throw new Error('Travessia sobre '+r.cidade.nome);
    }
  }
};

it('leaves all 14 docks and keeps all 182 offshore routes clear of city terrain',()=>{
  expect(destinos).toHaveLength(14);
  for(const a of destinos)for(const b of destinos)if(a!==b){
    const p=porto(a.cidade.id)!,id=b.cidade.id;
    const rota=rotaMar(p,id);
    expect(rota[0]).toEqual({x:p.x,z:p.z+46});
    expect(rota.at(-1)).toEqual(porto(id));
    expect(rota.length).toBeGreaterThanOrEqual(5);
    for(let i=2;i<rota.length-2;i++)caixa(rota[i-1],rota[i]);
    for(let i=0;i<rota.length-1;i++){
      const guia=rotaMar(rota[i],id);
      expect(guia.at(-1)).toEqual(porto(id));
      expect(guia[0]).toEqual(rota[i+1]);
    }
  }
});

it('approaches each harbour from every bearing through its own channel',()=>{
  for(const r of destinos){
    const id=r.cidade.id,fim=porto(id)!;
    for(let k=0;k<16;k++){
      const p={x:r.centro.x+14000*Math.cos(k*Math.PI/8),z:r.centro.z+14000*Math.sin(k*Math.PI/8)};
      const rota=rotaMar(p,id);
      expect(rota.at(-1)).toEqual(fim);
      expect(rota.at(-2)).toEqual({x:fim.x,z:fim.z+46});
      for(let i=0;i<rota.length-2;i++)caixa(rota[i-1]??p,rota[i]);
    }
  }
  const boca=noMundo('saotelmo',{x:5528.947,z:5547.747});
  expect(rotaMar(boca,'saotelmo')).toEqual([noMundo('saotelmo',{x:579.2,z:598}),porto('saotelmo')]);
  expect(rotaMar(boca,'ouroalto')).toEqual([]);
  expect(rotaMar(porto('saotelmo')!,'saotelmo')).toEqual([]);
});

import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { fresh, importGame } from '../src/core/save.ts';
import { trajeto } from '../src/game/viagem.ts';
import { Percurso, viagemInicial, NEUTRO } from '../src/game/percurso.ts';
import { Atmosfera } from '../src/world/atmosfera.ts';
import { abreCidade } from '../src/world/cidades/index.ts';
import { caminho, itinerario, pelaVia, RODOVIAS, TRECHO, vizinhas, saidaLivre } from '../src/world/rodovias.ts';
import { Leito, marcas, naRodovia } from '../src/world/leito.ts';
import { REGIOES, acesso, cidadeNoPonto, naCidade, noMundo, regiao } from '../src/world/mundo.ts';
import { RoadNet } from '../src/world/roads.ts';

it('places 4,900 km in a single metric frame, sharing all gates in both directions',()=>{
  expect(RODOVIAS.length*TRECHO).toBe(4_900_000);
  expect(REGIOES).toHaveLength(28);
  for(const v of RODOVIAS){
    const ida=new Leito(caminho(v.a.id,v.b.id)), volta=new Leito(caminho(v.b.id,v.a.id));
    const km=marcas(v);
    expect(km).toHaveLength(202);
    for(const i of [0,1,25,50,75,99,100]){
      const p=ida.mundo(i*1000), q=volta.mundo(TRECHO-i*1000);
      expect(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)).toBeLessThan(.00001);
      expect(Math.hypot(p.x-km[i*2],p.z-km[i*2+1])).toBeLessThan(.72);
    }
    for(const [d,m] of [[v.a,0],[v.b,TRECHO]] as const){
      const p=naRodovia(v,m),r=regiao(d.id), o=naCidade(d.id,p);
      expect(Math.hypot(p.x-r.saida.x,p.z-r.saida.z,p.y-45),v.numero).toBeLessThan(.00001);
      const ponta=acesso(d.id).at(-1)!;
      expect(Math.hypot(o.x+r.origem.x-ponta.x,o.z+r.origem.z-ponta.z)).toBeLessThan(.00001);
      expect(cidadeNoPonto(noMundo(d.id,r.local))?.cidade.id).toBe(d.id);
    }
  }
});

it('can drive each road by selection from every city, even past a shorter route',()=>{
  for(const r of REGIOES)for(const via of RODOVIAS)for(const m of [0,51_500,TRECHO]){
    const a=pelaVia(r.cidade.id,via,m);
    expect(a.cidades[0]).toBe(r.cidade);
    expect(a.trechos.at(-1)!.via).toBe(via);
    expect(a.metros).toBe(a.trechos.length*TRECHO);
  }
  expect(itinerario(['saotelmo','ouroalto','saotelmo'])).toBeUndefined();
  expect(itinerario(['saotelmo','candangopolis'])).toBeUndefined();
});

it('can reach the departure lane and leave the arrival lane from every town, station and airport',async()=>{
  try{
    for(const {cidade:d, local:p} of REGIOES){
      await abreCidade(d.id);
      const n=new RoadNet(), f={x:-Math.sin(p.r),z:-Math.cos(p.r)};
      const saida=n.nearestLane(p.x,p.z,[f.x,f.z])!;
      const volta=n.nearestLane(p.x,p.z,[-f.x,-f.z])!;
      expect(saida.d,d.id).toBeLessThan(.001);
      const tile=JSON.parse(readFileSync(new URL('../public/assets/atlas/'+d.id+'.json',import.meta.url),'utf8'));
      expect(tile.caminhos).toHaveLength(n.edges.length);
      expect(p.metros).toBeCloseTo(n.edges.reduce((total,e)=>total+e.len,0),3);
      expect(Buffer.from(tile.alturas,'base64')).toHaveLength(tile.n*tile.n);
      for(const [x,z] of [[0,0],p.aeroporto,p.rodoviaria]){
        const rua=n.nearestLane(x,z)!.lane;
        expect(n.route(rua,saida.lane).at(-1),d.id).toBe(saida.lane);
        expect(n.route(volta.lane,rua).at(-1),d.id).toBe(rua);
      }
      const acessoUrbano=naCidade(d.id,acesso(d.id)[0]);
      const saidaReal=n.nearestLane(acessoUrbano.x,acessoUrbano.z)!;
      expect(saidaReal.d,d.id).toBeLessThan(12);
      for(const [x,z] of [[0,0],p.aeroporto,p.rodoviaria]){
        const rua=n.nearestLane(x,z)!.lane;
        expect(n.route(rua,saidaReal.lane).at(-1),d.id).toBe(saidaReal.lane);
        expect(n.route(saidaReal.lane,rua).at(-1),d.id).toBe(rua);
      }
      const b=saidaLivre(d.id);
      expect(trajeto(d,b.para,'estrada').preco).toBe(0);
      for(const m of ['onibus','aviao'] as const)expect(trajeto(d,b.para,m).preco).toBeGreaterThan(0);
    }
  }finally{await abreCidade('saotelmo');}
});

const clima={ar:new Atmosfera(),wet:0};
function carro(){
  const s=fresh();
  const c={id:'hum',hp:674,dirt:.13,box:false,kit:'',c1:3,c2:8,dono:0};
  s.garage.push(c);
  s.percurso=viagemInicial(s.cidade,'ouroalto','estrada',c,15);
  return new Percurso(s);
}
function dirigir(v:Percurso,m:number){
  v.ritmo(180);
  for(let i=0;i<1500&&v.p.m<m&&!v.guiche&&!v.fim;i++)v.avancar(.1,NEUTRO,clima);
}
const carregar=(v:Percurso)=>new Percurso(importGame(JSON.stringify(v.s))!);

it('reroutes in place, keeps paid booths, position, passenger property and destination street on resume',()=>{
  const v=carro(),alvo={x:-99,z:130};
  dirigir(v,35000);
  expect(v.guiche).toBe(true);
  expect(v.redirecionar('saotelmo')).toBe(false);
  expect(v.pagar()).toBe(true);
  const saldo=v.s.money;
  expect(v.redirecionar('candangopolis',alvo)).toBe(true);
  const meio=carregar(v);
  expect(meio.p.proxima).toBe(1);
  expect(meio.p.alvo).toEqual(alvo);
  expect(meio.p.m).toBe(v.p.m);
  expect(meio.s.money).toBe(saldo);
  dirigir(meio,120000);
  expect(meio.guiche).toBe(true);
  expect(meio.pagar()).toBe(true);
  dirigir(meio,112000);
  expect(meio.aqui.t.via.numero).toBe('VS-204');
  const antes=meio.estrada.mundo(meio.p.m);
  expect(meio.redirecionar('ouroalto')).toBe(true);
  const volta=carregar(meio);
  const depois=volta.estrada.mundo(volta.p.m);
  expect(Math.hypot(antes.x-depois.x,antes.z-depois.z)).toBeLessThan(.001);
  expect(volta.p.carro?.hp).toBe(674);
  expect(volta.s.cidade).toBe('ouroalto');
  expect(volta.p.alvo).toBeUndefined();
  expect(volta.praca).toBeUndefined();
  dirigir(volta,TRECHO);
  expect(volta.fim).toBe(true);
});

it('offers every branch ahead, rejects invented or broken saved links and never redirects a passenger',()=>{
  const v=carro();
  for(const via of vizinhas('ouroalto').filter(t=>t.para.id!=='saotelmo')){
    expect(v.plano(via.para.id,'ida')?.rota.trechos[1].via).toBe(via.via);
  }
  expect(v.redirecionar('candangopolis')).toBe(true);
  for(const ids of [[],['saotelmo','candangopolis'],['saotelmo','invalida','candangopolis']]){
    expect(importGame(JSON.stringify({...v.s,percurso:{...v.p,itinerario:ids}}))).toBeNull();
  }
  for(const m of ['onibus','aviao'] as const){
    const s=fresh();
    s.percurso=viagemInicial(s.cidade,'ouroalto',m,null);
    expect(new Percurso(s).redirecionar('candangopolis')).toBe(false);
  }
});

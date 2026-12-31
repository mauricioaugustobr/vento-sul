import { expect, it } from 'vitest';
import { fresh, importGame, type SavedCar } from '../src/core/save.ts';
import { avisoDeBoleto, boleto, cobrar, MENSALIDADE, pagarBoleto, pracas } from '../src/game/pedagio.ts';
import { Leito } from '../src/world/leito.ts';
import { DESTINOS } from '../src/world/cidades/index.ts';
import { caminho, localNaRota, RODOVIAS, TRECHO, vizinhas } from '../src/world/rodovias.ts';

const car = (id='marujo'): SavedCar=>({ id, c1:1, c2:2, kit:'', box:false });

it('connects all 28 cities in both directions by all three modes with 100,000 m per leg',()=>{
  expect(DESTINOS).toHaveLength(28);
  expect(new Set(DESTINOS.map(c=>c.uf)).size).toBe(28);
  expect(new Set(RODOVIAS.map(v=>v.numero)).size).toBe(RODOVIAS.length);
  const ligacoes=RODOVIAS.map(v=>[v.a.id,v.b.id].sort().join('/'));
  expect(new Set(ligacoes).size).toBe(ligacoes.length);
  for(const d of DESTINOS) {
    expect(d.modos).toEqual(expect.arrayContaining(['estrada','onibus','aviao']));
    expect(vizinhas(d.id).length).toBeGreaterThanOrEqual(2);
    for(const e of DESTINOS){
      const r=caminho(d.id,e.id);
      expect(r.metros).toBe((r.cidades.length-1)*100000);
      expect(r.cidades[0]).toBe(d);
      expect(r.cidades.at(-1)).toBe(e);
      expect(r.cidades).toEqual([...caminho(e.id,d.id).cidades].reverse());
      r.trechos.forEach((t,i)=>{
        expect(t.de).toBe(r.cidades[i]);expect(t.para).toBe(r.cidades[i+1]);
        expect(caminho(t.de.id,t.para.id).metros).toBe(TRECHO);
        expect(localNaRota(r,i*TRECHO+100).marco).toBe(t.volta?99900:100);
      });
      const volta=pracas(caminho(e.id,d.id)).reverse();
      pracas(r).forEach((p,j)=>{
        expect(p.id).toBe(volta[j].id);
        expect(p.valor).toBe(volta[j].valor);
        expect(p.metros+volta[j].metros).toBe(r.metros);
      });
    }
  }
});

it('bills only the tagged car, blocks the tag after 30 game days, persists and reactivates on payment',()=>{
  const s=fresh();
  s.garage.push(car(),car(),car('arraia'));
  const antigo={...s,dia:undefined};
  expect(importGame(JSON.stringify(antigo))?.dia).toBe(0);
  expect(pagarBoleto(s,2,0)).toBe(false);
  expect(pagarBoleto(s,0,0)).toBe(true);
  expect(pagarBoleto(s,0,0)).toBe(false);
  const dinheiro=s.money;
  const [a,b]=pracas(caminho('saotelmo','ouroalto'));
  expect(cobrar(s,1,a,true,7)).toBe(false);
  expect(cobrar(s,0,a,true,7)).toBe(true);
  expect(cobrar(s,0,b,true,29)).toBe(true);
  expect(s.money).toBe(dinheiro);
  expect(avisoDeBoleto(s,26).pendentes).toBe(0);
  expect(avisoDeBoleto(s,27).pendentes).toBe(1);
  const total=MENSALIDADE+a.valor+b.valor;
  expect(boleto(s.garage[0],29)).toMatchObject({ativa:true,valor:total,passagens:2,faltam:1});
  s.dia=30;
  const volta=importGame(JSON.stringify(s))!;
  expect(avisoDeBoleto(volta,volta.dia!).atrasadas).toBe(1);
  expect(cobrar(volta,0,b,true,30)).toBe(false);
  expect(volta.money).toBe(dinheiro);
  expect(cobrar(volta,0,b,false,30)).toBe(true);
  expect(volta.money).toBe(dinheiro-b.valor);
  volta.money=total-1;
  expect(pagarBoleto(volta,0,31)).toBe(false);
  expect(volta.money).toBe(total-1);
  expect(boleto(volta.garage[0],31).vencida).toBe(true);
  volta.money=total;
  expect(pagarBoleto(volta,0,32)).toBe(true);
  expect(volta.money).toBe(0);
  expect(boleto(volta.garage[0],32)).toMatchObject({ativa:true,faltam:30,valor:MENSALIDADE,passagens:0});
  expect(cobrar(volta,0,a,true,32)).toBe(true);
  expect(cobrar(volta,1,b,false,32)).toBe(false);
  volta.money=100;
  expect(pagarBoleto(volta,0,61)).toBe(true);
  expect(boleto(volta.garage[0],61).faltam).toBe(31);
  volta.garage[0].vaiParar!.uso=-100;
  expect(importGame(JSON.stringify(volta))).toBeNull();
});

it('each physical road measures 100 km including bends and slopes, and meets the same points on the way back',()=>{
  for (const via of RODOVIAS) {
    const estrada=new Leito(caminho(via.a.id,via.b.id));
    const volta=new Leito(caminho(via.b.id,via.a.id)), fim=estrada.ponto(TRECHO);
    let d=0, a=estrada.ponto(0), max=0;
    for(let k=10;k<=TRECHO;k+=10){
      const b=estrada.ponto(k);
      d+=Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y);
      max=Math.max(max,Math.abs(b.slope));a=b;
      if(k%10000===0){
        const q=volta.ponto(TRECHO-k);
        expect(fim.x-q.x).toBeCloseTo(b.x,6);
        expect(fim.z-q.z).toBeCloseTo(b.z,6);
        expect(q.y).toBeCloseTo(b.y,6);
      }
    }
    expect(d).toBeCloseTo(100000,5);
    expect(max).toBeLessThan(.085);
    expect(max).toBeGreaterThan(.003);
  }
});
import { expect, it } from 'vitest';
import { fresh, importGame } from '../src/core/save.ts';
import { Atmosfera } from '../src/world/atmosfera.ts';
import { TRECHO } from '../src/world/rodovias.ts';
import { NEUTRO, Percurso, viagemInicial, type Transporte } from '../src/game/percurso.ts';
import { pagarBoleto } from '../src/game/pedagio.ts';

const clima={ar:new Atmosfera(),wet:0};
function novo(modo:Transporte='estrada', para='ouroalto',tag=false){
  const s=fresh();
  s.money=500;
  const c={id:'marujo',kit:'',box:false,hp:1000,dirt:0,c1:0x42728e,c2:0xffffff};
  s.garage.push(c);
  if(tag)pagarBoleto(s,0,0);
  s.percurso=viagemInicial(s.cidade,para,modo,modo==='estrada'?{...c,dono:0}:null);
  return new Percurso(s);
}
function retoma(p:Percurso){
  const s=importGame(JSON.stringify(p.s));
  expect(s).not.toBeNull(); return new Percurso(s!);
}
function segue(v:Percurso,ate:()=>boolean=()=>v.fim||v.guiche){
  let passos=0;
  while(!ate()&&passos++<4000)v.avancar(.1,NEUTRO,clima);
  expect(ate(),JSON.stringify(v.p)).toBe(true);
}
it('requires a full stop at both plazas, charges once and resumes inside the gate after payment',()=>{
  let via=novo();
  const dinheiro=via.s.money;
  expect(via.pagar()).toBe(false);
  via.ritmo(180);
  segue(via);
  expect(via.p.m).toBeLessThan(25000); expect(via.p.m).toBeGreaterThan(24980);
  expect(via.p.v).toBeLessThan(.5);
  expect(via.s.money).toBe(dinheiro);
  const a=via.praca.valor;
  expect(via.pagar()).toBe(true);
  expect(via.pagar()).toBe(false);
  via=retoma(via);expect(via.s.money).toBe(dinheiro-a);
  segue(via);
  expect(via.p.m).toBeGreaterThan(74980);
  const b=via.praca.valor;
  via.s.money=0; expect(via.pagar()).toBe(false);
  via.avancar(1,{gas:1,freio:false,lado:-1},clima);
  expect(via.p.m).toBeLessThan(75000);
  via.s.money=dinheiro-a;expect(via.pagar()).toBe(true);via.ritmo(180);
  segue(via);expect(via.fim).toBe(true);
  expect(via.s.money).toBe(dinheiro-a-b);
  expect(via.p.m).toBe(TRECHO);expect(via.p.segundos).toBeGreaterThan(3200);
});
it('records automatic tolls on all links, preserves cash, never stops or counts one twice',()=>{
  let via=novo('estrada','boaserra',true);
  const dinheiro=via.s.money;
  via.ritmo(180);
  while(!via.fim){
    const n=via.p.proxima;segue(via,()=>via.p.proxima>n||via.fim||via.guiche);
    expect(via.guiche).toBe(false);
    if(!via.fim){expect(via.kmh).toBeGreaterThan(35); via=retoma(via);}
  }
  expect(via.rota.metros).toBeGreaterThan(100000);
  expect(via.s.money).toBe(dinheiro);
  expect(via.tag.passagens).toBe(via.pedagios.length);
  expect(via.tag.valor).toBe(20+via.pedagios.reduce((a,q)=>a+q.valor,0));
});
it('crosses midnight on the road, revokes an expired tag, takes payment at the booth and resumes',()=>{
  const via=novo('estrada','ouroalto',true);
  via.s.dia=29;via.s.time=23.9;via.ritmo(180);
  segue(via);
  expect(via.s.dia).toBe(30);expect(via.tag.vencida).toBe(true);expect(via.guiche).toBe(true);
  expect(via.boleto()).toBe(true); expect(via.boleto()).toBe(false);
  segue(via);expect(via.fim).toBe(true);expect(via.tag.passagens).toBe(2);
});
it('bus drives the actual distance and has no extra passenger charge',()=>{
  let via=novo('onibus','saogaroa');
  via.ritmo(60);segue(via,()=>via.p.m>70000);via=retoma(via);
  expect(via.p.proxima).toBe(1);
  via.ritmo(180);segue(via);
  expect(via.p.m).toBe(2*TRECHO);expect(via.s.money).toBe(500);expect(via.p.v).toBe(0);
});
it('planes taxi on both runways, fly the route and land at the exact end',()=>{
  const via=novo('aviao');
  via.ritmo(4);
  const etapas=new Set<string>();
  let teto=0;
  for (let n=0;n<5000&&!via.fim;n++) {
    etapas.add(via.fase); teto=Math.max(teto,via.altura);
    via.avancar(.1,NEUTRO,clima);
  }
  expect([...etapas]).toEqual(['taxi','decolagem','subida','cruzeiro','descida','pouso']);
  expect(teto).toBeGreaterThan(3000);
  expect(via.p.m).toBe(TRECHO);
  expect(via.p.v).toBe(0);expect(via.altura).toBe(0);
});
it('uses throttle, brakes, tyre grip, steering and wind without cruise control',()=>{
  const seco=novo(), molhado=novo(), chuva={ar:new Atmosfera(),wet:1};
  chuva.ar.velocidade=22;chuva.ar.aderencia=.92;
  const gas={gas:1,lado:0,freio:false};
  seco.avancar(6,gas,clima);molhado.avancar(6,gas,chuva);
  expect(seco.kmh).toBeGreaterThan(70);expect(molhado.kmh).toBeLessThan(seco.kmh);
  const inicio=seco.p.x;
  seco.avancar(.5,{...gas,lado:-1},clima);
  expect(seco.p.x).toBeLessThan(inicio);
  seco.avancar(7,{...NEUTRO,freio:true},clima);
  expect(seco.p.v).toBe(0);
  expect(seco.p.m).toBeLessThan(300);
});
it('rejects a checkpoint with a missing car, a made-up city or a leap over an unpaid toll',()=>{
  const {s,p}=novo();
  p.proxima=1;expect(importGame(JSON.stringify(s))).toBeNull();
  p.proxima=0;p.para='xyz';expect(importGame(JSON.stringify(s))).toBeNull();
  p.para='ouroalto';s.garage.length=0;expect(importGame(JSON.stringify(s))).toBeNull();
});

it('does not turn through a booth on renewal, payment, or mid-gate expiry',()=>{
  for (const situacao of ['renovar','manual','vencer']){
    const vencer=situacao==='vencer';
    let via=novo('estrada','ouroalto',vencer);
    const p=via.p;
    p.m=24_670; p.v=25; p.piloto=true;
    segue(via,()=>via.distancia<24);
    const x=p.x;
    expect(vencer?x<4:x>7).toBe(true);
    if(vencer)via.s.dia=30;
    segue(via);
    expect(via.guiche).toBe(true);
    expect(situacao==='manual'?via.pagar():via.boleto()).toBe(true);
    via=retoma(via);
    for(let n=0;n<100&&via.p.m<25016;n++){
      via.avancar(.1,NEUTRO,clima);
      expect(Math.abs(via.p.x-x)).toBeLessThan(.4);
    }
    expect(via.p.m).toBeGreaterThanOrEqual(25016);
    expect(via.p.proxima).toBe(1);
  }
});

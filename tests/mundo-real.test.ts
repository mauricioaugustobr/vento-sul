import { expect, it, vi } from 'vitest';
import { fresh, loadGame } from '../src/core/save.ts';
import { Director } from '../src/game/director.ts';
import { boleto, pagarBoleto, pracas } from '../src/game/pedagio.ts';
import { naRodovia } from '../src/world/leito.ts';
import { regiao } from '../src/world/mundo.ts';
import { caminho } from '../src/world/rodovias.ts';
import { newGame } from './headless.ts';

const arquivos=new Map<string,string>();
vi.stubGlobal('localStorage',{
  getItem:(k:string)=>arquivos.get(k)??null,
  setItem:(k:string,v:string)=>arquivos.set(k,v),
  removeItem:(k:string)=>arquivos.delete(k),
});
const ateOuro=caminho('saotelmo','ouroalto');
const via=ateOuro.trechos[0].via;

async function partida(){
  const g=await newGame({},60,'saotelmo');
  const o=g.lay.spots.zefa;
  g.spawnPlayer('teo',o.x,o.y+.1,o.z,o.r);
  const d=g.dir=new Director(g);
  d.load(fresh());
  return {g,d,m:g.mundo};
}

it('mantém placa, velocidade e posição ao cruzar a região com o próprio veículo e ao reabrir',async()=>{
  const {g,d,m}=await partida();
  for(const id of ['hum','ferrao','arraia','andorinha','beijaflor']){
    const q=naRodovia(via,99000,4);
    const mar=id==='arraia',ar=id==='andorinha'||id==='beijaflor';
    const destino=mar?regiao('guanabela').centro:regiao('ouroalto').centro;
    const p=mar||ar?{x:destino.x,z:destino.z+8400,y:mar?.12:740}:q;
    const u=m.local(p);
    const a=g.auto(id,u.x,p.y,u.z,1.3,{c1:0xfda311,tag:'emprestado'});
    g.player.sitIn(a,0,true);a.plate=12345;a.v.hp=730;
    a.v.b.b.setLinvel({x:14,y:0,z:-6},true);a.v.b.read();
    expect(m.atualizar(.1),id).toBe(true);
    const s=loadGame()!;
    expect(s.cidade).toBe(mar?'guanabela':'ouroalto');
    expect(s.mundo?.bilhete).toBeUndefined();
    const c=s.mundo!.veiculo!;
    expect(c).toMatchObject({id,placa:12345,hp:730,v:{x:14,y:0,z:-6},c1:0xfda311});
    g.player.leave(true);g.scrap(a);
    m.restaurar(s);
    const outro=g.player.auto!;
    expect(outro.id).toBe(id);expect(outro.plate).toBe(12345);
    expect(outro.v.b.v.x).toBeCloseTo(14);
    const fim=m.posicao();
    expect(Math.hypot(fim.x-p.x,fim.y-p.y,fim.z-p.z)).toBeLessThan(.02);
    g.player.leave(true);g.scrap(outro);
    m.restaurar(fresh());d.way=null;
  }
  m.fechar();g.phys.ev.free();g.phys.w.free();
});

it('cobra na cancela, permite recuar, reabre sem cobrar duas vezes e lança a segunda praça na tag',async()=>{
  const {g,d,m}=await partida();
  const [p1,p2]=pracas(ateOuro);
  d.save.garage.push({id:'hum',c1:1,c2:1,kit:'',box:false});
  const a=g.auto('hum',0,5,0,0,{tag:'meu'});
  d.owned.set(0,a);g.garage.add(a);g.player.sitIn(a,0,true);
  const saldo=g.player.money;
  function parar(metros:number){
    const q=naRodovia(via,metros,4),u=m.local(q),r=Math.PI-q.yaw,b=a.v.b;
    b.b.setTranslation({...u,y:q.y+.12},true);
    b.b.setRotation({x:0,y:Math.sin(r/2),z:0,w:Math.cos(r/2)},true);
    b.read();b.keep();
    m.atualizar(.1);m.atualizar(.1);
  }
  parar(24994);
  expect(m.noPedagio).toBe(true);
  parar(24960);
  expect(m.noPedagio).toBe(false);expect(d.near).toBeNull();
  parar(24994);
  d.near!.use();
  expect(g.player.money).toBe(saldo-p1.valor);
  const s=loadGame()!;
  expect(s.mundo?.cancela).toBe(via.numero+'/25000/0');
  g.player.leave(true);g.scrap(a);d.load(s);
  m.atualizar(.1);
  expect(m.noPedagio).toBe(false);
  expect(pagarBoleto(d.save,0,g.env.day)).toBe(true);
  g.player.money=d.save.money;
  const q=naRodovia(via,74980,4),r=Math.PI-q.yaw,b=g.player.auto!.v.b;
  b.b.setTranslation({...m.local(q),y:q.y+.12},true);
  b.b.setRotation({x:0,y:Math.sin(r/2),z:0,w:Math.cos(r/2)},true);
  b.read();b.keep();m.atualizar(.1);m.atualizar(.1);
  expect(m.noPedagio).toBe(false);
  expect(boleto(d.save.garage[0],g.env.day)).toMatchObject({passagens:1,valor:20+p2.valor});
  expect(g.player.money).toBe(saldo-p1.valor-20);
  m.fechar();g.phys.ev.free();g.phys.w.free();
});

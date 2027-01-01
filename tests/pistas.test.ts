import { expect, it } from 'vitest';
import { ShaderMaterial } from 'three';
import type { Game } from '../src/game/game.ts';
import { articular, local, Sinais } from '../src/gfx/pistaSinais.ts';
import { Pistas } from '../src/gfx/pistas.ts';
import { Bike } from '../src/physics/bike.ts';
import { Car } from '../src/physics/car.ts';
import { Phys } from '../src/physics/world.ts';
import { naRodovia } from '../src/world/leito.ts';
import { REGIOES } from '../src/world/mundo.ts';
import { RODOVIAS, TRECHO } from '../src/world/rodovias.ts';

async function cena(){
  const phys=await Phys.flat(),player={pos:{x:0,z:0}};
  const pistas=new Pistas({phys,player} as unknown as Game);
  const iniciais=phys.kinds.size;
  const ver=(x:number,z:number)=>{
    player.pos={x:15000,z:0};
    pistas.atualizar({x:x-15000,z},new Set());
    phys.one();
  };
  const fechar=()=>{
    pistas.fechar();
    expect(phys.kinds.size).toBe(iniciais);
    phys.ev.free();phys.w.free();
  };
  return {phys,player,pistas,ver,fechar};
}

it('streams continuous tyre contact on all 49 roads, junctions and city ramps',async()=>{
  const {phys,ver,fechar}=await cena();
  const suporte=(p:{x:number;y:number;z:number},nome:string)=>{
    ver(p.x,p.z);
    const q=phys.ray(15000,p.y+1,0,0,-1,0,2);
    expect(q&&phys.solo(q.col)&&phys.surface(q),nome).toBe('asfalto');
    expect(Math.abs(q!.y-p.y),nome).toBeLessThan(.035);
  };
  try{
    for(const r of REGIOES){
      suporte({...r.saida,y:45},r.cidade.nome);
      const p=r.acesso;
      expect(p.length,r.cidade.nome).toBeGreaterThan(3);
      for(let i=1;i<p.length;i+=Math.ceil(p.length/5))suporte(p[i],r.cidade.nome);
    }
    for(const r of RODOVIAS){
      for(const m of [63,25000,50000,75000,TRECHO-63]){
        suporte(naRodovia(r,m,m<=50000?6.75:-6.75),r.numero+' '+m);
      }
      const canal=naRodovia(r,12000);
      ver(canal.x,canal.z);
      expect(phys.ray(15000,2,0,0,1,0,12),r.numero).toBeNull();
      expect(phys.kinds.size).toBeLessThan(48);
    }
  }finally{fechar();}
});

it('opens the shoulder to paved parking and leaves a clear boat channel between piers',async()=>{
  const {phys,ver,fechar}=await cena();
  try{
    const via=RODOVIAS[0];
    for(const i of [0,1]){
      const m=10250+(via.semente%3)*500+i*6000;
      const p={...naRodovia(via,m),m},lado=(via.semente+i)%2?1:-1;
      ver(p.x,p.z);
      const q={...p,x:15000,z:0,yaw:p.yaw+(lado<0?Math.PI:0)};
      const [x,y,z]=local(q,9,.5,-2);
      expect(phys.ray(x,y,z,Math.cos(q.yaw),0,Math.sin(q.yaw),23)).toBeNull();
      const [a,b,c]=local(q,32,2,-2),piso=phys.ray(a,b,c,0,-1,0,4);
      expect(piso&&phys.solo(piso.col)&&phys.surface(piso)).toBe('asfalto');
      const [u,v,w]=local(q,52,8,8),loja=phys.ray(u,v,w,0,-1,0,10);
      expect(loja?.y).toBeCloseTo(p.y+5.89,1);
    }
    for(const m of [250,1250,12000,TRECHO-4750]){
      const p=naRodovia(via,m);
      ver(p.x,p.z);
      const hit=phys.ray(15000,1,0,Math.cos(p.yaw),0,Math.sin(p.yaw),13);
      expect(hit?.t).toBeGreaterThan(9);
      expect(phys.ray(15000,2,0,Math.sin(p.yaw),0,-Math.cos(p.yaw),90)).toBeNull();
    }
  }finally{fechar();}
});

it.each(['hum','ferrao'])('drives %s straight across streamed chunks without replacing the body',async id=>{
  const {phys,player,pistas,fechar}=await cena();
  const via=RODOVIAS.find(q=>q.numero==='VS-201')!;
  const de=naRodovia(via,24770,6.75);
  const inicial={x:de.x-15000,z:de.z};
  const modelo=id==='hum'?Car:Bike;
  const a=new modelo(phys,id,15000,de.y+.055,0,Math.PI-de.yaw);
  a.occupied=a.engineOn=a.fine=true;
  a.ctl.gas=.82;
  const rigid=a.b.b,livre=new Set(['VS-201/25000/0']);
  let metros=0;
  try{
    for(let i=0;i<24/phys.h&&metros<440;i++){
      player.pos=a.b.p;
      pistas.atualizar(inicial,livre);
      phys.one();
      metros=(a.b.p.x-15000)*Math.sin(de.yaw)-a.b.p.z*Math.cos(de.yaw);
    }
    expect(a.b.b).toBe(rigid);
    expect(metros).toBeGreaterThan(430);
    expect(Math.abs(a.b.p.y-de.y)).toBeLessThan(.18);
    expect(a.ground).toBeGreaterThan(0);
    expect(a.hp).toBeGreaterThan(990);
  }finally{a.remove();fechar();}
});

it('articulates the paid arm under the toll roof independently of the other carriageway',()=>{
  const via=RODOVIAS[0],p={...naRodovia(via,25000),m:25000},mat=new ShaderMaterial();
  const s=new Sinais();
  s.praca(p,via,mat);
  const [volta,ida]=s.trancas;
  for(const t of s.trancas)articular(t,false,0);
  expect(ida.id).toBe(via.numero+'/25000/0');
  expect(volta.id).toBe(via.numero+'/25000/1');
  articular(ida,true,.13);
  expect(ida.andamento).toBeGreaterThan(0);
  expect(ida.andamento).toBeLessThan(1);
  articular(ida,true,.34);
  expect(ida.luz.visible).toBe(true);
  expect(volta.luz.visible).toBe(false);
  for(const h of ida.hastes){
    expect(h.position.y-p.y).toBeLessThan(5.15);
    expect(Math.hypot(h.position.x-p.x,h.position.z-p.z)).toBeGreaterThan(10.85);
  }
  for(const t of s.trancas)for(const h of [t.luz,...t.hastes])h.geometry.dispose();
  mat.dispose();
});

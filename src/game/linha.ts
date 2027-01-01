// Scheduled services move through the same streets, accesses, intersections
// and runway geometry as a human driver. A ticket is a passenger seat, never
// an alternate scene. The schedule is independent of frame and clock rates.
import type { Auto } from '../actors/auto.ts';
import { clamp, lerp, smooth } from '../core/math.ts';
import { RAPIER, type Vec } from '../physics/world.ts';
import { acesso, noMundo, regiao } from '../world/mundo.ts';
import { pontoAcesso } from '../world/malha.ts';
import { caminho, TRECHO } from '../world/rodovias.ts';
import { posicaoNaRota } from '../world/leito.ts';
import type { Bilhete } from './continuidade.ts';
import type { Game } from './game.ts';

function rua(g:Game,id:string,saida:boolean) {
  const n=g.net,o=g.lay.spots.rodoviaria,portal=g.mundo.local(acesso(id)[0]);
  const inicio=saida?o:portal, final=saida?portal:o;
  const a=n.nearestLane(inicio.x,inicio.z)!,b=n.nearestLane(final.x,final.z)!;
  const r=n.route(a.lane,b.lane);
  const p:Vec[]=[],s:number[]=[];
  function add(q:Vec){
    const t=p.at(-1),d=t?Math.hypot(t.x-q.x,t.y-q.y,t.z-q.z):0;
    if(t&&d<.05)return;
    s.push((s.at(-1)??0)+d);p.push(q);
  }
  if(!saida)add(acesso(id)[0]);
  for(const lane of r){
    const l=n.lanes[lane];
    const de=lane===a.lane?a.s:0,ate=lane===b.lane?b.s:l.len;
    const ponto=(m:number)=>{
      const [x,y,z]=n.laneAt(lane,m);
      add({...noMundo(id,{x,z}),y});
    };
    for(let m=de;m<ate;m+=4)ponto(m);
    ponto(ate);
  }
  if(saida)add(acesso(id)[0]);
  const metros=s.at(-1)!;
  return {metros,ponto:(m:number)=>{
    let i=0,j=p.length-1;
    while(j-i>1){const k=(i+j)>>1;if(s[k]>m)j=k;else i=k;}
    const u=p[i],v=p[j],t=clamp((m-s[i])/(s[j]-s[i]||1),0,1);
    return {x:lerp(u.x,v.x,t),y:lerp(u.y,v.y,t),z:lerp(u.z,v.z,t)};
  }};
}

function voo(de:string,para:string) {
  const pista=(id:string)=>{
    const r=regiao(id),[a,b,z,y]=r.local.pista!;
    return {a:a+r.origem.x+24,b:b+r.origem.x-24,y:y+.04,z:z+r.origem.z};
  };
  const a=pista(de),b=pista(para),sgn=b.a>a.a?1:-1;
  const x0=sgn>0?a.a:a.b,x1=sgn>0?b.b:b.a;
  const A=a.b-a.a,B=b.b-b.a;
  const d=Math.hypot(x1-x0,b.z-a.z),l=Math.min(5500,.15*d);
  // Cubic flight path aligned with the centreline on takeoff and touchdown.
  const ini=x0+sgn*A,fim=x1-sgn*B;
  const ponto=(t:number)=>{
    const r=1-t;
    return {x:r*r*r*ini+3*r*r*t*(ini+sgn*l)+3*r*t*t*(fim-sgn*l)+t*t*t*fim,z:lerp(a.z,b.z,t*t*(3-2*t))};
  };
  const s=[0];let p=ponto(0);
  for(let i=1;i<=600;i++){const q=ponto(i/600);s.push(s[i-1]+Math.hypot(p.x-q.x,p.z-q.z));p=q;}
  const metros=A+s[600]+B;
  return {metros,ponto:(m:number)=>{
    if(m<A)return {x:x0+sgn*m,y:a.y+.08*Math.max(0,m-A*.69),z:a.z};
    if(m>metros-B)return {x:x1-sgn*(metros-m),y:b.y+.08*Math.max(0,metros-m-B*.69),z:b.z};
    let i=0,j=600;
    while(j-i>1){const k=(i+j)>>1;if(s[k]>m-A)j=k;else i=k;}
    const t=(i+(m-A-s[i])/(s[j]-s[i]))/600;
    const y=Math.min(980,a.y+.08*(m-A*.69),b.y+.08*(metros-m-B*.69));
    return {...ponto(t),y};
  }};
}
export class Linha{
  readonly g:Game;
  readonly b:Bilhete;
  readonly a:Auto;
  private rota;
  private urbano?:ReturnType<typeof rua>;
  private ar?:ReturnType<typeof voo>;
  private fim=false;
  private encerrada=false;
  constructor(g:Game,b:Bilhete){
    this.g=g;this.b=b;this.rota=caminho(b.de,b.para);
    if(b.modo==='aviao')this.ar=voo(b.de,b.para);
    else if(b.etapa!=='linha')this.urbano=rua(g,b.etapa==='saida'?b.de:b.para,b.etapa==='saida');
    const p=this.ponto(b.m),q=g.mundo.local(p);
    const a=this.a=g.auto(this.ar?'tuiuiu':'circular',q.x,p.y,q.z,0,{role:'parado',tag:'linha',c1:0xf3efe2,c2:0x1a6973});
    const V=a.v,B=V.b.b;
    B.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
    for(const c of V.cols)c.setCollisionGroups(0);
    a.keep=a.locked=true;V.rail=h=>this.avancar(h);V.rpm=V.spec.idle;
    this.pose(true);
    const P=g.player;
    P.warp(q.x,p.y+.1,q.z,V.b.yaw());
    a.board(g.person('p_shirt',q.x,p.y,q.z,V.b.yaw(),{},'linha'),0);
    P.sitIn(a,1,true);a.stolen=false;
    if(g.par&&a.who.length>2)a.board(g.par.p,2);
    P.locked=true;
  }
  get metros(){
    return this.ar?.metros??this.urbano?.metros??(this.rota.metros+regiao(this.b.de).metrosAcesso+regiao(this.b.para).metrosAcesso);
  }
  private ponto(m:number):Vec{
    const {de,para}=this.b;
    m=clamp(m,0,this.metros);
    if(this.ar)return this.ar.ponto(m);
    if(this.urbano)return this.urbano.ponto(m);
    const a=regiao(de).metrosAcesso;
    if(m<a)return pontoAcesso(de,m,2*smooth(0,30,Math.min(m,a-m)));
    if(m>a+this.rota.metros){
      const x=this.metros-m;
      return pontoAcesso(para,x,-2*smooth(0,30,Math.min(x,m-a-this.rota.metros)));
    }
    const t=(m-a)%TRECHO;
    return posicaoNaRota(this.rota,m-a,5*smooth(0,75,Math.min(t,TRECHO-t)));
  }
  private pose(inicio=false){
    const v=this.a.v,B=v.b.b,m=this.b.m,p=this.ponto(m),d=this.urbano?3:6;
    const u=this.ponto(m-d),q=this.ponto(m+d);
    const ang=Math.atan2(q.x-u.x,q.z-u.z)/2,up=-Math.atan2(q.y-u.y,Math.hypot(q.x-u.x,q.z-u.z))/2;
    const c=Math.cos(ang),s=Math.sin(ang),l=Math.cos(up),h=Math.sin(up);
    const r={x:c*h,y:s*l,z:-s*h,w:c*l},t={...this.g.mundo.local(p),y:p.y+(this.ar?0:.045)};
    if(inicio){B.setTranslation(t,true);B.setRotation(r,true);v.b.read();v.b.keep();this.a.sync(1);}
    B.setNextKinematicTranslation(t);B.setNextKinematicRotation(r);
    if(this.ar)Object.assign(v,{throttle:.74,gearOut:p.y<115?1:0,airspeed:this.b.v});
    v.ground=p.y>30&&this.ar?0:3;
    v.rpm=v.spec.idle+(v.spec.red-v.spec.idle)*Math.min(.84,this.b.v/(this.ar?110:36));
  }
  private avancar(h:number){
    if(this.fim)return;
    const b=this.b,resto=this.metros-b.m;
    const naEstrada=!this.ar&&!this.urbano;
    const k=naEstrada?Math.min(b.m-regiao(b.de).metrosAcesso,resto-regiao(b.para).metrosAcesso):-1;
    const trevo=k<0?0:Math.min(k%TRECHO,TRECHO-k%TRECHO);
    const v=this.ar?Math.min(204,Math.sqrt(2.7*2*b.m+4),Math.sqrt(5.8*resto)):
      this.urbano?Math.min(10,Math.sqrt(resto*3.5+1)):Math.min(26,Math.sqrt(36+trevo*3),Math.sqrt(resto*5+25));
    const dt=h*(this.urbano?Math.min(5,b.ritmo):b.ritmo);
    b.v+=clamp(v-b.v,-3.1*dt,2.8*dt);
    const ds=Math.min(resto,Math.max(b.v,.55)*dt);
    b.m+=ds;
    for(const w of this.a.v.wheels??[])w.ang+=ds/w.d.r;
    this.pose();
    if(this.metros-b.m<.001){
      if(this.ar||b.etapa==='chegada')this.fim=true;
      else if(b.etapa==='saida'){this.urbano=undefined;b.etapa='linha';b.m=0;}
      else if(this.g.mundo.base.cidade.id===b.para){
        this.urbano=rua(this.g,b.para,false);b.etapa='chegada';b.m=0;
      }
    }
  }
  acelerar(){
    this.b.ritmo=({1:5,5:20,20:60,60:1} as Record<number,number>)[this.b.ritmo];
  }
  atualizar(dt:number){
    const g=this.g,b=this.b;
    g.player.locked=true;
    if(g.input.hits('interagir'))this.acelerar();
    if(b.ritmo>1&&!g.env.frozen)g.env.avanca((b.ritmo-1)*dt/3600);
    if(!this.fim)return false;
    this.fechar();
    const d=g.dir!,s=g.lay.spots[b.modo==='onibus'?'rodoviaria':'embarque'];
    g.player.warp(s.x,g.phys.floor(s.x,s.z,s.y+1.6)+.05,s.z,s.r);
    g.par?.join();d.way=b.alvo??null;
    if(!d.save.visitadas.includes(b.para))d.save.visitadas.push(b.para);
    const cidade=regiao(b.para).cidade;
    g.hud?.banner([cidade.nome,cidade.nome,cidade.nome],cidade.frase,'lugar');
    return true;
  }
  fechar(){
    if(this.encerrada)return;
    this.encerrada=true;
    const g=this.g,a=this.a;
    if(g.par?.p.auto===a)a.empty(g.par.p);
    if(g.player.auto===a)g.player.leave(true);
    g.player.locked=false;g.scrap(a);
  }
}

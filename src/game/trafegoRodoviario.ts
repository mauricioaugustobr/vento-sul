// Highway vehicles use the same bodies, lights and collision shapes as cars
// in town. The route and following distance stay in world metres, including
// across a change of the physics origin.
import type { Auto } from '../actors/auto.ts';
import { paint, weighted } from '../actors/looks.ts';
import { APARELHO } from '../core/aparelho.ts';
import { clamp, Rng, wrapPi } from '../core/math.ts';
import type { Car } from '../physics/car.ts';
import { ESPORTIVOS } from '../physics/esportivos.ts';
import { MODEL } from '../physics/specs.ts';
import { RAPIER, type Vec } from '../physics/world.ts';
import { naRodovia } from '../world/leito.ts';
import type { Pista } from '../world/malha.ts';
import { regiao, type Ponto } from '../world/mundo.ts';
import { TRECHO, vizinhas, type Passagem, type Rodovia } from '../world/rodovias.ts';
import type { Game } from './game.ts';

type Curva={id:string; proxima:Passagem; a:Vec; b:Vec; u:Ponto; v:Ponto; t:number};
type Motorista={
  auto:Auto; via:Rodovia; m:number; sentido:number; faixa:number;
  v:number; limite:number; trecho?:Curva; parada:number; pago?:number;
};
const leves=['marujo','pipoca','jangada','boiadeiro','vendaval','trovao','relampago'];
const esportivos=ESPORTIVOS.map(q=>[q.id,q.peso] as const);
const carga=['estradeiro','circular','carreto','boiadeiro','apressado','joaninha','hum','jangada'];
const faixas=[4,-8,-4,8];
const raio=62;
const restante=(q:Motorista)=>q.sentido>0?TRECHO-q.m:q.m;
const destino=(q:Motorista)=>q.sentido>0?q.via.b:q.via.a;
const portico=(m:number)=>m<50000?25000:75000;
const distancia=(a:Ponto,b:Ponto)=>Math.hypot(a.x-b.x,a.z-b.z);
const ponto=(q:Motorista,m=q.m)=>naRodovia(q.via,m,q.sentido*q.faixa);

// Each junction has a paved central disc. Enter and leave on the correct
// side of the new road instead of vanishing when the player reaches town.
function curva(q:Motorista):Curva{
  const id=destino(q).id, centro=regiao(id).saida;
  const a=ponto(q,q.sentido>0?TRECHO-raio:raio);
  const proxima=vizinhas(id).filter(t=>t.via!==q.via).reduce((melhor,t)=>{
    const proj=(p:Passagem)=>{
      const u=naRodovia(p.via,p.volta?TRECHO-raio:raio);
      return (u.x-centro.x)*(centro.x-a.x)+(u.z-centro.z)*(centro.z-a.z);
    };
    return proj(t)>proj(melhor)?t:melhor;
  });
  const b=naRodovia(proxima.via,proxima.volta?TRECHO-raio:raio,proxima.volta?-q.faixa:q.faixa);
  // Cubic approximation of a circular arc: shorten both handles on tight
  // turns, keeping each end tangent to its lane even at the outer offset.
  const entrada=a.yaw+(q.sentido<0?Math.PI:0),saida=b.yaw+(proxima.volta?Math.PI:0);
  const d=2*distancia(a,b)/(3*(1+Math.abs(Math.cos((saida-entrada)/2))));
  const u={x:a.x+d*Math.sin(entrada),z:a.z-d*Math.cos(entrada)};
  const v={x:b.x-d*Math.sin(saida),z:b.z+d*Math.cos(saida)};
  return {id,proxima,a,b,u,v,t:0};
}
function tangente({a,u,v,b,t:k}:Curva){
  const r=1-k;
  return {
    x:r*r*(u.x-a.x)+2*k*r*(v.x-u.x)+k*k*(b.x-v.x),
    z:r*r*(u.z-a.z)+2*k*r*(v.z-u.z)+k*k*(b.z-v.z),
  };
}

export class TrafegoRodoviario {
  /** Visual signal only. No player's bill or toll entitlement is changed. */
  readonly abertas=new Set<string>();
  private readonly g:Game;
  private readonly carros:Motorista[]=[];
  private readonly rng=new Rng(31997);
  private readonly limite:number;
  private origem?:Ponto;
  private prazo=0;
  private vez=0;
  constructor(g:Game){
    this.g=g;
    const pequeno=APARELHO.movel||g.preset.cars<=12;
    this.limite=pequeno?(APARELHO.fraco?4:6):clamp(Math.floor(g.preset.cars*.5),8,14);
  }
  private pose(q:Motorista,inicio=false){
    let p:Vec,ang:number,up=0;
    const t=q.trecho;
    if(t){
      const {a,b,u,v,t:k}=t,r=1-k,d=tangente(t);
      p={x:r*r*r*a.x+3*k*r*r*u.x+3*k*k*r*v.x+k*k*k*b.x,y:a.y,
        z:r*r*r*a.z+3*k*r*r*u.z+3*k*k*r*v.z+k*k*k*b.z};
      ang=Math.atan2(d.x,d.z);
    }else{
      const u=ponto(q);
      p=u; ang=(q.sentido>0?Math.PI:0)-u.yaw;
      up=-Math.atan(q.sentido*u.slope);
    }
    const auto=q.auto,v=auto.v as Car,B=v.b.b;
    const a=Math.cos(ang/2),b=Math.sin(ang/2),c=Math.cos(up/2),d=Math.sin(up/2);
    const rot={x:a*d,y:b*c,z:-b*d,w:a*c},pos={...this.g.mundo.local(p),y:p.y+.032};
    if(inicio){
      B.setTranslation(pos,true);B.setRotation(rot,true);v.b.read();v.b.keep();auto.sync(1);
    }
    B.setNextKinematicTranslation(pos);B.setNextKinematicRotation(rot);
    v.ground=4;
    v.rpm=v.spec.idle+(v.spec.red-v.spec.idle)*Math.min(.78,q.v/56);
    v.load=v.braking?0:.24;
    v.delta=clamp(wrapPi(ang-v.b.yaw())*7,-.42,.42);
  }
  private mover(q:Motorista,h:number){
    const v=q.auto.v as Car,g=this.g,t=q.trecho;
    let alvo=q.limite*(1-g.env.wet*.16), livre=Infinity;
    const metade=v.model.L/2;
    const seguir=(espaco:number,velocidade=0)=>{
      const d=Math.max(0,espaco);
      livre=Math.min(livre,d);
      alvo=Math.min(alvo,Math.sqrt(velocidade*velocidade+7.8*d),velocidade+Math.max(0,d-1.35*q.v)*.55);
    };
    if(!t){
      const falta=restante(q);
      if(falta<270){
        alvo=Math.min(alvo,Math.sqrt(10*10+5*Math.max(0,falta-raio)));
        const id=destino(q).id;
        const ocupado=distancia(g.mundo.posicao(),regiao(id).saida)<56||
          this.carros.some(o=>o!==q&&(o.trecho?.id===id||
            destino(o).id===id&&restante(o)<falta&&restante(o)<100));
        if(ocupado)seguir(falta-raio-10);
      }
      for(const o of this.carros){
        if(o===q||o.via!==q.via||o.sentido!==q.sentido||o.faixa!==q.faixa||o.trecho)continue;
        const d=(o.m-q.m)*q.sentido;
        if(d>0)seguir(d-metade-o.auto.v.model.L/2-3,o.v);
      }
      const m=portico(q.m), delta=(m-q.m)*q.sentido;
      if(Math.abs(delta)<240){
        const manual=q.faixa===8,dist=delta-metade-2;
        if(manual&&delta>0&&q.pago!==m){
          // A fixed barrier has no time headway. Brake to the line at
          // 2 m/s² and hold still there while the driver pays.
          const d=Math.max(0,dist);
          livre=Math.min(livre,d);
          alvo=Math.min(alvo,Math.sqrt(4*d));
          if(d<.45&&q.v<.5){
            livre=0;
            if((q.parada+=h)>1.15)q.pago=m;
          }
        }else if(delta>-15)alvo=Math.min(alvo,Math.sqrt(95+5*Math.max(0,dist-10)));
      }
    }else alvo=Math.min(alvo,10);
    // Also protect a stopped player, a pedestrian, or an abandoned vehicle.
    // The body stays collidable if the player hits the side or rear.
    const {p,f}=v.b;
    const evitar=(o:Vec,l:number,w:number,vel:number)=>{
      const x=o.x-p.x,z=o.z-p.z,d=x*f.x+z*f.z;
      if(d<=0||d>170||Math.abs(o.y-p.y)>3.2||Math.abs(x*f.z-z*f.x)>(w+v.model.W)/2+.36)return;
      seguir(d-metade-l/2-2.5,Math.max(0,vel));
    };
    if(!g.player.auto)evitar(g.player.pos,1,.7,0);
    for(const a of g.autos){
      if(a===q.auto||a.gone||a.tag==='rodovia'&&!t)continue;
      const b=a.v.b;
      evitar(b.p,a.v.model.L,a.v.model.W,b.v.x*f.x+b.v.z*f.z);
    }
    v.braking=alvo<q.v-.3||alvo<.5?1:0;
    q.v=Math.max(0,Math.min(livre/h,q.v+clamp(alvo-q.v,-7*h,(v.model.L>6?1.35:2.2)*h)));
    const ds=q.v*h;
    for(const w of v.wheels){w.om=q.v/w.d.r;w.ang+=ds/w.d.r;}
    if(t){
      const d=tangente(t),passo=3*Math.hypot(d.x,d.z);
      t.t+=ds/Math.max(1,passo);
      if(t.t>=1){
        q.sentido=t.proxima.volta?-1:1;q.via=t.proxima.via;
        q.m=q.sentido>0?raio:TRECHO-raio;q.trecho=undefined;
        q.pago=undefined;q.parada=0;
      }
    }else{
      q.m+=q.sentido*ds;
      if(restante(q)<=raio)q.trecho=curva(q);
    }
    this.pose(q);
  }
  private criar(pista:Pista){
    const {g,rng}=this, {via}=pista, p=g.mundo.posicao();
    const max=Math.ceil(this.limite/4);
    for(let i=0;i<8;i++){
      const lado=faixas[this.vez++%4],sentido=Math.sign(lado),faixa=Math.abs(lado);
      if(this.carros.filter(o=>o.sentido*o.faixa===lado).length>=max)continue;
      // The scheduled bus has a fixed line and uses the inner lane.
      if(g.mundo.bilhete&&faixa===4)continue;
      // Um único sorteio mantém o espaçamento e a sequência de tráfego da rodovia.
      const sorteio=rng.next(), chance=.14;
      const id=faixa!==4?carga[Math.floor(sorteio*carga.length)]
        :sorteio<chance?weighted(esportivos,()=>sorteio/chance)
        :leves[Math.floor((sorteio-chance)*leves.length/(1-chance))];
      const grande=MODEL[id].L>6;
      const frente=rng.next()<.68?-sentido:sentido;
      const d=rng.range(125,320),m0=pista.m+frente*d;
      const inicio=naRodovia(via,m0,lado),s=g.mundo.local(inicio);
      const visivel=g.pipe&&g.onScreen(s.x,inicio.y+1,s.z,5);
      const m=visivel?pista.m+frente*rng.range(grande?760:520,grande?840:630):m0;
      if(m<300||m>TRECHO-300||Math.abs(m-portico(m))<220)continue;
      if(this.carros.some(o=>o.via===via&&Math.abs(o.m-m)<(o.sentido*o.faixa===lado?95:23)))continue;
      const b=visivel?naRodovia(via,m,lado):inicio,u=g.mundo.local(b);
      if(distancia(b,p)<105||g.autos.some(a=>!a.gone&&distancia(a.v.b.p,u)<22))continue;
      const [c1,c2]=paint(id,()=>rng.next());
      const a=g.auto(id,u.x,b.y+.032,u.z,(sentido>0?Math.PI:0)-b.yaw,
        {role:'figura',tag:'rodovia',c1,c2,box:id==='estradeiro'&&rng.next()<.55});
      a.locked=a.keep=true;a.dirt=rng.next()*.45;
      const v=a.v;
      v.b.b.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased,true);
      v.engineOn=v.occupied=true;
      const limite=faixa===4?rng.range(27,32):grande?rng.range(20,23):rng.range(22,26);
      const q:Motorista={auto:a,via,m,sentido,faixa,v:limite,limite,parada:0};
      this.carros.push(q);v.rail=h=>this.mover(q,h);this.pose(q,true);
      return;
    }
  }
  atualizar(dt:number){
    const g=this.g,mundo=g.mundo,h=mundo.trecho(),p=mundo.pos;
    this.abertas.clear();
    for(let i=this.carros.length-1;i>=0;i--){
      const q=this.carros[i],a=q.auto;
      if(a.gone){this.carros.splice(i,1);continue;}
      if(this.origem!==mundo.origem)this.pose(q,true);
      const b=a.v.b.p,d=distancia(p,b);
      if(d>940||d>300&&(!g.pipe||!g.onScreen(b.x,b.y+1,b.z,6))){
        this.carros.splice(i,1);g.scrap(a);continue;
      }
      if(d<48&&!a.driver&&g.crowd.left>6)g.traffic?.driver(a);
      const m=portico(q.m),k=(m-q.m)*q.sentido;
      if(k>=-a.v.model.L/2-2&&k<16&&(q.faixa===4||q.pago===m))
        this.abertas.add(q.via.numero+'/'+m+'/'+Number(q.sentido<0));
    }
    this.origem=mundo.origem;
    if(!h||this.carros.length>=this.limite||(this.prazo-=dt)>0)return;
    this.prazo=.28+this.rng.next()*.33;
    this.criar(h);
  }
  fechar(){
    for(const q of this.carros)this.g.scrap(q.auto);
    this.carros.length=0;this.abertas.clear();this.prazo=0;this.origem=undefined;
  }
}

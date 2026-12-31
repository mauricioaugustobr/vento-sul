import {
  BufferAttribute, BufferGeometry, Color, DirectionalLight, FogExp2, Group, HemisphereLight, LineBasicMaterial,
  LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Scene, SpotLight, Vector3
} from 'three';
import { clamp, damp, Rng, smooth } from '../../core/math.ts';
import type { Game } from '../../game/game.ts';
import { altitude, trafego, type Percurso } from '../../game/percurso.ts';
import { seatsOf } from '../../actors/auto.ts';
import { MODEL, TETO } from '../../physics/specs.ts';
import { mats, U } from '../materials.ts';
import { PASS } from '../batch.ts';
import { ModelosVia } from './modelos.ts';
import { PaletaVia, pintar } from './obras.ts';
import { RodoviaVia } from './rodovia.ts';
import { PistaVia } from './voo.ts';

const branco=0xf4f2e6,azul=0x19689b;
const cor=(a:Vector3)=>new Color(a.x,a.y,a.z);
const pos=new Vector3(),alvo=new Vector3(),frente=new Vector3();

/** A single buffer of moving streaks in the air around the camera. */
class ChuvaVia {
  n=490;
  pontos=new Float32Array(this.n*6);
  gotas=new BufferAttribute(this.pontos,3);
  linhas=new LineSegments(new BufferGeometry(),new LineBasicMaterial({color:0xb9e1f3,transparent:true,opacity:.25,depthWrite:false}));
  constructor(){
    const r=new Rng(6181);
    for(let i=0;i<this.pontos.length;i+=6)this.pontos.set([r.range(-18,18),r.range(-6,18),r.range(-18,18)],i);
    this.linhas.geometry.setAttribute('position',this.gotas);
    this.linhas.frustumCulled=false;
  }
  atualizar(g:Game,c:PerspectiveCamera,v:Percurso,dt:number){
    const k=g.env.rain*(1-smooth(1100,1950,v.altura));
    this.linhas.visible=k>.01;
    if(!this.linhas.visible)return;
    const a=this.pontos, n=Math.min(this.n,Math.ceil(this.n*k)),ar=g.env.ar;
    const vx=ar.dx*ar.velocidade-frente.x*v.p.v,vz=ar.dz*ar.velocidade-frente.z*v.p.v;
    const r=.72/Math.hypot(16,vx,vz);
    for(let i=0;i<n*6;i+=6){
      a[i]=(a[i]+54+vx*dt)%36-18;
      a[i+1]=(a[i+1]+30-16*dt)%24-6;
      a[i+2]=(a[i+2]+54+vz*dt)%36-18;
      a[i+3]=a[i]+vx*r;a[i+4]=a[i+1]-16*r;a[i+5]=a[i+2]+vz*r;
    }
    this.gotas.needsUpdate=true;
    this.linhas.geometry.setDrawRange(0,n*2);this.linhas.position.copy(c.position);
  }
  fechar(){this.linhas.geometry.dispose();this.linhas.material.dispose();}
}

function sombraDeContato(){
  const mapa=pintar(128,128,c=>{
    const g=c.createRadialGradient(64,64,10,64,64,64);
    g.addColorStop(0,'#0d0f11db');g.addColorStop(.58,'#0c1014b4');g.addColorStop(1,'#10111500');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  return new MeshBasicMaterial({map:mapa,transparent:true,depthWrite:false});
}

export class CenaViagem {
  g:Game; v:Percurso;
  cena=new Scene(); cam=new PerspectiveCamera(59,1,.18,4500);
  ceu=new Mesh(new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)),mats.sky());
  nevoa=new FogExp2(0xc0cfdb,.001);
  sol=new DirectionalLight(); ambiente=new HemisphereLight(); farol=new SpotLight(0xfff2d0,0,125,.44,.77,1.48);
  chuva=new ChuvaVia();
  posicao=new Group(); principal=new Group(); estrada:RodoviaVia|PistaVia;
  rodando=new Map<string,Group>();
  modelos=new ModelosVia();paleta=new PaletaVia();
  sombra=sombraDeContato(); base=new PlaneGeometry();
  sombraMeu:Mesh; freios=new MeshBasicMaterial({color:0x991509});
  luzes:Mesh[]=[];
  aviao:boolean;bus:boolean;economico:boolean;pronto=false;erro='';fechada=false;
  private sombrasAnteriores:boolean;
  private assentos;
  private ocupantes:Uint8Array;
  private anterior=-1;
  private tremor=0;
  private altura=0;
  constructor(g:Game,v:Percurso){
    this.g=g;this.v=v;
    const p=g.pipe!,r=p.r,m=MODEL[v.modelo],a=v.p.carro;
    this.aviao=v.p.modo==='aviao';this.bus=v.p.modo==='onibus';this.economico=p.q.shq===0;
    this.assentos=seatsOf(v.modelo);
    this.sombrasAnteriores=r.shadowMap.enabled;
    r.shadowMap.enabled=!this.economico;
    this.sol.castShadow=r.shadowMap.enabled;
    const largura=this.aviao?68:50;
    this.sol.shadow.mapSize.setScalar(p.q.shq===2?2048:1024);
    Object.assign(this.sol.shadow.camera,{left:-largura,right:largura,top:largura,bottom:-largura,near:1,far:380});
    this.sol.shadow.camera.updateProjectionMatrix();
    this.sol.shadow.normalBias=.026;this.sol.shadow.bias=-.00021;
    this.ceu.frustumCulled=false;
    this.cena.fog=this.nevoa;
    this.cena.add(this.ceu,this.ambiente,this.sol,this.sol.target,this.farol,this.farol.target,this.posicao,this.principal);
    this.estrada=this.aviao?new PistaVia(v,this.paleta,this.modelos,this.economico):
      new RodoviaVia(v,this.paleta,this.modelos,this.economico);
    this.posicao.add(this.estrada);
    this.sombraMeu=this.contato(this.principal,v.modelo);
    this.ocupantes=g.crowd.vis.slice();
    g.crowd.vis.fill(0);
    this.cena.add(g.crowd,g.guarda);
    this.cena.add(this.chuva.linhas);
    if(!this.aviao){
      for(const s of [-1,1]){
        const luz=new Mesh(this.base,this.freios);
        luz.rotation.y=Math.PI;
        luz.scale.set(m.W*.138,.087,1);
        luz.position.set(s*m.W*.38,Math.min(m.H*.5,1.22),-m.L*.5-.017);
        this.principal.add(luz);this.luzes.push(luz);
      }
    }
    const carregar=()=>this.modelos.veiculo(this.principal,v.modelo,a?.c1??branco,a?.c2??azul,true,
      this.aviao?'arara':a?.kit,a?.box);
    void carregar().then(()=>{
      if(this.fechada)return;
      if(!this.principal.getObjectByName('body'))throw new Error('Modelo ausente '+v.modelo);
      this.pronto=true;
      this.atualizar(0);
    }).catch(e=>{
      if(this.fechada)return;
      console.warn('Transporte',e);this.erro=v.modelo;
    });
    this.atualizar(0);
  }
  contato(pai:Group,id:string){
    const m=MODEL[id],s=new Mesh(this.base,this.sombra);
    s.scale.set(m.W*1.47,m.L*1.27,1);s.rotation.x=-Math.PI/2;
    s.position.y=.047;pai.add(s);return s;
  }


  /** Use the saved outfit and the game's animated skeleton at the wheel.
   * Only the travelling pair are present in this scene. */
  private motorista(dt:number,ang:number) {
    const {g,v}=this,k=v.p.camera;
    if(this.aviao)return;
    const m=MODEL[v.modelo],a=this.principal;
    const pessoas=[g.player.me,g.par?.p];
    for(let j=0;j<pessoas.length;j++){
      const pessoa=pessoas[j],i=this.bus?j+1:j;
      if(!pessoa||!this.assentos[i])continue;
      const s=this.assentos[i],an=pessoa.an,r=an.r,R=an.ride;
      const mostra=k!==1||j!==0;
      g.crowd.vis[pessoa.slot]=mostra?1:0;
      if(!mostra)continue;
      an.body=s.body;R.seat=s.p;R.steer=i===0?m.steer??m.wheelpos??s.wheel:undefined;
      R.bars=m.bars;R.pegs=m.pegs;R.floor=m.floor;R.teto=TETO[v.modelo];R.encosto=m.encosto;
      R.helm=m.helm;R.hands=m.hands;R.grip=m.grip;R.turn=ang;R.lean=clamp(v.curva*v.p.v*v.p.v*.075,-.6,.6);
      an.update(dt,0,0,0);
      pos.fromArray(s.p).applyQuaternion(a.quaternion);
      Object.assign(r.root,{x:pos.x,y:pos.y,z:pos.z});
      a.quaternion.toArray(r.rq);
      g.crowd.put(pessoa.slot,r);
    }
    g.crowd.touch();
  }
  private trafego(){
    const {v}=this;
    const proximos=trafego(v.p,this.economico?360:640);
    for(const [id,g] of this.rodando)if(!proximos.some(q=>q.chave===id)){
      g.removeFromParent();this.rodando.delete(id);
    }
    for(const q of proximos){
      let g=this.rodando.get(q.chave);
      if(!g){
        g=new Group();
        this.contato(g,q.modelo);
        this.rodando.set(q.chave,g);this.posicao.add(g);
        void this.modelos.veiculo(g,q.modelo,q.cor,0x293342).catch(e=>console.warn(q.modelo,e));
      }
      const t=v.estrada.ponto(q.m,q.lateral),lado=q.v>0?1:-1;
      g.position.set(t.x,t.y+.018,t.z);
      g.rotation.set(-Math.atan(t.slope)*lado,(q.v>0?Math.PI:0)-t.yaw,0,'YXZ');
      this.modelos.animar(g,lado*q.m);
    }
  }

  private camera(yaw:number,dt:number) {
    const {v,cam:c,aviao:a,bus}=this,p=v.p,modelo=MODEL[v.modelo],h=v.altura;
    const modo=p.camera, eixo=this.principal.quaternion;
    let fov=58;
    // Outside cameras use the road tangent. Head and window cameras use
    // the exact body transform, including pitch on slopes and during takeoff.
    const local=(x:number,y:number,z:number)=>pos.set(x,y,z).applyQuaternion(eixo);
    const observar=(x:number,y:number,z:number)=>alvo.set(x,y,z).applyQuaternion(eixo);
    if(a){
      if(modo===0){
        local(0,11,-38);observar(0,1.74,4.8);fov=54;
      }else if(modo===1){
        local(.49,3.17,11.36);observar(.5,2.3,22.7);fov=78;
      }else if(modo===2){
        local(29,7,12);observar(0,3.16,.8);fov=57;
      }else{
        local(-1.76,3.52,3.2);observar(-11,1.65,-1.4);fov=73;
      }
    }else if(modo===1){
      if(bus){
        local(-.71,1.99,1.9);observar(-3.4,1.43,4.03);fov=71;
      }else{
        const [x,y,z]=this.assentos[0].p;
        local(x,y+.74,z+.075);observar(x,y+.32,z+8);fov=76;
      }
    }else{
      const dist=Math.min(17,modelo.L*.77+4.45);
      const altura=Math.max(1.52,modelo.H);
      const inclina=frente.y;
      const distPraca=v.distancia;
      const ler=1-smooth(0,60,distPraca);
      if(modo===0){
        const dy=altura+.97+dist*.091+ler*.46;
        pos.set(0,dy-dist*inclina,dist);
        alvo.set(0,altura*.47+inclina*6+ler*.44,-6);
        fov=(bus?56:58)+smooth(20,53,p.v)*5;
      }else if(modo===2){
        pos.set(4.33,altura*.87+1.3,-dist*.82);alvo.set(0,altura*.45,.96);fov=57;
      }else{
        pos.set(0,altura+11.7,dist*1.5);alvo.set(0,2,-11);fov=66;
      }
      pos.applyAxisAngle(UP,-yaw);alvo.applyAxisAngle(UP,-yaw);
    }
    const k=modo===this.anterior&&dt>0?damp(18,dt*Math.min(p.ritmo,4)):1;
    this.anterior=modo;
    if(modo===1||a)c.position.copy(pos);else c.position.lerp(pos,k);
    if(this.tremor>.0001){
      c.position.y+=Math.sin(this.g.time*61)*this.tremor;
      c.position.x+=Math.sin(this.g.time*33)*this.tremor*.44;
    }
    c.up.set(0,1,0);
    if(modo===1||a&&modo===3)c.up.applyQuaternion(eixo);
    c.lookAt(alvo);c.fov=fov;
    c.aspect=this.g.pipe!.size.x/this.g.pipe!.size.y;
    c.near=a?Math.max(modo===1?.095:.39,Math.min(2.5,h*.001)):modo===1?.055:.18;
    c.far=a?(this.economico?24000:40500):4000;
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  atualizar(dt:number){
    if(this.fechada)return;
    const {g,v,principal:veic,sol,ambiente,farol,cam:c,aviao:a}=this,p=v.p;
    const env=g.env,ar=env.ar,altura=v.altura;
    this.altura=altura;
    const t=v.estrada.ponto(p.m,p.x);
    const yaw=a?0:t.yaw, rolagem=a?0:clamp(Math.atan2(p.vx,Math.max(4,p.v)),-.29,.29);
    const inclinacao=a?(altitude(p.m+8,v.rota.metros)-altitude(p.m-8,v.rota.metros))/16:t.slope;
    const balanco=a?Math.sin(g.time*1.55)*.00135*ar.velocidade*smooth(0,90,altura):clamp(v.curva*p.v*p.v*.0034,-.049,.049);
    frente.set(Math.sin(yaw),inclinacao,-Math.cos(yaw)).normalize();
    const orig=this.posicao.position;
    if(a)orig.set(0,-altura,p.m);else orig.set(-t.x,-t.y-.021,-t.z);
    const arvore=env.ar.velocidade;
    this.modelos.fase.value=g.time;this.modelos.vento.value=arvore;
    this.estrada.atualizar(dt);
    const levantar=a&&p.m>782&&p.m<1710?.052*smooth(782,943,p.m)*smooth(1710,1060,p.m):0;
    const flare=a?.045*smooth(701,1020,v.falta)*smooth(1400,1070,v.falta):0;
    const arfagem=Math.atan(inclinacao)+levantar+flare;
    veic.rotation.set(-arfagem+(a?0:clamp(-v.aceleracao*.002,-.016,.022)),Math.PI-yaw-rolagem,balanco,'YXZ');
    this.sombraMeu.visible=!a||altura<2.2;
    this.sombraMeu.position.y=.046-(a?altura:0);
    this.modelos.animar(veic,p.m,-rolagem,v);
    this.motorista(dt,-rolagem);
    if(!a)this.trafego();
    this.tremor=Math.min(.18,v.tocou*.26)+(a?ar.rajada*.018:smooth(22,54,p.v)*.021);
    this.camera(yaw,dt);
    const noite=env.night,arLimpo=a?smooth(1250,2800,altura):0;
    const alto=cor(U.uAmbT.value),baixo=cor(U.uAmbB.value);
    this.nevoa.color.copy(cor(U.uHor.value)).lerp(alto,.18);
    this.nevoa.density=a?(this.economico?.000084:.000052)+(1-arLimpo)*U.uAtm.value.x*.105:
      Math.max(this.economico?.00163:.00105,U.uAtm.value.x*1.53);
    ambiente.color.copy(alto);ambiente.groundColor.copy(baixo).lerp(alto,.28);
    ambiente.intensity=3.09+noite*1.54;
    sol.color.copy(cor(U.uSunC.value));sol.intensity=2.41;
    sol.target.position.copy(frente).multiplyScalar(18);
    sol.position.copy(sol.target.position).addScaledVector(U.uSun.value,185);
    sol.castShadow=!this.economico&&altura<500&&U.uSun.value.y>.045;
    this.paleta.asfalto.roughness=.91-env.wet*.59;
    this.paleta.asfalto.color.setScalar(1-.36*env.wet);
    farol.visible=!a&&(noite>.03||env.rain>.21||env.weather==='neblina');
    farol.intensity=800*Math.max(noite,.51);
    farol.position.set(0,1.02,MODEL[v.modelo].L*.49).applyQuaternion(veic.quaternion);
    farol.target.position.set(0,-.17,26).applyQuaternion(veic.quaternion);
    this.freios.color.setHex(v.freando?0xff1922:0x9c1d16).multiplyScalar(v.freando?3.1:noite+.47);
    this.chuva.atualizar(g,c,v,dt);
  }

  desenhar(){
    const {g,cam:c}=this,p=g.pipe;
    if(!p||this.fechada)return;
    p.r.info.reset();
    U.uDive.value.set(0,0,0,0);
    const grade=p.final.uniforms.uG.value;
    grade.z=grade.w=0;
    U.uCam.value.copy(c.position);
    PASS.id=0;PASS.x=c.position.x;PASS.y=c.position.y;PASS.z=c.position.z;
    U.uIVP.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse);
    p.apresentar(this.cena,c,g.env.exposure*(1-.13*smooth(300,2500,this.altura)));
  }

  fechar(){
    if(this.fechada)return;
    this.fechada=true;
    const {g}=this;
    if(g.pipe){
      g.pipe.r.shadowMap.enabled=this.sombrasAnteriores;
      g.pipe.scene.add(g.crowd,g.guarda);
    }
    g.crowd.vis.set(this.ocupantes);
    this.ceu.geometry.dispose();this.ceu.material.dispose();
    this.sol.shadow.dispose();this.sol.dispose();
    this.estrada.fechar();this.modelos.fechar();this.chuva.fechar();
    this.paleta.fechar();this.sombra.map!.dispose();this.sombra.dispose();
    this.base.dispose();this.freios.dispose();this.farol.dispose();
    this.rodando.clear();this.cena.clear();
  }
}
const UP=new Vector3(0,1,0);

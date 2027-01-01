// The city, its exit road, junctions and interstate lanes are all ordinary
// pavement in the same Rapier world. No route or travel mode is required.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, ShaderMaterial } from 'three';
import { TAU, type V3 } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import { Mesher, T } from '../world/ground.ts';
import { marcas, naRodovia } from '../world/leito.ts';
import { REGIOES, acesso, type Ponto, type Regiao } from '../world/mundo.ts';
import { RODOVIAS, TRECHO, vizinhas, type Rodovia } from '../world/rodovias.ts';
import { StaticBatch } from './batch.ts';
import { COMMON, LIGHT } from './glsl.ts';
import { make, mats } from './materials.ts';
import { descanso, ilhas, ponte } from './pistaIlhas.ts';
import { articular, local, Sinais, type Secao } from './pistaSinais.ts';
import { MalhaVia } from './viagem/obras.ts';

const COR=new Color(0x666961);
const RAIO=65, TAM=500, CELULA=2000;
type Lote=
  | { via:Rodovia; m:number }
  | { cidade:Regiao; p:Secao[]; fim:number }
  | { trevo:Regiao };
type Item={lote:Lote;centro:Ponto};
type Carregado={perto:boolean; trancas:Sinais['trancas']; lampadas:V3[]; descartar:(()=>void)[]};
const indice=new Map<number,Item[]>();
const chave=(x:number,z:number)=>x*4096+z;
const distancia=(a:Ponto,b:Ponto)=>Math.hypot(a.x-b.x,a.z-b.z);
const relativo=(p:Secao,o:Ponto):Secao=>({...p,x:p.x-o.x,z:p.z-o.z});

/** Build a compact broad phase from the atlas kilometre marks. Exact
 * ten-metre geometry is only evaluated when approaching a road. */
function indexar() {
  const insere=(centro:Ponto,lote:Lote)=>{
    const k=chave(Math.floor(centro.x/CELULA),Math.floor(centro.z/CELULA));
    let lista=indice.get(k);
    if(!lista)indice.set(k,lista=[]);
    lista.push({centro,lote});
  };
  for(const via of RODOVIAS){
    const km=marcas(via);
    for(let m=0;m<TRECHO;m+=TAM){
      const u=(m+TAM/2)/1000, i=Math.floor(u)*2, t=u-i/2;
      insere({x:km[i]+(km[i+2]-km[i])*t,z:km[i+1]+(km[i+3]-km[i+1])*t},{via,m});
    }
  }
  for(const r of REGIOES){
    insere(r.saida,{trevo:r});
    const pontos=acesso(r.cidade.id);
    if(pontos.length<3)continue;
    let m=0;
    const fita:Secao[]=pontos.map((p,i)=>{
      const a=pontos[Math.max(0,i-1)],b=pontos[Math.min(pontos.length-1,i+1)];
      m+=Math.hypot(p.x-a.x,p.y-a.y,p.z-a.z);
      return {...p,m,yaw:Math.atan2(b.x-a.x,a.z-b.z)};
    });
    // Keep a few metres of overlap with the circular deck even when a
    // sparse sample falls just outside it on the last straight approach.
    const k=fita.findIndex(p=>m-p.m<60);
    if(k>0){
      const a=fita[k-1],b=fita[k],u=(m-60-a.m)/(b.m-a.m);
      fita.length=k;
      if(u>.001)fita.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,
        z:a.z+(b.z-a.z)*u,yaw:b.yaw,m:m-60});
    }
    for(let i=0;i<fita.length-1;){
      let j=i+1;
      while(j<fita.length-1&&fita[j].m-fita[i].m<TAM)j++;
      const p=fita.slice(i,j+1);
      insere(p[Math.floor(p.length/2)],{cidade:r,p,fim:m});
      i=j;
    }
  }
}

function asfalto(g:Mesher,a:V3,b:V3,m:number,larg:number,tipo:number) {
  const i=g.v(...a,0,1,0,-larg,m,m,tipo);
  g.v(...b,0,1,0,larg,m,m,tipo);
  if(i){g.tri(i-2,i-1,i+1);g.tri(i-2,i+1,i);}
}

/** Rapier casts are single precision. A vertical suspension probe exactly
 * along a shared edge can round outside both triangles. A staggered wearing
 * course 12 mm beneath the surface closes those submillimetre cracks.
 * Its first and last cross-sections also overlap those of adjacent chunks. */
function base(piso:Mesher,p:Secao[],largura:number) {
  const pos=piso.pos.slice(), idx=piso.idx.slice();
  for(let j=0;j<p.length;j++){
    const i=pos.length/3, d=j===0?-.06:.06;
    pos.push(...local(p[j],-largura,-.012,d),...local(p[j],largura,-.012,d));
    if(j)idx.push(i-2,i-1,i+1,i-2,i+1,i);
  }
  return {pos,idx};
}

/** Formed concrete deck with a bevel on each edge and a continuous
 * underside that is also visible from a boat. */
function tabuleiro(b:MalhaVia,a:Secao,p:Secao,l:number,via:boolean){
  const h=via?1.37:.88;
  for(const s of [-1,1]){
    b.quad(local(a,s*l,0),local(p,s*l,0),local(p,s*l,-.42),local(a,s*l,-.42),0xc3c3b9);
    b.quad(local(a,s*l,-.42),local(p,s*l,-.42),local(p,s*(l-1),-h),local(a,s*(l-1),-h),0x85877e);
  }
  b.quad(local(a,-l+1,-h),local(p,-l+1,-h),local(p,l-1,-h),local(a,l-1,-h),0x63645e);
}

/** The piers sit out at the edges of the deck, with over 20 m of clear
 * water between the footings and wide channels on either side. */
function fundacao(p:Secao,b?:MalhaVia){
  const caixas:number[][]=[];
  for(const s of [-1,1]){
    const l=11.97*s,[x,,z]=local(p,l);
    caixas.push([x,(p.y-7.4)*.5,z,1.18,(p.y+4.6)*.5,1.18,-p.yaw]);
    caixas.push([x,-2,z,1.95,3.6,1.95,-p.yaw]);
    if(b){
      b.coluna(x,-5.6,z,2.38,2.02,7.2,0x606b67);
      b.coluna(x,.71,z,2.09,2.07,.31,0xe8b438);
      b.coluna(x,1.6,z,1.39,1.16,p.y-3,0x8b9797);
      b.coluna(x,p.y-4.8,z,1.21,2.1,3.42,0xa2afad);
      b.caixa(x,p.y-1.68,z,4.25,.7,4.23,0x696d6e,p.yaw);
    }
  }
  return caixas;
}

/** Six perimeter piers keep the middle of the junction open to boats. */
function basesTrevo(r:Regiao,o:Ponto,b?:MalhaVia){
  const caixas:number[][]=[];
  for(let i=0;i<6;i++){
    const a=(i+.5)*TAU/6;
    const x=r.saida.x-o.x+45*Math.sin(a),z=r.saida.z-o.z-45*Math.cos(a);
    caixas.push([x,-1.7,z,2.65,3.35,2.65],[x,22.58,z,2.1,21.02,2.1]);
    b?.coluna(x,-5,z,3.22,2.94,6.6,0x606b67);
    b?.coluna(x,.86,z,3.06,3.04,.38,0xe8b438);
    b?.coluna(x,1.6,z,2.44,2.08,38,0x9aa4a2);
    b?.coluna(x,39.55,z,2.1,5.24,3.2,0xb3bcb8);
    b?.coluna(x,42.75,z,5.38,5.38,.87,0x747e7e);
  }
  return caixas;
}

/** Cable stays follow the actual deck, including its vertical curvature. */
function estais(b:MalhaVia,via:Rodovia,m:number,o:Ponto){
  const secao=(k:number)=>relativo({...naRodovia(via,k),m:k},o);
  const p=secao(m),azul=via.semente%2?0x296678:0x42678a;
  b.caixa(...local(p,0,26),25,1.45,1.62,azul,p.yaw);
  b.caixa(...local(p,0,26.9),25,.32,1.76,0xc5c9c8,p.yaw);
  for(const s of [-1,1]){
    const l=s*11.97;
    b.coluna(...local(p,l,-1.36),.97,.63,39.5,0xb7bebf);
    b.coluna(...local(p,l,-1.26),1.1,.98,3.4,azul);
    b.coluna(...local(p,l,36.7),.76,.74,1.7,azul);
    b.coluna(...local(p,l,38.4),.23,.23,.39,0xff4a2c);
    for(const dir of [-1,1])for(let i=1;i<=7;i++){
      const q=secao(m+dir*i*16),h=8+i*3.88;
      b.quad(local(p,l-.10,h),local(p,l+.10,h),local(q,l+.10,.52),local(q,l-.10,.52),0xd1d5d2);
      b.quad(local(p,l,h-.10),local(q,l,.42),local(q,l,.62),local(p,l,h+.10),0x8e979a);
    }
  }
}

/** A visible keeper strip below the steel rail prevents the thin collision
 * mesh being missed by a wheel. The centre has no divider, allowing U-turns. */
function guarda(b:MalhaVia | undefined,g:Mesher,a:V3,p:V3) {
  const altura=(v:V3,h:number):V3=>[v[0],v[1]+h,v[2]];
  const i=g.v(...a,0,1,0,0,0,0,T.plain);
  for(const v of [p,altura(p,.84),altura(a,.84)])g.v(...v,0,1,0,0,0,0,T.plain);
  g.tri(i,i+1,i+2);g.tri(i,i+2,i+3);
  if(!b)return;
  const d=Math.hypot(p[0]-a[0],p[2]-a[2]),x=(p[0]-a[0])/d,z=(p[2]-a[2])/d;
  const apoio=(l:number,h:number):V3=>[a[0]+l*x,a[1]+h,a[2]+l*z];
  const ref=(l:number,h:number):V3=>[a[0]+l*z,a[1]+h,a[2]-l*x];
  b.quad(a,p,altura(p,.21),altura(a,.21),0x898982);
  b.quad(altura(a,.54),altura(p,.54),altura(p,.68),altura(a,.68),0x8b989e);
  b.quad(altura(a,.68),altura(p,.68),altura(p,.84),altura(a,.84),0xbec8cf);
  b.quad(apoio(-.08,.21),apoio(.08,.21),apoio(.08,.54),apoio(-.08,.54),0x717779);
  b.quad(ref(-.07,.21),ref(.07,.21),ref(.07,.84),ref(-.07,.84),0x717779);
  b.quad(ref(-.09,.84),ref(.09,.84),ref(.09,.97),ref(-.09,.97),0xffd872);
}

function trevo(r:Regiao,o:Ponto,piso:Mesher,grades:Mesher,sinais?:Sinais) {
  const b=sinais?.metal;
  const {x,z}=r.saida;
  const centro={x:x-o.x,y:45,z:z-o.z};
  const bracos=vizinhas(r.cidade.id).map(t=>({
    a:naRodovia(t.via,t.volta?TRECHO:0).yaw+(t.volta?Math.PI:0),larg:12,
  }));
  const p=acesso(r.cidade.id).at(-2);
  if(p)bracos.push({a:Math.atan2(p.x-x,z-p.z),larg:5});
  const borda=(a:number,h=0,raio=RAIO):V3=>[centro.x+raio*Math.sin(a),45+h,centro.z-raio*Math.cos(a)];
  const meio=piso.v(centro.x,45,centro.z,0,1,0,0,0,0,T.plain);
  const n=180;
  for(let i=0;i<n;i++){
    const a=i*TAU/n,j=(i+1)*TAU/n, q=borda(a),d=borda(j);
    const k=piso.v(...q,0,1,0,0,0,0,T.plain);
    piso.tri(meio,i===n-1?meio+1:k+1,k);
    if(b){
      // Painted circles rather than a raised island. A long articulated
      // vehicle has room to take any exit without a scripted turn.
      b.quad(borda(a,.015,14),borda(j,.015,14),borda(j,.015,14.22),borda(a,.015,14.22),0xe5b449);
      if(i%5<3)b.quad(borda(a,.015,37),borda(j,.015,37),borda(j,.015,37.22),borda(a,.015,37.22),0xe2dfd7);
    }
    // Remove the rim at every exit, including the narrower street entrance.
    if(bracos.some(t=>Math.cos(t.a-(a+j)/2)>0&&Math.abs(Math.sin(t.a-(a+j)/2))*RAIO<t.larg+1.8))continue;
    if(sinais&&i%12===0)sinais.poste({...centro,m:0,yaw:a-Math.PI/2},RAIO-.24);
    guarda(b,grades,q,d);
    b?.quad(q,d,borda(j,-1.4),borda(a,-1.4),0xcecec6);
  }
  if(b){
    const v=b.ponto([centro.x,43.6,centro.z],COR);
    for(let i=0;i<n;i++)b.ponto(borda(i*TAU/n,-1.4),COR);
    for(let i=0;i<n;i++)b.tri.push(v,v+i+1,v+((i+1)%n)+1);
  }
}

const metalVert=`
attribute vec3 color;
varying vec3 vP,vN,vC;
void main(){
  vP=(modelMatrix*vec4(position,1.)).xyz;
  vN=mat3(modelMatrix)*normal; vC=color;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`;
const metalFrag=`
precision highp float;
${COMMON}
${LIGHT}
varying vec3 vP,vN,vC;
void main(){
  Surf s; s.n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  s.a=vC*(.92+.16*texture(uDet,vec3(vP.xz*.37,1.)).b);
  s.e=s.a*step(.70,max(vC.r,vC.g))*uAtm.w*1.4;
  s.m=.12; s.r=.61-.31*uAtm.z; s.ao=1.;s.cc=0.;s.trans=0.;
  gl_FragColor=vec4(applyFog(shade(s,vP),vP),1.);
}`;
const ambiente=(m:ShaderMaterial)=>{
  const env=new ShaderMaterial({vertexShader:m.vertexShader,fragmentShader:m.fragmentShader,
    uniforms:m.uniforms,side:m.side,defines:{...m.defines,SHQ:0,NPL:0,NSL:0,PROBE:1}});
  delete env.defines.ENVMAP;
  return env;
};
function pintura(){
  const piso=mats.ground(),metal=make(metalVert,metalFrag,[],{side:DoubleSide});
  return {piso,metal,refPiso:ambiente(piso),refMetal:ambiente(metal),depth:mats.depth(),folhas:mats.depth('PLACED','LEAF')};
}
function geometria(p:Mesher) {
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(new Float32Array(p.pos),3));
  geo.setAttribute('aG',new BufferAttribute(new Float32Array(p.g),4));
  geo.setAttribute('acol',new BufferAttribute(new Uint8Array(p.col),4,true));
  geo.setIndex(p.idx);geo.computeVertexNormals();
  return geo;
}

// Every chunk owns its physics handles and geometry. Shared materials and
// the city's existing library of trees outlive individual chunks.
export class Pistas {
  private g:Game;
  private mat?:ReturnType<typeof pintura>;
  private ativos=new Map<Lote,Carregado>();
  private anterior?:Ponto;
  private origem?:Ponto;
  constructor(g:Game){
    this.g=g;
    if(!indice.size)indexar();
    if(g.pipe)this.mat=pintura();
  }

  private montar(lote:Lote,origem:Ponto,perto:boolean):Carregado {
    const {pipe,phys}=this.g, mat=this.mat;
    const piso=new Mesher(), grades=new Mesher(), sinais=new Sinais();
    const metal=pipe?sinais.metal:undefined;
    const descartar:(()=>void)[]=[];
    const adicionar=(m:Mesh,env?:ShaderMaterial)=>{
      if(!pipe)return;
      pipe.add(m,{depth:mat!.depth,env});
      descartar.push(()=>{pipe.remove(m);m.geometry.dispose();});
    };
    const pavimentar=(m:Mesher,tipo:'asfalto'|'grama',suporte:{pos:number[];idx:number[]}=m)=>{
      if(!m.idx.length)return;
      if(perto)descartar.push(phys.pisoTemporario(suporte.pos,suporte.idx,tipo));
      if(pipe&&mat)adicionar(new Mesh(geometria(m),mat.piso),mat.refPiso);
    };
    const solidificar=(caixas:number[][])=>{
      if(!perto)return;
      const col=phys.bloco(caixas);
      descartar.push(()=>phys.w.removeCollider(col,false));
    };

    if('trevo' in lote){
      trevo(lote.trevo,origem,piso,grades,pipe?sinais:undefined);
      solidificar(basesTrevo(lote.trevo,origem,metal));
      pavimentar(piso,'asfalto');
    }
    else {
      const via='via' in lote?lote.via:null, largura=via?12:5;
      const fim='fim' in lote?lote.fim:TRECHO;
      const amostras:Secao[]=[];
      if('via' in lote){
        for(let m=lote.m;m<=lote.m+TAM;m+=10)amostras.push(relativo({...naRodovia(lote.via,m),m},origem));
      }else for(const p of lote.p)amostras.push(relativo(p,origem));
      const area=via?descanso(amostras,via):undefined;
      const pista=via?amostras.filter(p=>p.m>=60&&p.m<=TRECHO-60):amostras;
      if('via' in lote){
        const meio=lote.m+TAM/2;
        const torre=[1250,4750].includes(Math.min(meio,TRECHO-meio))?meio:
          lote.m>7000&&lote.m<TRECHO-7000&&lote.m%3000===0?lote.m:0;
        const suporte=torre||(Math.min(meio,TRECHO-meio)<7000?meio:0);
        if(torre&&metal)estais(metal,lote.via,torre,origem);
        if(suporte)solidificar(fundacao(amostras[(suporte-lote.m)/10],metal));
      }
      if(!via&&perto&&pipe&&pista[0]?.m===0)sinais.saida(pista[0]);
      let anterior:Secao|undefined;
      const visivel=perto?pista:pista.filter((_,i)=>i%3===0||i===pista.length-1);
      for(const p of visivel){
        const d=fim-p.m;
        // Match the street paint shader. Two lanes per direction flanked
        // by paved shoulders on the highway, one lane on an access road.
        asfalto(piso,local(p,-largura),local(p,largura),p.m,via?9:5,via?T.av:T.bridge);
        if(anterior){
          const a=anterior;
          const elevado=!via||ponte(p.m);
          if(metal&&elevado)tabuleiro(metal,a,p,largura,!!via);
          if(perto&&(via||a.m>=15)&&d>=62&&(elevado||Math.sin(p.m*.008+via!.semente)>.54)){
            for(const s of [-1,1]){
              if(area&&s===area.lado&&Math.abs((p.m+a.m)/2-area.p.m)<60)continue;
              const l=(largura-.16)*s;
              guarda(metal,grades,local(a,l),local(p,l));
            }
          }
          if(perto&&mat&&pipe){
            if(via){
              sinais.rodovia(p,via,mat.metal);
              sinais.balizar(a,p);
            }
            else if('cidade' in lote){
              const r=lote.cidade;
              if(a.m<50&&p.m>=50||fim-a.m>85&&d<=85)
                sinais.arco(p,5,'SAÍDA','Rodovias  ↑','CENTRO',r.cidade.nome+'  ↑');
              if(fim-a.m>200&&d<=200)sinais.trevo(p,r.cidade,false);
              if(a.m<118&&p.m>=118||fim-a.m>345&&d<=345){
                sinais.limite(p,false,60,5);
                sinais.limite(p,true,60,5);
              }
              if(Math.floor(a.m/65)!==Math.floor(p.m/65))
                sinais.poste(p,(Math.floor(p.m/65)%2?1:-1)*4.73);
            }
          }
        }
        anterior=p;
      }
      pavimentar(piso,'asfalto',perto?base(piso,pista,largura):piso);
      if(via){
        const modelo=perto&&pipe?this.g.view.plants:undefined;
        const terra=ilhas(amostras,via,area,modelo?.pool);
        pavimentar(terra.piso,'grama');
        pavimentar(terra.patio,'asfalto');
        if(area&&perto)solidificar(sinais.descanso(area.p,area.cor,!!pipe));
        if(pipe&&modelo&&terra.lista.length){
          const verde=new StaticBatch(modelo.pool,modelo.material as ShaderMaterial,terra.lista.length,true);
          verde.fill(terra.lista);
          pipe.add(verde,{depth:mat!.folhas});
          descartar.push(()=>{pipe.remove(verde);verde.liberaTexturas();});
        }
      }
    }
    if(perto&&grades.idx.length)descartar.push(phys.pisoTemporario(grades.pos,grades.idx,'metal'));
    if(metal?.tri.length&&mat)adicionar(new Mesh(metal.geometria(),mat.metal),mat.refMetal);
    if(pipe){
      const liberar=sinais.instalar(pipe);
      if(liberar)descartar.push(liberar);
      for(const t of sinais.trancas){t.hastes.forEach(h=>adicionar(h));adicionar(t.luz);}
    }
    return {perto,trancas:sinais.trancas,lampadas:sinais.lampadas,descartar};
  }

  private liberar(l:Lote) {
    const parte=this.ativos.get(l);
    if(!parte)return;
    for(const f of parte.descartar)f();
    this.ativos.delete(l);
  }
  atualizar(origem:Ponto,abertas:ReadonlySet<string>){
    const pos=this.g.player.auto?.v.b.p??this.g.player.pos;
    const p={x:pos.x+origem.x,z:pos.z+origem.z};
    if(!this.origem||this.origem.x!==origem.x||this.origem.z!==origem.z){
      for(const l of this.ativos.keys())this.liberar(l);
      this.origem={...origem};
      this.anterior=undefined;
    }
    if(!this.anterior||distancia(p,this.anterior)>64){
      this.anterior=p;
      const ver=this.g.pipe?2900:710;
      const novos=new Set<Lote>();
      for(let i=Math.floor((p.x-ver)/CELULA);i<=Math.floor((p.x+ver)/CELULA);i++){
        for(let j=Math.floor((p.z-ver)/CELULA);j<=Math.floor((p.z+ver)/CELULA);j++){
          const lista=indice.get(chave(i,j));
          if(!lista)continue;
          for(const {lote,centro} of lista){
            const d=distancia(centro,p);
            if(d>ver)continue;
            novos.add(lote);
            const ativo=this.ativos.get(lote);
            const perto=d<(ativo?.perto?1410:1180);
            if(ativo?.perto===perto)continue;
            if(ativo)this.liberar(lote);
            this.ativos.set(lote,this.montar(lote,origem,perto));
          }
        }
      }
      for(const l of this.ativos.keys())if(!novos.has(l))this.liberar(l);
    }
    if(!this.g.pipe)return;
    const noite=this.g.env.night;
    for(const q of this.ativos.values()){
      for(const t of q.trancas){
        articular(t,abertas.has(t.id),this.g.time);
        const {x,y,z}=t.luz.position;
        if((x-pos.x)**2+(z-pos.z)**2<200*200)
          this.g.fx.glow(x,y,z,.45,t.aberta?.14:5,t.aberta?4.2:.18,.18,.76);
      }
      if(noite>.05)for(const [x,y,z] of q.lampadas){
        const d2=(x-pos.x)**2+(z-pos.z)**2;
        if(d2<390*390)this.g.fx.glow(x,y,z,1.38,4.7,3.55,2.04,noite);
        if(d2<42*42)this.g.fx.light(x,y,z,27,21*noite,17*noite,10*noite);
      }
    }
  }
  fechar(){
    for(const l of this.ativos.keys())this.liberar(l);
    if(this.mat)for(const m of Object.values(this.mat))m.dispose();
    this.mat=undefined;
  }
}

import {
  Color, DoubleSide, Group, MeshBasicMaterial, MeshLambertMaterial, RepeatWrapping
} from 'three';
import { fbm2, noise2, Rng, smooth, type V3 } from '../../core/math.ts';
import { altitude as alturaDoVoo, type Percurso } from '../../game/percurso.ts';
import { localNaRota, sigla, TRECHO } from '../../world/rodovias.ts';
import type { Destino } from '../../world/cidades/index.ts';
import { U } from '../materials.ts';
import { MalhaVia, PaletaVia, descarta, pintar, placa } from './obras.ts';
import type { ModelosVia } from './modelos.ts';

const tinta=0xe5e5d9, azul=0x2a4856, vidro=0x407888, inox=0xb5c3c6;
const SECAO=4800;

/** Ground distance runs along -Z. Each end has a 2.5 km strip, with a
 * flat safety area, a parallel taxiway and a lit approach in both directions. */
function terminal(dest:Destino,chegada:boolean,pal:PaletaVia,modelos:ModelosVia) {
  const g=new Group(), s=chegada?1:-1;
  const a=new MalhaVia(),luz=new MalhaVia(), faixa=new MalhaVia();
  const concreto=(x:number,z:number,w:number,d:number,cor:number,h=0)=>{
    const j=z-d/2,k=z+d/2;
    faixa.quad([x-w/2,h,k],[x+w/2,h,k],[x+w/2,h,j],[x-w/2,h,j],cor,w/18,d/18);
  };
  concreto(0,s*1060,76,2700,0x898b86,-.10);
  concreto(0,s*1060,56,2500,0x54585c);
  concreto(-105,s*1080,26,2330,0x696968,-.046);
  concreto(-151,s*212,128,590,0x999998,-.038);
  for(const z of [0,620,1410,2200]){
    concreto(-68,s*z,80,26,0x767775,-.044);
    concreto(-68,s*z,80,.34,0xe9bb50,-.012);
  }
  concreto(-105,s*1080,.36,2328,0xf4c629,-.021);
  for(let i=0;i<=79;i++){
    const z=(i*30-125)*s;
    for(const k of [-1,1]){
      luz.caixa(k*28.6,.25,z,.36,.36,.44,0xffeec2);
      luz.caixa(-105+k*13.2,.21,z,.35,.33,.44,0x518aff);
      if(i%4===0)luz.caixa(k*29.2,.34,z,.46,.26,.36,0xeb5653);
    }
    if(i>2&&i<77)concreto(0,z,.9,15,tinta,.021);
  }
  for(const k of [-1,1]){
    concreto(k*27.35,s*1060,.5,2500,tinta,.026);
    for(const z of [-150,2270]){
      for(let j=0;j<7;j++)concreto(k*(3.5+j*3.26),s*z,1.98,29,tinta,.027);
      for(let j=0;j<12;j++)luz.caixa(k*(1+j*2.38),.23,s*(z+(z<0?-25:25)),.58,.3,.58,0x52ffb4);
      for(let j=0;j<3;j++){
        const t=s*(z+(z<0?1:-1)*(68+j*132));
        concreto(k*12,t,4.9,28,0xefedde,.024);
        if(j!==1)concreto(k*16.6,t,1.62,27,tinta,.022);
      }
    }
    for(let j=0;j<22;j++){
      const z=s*(2340+25*j);
      luz.caixa(k*4,.32,z,4.7,.21,.62,j<7?0xec703a:0xfff8d9);
    }
  }
  // Concourse, belt of windows, projecting canopies and passenger bridges.
  a.caixa(-222,6,s*205,42,12,338,tinta);
  a.caixa(-200.8,6.4,s*205,.8,7.64,337,vidro);
  a.caixa(-211,12.7,s*205,77,1.63,355,inox);
  for(let i=0;i<=42;i++){
    const z=s*(37+i*8);
    a.caixa(-199.86,6,z,.72,12,.41,tinta);
    if(i%3===0)a.coluna(-176,0,z,.5,.28,12,inox,9);
  }
  for(let i=0;i<5;i++){
    const z=s*(77+i*65);
    a.caixa(-183,4.16,z,35,3.5,4.8,inox);
    a.coluna(-165,0,z,1.09,.95,5,tinta);
    a.caixa(-163,4.02,z,4.8,3.8,9.2,azul);
    for(const j of [-1,1])a.caixa(-184,4.3,z+2.41*j*s,35,1.2,.03,vidro);
    placa(g,-160.5,5.43,z,4.2,2.2,-Math.PI/2,'#16364d','0'+(i+1));
    if(i%2===0){
      const parado=new Group();parado.position.set(-148,.02,z-3*s);parado.rotation.y=-Math.PI*.5;
      g.add(parado);
      void modelos.veiculo(parado,'tuiuiu',0xf0efdf,i===2?0xd15032:0x215999,false,i?'arara':'jaci')
        .catch(e=>console.warn('Aeronave no pátio',e));
    }
  }
  placa(g,-171.7,14.72,s*210,112,9,-Math.PI/2,'#163f51',
    'AEROPORTO DE '+dest.nome.toUpperCase(),sigla(dest)+'    •    EMBARQUE NACIONAL',1536);
  // Tower and ground radar, with concentric galleries.
  a.coluna(-172,0,s*491,6.7,4.8,33,0xb8c4c6,22);
  for(const [y,r,t,h,cor] of [[31,5,9.6,3,tinta],[34,9.6,9.6,1.6,azul],
    [35.6,8.4,9.9,4.2,0x2c505e],[39.8,10.5,10.5,1.12,tinta],[41,1.65,.5,8,inox]])
    a.coluna(-172,y,s*491,r,t,h,cor,24);
  luz.coluna(-172,49,s*491,.5,.42,.9,0xff2d16);
  for(let i=0;i<9;i++){
    const z=s*(i*62-23),x=-85;
    a.coluna(x,0,z,.22,.12,15,inox);
    a.caixa(x,15,z,2,.22,3.8,azul);
    luz.caixa(x,14.85,z,1.89,.12,3.21,0xffebc1);
  }
  for(let j=0;j<6;j++){
    const z=s*(j*85+52);
    a.caixa(177,5.8,z,91,11.6,63,0xe4e0d9);
    a.caixa(131,4.8,z,1.13,9.6,53,j%2?0x8ca5ad:0x9a9fa2);
    // Barrel vaults over the hangars.
    for(let k=0;k<20;k++){
      const p=k*Math.PI/20,q=(k+1)*Math.PI/20;
      const t=(x:number,v:number):V3=>[x,11.6+Math.sin(v)*8.1,z+32*Math.cos(v)];
      a.quad(t(129,p),t(225,p),t(225,q),t(129,q),k%2?inox:tinta);
    }
  }
  const r=new Rng(dest.id.length*71+dest.uf.charCodeAt(0));
  for(const lado of [-1,1])for(let j=0;j<290;j++){
    const x=lado*r.range(330,1820), z=r.range(-1400,1820);
    const h=r.range(8,54)*r.range(.55,2.7), w=r.range(15,51);
    a.caixa(x,h/2-2,z,w,h+4,r.range(19,56),r.pick([0xb6b7ad,0x8e999f,0xc7c4b9,0xd7c4a7,0xbda790]));
    if(h>65){
      a.caixa(x,h+1,z,w*.63,2.6,14,0x76868b);
      luz.caixa(x,h+3,z,1,1,1,0xff472c);
    }
  }
  faixa.monta(g,pal.chao);a.monta(g,pal.solido,true);luz.monta(g,pal.luz);
  return g;
}


function lavouras() {
  const mapa=pintar(1024,1024,c=>{
    const r=new Rng(5913);
    c.fillStyle='#c6bc96';c.fillRect(0,0,1024,1024);
    for(let l=0;l<27;l++){
      let y=0;
      while(y<1024){
        const h=r.range(12,94),x=l*38;
        c.fillStyle=r.pick(['#c6cb98','#889868','#bfaa62','#627c50','#9ba768','#516445','#959964']);
        c.fillRect(x+1,y,37,h-.9);
        if(r.chance(.44)){
          c.fillStyle='#404d3521';
          for(let i=1;i<37;i+=3)c.fillRect(x+i,y,.91,h);
        }
        if(h>39&&r.chance(.18)){
          c.fillStyle=r.pick(['#467044','#8a8b49']);c.beginPath();c.arc(x+19,y+19,18,0,Math.PI*2);c.fill();
        }
        y+=h;
      }
    }
    // Tile a multi-scale field at native texel size. The broad bands trace
    // wooded valleys. Fine variations break up their edges and the crops.
    const tamanho=1024, camada=new Float32Array(tamanho*tamanho);
    for(const [n,amp] of [[5,.43],[13,.26],[37,.14],[97,.095],[243,.075]]){
      const celulas=Float32Array.from({length:n*n},()=>r.next()-.5);
      const inicio=new Uint16Array(tamanho),mistura=new Float32Array(tamanho);
      for(let i=0;i<tamanho;i++){
        const k=i*n/tamanho;
        inicio[i]=k;
        mistura[i]=smooth(0,1,k-inicio[i]);
      }
      for(let y=0;y<tamanho;y++){
        const a=inicio[y]*n,b=(inicio[y]+1)%n*n,dy=mistura[y];
        for(let x=0;x<tamanho;x++){
          const i=inicio[x],j=(i+1)%n,dx=mistura[x];
          const p=celulas[a+i]*(1-dx)+celulas[a+j]*dx;
          const q=celulas[b+i]*(1-dx)+celulas[b+j]*dx;
          camada[y*tamanho+x]+=amp*(p*(1-dy)+q*dy);
        }
      }
    }
    const img=c.getImageData(0,0,tamanho,tamanho),pixels=img.data;
    for(let i=0;i<camada.length;i++){
      const v=camada[i],grao=(r.next()-.5)*21,j=i*4;
      const bosque=smooth(-.092,-.012,v+grao*.0017),luz=.8+v*.51;
      for(let canal=0;canal<3;canal++){
        const mata=canal===0?57:canal===1?86:62;
        pixels[j+canal]=pixels[j+canal]*luz*bosque+mata*(1-bosque)+grao;
      }
    }
    c.putImageData(img,0,0);
    // Dirt tracks join small scattered farm buildings along two winding roads.
    for(const [x,y] of [[195,0],[0,550]]){
      const eixo=(i:number)=>53*Math.sin(i*2*Math.PI/1024)+19*Math.sin(i*8*Math.PI/1024);
      c.beginPath();
      for(let i=0;i<=1024;i+=4)c.lineTo(x?x+eixo(i):i,y?y+eixo(i):i);
      c.strokeStyle='#4e482d99';c.lineWidth=2.6;c.stroke();
      c.strokeStyle='#c6ad7f';c.lineWidth=1.24;c.stroke();
      for(let i=14;i<1010;i+=r.range(39,118)){
        for(let k=0;k<8;k++){
          c.fillStyle=r.pick(['#955d40','#d49474','#a49781','#c1b9b1']);
          c.fillRect((x?x+eixo(i):i)+r.range(-9,11),(y?y+eixo(i):i)+r.range(-11,14),2.4,1.8);
        }
      }
    }
  });
  mapa.wrapS=mapa.wrapT=RepeatWrapping;
  return new MeshLambertMaterial({map:mapa,side:DoubleSide,vertexColors:true});
}
const cores={
  litoral:0x95b092,mata:0x588758,sertao:0xca995d,serra:0x739783,cerrado:0xada055,
};
const canal=(m:number)=>5200+Math.sin(m*.00049)*1560+Math.sin(m*.0016)*489+Math.sin(.0031*m)*269;
const largura=(m:number)=>114+Math.cos(m*.00081)*42+noise2(m/1567,4)*210;

function faixaTerrestre(i:number,v:Percurso,pal:PaletaVia,solo:MeshLambertMaterial,simples:boolean) {
  const g=new Group(),m0=i*SECAO;
  g.position.z=-m0;
  const passo=simples?400:240;
  const malha=new MalhaVia(),agua=new MalhaVia(),ruas=new MalhaVia();
  const k=simples?39:62;
  const tom=(m:number)=>{
    // A continuous tint through the junction. Both strips agree at the seam.
    const q=localNaRota(v.rota,m);
    const a=cores[v.estrada.paisagem(Math.max(0,m-TRECHO*.13)).bioma];
    const b=cores[v.estrada.paisagem(Math.min(v.rota.metros,m+TRECHO*.13)).bioma];
    return new Color(a).lerp(new Color(b),smooth(.37,.63,q.noTrecho/TRECHO)).multiplyScalar(2.05);
  };
  const altitude=(x:number,m:number)=>{
    const margem=Math.min(Math.abs(m),Math.abs(v.rota.metros-m));
    const cordilheira=fbm2(x*.000183,m*.000183,4);
    const vale=Math.abs(x-canal(m))-largura(m);
    const h=smooth(0,1740,vale)*(1450*Math.pow(smooth(.42,.86,cordilheira),2)+94*cordilheira);
    // Extend the runway plane underneath the whole airport.
    const r=Math.max(smooth(2700,5500,margem),smooth(2250,5100,Math.abs(x)));
    // Keep the interpolated triangle below the descent path even when its
    // farthest vertex lies a full terrain cell farther from the runway.
    const limite=Math.max(0,alturaDoVoo(margem-passo,v.rota.metros)-180);
    const fora=smooth(1650,4850,Math.abs(x));
    return -.55+(Math.min(h,limite+1600*fora)-65)*r;
  };
  for(const s of [-1,1]){
    const inicio=malha.pos.length/3;
    let base=inicio;
    for(let d=0;d<=SECAO;d+=passo){
      const m=m0+d, rio=canal(m), borda=rio+s*largura(m),cor=tom(m);
      for(let j=0;j<=k;j++){
        // Sample more finely around the river and the flight track.
        const t=j/k,x=borda+s*(t*.27+t*t*t*.73)*59_000;
        const h=altitude(x,m);
        const corPonto=cor.clone().multiplyScalar(.61+noise2(x/2121,m/2054)*.68);
        malha.ponto([x,h,-d],corPonto,x/9603,m/9603);
        const a=base+j;
        if(j&&d){
          const l=a-k-1;
          if(s>0)malha.face(l-1,l,a,a-1);
          else malha.face(l,l-1,a-1,a);
        }
      }
      base+=k+1;
      if(d<SECAO&&s===1){
        const z=canal(m+passo),l=largura(m+passo),w=largura(m);
        agua.quad([rio-w,-65.65,-d],[rio+w,-65.65,-d],
          [z+l,-65.65,-d-passo],[z-l,-65.65,-d-passo],0xffffff);
      }
    }
  }
  // The settlements seen along the route are at the same kilometre marks
  // as the bypasses on the ground and the national map.
  for(let m=Math.ceil(m0/TRECHO)*TRECHO;m<m0+SECAO;m+=TRECHO)if(m>=0&&m<=v.rota.metros){
    const r=new Rng(Math.abs(m/1000)+49);
    for(const s of [-1,1])for(let j=0;j<90;j++){
      const x=s*r.range(540,3300),d=m+r.range(-2500,2500);
      ruas.caixa(x,altitude(x,d)+1.7,m0-d,r.range(75,320),4,r.range(66,220),r.pick([0xbdab99,0x95918a,0xc4c5bc,0xc9aa85]));
    }
  }
  malha.monta(g,solo);agua.monta(g,pal.agua);ruas.monta(g,pal.solido);
  return g;
}

/** Layered cloud banks at flight altitude. The same cloud cover that dims
 * the city sunlight changes the density of the moving lower cloud deck. */
function nuvens() {
  const textura=pintar(512,256,c=>{
    const r=new Rng(20347);
    for(let i=0;i<147;i++){
      const x=r.range(86,426),y=r.range(88,161)+Math.abs(x-256)*.096-19;
      const rad=r.range(15,76),grad=c.createRadialGradient(x,y,0,x,y,rad);
      grad.addColorStop(0,'#ffffff6c');grad.addColorStop(.52,'#fafefe3c');grad.addColorStop(1,'#d5e2e900');
      c.fillStyle=grad;c.fillRect(x-rad,y-rad,rad*2,rad*2);
    }
  });
  return new MeshBasicMaterial({map:textura,depthWrite:false,transparent:true,side:DoubleSide,opacity:.68});
}
function banco(i:number,mat:MeshBasicMaterial) {
  const g=new Group(),r=new Rng(i*3987+531),m=new MalhaVia();
  g.position.z=-i*SECAO;
  for(let j=0;j<21;j++){
    const x=r.range(-16200,16200),y=r.range(1350,2170),z=r.range(-SECAO,0),l=r.range(1550,4950);
    const cor=0xffffff;
    // Crossed, slightly tilted layers also have a silhouette from above.
    m.quad([x-l,y,z+1040],[x+l,y,z+1040],[x+l,y+230,z-1040],[x-l,y+230,z-1040],cor);
    m.quad([x-l,y-380,z+160],[x+l,y-380,z+160],[x+l,y+650,z-140],[x-l,y+650,z-140],cor);
  }
  m.monta(g,mat);
  return g;
}

export class PistaVia extends Group {
  via:Percurso;pal:PaletaVia;simples:boolean;
  secoes=new Map<number,Group>(); bancos=new Map<number,Group>();
  inicio:Group;fim:Group;
  solo=lavouras();nevoa=nuvens();
  constructor(v:Percurso,pal:PaletaVia,modelos:ModelosVia,simples:boolean) {
    super();this.via=v;this.pal=pal;this.simples=simples;
    const cidades=v.rota.cidades;
    this.inicio=terminal(cidades[0],false,pal,modelos);
    this.fim=terminal(cidades.at(-1)!,true,pal,modelos);
    this.fim.position.z=-v.rota.metros;
    this.add(this.inicio,this.fim);
  }
  atualizar(_dt:number){
    const v=this.via,m=v.p.m,k=Math.floor(m/SECAO);
    this.inicio.visible=m<21500;
    this.fim.visible=v.falta<21500;
    this.nevoa.opacity=.38+.48*U.uCloud.value.x;
    const luz=U.uAmbT.value;
    this.nevoa.color.setRGB(luz.x,luz.y,luz.z).multiplyScalar(1.02+.36*(1-U.uAtm.value.w));
    const atras=k-(this.simples?4:7),frente=k+(this.simples?6:10);
    for(const lista of [this.secoes,this.bancos])for(const [i,g] of lista)
      if(i<atras||i>frente){descarta(g);lista.delete(i);}
    for(let i=atras;i<=frente;i++){
      if(!this.secoes.has(i)){
        const g=faixaTerrestre(i,v,this.pal,this.solo,this.simples);
        this.secoes.set(i,g);this.add(g);
      }
      if(!this.bancos.has(i)){
        const g=banco(i,this.nevoa);this.bancos.set(i,g);this.add(g);
      }
      this.bancos.get(i)!.position.x=U.uWind.value.x*Math.sin(U.uTime.value*.003)*950;
    }
  }
  fechar(){
    descarta(this);
    this.solo.map!.dispose();this.solo.dispose();
    this.nevoa.map!.dispose();this.nevoa.dispose();
    this.secoes.clear();this.bancos.clear();
  }
}

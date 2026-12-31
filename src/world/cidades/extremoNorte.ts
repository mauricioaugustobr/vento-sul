// A town plan in local metres. Regional character comes from the street grids,
// relief, rivers and landmark sites. Transport and the service buildings share
// access dimensions with the rest of the world.
import { fbm2, hypot, lerp, smooth, TAU, type V2 } from '../../core/math.ts';
import type { Cidade, RoadDef } from '../map.ts';
import type { Layout } from '../layout.ts';
import { aeroporto, campo, casario, predio, roda, rodoviaria, trevo, type Mix } from './comum.ts';

type Trad = readonly [string, string, string];
const texto = (s: string): Trad => [s, s, s];
type Plano = {
  id: string; nome: string; uf: string; regiao: number;
  praca: [string, string, Trad]; passeio: [string, string, Trad];
  parque: V2; trilha: string; rio: string; feira: string; ponte: string; tipo: RoadDef['bridge'];
  ruas: string[]; vias: string[]; vizinhos: string[]; comida: [string, string];
  leito: V2[]; volta: V2[]; altura: number; nivel: number;
  grade: (x: number, z: number) => V2;
  xs: number[]; zs: number[];
  paleta: number[]; clima: Cidade['clima']; folhagem: [number, number, number];
  rua: string[]; mata: Mix; densidade: number;
};
const S: V2 = [0, 1], N: V2 = [0, -1];
const rua = (n: string, c: RoadDef['c'], ...p: V2[]): RoadDef => ({ n, c, p, curve: p.length > 2 });
const casas: Mix = [['cas_a', 3], ['cas_b', 1.5], ['cas_c', 3], ['cas_d', 2], ['loj_a', .55]];
const comercio: Mix = [['loj_a', 2], ['loj_b', 1], ['loj_c', 2], ['loj_e', 1.4], ['pre_a', 1], ['pre_b', .6], ['sob_f', 1.3], ['hot_b', .22]];
const velha: Mix = [['sob_a', 2.6], ['sob_j', 1.8], ['sob_c', .75], ['sob_g', 1.9], ['sob_d', .66], ['sob_i', .48], ['cas_c', .6], ['loj_a', .58]];

function estradas(q: Plano): RoadDef[] {
  const { grade: P, xs, zs, regiao: a, parque: [u, v], nivel } = q;
  const arvore = q.ruas, eixo = q.vias;
  const ruas: RoadDef[] = [
    ...zs.map((z, i) => ({ n: arvore[i], c: i === 3 || (i === 1 && a === 4) ? 'av' : i === 2 && a === 0 ? 'pedra' : 'rua', p: xs.map(x => P(x, z)) })),
    ...xs.map((x, i) => ({ n: eixo[i], c: i === 3 || i === 4 && a >= 3 ? 'av' : 'rua', p: zs.map(z => P(x, z)) })),
    rua('Contorno ' + q.nome, 'rod', [-1283,-358],[-1110,-438],[-940,-501],[-723,-584],[-540,-604],[-310,-638],[-62,-650],[196,-666],[390,-668],[590,-644],[759,-589],[918,-478],[1007,-317],[1021,-116],[1049,119],[1145,293],[1281,350]),
    rua(eixo[3], 'av', P(xs[3],zs[0]), [-68,-394],[-95,-528],[-62,-650]),
    rua('Via da Rodoviária', 'rua', [196,-666],[196,-574],[151,-512],[74,-489],[-95,-528]),
    rua('Avenida do Aeroporto', 'rua', [390,-668],[390,-716]),
    rua('Ramal do Mirante', 'est', P(xs[0],zs[2]),[-541,-88],[-607,-166],[-654,-233],[-786,-264],[-888,-189],[-901,-31],[-835,49],[-728,62],[-671,0],[-693,-101],[-780,-128]),
    rua('Caminho das Águas', 'terra', P(xs[0],zs[5]),[-598,317],[-757,402],[-851,419],[-965,379],[-1097,308],[-1214,341]),
    rua('Acesso à ' + q.ponte,'rod',P(xs[6],zs[6]),[333,431],[336,464]),
    { n: q.ponte, c:'rod', bridge:q.tipo, walk:[1.86,1.86], p:[[336,464],[336,nivel]] },
    rua('Estrada das Castanheiras','est',[336,nivel],[305,nivel+72],[190,nivel+107],[32,nivel+118],[-120,nivel+106],[-235,nivel+139],[-368,nivel+200],[-542,nivel+215]),
  ];
  // The east road frames a different site in each town. The promenade is on
  // the side that faces the city, away from the rail yard, bastion or cliff.
  const frente = v + 59;
  ruas.push(rua('Alameda ' + q.passeio[1], 'est', P(xs[7],zs[3]), [560,65],[607,frente],[u,frente],[u+85,frente-8],[935,119],[1049,119]));
  return ruas;
}

export function cidade(q: Plano): Cidade {
  const { nome, xs, zs, grade: P, regiao: a, parque: [u,v], nivel } = q;
  const bairro = (x: number, z: number) => z < -510 ? 'Alto dos Aviadores' : z > nivel - 54 ? 'Vila das Castanheiras'
    : z > 402 ? q.rio : x > 525 ? q.passeio[1] : x < -510 ? q.trilha
    : z < -132 ? 'Nova ' + nome : Math.abs(x) < 188 && z < 188 ? 'Centro' : z > 226 ? q.feira : 'Jardim ' + q.vias[0].split(' ').at(-1);
  const relevo = (x: number, z: number, d: number) => {
    const f = fbm2(x / 243 + 37 * a, z / 219 + 11 * a, 4);
    const vila = 11.3 + 1.6 * Math.sin(x / 198 + a) + Math.cos(z / 136 + a * 2);
    let h = lerp(vila, 7 + f * (8 + a * 2), smooth(407, 768, hypot(x, z)));
    if (a === 4) h += 26 * Math.pow(.5 + .5 * Math.sin((x + .53 * z) / 38), 2) * smooth(835, 1110, z);
    const mirante = smooth(338, 48, hypot(x + 773, z + 71));
    h = lerp(h, q.altura, mirante);
    return lerp(1.2, h, smooth(12, 116, d));
  };
  const altos: Cidade['montes'] = [
    { x:-1154, z:142, r:177, h:49 + a * 9 }, { x:-978, z:-918, r:270, h:83 },
    { x:1049, z:-1003, r:208, h:39 + 7 * a }, { x:1190,z:-578,r:153,h:54 },
    { x:815,z:1184,r:211,h:a===3?146:62 }, { x:-938,z:1174,r:207,h:a===4?41:83 }
  ];
  const direita = q.grade((xs[4]+xs[5])/2,(zs[3]+zs[4])/2);
  const feira = q.grade((xs[2]+xs[3])/2,(zs[4]+zs[5])/2);
  const praca = q.grade((xs[3]+xs[4])/2,(zs[2]+zs[3])/2);
  const [px, pz] = praca, [fx,fz] = feira;
  const local = (x: number,z: number,n: string) => ({ x,z,n });
  const pic = (k: string, n: string, fato: Trad, r = 12) => ({ k, nome:texto(n), fato, r });
  const mesa = (nome: string, valor: number, vida: number) => ({ nome: texto(nome), preco:valor, vida });
  const via: V2[] = [[u+17,v+48],[u+17,v-456]];
  return {
    id:q.id, nome, costa:[], seca:true, ilha:null, rios:[{p:[...q.leito, ...q.volta], k:6}],
    margem:2, montes:altos, relevo, quadras:.41, ruas:estradas(q),
    planos:[[-215,-1000,760,-690,11,55],[146,-633,212,-588,11.3,30],
      [px-47,pz-51,px+47,pz+50,11.8,23], [u-49,v-45,u+49,v+43,14,43],
      [-804,-99,-741,-39,q.altura,28], [-203,473,223,498,1.16,18],
      [316,445,352,469,8,24],[316,nivel-4,354,nivel+29,8,23],
      ...(a===2 ? [[u-20,v-471,u+34,v+32,14,50] as [number,number,number,number,number,number]] : [])],
    // The paving follows the carved terrain, including the crossfall of
    // the access road. A laje shares its triangles with the physics world.
    lajes:[[u-39,v+29,u+39,v+37,0,'calcada']],
    pista:{x0:-180,x1:720,z:-870,w:32,y:11}, campo:null,
    lugares:{
      praca:local(px,pz,q.praca[1]), feira:local(fx,fz,q.feira), parque:local(u,v,q.passeio[1]),
      mirante:local(-773,-71,q.trilha), ponte:local(336,464,q.ponte),
      marina:local(112,498,'Marina ' + q.rio), orla:local(-62,482,q.rio),
      aeroporto:local(390,-720,'Aeroporto de '+nome), rodoviaria:local(174,-609,'Terminal Rodoviário'),
      matriz:local(...direita,'Igreja das Flores')
    },
    bairro, povo:{ Centro:'centro', [q.feira]:'velha', [q.rio]:'porto', 'Vila das Castanheiras':'vila', 'Alto dos Aviadores':'porto' },
    zonas:[{ nome:'Centro',x:px,z:pz,hx:202,hz:165 }, { nome:q.rio,x:0,z:453,hx:336,hz:48 },
      { nome:q.feira,x:fx,z:fz,hx:146,hz:65 }, { nome:'Vila das Castanheiras', x:61,z:nivel+111,hx:214,hz:77 }],
    quadraMax:28300, quadra:(x,z) => Math.abs(x-px)<57 && Math.abs(z-pz)<60 || Math.abs(x-fx)<52 && Math.abs(z-fz)<44 ? 'praca' :
      Math.abs(x) > 287 || z < -177 ? 'vila' : z > 177 || x < -111 ? 'velha' : 'centro',
    pisos:{ vila:['concrete','dirt'], velha:['sett','paver'], centro:['paver','paver'], praca:['sett','paver'] },
    rua:(x,z) => ({ antiga:z>220, rede:x<0, arvores:q.rua, quanto:.62 + .23 * q.densidade }),
    quintal:q.mata, cores:{ velha:q.paleta, casa:q.paleta, hotel:[0xffe4c2,0xefe4c6], hotel2:q.paleta },
    folha:q.folhagem, clima:q.clima, ar:a<3?1.13:.94, traz:a===2 ? ['x_norte','x_ouroalto'] : ['x_norte'],
    ...(a===2 ? {trem: {p:via, y:14.08, paradas:[69,441] as [number,number], preco:9,
      nomes:[texto(q.passeio[1]),texto('Armazém da Mata')] as [Trad,Trad], sai:['trem','armazem'] as [string,string]}} : {}),
    ...(a<3 ? {chuvaDaTarde:[15.4,17.6] as [number, number]} : {}),
    placas:{ trem:'E. F. PORTO DOS TRILHOS', nome:[q.feira, q.praca[1], q.passeio[1], q.rio, q.ponte, q.trilha],
      troca:{ 'Bar da Zefa':'Bar da '+q.uf, 'DELEGACIA DE SÃO TELMO':'DELEGACIA · '+nome.toUpperCase(),
        'AEROPORTO DE SÃO TELMO':'AEROPORTO DE '+nome.toUpperCase() },
      rumo:[[q.vizinhos[0],q.vizinhos[1]],[nome,q.ponte]] },
    sabores:[[q.uf,[fx+15,fz]],[q.vizinhos[2],[-62,446]],[q.vizinhos[3],[u+24,v+32]]],
    mesas:[{em:'cantina',nome:texto(q.feira),fala:['Tem prato do dia e suco gelado.','Try the daily special and cold juice.','Tenemos plato del día y jugo frío.'],
      pratos:[mesa(q.comida[0],24,65),mesa(q.comida[1],12,32)]}],
    passeios:[[[px-32,pz+24],[px+32,pz+24]],[[fx-27,fz+11],[fx+27,fz+11]],
      [[-158,478],[-38,478],[82,478],[184,478]], [[184,483],[-172,483]],[[u-38,v+34],[u+38,v+34]]],
    vistas:[
      {de:[px+[24,-12,-28,9,29][a],[20,19,26,15.8,23][a],pz+[33,38,35,32,43][a]],de2:[px+[-22,16,13,-21,-26][a],18,pz+37],
        para:[px,[20,26,21,21,20][a],pz-5],para2:[px,22,pz-7],fov:[53,56,48,47,54][a],hora:[7.95,16.4,15.7,9.8,17.08][a],ceu:'limpo'},
      {de:[u-(a===3?84:52),a===3?47:32,v+60],de2:[u+33,a===3?43:26,v+60],para:[u,a===3?34:20,v],para2:[u,a===3?34:19,v],fov:a===3?56:48,hora:16.6,ceu:'limpo'},
      {de:[193,29,572],de2:[246,16,609],para:[334,18,538],para2:[345,19,645],fov:58,hora:17.7,ceu:'limpo'},
      {de:[-807,q.altura+31,-66],de2:[-716,q.altura+22,-74],para:[-331,28,0],para2:[-244,26,94],fov:50,hora:8.5,ceu:'nublado'}
    ],
    postais:[
      pic('praca',q.praca[1],q.praca[2]), pic('parque',q.passeio[1],q.passeio[2]),
      pic('feira',q.feira,['Nos dias de feira, a roda começa debaixo do coreto.', 'Market days bring a dance at the bandstand.', 'Los días de feria se baila bajo el quiosco.']),
      pic('mirante',q.trilha,['Siga o ramal em curvas para ver a cidade inteira.', 'Follow the winding road for a view over town.', 'Sigue las curvas para ver toda la ciudad.']),
      pic('orla',q.rio,['A marina fica no fim do calçadão, depois dos quiosques.', 'The marina is past the kiosks, at the end of the promenade.', 'La marina está al final del paseo, detrás de los quioscos.']),
      pic('ponte',q.ponte,['Depois da ponte começa a Vila das Castanheiras.', 'Chestnut Village starts across the bridge.', 'Al otro lado del puente empieza Vila das Castanheiras.'])
    ],
    monta: l => construir(l, q, praca, feira)
  };
}


function construir(L: Layout, q: Plano, [px,pz]: V2, [fx,fz]: V2) {
  const { xs, zs, regiao:a, parque:[u,v] } = q;
  const H = Math.PI / 2, SP = L.spots;
  const ponto = (k: string, x: number, z: number, r=0, y=L.ground(x,z)) => { SP[k] = { x,y,z,r }; };
  const loja = (k: string, modelo: string, i: number, j: number, dir=S, fundo=.3, porta=3) => {
    const c = q.grade((xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2);
    predio(L,k,modelo,c[0],c[1],dir,fundo,porta);
  };
  const plantar = (n: string,x: number,z: number,s=1) => L.tryPut(n,x,z,L.rng.next()*TAU,.2,
    {list:L.plants, s, y:L.ground(x,z)-.08});
  loja('delegacia','delegacia',2,0,S,4);
  // Park inside the block: the front bumper stays clear of the public
  // sidewalk and the tyres sit on the same slab on both sides of the car.
  const patio = (x:number,z:number) => L.local(SP.delegacia,x,z);
  const [cx,cz] = patio(-22.8,-2.2);
  L.patches.push({k:'asfalto',x:cx,z:cz,r:SP.delegacia.r,tint:0xb7b8b4,
    poly:[patio(-29.45,-5.4),patio(-16.15,-5.4),patio(-16.15,.9),patio(-29.45,.9)]});
  for (let k=0;k<4;k++) {
    const [x,z] = patio(-18-k*3.2,-2.2);
    ponto('viatura'+k,x,z,SP.delegacia.r);
  }
  loja('hospital','upa',4,0,S,6);
  loja('oficina','oficina',a%2?1:6,0,S,4,5);
  loja('posto0','posto',3,0,S,1,-6);
  loja('zefa','bar',a===4?0:2,a===3?1:2,S,a===3?2:.3,a===3?1.8:3);
  loja('hotel','hot_b',a===2?5:4,a===4?1:2,S,3,2.3);
  loja('roupa1','loj_a',2,3,N);
  loja('roupa2','loj_b',5,a===2?3:2);
  loja('armas','loj_c',6,a%4+1);
  loja('matriz','igreja',4,3,N,4,4);
  loja('edificio','pre_a',3,3,N,2);
  rodoviaria(L,174,-622,0,L.ter.y(174,-622)+.02,q.paleta[0]);
  for (const [x,z] of [[px,pz],[fx,fz]]) {
    const b = L.blockAt(x,z)!;
    b.zone = 'praca';
    if (x===fx) L.patches.push({poly:b.inner,k:'pedra',x:b.cx,z:b.cz,r:0,tint:0xffffff});
  }
  casario(L,{vila:casas,velha,centro:comercio},{fim:{velha:'sob_a',centro:'loj_c',vila:'cas_b'},junto:['velha']});

  // A pedestrian square with seating and an open sight line to the monument.
  L.put(q.praca[0],px,pz-8,0);
  ponto('praca',px,pz+21,Math.PI);
  // Curved planted islands surround the plaza without crossing the line
  // of the processions, the cyclists or either stair landing.
  const jardim=(cx:number,cz:number,w:number,d:number,n:string,verde:number,ang=0)=>{
    const x=px+cx, z=pz+cz, r=ang, ct=Math.cos(r),st=Math.sin(r);
    const pos=(f:number,t:number):V2=>[x+f*ct*w*Math.cos(t)+f*st*d*Math.sin(t),z-f*st*w*Math.cos(t)+f*ct*d*Math.sin(t)];
    L.patches.push({k:'jardim',x,z,r,tint:verde,poly:Array.from({length:40},(_,k)=>pos(1,k*TAU/40))});
    if (n) plantar(n,x,z,.94);
    const qtd=Math.round(1.35*(w+d));
    for(let k=0;k<qtd;k++){
      const [u,v]=pos(.83,k*TAU/qtd);
      plantar(a===0?'mato_b':a===4?'flor_b':k%4?'flor_a':'mato_a',u,v,.63);
    }
  };
  for (const s of [-1,1]) {
    if(a===0) {
      jardim(16*s,11,10,3,'palm_b',0x99c590);
      jardim(28*s,-6,3,13,'arv_b',0x87bb82);
    } else if(a===1) {
      jardim(s*25,-10,3.6,14,'palm_a',0xa8d498);
      jardim(s*18,17,7,3,'',0xa8d498,s*.42);
    } else if(a===2){
      for(const z of [3,15]){
        jardim(s*24,z,4,4,z===3?'arv_b':'palm_b',0xb8cf8a);
        L.tryPut('banco',px+s*18,pz+z,-s*H,.2);
      }
      for(let k=0;k<5;k++) L.put('fradinho',px+s*(5+k*3),pz+13.5,0);
    }else if(a===3) {
      for(let k=0;k<3;k++) jardim(s*(11+7*k),8-k*7,5.6,2.7,k===2?'palm_a':'',0xcdd67d,s*.7);
      jardim(s*18,33,10,3,'arv_c',0xcee59a,-s*.13);
    }else{
      for(let k=0;k<3;k++) jardim(s*(9+k*8),15,2.65,5,k===2?'palm_a':'',0xd8e782);
    }
    for(let i=0;i<3;i++){
      const x=px+s*(10+i*10), z=pz+39;
      if(a!==3) plantar(q.rua[i%q.rua.length],x,z,.82);
      L.tryPut('banco',x,z-2.9,Math.PI,.15);
    }
  }
  if (a===1) {
    // Sundial. The same moving sun that lights the city throws the shadows
    // of the pillars across the long hour and short half-hour inlays.
    for (let k=0;k<48;k++) {
      const r=k*TAU/48, x=px, z=pz-8;
      const local=(s:number,d:number):V2=>[x+Math.sin(r)*d+s*Math.cos(r),z+Math.cos(r)*d-s*Math.sin(r)];
      const w=k%6===0?.48:k%2===0?.29:.14, d=k%6===0?10:k%2===0?15:18;
      L.patches.push({poly:[local(-w,d),local(w,d),local(w,20),local(-w,20)],k:'pedra',x,z,r,tint:k%6?0xe0b355:0x2b6666});
    }
  }
  for (const s of [-1,1]) {
    for(let k=-2;k<=2;k++){
      const z=pz+k*14;
      plantar(q.rua[(k+2)%q.rua.length],px+s*37,z,.91);
      L.tryPut(k%2?'lanterna':'banco',px+s*32,z,-s*H,.05);
      for (const lado of [-1,1]) plantar(k%2?'flor_b':'flor_a',px+s*35,z+lado*4.8,.85);
    }
    L.tryPut('bandeira',px+s*28,pz+15,0,.1);
  }
  // Market aisles keep both sides of the dance floor accessible.
  L.put('coreto',fx,fz-9,0);
  ponto('feira',fx,fz+10,Math.PI); ponto('cantina',fx-19,fz+5,-H);
  roda(L,fx,fz-8,9,8,3);
  for(const s of [-1,1]){
    for(let k=-4;k<=4;k++) {
      const x = fx+s*(k%2===0?23:24), z=fz+k*5;
      L.tryPut(k===1 && s===-1?'banca':'barraca',x,z,-s*H,.08,{c1:q.paleta[(k+4)%q.paleta.length]});
      if(k%2===0) plantar('palm_a',x+s*8,z,.84);
    }
    for(let i=-1;i<=1;i++) L.tryPut('banco',fx+i*6,fz+s*29,s>0?Math.PI:0,.2);
    L.dog(fx+s*14,fz+24,s*H);
  }
  L.put(q.passeio[0],u,v,a===2?-H:0);
  if(a===3){
    const p=Array.from({length:49},(_,k):V2=>[u+45*Math.sin(k*TAU/48),v+32*Math.cos(k*TAU/48)]);
    L.strips.push({kind:'trilha',p,w:2.7});
    for(let k=1;k<48;k++){
      const t=k*TAU/48;
      const x=u+40*Math.sin(t), z=v+28.5*Math.cos(t);
      L.tryPut(k%2?'ped_b':'ped_a',x,z,t,.1,{s:.9+1.3*Math.sin(t*5)**2,y:L.ter.y(x,z)-.28});
      plantar(k%4?'mato_b':'arv_f',x+3*Math.sin(t),z+1.6*Math.cos(t),.91);
    }
  }
  L.strips.push({kind:'trilha',p:[[u,v+37],[u,v+55]],w:4.4});
  ponto('parque',u,v+32,Math.PI);
  for (const s of [-1,1]) {
    for(let k=-2;k<=2;k++) {
      plantar(q.rua[0],u+s*37,v+k*12);
      L.tryPut(k%2?'lanterna':'banco',u+s*32,v+k*12,-s*H,.15);
    }
  }
  if (a===2) {
    // The historic line stays clear of the contorno and ends in the forest.
    L.strips.push({kind:'trilho',p:[[u+17,v+48],[u+17,v-456]],w:3.8,y:14.08});
    L.reserve([u+17,v-204,3,252,0]);
    for(const lado of [-1,1]){
      for(let i=0;i<3;i++) L.put('banco',u-4.5,v+lado*(6+i*4.4),H,{y:14.33});
      for(let i=0;i<2;i++) L.put(i?'barril':'caixa_g',u-2+i*2.8,v+lado*17,.14,{y:14.33});
      L.put('lixeira',u-5.5,v+lado*19,H,{y:14.33});
      L.put('banca',u-13.5,v+lado*12,-H);
    for(let n=0;n<5;n++) L.parked.push({x:u-29,y:14,z:v-19+n*5,r:H,k:'lot'});
    }
    ponto('trem',u+12,v); ponto('armazem',u+12,v-373);
    L.put('estacao_trilhos',u,v-373,H,{s:.83});
    for(let i=0;i<8;i++) L.tryPut(i%2?'caixa':'barril',u+8-i*2,v-379,0,.15);
  }
  if (a===3) {
    for(const [x,z,s] of [[-1140,112,2.4],[-1074,140,1.3],[-856,-914,2],[832,1160,2.8],[1114,-552,1.5]]) {
      L.put('mesa_serra',x,z,L.rng.next()*TAU,{s,y:L.ter.y(x,z)-9*s});
    }
  }
  if(a===0 || a===4) {
    for(const s of [-1,1]) for(let k=-4;k<=4;k++) {
      const x=u+Math.cos(k*.29)*s*22, z=v+Math.sin(k*.29)*22;
      L.tryPut(k%2?'vaso':'lanterna',x,z,0,.2);
      for(const d of [1.4,2.8]) plantar(a===4?'flor_b':'mato_a',x+s*d,z,1.12);
    }
  }
  ponto('mirante',-773,-71,H);
  L.strips.push({kind:'trilha',p:[[-780,-124],[-773,-109],[-773,-60]],w:4.1},
    {kind:'escada',p:[[-690,-68],[-736,-68]],w:3.8});
  for(const dz of [-18,-10,0,10,18]) {
    L.tryPut(dz%10!==0?'lanterna':'banco',-762,-71+dz,H,.25);
    plantar(q.rua[0],-787,-71+dz,.94);
  }
  L.put('banca',-782,-83,H); L.put('guardasol',-777,-87,0);
  ponto('ponte',320,451,H);
  // Keep the landward end of the pontoon flush with the promenade.
  ponto('orla',-62,482); ponto('marina',112,498,0,1.16);
  L.piers.push({x:112,z:498,r:0,len:44,w:3.6,y:1.15});
  ponto('lancha0',117,522,0,0);
  L.strips.push({kind:'calcada',p:[[-204,481],[222,481]],w:13},
    {kind:'madeira',p:[[112,482],[112,498]],w:3.6},
    {kind:'trilha',p:[q.grade(xs[3],zs[6]),[-62,477]],w:5});
  for(let x=-184; x<=202; x+=12) {
    plantar(a===3?'arv_c':'palm_b',x,471,.9);
    if (Math.abs(x-112)>8) L.tryPut((x+184)%24?'lanterna':'banco',x,486,0,.2);
  }
  for (let k=0;k<6;k++) {
    const x=-166+k*43;
    L.tryPut('barraca',x,474,0,.1,{c1:q.paleta[k%q.paleta.length]});
    L.tryPut('mesa',x+4,476,0,.1);
    L.tryPut('cadeira',x+4,477.2,Math.PI,.05);
    L.tryPut('guardasol',x+5,475,0,.05);
  }
  for (const x of [-50,-46,-41]) L.put('canoa',x,511,.4,{y:.04});
  trevo(L,-1110,-438,[-1,.4]); aeroporto(L);
  L.furniture(); L.bicicletario();
  campo(L,{passo:14.1,onde:(x,z,h)=>{
    if (x>-250&&x<762&&z< -683&&z> -1006 || Math.abs(x-u)<58&&Math.abs(z-v)<64 ||
        Math.abs(x)<242&&z>415&&z<503 || hypot(x+773,z+71)<67 ||
        Math.abs(z+68)<7&&x> -749&&x< -682) return -1;
    if (L.ter.shore(x,z)<57) return .19;
    return h>44 ? .34 : q.densidade;
  },arvores:()=>q.mata,baixo:[['mato_b',1],['capim_b',1],['ped_a',.25],['flor_a',.4]],pedras:['ped_b','ped_d']});
  L.courtyards(); L.entradas(); L.transformadores();
  SP.chegada = {...SP.praca};
}

// One map. Brazil, any road, the active city and all other towns share a
// camera. Opening a destination panel does not change or unload the world.
import { clamp } from '../core/math.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { CIDADE, district, outOfMap } from '../world/map.ts';
import { REGIOES, noMundo, regiao } from '../world/mundo.ts';
import { caminho, pelaVia } from '../world/rodovias.ts';
import { naRampa } from '../world/malha.ts';
import { MAPA_BRASIL, planoDeViagem } from './viagem.ts';
import { Atlas, totalKM, rodoviasKM, cidadesKM, acessosKM } from './atlas.ts';
import { Chart } from './chart.ts';
import { button, cap, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import { sprite } from './icons.ts';
import { COL, LOOK, museuPin, prefeituraPin } from './minimap.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export function mapPage(H: Hud, cidadesIniciais?:()=>void): Page {
  const g=H.g, P=g.player, titulo=H.pages.title;
  const exterior=!titulo&&g.mundo.exterior;
  const referencia=exterior?g.mundo.referencia():CIDADE.id;
  const mapa:Atlas=new Atlas((d,alvo)=>{
    if(!exterior&&d.id===CIDADE.id){aqui();return;}
    painel(true);plano.marcar(d,alvo);
  });
  mapa.exterior=exterior;
  if(!titulo)mapa.jogador(g.mundo.posicao(),Math.PI-(P.auto?.v.b.yaw()??P.me.yaw));
  if(exterior){
    mapa.trechoAtual=g.mundo.trecho();
    const p=g.mundo.posicao(),r=naRampa(p);
    if(!mapa.trechoAtual&&r&&Math.abs(p.y-r.y)<6)mapa.rampaAtual=r;
  }
  const plano=planoDeViagem(H,mapa);
  const voltar=button(icon('atras'),()=>H.pages.back(),'bk');
  voltar.setAttribute('aria-label',tr(T('Voltar','Back','Volver')));
  const direto=cidadesIniciais??(()=>H.pages.list.at(-2)?.id==='cidades'?H.pages.back():H.open2('cidades'));
  const total=h('div','km-total',h('b','',REGIOES.length+' '+tr(T('cidades','cities','ciudades'))+' · '+totalKM()),
    h('small','',rodoviasKM()+' '+tr(T('de rodovias','of highways','de carreteras'))));
  total.title='100 km '+tr(T('por trecho','per leg','por tramo'));
  const rede=h('section','rede',mapa.el,h('div','legenda',h('i'),tr(titulo?T('Origem','Origin','Origen'):T('Você está aqui','You are here','Estás aquí')),
    h('i','ponto'),tr(T('Destino','Destination','Destino')),h('span','',cidadesKM()+' '+tr(T('de vias locais','of local roads','de vías locales'))+
      ' · '+acessosKM()+' '+tr(T('de acessos','of access roads','de accesos')))));
  const aviso=h('div','legenda');
  const legenda=rede.querySelector<HTMLElement>('.legenda')!;
  const I=g.input;
  if(I.device==='gamepad'){
    aviso.append(cap(I,'andar'),tr(T('mover','move','mover')),h('kbd','','A'),
      tr(T('marcar destino','set destination','marcar destino')),h('kbd','','LT RT'),'zoom',h('kbd','','B'),tr(T('fechar','close','cerrar')));
  }else aviso.textContent=tr(I.device==='toque'?
    T('Toque num lugar para marcar o destino.','Tap a place to set the destination.','Toca un lugar para marcar el destino.'):
    T('Clique num lugar para marcar o destino e ver a rota.','Click a place to set the destination and see the route.','Haz clic en un lugar para marcar el destino y ver la ruta.'));
  rede.append(aviso);aviso.hidden=true;
  const aqui=()=>{
    painel(false);
    if(titulo)mapa.cidade(CIDADE.id);
    else if(exterior)mapa.ver(g.mundo.posicao(),mapa.trechoAtual||mapa.rampaAtual ? .08 : .009);
    else mapa.ver(g.mundo.posicao(),clamp(Math.min(mapa.W,mapa.H)/840,.42,1.1));
  };
  const painel=(visivel:boolean)=>{
    el.classList.toggle('amplo',!visivel);
    plano.el.hidden=!visivel;
    toggle.setAttribute('aria-expanded',String(visivel));
    toggle.textContent=tr(visivel?T('Ampliar mapa','Expand map','Ampliar mapa'):T('Destinos','Destinations','Destinos'));
  };
  const toggle=button('',()=>painel(!!plano.el.hidden),'btn alterna');
  const cidade=button(tr(titulo?T('Origem','Origin','Origen'):T('Minha posição','My location','Mi posición')),aqui,'btn origem');
  cidade.prepend(icon('pessoa'));
  const el=h('div','page nacional',h('header','',voltar,h('h1','',tr(MAPA_BRASIL)),total,cidade,toggle,
    button(tr(T('Seleção direta','City select','Selección directa')),direto,'btn direta')),rede,plano.el);
  painel(true);
  mapa.trecho=q=>{
    const atual=mapa.trechoAtual;
    const rota=atual?.via===q.via?caminho(referencia,q.m<atual.m?q.via.a.id:q.via.b.id):pelaVia(referencia,q.via,q.m);
    painel(true); plano.marcar(rota.cidades.at(-1)!,undefined,rota,q);
  };
  const pais=()=>{painel(true);mapa.tudo();};
  const local=!titulo&&!exterior&&g.dir?camadaLocal(H,mapa):undefined;
  if(local){
    mapa.chart=H.chart;
    rede.append(local.filtros);
  }
  let tempo=0;
  return {
    id:'mapa',el,first:'[data-first]',closed:()=>mapa.fechar(),
    key:q=>{
      const sobre=!!document.activeElement&&plano.el.contains(document.activeElement);
      if(q==='KeyB')pais();
      else if(q==='Equal'||q==='NumpadAdd')mapa.zoom(1.65);
      else if(q==='Minus'||q==='NumpadSubtract')mapa.zoom(1/1.65);
      else if(q==='KeyW'||(!sobre&&q==='ArrowUp'))mapa.mover(0,-60);
      else if(q==='KeyS'||(!sobre&&q==='ArrowDown'))mapa.mover(0,60);
      else if(q==='KeyA'||(!sobre&&q==='ArrowLeft'))mapa.mover(-60,0);
      else if(q==='KeyD'||(!sobre&&q==='ArrowRight'))mapa.mover(60,0);
      else if((q==='Enter'||q==='Space')&&plano.el.hidden)mapa.escolher(mapa.W/2,mapa.H/2);
      else return false;
      return true;
    },
    pad:b=>{
      if(b===3){pais();return true;}
      if(b===0&&plano.el.hidden){mapa.escolher(mapa.W/2,mapa.H/2);return true;}
      if(b===8){H.pages.pop();return true;}
      return false;
    },
    tick:dt=>{
      const detalhe=mapa.k>.055;
      aviso.hidden=!detalhe;legenda.hidden=detalhe;
      const pad=navigator.getGamepads&&[...navigator.getGamepads()].find(q=>q&&q.mapping==='standard');
      if(pad){
        const x=Math.abs(pad.axes[0])>.15?pad.axes[0]:0, y=Math.abs(pad.axes[1])>.15?pad.axes[1]:0;
        const z=(pad.buttons[7]?.value??0)-(pad.buttons[6]?.value??0);
        if(x||y)mapa.mover(x*dt*620,y*dt*620);
        if(z)mapa.zoom(Math.exp(z*dt*2.7));
      }
      tempo+=dt;
      if(local&&tempo>.4){
        tempo=0;
        if(mapa.k>.055) {H.gps.update(g,9,H.goal(),g.dir!.run?COL.story:COL.way);mapa.atualizar();}
      }
    }
  };
}

const ocultos=new Set<string>();

/** Local overlays retain the shops, mission markers and individual GPS
 * pins of the original city map. They use the atlas transform directly. */
function camadaLocal(H:Hud,mapa:Atlas){
  const g=H.g,D=g.dir!,P=g.player,a=P.auto,c=mapa.c,hid=ocultos,tip=h('div','mtip');
  let k=mapa.k,over:{x:number;y:number}|null=null;
  const to=(x:number,z:number)=>mapa.tela(noMundo(CIDADE.id,{x,z}));
  mapa.el.append(tip);tip.hidden=true;
  type Pin = { x: number; z: number; n: string; back: string; ink: string; name: string; big?: boolean }; const pins = (): Pin[] => {
    const o: Pin[] = [], S = D.save; if (!D.run) { for (const q of D.places) { if (hid.has(q.kind === 'garagem' ? 'garagem' : q.sabor === undefined ? 'lojas' : 'sabores')) continue; if (q.sabor !== undefined) { const got = D.sabores.has(q.sabor); o.push({ x: q.x, z: q.z, n: 'sabor', back: got ? COL.good : COL.way, ink: got ? '#fff' : COL.deep, name: tr(q.name) }); continue; } if (o.some((e) => e.x === q.x && e.z === q.z)) continue; if (q.imovel) { const own = !!S.imoveis[q.imovel.id]; o.push({ x: q.x, z: q.z, n: own ? 'garagem' : 'casa', back: own ? COL.good : COL.way, ink: own ? '#fff' : COL.deep, name: tr(q.name) + ' · ' + district(q.x, q.z) }); } else o.push({ x: q.x, z: q.z, n: q.kind, back: COL.foam, ink: COL.deep, name: tr(q.name) }); } if (!hid.has('lojas')) for (const q of g.escadas.pins()) o.push({ x: q.x, z: q.z, n: 'escada', back: q.mine ? COL.way : COL.foam, ink: COL.deep, name: tr(T('Carro com escada', 'Car with a ladder', 'Coche con escalera')) }); if (!hid.has('pipas')) for (const i of S.pipas) { const q = D.pipas.list[i]; if (q) o.push({ x: q[0], z: q[1], n: 'pipa', back: '#7d8d86', ink: '#fff', name: tr(T('Pipa encontrada', 'Kite found', 'Cometa encontrada')) }); } for (const [i, q] of D.owned) if (!q.gone && !S.garage[i]?.vaga && !hid.has('garagem')) o.push({ x: q.v.b.p.x, z: q.v.b.p.z, n: q.kind === 'moto' ? 'moto' : q.kind === 'barco' ? 'barco' : q.kind === 'aviao' ? 'aereo' : q.kind === 'heli' ? 'heli' : 'carro', back: COL.good, ink: '#fff', name: tr(T('Seu veículo', 'Your vehicle', 'Tu vehículo')) }); }
    for (const m of D.marks()) { if ((m.kind === 'corrida' || m.kind === 'entrega') && !D.run && hid.has('atividades')) continue; const l = LOOK[m.kind]; o.push({ x: m.x, z: m.z, n: l[0], back: l[1], ink: l[2], name: m.name ? tr(m.name) : tr(T('Objetivo', 'Objective', 'Objetivo')), big: m.kind === 'missao' || !!D.run }); }
    // At distant zoom levels, keep existing destinations visible and selectable.
    if (!D.run && !hid.has('lojas')) for (const pin of [prefeituraPin(g.lay.spots), museuPin(g.lay.spots)]) {
      if (pin && !o.some((q) => Math.hypot(q.x - pin.x, q.z - pin.z) * k < (q.big ? 30 : 25))) o.push(pin);
    }
    return o;
  };
  const near = (X: number, Y: number): Pin | null => { let b: Pin | null = null, bd = 20; for (const q of pins()) { const [u, v] = to(q.x, q.z), d = Math.hypot(u - X, v - Y); if (d < bd) { bd = d; b = q; } } return b; };
  mapa.local=(X,Y,p)=>{
    const q=near(X,Y),u=q?.x??p.x,v=q?.z??p.z;
    if(D.way&&Math.hypot(D.way.x-u,D.way.z-v)*k<18){
      D.way=null;g.audio?.ui('volta');
    }else if(outOfMap(u,v)<=0){
      D.way={x:u,z:v};g.audio?.ui('clica');
    }
    mapa.foco(null);H.gps.update(g,9,H.goal(),D.run?COL.story:COL.way);
  };
  mapa.aoPassar=(x,y)=>{over={x,y};if(k>.055)mapa.atualizar();};
  mapa.depois=()=>{
    k=mapa.k;
    const {W,H:HH}=mapa, t=performance.now()/1000;
    const r=regiao(CIDADE.id),[cx,cy]=mapa.tela(r.centro),m=r.local.tamanho*k/2;
    const visivel=k>.055&&cx>-m&&cy>-m&&cx<W+m&&cy<HH+m;
    filtros.hidden=!visivel;tip.hidden=true;
    if(!visivel)return;
    const L = H.gps.pts; if (L.length > 3) { c.lineJoin = c.lineCap = 'round'; for (const [w, col] of [[8, 'rgba(11,39,49,.8)'], [4.5, H.gps.colour]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < L.length; i += 2) { const [u, v] = to(L[i], L[i + 1]); if (i) c.lineTo(u, v); else c.moveTo(u, v); } c.stroke(); } }
    if (k > 0.28) Chart.names(c, to, clamp(11 + k * 9, 13, 24)); for (const q of pins()) { const [u, v] = to(q.x, q.z), S = q.big ? 34 : 25, i = sprite(q.n, q.back, q.ink, 64); if (u < -30 || v < -30 || u > W + 30 || v > HH + 30) continue; if (i.complete && i.naturalWidth) c.drawImage(i, u - S / 2, v - S / 2, S, S); else mapa.atualizar(); } if (D.way) { const [u, v] = to(D.way.x, D.way.z), i = sprite('lugar', COL.way, COL.deep, 64); if (i.complete && i.naturalWidth) c.drawImage(i, u - 17, v - 17, 34, 34); else mapa.atualizar(); }
    const [u, v] = to(P.x, P.z); c.save(); c.translate(u, v); c.beginPath(); c.arc(0, 0, 15 + Math.sin(t * 3) * 3, 0, 7); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; c.stroke(); c.rotate(Math.PI - (a ? a.v.b.yaw() : P.me.yaw)); c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(5, 2, 8, 9); c.quadraticCurveTo(0, 4, -8, 9); c.quadraticCurveTo(-5, 2, 0, -11); c.fillStyle = '#fff'; c.strokeStyle = COL.deep; c.lineWidth = 3; c.stroke(); c.fill(); c.restore();
    if (g.input.device === 'gamepad') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(W / 2, HH / 2, 9, 0, 7); c.moveTo(W / 2 - 16, HH / 2); c.lineTo(W / 2 - 5, HH / 2); c.moveTo(W / 2 + 5, HH / 2); c.lineTo(W / 2 + 16, HH / 2); c.moveTo(W / 2, HH / 2 - 16); c.lineTo(W / 2, HH / 2 - 5); c.moveTo(W / 2, HH / 2 + 5); c.lineTo(W / 2, HH / 2 + 16); c.stroke(); }
    const at = g.input.device === 'gamepad' ? { x: W / 2, y: HH / 2 } : over, q = at ? near(at.x, at.y) : null; tip.hidden = !q; if (q) { tip.textContent = q.name; const [X, Y] = to(q.x, q.z); tip.style.transform = `translate(${X}px,${Y - 24}px) translate(-50%,-100%)`; }
  };
  const sw = (key: string, t: Txt, ic: string) => { const b = button('', () => { if (hid.has(key)) hid.delete(key); else hid.add(key); b.classList.toggle('off', hid.has(key)); b.setAttribute('aria-pressed', String(!hid.has(key))); mapa.atualizar(); }, 'fl' + (hid.has(key) ? ' off' : '')); b.append(icon(ic), tr(t)); b.setAttribute('aria-pressed', String(!hid.has(key))); return b; };
  const filtros=h('div','fls',D.casa ? sw('atividades', T('Atividades', 'Activities', 'Actividades'), 'corrida') : null, sw('lojas', T('Lojas e serviços', 'Shops and services', 'Tiendas y servicios'), 'bar'), sw('garagem', T('Garagem', 'Garage', 'Garaje'), 'garagem'), D.g.lay.sabores.length ? sw('sabores', T('Sabores do Brasil', 'Flavours of Brazil', 'Sabores de Brasil'), 'sabor') : null, D.casa ? sw('pipas', T('Pipas', 'Kites', 'Cometas'), 'pipa') : null);
  filtros.hidden=true;
  return {filtros};
}

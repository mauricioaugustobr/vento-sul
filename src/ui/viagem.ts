// Where to? The map of the country, the cities that can be reached this way, and the postcard of the one in focus.
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import { url } from '../core/assets.ts';
import { CIDADE } from '../world/map.ts';
import { DESTINOS, destino, type Destino, type Modo } from '../world/cidades/index.ts';
import { RODOVIAS, TRECHO, caminho, sigla, localNaRota, type Caminho } from '../world/rodovias.ts';
import { pracas } from '../game/pedagio.ts';
import './brasil.css';
import { MODOS, parte, preso, rotas, trajeto } from '../game/viagem.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Outline of Brazil, longitude and latitude, from Oiapoque clockwise. */
const BR = '-51.6 4.3 -50.8 2.6 -49.9 1.4 -50.5 .1 -48.6 -.2 -47.9 -.6 -46.2 -1 -44.7 -1.8 -44.2 -2.6 -43.3 -2.4 -41.9 -2.8 -40.3 -2.8 -39.2 -3.2 -38.4 -3.8 -37.2 -4.8 -36.4 -5.1 -35.4 -5.2 -34.9 -6.6 -34.8 -7.6 -35 -8.8 -35.7 -9.7 -36.5 -10.5 -37.2 -11.4 -38 -12.7 -38.9 -13.4 -39.1 -14.7 -38.9 -16 -39.2 -17.4 -39.7 -18.8 -39.8 -19.8 -40.6 -20.9 -41 -22 -42 -23 -43.6 -23 -44.7 -23.4 -46.1 -23.9 -47.6 -24.8 -48.5 -25.7 -48.6 -26.8 -48.5 -27.9 -49.3 -28.8 -50.3 -30.2 -51.3 -31.6 -52.2 -32.4 -53.4 -33.7 -53.1 -32.7 -54.2 -31.8 -55.7 -30.9 -57.6 -30.2 -56.2 -28.7 -55 -27.8 -53.8 -27.1 -53.7 -26.2 -54.6 -25.6 -54.3 -24.1 -55.5 -23.9 -55.7 -22.5 -57.9 -22.1 -57.9 -20.6 -57.7 -19 -57.6 -18 -58.4 -17 -58.4 -16.3 -60.2 -16.2 -60.4 -13.8 -61.9 -13.5 -63.1 -12.6 -65 -12 -65.3 -9.9 -66.7 -9.9 -68.2 -11 -70.6 -11 -70.6 -9.6 -72.2 -9.9 -73.2 -9.3 -73.8 -7.3 -72.9 -5.3 -70.9 -4.4 -69.9 -4.2 -69.4 -1.4 -69.9 .2 -69.2 1 -69.8 1.7 -67.9 1.8 -66.9 1.2 -66 .8 -64.2 1.5 -63.4 2.2 -64.2 3.8 -62.9 3.7 -61.9 4.2 -60.2 5.2 -59.8 4.5 -59.9 2.6 -59.2 1.4 -57.3 1.9 -56 1.9 -54.6 2.3 -52.9 2.2 -51.6 4.3'.split(' ').map(Number);
const K = 10, X = (lon: number) => (lon + 75) * K, Y = (lat: number) => (6.4 - lat) * K, NS = 'http://www.w3.org/2000/svg';
const s = (t: string, a: Record<string, string | number>, ...kids: Node[]) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, String(a[k])); e.append(...kids); return e; };
export const postal = (id: string) => url(`postais/${id}.webp`);
/** Space the labels of very close neighbours without changing the actual
 * road distance. Lines, towns and the moving position share this projection. */
const offsets:Record<string,[number,number]>={
  RN:[-4,-8], PB:[7,0], PE:[6,11], AL:[-5,13], SE:[-12,17], BA:[-10,19],
  CE:[-5,5], GO:[-9,4], DF:[5,-4], ES:[7,4], ST:[4,-7], RJ:[6,4],
  SP:[-1,-5],PR:[-6,1],SC:[1,5],RS:[-8,10]
};
const xy=(d:Destino)=>{
  const [dx,dy]=offsets[sigla(d)]??[0,0];
  return [X(d.lon)+dx,Y(d.lat)+dy];
};
const pin=(d:Destino)=>xy(d).join(' ');
export function mapaBrasil(cidades: Destino[], pega?: (d: Destino) => void) {
  let p = ''; { /* rounded through the middles, so that it reads as a coast and not as a polygon */ const n = BR.length / 2 - 1, q = (i: number) => [X(BR[(i % n) * 2]), Y(BR[(i % n) * 2 + 1])]; for (let i = 0; i <= n; i++) { const a = q(i), b = q(i + 1), m = `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; p += i ? `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${m}` : `M${m}`; } } const de = destino(CIDADE.id), rota = s('path', { class: 'rota', d: '' }), pinos = new Map<string, Element>(), el = s('svg', { viewBox: '4 4 435 404', class: 'brasil' }, s('path', { class: 'terra', d: p + 'Z' }), rota) as unknown as SVGSVGElement;
  const estrada=s('g',{class:'conexoes'});
  for(const v of RODOVIAS){
    const linha=s('path',{d:'M'+pin(v.a)+'L'+pin(v.b)});
    const dica=s('title',{}); dica.textContent=v.numero+' · '+v.a.nome+' – '+v.b.nome+' · 100 km';
    linha.append(dica);estrada.append(linha);
  }
  el.insertBefore(estrada,rota);
  for (const d of cidades) {
    const [x,y]=xy(d);
    const texto=s('text',{x,y:y+3.2,'text-anchor':'middle'});texto.textContent=sigla(d);
    const dica=s('title',{});dica.textContent=d.nome+' · '+d.estado;
    const g=s('g',{class:'pino'+(d===de?' aqui':''),'aria-label':d.nome,'data-uf':sigla(d)},dica,s('circle',{cx:x,cy:y,r:9}),texto);
    if(pega)g.addEventListener('click',()=>pega(d));
    pinos.set(d.id,g);el.append(g);
  }
  const voce=s('circle',{r:5,fill:'#fff',stroke:'#102938','stroke-width':2,'pointer-events':'none'});
  let itinerario:Caminho|undefined;
  return {el,
    foco:(d:Destino|null,m?:Modo)=>{
      itinerario=d&&m!=='navio'?caminho(de.id,d.id):undefined;
      for(const [id,g] of pinos){
        g.classList.toggle('foco',id===d?.id);
        g.classList.toggle('passa',!!itinerario?.cidades.some(q=>q.id===id));
      }
      voce.remove();
      if(!d||d===de){rota.setAttribute('d','');return;}
      if(itinerario)rota.setAttribute('d','M'+itinerario.cidades.map(pin).join('L'));
      else{
        const [x0,y0]=xy(de),[x1,y1]=xy(d);
        rota.setAttribute('d','M'+pin(de)+'Q'+((x0+x1)/2-(y1-y0)*.34)+' '+((y0+y1)/2+(x1-x0)*.34)+' '+pin(d));
      }
      rota.setAttribute('class','rota '+(m??'estrada'));
    },
    posicao:(metros:number)=>{
      if(!itinerario?.trechos.length)return;
      const {t,noTrecho}=localNaRota(itinerario,metros),f=noTrecho/TRECHO;
      const [a,b]=xy(t.de),[c,d]=xy(t.para);
      voce.setAttribute('cx',String(a+(c-a)*f));voce.setAttribute('cy',String(b+(d-b)*f));
      if(!voce.parentNode)el.append(voce);
    }
  };
}
export const horas=(t:number)=>{
  const min=Math.max(1,Math.round(t*60)), h=Math.floor(min/60);
  return (h?h+' h ':'')+(min%60?min%60+' min':'');
};
const t=(a:string,b:string,c:string)=>tr(T(a,b,c));
const modos=['estrada','onibus','aviao'] as const;
const acesso={estrada:'estrada',onibus:'rodoviaria',aviao:'embarque'};
export function nacionalPage(H:Hud):Page{
  const g=H.g, de=destino(CIDADE.id), local=g.rotaBrasil;
  const todos=rotas('estrada').sort((a,b)=>caminho(de.id,a.id).metros-caminho(de.id,b.id).metros||a.nome.localeCompare(b.nome));
  const painel=h('section','plano'), nome=h('h2'), lista=h('div','locais'), f= h('img') as HTMLImageElement;
  const ficha=h('div','destinfo',f,h('div','',h('small','',t('Destino','Destination','Destino')),nome));
  const detalhe=h('div','passos'), meios=h('div','meios');
  const pontos=new Map<string,HTMLButtonElement>();
  const mapa=mapaBrasil(DESTINOS,d=>{
    if(d===de){H.pages.back();return;}
    const b=pontos.get(d.id);b?.focus();b?.scrollIntoView({block:'nearest'});seleciona(d);
  });
  const seleciona=(d:Destino)=>{
    const r=caminho(de.id,d.id);
    const taxas=pracas(r).reduce((valor,p)=>valor+p.valor,0);
    mapa.foco(d);nome.textContent=d.nome;f.src=postal(d.id);f.alt='';
    detalhe.replaceChildren(h('b','',r.metros/1000+' km'),h('span','',r.cidades.map(c=>sigla(c)).join(' → ')));
    for(const [k,q] of pontos)q.setAttribute('aria-pressed',String(k===d.id));
    meios.replaceChildren(...modos.map(m=>{
      const q=trajeto(de,d,m), a=g.lay.spots[acesso[m]];
      const lugar=m==='estrada'?t('Saída de carro','Road exit','Salida en auto'):m==='onibus'?t('Rodoviária','Bus station','Terminal de buses'):t('Aeroporto','Airport','Aeropuerto');
      const botao=button('',()=>{
        if(!a)return;
        g.rotaBrasil={modo:m,id:d.id};g.dir!.way={x:a.x,z:a.z};
        H.pages.clear();
        H.toast([lugar,lugar,lugar],fmt(T('Siga o GPS para viajar até {c}.','Follow the GPS to travel to {c}.','Sigue el GPS para viajar a {c}.'),{c:d.nome}),'mapa');
      },'meio');
      botao.disabled=!a;
      const extra=m==='estrada'?' + '+money(taxas)+' '+t('em pedágios','tolls','en peajes'):'';
      botao.append(icon(MODOS[m].ic),h('div','',h('b','',lugar),h('small','',money(q.preco)+extra+' · '+horas(q.horas))),icon('mapa'));
      return botao;
    }));
  };
  for(const d of todos) {
    const botao=button('',()=>seleciona(d),'cidade-via');
    botao.append(h('small','',sigla(d)),h('span','',d.nome),h('b','',caminho(de.id,d.id).metros/1000+' km'));
    botao.addEventListener('focus',()=>seleciona(d));
    pontos.set(d.id,botao);lista.append(botao);
  }
  const inicio=todos.find(d=>d.id===local?.id)??todos[0];
  pontos.get(inicio.id)?.setAttribute('data-first','');
  seleciona(inicio);
  painel.append(ficha,detalhe,h('p','',t('Marcar no GPS','Set GPS route','Marcar en el GPS')),meios,lista);
  const voltar=button(icon('atras'),()=>H.pages.back(),'bk');
  voltar.setAttribute('aria-label',t('Voltar','Back','Volver'));
  const el=h('div','page nacional',
    h('header','',voltar,h('h1','',t('Brasil','Brazil','Brasil')),h('span','',de.nome+' · '+sigla(de)),
      button(t('Seleção direta','City select','Selección directa'),()=>H.open2('cidades'),'btn')),
    h('section','rede',mapa.el,h('div','legenda',h('i'),t('Você está aqui','You are here','Estás aquí'),h('i','ponto'),t('Destino','Destination','Destino'),
      h('span','','100 km '+t('por trecho','per leg','por tramo')))),painel);
  return {id:'nacional',el,first:'[data-first]',key:k=>{if(k!=='KeyB')return false;H.pages.back();return true;}};
}

export function viagemPage(H: Hud, modo: Modo): Page {
  const g = H.g, M = MODOS[modo], de = destino(CIDADE.id), preferida = g.rotaBrasil?.modo === modo ? g.rotaBrasil.id : '', L = rotas(modo).sort((a,b)=>Number(b.id===preferida)-Number(a.id===preferida)||trajeto(de,a,modo).km-trajeto(de,b,modo).km), cash = h('b', 'cash2', money(g.player.money)), foto = h('img') as HTMLImageElement, legenda = h('figcaption'), cartao = h('figure', 'postal', foto, legenda), no = preso(g), rows = new Map<string, HTMLElement>(); g.player.locked = true; foto.alt = '';
  const mapa = mapaBrasil(DESTINOS, (d) => rows.get(d.id)?.focus()), foco = (d: Destino) => { mapa.foco(d, modo); foto.src = postal(d.id); legenda.replaceChildren(h('b', '', `${d.nome}, ${d.uf}`), h('span', '', modo==='navio' ? tr(d.frase):caminho(de.id,d.id).cidades.map(sigla).join(' → '))); cartao.classList.remove('vira'); void cartao.offsetWidth; cartao.classList.add('vira'); };
  const lista = h('div', 'items', ...L.map((d) => { const t = trajeto(de, d, modo), b = button('', () => { if (parte(g, d.id, modo)) for (const q of rows.values()) (q as HTMLButtonElement).disabled = true; }, 'item'); b.append(h('span', 'in', h('span', '', d.nome), h('small', '', tr(d.ver)), h('small', 'km', `${t.km} km · ${horas(t.horas)}` + (modo==='estrada' ? ' · '+money(pracas(caminho(de.id,d.id)).reduce((a,p)=>a+p.valor,0))+' '+tr(T('em pedágios','tolls','en peajes')) : ''))), h('b', 'pr', money(t.preco))); b.addEventListener('focus', () => foco(d)); b.addEventListener('pointerenter', () => foco(d)); rows.set(d.id, b); return b; }));
  const el = h('div', 'page loja viagem', h('div', 'counter', h('header', '', icon(M.ic), h('h2', '', tr(M.nome)), cash), h('p', 'greet', tr(no ?? fmt(T('Saindo de {c}. O casal vai junto.', 'Leaving {c}. You both go.', 'Saliendo de {c}. Van los dos.'), { c: de.nome }))), lista, h('div', 'btns', button(tr(T('Ficar aqui', 'Stay here', 'Quedarse aquí')), () => H.pages.back(), 'btn'))), h('div', 'atlas', mapa.el, cartao));
  if (L[0]) foco(L[0]); return { id: 'loja', el, live: false, first: '.items button', closed: () => { g.player.locked = false; } };
}

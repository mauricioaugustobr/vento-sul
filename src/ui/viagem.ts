// Where to? The map of the country, the cities that can be reached this way, and the postcard of the one in focus.
import { fmt, money, num, tr, type Txt } from '../core/i18n.ts';
import { url } from '../core/assets.ts';
import { CIDADE } from '../world/map.ts';
import { DESTINOS, destino, type Destino, type Modo } from '../world/cidades/index.ts';
import { noMundo, porto, regiao, type Ponto } from '../world/mundo.ts';
import { aeroporto, Atlas, type Marco } from './atlas.ts';
import { ruaProxima } from './folhas.ts';
import { caminho, itinerario, sigla, TRECHO, type Caminho } from '../world/rodovias.ts';
import { pracas } from '../game/pedagio.ts';
import type { Rampa } from '../world/malha.ts';
import './brasil.css';
import { rotaMar } from '../world/marAberto.ts';
import { ACESSO, MODOS, PARTIDA, parte, preso, rotas, trajeto } from '../game/viagem.ts';
import { button, h, icon } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const postal = (id: string) => url(`postais/${id}.webp`);
export const horas=(t:number)=>{
  const min=Math.max(1,Math.round(t*60)), h=Math.floor(min/60);
  return (h?h+' h ':'')+(min%60?min%60+' min':'');
};
type Meio = 'estrada'|'onibus'|'aviao'|'mar'|'pilotando';
const modos:Meio[]=['estrada','mar','pilotando','onibus','aviao'];
const nomes:Record<Meio,Txt>={
  estrada:T('Dirigir','Drive','Conducir'),
  mar:T('Navegar','Sail','Navegar'),
  pilotando:T('Pilotar','Fly','Pilotar'),
  onibus:PARTIDA.onibus,
  aviao:PARTIDA.aviao,
};
const km=(m:number)=>m>0&&m<1000?num(m)+' m':num(m/1000,m%1000===0?0:1)+' km';
type Rumo=Ponto[];
const alcance=(r:Rumo)=>r.reduce((m,p,i)=>i?m+Math.hypot(p.x-r[i-1].x,p.z-r[i-1].z):0,0);
const preco=(valor:number)=>money(valor)+' '+tr(T('em pedágios','tolls','en peajes'));
export const MAPA_BRASIL = T('Mapa do Brasil', 'Map of Brazil', 'Mapa de Brasil');

/** The reference city can lie ahead, or behind the player after a U-turn.
 * Count only the booths between this kilometre and the chosen destination. */
function pelaEstrada(r:Caminho,atual?:Marco,rampa?:Rampa){
  const de=r.cidades[0], destino=r.cidades.at(-1)!;
  const acessos=rampa&&rampa.id===destino.id?rampa.m:
    regiao(destino.id).metrosAcesso+(atual||de===destino?0:regiao(de.id).metrosAcesso-(rampa?.m??0));
  let metros=r.metros,pedagios=pracas(r);
  if(atual&&(atual.via.a===de||atual.via.b===de)){
    const {via,m}=atual;
    const desde=via.a===de?m:TRECHO-m;
    if(r.trechos[0]?.via===via){
      metros-=desde;
      pedagios=pedagios.filter(p=>p.metros>desde);
    }else{
      metros+=desde;
      const ateAqui=caminho(de.id,(via.a===de?via.b:via.a).id);
      pedagios.push(...pracas(ateAqui).filter(p=>p.metros<desde));
    }
  }
  return {metros,acessos,taxas:pedagios.reduce((total,q)=>total+q.valor,0)};
}

/** Route planner in the same viewport as local streets. A note at the
 * ticket office is only a preview. It must never change a saved game. */
export function planoDeViagem(H:Hud, mapa:Atlas) {
  const g=H.g, exterior=mapa.exterior, de=destino(exterior?g.mundo.referencia():CIDADE.id);
  const local=H.pages.title?undefined:g.rotaBrasil;
  const bilhete=H.pages.title?undefined:g.mundo.bilhete;
  const veiculo=H.pages.title?undefined:g.player.auto?.kind;
  const barco=veiculo==='barco', voando=veiculo==='aviao'||veiculo==='heli';
  const origemMar=barco?g.mundo.posicao():porto(de.id);
  const origemAr=voando?g.mundo.posicao():aeroporto(de.id);
  const canais=new Map<string,Rumo>();
  const rumoMar=(d:Destino):Rumo|undefined=>{
    if(!origemMar||!porto(d.id))return;
    if(!canais.has(d.id))canais.set(d.id,[origemMar,...rotaMar(origemMar,d.id)]);
    return canais.get(d.id);
  };
  const rumoAr=(d:Destino):Rumo=>[origemAr,aeroporto(d.id)];
  const primeiro=(d:Destino):Meio=>barco&&(exterior||rumoMar(d))?'mar':voando?'pilotando':'estrada';
  let aviso = H.pages.title
    ? T('Na partida, abra Pausa → Mapa.', 'In game, open Pause → Map.', 'En la partida, abre Pausa → Mapa.')
    : bilhete?MODOS[bilhete.modo].nome:preso(g);
  const opcoes=(exterior?DESTINOS.slice():rotas('estrada')).map(d=>{
    const mar=rumoMar(d);
    const q=pelaEstrada(caminho(de.id,d.id),mapa.trechoAtual,mapa.rampaAtual);
    const metros=barco&&mar?alcance(mar):voando?alcance(rumoAr(d)):q.metros||q.acessos;
    return {d,metros,semPorto:barco&&!mar};
  }).sort((a,b)=>Number(a.semPorto)-Number(b.semPorto)||a.metros-b.metros||a.d.nome.localeCompare(b.d.nome));
  const el=h('section','plano'), nome=h('h2'), lista=h('div','locais'), f=h('img') as HTMLImageElement;
  const subtitulo=h('small'),instrucao=h('p');
  const saida=h('div','saida-atividade');
  let atual=de;
  const zoom=button(icon('mapa'),()=>{mapa.cidade(atual.id);},'explorar');
  zoom.setAttribute('aria-label',tr(T('Ver ruas','View streets','Ver calles')));
  const ficha=h('div','destinfo',f,h('div','',subtitulo,nome),zoom);
  const detalhe=h('div','passos'), meios=h('div','meios');
  const pontos=new Map<string,HTMLButtonElement>();
  const seleciona=(d:Destino,alvo?:Ponto,rota?:Caminho,marco?:Marco)=>{
    if (!exterior&&d===de) return;
    atual=d;
    instrucao.textContent=tr(aviso??['Marcar no GPS','Set GPS route','Marcar en el GPS']);
    instrucao.classList.toggle('aviso-rota',!!aviso);
    const missao=g.dir?.run;
    saida.hidden=H.pages.title||!missao||!!missao.film;
    if(!saida.hidden&&missao){
      const texto=missao.def.side?T('Sair da atividade','Leave the activity','Dejar la actividad'):T('Sair da missão','Leave the mission','Dejar la misión');
      saida.replaceChildren(button(tr(texto),()=>{
        if(g.dir?.run!==missao)return;
        g.dir.quit();g.player.control=true;
        aviso=preso(g);
        seleciona(d,alvo,rota,marco);
      },'btn'));
    }
    const r=rota??caminho(de.id,d.id);
    const {metros,acessos,taxas}=pelaEstrada(r,mapa.trechoAtual,mapa.rampaAtual);
    const mar=rumoMar(d), ar:Rumo=alvo?[origemAr,noMundo(d.id,alvo)]:rumoAr(d);
    const principal=marco&&!exterior?'estrada':primeiro(d);
    const ver=(m:Meio)=>{
      const rumo=m==='mar'?mar:m==='pilotando'?ar:undefined;
      const terminal=m==='onibus'||m==='aviao';
      const c=terminal?caminho(de.id,d.id):r;
      mapa.foco(d,m,c,alvo,rumo);
      if(m==='mar'&&!rumo){detalhe.textContent=tr(T('Sem acesso ao mar','No sea access','Sin acceso al mar'));return;}
      const trilha=(rumo&&de!==d?[de,d]:c.cidades).map(sigla).join(' → ');
      const texto=m==='mar'?tr(nomes.mar)+' · '+trilha:rumo?tr(T('Em linha reta','Direct distance','En línea recta'))+' · '+trilha:
        exterior&&mapa.trechoAtual?mapa.trechoAtual.via.numero+' · '+trilha:trilha;
      detalhe.replaceChildren(h('b','',km(rumo?alcance(rumo):terminal?c.metros:metros||acessos)),h('span','',texto));
    };
    ver(principal);
    nome.textContent=d.nome;f.src=postal(d.id);f.alt='';
    subtitulo.classList.toggle('marcado',!!marco||!!alvo);
    subtitulo.textContent=marco?marco.via.numero+' · km '+num(marco.m/1000,1):
      alvo?(ruaProxima(d.id,alvo,35)||tr(T('Lugar marcado','Pinned location','Lugar marcado'))):tr(T('Destino','Destination','Destino'));
    for(const [k,q] of pontos)q.setAttribute('aria-pressed',String(k===d.id));
    const ordem=[principal,...modos.filter(m=>m!==principal&&(!exterior||m==='aviao'||m==='onibus'))];
    meios.replaceChildren(...ordem.map(m=>{
      const embarque=m==='onibus'||m==='aviao';
      const lugar=tr(nomes[m]);
      const disponivel=embarque?!exterior&&!!g.lay.spots[ACESSO[m]]:m==='mar'?!!mar:true;
      const botao=aviso ? h('div','meio tarifa') : button('',()=>{
        if(!disponivel)return;
        H.pages.clear();
        g.mundo.guiar(d.id,m,alvo,m==='estrada'&&r.trechos.length?r:undefined);
        H.toast([lugar,lugar,lugar],fmt(T('Siga o GPS para viajar até {c}.','Follow the GPS to travel to {c}.','Sigue el GPS para viajar a {c}.'),{c:d.nome}),'mapa');
      },'meio');
      botao.dataset.modo=m;
      if(botao instanceof HTMLButtonElement){
        botao.disabled=!disponivel;
        botao.addEventListener('focus',()=>ver(m));
        botao.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&disponivel)ver(m);});
        botao.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')ver(principal);});
      }
      const ic=m==='mar'?'barco':m==='pilotando'?(veiculo==='heli'?'heli':'aereo'):MODOS[m].ic;
      let nota:string;
      if(embarque){
        const q=trajeto(de,d,m);
        nota=disponivel?money(q.preco)+' · '+horas(q.horas):tr(T('Embarque na cidade','Board in town','Embarque en la ciudad'));
      }else if(m==='mar')nota=mar?tr(T('Barco','Boat','Barco'))+' · '+km(alcance(mar)):
        tr(T('Sem acesso ao mar','No sea access','Sin acceso al mar'));
      else if(m==='pilotando')nota=tr(T('Voo livre','Free flight','Vuelo libre'))+' · '+km(alcance(ar));
      else nota=preco(taxas)+(principal===m&&metros>0&&acessos>0?' · +'+km(acessos)+' '+tr(T('de acessos','of access roads','de accesos')):'');
      botao.append(icon(ic),h('div','',h('b','',lugar),h('small','',nota)));
      if(!aviso&&m===principal)botao.append(icon('mapa'));
      return botao;
    }));
  };
  for(const {d,metros,semPorto} of opcoes) {
    const botao=button('',()=>seleciona(d),'cidade-via');
    botao.append(h('small','',sigla(d)),h('span','',d.nome),h('b','',exterior&&semPorto?'—':km(metros)));
    botao.addEventListener('focus',()=>{if(atual!==d)seleciona(d);});
    pontos.set(d.id,botao);lista.append(botao);
  }
  const inicio=opcoes.find(({d})=>d.id===(bilhete?.para??local?.id))?.d??opcoes[0].d;
  pontos.get(inicio.id)?.setAttribute('data-first','');
  const cidades=local?.rota?.cidades, i=cidades?.indexOf(de)??-1;
  const retomar=cidades&&i>=0?itinerario(cidades.slice(i).map(d=>d.id)):undefined;
  seleciona(inicio,bilhete?.alvo??local?.alvo,retomar);
  el.append(ficha,detalhe,instrucao,saida,meios,lista);
  const marcar=(d:Destino,alvo?:Ponto,via?:Caminho,km?:Marco)=>{
    const b=pontos.get(d.id);
    b?.focus({preventScroll:true});
    seleciona(d,alvo,via,km);
    if(b)lista.scrollTop=b.offsetTop;
    el.scrollTop=0;
  };
  return {el,marcar};
}

export function viagemPage(H: Hud, modo: Modo): Page {
  const g=H.g, M=MODOS[modo], de=destino(CIDADE.id);
  const plano=g.rotaBrasil?.modo===modo?g.rotaBrasil:undefined;
  const preferida=plano?.id;
  const L=rotas(modo).sort((a,b)=>Number(b.id===preferida)-Number(a.id===preferida)||trajeto(de,a,modo).km-trajeto(de,b,modo).km);
  const cash=h('b','cash2',money(g.player.money)), foto=h('img') as HTMLImageElement;
  const legenda=h('figcaption'), cartao=h('figure','postal',foto,legenda);
  const no=preso(g), rows=new Map<string,HTMLButtonElement>();
  g.player.locked=true;foto.alt='';
  const rota=(d:Destino)=>caminho(de.id,d.id);
  const mapa=new Atlas(d=>rows.get(d.id)?.focus());
  const foco=(d:Destino)=>{
    const r=rota(d);
    mapa.foco(d,modo,r);
    foto.src=postal(d.id);
    legenda.replaceChildren(h('b','',d.nome+', '+d.uf),h('span','',modo==='navio'?tr(d.frase):r.cidades.map(sigla).join(' → ')));
    cartao.classList.remove('vira');void cartao.offsetWidth;cartao.classList.add('vira');
  };
  const lista=h('div','items',...L.map(d=>{
    const t=trajeto(de,d,modo);
    const b=button('',()=>{
      if(parte(g,d.id,modo))for(const q of rows.values())q.disabled=true;
    },'item');
    const nota=num(t.km)+' km · '+horas(t.horas);
    b.append(h('span','in',h('span','',d.nome),h('small','',tr(d.ver)),h('small','km',nota)),h('b','pr',money(t.preco)));
    b.addEventListener('focus',()=>foco(d));
    b.addEventListener('pointerenter',()=>foco(d));
    rows.set(d.id,b);return b;
  }));
  const el = h('div', 'page loja viagem', h('div', 'counter', h('header', '', icon(M.ic), h('h2', '', tr(M.nome)), cash), h('p', 'greet', tr(no ?? fmt(T('Saindo de {c}. O casal vai junto.', 'Leaving {c}. You both go.', 'Saliendo de {c}. Van los dos.'), { c: de.nome }))), lista, h('div', 'btns', button(tr(T('Ficar aqui', 'Stay here', 'Quedarse aquí')), () => H.pages.back(), 'btn'))), h('div', 'atlas', mapa.el, cartao));
  if (L[0]) foco(L[0]); return { id: 'loja', el, live: false, first: '.items button', closed: () => { mapa.fechar(); g.player.locked = false; } };
}

// node tools/galeria-br.ts                         → assets-src/galeria.html (abre offline)
// node tools/galeria-br.ts --inline br001 br004   → galeria-t3.html (amostra opcional)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MOTORES } from '../src/audio/motores.ts';

const root = dirname(dirname(fileURLToPath(import.meta.url))), dir = join(root, 'assets-src');
const inline = process.argv.includes('--inline');
const ids = process.argv.slice(2).filter(a => a !== '--inline');
const cats: Record<string, string> = { compacto: 'Compacto', sedan: 'Sedã', suv: 'SUV', picape: 'Picape', perua: 'Perua', van: 'Van', classico: 'Clássico' };
const tracao: Record<string, string> = { f: 'Dianteira', r: 'Traseira', a: 'Integral' };
const familia = { aspirado: 'aspirado', multivalvulas: 'multiválvulas', boxer: 'boxer', diesel: 'diesel', turbodiesel: 'turbodiesel', turbo: 'turbo', eletrico: 'elétrico', carburado: 'carburado' };
const [cab, ...rows] = readFileSync(join(root, 'tools/blender/frota.csv'), 'utf8').trim().split(/\r?\n/);
const colunas = cab.split(';');
const carros = rows.map(row => {
  const c = Object.fromEntries(row.split(';').map((q, i) => [colunas[i], q]));
  const { id, referencia, ano, nome, categoria, potencia, velocidade, cambio, massa } = c;
  const m = MOTORES[id], motor = m.cyl ? m.litros.toFixed(1) + ' ' + familia[m.familia] : 'Elétrico';
  return {
    id, nome, referencia, ano, tipo: cats[categoria], motor,
    dados: [motor, potencia + ' cv', velocidade + ' km/h', tracao[cambio[0]], Number(massa).toLocaleString('pt-BR') + ' kg'],
  };
});
const frota = ids.length ? ids.map(id => {
  const c = carros.find(c => c.id === id);
  if (!c) throw new Error('Veículo desconhecido ' + id);
  return c;
}) : carros;

function midia(arquivo: string) {
  if (!inline) return arquivo;
  const full = join(dir, arquivo);
  return arquivo.endsWith('.mp3') ? 'data:audio/mpeg;base64,' + readFileSync(full).toString('base64') : full.replaceAll('\\', '/');
}
const imagens = frota.map(({ id }) => `<template id="${id}"><img src="${midia('fotos/' + id + '-f.jpg')}"><img src="${midia('fotos/' + id + '-t.jpg')}"><audio preload="none" src="${midia('roncos/' + id + '.mp3')}"></audio></template>`).join('\n');
const marca = `<header><svg width="46" height="29" viewBox="0 0 46 29" fill="currentColor" aria-hidden="true"><path d="M0 0h10l8 17L34 0h12L18 29h-4zM15 0h14L19 10z"/></svg>VENTO SUL<span>Garagem brasileira</span><b>${frota.length} modelos</b></header>`;
const seta = `<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 4 6 6-6 6"/></svg>`;
const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vento Sul · Garagem brasileira</title>
<style>
${inline ? '' : `:root{color-scheme:dark;--background:#121719;--foreground:#f7f6ed;--muted-foreground:#a6b1b3;--accent:#f8be4a;--accent-foreground:#172023;--border:#364245;--radius:10px;--card:#20272a}
body{background:var(--background);padding:clamp(14px,3.8vw,48px)}
main{max-width:1152px;margin:auto}
header{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:900;font-style:italic;letter-spacing:-1px;border-bottom:1px solid var(--edge);padding-bottom:20px;margin-bottom:24px}
header svg{color:var(--brand)}
header span,header b{font:600 13px var(--font);letter-spacing:0;color:var(--sub)}
header span{padding-left:16px;border-left:1px solid var(--edge);margin-left:8px}
header b{margin-left:auto}
@media(max-width:620px){header span{display:none}header{font-size:19px;margin-bottom:15px;padding-bottom:15px}}
`}
*{box-sizing:border-box}
body{margin:0;--font:var(--font-sans,'Segoe UI',system-ui,sans-serif);--ink:var(--foreground,#eef2f0);--sub:var(--muted-foreground,#9babad);--edge:var(--border,#465258);--brand:var(--accent,#efb64b);--round:var(--radius,9px);--paper:var(--card,#1c262c);font:14px/1.4 var(--font);color:var(--ink)}
button,input,select{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0}
button,select{cursor:pointer}
button{display:flex;align-items:center;justify-content:center}
button:disabled{opacity:.35;cursor:default}
button:hover:not(:disabled),select:hover{border-color:var(--brand)}
:focus-visible,.query:focus-within{outline:2px solid var(--ring,var(--brand));outline-offset:2px}
[hidden]{display:none!important}
p,h1,dl,dd{margin:0}
.row,.head,.nav,.query,.tools{display:flex;align-items:center;gap:10px}
.head{justify-content:space-between;margin-bottom:14px}
h1{font-size:clamp(27px,4.5vw,42px);line-height:1.15;letter-spacing:-.04em;font-weight:750}
#ref{margin-top:5px;color:var(--sub);font-size:14px}
#tag{font:600 12px var(--font-mono,monospace);color:var(--sub);text-transform:uppercase;letter-spacing:.06em}
#play{background:var(--brand);color:var(--accent-foreground,#12191e);position:relative;border-radius:var(--round);overflow:hidden;gap:8px;flex:none;padding:0 16px;height:44px;font-weight:650}
#play:hover{filter:brightness(1.06)}
#play i{position:absolute;left:0;bottom:0;height:4px;background:currentColor;opacity:.6}
#play svg{width:19px;height:19px;fill:currentColor}
#play[aria-pressed=false] .pause,#play[aria-pressed=true] .start{display:none}
.photos,.stats{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.photo{border-radius:var(--round);overflow:hidden;position:relative;cursor:zoom-in;aspect-ratio:16/9}
img{display:block;width:100%;aspect-ratio:16/9}
.photo span{position:absolute;left:3%;top:5%;font:600 11px var(--font);color:#2f3943;text-transform:uppercase;letter-spacing:.05em}
.stats{grid-template-columns:1.5fr repeat(4,1fr);padding:16px 0;border-bottom:1px solid var(--edge)}
dt{color:var(--sub);font-size:12px}
dd{font-weight:600;font-size:15px;font-variant-numeric:tabular-nums}
.tools{margin:16px 0 12px;flex-wrap:wrap;gap:8px}
.query,select,.nav button,#reset,dialog button{border:1px solid var(--edge);height:39px;border-radius:var(--round);padding:0 11px}
.query{flex:1 1 180px;color:var(--sub)}
.query input{color:var(--ink);flex:1;width:0;outline:none}
.query input::placeholder{color:var(--sub)}
select{max-width:45%;background:var(--background,#12191e)}
.nav{margin-left:auto;gap:6px}
.nav button{width:39px;padding:0}
#prev svg{transform:rotate(180deg)}
#pos{min-width:68px;color:var(--sub);font:600 13px var(--font-mono,monospace);text-align:center}
#strip{display:flex;gap:8px;overflow:auto;padding:4px 3px 12px;scrollbar-width:thin;scrollbar-color:var(--edge) transparent}
#strip button{display:block;text-align:left;flex:0 0 clamp(108px,14%,150px);border-radius:var(--round);padding:3px;border:2px solid transparent;min-width:0}
#strip button[aria-current=true]{border-color:var(--brand);background:var(--paper)}
#strip button:hover:not([aria-current=true]){border-color:var(--edge)}
#strip img{border-radius:max(3px,calc(var(--round) - 4px))}
#strip strong,#strip small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin:4px 4px 1px}
#strip strong{font-size:13px}
#strip small{font-size:11px;margin-top:0;color:var(--sub)}
#empty{margin:28px 0}
#reset{margin-top:12px}
dialog{background:var(--paper);color:var(--ink);width:min(1200px,96%);padding:10px;border:0;border-radius:var(--round)}
dialog::backdrop{background:rgba(4,10,14,.8)}
dialog img{border-radius:var(--round)}
dialog .row{justify-content:space-between;margin-top:10px}
#flip{display:none}
@media(max-width:610px){
  #play{font-size:13px;height:40px;padding:0 10px}
  .stats{grid-template-columns:1.5fr 1fr 1fr;gap:10px 6px}
  .stats div:first-child{grid-column:span 2}
  .photos{grid-template-columns:1fr}
  .photos[data-view=f] #rear,.photos[data-view=t] #front{display:none}
  #flip{display:flex;gap:8px;margin-top:8px;width:100%;height:34px;color:var(--sub)}
  #flip svg{width:16px;height:16px}
  .tools{gap:9px}
  .query{flex-basis:100%}
  select{max-width:48%;min-width:0;padding:0 5px}
  #pos{min-width:56px;font-size:12px}
  #ref{font-size:13px}
  #tag{font-size:11px}
  dd{font-size:14px}
}
@media(max-width:345px){.nav{gap:2px}.nav button{width:32px}.head{flex-wrap:wrap}.stats{grid-template-columns:1fr 1fr}.stats div:first-child{grid-column:span 2}}
</style>
</head>
<body>
<main>
${inline ? '' : marca}
<section id="car">
  <div class="head">
    <div aria-live="polite"><div class="row"><h1 id="name"></h1></div><p id="ref"></p></div>
    <button id="play" aria-pressed="false"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="start" d="M4 2 18 10 4 18Z"/><path class="pause" d="M4 3H8V17H4ZM12 3H16V17H12Z"/></svg><span>Ouvir motor</span><i></i></button>
  </div>
  <div class="photos" data-view="f">
    <button class="photo" id="front"><img alt=""><span>Frente</span></button>
    <button class="photo" id="rear"><img alt=""><span>Traseira</span></button>
  </div>
  <button id="flip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h18l-4-4M21 17H3l4 4"/></svg><span>Ver traseira</span></button>
  <dl class="stats">${['Motor','Potência','Vel. máxima','Tração','Massa'].map(t => '<div><dt>' + t + '</dt><dd></dd></div>').join('')}</dl>
</section>
<div class="tools">
  <label class="query"><svg viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.8" width="17" height="17" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M12 12l6 6"/></svg><input type="search" placeholder="Buscar nome ou referência" aria-label="Buscar nome ou referência"></label>
  <select aria-label="Categoria"><option value="">Todas as categorias</option>${[...new Set(frota.map(c => c.tipo))].sort().map(t => '<option>' + t + '</option>').join('')}</select>
  <div class="nav"><button id="prev" aria-label="Modelo anterior">${seta}</button><span id="pos"></span><button id="next" aria-label="Próximo modelo">${seta}</button></div>
</div>
<div id="strip" role="group" aria-label="Escolha um modelo"></div>
<div id="empty" hidden>Nenhum carro encontrado.<button id="reset">Limpar filtros</button></div>
</main>
<dialog><img alt=""><div class="row"><button id="side"></button><button id="close">Fechar</button></div></dialog>
${imagens}
<script>
const cars = ${JSON.stringify(frota).replaceAll('<', '\\u003c')};
const q = s => document.querySelector(s);
const pic = (c, k) => q('#' + c.id).content.children[k].getAttribute('src');
const text = s => s.normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase();
const list = q('#strip'), input = q('input'), select = q('select'), dialog = q('dialog'), play = q('#play'), audio = new Audio();
let shown = [], current, angle = 0;
audio.preload = 'none';
function playing(on) {
  play.setAttribute('aria-pressed', String(on));
  q('#play span').textContent = on ? 'Pausar' : 'Ouvir motor';
  if (!on) q('#play i').style.width = '0';
}
audio.onplay = () => playing(true);
audio.onpause = audio.onended = () => playing(false);
audio.ontimeupdate = () => q('#play i').style.width = (audio.duration && !audio.ended ? audio.currentTime / audio.duration * 100 : 0) + '%';
play.onclick = () => {
  if (!audio.paused) { audio.pause(); return; }
  const c = current;
  if (audio.dataset.car !== c.id) { audio.dataset.car = c.id; audio.src = pic(c, 2); }
  audio.play().catch(() => { if (current === c) { playing(false); q('#play span').textContent = 'Tentar de novo'; } });
};
function change(i) {
  audio.pause(); if (audio.currentTime) audio.currentTime = 0; playing(false);
  current = shown[i];
  q('#pos').textContent = (i + 1) + ' / ' + shown.length;
  if (!current) return;
  const c = current;
  q('#name').textContent = c.nome;
  q('#ref').textContent = c.referencia + ' · ' + c.ano + ' · ' + c.tipo;
  q('#front img').src = pic(c, 0); q('#rear img').src = pic(c, 1);
  q('#front img').alt = 'Ampliar frente de ' + c.nome; q('#rear img').alt = 'Ampliar traseira de ' + c.nome;
  document.querySelectorAll('dd').forEach((el, k) => el.textContent = c.dados[k]);
  for (const b of list.children) b.setAttribute('aria-current', String(b === list.children[i]));
  const b = list.children[i];
  list.scrollLeft += b.getBoundingClientRect().left - list.getBoundingClientRect().left - (list.clientWidth - b.clientWidth) / 2;
}
function filter() {
  const query = text(input.value);
  shown = cars.filter(c => (!select.value || c.tipo === select.value) && text([c.id,c.nome,c.referencia,c.ano,c.tipo,c.motor].join(' ')).includes(query));
  list.replaceChildren(...shown.map((c, i) => {
    const b = document.createElement('button'), im = new Image(), name = document.createElement('strong'), sub = document.createElement('small');
    im.loading = 'lazy'; im.alt = ''; im.src = pic(c, 0);
    name.textContent = c.nome; sub.textContent = c.referencia; b.title = c.referencia + ' · ' + c.ano;
    b.append(im, name, sub); b.onclick = () => change(i); return b;
  }));
  q('#empty').hidden = !!shown.length; q('#car').hidden = list.hidden = !shown.length;
  q('#prev').disabled = q('#next').disabled = shown.length < 2;
  change(shown.length ? Math.max(0, shown.indexOf(current)) : -1);
}
input.oninput = select.onchange = filter;
q('#reset').onclick = () => { input.value = select.value = ''; filter(); input.focus(); };
function next(step) { if (shown.length > 1) change((shown.indexOf(current) + step + shown.length) % shown.length); }
q('#prev').onclick = () => next(-1);
q('#next').onclick = () => next(1);
function zoom(k) {
  angle = k; q('dialog img').src = pic(current, k);
  q('dialog img').alt = current.nome + (k ? ' · Traseira' : ' · Frente');
  q('#side').textContent = k ? 'Ver frente' : 'Ver traseira';
  if (!dialog.open) dialog.showModal();
}
q('#front').onclick = () => zoom(0); q('#rear').onclick = () => zoom(1);
q('#side').onclick = () => zoom(1 - angle); q('#close').onclick = () => dialog.close();
q('#flip').onclick = () => {
  const p = q('.photos'), front = p.dataset.view === 'f';
  p.dataset.view = front ? 't' : 'f'; q('#flip span').textContent = front ? 'Ver frente' : 'Ver traseira';
};
document.addEventListener('keydown', e => {
  if (e.target === input || e.target === select || !['ArrowLeft','ArrowRight'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  if (dialog.open) zoom(1 - angle);
  else { next(e.key === 'ArrowLeft' ? -1 : 1); if (list.contains(document.activeElement)) list.children[shown.indexOf(current)]?.focus({preventScroll:true}); }
});
filter();
</script>
</body>
</html>
`;
const out = join(dir, inline ? 'galeria-t3.html' : 'galeria.html');
writeFileSync(out, html);
console.log(out);

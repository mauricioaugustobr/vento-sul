// Everything drawn over the game while playing. Built once, then only the parts that change are touched.
import { comercial, type Anuncio } from './comercial.ts';
import { VELAMES } from '../physics/walker.ts';
import { callPage } from './elen.ts';
import { recitalPage } from './recital.ts';
import { liftPage } from './elevador.ts';
import { Vector3 } from 'three';
import { approach, clamp, sat, wrapPi } from '../core/math.ts';
import { fmt, lang, money, ordinal, tr, type Txt } from '../core/i18n.ts';
import { CAST } from '../story/cast.ts';
import { speedReading } from '../gfx/fleet.ts';
import { SPEC } from '../physics/specs.ts';
import type { Plane } from '../physics/air.ts';
import type { Car } from '../physics/car.ts';
import type { Person } from '../actors/person.ts';
import type { Game } from '../game/game.ts';
import { GUNS, MUNI, atira, picture, reserva } from '../game/weapons.ts';
import { bagPage, type Aba } from './mochila.ts';
import { CIDADE, district } from '../world/map.ts';
import { NOMES_CONVES } from '../world/navio.ts';
import { Markers } from '../gfx/marker.ts';
import { Chart } from './chart.ts';
import { APARELHO } from '../core/aparelho.ts';
import { cap, clock, h, icon, put, rich, show, span } from './dom.ts';
import { Gps } from './gps.ts';
import { COL, LOOK, Minimap } from './minimap.ts';
import { Sobrevoo } from './sobrevoo.ts';
import { Pages } from './pages.ts';
import { failPage } from './menu.ts';
import { mapPage } from './mapa.ts';
import { pausePage } from './menu.ts';
import { phonePage } from './phone.ts';
import { photoPage } from './photo.ts';
import { cidadesPage } from './cidades.ts';
import { viagemPage } from './viagem.ts';
import { acesso } from '../world/mundo.ts';
import { MODOS, PARTIDA } from '../game/viagem.ts';
import { destino, type Modo } from '../world/cidades/index.ts';
import { shopPage } from './shop.ts';
import type { Shop } from '../game/shops.ts';
import { Touch } from './touch.ts';

export interface FailInfo { title: string; why: string; retry: () => void; quit: () => void; skip: (() => void) | null }
export interface ResultInfo { title: string; n: number; side: boolean; pay: number; medal: number; t: number; par: number; gift: string; first: boolean }
const v = new Vector3(), E: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };
const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Told to whoever turns the mouse and gets less than they expect. */
const SOLTO = T('Clique na tela para o mouse ficar preso ao jogo e girar sem parar.', 'Click the picture to keep the mouse in the game, so that it can turn without end.', 'Haz clic en la pantalla para que el ratón se quede en el juego y gire sin parar.'), FIXA = T('Esta câmera anda sozinha. Aperte {camera} até voltar para a livre, que gira com o mouse.', 'This camera moves by itself. Press {camera} until you are back at the free one, which turns with the mouse.', 'Esta cámara se mueve sola. Pulsa {camera} hasta volver a la libre, que gira con el ratón.');
const TOAST: Record<string, [string, string]> = { lugar: ['predio', 'way'], arma: ['pistola', ''], item: ['item', ''], sabor: ['sabor', 'way'], bonus: ['dinheiro', 'way'], mensagem: ['mensagem', 'sky'], salvo: ['salvo', 'good'], hospital: ['hospital', 'bad'], preso: ['policia', 'bad'], entrega: ['entrega', 'way'], corrida: ['corrida', 'way'], recorde: ['medalha', 'way'], raio: ['raio', 'story'], salto: ['salto', 'way'], pipa: ['pipa', 'story'], carro: ['carro', 'good'], erro: ['erro', 'bad'], radio: ['radio', 'sky'], camera: ['camera', 'sky'], policia: ['policia', 'sky'], casal: ['casal', 'story'], cavalo: ['cavalo', 'way'], pata: ['pata', 'way'], pulseira_azul: ['pulseira', 'sky'], pulseira_verde: ['pulseira', 'good'], pulseira_amarela: ['pulseira', 'way'], pulseira_vermelha: ['pulseira', 'bad'] };

export class Hud {
  readonly vida = new AbortController();
  mudarCidade?: (id: string, continuo?:boolean) => void;
  recital(modo: 'piano' | 'karaoke') {
    if (!this.pages.open) this.pages.push(recitalPage(this, modo));
  }
  g: Game; ui: HTMLElement; box: HTMLElement; voo: Sobrevoo; mini: Minimap; gps = new Gps(); chart: Chart; pages: Pages; touch: Touch; markers: Markers; private e: Record<string, HTMLElement> = {}; private T = 0; private slow = 0;
  private bub: { p: Person; el: HTMLElement; t: number }[] = []; private marks: { el: HTMLElement; ic: HTMLElement; d: HTMLElement; k: string }[] = []; private eyes: HTMLElement[] = []; private objText: string | null = null; private hintT = 0; private hintS: Txt | string | null = null; ask: { t: Txt | null; hold: boolean; alt: Txt | null } = { t: null, hold: false, alt: null }; private askK = '||false'; private lineT = 0; private lvl = 0; private cash = -1; private cashT = 0; private bannerT = 0; private resultT = 0; private device = ''; private film = false; private voando = false; private pipando = false; private filmT = 0; private place = ''; private placeT = 0; private last: object | null = null; private carT = 0; private fps = 60; private busyFade = 0; onQuit: (() => void) | null = null;
  constructor(g: Game, ui: HTMLElement, chart?: Chart) {
    this.g = g; this.ui = ui; this.chart = chart ?? new Chart(g, APARELHO.movel ? 0.5 : 0.8); this.mini = new Minimap(g, this.chart, this.gps); this.voo = new Sobrevoo(g, this.gps); const e = this.e, H = (k: string, cls: string, ...kids: Parameters<typeof h>[2][]) => (e[k] = h('div', cls, ...kids));
    this.box = h('div', 'hud', this.voo.cv,
      H('marks', 'layer'), H('eyes', 'layer'), H('bubs', 'layer'), H('hurt', 'hurt'), H('luneta', 'luneta', h('i'), h('i'), h('b')), H('cross', 'cross', h('i'), h('i'), h('i'), h('i'), h('b')), H('hit', 'hitm', h('i'), h('i')),
      h('div', 'tl', H('prox', 'prox'), H('mis', 'mis'), H('obj', 'obj'), H('prog', 'prog'), H('bars', 'bars'), H('board', 'board'), H('hint', 'hint')),
      H('clock', 'countdown'),
      h('div', 'tr', H('cash', 'cash'), H('time', 'time'), H('law', 'law', ...[0, 1, 2, 3, 4].map(() => icon('sirene')), H('desc', 'desc')), H('toasts', 'toasts')),
      h('div', 'bl', H('air', 'gauge air', h('i')), H('sta', 'gauge sta', h('i')), this.mini.cv, H('duo', 'duo'), H('where', 'where')),
      h('div', 'br', H('car', 'car'), H('gun', 'gun')), H('act', 'act'), H('fps', 'fps'));
    H('sub', 'sub'); H('bars2', 'film', h('i'), h('i')); H('skip', 'skip'); H('banner', 'banner'); H('result', 'result'); H('fade', 'fade'); H('flash', 'flash'); H('pag', 'folha'); e.pag.hidden = true; ui.append(e.fade, this.box, e.bars2, e.pag, e.sub, e.skip, e.banner, e.result, e.flash); e.result.hidden = e.banner.hidden = e.skip.hidden = e.act.hidden = e.hint.hidden = e.clock.hidden = e.board.hidden = e.prog.hidden = e.obj.hidden = e.mis.hidden = true;
    e.act.addEventListener('pointerdown', (q) => { q.preventDefault(); g.input.tap('interagir', true); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) e.act.addEventListener(k, () => g.input.tap('interagir', false)); e.gun.addEventListener('pointerdown', (q) => { if (g.input.device !== 'toque' || this.film || g.player.me.down) return; q.preventDefault(); this.open('mochila'); }); e.skip.addEventListener('pointerdown', (q) => { q.preventDefault(); g.input.tap('pularcena', true); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) e.skip.addEventListener(k, () => g.input.tap('pularcena', false)); this.mini.cv.addEventListener('pointerdown', () => { if (g.input.device === 'toque') this.open('mapa'); });
    e.duo.addEventListener('pointerdown', (q) => { q.preventDefault(); g.par?.swap(); }); this.markers = new Markers(g); this.pages = new Pages(this); this.touch = new Touch(this); addEventListener('resize', () => this.mini.resize(), { signal: this.vida.signal }); this.mini.resize(); this.style(); this.weapon(); g.input.onLock = (on) => { if (!on && !this.pages.open && g.input.wantLock && !document.hidden && g.dir && !g.player.me.dead) this.open('pausa'); };
  }
  /** Applies the settings that change the look of the interface. */
  style() { const s = this.g.set; this.ui.classList.toggle('big', s.bigText); this.ui.classList.toggle('alto', s.colour === 'alto'); this.ui.classList.toggle('nosub', !s.subtitles); show(this.e.fps, s.fps); this.touch.refresh(); this.device = ''; this.cash = -1; }
  visible(on: boolean) { this.box.classList.toggle('off', !on); }

  // ---- calls from the game
  /** The weapon in hand; `nova` lets the box jump when it has just been changed. */
  weapon(nova = false) {
    const g = this.g, P = g.player; if (!P) return; const G = GUNS[P.gun], w = P.guns.get(P.gun), e = this.e.gun; e.innerHTML = ''; if (P.gun === 'punho') { show(e, g.input.device === 'toque'); e.append(icon('punho', 'gi')); return; } show(e, true); const m = h('img', 'gf') as HTMLImageElement; m.src = picture(P.gun); m.alt = ''; const U = w?.tipo && w.tipo !== 'comum' ? MUNI[w.tipo] : null, tp = U ? h('i', 'tp') : null; if (tp && U) tp.style.background = U.cor;
    e.append(m, h('div', 'gt', w && G.modo === 'joga' ? h('div', 'ammo', h('b', w.ammo ? '' : 'nil', '×' + w.ammo)) : w && atira(P.gun) ? h('div', 'ammo', tp, h('b', w.mag ? '' : 'nil', w.mag), h('span', '', ' / ' + reserva(w))) : null, h('div', 'gn', tr(G.name), U ? h('small', '', ' ' + tr(U.name)) : null))); if (nova) { e.classList.remove('nova'); void e.offsetWidth; e.classList.add('nova'); }
  }
  bubble(p: Person, t: string) { const old = this.bub.find((b) => b.p === p); if (old) { put(old.el, t); old.t = 1.4 + t.length * 0.055; return; } if (this.bub.length > 5) this.bub.shift()!.el.remove(); const el = h('div', 'bub', t); this.e.bubs.append(el); this.bub.push({ p, el, t: 1.4 + t.length * 0.055 }); }
  wanted(l: number) { if (l > this.lvl) { this.e.law.classList.remove('up'); void this.e.law.offsetWidth; this.e.law.classList.add('up'); } this.lvl = l; }
  objective(t: string | null) { this.objText = t; const o = this.e.obj; if (!t) { show(o, false); return; } show(o, true); if (o.dataset.t !== t) { o.dataset.t = t; o.replaceChildren(h('i', 'dot'), h('span', '', rich(this.g.input, t))); o.classList.remove('new'); void o.offsetWidth; o.classList.add('new'); } }
  /** A page torn from the captain's logbook, held up to the camera; 0 puts it away. */
  pagina(n: number, t: string) { const e = this.e.pag; if (!n) { e.classList.remove('on'); setTimeout(() => { if (!e.classList.contains('on')) show(e, false); }, 450); return; } e.replaceChildren(h('small', '', tr(T('Diário de bordo, página {n} de 9', 'Logbook, page {n} of 9', 'Diario de vuelo, página {n} de 9'), { n })), h('p', '', t)); show(e, true); void e.offsetWidth; e.classList.add('on'); }
  private proxT = 0;
  /** Between two chapters: which one comes next, and where. */
  private proximo() {
    const g = this.g, e = this.e.prox; if (this.T < this.proxT) return; this.proxT = this.T + 0.5;
    const D = g.dir, rota = g.rotaBrasil;
    const b=g.mundo.bilhete;
    if(b){
      const k='passageiro'+b.para+b.ritmo+Math.floor(b.m/100);
      show(e,true);
      if(e.dataset.k!==k){
        e.dataset.k=k;
        e.replaceChildren(h('b','',destino(b.para).nome),h('span','',tr(MODOS[b.modo].nome)+' · '+(b.m/1000).toFixed(1)+' km · ×'+b.ritmo));
      }
      return;
    }
    if (rota && D?.way && !D.run && !D.quiet && !D.taxi.alvo && !this.objText) {
      const P = g.player, p = P.pos, m = rota.modo;
      const dist = g.mundo.falta||Math.hypot(D.way.x - p.x, D.way.z - p.z);
      const metros = dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m';
      const tipo=m==='mar'?T('Navegar','Sail','Navegar'):m==='pilotando'?T('Pilotar','Fly','Pilotar'):PARTIDA[m];
      let instrucao = (g.mundo.sentido||tr(tipo)) + ' · ' + metros;
      if (m === 'estrada' && (!P.auto || !['carro', 'moto'].includes(P.auto.kind))) {
        instrucao = tr(T('Use um carro ou uma moto', 'Use a car or motorbike', 'Usa un coche o una moto')) + ' · ' + metros;
      } else if (m==='onibus'||m==='aviao') {
        if(P.auto&&dist<50)instrucao=tr(T('Desça do veículo para embarcar', 'Exit the vehicle to board', 'Baja del vehículo para embarcar'));
        else if (D.near?.name === MODOS[m].verbo) instrucao = tr(MODOS[m].verbo);
      }
      show(e, true);
      const chave = rota.id + '|' + m + '|' + instrucao;
      if (e.dataset.k !== chave) {
        e.dataset.k = chave;
        e.replaceChildren(h('b', '', destino(rota.id).nome), h('span', '', instrucao));
      }
      return;
    }
    const via=g.mundo.trecho();
    const saida=g.mundo.local(acesso(CIDADE.id)[0]);
    if(D&&!D.run&&!D.way&&!D.quiet&&!this.objText&&(via||g.mundo.exterior||
      Math.hypot(saida.x-g.player.x,saida.z-g.player.z)<100)){
      const chave=via?via.via.numero+' · km '+Math.round(via.m/1000):tr(T('Mapa do Brasil','Map of Brazil','Mapa de Brasil'));
      show(e,true);
      if(e.dataset.k!==chave){
        e.dataset.k=chave;
        e.replaceChildren(h('b','',chave),h('span','',via?via.via.a.nome+' ↔ '+via.via.b.nome:tr(T('28 cidades','28 cities','28 ciudades'))));
      }
      return;
    }
    const q = g.set.hints ? g.dir?.proximo ?? null : null; show(e, !!q && !this.objText); if (!q) return;
    const { d, metros: l } = q, k = d.id + '|' + lang() + '|' + (l === null ? '' : Math.round(l / 10)); if (e.dataset.k === k) return; e.dataset.k = k;
    e.replaceChildren(h('b', '', tr(T('Capítulo {n}', 'Chapter {n}', 'Capítulo {n}'), { n: d.n }) + ': ' + tr(d.title)), h('span', '', l !== null ? tr(T('Siga a bandeira laranja no mapa', 'Follow the orange flag on the map', 'Sigue la bandera naranja en el mapa')) + ' · ' + (l < 1000 ? Math.round(l / 10) * 10 + ' m' : (l / 1000).toFixed(1) + ' km') : tr(T('Em {c}. Vá pela estrada, pela rodoviária ou pelo aeroporto.', 'In {c}. Go by road, from the bus station or from the airport.', 'En {c}. Ve por carretera, desde la terminal o desde el aeropuerto.'), { c: destino(d.cidade ?? 'saotelmo').nome })));
  }
  hint(t: Txt | string, secs = 7) { if (!this.g.set.hints) return; this.hintS = t; this.hintT = secs; this.e.hint.replaceChildren(rich(this.g.input, t)); show(this.e.hint, true); }
  /** What the key for using things would do now; `alt` is a second choice, on the reload key. The last word of a frame counts. */
  prompt(t: Txt | null, hold = false, alt: Txt | null = null) { const a = this.ask; if (a.t !== t || a.hold !== hold || a.alt !== alt) this.ask = { t, hold, alt }; }
  get asking() { return !!(this.ask.t || this.ask.alt); }
  private asked() {
    const { t, hold, alt } = this.ask, k = `${t ? tr(t) : ''}|${alt ? tr(alt) : ''}|${hold}`, e = this.e.act, I = this.g.input; if (k === this.askK) return; this.askK = k; if (!t) I.tap('interagir', false); if (!t && !alt) { show(e, false); return; } const o = alt ? h('button', 'alt', cap(I, 'recarregar'), h('span', '', tr(alt))) : null; if (o) { o.addEventListener('pointerdown', (q) => { q.preventDefault(); q.stopPropagation(); I.tap('recarregar', true); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) o.addEventListener(n, () => I.tap('recarregar', false)); } e.replaceChildren(...(t ? [cap(I, 'interagir'), h('span', '', tr(t)), ...(hold ? [h('small', '', tr(['segure', 'hold', 'mantén']))] : [])] : []), ...(o ? [o] : [])); show(e, true);
  }
  line(name: string | null, text = '', col = '', secs = 0, _key = '') { const e = this.e.sub; this.ui.classList.toggle('falando', !!name); if (!name) { this.lineT = 0; e.replaceChildren(); this.ui.style.removeProperty('--sub'); return; } this.lineT = secs; const n = h('b', '', name); n.style.color = col; e.replaceChildren(h('p', '', n, h('span', '', text))); this.ui.style.setProperty('--sub', e.offsetHeight + 'px'); }
  /** How far the skip key has been held, 0 to 1. */
  skipping(k: number) { this.e.skip.style.setProperty('--f', Math.max(0, Math.min(1, k)).toFixed(2)); }
  /** A commercial over the whole picture; what comes back takes it off. */
  anuncio(q: Anuncio, secs: number): () => void { return comercial(this.ui, q, secs); }
  cinema(on: boolean) { this.film = on; this.filmT = 0; this.ui.classList.toggle('cine', on); if (!on) show(this.e.skip, false); }
  fade(k: number, secs = 0.5) { const e = this.e.fade; e.style.transition = secs > 0.02 ? `opacity ${secs}s linear` : 'none'; void e.offsetWidth; e.style.opacity = String(k); this.busyFade = k; }
  get dark() { return this.busyFade > 0.5; }
  toast(t: Txt | string, s: Txt | string = '', k = '') { const [ic, col] = TOAST[k] ?? ['biruta', 'story'], B = this.e.toasts, el = h('div', 'toast ' + col, icon(k === 'arma' ? this.g.player?.gun ?? ic : ic), h('div', '', h('b', '', rich(this.g.input, t)), s ? h('span', '', rich(this.g.input, s)) : null)); if (k === 'radio') { B.querySelector('.sintonia-atual')?.remove(); el.classList.add('sintonia-atual'); }
    if (k === 'camera') {
      B.querySelector('.camera-atual')?.remove();
      el.classList.add('camera-atual');
    }
    B.append(el); while (B.children.length > 4) B.firstElementChild!.remove(); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 350); }, k === 'camera' ? 1450 : 3600 + tr(s).length * 32); }
  /** Shows who is being played now. */
  hero(id: 'teo' | 'nando') { this.toast(fmt(['Você agora é {n}', 'You are {n} now', 'Ahora eres {n}'], { n: CAST[id].name }), ['{trocar} troca de novo', '{trocar} switches back', '{trocar} cambia otra vez'], 'casal'); this.duo(); this.weapon(); }
  toastPar(stay: boolean) { const n = this.g.par ? CAST[this.g.par.id].name : ''; this.toast(n, stay ? ['Espero você aqui.', 'I’ll wait here.', 'Te espero aquí.'] : ['Tô indo com você.', 'Coming with you.', 'Voy contigo.'], 'casal'); this.duo(); }
  /** The small portrait of the companion under the map: a click or tap changes over to them. */
  duo() { const e = this.e.duo, p = this.g.par; show(e, !!p); if (!p) return; e.dataset.k = p.id + (p.stay ? '-' : ''); e.classList.toggle('stay', p.stay); e.replaceChildren(h('i', 'face ' + p.id), h('b', '', tr(CAST[p.id].name)), h('kbd', '', rich(this.g.input, '{trocar}'))); }
  banner(t: Txt | string, s: Txt | string = '', k = '') { const e = this.e.banner; e.className = 'banner ' + k; e.replaceChildren(...(k === 'missao' ? [h('div', 'bt', h('small', '', tr(s)), h('h2', '', tr(t)), h('i', 'stripes'))] : [h('h2', '', tr(t)), s ? h('small', '', tr(s)) : h('i')])); show(e, true); void e.offsetWidth; e.classList.add('on'); this.bannerT = k === 'contagem' ? 0.95 : k === 'missao' ? 4.4 : 3.2; }
  fail(f: FailInfo | null) { if (!f) { this.pages.shut('falha'); return; } this.line(null); this.pages.push(failPage(this, f)); }
  /** Opens a page on top of the current one. */
  open2(p: string) { if (p === 'mapa') { this.pages.remember(); this.pages.push(mapPage(this)); } if (p === 'cidades') { this.pages.remember(); this.pages.push(cidadesPage(this)); } }
  open(p: string, a?: unknown) { if (this.pages.open && p !== 'loja') return; if (p === 'loja') this.pages.push(shopPage(this, a as Shop)); else if (p === 'pausa') this.pages.push(pausePage(this)); else if (p === 'mapa') this.pages.push(mapPage(this)); else if (p === 'mochila') this.pages.push(bagPage(this, a as Aba | undefined)); else if (p === 'celular') this.pages.push(phonePage(this)); else if (p === 'foto') this.pages.push(photoPage(this)); else if (p === 'elevador') this.pages.push(liftPage(this)); else if (p === 'escada') this.pages.push(liftPage(this, true)); else if (p === 'elen') this.pages.push(callPage(this)); else if (p === 'viagem') this.pages.push(viagemPage(this, a as Modo)); }
  /** The game is stored: the page starts again with the map of the other city. */
  viaja(id: string) { this.fade(1, 0.5); if (this.mudarCidade) { this.mudarCidade(id); return; } try { sessionStorage.setItem('vento-sul.viagem', id); } catch { /* the title screen will do */ } setTimeout(() => { const u = new URL(location.href); if (u.searchParams.has('cidade')) { u.searchParams.delete('cidade'); location.replace(u); } else location.reload(); }, 620); }
  result(r: ResultInfo) {
    const e = this.e.result, M = [['', '', ''], ['Bronze', 'Bronze', 'Bronce'], ['Prata', 'Silver', 'Plata'], ['Ouro', 'Gold', 'Oro']] as Txt[]; const rows: HTMLElement[] = [h('div', 'rw', h('span', '', tr(['Pagamento', 'Payment', 'Pago'])), h('b', 'way', '+ ' + money(r.pay)))]; if (!r.side) { rows.push(h('div', 'rw', h('span', '', tr(['Tempo', 'Time', 'Tiempo'])), h('b', '', span(r.t), h('small', '', ' / ' + span(r.par))))); rows.push(h('div', 'rw', h('span', '', tr(['Medalha', 'Medal', 'Medalla'])), h('b', 'md m' + r.medal, icon('medalha'), tr(M[r.medal])))); } if (r.gift && r.first) rows.push(h('div', 'rw', h('span', '', tr(['Você ganhou', 'You got', 'Ganaste'])), h('b', '', r.gift)));
    e.replaceChildren(h('small', '', tr(r.side ? ['Atividade concluída', 'Activity complete', 'Actividad completada'] : ['Missão cumprida', 'Mission complete', 'Misión cumplida'])), h('h2', '', r.title), h('i', 'stripes'), ...rows); show(e, true); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); this.resultT = r.side ? 5 : 7;
  }
  flash() { const e = this.e.flash; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

  // ---- every frame
  update(dt: number) {
    const g = this.g, I = g.input, P = g.player, e = this.e, D = g.dir, S = g.set; this.T += dt; if (this.device !== I.device) { this.device = I.device; this.ui.dataset.dev = I.device; const o = e.obj; o.dataset.t = ''; this.objective(this.objText); if (this.hintS && this.hintT > 0) this.hint(this.hintS, this.hintT); this.askK = ''; this.weapon(); this.touch.refresh(); } this.asked();
    if (D && !D.quiet && !this.pages.open) { if (I.hits('pausa')) { this.open('pausa'); return; } if (!this.film && !P.me.down && !D.ending) { if (I.hits('mapa')) { this.open('mapa'); return; } if (I.hits('celular') && !D.run?.film) { this.open(g.apagao.linha ? 'elen' : 'celular'); return; } if (I.hits('foto')) { this.open('foto'); return; } if (I.hits('roda') && !(P.auto && I.device === 'gamepad') && !D.run?.film && !P.locked && P.control) { this.open('mochila'); return; } } }
    // timers of texts
    if (this.hintT <= 0 && !this.film && I.device === 'teclado' && !this.pages.open) { if (I.solto > 700) { I.solto = -9000; this.hint(SOLTO, 6); } else if (g.cam.teima > 4) { g.cam.teima = -60; this.hint(FIXA, 7); } } else if (this.hintS === SOLTO && I.locked) this.hintT = Math.min(this.hintT, 0.01);
    if (this.hintT > 0 && (this.hintT -= dt) <= 0) { show(e.hint, false); this.hintS = null; } if (this.lineT > 0 && (this.lineT -= dt) <= 0) this.line(null); if (this.bannerT > 0 && (this.bannerT -= dt) <= 0) show(e.banner, false); if (this.resultT > 0 && (this.resultT -= dt) <= 0) show(e.result, false);
    if (this.film) { this.filmT += dt; if (this.filmT > 1.6 && e.skip.hidden) { e.skip.replaceChildren(cap(I, 'pularcena'), h('span', '', tr(['Pular cena', 'Skip scene', 'Saltar escena'])), h('small', '', tr(['segure', 'hold', 'mantén']))); show(e.skip, true); } }
    this.bubbles(dt); this.markers.update(this.film); if (this.film) { for (const m of this.marks) show(m.el, false); return; }
    this.world(); this.crosshair(dt); this.run();
    // porthole
    this.gps.update(g, dt, this.goal(), D?.run ? COL.story : COL.way); this.slow += dt; if (this.slow > 0.032) { this.mini.draw(this.slow); this.slow = 0; } this.voo.draw(dt);
    if (this.T % 0.25 < dt) this.calm(dt); this.cashier(dt); this.vehicle(dt); this.gaugeOf(e.sta, P.auto ? 1 : P.stamina, 0.97); this.gaugeOf(e.air, P.breath, 0.98); if (S.fps) { this.fps += (1 / Math.max(dt, 1e-3) - this.fps) * 0.05; put(e.fps, `${Math.round(this.fps)} fps${g.pipe ? `, ${g.pipe.size.y} px` : ''}`); } this.touch.update();
  }
  /** Where the route on the map leads. */
  goal(): { x: number; y: number; z: number } | null { const D = this.g.dir; if (!D) return null; if (D.run) { for (const m of D.run.marks) if (m.kind !== 'inimigo' && !m.next) return m.at(); return null; } return D.taxi?.alvo ?? (D.way ? { x: D.way.x, y: 0, z: D.way.z } : null); }
  private gaugeOf(e: HTMLElement, k: number, full: number) { const on = k < full; e.classList.toggle('on', on); if (on) (e.firstElementChild as HTMLElement).style.transform = `scaleX(${clamp(k, 0, 1).toFixed(3)})`; }
  private calm(_dt: number) {
    const g = this.g, e = this.e, P = g.player, D = g.dir, night = g.env.night > 0.5, w = night && g.env.weather === 'limpo' ? 'noite' : g.env.weather, t = clock(g.env.time);
    const ar = g.env.ar, temperatura = Math.round(ar.temperatura) + '°C', vento = ar.frente && ar.kmh >= 28 ? ar.kmh + ' km/h' : '';
    const relogio = t + w + temperatura + vento;
    if (e.time.dataset.k !== relogio) {
      e.time.dataset.k = relogio;
      e.time.replaceChildren(t, icon(w), h('span', '', temperatura));
      if (vento) e.time.append(h('small', 'rajada', vento));
    } const p = P.pos, nv = g.predios.conves, d = nv < 0 ? district(p.x, p.z) : 'Rainha do Atlântico', n = P.auto && P.auto.kind !== 'barco' ? g.net.nearestLane(p.x, p.z, undefined, 14) : null, s = nv >= 0 ? `${tr(T('Convés', 'Deck', 'Cubierta'))} ${nv + 1} · ${tr(NOMES_CONVES[nv])}` : n ? g.net.edges[g.net.lanes[n.lane].edge].name : '', k = d + nv; if (k !== this.place) { this.place = k; this.placeT = 5; } this.placeT -= 0.25; e.where.classList.toggle('on', this.placeT > 0 || !!P.auto); const kk = d + '|' + s; if (e.where.dataset.k !== kk) { e.where.dataset.k = kk; e.where.replaceChildren(h('b', '', d), h('span', '', s)); }
    if (D?.way && !D.way.viagem && Math.hypot(D.way.x - p.x, D.way.z - p.z) < 14) { D.way = null; g.audio?.ui('chegada'); }
  }
  private cashier(dt: number) {
    const g = this.g, e = this.e, P = g.player; if (this.cash < 0) { this.cash = P.money; put(e.cash, money(P.money)); } if (this.cash !== P.money) { const up = P.money > this.cash; this.cashT = 1.2; this.cash = Math.round(approach(this.cash, P.money, Math.max(1, Math.abs(P.money - this.cash) * dt * 6 + 1))); put(e.cash, money(this.cash)); e.cash.classList.toggle('up', up); e.cash.classList.toggle('down', !up); } else if (this.cashT > 0 && (this.cashT -= dt) <= 0) e.cash.classList.remove('up', 'down');
    const pol = g.police, l = pol?.level ?? 0; if (l !== this.lvl) this.wanted(l); e.law.classList.toggle('on', l > 0); if (l > 0 && pol) { const c = e.law.children, blink = Math.sin(this.T * 9) > 0; for (let i = 0; i < 5; i++) { const k = c[i] as HTMLElement, on = i < l; k.className = 'ic ' + (on ? (pol.seen ? (blink === (i % 2 === 0) ? 'red' : 'blue') : 'cold') : 'no'); if (on && !pol.seen) k.style.opacity = String(0.35 + 0.65 * pol.cooling); else k.style.opacity = ''; } put(e.desc, pol.seen ? '' : pol.matches() ? tr(['Procurando por você', 'Looking for you', 'Te están buscando']) : tr(['Não reconhecem você', 'They don’t recognise you', 'No te reconocen'])); }
  }
  private vehicle(dt: number) {
    const g = this.g, P = g.player, a = P.auto, e = this.e.car, w = P.walker, kp = g.empina.info; if (kp) { if (!this.pipando) { this.pipando = true; this.last = null; show(e, true); const barra = () => h('div', 'dmg', icon('pipa'), h('i', '', h('i'))); e.replaceChildren(h('div', 'cn on'), h('div', 'spd', h('b', '', '0'), h('span', '', 'm')), h('div', 'alt'), barra(), barra()); this.e.gun.classList.toggle('incar', true); show(this.e.gun, false); } const q = e.children as unknown as HTMLElement[]; put(q[0], tr(kp.nome)); put(q[1].firstElementChild as HTMLElement, String(Math.round(kp.linha))); put(q[2], `${tr(['Altura', 'Altitude', 'Altura'])} ${Math.round(kp.altura)} m`); const poe = (el: HTMLElement, v: number, on: boolean, nome: Txt) => { el.classList.toggle('on', on); el.classList.toggle('bad', v < 0.35); el.title = tr(nome); ((el.lastElementChild as HTMLElement).firstElementChild as HTMLElement).style.transform = `scaleX(${v.toFixed(2)})`; }; poe(q[3], 1 - kp.gasto, kp.gasto > 0.03 || kp.rival !== null, T('Sua linha', 'Your line', 'Tu hilo')); poe(q[4], 1 - (kp.rival ?? 0), kp.rival !== null, T('Linha rival', 'Rival line', 'Hilo rival')); q[4].classList.add('rival'); return; } if (this.pipando) { this.pipando = false; e.replaceChildren(); this.last = null; this.weapon(); this.e.gun.classList.toggle('incar', false); } if (!a && (w.mode === 'queda' || w.mode === 'paraquedas') && g.voo.S) { const asa = w.velame === VELAMES.asa, t = w.mode === 'queda' ? (w.asas > 0.5 ? T('Macacão com asas', 'Wingsuit', 'Traje de alas') : T('Queda livre', 'Free fall', 'Caída libre')) : asa ? T('Asa-delta', 'Hang glider', 'Ala delta') : g.voo.estampa.nome; if (!this.voando) { this.voando = true; this.last = null; show(e, true); e.replaceChildren(h('div', 'cn on'), h('div', 'spd', h('b', '', '0'), h('span', '', g.set.units === 'mph' ? 'mph' : 'km/h')), h('div', 'alt')); this.e.gun.classList.toggle('incar', true); } const q = e.children; put(q[0] as HTMLElement, tr(t)); put((q[1] as HTMLElement).firstElementChild as HTMLElement, String(speedReading(Math.hypot(w.v.x, w.v.y, w.v.z), g.set.units))); const up = w.mode === 'paraquedas' ? w.v.y : 0; put(q[2] as HTMLElement, `${tr(['Altura', 'Altitude', 'Altura'])} ${Math.round(Math.max(0, g.voo.altura()))} m${up > 0.4 ? '  ▲ ' + up.toFixed(1) : ''}`); return; } if (this.voando) { this.voando = false; e.replaceChildren(); this.last = null; this.weapon(); this.e.gun.classList.toggle('incar', false); } if (!a) { if (this.last) { this.last = null; e.replaceChildren(); this.weapon(); } show(e, false); return; } const air = a.kind === 'aviao' || a.kind === 'heli';
    if (this.last !== a) { this.last = a; this.carT = 4; show(e, true); e.classList.toggle('ev', !!a.v.spec.evBase); e.replaceChildren(h('div', 'cn', a.name), h('div', 'spd', h('b', '', '0'), h('span', '', g.set.units === 'mph' ? 'mph' : 'km/h')), h('div', 'alt'), h('div', 'dmg', icon(a.v.model.crank ? 'bici' : a.kind === 'moto' ? 'moto' : a.kind === 'barco' ? 'barco' : a.kind === 'aviao' ? 'aereo' : a.kind === 'heli' ? 'heli' : 'carro'), h('i', '', h('i')))); this.e.gun.classList.toggle('incar', true); } this.carT -= dt; const q = e.children, v0 = air && 'airspeed' in a.v && (a.v as Plane).airborne ? (a.v as Plane).airspeed : a.v.speedAbs; put(q[1].firstElementChild as HTMLElement, String(speedReading(v0, g.set.units)));
    put(q[1].lastElementChild as HTMLElement, g.set.units === 'mph' ? 'mph' : 'km/h');
    q[0].classList.toggle('on', this.carT > 0 || !!a.v.spec.evBase);
    if (a.v.spec.evBase) {
      const car = a.v as Car;
      put(q[2] as HTMLElement, `EV · ${car.box.gear ? 'D' : 'R'}${car.regenerating ? ' · REGEN' : ''}`);
    }
    if (air) { const y = a.v.b.p.y, gr = Math.max(0, g.phys.ter.y(a.v.b.p.x, a.v.b.p.z)), al = Math.max(0, y - gr - 1), p = a.v as Plane, t = a.kind === 'aviao' ? tr(['Potência', 'Throttle', 'Potencia']) + ' ' + Math.round(p.throttle * 100) + '%' + (p.flaps > 0.05 ? '  Flaps ' + Math.round(p.flaps * 100) + '%' : '') : ''; const so = (a.v as unknown as { puxa?: boolean; desvia?: boolean }), auto = so.puxa || so.desvia; put(q[2] as HTMLElement, `${tr(['Altura', 'Altitude', 'Altura'])} ${Math.round(al)} m${t ? '\n' + t : ''}${auto ? '\n' + tr(['Desviando sozinho', 'Avoiding by itself', 'Esquivando solo']) : ''}`); } const k = sat(a.v.hp / 1000), D = q[3] as HTMLElement; D.classList.toggle('on', k < 0.75); D.classList.toggle('bad', k < 0.35); ((D.lastElementChild as HTMLElement).firstElementChild as HTMLElement).style.transform = `scaleX(${k.toFixed(2)})`;
  }
  /** Mission widgets: clock, bars, progress and race board. */
  private run() {
    const r = this.g.dir?.run ?? null, e = this.e; this.proximo(); const t = r && !r.def.side ? tr(r.def.title) : ''; put(e.mis, t); show(e.mis, !!t && !!this.objText); const c = r?.clock; show(e.clock, !!c); if (c) { const s = Math.max(0, c.left), k = tr(c.text), m = span(Math.ceil(s)); if (e.clock.dataset.k !== k + m) { e.clock.dataset.k = k + m; e.clock.replaceChildren(h('span', '', k), h('b', '', m)); } e.clock.classList.toggle('late', s < 15); }
    const B = r?.bars ?? []; while (e.bars.children.length > B.length) e.bars.lastElementChild!.remove(); while (e.bars.children.length < B.length) e.bars.append(h('div', 'bar', h('span'), h('i', '', h('i')))); B.forEach((b, i) => { const q = e.bars.children[i]; put(q.firstElementChild as HTMLElement, tr(b.text)); ((q.lastElementChild as HTMLElement).firstElementChild as HTMLElement).style.transform = `scaleX(${sat(b.f()).toFixed(3)})`; });
    const p = r?.progress; show(e.prog, !!p); if (p) { if (!e.prog.firstElementChild) e.prog.append(h('span'), h('i', '', h('i'))); put(e.prog.firstElementChild as HTMLElement, tr(p.text)); ((e.prog.lastElementChild as HTMLElement).firstElementChild as HTMLElement).style.transform = `scaleX(${sat(p.f).toFixed(3)})`; }
    const b = r?.board; show(e.board, !!b); if (b) { const k = `${b.pos}|${b.of}|${b.gate}|${b.lap}`; if (e.board.dataset.k !== k) { e.board.dataset.k = k; const ord = ordinal(b.pos); e.board.replaceChildren(h('div', 'pos', h('b', '', b.pos), h('sup', '', ord), h('span', '', ' / ' + b.of)), h('div', 'ri', b.laps > 1 ? h('div', '', tr(['Volta', 'Lap', 'Vuelta']) + ` ${b.lap}/${b.laps}`) : null, h('div', '', tr(['Portão', 'Gate', 'Puerta']) + ` ${b.gate}/${b.gates}`), h('div', 'rt', ''))); } put(e.board.querySelector('.rt') as HTMLElement, span(b.t, 1)); }
  }
  private crosshair(dt: number) {
    const g = this.g, P = g.player, e = this.e.cross, G = GUNS[P.gun], luneta = P.luneta && !this.film, on = !this.film && !luneta && !P.me.down && (P.aiming || (!P.auto && G.pellets > 0 && P.walker.mode === 'chao')); this.e.luneta.classList.toggle('on', luneta); if (luneta) { const q = P.mirado; put(this.e.luneta.lastElementChild as HTMLElement, q > 0 && q < 218 ? Math.round(q) + ' m' : ''); } e.classList.toggle('on', on && (G.mag > 0 || P.gun === 'chinelo')); if (on) { const s = 7 + (G.spread * 330 + P.walker.speed * 1.6) * (P.aiming ? 0.55 : 1), t = P.target; e.style.setProperty('--s', s.toFixed(1) + 'px'); e.classList.toggle('foe', !!t && g.hostile(t)); e.classList.toggle('pal', !!t && !g.hostile(t) && P.aiming); const r = P.reloading; e.classList.toggle('rel', r > 0); if (r > 0) e.style.setProperty('--r', (r * 360).toFixed(0) + 'deg'); }
    const m = this.e.hit; m.classList.toggle('on', P.hitT > 0); m.classList.toggle('kill', P.hitKill); m.classList.toggle('head', P.hitHead); const q = this.e.hurt; q.style.opacity = String(sat(P.hurtT * 1.3)); if (P.hurtT > 0) q.style.transform = `translate(-50%,-50%) rotate(${(wrapPi(g.cam.yaw - P.hurtDir)).toFixed(3)}rad)`; void dt;
  }
  private project(x: number, y: number, z: number): { x: number; y: number; back: boolean; off: boolean } { const c = this.g.pipe!.cam, W = this.ui.clientWidth, H = this.ui.clientHeight; v.set(x, y, z).applyMatrix4(c.matrixWorldInverse); const back = v.z > -0.1; v.applyMatrix4(c.projectionMatrix); let X = v.x, Y = v.y; if (back) { X = -X; Y = -Y; const m = Math.max(Math.abs(X), Math.abs(Y), 1e-3); X /= m; Y /= m; X *= 1.5; Y *= 1.5; } return { x: (X * 0.5 + 0.5) * W, y: (0.5 - Y * 0.5) * H, back, off: back || Math.abs(X) > 0.94 || Math.abs(Y) > 0.9 }; }
  /** Symbols of goals and enemies floating over the world. */
  private world() {
    const g = this.g, D = g.dir; if (!g.pipe) return; const L = D ? D.marks() : [], p = g.player.pos, W = this.ui.clientWidth, H = this.ui.clientHeight; let n = 0; const next = () => { let m = this.marks[n]; if (!m) { const ic = h('div', 'mi'), d = h('span'), el = h('div', 'mk', ic, d); this.e.marks.append(el); m = { el, ic, d, k: '' }; this.marks.push(m); } n++; return m; };
    const at = (x: number, y: number, z: number, kind: keyof typeof LOOK | 'way' | 'garagem' | 'casa', far: boolean, dim: boolean) => { const d = Math.hypot(x - p.x, z - p.z); if (!far && d > 90) return; const foe = kind === 'inimigo', q = this.project(x, y + (foe ? 2.15 : kind === 'anel' ? 0 : kind === 'carro' ? 2.4 : kind === 'pessoa' || kind === 'ajuda' ? 2.3 : 2.2), z); if (foe && d > 160) return; let X = q.x, Y = q.y; if (q.off) { if (foe && d > 45) return; const cx = W / 2, cy = H / 2, dx = X - cx, dy = Y - cy, mx = W / 2 - 46, my = H / 2 - 62, k = Math.min(mx / Math.max(1, Math.abs(dx)), my / Math.max(1, Math.abs(dy))); X = cx + dx * k; Y = cy + dy * k; if (q.back || Math.abs(dx) * k < mx * 0.2) Y = Math.max(Y, H * 0.3); if (this.touch.on) { /* clear of the map and of the thumbs */ const m = clamp(Math.min(W, H) * 0.28, 92, 124), u = clamp(Math.min(W, H) * 0.132, 46, 72); if (X < m + 60 && Y < m + 104) Y = m + 104; if (X > W - 4.4 * u && Y > H - 4.2 * u) Y = Math.max(136, H - 4.2 * u); } } const m = next(), k = kind; if (m.k !== k) { m.k = k; m.el.classList.remove('seguir'); m.el.style.removeProperty('--alvo'); const l = kind === 'way' ? ['lugar', COL.way, COL.deep] : kind === 'garagem' ? ['garagem', COL.good, '#fff'] : kind === 'casa' ? ['casa', COL.way, COL.deep] : LOOK[kind]; m.ic.replaceChildren(icon(l[0])); m.ic.style.background = foe ? 'none' : l[1]; m.ic.style.color = foe ? l[1] : l[2]; m.el.classList.toggle('foe', foe); } show(m.el, true); m.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; m.el.style.opacity = dim ? '.45' : d < 4 && !foe ? '0' : d > 14 || foe ? '1' : String(sat((d - 4) / 6)); put(m.d, foe || dim ? '' : d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'); };
    if (D && !D.run && !D.quiet) for (const q of D.places) if (q.kind === 'garagem' && Math.hypot(q.x - p.x, q.z - p.z) < 45) at(q.x, q.y, q.z, q.imovel && !D.save.imoveis[q.imovel.id] ? 'casa' : 'garagem', false, false);
    for (const alvo of L) {
      if (!alvo.m?.seguir) { at(alvo.x, alvo.y, alvo.z, alvo.kind, alvo.far, !!alvo.m?.next); continue; }
      const m = next(), d = Math.hypot(alvo.x - p.x, alvo.z - p.z);
      if (m.k !== 'seguir') {
        m.k = 'seguir'; m.el.classList.remove('foe'); m.el.classList.add('seguir');
        m.ic.replaceChildren(icon('carro')); m.ic.style.background = ''; m.ic.style.color = '';
        m.el.style.opacity = '1';
      }
      // Behind the camera use ground bearing, so a target straight behind points down.
      const q = this.project(alvo.x, alvo.y + 2.3, alvo.z);
      const dir = g.cam.dir, dx = alvo.x - p.x, dz = alvo.z - p.z;
      const ang = Math.atan2(dir.x * dz - dir.z * dx, dir.x * dx + dir.z * dz);
      const side = q.off ? ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(ang / (Math.PI / 4)) + 8) % 8] + ' ' : '';
      const mx = W / 2 - 77, my = H / 2 - 80;
      const x = q.off ? W / 2 + mx * Math.sin(ang) : q.x, y = q.off ? H / 2 - my * Math.cos(ang) : q.y;
      const X = clamp(x, 77, W - 77), Y = clamp(y, 78, this.touch.on && q.off ? H * .58 : H - 58);
      const hint = d < 20 ? T('Afaste-se', 'Back off', 'Aléjate') : d > 60 ? T('Aproxime-se', 'Catch up', 'Acércate') : T('Mantenha', 'Hold distance', 'Mantén la distancia');
      show(m.el, true);
      m.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`;
      m.el.style.setProperty('--alvo', d < 20 ? '#ff806b' : d > 60 ? '#ffcf55' : '#60ecc3');
      put(m.d, side + Math.round(d) + ' m · ' + tr(hint));
    }
    if (D?.way && !D.run && !g.mundo.guia.length) at(D.way.x, g.phys.ter.y(D.way.x, D.way.z), D.way.z, 'way', true, false); for (let i = n; i < this.marks.length; i++) show(this.marks[i].el, false);
    // how close guards are to noticing
    let k = 0; if (g.pipe) for (const f of g.fighters) { if (f.side !== 'inimigo' || f.p.dead || f.p.down || f.mind === 'combate' || f.aware < 0.04) continue; const q = f.p.p; if (Math.hypot(q.x - p.x, q.z - p.z) > 60) continue; f.p.headPos(E); const s = this.project(E.x, E.y + 0.5, E.z); if (s.off) continue; let el = this.eyes[k]; if (!el) { el = h('div', 'eye', icon('olho')); this.e.eyes.append(el); this.eyes.push(el); } k++; show(el, true); el.style.transform = `translate(${s.x.toFixed(0)}px,${s.y.toFixed(0)}px) translate(-50%,-100%)`; el.style.setProperty('--k', (sat(f.aware) * 100).toFixed(0) + '%'); el.classList.toggle('hot', f.mind !== 'posto'); } for (let i = k; i < this.eyes.length; i++) show(this.eyes[i], false);
  }
  private bubbles(dt: number) { const g = this.g; for (let i = this.bub.length - 1; i >= 0; i--) { const b = this.bub[i]; if ((b.t -= dt) <= 0 || b.p.gone || b.p.dead || b.p.dist > 26 || !g.pipe) { b.el.remove(); this.bub.splice(i, 1); continue; } b.p.headPos(E); const s = this.project(E.x, E.y + 0.34, E.z); show(b.el, !s.off); if (!s.off) { b.el.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.12 - b.p.dist / 60, 0.7, 1).toFixed(2)})`; b.el.style.opacity = String(sat(b.t * 3) * sat((26 - b.p.dist) / 6)); } } }
}

import { CANTIGAS } from '../audio/cantigas.ts';
import { PIANISTAS } from '../audio/pianistas.ts';
import { RODA } from '../audio/roda.ts';
import { duracao, linha, segundos, type Partitura } from '../audio/partitura.ts';
import { Sala } from '../audio/sala.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { PianoScene } from '../game/piano.ts';
import { button, h, put } from './dom.ts';
import type { Hud } from './hud.ts';
import type { Page } from './pages.ts';
import './recital.css';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const tempo = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const VOLTAR = T('Voltar', 'Back', 'Volver');
const PAUSAR = T('Pausar', 'Pause', 'Pausar');
const CONTINUAR = T('Continuar', 'Continue', 'Continuar');
const TOCAR = T('Tocar', 'Play', 'Tocar');
const MIC = T('Ativar microfone', 'Enable microphone', 'Activar micrófono');
const DESLIGAR = T('Desligar microfone', 'Turn off microphone', 'Desactivar micrófono');
const LOCAL = T('O microfone só mede sua voz aqui. Nada é gravado ou enviado.', 'The microphone only measures your voice here. Nothing is recorded or sent.', 'El micrófono solo mide tu voz aquí. No se graba ni se envía nada.');
const SEM_MIC = T('Microfone indisponível. Você pode cantar sem ele.', 'Microphone unavailable. You can still sing along.', 'Micrófono no disponible. Puedes cantar sin él.');
const teclas = 'AWSEDFTGYHUJKOLPZXCVBNM,.';
const codigos = [...teclas].map(c => c === ',' ? 'Comma' : c === '.' ? 'Period' : 'Key' + c);
const nomes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const teclasPretas = new Set([1, 3, 6, 8, 10]);

/** An optional level meter. No playback path, recording buffer or network access. */
function medidor(ctx: AudioContext | null) {
  let stream: MediaStream | null = null, source: MediaStreamAudioSourceNode | null = null;
  let meter: AnalyserNode | null = null, epoch = 0;
  const sample = new Float32Array(1024), msg = h('small', '', tr(LOCAL));
  const barra = h('meter', 'voz') as HTMLMeterElement;
  barra.setAttribute('aria-label', tr(T('Volume da voz', 'Voice level', 'Volumen de voz')));
  const toggle = button(tr(MIC), () => { if (stream) stop(); else void start(); }, 'r-control');
  const el = h('div', 'medidor', h('div', '', toggle, barra), msg);
  function stop() {
    epoch++;
    source?.disconnect(); source = null; meter = null;
    stream?.getTracks().forEach((t) => t.stop()); stream = null;
    barra.value = 0; toggle.disabled = false; put(toggle, tr(MIC)); toggle.setAttribute('aria-pressed', 'false');
  }
  async function start() {
    const ticket = ++epoch;
    toggle.disabled = true; put(msg, tr(LOCAL));
    try {
      if (!ctx || !navigator.mediaDevices?.getUserMedia) throw Error();
      const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (ticket !== epoch || document.hidden) { s.getTracks().forEach((t) => t.stop()); return; }
      stream = s;
      source = ctx.createMediaStreamSource(s); meter = ctx.createAnalyser(); meter.fftSize = sample.length;
      source.connect(meter);
      s.getAudioTracks()[0].onended = stop;
      toggle.disabled = false; put(toggle, tr(DESLIGAR)); toggle.setAttribute('aria-pressed', 'true');
    } catch {
      if (ticket === epoch) { stop(); put(msg, tr(SEM_MIC)); }
    }
  }
  return { el, stop, tick() {
    if (!meter) return;
    meter.getFloatTimeDomainData(sample);
    let p = 0; for (const v of sample) p += v * v;
    barra.value = Math.min(1, 5 * Math.sqrt(p / sample.length));
  } };
}

export function recitalPage(H: Hud, modo: 'piano' | 'karaoke'): Page {
  const piano = modo === 'piano', lista: Partitura[] = piano ? PIANISTAS : [RODA[0], ...CANTIGAS, RODA[1]];
  const cena = piano ? new PianoScene(H.g) : null;
  const audio = H.g.audio?.recital(), sala = audio && new Sala(audio.ctx, audio.dest);
  const mic = piano ? null : medidor(audio?.ctx ?? null);
  const nome = tr(piano ? T('Piano do saguão', 'Lobby piano', 'Piano del vestíbulo') : T('Karaokê', 'Karaoke', 'Karaoke'));
  const livre = tr(T('Piano livre', 'Free play', 'Piano libre'));
  const palco = h('div', 'r-palco'), escolhas = h('div', 'r-lista');
  const sair = button('×', () => H.pages.back(), 'r-sair');
  sair.setAttribute('aria-label', tr(VOLTAR));
  const cab = h('header', '', h('div', '', h('small', '', piano ? 'RAINHA DO ATLÂNTICO  /  01' : 'BAR MARÉ ALTA  /  01'), h('h2', '', nome)), sair);
  const repertorio = tr(T('Repertório', 'Repertoire', 'Repertorio'));
  const biblioteca = h('div', 'r-biblioteca', h('h3', '', repertorio), escolhas);
  const mesa = h('div', 'r-mesa', cab, h('div', 'r-corpo', biblioteca, palco));
  const el = h('div', 'page recital ' + modo, mesa);
  const tema = h('h3'), autor = h('p', 'r-autor'), atual = h('div', 'r-verso'), depois = h('p', 'r-proxima');
  const instrucoes = tr(T('Toque nas teclas ou use as letras do teclado.', 'Tap the keys or use the letters on your keyboard.', 'Pulsa las teclas o usa las letras del teclado.'));
  const convite = tr(T('Escolha uma música', 'Choose a song', 'Elige una canción'));
  const termino = tr(T('Música concluída', 'Song complete', 'Canción terminada'));
  const rotulo = h('small', 'r-modo', tr(piano ? T('Toque junto', 'Play along', 'Toca a la vez') : T('Cante junto', 'Sing along', 'Canta a la vez')));
  const progresso = h('progress') as HTMLProgressElement;
  progresso.value = 0; progresso.setAttribute('aria-label', nome);
  const inicio = h('time', '', '0:00'), fim = h('time', '', '0:00');
  const linhaTempo = h('div', 'r-tempo', inicio, progresso, fim);
  const teclado = h('div', 'r-teclas');
  const pressionadas = new Map<number, number>();
  const botoes: HTMLButtonElement[] = [];
  const ctrl = button('', alternar, 'r-control r-principal');
  const reiniciar = button(tr(T('Recomeçar', 'Restart', 'Reiniciar')), () => selecionar(indice), 'r-control');
  const controles = h('div', 'r-controles', ctrl, reiniciar);
  let indice = -1;
  // Keep the 3D handover unobstructed. The first key or score waits for the
  // player to reach the bench, including on slow devices and after tab switches.
  let pendente = false, saindo = false, primeiraTecla: number | null = null;
  const estado = h('span'), troca = h('div', 'r-troca', estado);
  const trocar = button(repertorio, () => painel('lista'), 'r-control r-trocar');
  const teclasBtn = button(tr(T('Teclas', 'Keys', 'Teclas')), () => abrirTeclas(!!teclado.hidden), 'r-control r-manual');
  function abrirTeclas(abrir: boolean) {
    teclado.hidden = !abrir;
    teclasBtn.setAttribute('aria-expanded', String(abrir));
  }
  function painel(tela: 'lista' | 'troca' | 'tocando') {
    if (el.dataset.tela === tela) return;
    el.dataset.tela = tela;
    cab.hidden = biblioteca.hidden = tela !== 'lista';
    palco.hidden = tela !== 'tocando';
    troca.hidden = tela !== 'troca';
    const acao = tela === 'tocando' ? tr(T('Levantar', 'Stand up', 'Levantarse')) :
      tela === 'troca' ? tr(T('Cancelar', 'Cancel', 'Cancelar')) : tr(VOLTAR);
    put(sair, tela === 'lista' ? '×' : acao);
    sair.setAttribute('aria-label', acao);
    (tela === 'lista' ? cab : tela === 'troca' ? troca : controles).append(sair);
    if (el.isConnected && H.g.input.device !== 'toque') {
      const foco = tela === 'lista' ? botoes.find(b => b.getAttribute('aria-pressed') === 'true') ?? botoes[0] :
        tela === 'tocando' ? indice >= 0 ? ctrl : trocar : sair;
      foco.focus({ preventScroll: true });
    }
  }
  function devolver() {
    if (!cena || saindo) return;
    saindo = true; pendente = false; primeiraTecla = null;
    sala?.pausa(); pressionadas.clear();
    cena.notes(new Set()); cena.finish();
    painel('troca'); sair.hidden = true;
  }
  function selecionar(i: number) {
    if (saindo) return;
    indice = i;
    const musica = lista[i];
    for (const b of botoes) b.setAttribute('aria-pressed', String(b.dataset.faixa === String(i)));
    put(tema, musica?.titulo ?? (piano ? livre : convite));
    put(autor, musica?.autor ?? (piano ? instrucoes : 'Bar Maré Alta'));
    tema.title = musica?.edicao ?? '';
    linhaTempo.hidden = ctrl.hidden = reiniciar.hidden = !musica;
    controles.hidden = !piano && !musica;
    rotulo.hidden = piano && !musica;
    progresso.max = musica ? duracao(musica) : 1;
    put(fim, tempo(musica ? segundos(musica) : 0));
    if (cena) {
      if (audio?.ctx.state === 'suspended') void audio.ctx.resume();
      if (cena.phase === 'idle') cena.start();
      if (cena.phase === 'idle') { H.pages.back(); return; }
      pendente = true;
      pressionadas.clear();
      abrirTeclas(!musica);
      painel(cena.phase === 'playing' ? 'tocando' : 'troca');
    } else sala?.tocar(musica ?? null);
    atualizar();
  }
  function alternar() {
    if (indice < 0) selecionar(0);
    else if (sala?.tocando) sala.pausa();
    else sala?.continua();
    atualizar();
  }
  function opcao(i: number) {
    const p = lista[i];
    const b = button(h('span', 'r-n', p ? String(i + 1).padStart(2, '0') : '♫'), () => selecionar(i), 'r-opcao');
    b.dataset.faixa = String(i);
    b.append(h('span', 'r-tit', p?.titulo ?? livre, piano && p ? h('small', '', p.autor) : null),
      h('time', '', p ? tempo(segundos(p)) : '∞'));
    escolhas.append(b); botoes.push(b);
  }
  lista.forEach((_, i) => opcao(i));
  if (piano) opcao(-1);
  const nomeFaixa = h('div', 'r-nome', rotulo, tema, autor);
  palco.append(nomeFaixa);
  function tocar(n: number) {
    if (saindo) return;
    if (cena?.phase === 'idle') { primeiraTecla = n; selecionar(-1); return; }
    if (cena?.phase !== 'playing') return;
    sala?.tecla(n); pressionadas.set(n, performance.now() + 230);
  }
  if (piano) {
    estado.setAttribute('role', 'status');
    mesa.append(troca);
    controles.append(teclasBtn, trocar);
    nomeFaixa.append(linhaTempo);
    let brancas = 0;
    for (let n = 60; n <= 84; n++) {
      const preta = teclasPretas.has(n % 12), letra = teclas[n - 60] ?? '';
      const b = button(h('span', '', letra), () => {}, preta ? 'r-preta' : 'r-branca');
      b.dataset.n = String(n);
      b.setAttribute('aria-label', nomes[n % 12] + (Math.floor(n / 12) - 1) + ' ' + letra);
      b.style.left = (brancas - (preta ? .32 : 0)) / 15 * 100 + '%';
      if (!preta) brancas++;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); tocar(n); });
      b.addEventListener('click', (e) => { if (!e.detail) tocar(n); });
      teclado.append(b);
    }
    palco.append(controles, teclado);
  } else {
    palco.append(h('div', 'r-canto', atual, depois), linhaTempo, controles);
  }
  if (mic) palco.append(mic.el);
  const teclasDOM = [...teclado.querySelectorAll('button')];
  function atualizar() {
    if (cena) {
      if (saindo || cena.phase !== 'playing') {
        if (!troca.hidden) put(estado, tr(cena.status));
        return;
      }
      if (pendente) {
        pendente = false;
        painel('tocando');
        sala?.tocar(lista[indice] ?? null);
        if (primeiraTecla !== null) { tocar(primeiraTecla); primeiraTecla = null; }
      }
    }
    sala?.tick(); mic?.tick();
    const p = lista[indice], t = sala?.beat ?? 0;
    if (p) {
      progresso.value = Math.max(0, t);
      put(inicio, tempo(progresso.value * 60 / p.bpm));
      put(ctrl, tr(sala?.tocando ? PAUSAR : sala?.fim ? TOCAR : CONTINUAR));
    }
    if (cena) {
      if (sala?.fim) { devolver(); return; }
      const now = performance.now();
      const notas = new Set<number>();
      if (sala?.tocando && p) for (const acorde of p.notas) {
        const [a, d] = acorde;
        if (t >= a && t < a + d * .93) for (let i = 2; i < acorde.length; i++) notas.add(acorde[i]);
      }
      for (const [n, ate] of pressionadas) {
        if (now < ate) notas.add(n); else pressionadas.delete(n);
      }
      // Only the compact on-screen keyboard wraps octaves. The arms travel
      // to the original bass and treble registers on the grand piano.
      cena.notes(notas);
      if (!teclado.hidden) {
        const visiveis = new Set<number>();
        for (const n of notas) visiveis.add(n < 60 ? 60 + n % 12 : n > 84 ? 72 + n % 12 : n);
        for (const b of teclasDOM) b.classList.toggle('tocada', visiveis.has(Number(b.dataset.n)));
      }
    } else if (p) {
      const l = linha(p, t);
      put(atual, sala?.fim ? termino : t < 0 ? String(Math.ceil(-t)) : l.atual);
      put(depois, sala?.fim ? '' : l.proxima);
      atual.style.setProperty('--cantado', (t < 0 || sala?.fim ? 100 : l.parte * 100) + '%');
    } else {
      put(atual, '♪  ♫  ♪'); put(depois, '');
    }
  }
  const esconder = (e: Event) => { if (e.type === 'pagehide' || document.hidden) { mic?.stop(); sala?.pausa(); } };
  document.addEventListener('visibilitychange', esconder);
  window.addEventListener('pagehide', esconder);
  // In particular, holding the interaction key while opening the menu must
  // not count as a new piano key press.
  const repeticao = (e: KeyboardEvent) => {
    if (e.repeat && H.pages.top?.el === el && (codigos.includes(e.code) || e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  };
  if (cena) {
    painel('lista');
    window.addEventListener('keydown', repeticao, true);
  } else selecionar(-1);
  return {
    id: 'recital', el, first: '.r-opcao', live: piano,
    tick(dt) {
      if (cena) {
        cena.update(dt);
        if (H.pages.top?.el !== el) return;
        if (saindo && cena.phase === 'idle') { H.pages.back(); return; }
      }
      atualizar();
    },
    back() {
      if (!cena || cena.phase === 'idle') return;
      if (cena.phase === 'playing' && !biblioteca.hidden) painel('tocando');
      else devolver();
      return false;
    },
    key(code) {
      if (saindo || cena?.phase === 'handover') return code !== 'Escape' && code !== 'Backspace' && code !== 'Tab';
      if (cena && code === 'Space' && !biblioteca.hidden) {
        (botoes.find(b => b === document.activeElement) ?? botoes[0]).click();
        return true;
      }
      if (code === 'Space') { alternar(); return true; }
      if (piano) {
        const i = codigos.indexOf(code);
        if (i !== -1) { tocar(60 + i); return true; }
      }
      return false;
    },
    closed() {
      window.removeEventListener('keydown', repeticao, true);
      cena?.dispose();
      mic?.stop(); sala?.fechar(); audio?.close();
      document.removeEventListener('visibilitychange', esconder);
      window.removeEventListener('pagehide', esconder);
    },
  };
}

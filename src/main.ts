// Start-up: loading screen, building the city, title screen over the living world, new game or continue.
import '@fontsource/barlow-condensed/500.css'; import '@fontsource/barlow-condensed/600.css'; import '@fontsource/barlow-condensed/700.css'; import '@fontsource/barlow/400.css'; import '@fontsource/barlow/500.css'; import '@fontsource/barlow/600.css';
import '@fontsource/caveat/500.css'; import '@fontsource/lobster/400.css'; import '@fontsource/righteous/400.css'; import '@fontsource/alfa-slab-one/400.css'; import '@fontsource/archivo-black/400.css'; import '@fontsource/pacifico/400.css'; import '@fontsource/bungee/400.css'; import '@fontsource/anton/400.css';
// Cyrillic letters, fetched only when a text needs them
import '@fontsource/fira-sans/cyrillic-400.css'; import '@fontsource/fira-sans/cyrillic-500.css'; import '@fontsource/fira-sans/cyrillic-600.css'; import '@fontsource/fira-sans-condensed/cyrillic-500.css'; import '@fontsource/fira-sans-condensed/cyrillic-600.css'; import '@fontsource/fira-sans-condensed/cyrillic-700.css'; import '@fontsource/russo-one/cyrillic-400.css';
import './ui/style.css';
import { atualizacao } from './core/atualizacao.ts';
import { EscalaPC, Ritmo } from './core/ritmo.ts';
import { APARELHO, aperto, fimDaAbertura, vigia } from './core/aparelho.ts';
import { Loader, grupos, solta, url } from './core/assets.ts';
import { Audio } from './core/audio.ts';
import { PADRAO, pecas } from './game/roupas.ts';
import { firstLang, lang, setLang, tr, type Txt } from './core/i18n.ts';
import { Input } from './core/input.ts';
import { fresh, loadGame, SAVE_ERROR, storeGame, type Save } from './core/save.ts';
import { ajustarMovel, escalaMovel, type Nivel } from './core/qualidadeMovel.ts';
import { PRESETS, ORDER, guess, loadSettings } from './core/settings.ts';
import { acompanha, entra, instalado, ouve } from './core/tela.ts';
import type { Shot } from './game/camera.ts';
import { Director } from './game/director.ts';
import { Game } from './game/game.ts';
import { U } from './gfx/materials.ts';
import { PLACA } from './gfx/batch.ts';
import { Pipeline } from './gfx/pipeline.ts';
import { detailTexture, leafTexture, peopleTextures } from './gfx/textures.ts';
import { MISSIONS } from './story/missions.ts';
import { button, h } from './ui/dom.ts';
import { Hud } from './ui/hud.ts';
import { AUTOR, logo, choicePage, downloadButton, mapaInicial, titlePage } from './ui/menu.ts';
import { visitas } from './core/visitas.ts';
import type { Hero } from './game/par.ts';
import type { Weather } from './world/env.ts';
import { aplicarPassagem, registrarPassagem, type Passagem } from './game/continuidade.ts';
import { regiao } from './world/mundo.ts';
import { abreCidade, destino as dadosCidade } from './world/cidades/index.ts';
import { CIDADE } from './world/map.ts';
import { MODOS } from './game/viagem.ts';
import { postal } from './ui/viagem.ts';
import { Layout } from './world/layout.ts';
import { RoadNet } from './world/roads.ts';
import { Terrain } from './world/terrain.ts';
import { WorldView } from './world/view.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const verificacao = atualizacao.iniciar(instalado());
const q = new URLSearchParams(location.search), canvas = document.getElementById('c') as HTMLCanvasElement, ui = document.getElementById('ui')!, set = loadSettings(), draw = q.get('norender') === null, direct = q.has('direto') || (q.has('manual') && !q.has('titulo')); const wish = q.get('idioma'); if (wish) set.lang = wish as typeof set.lang; if (!(await setLang(set.lang))) { set.lang = firstLang() === set.lang ? 'en' : firstLang(); if (!(await setLang(set.lang))) { set.lang = 'en'; await setLang('en'); } }

// ---- loading screen
const TIPS: Txt[] = [T('A biruta no minimapa mostra o vento de verdade. Ele empurra barcos, aviões e paraquedas.', 'The windsock on the minimap shows the real wind. It pushes boats, planes and parachutes.', 'La manga de viento del minimapa muestra el viento real. Empuja barcos, aviones y paracaídas.'), T('A polícia procura pelo que as testemunhas viram. Troque de roupa ou de carro e some do mapa.', 'The police look for what witnesses saw. Change clothes or car and you vanish.', 'La policía busca lo que vieron los testigos. Cambia de ropa o de coche y desapareces.'), T('Toda missão pode ser jogada de novo pela pausa ou pelo celular.', 'Every mission can be played again from the pause menu or the phone.', 'Todas las misiones se pueden repetir desde la pausa o el celular.'), T('Há 30 pipas presas em telhados, píeres e montanhas.', 'There are 30 kites stuck on roofs, piers and mountains.', 'Hay 30 cometas atascadas en tejados, muelles y montañas.'), T('São Telmo tem uma barraca de comida para cada estado do Brasil e para o Distrito Federal. Prove as 27.', 'São Telmo has a food stall for every state of Brazil and for the Federal District. Try all 27.', 'São Telmo tiene un puesto de comida para cada estado de Brasil y para el Distrito Federal. Prueba los 27.'), T('As ruas têm nomes de estados. Se estiver perdida na Av. Goiás, siga reto até a Av. Brasil.', 'Streets are named after Brazilian states. If you get lost on Av. Goiás, go straight until Av. Brasil.', 'Las calles llevan nombres de estados. Si te pierdes en la Av. Goiás, sigue derecho hasta la Av. Brasil.'), T('Todo mundo fala português do Brasil. O idioma da legenda e dos menus se troca em Ajustes.', 'Everyone speaks Brazilian Portuguese. Change the language of subtitles and menus in Settings.', 'Todos hablan portugués de Brasil. El idioma de los subtítulos y menús se cambia en Ajustes.')];
/** One look at what the page before this one left behind. */
const recado = (k: string) => { try { const v = sessionStorage.getItem('vento-sul.' + k); sessionStorage.removeItem('vento-sul.' + k); return v; } catch { return null; } };
const input = new Input(canvas, set);
let audio: Audio | undefined, renderer: Pipeline['r'] | undefined;
let gpu: string | undefined;
// A city change shares the running app. Never count its own startup marker
// as a previous crash or change the texture set halfway through a journey.
let nivelLeve: number | undefined;
const preferencia = set.quality;
const solicitado = ORDER.find(n => n === q.get('q'));
function carregamento(destino?: string, quadro?:HTMLCanvasElement, continuo=false) {
  const viajou = destino ?? recado('viagem'), novo = destino ? null : recado('novo');
  const guardado = loadGame();
  const retomar = !destino && recado('retomar') === atualizacao.edicao && !novo && !viajou;
  const onde = abreCidade(destino ?? (!novo && !direct && (guardado?.percurso || guardado?.mundo) ? guardado.cidade : q.get('cidade')) ?? (novo ? 'saotelmo' : guardado?.cidade ?? 'saotelmo'));
  const bar = h('i'), word = h('p', '', tr(TIPS[Math.floor(Math.random() * TIPS.length)])), load = h('div', 'load', logo(), h('p', 'casa', tr(AUTOR)), h('div', 'sockbar', bar), word); ui.replaceChildren(load);
  if(quadro&&destino){
    load.classList.add('transicao');
    word.textContent=tr(T('Chegando a','Arriving in','Llegando a'))+' '+dadosCidade(destino).nome;
    if(continuo)load.replaceChildren(quadro);
    else load.replaceChildren(quadro,h('section','',word,h('div','sockbar',bar)));
  }else if (viajou && !novo) onde.then((d) => { const f = h('div', 'chegando'); f.style.backgroundImage = `url(${postal(d.id)})`; load.classList.add('viajando'); load.prepend(f); load.querySelector('.logo')?.replaceWith(h('div', 'bemvindo', h('small', '', d.id === 'saotelmo' ? '' : d.estado), h('h1', '', d.nome), h('p', '', tr(d.frase)))); word.hidden = true; }).catch(() => {}); const progress = (k: number) => bar.style.setProperty('--p', k.toFixed(3)), breathe = () => new Promise<void>((r) => setTimeout(r, 12));
  const stop = (t: Txt, retry = true) => { word.hidden = false; word.textContent = tr(t); load.querySelector('.sockbar')?.remove(); if (retry) load.append(h('div', 'btns', button(tr(T('Tentar de novo', 'Try again', 'Intentar de nuevo')), () => location.reload(), 'btn main'))); };
  return { continuo, destino, viajou, novo, retomar, guardado, onde, load, progress, breathe, stop };
}

/** Size of the picture on the page, in points: what one really sees, also with the bars of a phone's browser. */
const tela = (): [number, number] => [canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight];

async function start({ continuo, destino, viajou, novo, retomar, guardado, onde, load, progress, breathe, stop }: ReturnType<typeof carregamento>, passagem?: Passagem) {
  const ciclo = new AbortController(), { signal } = ciclo;
  let perdida = false;
  if (gpu === undefined) {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe && draw) { stop(T('Este navegador não tem WebGL 2. Atualize-o ou abra o jogo no Chrome, Edge, Firefox ou Safari recentes.', 'This browser has no WebGL 2. Update it, or open the game in a recent Chrome, Edge, Firefox or Safari.', 'Este navegador no tiene WebGL 2. Actualízalo o abre el juego en Chrome, Edge, Firefox o Safari recientes.'), false); return; }
  const ext = probe?.getExtension('WEBGL_debug_renderer_info'); gpu = probe && ext ? String(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; probe?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  const mobile = APARELHO.movel, leve = mobile ? (nivelLeve ??= aperto()) : 0;
  const name: Nivel = leve ? 'baixa' : solicitado ?? (preferencia === 'auto'
    ? guess(gpu, mobile, navigator.hardwareConcurrency || 4, APARELHO.ios, APARELHO.memoria)
    : preferencia);
  const preset = structuredClone(PRESETS[name]);
  preset.escolhaInicial = preferencia;
  const perfil = mobile ? ajustarMovel(preset, name, leve) : undefined;
  const ritmo = mobile ? new Ritmo(.87, leve ? .55 : .62, true) : null;
  const escala = ritmo ?? new EscalaPC();
  const base = (w: number, h: number) => mobile
    ? escalaMovel(name, leve, w, h, window.devicePixelRatio)
    : PRESETS[name].q.scale;
  if (mobile) {
    vigia(leve);
    preset.q.scale = base(...tela());
  }
  progress(0.02); const loader = new Loader(!leve, preset.celular); let got = 0; loader.onProgress = (f) => { got = Math.max(got, f); progress(0.05 + got * 0.55); }; const files = onde.then((d) => loader.all(grupos(d.id, CIDADE.dispensa, CIDADE.traz))); files.catch(() => {}); await onde; await breathe();
  const net = new RoadNet(); await breathe(); const ter = new Terrain(net); await breathe(); const lay = new Layout(net, ter);
  const tirar = new Set(regiao(CIDADE.id).limpar);
  if(tirar.size)lay.plants=lay.plants.filter((_,i)=>!tirar.has(i));
  await breathe(); const view = new WorldView(net, ter, lay), assets = await files; progress(0.63); await breathe(); let pipe: Pipeline | null = null;
  if (draw) {
    if (perfil) PLACA.simples = (m, key) => loader.simplifica(m, key, perfil.vertices);
    pipe = new Pipeline(canvas, preset.q, !mobile, renderer); renderer = pipe.r; if (import.meta.env.DEV) pipe.r.debug.onShaderError = (g, prog, vs, fs) => { const S = (s: WebGLShader) => { const l = g.getShaderInfoLog(s) ?? ''; if (!l.trim()) return ''; const m = /ERROR: \d+:(\d+)/.exec(l), src = g.getShaderSource(s)!.split('\n'); return l.slice(0, 700) + (m ? '\n>> ' + src[+m[1] - 1].slice(0, 900) : ''); }; console.error('SHADER ' + g.getProgramInfoLog(prog) + S(vs) + S(fs)); };
    const pequeno = perfil && !perfil.detalhe;
    const aniso = Math.min(perfil?.aniso ?? 8, pipe.r.capabilities.getMaxAnisotropy() || 1);
    U.uDet.value ??= await detailTexture(url(pequeno ? 'detail_m.webp' : 'detail.webp'), aniso, !!pequeno);
    progress(0.67);
    U.uLeaf.value ??= await leafTexture(url(perfil && !perfil.folhas ? 'leaves_m.webp' : 'leaves.webp'), aniso);
    progress(0.7);
    await peopleTextures(pipe.r, perfil?.pessoas ?? (name === 'alta' || name === 'ultra' ? 1024 : 512),
      Math.min(aniso, 4), assets.people.has('prefeito/body.0') || assets.people.has('prefeito/body.1'),
      f => progress(.7 + .08 * f), perfil?.rostos);
    progress(0.78);
    await breathe();
    await view.build(pipe, assets.world, pipe.samplesAt(...tela()) > 0, name === 'baixa' || !!pequeno);
    progress(0.9);
    await breathe();
    const fit = () => {
      if (signal.aborted) return;
      const [w, h] = tela(), cheia = base(w, h);
      preset.q.scale = cheia * (solicitado ? 1 : escala.k);
      pipe!.resize(w, h, false, cheia);
    };
    fit();
    addEventListener('resize', fit, { signal });
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(fit);
      observer.observe(canvas);
      signal.addEventListener('abort', () => observer.disconnect());
    }
    addEventListener('orientationchange', () => { for (const t of [120, 400, 900]) setTimeout(fit, t); }, { signal });
    signal.addEventListener('abort', ouve(() => { fit(); setTimeout(fit, 150); })); if (!preset.grass && view.grass) view.grass.visible = false;
  }
  const g = await Game.create({ net, ter, lay, view, assets }, pipe, set, input, preset), z = lay.spots.zefa ?? lay.spots.chegada; solta(assets); view.ground.chunks.clear(); if (mobile) g.phys.folga = 3; g.spawnPlayer('teo', z.x, z.y, z.z, z.r); g.env.setTime(8.5); audio ??= new Audio(g); audio.g = g; g.audio = audio; const dir = (g.dir = new Director(g)); progress(0.95); await breathe(); const hud = (g.hud = new Hud(g, ui));
  { /* what the two of them will be wearing: nobody is shown before their clothes are here */ const s = loadGame(), L = [...pecas('teo', PADRAO.teo), ...pecas('nando', PADRAO.nando)]; if (s) for (const p of ['teo', 'nando'] as const) L.push(...pecas(p, s.veste[p], s.camisas[p], p === s.hero ? s.colete : '')); for (const id of new Set(L)) g.guarda.traz(id); await Promise.race([g.guarda.pronto(), new Promise((r) => setTimeout(r, 9000))]); } progress(1);

  // ---- title: the camera visits the city while the menu waits
  const V = (x: number, y: number, z0: number) => ({ x, y, z: z0 }); const VIEWS: { s: Shot; at: [number, number]; hour: number; sky: Weather }[] = [
    { s: { from: V(905, 14, -30), from2: V(897, 12, 24), to: V(800, 16, 84), to2: V(796, 16, 140), fov: 47, dur: 18 }, at: [848, 20], hour: 6.75, sky: 'limpo' }, { s: { from: V(-52, 58, -36), from2: V(-70, 66, -8), to: V(-330, 108, -120), to2: V(-330, 112, -100), fov: 46, dur: 17 }, at: [-120, -60], hour: 17.5, sky: 'limpo' },
    { s: { from: V(418, 7.5, 214), from2: V(421, 9.5, 168), to: V(440, 30, 0), to2: V(444, 36, -20), fov: 52, dur: 17 }, at: [424, 130], hour: 20.4, sky: 'limpo' }, { s: { from: V(128, 26, 392), from2: V(160, 21, 372), to: V(120, 17, 340), to2: V(112, 16, 318), fov: 48, dur: 16 }, at: [140, 350], hour: 7.6, sky: 'limpo' },
  ];
  if (CIDADE.vistas) VIEWS.splice(0, VIEWS.length, ...CIDADE.vistas.map((v) => ({ s: { from: V(...v.de), from2: V(...v.de2), to: V(...v.para), to2: V(...v.para2), fov: v.fov, dur: 17 }, at: [(v.de[0] + v.para[0]) / 2, (v.de[2] + v.para[2]) / 2] as [number, number], hour: v.hora, sky: v.ceu })));
  let title = false, vi = 0, vt = 0, swap = 0; const view1 = (i: number) => { const s = VIEWS[i], P = g.player, y = Math.max(ter.y(s.at[0], s.at[1]), 0) + 0.1; P.warp(s.at[0], g.phys.floor(s.at[0], s.at[1], y + 1.6) + 0.05, s.at[1], 0); P.me.hidden = true; g.env.setTime(s.hour); g.env.set(s.sky, true); g.cam.play(s.s); vt = 0; };
  const showTitle = () => { title = true; dir.quiet = true; hud.pages.title = true; g.player.control = false; view1(vi); hud.fade(0, 1.2); g.audio?.music('abertura'); const opcoes={save:loadGame(),go:()=>enter(loadGame()??fresh(),false),fresh:()=>choose()};
    hud.pages.push(titlePage(hud,opcoes));
    if(!novo&&q.get('mapa')==='1'){
      q.delete('mapa');
      const u=new URL(location.href);u.searchParams.delete('mapa');
      history.replaceState(history.state,'',u);
      mapaInicial(hud,opcoes);
    }
  };
  // ---- both of them wait on the promenade while the player makes up their mind
  let picking = false; const SPOT = { x: 829.2, z: 58, yaw: 0 };
  const stage = (who: Hero | null, secs: number) => { const y = g.player.y, k = who === 'teo' ? -0.34 : who === 'nando' ? 0.34 : 0, x = SPOT.x + k * 0.6, z = SPOT.z + (who ? 2.5 : 3.1); if (secs) g.cam.glide(secs); g.cam.play({ from: V(x, y + 1.4, z), to: V(SPOT.x + k * 1.6, y + 1.18, SPOT.z - 3), from2: V(x, y + 1.41, z - 0.14), to2: V(SPOT.x + k * 1.6, y + 1.2, SPOT.z - 3), fov: 36, dur: 14 }); };
  const choose = () => {
    const inicio = hud.pages.top?.el;
    if (inicio) inicio.dataset.escolhendo = '';
    if (CIDADE.id !== 'saotelmo') { /* the story begins in São Telmo */ hud.fade(1, 0.35); try { sessionStorage.setItem('vento-sul.novo', '1'); } catch { /* then from the title */ } setTimeout(() => { const u = new URL(location.href); u.searchParams.delete('cidade'); if (u.href === location.href) location.reload(); else location.replace(u); }, 400); return; }
    hud.fade(1, 0.35); setTimeout(() => {
      if (!title) return; picking = true; const P = g.player, y = g.phys.floor(SPOT.x, SPOT.z, ter.y(SPOT.x, SPOT.z) + 2.4) + 0.03; dir.save = fresh(); P.warp(SPOT.x, y, SPOT.z, SPOT.yaw); dir.couple('teo'); P.warp(SPOT.x - 0.5, y, SPOT.z, 0.16); const q = g.par!; q.beside(SPOT.x + 0.5, y, SPOT.z, -0.16); q.stay = true; P.me.show(true); g.env.setTime(7.1); g.env.set('limpo', true); for (const p of [...g.people]) if (p !== P.me && p !== q.p && Math.hypot(p.p.x - SPOT.x, p.p.z - SPOT.z) < 14) g.dismiss(p); stage(null, 0);
      hud.pages.push(choicePage(hud, { look: (id) => { stage(id, 0.55); const w = id === P.me.id ? P.me : q.p, o = w === P.me ? q.p : P.me, lens = V(SPOT.x + (w === P.me ? -0.2 : 0.2), y + 1.5, SPOT.z + 2.4), h = w.headPos(V(0, 0, 0)); w.an.mood = 0.6; o.an.mood = 0.15; q.eyes = w === q.p ? lens : h; P.me.watch(w === P.me ? lens : h); }, go: (id) => { picking = false; const s = fresh(); s.hero = id; enter(s, true); }, back: () => { if (inicio) delete inicio.dataset.escolhendo; picking = false; q.remove(); g.par = null; view1(vi); hud.fade(0, 0.8); } })); hud.fade(0, 0.9);
    }, 380);
  };
  const enter = (s: Save, isNew: boolean) => {
    if (!title) return; title = false; visitas.anota(isNew ? 'jogo_novo' : 'jogo_continua', { personagem: s.hero ?? 'teo', missoes: s.done.length, cidade: CIDADE.id }); hud.pages.title = false; hud.pages.clear(); if (mobile) vigia(leve, 30); if (set.fullscreen === 'sim' && (mobile || input.device === 'toque')) void entra(); hud.fade(1, 0.45); g.audio?.music(null); setTimeout(() => g.audio?.dub.prepare('rua'), 7000);
    setTimeout(() => { g.cam.play(null); g.player.me.hidden = false; g.player.control = true; dir.reset(); dir.quiet = false; dir.load(s); if (isNew) { if (!storeGame(s)) hud.toast(SAVE_ERROR, '', 'erro'); dir.start(MISSIONS[0]); } else { hud.fade(0, 1); dir.news(); } }, 520);
  };
  hud.onQuit = () => { hud.fade(1, 0.3); setTimeout(() => { if (dir.run) dir.quit(); g.police?.clear(true); showTitle(); }, 340); };
  // A region switch never visits the title or starts a new save. The
  // incoming vehicle, wallet and character are read from the same checkpoint.
  if ((destino || retomar) && guardado) {
    dir.load(guardado);
    if (passagem) aplicarPassagem(g, passagem);
    g.update(1 / 60); g.draw(1 / 60);
    await breathe();
    input.enabled = input.wantLock = true;
    if (retomar) hud.open('pausa');
    hud.fade(0, continuo?0:.48);
    if(continuo)load.remove();
    load.classList.add('out');
    setTimeout(() => load.remove(), 700);
  } else if (direct) { dir.load(fresh()); load.remove(); } else { g.update(1 / 60); g.draw(1 / 60); await breathe(); const s = guardado; if (viajou && !novo && s) { /* the trip ends with a button: it also gives the game its sound */ title = true; dir.quiet = true; g.player.control = false; load.querySelector('.sockbar')?.remove(); await new Promise<void>((r) => { const b = button(tr(MODOS[s.chega || 'onibus'].chega), () => { if (set.fullscreen === 'sim' && (mobile || input.device === 'toque')) void entra(); r(); }, 'btn main'); load.append(h('div', 'btns', b)); b.focus({ preventScroll: true }); addEventListener('keydown', (e) => { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') r(); }, { once: true, signal }); }); enter(s, false); } else { showTitle(); if (novo) choose(); } for (let i = 0; i < 3; i++) { g.update(1 / 30); g.draw(1 / 30); await breathe(); } load.classList.add('out'); setTimeout(() => load.remove(), 700); }
  document.body.append(h('div', 'turn', tr(T('Vire o celular para jogar melhor', 'Turn your phone sideways to play', 'Gira el teléfono para jugar mejor')))); ui.append(document.querySelector('.turn')!);

  if (mobile) vigia(leve, 30);

  // ---- frame loop, with resolution that follows the machine on mobile and desktop Auto
  let last = performance.now();
  const auto = q.get('manual') === null;
  const aplicarEscala = () => {
    if (!pipe || solicitado) return;
    const [w, h] = tela(), cheia = base(w, h);
    preset.q.scale = cheia * escala.k;
    pipe.resize(w, h, true, cheia);
  };
  const adapt = (dt: number) => {
    if (!pipe || document.hidden || (!mobile && preferencia !== 'auto')) return;
    if (escala.mede(dt)) aplicarEscala();
  };
  // the phone has taken the graphics card away (another app, a call): keep the game and offer to come back
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (perdida) return; perdida = true; const saved = title || dir.quiet || dir.store(); ui.append(h('div', 'load perdeu', logo(), h('p', '', tr(saved ? T('O aparelho interrompeu o desenho do jogo. Está tudo salvo.', 'The device interrupted the game’s graphics. Everything is saved.', 'El dispositivo interrumpió el dibujo del juego. Todo está guardado.') : SAVE_ERROR)), h('div', 'btns', saved ? null : downloadButton(() => dir.save), button(tr(T('Voltar ao jogo', 'Back to the game', 'Volver al juego')), () => location.reload(), 'btn main')))); }, { signal });
  const loop = () => { if (perdida) return; requestAnimationFrame(loop); const t = performance.now(); if (ritmo && !ritmo.vale(t)) return; const dt = Math.min(0.5, (t - last) / 1000); last = t; if (!auto) return; hud.pages.tick(dt); if (g.paused) g.audio?.idle(); if (title && !g.paused && !picking) { vt += dt; if (swap > 0) { if ((swap -= dt) <= 0) { vi = (vi + 1) % VIEWS.length; view1(vi); hud.fade(0, 0.9); } } else if (vt > VIEWS[vi].s.dur - 0.7) { swap = 0.7; hud.fade(1, 0.65); } } g.update(dt); if (!perdida) { g.draw(dt); adapt(dt); } }; requestAnimationFrame(loop);
  // if the player chose always full screen on mobile, every touch brings it back (on start, after a trip, a call or a swipe)
  signal.addEventListener('abort', acompanha(set, () => mobile || input.device === 'toque'));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { if (ritmo?.volta()) aplicarEscala(); return; }
    if (!title && !hud.pages.open && !direct) hud.open('pausa');
  }, { signal });
  // Keep the renderer, audio device, gamepad and canvas. Dispose the city
  // only after its successor has been saved. A refresh can resume that save.
  hud.mudarCidade = (id,continuo=false) => {
    if (perdida) return;
    perdida = true;
    const passagem = continuo ? registrarPassagem(g) : undefined;
    let quadro:HTMLCanvasElement|undefined;
    if(continuo&&pipe){
      // Keep the last road frame on screen while the urban physics world
      // is replaced. No page reload, ticket confirmation or city menu.
      const copia=document.createElement('canvas'),c=copia.getContext('2d');
      if(c){
        copia.width=Math.min(canvas.width,1440);
        copia.height=Math.round(canvas.height*copia.width/Math.max(1,canvas.width));
        g.draw(1/60);
        c.drawImage(canvas,0,0,copia.width,copia.height);
        quadro=copia;
      }
    }
    (window as unknown as { VS: object }).VS = { ready: false };
    ciclo.abort();
    hud.vida.abort();
    input.onLock = input.onKey = null;
    if(!continuo){
      input.wantLock=input.enabled=false;
      input.unlock();input.clear();
    }
    input.end();
    g.audio?.sairDaCidade();
    const u = new URL(location.href);
    if (u.searchParams.has('cidade')) {
      u.searchParams.delete('cidade');
      q.delete('cidade');
      history.replaceState(history.state, '', u);
    }
    setTimeout(() => {
      g.mundo.fechar();
      hud.pages.encerrar();
      ui.classList.remove('paged', 'falando', 'durante-viagem');
      delete ui.dataset.page;
      if(!continuo)input.clear();
      input.end();
      input.dx = input.dy = input.solto = 0;
      input.touch.on = input.flying = false;
      g.phys.ev.free(); g.phys.w.free();
      pipe?.sairDaCidade();
      abrir(id,quadro,continuo,passagem);
    }, quadro?20:510);
  };
  visitas.anota('abertura', { segundos: Math.round(performance.now() / 1000), aparelho: mobile ? 'celular' : 'computador', qualidade: name, cidade: CIDADE.id, idioma: lang(), nivel_leve: leve });
  (window as unknown as { VS: object }).VS = { g, hud, dir, missoes: MISSIONS, step: (n: number, dt = 1 / 30) => { for (let i = 0; i < n && !perdida; i++) { hud.pages.tick(dt); if (g.paused) g.audio?.idle(); g.update(dt); } }, draw: () => g.draw(1 / 30), title: (i: number) => { vi = i; view1(i); }, ritmo, ready: true };
}
function abrir(destino?: string, quadro?:HTMLCanvasElement, continuo=false, passagem?: Passagem) {
  const tela = carregamento(destino,quadro,continuo);
  start(tela, passagem).catch((e: unknown) => { fimDaAbertura(); console.error(e); if ((window as unknown as { VSdenovo?: () => boolean }).VSdenovo?.()) return; tela.stop(T('Não deu para abrir o jogo. Verifique a conexão e tente de novo.', 'The game could not be opened. Check your connection and try again.', 'No se pudo abrir el juego. Revisa la conexión e inténtalo de nuevo.')); });
}
if (!await verificacao) {
  visitas.abre();
  abrir();
}

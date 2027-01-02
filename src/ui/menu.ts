// Title screen, pause, settings, controls, missions, records and the screen shown when a mission fails.
import { APARELHO, tentarQualidade } from '../core/aparelho.ts';
import { KEYS, keyName, type Action } from '../core/input.ts';
import { LANGS, fmt, lang, money, num, setLang, tr, type Lang, type Txt } from '../core/i18n.ts';
import { exportGame, importGame, loadGame, SAVE_ERROR, storeGame, wipeGame, type Save } from '../core/save.ts';
import { DEFAULTS, ENQUADRAMENTOS, saveSettings, VISTAS, type NivelCamera, type Settings } from '../core/settings.ts';
import { ativa, escolhe, instalado, ouve, suporta } from '../core/tela.ts';
import { botaoVersao } from './versao.ts';
import { visitas } from '../core/visitas.ts';
import { SIDES } from '../game/activities.ts';
import { MISSIONS } from '../story/missions.ts';
import type { FailInfo, Hud } from './hud.ts';
import { add, button, h, icon, rich, span } from './dom.ts';
import type { Page } from './pages.ts';
import { DESTINOS, destino } from '../world/cidades/index.ts';
import { CIDADE } from '../world/map.ts';
import { CIDADES, cidadesPage } from './cidades.ts';
import { totalKM } from './atlas.ts';
import { mapPage } from './mapa.ts';
import { MAPA_BRASIL } from './viagem.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const DICA_IOS = T('Para abrir sempre em tela cheia no iPhone, toque em Compartilhar e escolha «Adicionar à Tela de Início».', 'To always open full screen on iPhone, tap Share and choose “Add to Home Screen”.', 'Para abrir siempre en pantalla completa en iPhone, toca Compartir y elige «Añadir a pantalla de inicio».');
const DICA_ATALHO = T('Para abrir sempre em tela cheia neste navegador, adicione o jogo à tela inicial pelo menu do navegador.', 'To always open full screen in this browser, add the game to your home screen from the browser menu.', 'Para abrir siempre en pantalla completa en este navegador, añade el juego a la pantalla de inicio desde el menú del navegador.');
export const logo = (small = false) => { const e = h('div', 'logo' + (small ? ' sm' : '')); e.innerHTML = `<svg viewBox="0 0 640 210" role="img" aria-label="Vento Sul"><defs><clipPath id="sock"><path id="sockp" d="M46 30 C130 18 196 44 268 34 S400 22 470 48 L462 78 C396 62 338 82 272 88 S140 74 46 104Z"/></clipPath></defs><path d="M34 14v190" stroke="#eef5f0" stroke-width="9" stroke-linecap="round"/><g clip-path="url(#sock)"><rect x="40" y="0" width="440" height="130" fill="#eef5f0"/><g fill="#ff6f2c"><path d="M40 0h72l-8 130H40zM184 0h72l-6 130h-72zM326 0h66l-6 130h-68zM444 0h50v130h-56z"/></g></g></svg><h1>Vento Sul</h1>`; return e; };

// ---- building blocks
function row(label: Txt, ctl: HTMLElement, note?: Txt) { return h('div', 'opt', h('div', 'ol', tr(label), note ? h('small', '', tr(note)) : null), ctl); }
/** One choice out of a few; left and right move through them. */
function pick<V>(opts: [V, Txt | string][], get: () => V, set: (v: V) => void) {
  const e = h('div', 'pick'); e.tabIndex = 0; e.dataset.row = ''; e.setAttribute('role', 'radiogroup'); const paint = () => { const v = get(); e.replaceChildren(...opts.map(([o, t]) => { const b = button(tr(t), () => { set(o); paint(); }); b.tabIndex = -1; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(o === v)); b.classList.toggle('on', o === v); return b; })); }; const step = (d: number) => { const i = opts.findIndex(([o]) => o === get()), n = Math.min(opts.length - 1, Math.max(0, i + d)); if (n !== i) { set(opts[n][0]); paint(); } }; e.addEventListener('lado', (q) => step((q as CustomEvent<number>).detail)); e.addEventListener('click', (q) => { if (q.target === e) { const i = opts.findIndex(([o]) => o === get()); set(opts[(i + 1) % opts.length][0]); paint(); } }); paint(); return Object.assign(e, { paint });
}
function range(min: number, max: number, step: number, get: () => number, set: (v: number) => void, fmt: (v: number) => string): HTMLElement { const i = document.createElement('input'), o = h('output', '', fmt(get())); i.type = 'range'; i.min = String(min); i.max = String(max); i.step = String(step); i.value = String(get()); const fill = () => i.style.setProperty('--f', ((Number(i.value) - min) / (max - min)) * 100 + '%'); fill(); i.addEventListener('input', () => { set(Number(i.value)); o.textContent = fmt(Number(i.value)); fill(); }); return h('div', 'rng', i, o); }
const YES: [boolean, Txt][] = [[false, T('Não', 'Off', 'No')], [true, T('Sim', 'On', 'Sí')]], pc = (v: number) => Math.round(v * 100) + '%';

/** Every language by the name its speakers use. */
function langGrid(H: Hud, again: () => void): HTMLElement {
  const s = H.g.set, e = h('div', 'langs'); e.setAttribute('role', 'radiogroup'); e.append(...(Object.keys(LANGS) as Lang[]).map((l) => { const b = button(LANGS[l][0], () => { if (l === lang()) return; e.classList.add('wait'); void setLang(l).then((ok) => { e.classList.remove('wait'); if (!ok) { b.classList.add('bad'); return; } s.lang = l; saveSettings(s); H.style(); again(); }); }); b.lang = LANGS[l][1]; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(l === lang())); b.classList.toggle('on', l === lang()); return b; })); return e;
}
// ---- settings
export function settingsPanel(H: Hud, again: () => void): HTMLElement {
  const g = H.g, s = g.set, save = () => { saveSettings(s); H.style(); g.audio?.levels?.(); }, flip = <K extends keyof Settings>(k: K) => (v: Settings[K]) => { s[k] = v; save(); }, box = h('div', 'tabs'), body = h('div', 'tb'); const q0 = g.preset.escolhaInicial ?? s.quality;
  const vista = pick(VISTAS.map(v => [v.id, v.name]) as [Settings['camera'], Txt][], () => s.camera, flip('camera'));
  const distancia = (k: 'cameraPe' | 'cameraVeiculo') => pick(
    ([1, 2, 3] as const).map(n => [n, ENQUADRAMENTOS[n]] as [NivelCamera, Txt]),
    () => s[k], n => { s.camera = 'livre'; s[k] = n; vista.paint(); save(); });
  const tabs: [Txt, () => HTMLElement[]][] = [
    [T('Jogo', 'Game', 'Juego'), () => [
      h('h3', '', tr(T('Idioma dos menus e das legendas', 'Language of menus and subtitles', 'Idioma de los menús y subtítulos'))), langGrid(H, again), h('p', 'dim', tr(T('As falas são sempre em português do Brasil.', 'Everyone speaks Brazilian Portuguese.', 'Todos hablan portugués de Brasil.'))),
      row(T('Dificuldade', 'Difficulty', 'Dificultad'), pick([['historia', T('História', 'Story', 'Historia')], ['normal', T('Normal', 'Normal', 'Normal')], ['dificil', T('Difícil', 'Hard', 'Difícil')]] as [Settings['level'], Txt][], () => s.level, flip('level')), T('Muda o dano recebido, a pontaria inimiga e os prazos.', 'Changes damage taken, enemy aim and time limits.', 'Cambia el daño, la puntería enemiga y los plazos.')),
      row(T('Mira assistida', 'Aim assist', 'Asistencia de mira'), pick([[0, T('Desligada', 'Off', 'Apagada')], [1, T('Suave', 'Light', 'Suave')], [2, T('Forte', 'Strong', 'Fuerte')]] as [number, Txt][], () => s.aimAssist, flip('aimAssist'))),
      row(T('Ajuda para dirigir', 'Driving help', 'Ayuda al conducir'), pick([[0, T('Desligada', 'Off', 'Apagada')], [1, T('Ligada', 'On', 'Encendida')]] as [number, Txt][], () => s.driveAssist, flip('driveAssist')), T('Freio ABS, controle de tração e de estabilidade.', 'ABS, traction and stability control.', 'Frenos ABS, control de tracción y estabilidad.')),
      row(T('Ajuda para voar', 'Flying help', 'Ayuda al volar'), pick(YES, () => s.flightAssist, flip('flightAssist')), T('Segura a altura, faz a curva sem cair, desvia do chão e dos prédios e ajuda a decolar e pousar.', 'Keeps the height, turns without falling, avoids the ground and buildings and helps with take-off and landing.', 'Mantiene la altura, gira sin caer, evita el suelo y los edificios y ayuda a despegar y aterrizar.')),
      row(T('Câmera', 'Camera', 'Cámara'), vista, T('Também muda no jogo, com a tecla da câmera.', 'Also changes during the game, with the camera key.', 'También cambia durante el juego, con la tecla de la cámara.')),
      row(T('Câmera a pé', 'On-foot camera', 'Cámara a pie'), distancia('cameraPe')),
      row(T('Câmera em veículos', 'Vehicle camera', 'Cámara en vehículos'), distancia('cameraVeiculo')),
      row(T('Câmera volta sozinha', 'Camera recentres itself', 'La cámara se recentra sola'), pick(YES, () => s.autoCam, flip('autoCam'))), row(T('Dicas na tela', 'On-screen tips', 'Consejos en pantalla'), pick(YES, () => s.hints, flip('hints'))),
      row(T('Minimapa', 'Minimap', 'Minimapa'), pick([['gira', T('Gira com a câmera', 'Turns with the camera', 'Gira con la cámara')], ['norte', T('Norte para cima', 'North up', 'Norte arriba')]] as [Settings['minimap'], Txt][], () => s.minimap, flip('minimap'))), row(T('Velocidade', 'Speed', 'Velocidad'), pick([['kmh', 'km/h'], ['mph', 'mph']] as [Settings['units'], string][], () => s.units, flip('units'))),
      ...(visitas.tem ? [row(T('Contar minha visita', 'Count my visit', 'Contar mi visita'), pick(YES, () => visitas.conta, (v) => visitas.escolhe(v)), T('Com sua permissão, o Google Analytics conta as visitas ao site. O jogo não envia seu nome nem seu e-mail.', 'With your permission, Google Analytics counts visits to the site. The game never sends your name or email address.', 'Con tu permiso, Google Analytics cuenta las visitas al sitio. El juego nunca envía tu nombre ni tu correo electrónico.'))] : [])]],
    [T('Controles', 'Controls', 'Controles'), () => [
      row(T('Sensibilidade do mouse', 'Mouse sensitivity', 'Sensibilidad del ratón'), range(0.2, 3, 0.05, () => s.sens, flip('sens'), (v) => v.toFixed(2))), row(T('Sensibilidade do controle', 'Gamepad sensitivity', 'Sensibilidad del mando'), range(0.3, 2.5, 0.05, () => s.padSens, flip('padSens'), (v) => v.toFixed(2))), row(T('Inverter eixo vertical', 'Invert vertical axis', 'Invertir eje vertical'), pick(YES, () => s.invertY, flip('invertY'))),
      row(T('Mirar', 'Aim', 'Apuntar'), pick([[false, T('Segurar', 'Hold', 'Mantener')], [true, T('Alternar', 'Toggle', 'Alternar')]] as [boolean, Txt][], () => s.toggleAim, flip('toggleAim'))), row(T('Correr', 'Run', 'Correr'), pick([[false, T('Segurar', 'Hold', 'Mantener')], [true, T('Alternar', 'Toggle', 'Alternar')]] as [boolean, Txt][], () => s.toggleRun, flip('toggleRun'))),
      row(T('Botões na tela', 'On-screen buttons', 'Botones en pantalla'), pick([['auto', T('Automático', 'Automatic', 'Automático')], ['sim', T('Sempre', 'Always', 'Siempre')], ['nao', T('Nunca', 'Never', 'Nunca')]] as [Settings['touch'], Txt][], () => s.touch, flip('touch'))), h('h3', '', tr(T('Teclas', 'Keys', 'Teclas'))), keyList(H, save)]],
    [T('Imagem', 'Picture', 'Imagen'), () => {
      const warn = h('div', 'warn');
      const ativo = g.preset.celular;
      const proteger = ativo && !g.preset.q.shadow;
      const niveis: Record<Settings['quality'], Txt> = {
        auto: T('Automática', 'Automatic', 'Automática'), baixa: T('Baixa', 'Low', 'Baja'),
        media: T('Média', 'Medium', 'Media'), alta: T('Alta', 'High', 'Alta'), ultra: T('Ultra', 'Ultra', 'Ultra'),
      };
      const perfil = ativo && niveis[ativo];
      const detalhe = proteger ? T('Modo de proteção para poupar memória.', 'Memory saving mode.', 'Modo de ahorro de memoria.')
        : perfil ? fmt(T('Em uso · {perfil}', 'Active · {perfil}', 'En uso · {perfil}'), { perfil }) : undefined;
      const recarregar = () => {
        if (g.dir && !g.dir.quiet && !g.dir.store()) { warn.textContent = tr(SAVE_ERROR); return; }
        if (ativo) tentarQualidade();
        location.reload();
      };
      const chk = () => {
        warn.replaceChildren();
        if (s.quality !== q0) {
          add(warn, [h('span', '', tr(T('A nova qualidade vale depois de recarregar o jogo.', 'The new quality applies after reloading the game.', 'La nueva calidad se aplica al recargar el juego.'))), button(tr(T('Recarregar agora', 'Reload now', 'Recargar ahora')), recarregar, 'btn')]);
        } else if (proteger && !APARELHO.fraco) {
          warn.append(button(tr(T('Tentar a qualidade escolhida', 'Retry selected quality', 'Probar la calidad elegida')), recarregar, 'btn'));
        }
      };
      chk();
      const telaRow = () => { const label = T('Tela cheia no celular', 'Full screen on mobile', 'Pantalla completa en el celular'); if (instalado()) return row(label, h('span', 'tela-st', tr(T('Sempre', 'Always', 'Siempre'))), T('Ativa pelo atalho da tela inicial.', 'Active from the Home Screen shortcut.', 'Activa desde el acceso directo de la pantalla de inicio.')); if (APARELHO.movel && !suporta()) return row(label, h('span', ''), APARELHO.ios ? DICA_IOS : DICA_ATALHO); const ctl = pick([['perguntar', T('Perguntar', 'Ask', 'Preguntar')], ['sim', T('Sempre', 'Always', 'Siempre')], ['nao', T('Nunca', 'Never', 'Nunca')]] as [Settings['fullscreen'], Txt][], () => s.fullscreen, (v) => { void escolhe(s, v, APARELHO.movel || g.input.device === 'toque'); }); ctl.dataset.tela = ''; return row(label, ctl, T('Esconde as barras do navegador no celular toda vez que você jogar.', 'Hides the browser bars on mobile every time you play.', 'Oculta las barras del navegador en el celular cada vez que juegas.')); }; return [
      row(T('Qualidade', 'Quality', 'Calidad'), pick(Object.entries(niveis) as [Settings['quality'], Txt][],
        () => s.quality, v => { s.quality = v; save(); chk(); }), detalhe), warn,
      telaRow(),
      row(T('Campo de visão', 'Field of view', 'Campo de visión'), range(50, 85, 1, () => s.fov, flip('fov'), (v) => v + '°')), row(T('Tremor da câmera', 'Camera shake', 'Temblor de cámara'), range(0, 1, 0.1, () => s.shake, flip('shake'), pc)), row(T('Mostrar quadros por segundo', 'Show frames per second', 'Mostrar fotogramas por segundo'), pick(YES, () => s.fps, flip('fps')))]; }],
    [T('Som', 'Sound', 'Sonido'), () => [row(T('Volume geral', 'Master volume', 'Volumen general'), range(0, 1, 0.05, () => s.master, flip('master'), pc)), row(T('Música e rádio', 'Music and radio', 'Música y radio'), range(0, 1, 0.05, () => s.music, flip('music'), pc)), row(T('Efeitos', 'Effects', 'Efectos'), range(0, 1, 0.05, () => s.sfx, flip('sfx'), pc)), row(T('Vozes', 'Voices', 'Voces'), range(0, 1, 0.05, () => s.voice, flip('voice'), pc)),
      row(T('Falas', 'Spoken lines', 'Voces'), pick([['dublagem', T('Dublagem em português', 'Portuguese voices', 'Voces en portugués')], ['aparelho', T('Voz do aparelho', 'Device voice', 'Voz del dispositivo')], ['nenhuma', T('Só legenda', 'Subtitles only', 'Solo subtítulos')]] as [Settings['speech'], Txt][], () => s.speech, flip('speech'))), h('p', 'dim', tr(T('As falas são sempre em português do Brasil. A legenda aparece no idioma escolhido em Jogo.', 'Everyone speaks Brazilian Portuguese. Subtitles appear in the language chosen under Game.', 'Todos hablan portugués de Brasil. Los subtítulos aparecen en el idioma elegido en Juego.')))]],
    [T('Acessibilidade', 'Accessibility', 'Accesibilidad'), () => [row(T('Legendas', 'Subtitles', 'Subtítulos'), pick(YES, () => s.subtitles, flip('subtitles'))), row(T('Texto maior', 'Larger text', 'Texto más grande'), pick(YES, () => s.bigText, flip('bigText'))), row(T('Contraste', 'Contrast', 'Contraste'), pick([['padrao', T('Padrão', 'Standard', 'Estándar')], ['alto', T('Alto', 'High', 'Alto')]] as [Settings['colour'], Txt][], () => s.colour, flip('colour'))), h('p', 'dim', tr(T('Para jogar com mais calma, use a dificuldade História e a mira assistida forte. Uma fase que falhar duas vezes pode ser pulada.', 'For a calmer game, use Story difficulty and strong aim assist. A stage that fails twice can be skipped.', 'Para jugar con calma, usa la dificultad Historia y la mira fuerte. Una fase que falle dos veces se puede saltar.')))]],
  ];
  const bar = h('div', 'tabbar'); const go = (i: number) => { settingsPanel.last = i; [...bar.children].forEach((b, k) => b.classList.toggle('on', k === i)); body.replaceChildren(...tabs[i][1]()); body.scrollTop = 0; }; tabs.forEach(([t], i) => bar.append(button(tr(t), () => go(i)))); box.append(bar, body); go(settingsPanel.last); return box;
}
settingsPanel.last = 0;

const ACTS: [Txt, [Action, Txt][]][] = [
  [T('A pé', 'On foot', 'A pie'), [['frente', T('Frente', 'Forward', 'Adelante')], ['tras', T('Trás', 'Back', 'Atrás')], ['esquerda', T('Esquerda', 'Left', 'Izquierda')], ['direita', T('Direita', 'Right', 'Derecha')], ['correr', T('Correr', 'Run', 'Correr')], ['pular', T('Pular, escalar', 'Jump, climb', 'Saltar, trepar')], ['abaixar', T('Agachar', 'Crouch', 'Agacharse')], ['interagir', T('Falar, usar', 'Talk, use', 'Hablar, usar')], ['atacar', T('Atacar, atirar', 'Attack, shoot', 'Atacar, disparar')], ['mirar', T('Mirar', 'Aim', 'Apuntar')], ['recarregar', T('Recarregar', 'Reload', 'Recargar')], ['roda', T('Abrir a mochila', 'Open the bag', 'Abrir la mochila')], ['ultima', T('Voltar à arma anterior', 'Back to the previous weapon', 'Volver al arma anterior')], ['municao', T('Trocar a munição', 'Change ammunition', 'Cambiar la munición')], ['trocar', T('Trocar entre Téo e Nando', 'Switch between Téo and Nando', 'Cambiar entre Téo y Nando')], ['chamar', T('Pedir para esperar ou vir', 'Ask to wait or to come', 'Pedir que espere o venga')]]],
  [T('Veículos', 'Vehicles', 'Vehículos'), [['veiculo', T('Entrar e sair', 'Get in and out', 'Entrar y salir')], ['freio', T('Freio de mão', 'Handbrake', 'Freno de mano')], ['buzina', T('Buzina', 'Horn', 'Claxon')], ['farol', T('Sirene da viatura', 'Patrol siren', 'Sirena de la patrulla')], ['radio', T('Trocar de rádio', 'Change station', 'Cambiar de radio')], ['atras', T('Olhar para trás', 'Look back', 'Mirar atrás')], ['camera', T('Trocar a câmera', 'Change camera', 'Cambiar la cámara')], ['enquadrar', T('Distância da câmera', 'Camera distance', 'Distancia de la cámara')]]],
  [T('Voo', 'Flight', 'Vuelo'), [['subir', T('Helicóptero sobe', 'Helicopter up', 'Helicóptero sube')], ['descer', T('Helicóptero desce', 'Helicopter down', 'Helicóptero baja')], ['narizcima', T('Nariz para cima', 'Nose up', 'Nariz arriba')], ['narizbaixo', T('Nariz para baixo', 'Nose down', 'Nariz abajo')], ['lemeesq', T('Leme à esquerda', 'Rudder left', 'Timón a la izquierda')], ['lemedir', T('Leme à direita', 'Rudder right', 'Timón a la derecha')], ['tremflaps', T('Flaps', 'Flaps', 'Flaps')]]],
  [T('Geral', 'General', 'General'), [['celular', T('Celular', 'Phone', 'Celular')], ['mapa', T('Mapa', 'Map', 'Mapa')], ['foto', T('Modo foto', 'Photo mode', 'Modo foto')], ['pausa', T('Pausa', 'Pause', 'Pausa')]]],
];
/** Rebinding: click a key, then press the new one. */
function keyList(H: Hud, save: () => void): HTMLElement {
  const s = H.g.set, e = h('div', 'keys'); let wait: ((c: string) => void) | null = null; const paint = () => { e.replaceChildren(...ACTS.map(([t, l]) => h('div', 'kg', h('h4', '', tr(t)), ...l.map(([a, n]) => { const b = button(keyName((s.keys[a] ?? KEYS[a])[0]), () => { b.textContent = '…'; b.classList.add('wait'); wait = (c) => { wait = null; if (c !== 'Escape') { s.keys[a] = [c]; save(); } paint(); }; }, 'kb'); return h('div', 'kr', h('span', '', tr(n)), b); }))), button(tr(T('Voltar às teclas padrão', 'Restore default keys', 'Restaurar teclas')), () => { s.keys = {}; save(); paint(); }, 'btn')); };
  const take = (c: string) => { if (wait) { const f = wait; f(c); return true; } return false; }; const p = H.pages; const kd = (q: KeyboardEvent) => { if (wait) { q.preventDefault(); q.stopImmediatePropagation(); take(q.code); } }, md = (q: MouseEvent) => { if (wait) { q.preventDefault(); q.stopPropagation(); take('Mouse' + q.button); } }; addEventListener('keydown', kd, true); addEventListener('mousedown', md, true); addEventListener('contextmenu', (q) => { if (wait) q.preventDefault(); }, true); const iv = setInterval(() => { if (!e.isConnected) { removeEventListener('keydown', kd, true); removeEventListener('mousedown', md, true); clearInterval(iv); } }, 2000); void p; paint(); return e;
}

/** What each control does, for the device in use. */
export function helpPanel(H: Hud): HTMLElement {
  const I = H.g.input, dev = I.device; if (dev === 'toque') return h('div', 'help', h('p', '', tr(T('Arraste o polegar no lado esquerdo para andar ou dirigir e no lado direito para olhar em volta. Os botões mudam conforme você está a pé, num carro, num barco, num helicóptero ou num avião.', 'Drag your thumb on the left side to walk or steer and on the right side to look around. The buttons change when you are on foot, in a car, a boat, a helicopter or a plane.', 'Arrastra el pulgar a la izquierda para andar o conducir y a la derecha para mirar. Los botones cambian a pie, en coche, barco, helicóptero o avión.'))), h('p', '', tr(T('Toque no minimapa para abrir o mapa e no ícone da arma para trocar de arma.', 'Tap the minimap to open the map and the weapon icon to change weapon.', 'Toca el minimapa para abrir el mapa y el icono del arma para cambiarla.')))); const keys = (l: [string, Txt][]) => h('div', 'hl', ...l.map(([k, t]) => h('div', 'kr', h('span', '', tr(t)), h('kbd', '', k)))), P = dev === 'gamepad', K = (a: Action) => I.label(a) || keyName(KEYS[a][0]);
  const walk: [string, Txt][] = P ? [['L', T('Andar', 'Walk', 'Andar')], ['R', T('Olhar', 'Look', 'Mirar')], ['A', T('Pular, escalar', 'Jump, climb', 'Saltar, trepar')], ['B', T('Correr, recarregar', 'Run, reload', 'Correr, recargar')], ['X', T('Falar, usar', 'Talk, use', 'Hablar, usar')], ['Y', T('Entrar no veículo', 'Enter vehicle', 'Entrar al vehículo')], ['LT', T('Mirar', 'Aim', 'Apuntar')], ['RT', T('Atacar', 'Attack', 'Atacar')], ['LB RB', T('Trocar de arma', 'Change weapon', 'Cambiar de arma')], ['L3', T('Agachar', 'Crouch', 'Agacharse')], ['▶', T('Abrir a mochila', 'Open the bag', 'Abrir la mochila')]] : [[['frente', 'esquerda', 'tras', 'direita'].map((a) => K(a as Action)).join(' '), T('Andar', 'Walk', 'Andar')], [K('correr'), T('Correr', 'Run', 'Correr')], [K('pular'), T('Pular, escalar', 'Jump, climb', 'Saltar, trepar')], [K('abaixar'), T('Agachar', 'Crouch', 'Agacharse')], [K('interagir'), T('Falar, usar', 'Talk, use', 'Hablar, usar')], [K('veiculo'), T('Entrar no veículo', 'Enter vehicle', 'Entrar al vehículo')], [K('mirar'), T('Mirar', 'Aim', 'Apuntar')], [K('atacar'), T('Atacar', 'Attack', 'Atacar')], [K('recarregar'), T('Recarregar', 'Reload', 'Recargar')], [K('roda'), T('Mochila: Enter confirma', 'Bag: Enter confirms', 'Mochila: Enter confirma')], ['1–8', T('Tipo de arma', 'Kind of weapon', 'Tipo de arma')], [K('ultima'), T('Voltar à arma anterior', 'Back to the previous weapon', 'Volver al arma anterior')], [K('municao'), T('Trocar a munição', 'Change ammunition', 'Cambiar la munición')]];
  const car: [string, Txt][] = P ? [['RT', T('Acelerar', 'Accelerate', 'Acelerar')], ['LT', T('Freio, ré', 'Brake, reverse', 'Freno, marcha atrás')], ['L', T('Volante', 'Steer', 'Volante')], ['A', T('Freio de mão', 'Handbrake', 'Freno de mano')], ['L3', T('Buzina', 'Horn', 'Claxon')], ['▶', T('Rádio', 'Radio', 'Radio')], ['▼', T('Câmera', 'Camera', 'Cámara')]] : [[K('frente') + ' ' + K('tras'), T('Acelerar, frear', 'Accelerate, brake', 'Acelerar, frenar')], [K('esquerda') + ' ' + K('direita'), T('Volante', 'Steer', 'Volante')], [K('freio'), T('Freio de mão', 'Handbrake', 'Freno de mano')], [K('buzina'), T('Buzina', 'Horn', 'Claxon')], [K('radio'), T('Rádio', 'Radio', 'Radio')], [K('camera'), T('Câmera', 'Camera', 'Cámara')], [K('atras'), T('Olhar para trás', 'Look back', 'Mirar atrás')], [K('correr'), T('Empinar a moto', 'Wheelie on a motorbike', 'Caballito en moto')]];
  const heli: [string, Txt][] = P ? [['RB LB', T('Subir, descer', 'Up, down', 'Subir, bajar')], ['RT LT', T('Frente, trás', 'Forward, back', 'Adelante, atrás')], ['L', T('Virar', 'Turn', 'Girar')]] : [[K('subir') + ' ' + K('descer'), T('Subir, descer', 'Up, down', 'Subir, bajar')], [K('frente') + ' ' + K('tras'), T('Frente, trás', 'Forward, back', 'Adelante, atrás')], [tr(T('Mouse', 'Mouse', 'Ratón')), T('Virar para onde você olha', 'Turn to where you look', 'Girar hacia donde miras')], [K('esquerda') + ' ' + K('direita'), T('Virar', 'Turn', 'Girar')], [K('lemeesq') + ' ' + K('lemedir'), T('Deslizar de lado', 'Slide sideways', 'Deslizar de lado')], [K('mirar'), T('Olhar em volta sem virar', 'Look around without turning', 'Mirar alrededor sin girar')]];
  const plane: [string, Txt][] = P ? [['RT LT', T('Mais e menos potência', 'More and less throttle', 'Más y menos potencia')], ['L', T('Inclinar e subir ou descer', 'Bank and pitch', 'Inclinar y cabecear')], ['LB RB', T('Leme', 'Rudder', 'Timón')], ['◀', T('Flaps', 'Flaps', 'Flaps')]] : [[K('frente') + ' ' + K('tras'), T('Mais e menos potência', 'More and less throttle', 'Más y menos potencia')], [tr(T('Mouse', 'Mouse', 'Ratón')), T('Aponte para onde quer ir', 'Point where you want to go', 'Apunta adonde quieres ir')], [K('esquerda') + ' ' + K('direita'), T('Fazer a curva', 'Turn', 'Girar')], [K('subir') + ' ' + K('descer'), T('Subir, descer', 'Up, down', 'Subir, bajar')], [K('mirar'), T('Olhar em volta sem virar', 'Look around without turning', 'Mirar alrededor sin girar')], [K('lemeesq') + ' ' + K('lemedir'), T('Leme', 'Rudder', 'Timón')], [K('tremflaps'), T('Flaps', 'Flaps', 'Flaps')]];
  const gen: [string, Txt][] = P ? [['▲', T('Celular', 'Phone', 'Celular')], ['⧉', T('Mapa', 'Map', 'Mapa')], ['☰', T('Pausa', 'Pause', 'Pausa')]] : [[K('celular'), T('Celular', 'Phone', 'Celular')], [K('mapa'), T('Mapa', 'Map', 'Mapa')], [K('foto'), T('Modo foto', 'Photo mode', 'Modo foto')], [K('pausa'), T('Pausa', 'Pause', 'Pausa')]];
  const B = (t: Txt, l: [string, Txt][]) => h('section', '', h('h4', '', tr(t)), keys(l)); return h('div', 'help cols', B(T('A pé', 'On foot', 'A pie'), walk), B(T('Carro, moto e barco', 'Car, motorbike and boat', 'Coche, moto y barco'), car), B(T('Helicóptero', 'Helicopter', 'Helicóptero'), heli), B(T('Avião', 'Plane', 'Avión'), plane), B(T('Geral', 'General', 'General'), gen));
}

const MED: Txt[] = [T('', '', ''), T('Bronze', 'Bronze', 'Bronce'), T('Prata', 'Silver', 'Plata'), T('Ouro', 'Gold', 'Oro')];
/** Missions already passed can be played again at any time. */
export function missionPanel(H: Hud): HTMLElement {
  const g = H.g, D = g.dir!, s = D.save, e = h('div', 'mlist'), rec = (id: string) => s.races[id] !== undefined ? (id === 'entregas' || id === 'taxi' || id === 'salto' ? String(s.races[id]) : span(s.races[id], 1)) : '';
  let cap = 0; for (const m of MISSIONS) { const aqui = (m.cidade ?? 'saotelmo') === CIDADE.id, onde = destino(m.cidade ?? 'saotelmo').nome, b = s.best[m.id], done = s.done.includes(m.id), now = D.offers.includes(m) || D.longe.includes(m); if (m.n !== cap) { cap = m.n; e.append(h('h3', '', tr(T('Capítulo {n}', 'Chapter {n}', 'Capítulo {n}'), { n: cap }))); } if (!done && !now) { e.append(h('div', 'ms shut', h('b', 'num', m.n), h('div', 'mt', h('span', '', tr(T('Ainda por descobrir', 'Yet to be discovered', 'Por descubrir'))), h('small', '', onde)))); continue; } e.append(h('div', 'ms' + (done ? '' : ' now'), h('b', 'num', m.n), h('div', 'mt', h('span', '', tr(m.title)), h('small', '', onde + '. ' + (done ? (b ? tr(T('Melhor tempo', 'Best time', 'Mejor tiempo')) + ' ' + span(b.t) : '') : tr(m.brief)))), done && b ? h('span', 'md m' + b.medal, icon('medalha'), tr(MED[b.medal])) : null, !aqui ? button(tr(T('Viajar', 'Travel', 'Viajar')), () => H.open2('cidades'), 'btn' + (D.run ? ' off' : '')) : done ? button(tr(T('Jogar de novo', 'Play again', 'Jugar otra vez')), () => { if (D.run) return; H.pages.clear(); D.start(m, true); }, 'btn' + (D.run ? ' off' : '')) : button(tr(T('Marcar no mapa', 'Mark on the map', 'Marcar en el mapa')), () => { const q = D.spotOf(m); D.way = { x: q.x, z: q.z }; H.pages.clear(); }, 'btn'))); }
  e.append(h('h3', '', tr(T('Atividades', 'Activities', 'Actividades')))); for (const m of SIDES) { const on = m.need.every((n) => s.done.includes(n)); if (!on) continue; const r = rec(m.id); e.append(h('div', 'ms', h('b', 'num', icon(m.id.startsWith('entrega') ? 'entrega' : m.id === 'taxi' ? 'carro' : m.id === 'aneis' || m.id === 'salto' ? 'aereo' : m.id === 'helices' ? 'heli' : m.id === 'regata' ? 'barco' : 'corrida')), h('div', 'mt', h('span', '', tr(m.title)), h('small', '', (D.casa ? '' : destino('saotelmo').nome + '. ') + (r ? tr(T('Recorde', 'Record', 'Récord')) + ' ' + r : tr(m.brief)))), !D.casa ? button(tr(T('Viajar', 'Travel', 'Viajar')), () => H.open2('cidades'), 'btn' + (D.run ? ' off' : '')) : button(tr(T('Marcar no mapa', 'Mark on the map', 'Marcar en el mapa')), () => { const q = D.spotOf(m); D.way = { x: q.x, z: q.z }; H.pages.clear(); }, 'btn'))); } return e;
}
export function statsPanel(H: Hud): HTMLElement {
  const D = H.g.dir!, s = D.save, P = H.g.player, p = P.stats, hrs = Math.floor(s.played / 3600), min = Math.floor((s.played % 3600) / 60), gold = Object.values(s.best).filter((b) => b.medal === 3).length, story = MISSIONS.filter((m) => s.done.includes(m.id)).length, activities = SIDES.filter((m) => s.races[m.id] !== undefined).length;
  // A final kite or dish is worth less than half a point. Reserve 100% for completion.
  const complete = story === MISSIONS.length && s.pipas.length >= 30 && s.sabores.length >= 27 && activities === SIDES.length;
  const total = complete ? 100 : Math.min(99, Math.round((story / MISSIONS.length) * 60 + (s.pipas.length / 30) * 12 + (s.sabores.length / 27) * 12 + (activities / SIDES.length) * 16));
  const L: [Txt, string][] = [[T('História', 'Story', 'Historia'), `${story} / ${MISSIONS.length}`], [T('Medalhas de ouro', 'Gold medals', 'Medallas de oro'), `${gold} / ${MISSIONS.length}`], [T('Pipas encontradas', 'Kites found', 'Cometas encontradas'), `${s.pipas.length} / 30`], [T('Sabores do Brasil', 'Flavours of Brazil', 'Sabores de Brasil'), `${s.sabores.length} / 27`], [T('Veículos na garagem', 'Vehicles in the garage', 'Vehículos en el garaje'), String(s.garage.length)], [T('Distância dirigida', 'Distance driven', 'Distancia recorrida'), num(p.km, 1) + ' km'], [T('Tempo no ar', 'Time in the air', 'Tiempo en el aire'), span(p.ar)], [T('Saltos de paraquedas', 'Parachute jumps', 'Saltos en paracaídas'), String(p.saltos)], [T('Encontros com o Juvenal', 'Juvenal sightings', 'Encuentros con Juvenal'), String(p.juvenal ?? 0)], [T('Carinhos no caramelo', 'Caramel mutt petted', 'Caricias al caramelo'), String(p.carinhos ?? 0)], [T('Idas à UPA', 'Clinic visits', 'Visitas a la UPA'), String(p.upas ?? 0)], [T('Horas de fila na UPA', 'Hours queued at the clinic', 'Horas de fila en la UPA'), num(p.fila ?? 0, 1) + ' h'], [T('Vezes detida', 'Times arrested', 'Veces detenida'), String(p.prisoes)], [T('Dinheiro', 'Money', 'Dinero'), money(P.money)], [T('Tempo de jogo', 'Play time', 'Tiempo de juego'), `${hrs} h ${min} min`]];
  return h('div', 'stats', h('div', 'total', h('b', '', total + '%'), h('span', '', tr(T('do jogo completo', 'of the game complete', 'del juego completo')))), ...L.map(([a, b]) => h('div', 'rw', h('span', '', tr(a)), h('b', '', b))));
}
/** A backup remains available even when browser storage is full. */
export function downloadButton(getSave: () => Save): HTMLButtonElement {
  return button(tr(T('Baixar arquivo', 'Download file', 'Descargar archivo')), () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportGame(getSave())], { type: 'application/json' }));
    a.download = 'vento-sul.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'btn');
}

/** Saved game: copy to a file, bring it back or start over. */
export function savePanel(H: Hud, restart: () => void): HTMLElement {
  const D = H.g.dir!, note = h('p', 'dim', tr(T('O jogo salva sozinho neste navegador. Para levar a outro aparelho, baixe o arquivo e abra-o lá.', 'The game saves itself in this browser. To move it to another device, download the file and open it there.', 'El juego se guarda solo en este navegador. Para llevarlo a otro dispositivo, descarga el archivo y ábrelo allí.'))), file = document.createElement('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true; file.addEventListener('change', async () => { const f = file.files?.[0]; if (!f) return; file.value = ''; const s = importGame(await f.text().catch(() => '')); if (!s) { note.textContent = tr(T('Este arquivo não é um jogo salvo do Vento Sul.', 'This file is not a Vento Sul saved game.', 'Este archivo no es una partida de Vento Sul.')); return; } if (!storeGame(s)) { note.textContent = tr(SAVE_ERROR); return; } location.reload(); }); let sure = false; const wipe = button(tr(T('Apagar o jogo salvo', 'Erase the saved game', 'Borrar la partida')), () => { if (!sure) { sure = true; wipe.textContent = tr(T('Apagar mesmo? Clique de novo', 'Really erase? Click again', '¿Seguro? Pulsa otra vez')); return; } wipeGame(); restart(); }, 'btn bad');
  return h('div', 'savep', note, h('div', 'btns', button(tr(T('Salvar agora', 'Save now', 'Guardar ahora')), () => { note.textContent = tr(D.store(false) ? T('Jogo salvo.', 'Game saved.', 'Partida guardada.') : SAVE_ERROR); }, 'btn'), downloadButton(() => D.snapshot()), button(tr(T('Abrir arquivo', 'Open file', 'Abrir archivo')), () => file.click(), 'btn'), wipe), file);
}
function creditsPanel(): HTMLElement { return h('div', 'cred', assina('h3'), h('p', '', tr(T('Vento Sul é um jogo original de código aberto. A cidade, os veículos, a história e o código podem ser usados e modificados por qualquer pessoa, sob a licença MIT. As gravações de voz e música têm condições de uso próprias.', 'Vento Sul is an original open-source game. The city, vehicles, story and code can be used and changed by anyone under the MIT licence. Voice and music recordings have separate terms of use.', 'Vento Sul es un juego original de código abierto. La ciudad, los vehículos, la historia y el código pueden usarse y modificarse bajo la licencia MIT. Las grabaciones de voz y música tienen sus propias condiciones de uso.'))), h('p', '', tr(T('Os corpos dos personagens partem da malha base do projeto MakeHuman, em domínio público (CC0), e os movimentos vêm de pessoas reais gravadas pela Carnegie Mellon University. As falas e letras foram escritas para o jogo. As vozes foram feitas com a ElevenLabs e com o VoxCPM2, um modelo aberto. A ElevenLabs também gravou 19 faixas, e o Sound fez os instrumentais das rádios. As fontes têm licença livre OFL. Feito com three.js, Rapier e Blender.', 'Character bodies start from the MakeHuman project’s base mesh, in the public domain (CC0), and their movements come from real people recorded by Carnegie Mellon University. The dialogue and lyrics were written for the game. The voices were made with ElevenLabs and with VoxCPM2, an open model. ElevenLabs also recorded 19 tracks, and Sound made the radio instrumentals. Fonts use the free OFL licence. Made with three.js, Rapier and Blender.', 'Los cuerpos de los personajes parten de la malla base de MakeHuman, de dominio público (CC0), y sus movimientos vienen de personas reales grabadas por la Universidad Carnegie Mellon. Los diálogos y las letras se escribieron para el juego. Las voces se hicieron con ElevenLabs y con VoxCPM2, un modelo abierto. ElevenLabs también grabó 19 pistas, y Sound hizo los instrumentales de la radio. Las fuentes usan la licencia libre OFL. Hecho con three.js, Rapier y Blender.'))), h('p', 'dim', tr(T('Pessoas, marcas e lugares são fictícios.', 'People, brands and places are fictional.', 'Personas, marcas y lugares son ficticios.')))); }

// ---- pages
type Entry = { t: Txt; ic?: string; panel?: () => HTMLElement; go?: () => void; main?: boolean; note?: string; off?: boolean };
/** A list on the left; most entries show their content on the right. */
function listPage(H: Hud, id: string, head: Node, items: () => Entry[], o: Partial<Page> = {}): Page {
  const el = h('div', 'page ' + id), nav = h('nav', 'menu'), side = h('div', 'side'); let cur = -1; const compact = () => innerWidth < 760 || innerHeight < 440; const back = () => { if (el.classList.contains('deep')) { el.classList.remove('deep'); cur = -1; side.replaceChildren(); [...nav.children].forEach((b) => b.classList.remove('on')); nav.querySelector<HTMLElement>('.was,button')?.focus({ preventScroll: true }); return false; } return o.back?.(); };
  const open = (i: number, e: Entry, b: HTMLElement) => { H.g.audio?.ui('clica'); if (e.go) { H.pages.remember(); e.go(); return; } cur = i; [...nav.children].forEach((q) => { q.classList.toggle('on', q === b); q.classList.remove('was'); }); b.classList.add('was'); el.classList.add('deep'); const p = e.panel!(); side.replaceChildren(h('header', '', compact() ? button(icon('atras'), () => back(), 'bk') : null, h('h2', '', tr(e.t))), p); side.scrollTop = 0; if (H.g.input.device !== 'toque') p.querySelector<HTMLElement>('button:not([disabled]),[data-row],input')?.focus({ preventScroll: true }); };
  const paint = () => { nav.replaceChildren(...items().map((e, i) => { const b = button(tr(e.t), () => open(i, e, b), (e.main ? 'main ' : '') + (i === cur ? 'on' : '')); if (e.ic) b.prepend(icon(e.ic)); if (e.note) b.append(h('small', '', e.note)); b.disabled = !!e.off; if (i === 0) b.dataset.first = ''; return b; })); }; paint(); el.append(h('div', 'lead', head, nav), side); const P: Page = { ...o, id, el, back }; (P as Page & { again: () => void }).again = () => { const c = cur; paint(); if (c >= 0) { const e = items()[c]; if (e.panel) open(c, e, nav.children[c] as HTMLElement); } }; return P;
}
const again = (H: Hud) => () => (H.pages.top as (Page & { again?: () => void }) | null)?.again?.();
function returnToTitle(H: Hud) {
  const d = H.g.dir!, leave = () => { H.pages.clear(); H.onQuit?.(); };
  if (d.store()) { leave(); return; }
  // Keep the running game available for export even if the browser refuses the save.
  const el = h('div', 'page falha', h('div', 'fbox',
    h('h2', '', tr(T('Não deu certo', 'That didn’t work', 'No salió bien'))),
    h('p', '', tr(SAVE_ERROR)),
    h('div', 'btns', downloadButton(() => d.snapshot()),
      button(tr(T('Cancelar', 'Cancel', 'Cancelar')), () => H.pages.back(), 'btn'),
      button(tr(T('Sair sem salvar', 'Leave without saving', 'Salir sin guardar')), leave, 'btn bad'))));
  H.pages.push({ id: 'sem-espaco', el });
}
export function pausePage(H: Hud): Page {
  const g = H.g, D = g.dir!, r = D.run, items = (): Entry[] => [{ t: T('Continuar', 'Continue', 'Continuar'), main: true, go: () => H.pages.clear() }, { t: T('Mapa', 'Map', 'Mapa'), ic:'mapa', note: totalKM()+' · '+tr(T('Brasil','Brazil','Brasil')), go: () => H.open2('mapa') }, { t: CIDADES, note: tr(T('Seleção direta', 'City select', 'Selección directa')), go: () => H.open2('cidades') }, ...(r && !r.film ? [{ t: T('Voltar ao último ponto', 'Back to the last checkpoint', 'Volver al último punto'), go: () => { H.pages.clear(); r.retry(); } }, { t: r.def.side ? T('Sair da atividade', 'Leave the activity', 'Dejar la actividad') : T('Sair da missão', 'Leave the mission', 'Dejar la misión'), go: () => { H.pages.clear(); D.quit(); g.player.control = true; } }] : []), { t: T('Missões', 'Missions', 'Misiones'), panel: () => missionPanel(H) }, { t: T('Progresso', 'Progress', 'Progreso'), panel: () => statsPanel(H) }, { t: T('Ajustes', 'Settings', 'Ajustes'), panel: () => settingsPanel(H, again(H)) }, { t: T('Controles', 'Controls', 'Controles'), panel: () => helpPanel(H) }, { t: T('Modo foto', 'Photo mode', 'Modo foto'), go: () => { H.pages.clear(); H.open('foto'); } }, { t: T('Jogo salvo', 'Saved game', 'Partida guardada'), panel: () => savePanel(H, () => location.reload()) }, { t: T('Tela inicial', 'Title screen', 'Pantalla inicial'), go: () => returnToTitle(H) }];
  const page = listPage(H, 'pausa', h('h1', 'ph', tr(T('Pausa', 'Paused', 'Pausa'))), items);
  montaAvisos(H, page as Page & { again?: () => void }, false);
  return page;
}
type Inicio = { save: Save | null; go: () => void; fresh: () => void };
export function mapaInicial(H:Hud,o:Inicio){
  H.pages.remember();
  H.pages.push(mapPage(H,()=>{H.pages.pop();H.pages.push(cidadesPage(H,o));}));
}
export function titlePage(H: Hud, o: Inicio): Page {
  const s = o.save; let sure = false; const items = (): Entry[] => [...(s ? [{ t: T('Continuar', 'Continue', 'Continuar'), main: true, go: o.go, note: s.done.length >= MISSIONS.length ? tr(T('História completa', 'Story complete', 'Historia completa')) : s.done.length ? tr(T('Próxima missão:', 'Next mission:', 'Próxima misión:')) + ' ' + tr((MISSIONS.find((m) => !s.done.includes(m.id)) ?? MISSIONS[0]).title) : '' }] : []), { t: sure ? T('Começar do zero? Clique de novo', 'Start from scratch? Click again', '¿Empezar de cero? Pulsa otra vez') : T('Novo jogo', 'New game', 'Nueva partida'), main: !s, go: () => { if (s && !sure) { sure = true; page.el.dataset.escolhendo = ''; (page as Page & { again: () => void }).again(); (page.el.querySelectorAll('nav button')[1] as HTMLElement)?.focus(); return; } if (sure) { sure = false; (page as Page & { again: () => void }).again(); } o.fresh(); } }, { t: CIDADES, ic: 'viagem', note: tr(T('{n} para explorar', '{n} to explore', '{n} para explorar'), { n: DESTINOS.length }), go: () => H.pages.push(cidadesPage(H, o)) }, { t: MAPA_BRASIL, ic:'mapa', note:totalKM(), go:()=>mapaInicial(H,o) }, { t: T('Idioma', 'Language', 'Idioma'), ic: 'globo', note: LANGS[lang()][0], panel: () => h('div', 'tb', langGrid(H, () => (page as Page & { again: () => void }).again()), h('p', 'dim', tr(T('As falas são sempre em português do Brasil. Os menus e as legendas aparecem no idioma escolhido.', 'Everyone speaks Brazilian Portuguese. Menus and subtitles appear in the language you choose.', 'Todos hablan portugués de Brasil. Los menús y subtítulos aparecen en el idioma elegido.')))) }, { t: T('Ajustes', 'Settings', 'Ajustes'), panel: () => settingsPanel(H, () => (page as Page & { again: () => void }).again()) }, { t: T('Como jogar', 'How to play', 'Cómo jugar'), panel: () => helpPanel(H) }, { t: T('Créditos', 'Credits', 'Créditos'), panel: creditsPanel }];
  const page = listPage(H, 'inicio', logo(), items, { live: true, back: () => false }); page.el.append(assina('p', 'casa'));
  montaAvisos(H, page as Page & { again?: () => void }, true);
  return page;
}
/** Corner stack on the title and pause menus: visit consent and mobile full-screen choice/toggle. */
function montaAvisos(H: Hud, page: Page & { again?: () => void }, inicio: boolean) {
  const versao = botaoVersao(H, page, inicio);
  const box = h('div', 'avisos');
  const pinta = () => {
    const kids: HTMLElement[] = [];
    if (inicio && visitas.pergunta) kids.push(avisoVisitas(pinta));
    if ((APARELHO.movel || H.g.input.device === 'toque') && !instalado()) {
      if (inicio && H.g.set.fullscreen === 'perguntar') kids.push(avisoTelaCheia(H));
      else if (suporta()) kids.push(botaoTelaCheia(H));
    }
    box.replaceChildren(...kids);
    versao?.pintar();
  };
  pinta();
  page.el.append(box);
  const off = ouve(() => pinta());
  const prevClosed = page.closed; page.closed = () => { off(); versao?.desligar(); prevClosed?.(); };
  const prevAgain = page.again; page.again = () => { prevAgain?.(); pinta(); };
}
/** Says once that visits are counted, and lets people refuse. */
function avisoVisitas(atualiza: () => void): HTMLElement { const e = h('div', 'visitas'), fim = (sim: boolean) => () => { visitas.escolhe(sim); atualiza(); }; e.append(h('p', '', tr(T('Podemos usar cookies do Google Analytics para contar sua visita?', 'May we use Google Analytics cookies to count your visit?', '¿Podemos usar cookies de Google Analytics para contar tu visita?'))), button(tr(T('Tudo bem', 'That’s fine', 'Está bien')), fim(true), 'btn'), button(tr(T('Não contar', 'Don’t count me', 'No contarme')), fim(false), 'btn')); return e; }
/** Lets mobile players choose once whether every session should open in full screen. */
function avisoTelaCheia(H: Hud): HTMLElement {
  const s = H.g.set, pode = suporta(), e = h('div', 'aviso-tela' + (pode ? '' : ' dica')); e.dataset.tela = '';
  if (pode) {
    e.append(
      h('p', '', tr(T('Quer jogar sempre em tela cheia neste celular?', 'Always play in full screen on this phone?', '¿Quieres jugar siempre en pantalla completa en este celular?'))),
      button(tr(T('Sim, sempre', 'Yes, always', 'Sí, siempre')), () => { void escolhe(s, 'sim', true); }, 'btn main'),
      button(tr(T('Agora não', 'Not now', 'Ahora no')), () => { void escolhe(s, 'nao', true); }, 'btn'),
    );
  } else {
    e.append(
      h('p', '', tr(APARELHO.ios ? DICA_IOS : DICA_ATALHO)),
      button(tr(T('Entendi', 'Got it', 'Entendido')), () => { void escolhe(s, 'nao', true); }, 'btn'),
    );
  }
  return e;
}
/** Compact mobile toggle to switch full screen on or off right from the title or pause menu. */
function botaoTelaCheia(H: Hud): HTMLElement {
  const s = H.g.set, on = ativa(), label = tr(on ? T('Sair da tela cheia', 'Exit full screen', 'Salir de pantalla completa') : T('Tela cheia', 'Full screen', 'Pantalla completa'));
  const b = button('', () => { void escolhe(s, on ? 'nao' : 'sim', true); }, 'tela-btn' + (on ? ' on' : ''));
  b.dataset.tela = '';
  b.setAttribute('aria-pressed', String(on));
  b.replaceChildren(icon(on ? 'telanormal' : 'telacheia'), h('span', '', label));
  return b;
}
/** Who made the game, on the loading screen, the title and the credits. */
export const AUTOR = T('Feito por x.com/mauriciouser', 'Made by x.com/mauriciouser', 'Hecho por x.com/mauriciouser');
/** The same as a link that opens beside the game. */
const assina = (tag: 'p' | 'h3', cls = ''): HTMLElement => { const a = h('a', '', tr(AUTOR)) as HTMLAnchorElement; a.href = 'https://x.com/mauriciouser'; a.target = '_blank'; a.rel = 'noopener'; a.tabIndex = -1; return h(tag, cls, a); };
/** Who will be played: both stand there in the city, and the camera leans towards the one in focus. */
export function choicePage(H: Hud, o: { look: (id: 'teo' | 'nando') => void; go: (id: 'teo' | 'nando') => void; back: () => void }): Page {
  const card = (id: 'teo' | 'nando', name: string, line: Txt) => { const b = button('', () => o.go(id), 'who ' + id); b.replaceChildren(h('strong', '', name), h('span', '', tr(line))); b.addEventListener('focus', () => o.look(id)); b.addEventListener('pointerenter', () => o.look(id)); return b; };
  const a = card('teo', 'Téo Amaral', T('Pilota e mecânica. Voltou para enterrar o pai e descobrir quem o derrubou.', 'Pilot and mechanic. Back to bury her father and find out who brought him down.', 'Piloto y mecánica. Vuelve para enterrar a su padre y descubrir quién lo derribó.')), b = card('nando', 'Nando Siqueira', T('Motorista bom de mira. Largou tudo por ela e guarda um segredo desta cidade.', 'A driver with a steady aim. Left everything for her and keeps a secret about this city.', 'Conductor de buena puntería. Lo dejó todo por ella y guarda un secreto de esta ciudad.')); a.dataset.first = '';
  const el = h('div', 'page escolha', h('header', '', h('h2', '', tr(T('Quem você vai ser?', 'Who will you be?', '¿Quién vas a ser?'))), h('p', '', rich(H.g.input, T('Os dois vivem a mesma história, juntos. Troque quando quiser com {trocar}.', 'Both live the same story, together. Switch whenever you like with {trocar}.', 'Los dos viven la misma historia, juntos. Cambia cuando quieras con {trocar}.')))), h('div', 'pair', a, b)); return { id: 'escolha', el, live: true, back: () => { o.back(); } };
}
export function failPage(H: Hud, f: FailInfo): Page { const el = h('div', 'page falha', h('div', 'fbox', h('small', '', f.title), h('h2', '', tr(T('Não deu certo', 'That didn’t work', 'No salió bien'))), h('p', '', f.why), h('div', 'btns', button(tr(T('Tentar de novo', 'Try again', 'Intentar de nuevo')), f.retry, 'btn main'), f.skip ? button(tr(T('Pular esta parte', 'Skip this part', 'Saltar esta parte')), f.skip, 'btn') : null, button(tr(T('Desistir', 'Give up', 'Abandonar')), f.quit, 'btn')))); void H; return { id: 'falha', el, live: true, back: () => false }; }
export { DEFAULTS, loadGame };

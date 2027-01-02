import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULTS, loadSettings } from '../src/core/settings.ts';
import { ajustarMovel, type Nivel } from '../src/core/qualidadeMovel.ts';
import type { Hud } from '../src/ui/hud.ts';

class No extends EventTarget {
  children: No[] = [];
  tag: string;
  label: string;
  className = '';
  classList = { toggle() {}, add() {}, remove() {}, contains: () => false };
  style = { setProperty() {} };
  dataset: Record<string, string> = {};
  attrs: Record<string, string> = {};
  parent: No | null = null;
  constructor(tag: string, label = '') { super(); this.tag = tag; this.label = label; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  getAttribute(k: string) { return this.attrs[k] ?? null; }
  appendChild(node: No) { node.parent = this; this.children.push(node); }
  append(...nodes: No[]) { for (const n of nodes) { n.parent = this; this.children.push(n); } }
  prepend(...nodes: No[]) { for (const n of nodes) n.parent = this; this.children.unshift(...nodes); }
  replaceChildren(...nodes: No[]) { for (const n of nodes) n.parent = this; this.children = [...nodes]; }
  closest(sel: string): No | null {
    const parts = sel.split(',').map((s) => s.trim());
    for (let cur: No | null = this; cur; cur = cur.parent) {
      for (const p of parts) {
        if (p === '[data-tela]' && 'tela' in cur.dataset) return cur;
        if (p === 'a[href]' && cur.tag === 'a') return cur;
        if (p === 'input[type="file"]' && cur.tag === 'input' && cur.attrs.type === 'file') return cur;
      }
    }
    return null;
  }
  get textContent(): string { return this.label + this.children.map((q) => q.textContent).join(''); }
  set textContent(value: string) { this.label = value; this.children = []; }
  button(label: string): No | undefined {
    if (this.tag === 'button' && this.textContent === label) return this;
    for (const child of this.children) { const b = child.button(label); if (b) return b; }
  }
  click(label: string) { this.button(label)!.dispatchEvent(new Event('click', { cancelable: true })); }
}

interface EnvOpts {
  url?: string;
  ua?: string;
  canFullscreen?: boolean;
  webkitOnly?: boolean;
  standalone?: boolean;
  rejectOptionsWithTypeError?: boolean;
}

async function setupEnv(o: EnvOpts = {}) {
  vi.resetModules();
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  };
  let fsEl: object | null = null;
  const docTarget = new EventTarget();
  const lock = vi.fn(() => Promise.resolve());
  const unlock = vi.fn();
  const requestFullscreen = vi.fn((opts?: FullscreenOptions) => {
    if (o.rejectOptionsWithTypeError && opts) return Promise.reject(new TypeError('bad options'));
    fsEl = docEl;
    docTarget.dispatchEvent(new Event('fullscreenchange'));
    return Promise.resolve();
  });
  const webkitRequestFullscreen = vi.fn(() => {
    fsEl = docEl;
    docTarget.dispatchEvent(new Event('webkitfullscreenchange'));
  });
  const exitFullscreen = vi.fn(() => {
    fsEl = null;
    docTarget.dispatchEvent(new Event('fullscreenchange'));
    return Promise.resolve();
  });
  const webkitExitFullscreen = vi.fn(() => {
    fsEl = null;
    docTarget.dispatchEvent(new Event('webkitfullscreenchange'));
  });

  const canFs = o.canFullscreen ?? true;
  const docEl: Record<string, unknown> = {};
  if (canFs && !o.webkitOnly) docEl.requestFullscreen = requestFullscreen;
  if (canFs && o.webkitOnly) docEl.webkitRequestFullscreen = webkitRequestFullscreen;

  const doc: Record<string, unknown> = {
    documentElement: docEl,
    createElement: (tag: string) => new No(tag),
    createTextNode: (text: string) => new No('', text),
    addEventListener: docTarget.addEventListener.bind(docTarget),
    removeEventListener: docTarget.removeEventListener.bind(docTarget),
    dispatchEvent: docTarget.dispatchEvent.bind(docTarget),
    get fullscreenElement() { return o.webkitOnly ? null : fsEl; },
    get webkitFullscreenElement() { return o.webkitOnly ? fsEl : null; },
    fullscreenEnabled: o.webkitOnly ? undefined : canFs,
    webkitFullscreenEnabled: o.webkitOnly ? canFs : undefined,
    ...(canFs && !o.webkitOnly ? { exitFullscreen } : {}),
    ...(canFs && o.webkitOnly ? { webkitExitFullscreen } : {}),
  };

  vi.stubGlobal('location', new URL(o.url ?? 'https://example.test/?celular'));
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('navigator', {
    userAgent: o.ua ?? 'Mozilla/5.0 (Linux; Android 14)',
    maxTouchPoints: 5,
    standalone: o.standalone ?? false,
    languages: ['pt-BR'],
  });
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: o.standalone ? q.includes('standalone') : q.includes('coarse'),
  }));
  vi.stubGlobal('screen', { orientation: { lock, unlock } });
  vi.stubGlobal('document', doc);

  const tela = await import('../src/core/tela.ts');
  const settings = await import('../src/core/settings.ts');
  const menu = await import('../src/ui/menu.ts');
  const nivel: Nivel = o.ua?.includes('iPhone') ? 'alta' : 'media';
  const preset = structuredClone(settings.PRESETS[nivel]);
  preset.escolhaInicial = settings.loadSettings().quality;
  ajustarMovel(preset, nivel, 0);
  return { tela, settings, menu, preset, store, docTarget, requestFullscreen, webkitRequestFullscreen, exitFullscreen, webkitExitFullscreen, lock, unlock, setFs: (on: boolean) => { fsEl = on ? docEl : null; } };
}

afterEach(() => vi.unstubAllGlobals());

describe('tela cheia no celular', () => {
  it('salva e valida a preferência fullscreen nos ajustes', async () => {
    const { settings, store } = await setupEnv();
    expect(DEFAULTS.fullscreen).toBe('perguntar');
    expect(settings.loadSettings().fullscreen).toBe('perguntar');
    store.set('vento-sul.ajustes', JSON.stringify({ fullscreen: 'invalido' }));
    expect(settings.loadSettings().fullscreen).toBe('perguntar');
    store.set('vento-sul.ajustes', JSON.stringify({ fullscreen: 'sim' }));
    expect(settings.loadSettings().fullscreen).toBe('sim');
  });

  it('entra e sai da tela cheia, travando e liberando a orientação, com fallback sem opções', async () => {
    const { tela, settings, requestFullscreen, exitFullscreen, lock, unlock } = await setupEnv({ rejectOptionsWithTypeError: true });
    const set = settings.loadSettings();
    expect(tela.suporta()).toBe(true);
    expect(await tela.escolhe(set, 'sim', true)).toBe(true);
    expect(settings.loadSettings().fullscreen).toBe('sim');
    expect(requestFullscreen).toHaveBeenNthCalledWith(1, { navigationUI: 'hide' });
    expect(requestFullscreen).toHaveBeenNthCalledWith(2);
    expect(lock).toHaveBeenCalledWith('landscape');
    expect(tela.ativa()).toBe(true);

    expect(await tela.escolhe(set, 'nao', true)).toBe(true);
    expect(settings.loadSettings().fullscreen).toBe('nao');
    expect(exitFullscreen).toHaveBeenCalledOnce();
    expect(unlock).toHaveBeenCalledOnce();
    expect(tela.ativa()).toBe(false);
  });

  it('suporta API prefixada do WebKit e não força tela cheia no computador', async () => {
    const { tela, settings, webkitRequestFullscreen, webkitExitFullscreen } = await setupEnv({ webkitOnly: true });
    const set = settings.loadSettings();
    expect(tela.suporta()).toBe(true);
    await tela.escolhe(set, 'sim', false);
    expect(webkitRequestFullscreen).not.toHaveBeenCalled();
    expect(settings.loadSettings().fullscreen).toBe('sim');

    await tela.escolhe(set, 'sim', true);
    expect(webkitRequestFullscreen).toHaveBeenCalledOnce();
    expect(tela.ativa()).toBe(true);
    await tela.escolhe(set, 'nao', true);
    expect(webkitExitFullscreen).toHaveBeenCalledOnce();
    expect(tela.ativa()).toBe(false);
  });

  it('reentra automaticamente no toque toda vez que o jogador escolheu sempre, sem brigar com botões de tela cheia ou links', async () => {
    const { tela, settings, docTarget, requestFullscreen, setFs } = await setupEnv();
    const set = settings.loadSettings();
    const stop = tela.acompanha(set, () => true);

    const canvas = new No('canvas');
    const tap = (target: No, type = 'pointerup', pointerType = 'touch') => {
      const e = Object.assign(new Event(type), { pointerType });
      Object.defineProperty(e, 'target', { value: target });
      docTarget.dispatchEvent(e);
    };

    // Ainda em "perguntar": não força tela cheia
    tap(canvas);
    expect(requestFullscreen).not.toHaveBeenCalled();

    // Escolheu "sim": cada toque fora de controles de tela cheia reativa
    set.fullscreen = 'sim';
    const telaBtn = new No('button'); telaBtn.dataset.tela = '';
    const link = new No('a');
    tap(telaBtn);
    tap(link);
    expect(requestFullscreen).not.toHaveBeenCalled();

    tap(canvas);
    await Promise.resolve();
    expect(requestFullscreen).toHaveBeenCalledTimes(1);

    // Saiu por notificação/gesto do sistema: próximo toque traz de volta
    setFs(false);
    tap(canvas, 'click', '');
    await Promise.resolve();
    expect(requestFullscreen).toHaveBeenCalledTimes(2);

    // No computador (sem toque e ativo = false), não força tela cheia
    stop();
    const stopPc = tela.acompanha(set, () => false);
    setFs(false);
    tap(canvas, 'pointerup', 'mouse');
    tap(canvas, 'click', '');
    expect(requestFullscreen).toHaveBeenCalledTimes(2);
    stopPc();

    // Escolheu "nao": nunca reativa mesmo no celular
    const stop2 = tela.acompanha(set, () => true);
    set.fullscreen = 'nao';
    tap(canvas);
    expect(requestFullscreen).toHaveBeenCalledTimes(2);

    stop2();
  });

  it('pergunta no título do celular, persiste a escolha e oferece atalho na pausa e em Ajustes', async () => {
    const { settings, menu, preset, requestFullscreen, exitFullscreen } = await setupEnv();
    const set = settings.loadSettings();
    const hud = {
      g: { set, preset, input: { device: 'toque' }, dir: { run: null, save: { done: [], visitadas: [] } }, audio: { ui() {}, levels() {} } },
      style() {},
      pages: { push() {}, clear() {}, remember() {} },
      open() {}, open2() {},
    } as unknown as Hud;

    const title = menu.titlePage(hud, { save: null, go() {}, fresh() {} });
    const el = title.el as unknown as No;
    expect(el.textContent).toContain('Quer jogar sempre em tela cheia neste celular?');
    el.click('Sim, sempre');
    await Promise.resolve();
    expect(set.fullscreen).toBe('sim');
    expect(settings.loadSettings().fullscreen).toBe('sim');
    expect(requestFullscreen).toHaveBeenCalledOnce();
    expect(el.button('Sair da tela cheia')).toBeTruthy();
    title.closed?.();

    const pause = menu.pausePage(hud);
    const pel = pause.el as unknown as No;
    expect(pel.button('Sair da tela cheia')).toBeTruthy();
    pel.click('Sair da tela cheia');
    await Promise.resolve();
    expect(set.fullscreen).toBe('nao');
    expect(exitFullscreen).toHaveBeenCalledOnce();
    expect(pel.button('Tela cheia')).toBeTruthy();
    pause.closed?.();

    const panel = menu.settingsPanel(hud, () => {}) as unknown as No;
    panel.click('Imagem');
    expect(panel.textContent).toContain('Tela cheia no celular');
    expect(panel.textContent).toContain('Em uso · Média');
    expect(panel.button('Recarregar agora')).toBeUndefined();
    panel.click('Alta');
    expect(settings.loadSettings().quality).toBe('alta');
    expect(panel.button('Recarregar agora')).toBeTruthy();
    panel.click('Automática');
    expect(panel.button('Recarregar agora')).toBeUndefined();
    panel.click('Sempre');
    await Promise.resolve();
    expect(set.fullscreen).toBe('sim');
    expect(requestFullscreen).toHaveBeenCalledTimes(2);
  });

  it('orienta adicionar à Tela de Início no iPhone sem Fullscreen API e reconhece quando já abriu instalado', async () => {
    const ios = await setupEnv({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', canFullscreen: false });
    const set = ios.settings.loadSettings();
    const hud = {
      g: { set, preset: ios.preset, input: { device: 'toque' }, dir: { run: null, save: { done: [], visitadas: [] } }, audio: { ui() {}, levels() {} } },
      style() {}, pages: { push() {}, clear() {}, remember() {} },
    } as unknown as Hud;

    const title = ios.menu.titlePage(hud, { save: null, go() {}, fresh() {} });
    const el = title.el as unknown as No;
    expect(el.textContent).toContain('Adicionar à Tela de Início');
    el.click('Entendi');
    expect(set.fullscreen).toBe('nao');
    expect(el.button('Entendi')).toBeUndefined();
    title.closed?.();

    const pwa = await setupEnv({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', canFullscreen: false, standalone: true });
    const pwaHud = {
      g: { set: pwa.settings.loadSettings(), preset: pwa.preset, input: { device: 'toque' }, dir: { run: null, save: { done: [], visitadas: [] } }, audio: { ui() {}, levels() {} } },
      style() {}, pages: { push() {}, clear() {}, remember() {} },
    } as unknown as Hud;
    const pwaTitle = pwa.menu.titlePage(pwaHud, { save: null, go() {}, fresh() {} });
    expect((pwaTitle.el as unknown as No).textContent).not.toContain('tela cheia');
    pwaTitle.closed?.();
    const pwaSettings = pwa.menu.settingsPanel(pwaHud, () => {}) as unknown as No;
    pwaSettings.click('Imagem');
    expect(pwaSettings.textContent).toContain('Ativa pelo atalho da tela inicial.');
    expect(pwaSettings.textContent).toContain('Em uso · Alta');
    expect(pwaSettings.button('Recarregar agora')).toBeUndefined();
  });
});

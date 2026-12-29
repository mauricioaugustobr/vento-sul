import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, describe, expect, it, vi } from 'vitest';

const site = 'https://mauricioaugustobr.github.io/vento-sul/', id = 'G-ABC1234567';
async function browser(url = site, saved: string | null = null) {
  vi.resetModules();
  const { CONTA, visitas } = await import('../src/core/visitas.ts');
  CONTA.id = id;
  const append = vi.fn(), cookies: string[] = [], storage = new Map<string, string>();
  const w = { addEventListener: vi.fn() } as { addEventListener: ReturnType<typeof vi.fn>; dataLayer?: IArguments[]; [k: string]: unknown };
  const local = { getItem: () => saved, setItem: (_key: string, value: string) => { saved = value; } };
  vi.stubGlobal('location', new URL(url));
  vi.stubGlobal('navigator', { webdriver: false });
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('sessionStorage', { getItem: (k: string) => storage.get(k) });
  vi.stubGlobal('window', w);
  vi.stubGlobal('document', {
    head: { append }, createElement: () => ({ dataset: {} }),
    set cookie(v: string) { cookies.push(v); },
  });
  const commands = () => w.dataLayer?.map(c => Array.from(c)) ?? [];
  return { CONTA, visitas, append, cookies, storage, local, w, commands };
}

afterEach(() => vi.unstubAllGlobals());

describe('visit counter', () => {
  it('uses a valid production measurement id distinct from the test id', async () => {
    const { CONTA } = await import('../src/core/visitas.ts');
    expect(CONTA.host).toBe(new URL(site).hostname);
    expect(CONTA.id).toMatch(/^G-[A-Z0-9]+$/);
    expect(CONTA.id).not.toBe(id);
  });

  it('only runs on the game itself, never in test or capture mode', async () => {
    const { CONTA, visitas, append } = await browser(site, 'sim');
    for (const url of ['https://localhost/vento-sul/', 'https://copia.github.io/vento-sul/', site + '../outro/', site + '?manual', site + '?norender', site + '?direto']) {
      vi.stubGlobal('location', new URL(url));
      visitas.abre(); visitas.escolhe(true);
      expect(visitas.tem).toBe(false);
    }
    vi.stubGlobal('location', new URL(site));
    vi.stubGlobal('navigator', { webdriver: true });
    visitas.abre();
    vi.stubGlobal('navigator', { webdriver: false });
    for (const bad of ['', 'UA-1234']) { CONTA.id = bad; visitas.abre(); }
    expect(append).not.toHaveBeenCalled();
  });

  it('waits for opt-in and never buffers or sends game events', async () => {
    const { visitas, append, commands, w } = await browser(site + 'index.html?cidade=teste#privado');
    visitas.abre();
    visitas.anota('missao_fim');
    expect(visitas.pergunta).toBe(true);
    expect(w.dataLayer).toBeUndefined();
    visitas.escolhe(false);
    expect(visitas.pergunta).toBe(false);
    visitas.abre();
    expect(append).not.toHaveBeenCalled();
    visitas.escolhe(true); visitas.abre(); visitas.escolhe(true);
    visitas.anota('clique', { botao: 'Comprar' }); visitas.anota('exception'); visitas.anota('viagem');
    expect(append).toHaveBeenCalledTimes(1);
    expect(append.mock.calls[0][0]).toMatchObject({ async: true, src: 'https://www.googletagmanager.com/gtag/js?id=' + id });
    expect(commands()).toEqual([
      ['consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }],
      ['js', expect.any(Date)],
      ['config', id, expect.objectContaining({ page_location: site, page_referrer: '', allow_google_signals: false, allow_ad_personalization_signals: false })],
    ]);
  });

  it('can revoke and restore permission without another page view or touching other sites’ cookies', async () => {
    const { visitas, w, commands, cookies } = await browser(site, 'sim');
    visitas.abre(); visitas.escolhe(false);
    expect(w['ga-disable-' + id]).toBe(true);
    expect(commands().at(-1)).toEqual(['consent', 'update', { analytics_storage: 'denied' }]);
    expect(cookies.map(s => s.split('=')[0])).toEqual(['ventosul_ga', 'ventosul_ga_ABC1234567']);
    visitas.escolhe(true);
    expect(w['ga-disable-' + id]).toBe(false);
    expect(commands().filter(c => c[0] === 'config')).toHaveLength(1);
  });

  it('honors a saved refusal and keeps the choice in memory if storage is blocked', async () => {
    const { visitas, local, append } = await browser(site, 'nao');
    visitas.abre();
    expect(visitas.pergunta).toBe(false);
    expect(append).not.toHaveBeenCalled();
    local.setItem = local.getItem = () => { throw Error('blocked'); };
    visitas.escolhe(true);
    expect(visitas.conta).toBe(true);
    visitas.escolhe(false);
    expect(visitas.conta).toBe(false);
    expect(visitas.pergunta).toBe(false);
  });

  it('does not count an internal reload as another access', async () => {
    const { visitas, storage, append } = await browser(site, 'sim');
    for (const k of ['vento-sul.viagem', 'vento-sul.novo']) {
      storage.set(k, '1'); visitas.abre(); storage.clear();
    }
    expect(append).not.toHaveBeenCalled();
  });

  it('a blocked analytics script cannot trigger the game retry', async () => {
    const { visitas, append } = await browser(site, 'sim');
    append.mockImplementation(() => { throw Error('blocked'); });
    expect(() => visitas.abre()).not.toThrow();
    const tag = append.mock.calls[0][0];
    const html = readFileSync('index.html', 'utf8');
    const code = html.match(/<script>([\s\S]*?window\.VSdenovo[\s\S]*?)<\/script>/)![1];
    const addEventListener = vi.fn(), win = { VSdenovo: vi.fn() };
    runInNewContext(code, { window: win, addEventListener });
    win.VSdenovo = vi.fn();
    const onerror = addEventListener.mock.calls.find(c => c[0] === 'error')![1];
    onerror({ target: { tagName: 'SCRIPT', hasAttribute: (a: string) => a === 'data-visitas' && 'visitas' in tag.dataset } });
    expect(win.VSdenovo).not.toHaveBeenCalled();
    onerror({ target: { tagName: 'SCRIPT', hasAttribute: () => false } });
    expect(win.VSdenovo).toHaveBeenCalledOnce();
  });
});

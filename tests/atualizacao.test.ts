import { describe, afterEach, expect, it, vi } from 'vitest';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { Atualizacao } from '../src/core/atualizacao.ts';
import { publicar } from '../tools/publicacao.ts';

const aqui = '1798753626525-12345678', nova = '1798753726525-aabbccdd';
const raiz = 'https://exemplo.test/vento-sul/';
const pagina = (v: string) => '<html><head><meta name="vs-edicao" content="' + v + '" /></head></html>';
function celular(href = raiz, edicao = aqui) {
  let servidor = nova, inicio = nova;
  const win = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: false });
  const replace = vi.fn(), replaceState = vi.fn();
  const busca = vi.fn(async (u: URL, _op: RequestInit) => new Response(u.pathname.endsWith('versao.json') ?
    JSON.stringify({ edicao: servidor }) : pagina(inicio)));
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('location', { href, protocol: 'https:', replace });
  vi.stubGlobal('history', { state: { volta: true }, replaceState });
  vi.stubGlobal('fetch', busca);
  return { app: new Atualizacao(edicao), win, doc, replace, replaceState, busca,
    publica(v: string, html = v) { servidor = v; inicio = html; } };
}

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('versão do aplicativo instalado', () => {
  it('a publicação identifica o HTML e atualiza só os arquivos alterados, inclusive os modelos leves', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vs-versao-'));
    try {
      mkdirSync(join(dir, 'assets/m/p'), { recursive: true });
      mkdirSync(join(dir, 'i18n'));
      const html = join(dir, 'index.html');
      const modelo = join(dir, 'assets/m/p/zefa.glb');
      const gerar = () => {
        writeFileSync(html, '<html><head></head></html>');
        const edicao = publicar(dir);
        const doc = readFileSync(html, 'utf8');
        expect(doc).toContain('name="vs-edicao" content="' + edicao + '"');
        expect(JSON.parse(readFileSync(join(dir, 'versao.json'), 'utf8'))).toEqual({ edicao });
        const arquivos = JSON.parse(doc.match(/id="vs-arquivos"[^>]*>([^<]+)</)![1]);
        return { edicao, arquivos };
      };
      writeFileSync(join(dir, 'i18n/fr.json'), '{}');
      writeFileSync(modelo, 'A');
      const a = gerar();
      writeFileSync(modelo, 'B');
      const b = gerar();
      expect(a.edicao.slice(-8)).not.toBe(b.edicao.slice(-8));
      expect(a.arquivos['i18n/fr.json']).toBe(b.arquivos['i18n/fr.json']);
      expect(a.arquivos['assets/m/p/zefa.glb']).not.toBe(b.arquivos['assets/m/p/zefa.glb']);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });

  it('muda na abertura sem perder pasta, cidade ou idioma e sem consultar a cache', async () => {
    const c = celular(raiz + '?cidade=saotelmo&idioma=fr#jogo');
    expect(await c.app.iniciar()).toBe(true);
    expect(c.busca.mock.calls[0][0].pathname).toBe('/vento-sul/versao.json');
    expect(c.busca.mock.calls.every(([, init]) => init.cache === 'no-store' && init.redirect === 'error')).toBe(true);
    expect(c.replace).toHaveBeenCalledExactlyOnceWith(raiz + '?cidade=saotelmo&idioma=fr&vsEdicao=' + nova + '#jogo');
    const aberto = celular(c.replace.mock.calls[0][0], nova);
    expect(await aberto.app.iniciar()).toBe(false);
    expect(aberto.replaceState.mock.calls[0][2].href).toBe(raiz + '?cidade=saotelmo&idioma=fr#jogo');
    expect(aberto.replace).not.toHaveBeenCalled();
  });

  it('agrupa verificações e nunca troca sozinha ao voltar de outro app, do histórico ou da falta de sinal', async () => {
    const c = celular();
    c.publica(aqui);
    const desligar = c.app.acompanhar();
    c.doc.hidden = true;
    c.doc.dispatchEvent(new Event('visibilitychange'));
    expect(c.busca).not.toHaveBeenCalled();
    c.doc.hidden = false;
    c.doc.dispatchEvent(new Event('visibilitychange'));
    const v = c.app.verificar();
    expect(v).toBe(c.app.verificar());
    await v;
    expect(c.busca).toHaveBeenCalledTimes(1);
    c.publica(nova);
    c.win.dispatchEvent(new Event('online'));
    await c.app.verificar();
    expect(c.app.estado).toBe('disponivel');
    c.win.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    await c.app.verificar();
    desligar();
    c.win.dispatchEvent(new Event('online'));
    expect(c.busca).toHaveBeenCalledTimes(3);
    expect(c.replace).not.toHaveBeenCalled();
  });

  it('também detecta quando o ícone devolve o foco ao aplicativo ainda visível', async () => {
    const c = celular();
    const off = c.app.acompanhar(true);
    c.win.dispatchEvent(new Event('focus'));
    expect(c.busca).not.toHaveBeenCalled();
    c.win.dispatchEvent(new Event('blur'));
    c.win.dispatchEvent(new Event('focus'));
    expect(c.busca).toHaveBeenCalledTimes(1);
    await c.app.verificar();
    expect(await c.app.noMenu(() => true, () => true)).toBe(true);
    expect(c.replace).toHaveBeenCalledExactlyOnceWith(raiz + '?vsEdicao=' + nova);
    off();
  });

  it('no aplicativo confere a cada retorno e aguarda até haver um menu seguro', async () => {
    const c = celular();
    const off = c.app.acompanhar(true);
    const marcador = vi.fn();
    vi.stubGlobal('sessionStorage', { setItem: marcador });
    const volta = async () => {
      c.doc.hidden = true;
      c.doc.dispatchEvent(new Event('visibilitychange'));
      c.doc.hidden = false;
      c.doc.dispatchEvent(new Event('visibilitychange'));
      await c.app.verificar();
    };
    c.publica(aqui);
    await volta();
    expect(c.app.noMenu(() => true, () => true)).toBeUndefined();
    c.publica(nova);
    await volta();
    const salvar = vi.fn(() => 'retomar' as const);
    expect(c.app.noMenu(() => false, salvar)).toBeUndefined();
    expect(await c.app.noMenu(() => true, () => false)).toBe(false);
    expect(c.replace).not.toHaveBeenCalled();
    expect(marcador).not.toHaveBeenCalled();
    await volta();
    expect(await c.app.noMenu(() => true, salvar)).toBe(true);
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(marcador).toHaveBeenCalledExactlyOnceWith('vento-sul.retomar', nova);
    expect(c.busca.mock.calls.filter(([url]) => url.pathname.endsWith('versao.json'))).toHaveLength(3);
    expect(c.replace).toHaveBeenCalledExactlyOnceWith(raiz + '?vsEdicao=' + nova);
    off();
  });

  it('revê se o menu ainda está aberto antes de salvar e não troca se o jogador já voltou à partida', async () => {
    const c = celular();
    const off = c.app.acompanhar(true);
    c.win.dispatchEvent(new Event('online'));
    await c.app.verificar();
    const pode = vi.fn().mockReturnValueOnce(true).mockReturnValue(false);
    const salvar = vi.fn(() => 'retomar' as const);
    expect(await c.app.noMenu(pode, salvar)).toBe(false);
    expect(c.replace).not.toHaveBeenCalled();
    expect(salvar).not.toHaveBeenCalled();
    off();
  });

  it('a página antiga não fica recarregando se o servidor devolver a mesma edição após a navegação', async () => {
    const c = celular(raiz + '?vsEdicao=' + nova);
    expect(await c.app.iniciar(true)).toBe(false);
    expect(c.app.noMenu(() => true, () => true)).toBeUndefined();
    expect(c.replace).not.toHaveBeenCalled();
  });

  it('no app uma verificação lenta é aplicada assim que a tela inicial estiver pronta', async () => {
    vi.useFakeTimers();
    const c = celular();
    let responder!: (r: Response) => void;
    c.busca.mockImplementationOnce(() => new Promise<Response>(r => { responder = r; }));
    const inicio = c.app.iniciar(true);
    await vi.advanceTimersByTimeAsync(1600);
    expect(await inicio).toBe(false);
    responder(Response.json({ edicao: nova }));
    await c.app.verificar();
    expect(c.replace).not.toHaveBeenCalled();
    expect(await c.app.noMenu(() => true, () => true)).toBe(true);
    expect(c.replace).toHaveBeenCalledTimes(1);
  });

  it('só recarrega após a confirmação do menu e o salvamento da partida', async () => {
    const c = celular();
    await c.app.verificar();
    const salvar = vi.fn(() => false);
    expect(await c.app.aplicar(salvar)).toBe(false);
    expect(c.app.estado).toBe('disponivel');
    c.doc.hidden = true;
    expect(await c.app.aplicar(salvar)).toBe(false);
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(c.replace).not.toHaveBeenCalled();
    c.doc.hidden = false;
    salvar.mockReturnValue(true);
    expect(await Promise.all([c.app.aplicar(salvar), c.app.aplicar(salvar)])).toEqual([true, false]);
    expect(c.replace).toHaveBeenCalledTimes(1);
  });

  it('não sai da partida se a nova página ainda não chegou ou o aparelho perdeu a conexão', async () => {
    const c = celular();
    c.publica(nova, aqui);
    await c.app.verificar();
    const salvar = vi.fn(() => true);
    expect(await c.app.aplicar(salvar)).toBe(false);
    expect(c.app.estado).toBe('falhou');
    c.busca.mockRejectedValueOnce(new Error('offline'));
    await c.app.verificar();
    expect(c.app.estado).toBe('falhou');
    c.publica(nova);
    await c.app.verificar();
    c.busca.mockRejectedValueOnce(new Error('offline'));
    expect(await c.app.aplicar(salvar)).toBe(false);
    expect(salvar).not.toHaveBeenCalled();
    expect(c.replace).not.toHaveBeenCalled();
  });

  it('recusa regressão, resposta inválida, mesma edição e repetição da tentativa automática', async () => {
    for (const edicao of ['1798753526525-abcd9876', 'html', '1798753826525-12345678', nova]) {
      const c = celular(raiz + '?vsEdicao=' + nova);
      c.publica(edicao);
      expect(await c.app.iniciar()).toBe(false);
      expect(c.replace).not.toHaveBeenCalled();
    }
    const c = celular(raiz, '');
    expect(await c.app.iniciar()).toBe(false);
    expect(c.busca).not.toHaveBeenCalled();
  });

  it('deixa iniciar quando o servidor demora e não reinicia quando a resposta chega', async () => {
    vi.useFakeTimers();
    const c = celular();
    let responder!: (r: Response) => void;
    c.busca.mockImplementationOnce(() => new Promise<Response>(r => { responder = r; }));
    const pronto = c.app.iniciar();
    await vi.advanceTimersByTimeAsync(1400);
    expect(await pronto).toBe(false);
    responder(Response.json({ edicao: nova }));
    await c.app.verificar();
    expect(c.app.estado).toBe('disponivel');
    expect(c.replace).not.toHaveBeenCalled();
  });

  it('recupera um script removido uma única vez mesmo sem acesso ao sessionStorage', () => {
    const code = readFileSync('index.html', 'utf8').match(/<script>([\s\S]*?window\.VSdenovo[\s\S]*?)<\/script>/)![1];
    const win = {} as { VSdenovo: () => boolean };
    const location = { href: raiz + '?cidade=ouroalto', replace: vi.fn() };
    runInNewContext(code, { window: win, addEventListener: vi.fn(), navigator: { onLine: true }, URL,
      location, setTimeout: (f: () => void) => f() });
    expect(win.VSdenovo()).toBe(true);
    location.href = location.replace.mock.calls[0][0];
    expect(location.href).toContain('?cidade=ouroalto&vsTentativa=');
    expect(win.VSdenovo()).toBe(false);
    expect(location.replace).toHaveBeenCalledTimes(1);
  });
});

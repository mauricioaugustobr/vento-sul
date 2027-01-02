import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { APARELHO, aperto, fimDaAbertura, tentarQualidade, vigia } from '../src/core/aparelho.ts';
import { Loader, modeloCenario } from '../src/core/assets.ts';
import { ajustarMovel, escalaMovel } from '../src/core/qualidadeMovel.ts';
import { Ritmo } from '../src/core/ritmo.ts';
import { guess, loadSettings, PRESETS } from '../src/core/settings.ts';
import { parseGLB } from '../src/gfx/glb.ts';

const anterior = { ...APARELHO };
afterEach(() => {
  fimDaAbertura();
  Object.assign(APARELHO, anterior);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('qualidade automática de celulares', () => {
  it('reconhece GPUs de Android e os identificadores genéricos do iOS sem presumir que falta memória', () => {
    for (const gpu of ['ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)', 'Adreno™ 830', 'Adreno 7xx', 'Mali-G715 MC11', 'Immortalis-G720', 'Samsung Xclipse 920']) {
      expect(guess(gpu, true, 8, false, 8), gpu).toBe('alta');
    }
    expect(guess('Apple GPU', true, 6, true)).toBe('alta');
    expect(guess('', true, 4, true)).toBe('alta');
    expect(guess('Apple A10 GPU', true, 4, true)).toBe('media');
    expect(guess('Apple GPU', true, 2, true)).toBe('media');
    expect(guess('Adreno (TM) 650', true, 8, false, 8)).toBe('media');
    expect(guess('Adreno (TM) 740', true, 8, false, 4)).toBe('media');
    expect(guess('', true, 8)).toBe('media');
    expect(guess('Intel UHD 770', false, 8)).toBe('media');
    expect(guess('NVIDIA GeForce RTX 4070', false, 8, false, 2)).toBe('alta');
    for (const gpu of ['Adreno (TM) 610', 'Mali-G52', 'PowerVR Rogue GE8320', 'ANGLE SwiftShader']) {
      expect(guess(gpu, true, 8), gpu).toBe('baixa');
    }
    expect(guess('Adreno 750', true, 8, false, 2)).toBe('baixa');
  });

  it.each([
    ['baixa', 512, 620000], ['media', 720, 1200000], ['alta', 900, 1850000], ['ultra', 1080, 2550000],
  ] as const)('respeita a densidade e os limites de pixels em %s, inclusive ao girar ou dobrar a tela', (nivel, linhas, pixels) => {
    const escala = (w: number, h: number, dpr = 3) => escalaMovel(nivel, 0, w, h, dpr);
    expect(escala(844, 390) * 390).toBeCloseTo(linhas);
    expect(escala(844, 390)).toBe(escala(390, 844));
    expect(escala(640, 360, 1)).toBe(1);
    for (const [w, h] of [[1080, 820], [360, 1100], [4000, 250], [300, 1900], [9000, 300], [0, 0]]) {
      const k = escala(w, h, 4);
      expect(k).toBeGreaterThan(0);
      expect(k).toBeLessThanOrEqual(4);
      expect(w * h * k * k).toBeLessThanOrEqual(pixels + 1);
      expect(Math.max(w, h) * k).toBeLessThanOrEqual(4096);
    }
  });

  it('mantém materiais e luz de perto sem alterar o preset do PC', () => {
    for (const nivel of ['media', 'alta', 'ultra'] as const) {
      const look = structuredClone(PRESETS[nivel]);
      const perfil = ajustarMovel(look, nivel, 0);
      expect(look.celular).toBe(nivel);
      expect(look.q.msaa).toBe(0);
      expect(look.q.env).toBe(true);
      expect(look.q.sharp).toBe(true);
      expect(look.q.shadow).toBeGreaterThan(look.q.farShadow!);
      expect(look.q.ao > 0).toBe(nivel !== 'media');
      expect(perfil.pessoas).toBe(512);
      expect(perfil.folhas).toBe(true);
      expect(perfil.rostos).toBe(nivel !== 'media');
    }
    expect(PRESETS.alta.q.msaa).toBe(4);
    expect(PRESETS.alta.q.shadow).toBe(2048);
    expect(PRESETS.media.q.env).toBe(false);
    expect(PRESETS.ultra.celular).toBeUndefined();
  });

  it('a recuperação tem prioridade sobre Ultra e dispensa os mapas pesados', () => {
    const p = structuredClone(PRESETS.ultra), perfil = ajustarMovel(p, 'ultra', 2);
    expect(p.q).toMatchObject({ msaa: 0, env: false, shq: 0, shadow: 0, ao: 0, sharp: false });
    expect(perfil).toMatchObject({ pessoas: 256, vertices: 0, detalhe: false, rostos: false, folhas: false });
    expect(escalaMovel('ultra', 1, 844, 390, 3) * 390).toBeCloseTo(400);
  });

  it('não tira nitidez no limite de 30 Hz, mas reduz sob carga sustentada e retoma ao voltar', () => {
    const r = new Ritmo(.87, .62, true);
    for (let i = 0; i < 450; i++) expect(r.mede(1 / 30)).toBe(false);
    expect(r.alvo).toBe(30);
    expect(r.k).toBe(1);
    for (let i = 0; i < 300; i++) r.mede(.07);
    expect(r.k).toBeCloseTo(.62);
    expect(r.volta()).toBe(true);
    expect(r.k).toBe(.9);
    expect(r.alvo).toBe(60);
    for (let i = 0; i < 600; i++) r.mede(1 / 60);
    expect(r.k).toBe(1);
  });

  it('recupera nitidez ao sair de um trecho pesado sem exigir que o jogador troque de app', () => {
    const ritmo = new Ritmo(.87, .62, true);
    for (let i = 0; i < 340; i++) ritmo.mede(.065);
    expect(ritmo.k).toBeCloseTo(.62);
    for (let i = 0; i < 600; i++) ritmo.mede(1 / 30);
    expect(ritmo.k).toBeGreaterThan(.65);
    for (let i = 0; i < 2000; i++) ritmo.mede(1 / 30);
    expect(ritmo.k).toBe(1);
    expect(ritmo.alvo).toBe(30);
  });

  it('carrega as malhas próximas de árvore, escada e roda, mantendo a frota distante compacta', async () => {
    APARELHO.movel = true;
    const alta = new Loader(true, 'alta'), media = new Loader(true, 'media');
    expect(modeloCenario('x_ouroalto', 'alta')).toBe('b/x_ouroalto.glb');
    expect(modeloCenario('x_ouroalto', 'media')).toBe('m/b/x_ouroalto.glb');
    expect(modeloCenario('mobilia', 'alta')).toBe('m/b/mobilia.glb');
    expect(modeloCenario('mobilia', 'ultra')).toBe('b/mobilia.glb');
    expect(new Loader().modeloVeiculo('wheels')).toBe('m/v/wheels.glb');
    expect(alta.modeloVeiculo('marujo')).toBe('m/v/marujo.glb');
    const modelos = [
      [modeloCenario('flora', 'media'), 'arauc', media, 'media'],
      [modeloCenario('escada', 'alta'), 'escada_b', alta, 'alta'],
      [media.modeloVeiculo('wheels'), 'aero', media, 'media'],
    ] as const;
    for (const [path, nome, loader, nivel] of modelos) {
      expect(path.startsWith('m/')).toBe(false);
      const buf = readFileSync(new URL('../public/assets/' + path, import.meta.url));
      const geo = (await parseGLB(Uint8Array.from(buf).buffer)).find(g => g.lod === 0 && g.name === nome)!;
      const perfil = ajustarMovel(structuredClone(PRESETS[nivel]), nivel, 0);
      expect(geo.nv).toBeGreaterThan(2500);
      expect(loader.simplifica(geo, nome + '.0', perfil.vertices)).toBe(false);
      expect(loader.simplifica(geo, nome + '.0', 1200)).toBe(true);
    }
    APARELHO.movel = false;
    expect(modeloCenario('escada')).toBe('b/escada.glb');
  });
});

function armazenamento() {
  const itens = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => itens.get(k) ?? null,
    setItem: (k: string, v: string) => itens.set(k, v),
    removeItem: (k: string) => itens.delete(k),
  });
  return itens;
}

describe('preferências e reabertura do app', () => {
  it('preserva a seleção válida e ignora qualidade inválida de uma versão anterior', () => {
    const itens = armazenamento();
    itens.set('vento-sul.ajustes', JSON.stringify({ quality: 'ultra' }));
    expect(loadSettings().quality).toBe('ultra');
    itens.set('vento-sul.ajustes', JSON.stringify({ quality: 'incorreta', music: .34 }));
    expect(loadSettings()).toMatchObject({ quality: 'auto', music: .34 });
    itens.set('vento-sul.ajustes', 'null');
    expect(loadSettings().quality).toBe('auto');
  });

  it('vigia a montagem inteira e uma troca de cidade não herda o relógio anterior', () => {
    const itens = armazenamento(), janela = new EventTarget();
    vi.useFakeTimers();
    vi.stubGlobal('document', new EventTarget());
    vi.stubGlobal('addEventListener', janela.addEventListener.bind(janela));
    vi.stubGlobal('removeEventListener', janela.removeEventListener.bind(janela));
    vigia(0);
    vi.advanceTimersByTime(60000);
    expect(itens.has('vento-sul.abrindo')).toBe(true);
    vigia(0, 30);
    vi.advanceTimersByTime(25000);
    vigia(0, 30);
    vi.advanceTimersByTime(6000);
    expect(itens.has('vento-sul.abrindo')).toBe(true);
    vi.advanceTimersByTime(25000);
    expect(aperto()).toBe(0);
    vigia(0, 30);
    janela.dispatchEvent(new Event('pagehide'));
    expect(aperto()).toBe(0);
    vigia(0);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(aperto()).toBe(0);
  });

  it('uma falha isolada não prende a qualidade baixa por duas semanas', () => {
    const itens = armazenamento();
    vi.useFakeTimers();
    itens.set('vento-sul.abrindo', JSON.stringify({ n: 0, t: Date.now() }));
    expect(aperto()).toBe(1);
    vi.advanceTimersByTime(25 * 3600e3);
    expect(aperto()).toBe(0);
    itens.set('vento-sul.abrindo', JSON.stringify({ n: 1, t: Date.now() }));
    expect(aperto()).toBe(2);
    vi.advanceTimersByTime(25 * 3600e3);
    expect(aperto()).toBe(2);
    tentarQualidade();
    expect(aperto()).toBe(0);
    APARELHO.fraco = true;
    expect(aperto()).toBe(1);
  });
});

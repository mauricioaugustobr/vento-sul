import { describe, expect, it, vi } from 'vitest';
import { DEFAULTS, loadSettings, saveSettings } from '../src/core/settings.ts';
import { KEYS } from '../src/core/input.ts';
import { aBordo, aPe, nivelCamera, proximoNivel } from '../src/game/enquadramento.ts';
import { MODEL, SPEC } from '../src/physics/specs.ts';

const niveis = [1, 2, 3] as const;

describe('enquadramentos em terceira pessoa', () => {
  it('conserva as outras câmeras e salva as distâncias escolhidas para cada situação', () => {
    let salvo = JSON.stringify({ camera: 'volante', fov: 65 });
    vi.stubGlobal('localStorage', {
      getItem: () => salvo,
      setItem: (_: string, s: string) => { salvo = s; },
    });
    try {
      const s = loadSettings();
      expect(s.camera).toBe('volante');
      expect(proximoNivel(s, true)).toBe(2);
      expect(s.camera).toBe('livre');
      expect(proximoNivel(s, true)).toBe(3);
      expect(nivelCamera(s, false)).toBe(2);
      expect(proximoNivel(s, false)).toBe(3);
      expect(proximoNivel(s, false)).toBe(1);
      saveSettings(s);
      expect(loadSettings()).toMatchObject({ camera: 'livre', cameraPe: 1, cameraVeiculo: 3, fov: 65 });
      salvo = JSON.stringify({ camera: 'invalida', cameraPe: 0, cameraVeiculo: '3' });
      expect(loadSettings()).toMatchObject({ camera: 'livre', cameraPe: 2, cameraVeiculo: 2 });
      expect(KEYS.camera).toContain('KeyV');
      expect(KEYS.enquadrar).toContain('KeyN');
      expect(Object.values(KEYS).filter(l => l.includes('KeyN'))).toHaveLength(1);
    } finally { vi.unstubAllGlobals(); }
  });

  it('conserva a altura em monitores e celulares horizontais e respeita a lente personalizada', () => {
    const pe = niveis.map(n => aPe(n, DEFAULTS.fov, 16 / 9, 0));
    expect(pe.map(p => p.fov)).toEqual([50, 55, 60]);
    expect(pe[0].distancia).toBeLessThan(pe[1].distancia);
    expect(pe[1].distancia).toBeLessThan(pe[2].distancia);
    expect(pe[0].ombro).toBeGreaterThan(pe[2].ombro);
    for (const n of niveis) {
      const movel = aPe(n, DEFAULTS.fov, 844 / 390, 0);
      expect(movel.distancia).toBe(pe[n - 1].distancia);
      expect(movel.fov).toBe(pe[n - 1].fov);
      expect(aPe(n, 70, 16 / 9, 0).fov).toBe(movel.fov + 8);
      expect(aPe(n, 62, 16 / 9, 7).distancia).toBeGreaterThan(movel.distancia);
    }
  });

  it('preserva três aberturas nos extremos do ajuste, inclusive em velocidade', () => {
    const falhas: string[] = [];
    for (const fov of [50, 62, 85]) for (const velocidade of [0, 35, 65]) {
      const pe = niveis.map(n => aPe(n, fov, 16 / 9, velocidade));
      expect(pe[0].fov).toBeLessThan(pe[1].fov);
      expect(pe[1].fov).toBeLessThan(pe[2].fov);
      for (const [id, modelo] of Object.entries(MODEL)) for (const tela of [16 / 9, 844 / 390, 390 / 844]) {
        const [a, b, c] = niveis.map(n => aBordo(n, fov, tela, SPEC[id].kind, modelo, velocidade, id === 'traineira'));
        if (!(a.fov >= 42 && a.fov < b.fov && b.fov < c.fov && c.fov <= 88 &&
              a.distancia < b.distancia && b.distancia < c.distancia)) {
          falhas.push(`${id} · ${fov}° · ${velocidade} m/s · ${tela}`);
        }
      }
    }
    expect(falhas).toEqual([]);
  });

  it('enquadra a popa da traineira em um celular na vertical com abertura mínima', () => {
    const m = MODEL.traineira, tela = 390 / 844;
    for (const n of niveis) {
      const c = aBordo(n, 50, tela, 'barco', m, 0, true);
      const recuo = c.distancia - .5 * m.L * Math.cos(c.pitch);
      const largura = 2 * recuo * Math.tan(c.fov * Math.PI / 360) * tela;
      expect(m.W / largura).toBeLessThanOrEqual(.921);
    }
  });

  it.each([
    ['carro', 'marujo'], ['carro', 'sp11'], ['carro', 'apressado'],
    ['moto', 'ferrao'], ['barco', 'arraia'], ['barco', 'traineira'],
  ])('aumenta a distância e a abertura para %s %s em movimento e em repouso', (tipo, id) => {
    for (const velocidade of [0, 22, 60]) {
      const veiculo = (n: number, tela = 16 / 9) => aBordo(n, 62, tela, tipo, MODEL[id], velocidade, id === 'traineira');
      const r = niveis.map(n => veiculo(n));
      for (const i of [0, 1]) {
        expect(r[i].distancia).toBeGreaterThan(MODEL[id].L / 2);
        expect(r[i].distancia).toBeLessThan(r[i + 1].distancia);
        expect(r[i].fov).toBeLessThan(r[i + 1].fov);
        expect(r[i].altura).toBeLessThan(r[i + 1].altura);
      }
      expect(veiculo(2, 844 / 390)).toEqual(r[1]);
      expect(veiculo(2, 390 / 844).distancia).toBeGreaterThan(r[1].distancia);
    }
  });
});

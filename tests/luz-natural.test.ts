import { describe, expect, it } from 'vitest';
import { RepeatWrapping } from 'three';
import { U } from '../src/gfx/materials.ts';
import { cobertura, volumeNuvens } from '../src/gfx/nuvens.ts';
import { Env, type Weather } from '../src/world/env.ts';
import { Sea } from '../src/world/sea.ts';
import type { Terrain } from '../src/world/terrain.ts';

function mundo(h: number, clima: Weather = 'limpo') {
  const env = new Env(new Sea({} as Terrain));
  env.frozen = true;
  env.setTime(h);
  env.set(clima, true);
  env.update(0, 0);
  return env;
}

describe('Sol, lua e sombras em movimento', () => {
  it('mantém o poente no oeste mesmo quando a lua passa a projetar sombras', () => {
    const env = mundo(17.8);
    let previous = U.uSunC.value.clone(), glow = U.uGlow.value.clone();
    let troca = false;
    for (let i = 1; i <= 900; i++) {
      env.setTime(17.8 + i / 600);
      env.update(0, i);
      expect(U.uSolar.value.x).toBeLessThan(-.9);
      expect(U.uSolar.value.y).toBeCloseTo(env.sunY);
      expect(U.uSunC.value.distanceTo(previous)).toBeLessThan(.03);
      expect(U.uGlow.value.distanceTo(glow)).toBeLessThan(.03);
      if (U.uSun.value.x > 0 && !troca) {
        troca = true;
        expect(U.uSunC.value.length()).toBeLessThan(.001);
        expect(U.uGlow.value.length()).toBeGreaterThan(0);
      }
      previous.copy(U.uSunC.value);
      glow.copy(U.uGlow.value);
    }
    expect(troca).toBe(true);
    expect(U.uGlow.value.length()).toBe(0);
  });

  it('muda a fase pelo calendário, sem salto à meia-noite nem luar debaixo do horizonte', () => {
    const env = mundo(23.9999), moon = U.uMoon.value.clone();
    const full = U.uSunC.value.length();
    expect(full).toBeGreaterThan(.14);
    env.avanca(.0002);
    env.update(0, 0);
    expect(U.uMoon.value.distanceTo(moon)).toBeLessThan(.001);
    env.avanca(14 * 24);
    env.update(0, 0);
    expect(U.uMoon.value.y).toBeLessThan(0);
    expect(U.uSunC.value.length()).toBe(0);
    expect(U.uAmbT.value.length()).toBeGreaterThan(.05);
  });

  it('preserva o céu em uma troca de origem e não salta ao mudar a previsão horas depois', () => {
    const env = mundo(11);
    env.update(0, 30000, { x: -135000, z: 146000 });
    const shift = U.uSkyShift.value.clone();
    env.update(0, 30000, { x: -155000, z: 126000 });
    expect(U.uSkyShift.value.clone().sub(shift).toArray()).toEqual([-20000, -20000, -20000, -20000]);
    const a = U.uSkyShift.value.clone();
    env.set('temporal', true);
    env.update(.02, 30000.02, { x: -155000, z: 126000 });
    const b = U.uSkyShift.value.clone().sub(a);
    expect(b.length()).toBeGreaterThan(.1);
    expect(b.length()).toBeLessThan(.8);
  });

  it('para as gotas enquanto o chão ainda está molhado', () => {
    const env = mundo(11, 'chuva');
    expect(U.uRainRate.value).toBeCloseTo(.65);
    env.set('limpo');
    for (let i = 1; i <= 100; i++) env.update(.1, .1 * i);
    expect(U.uRainRate.value).toBe(0);
    expect(U.uAtm.value.z).toBeGreaterThan(.8);
  });

  it('leva a frente de chuva para a próxima cidade sem reiniciar o vento, a nuvem ou a secagem', () => {
    const de = mundo(16.6);
    de.set('temporal');
    for (let i = 1; i <= 82; i++) de.update(.1, 1800 + i * .1);
    const f = de.frente(1808.2);
    expect(f.chuva).toBeGreaterThan(.05);
    expect(f.chuva).toBeLessThan(.4);
    const vento = U.uWind.value.clone(), cobertura = U.uCloud.value.clone();
    const deslocamento = U.uSkyShift.value.clone();
    const para = mundo(16.6, 'temporal');
    para.continuar(f, 0);
    para.update(0, 0);
    expect(U.uCloud.value.toArray()).toEqual(cobertura.toArray());
    expect(U.uWind.value.toArray()).toEqual(vento.toArray());
    expect(U.uSkyShift.value.toArray()).toEqual(deslocamento.toArray());
    expect(U.uSkyTime.value).toBeCloseTo(1808.2);
    expect(para.wet).toBeCloseTo(de.wet);
    expect(para.rain).toBeCloseTo(de.rain);
    para.update(.2, .2);
    expect(para.rain).toBeGreaterThan(de.rain);
    expect(para.frente(.2).tempo).toBeCloseTo(1808.4);
  });
});

describe('Nuvens dos quatro perfis', () => {
  it('a cobertura coincide em 256 e 512, repete sem emenda e só ocupa o alfa livre', () => {
    const field = (n: number) => {
      const data = new Uint8Array(4 * n * n * 3).fill(13);
      cobertura(data, n);
      const k = 4 * n * n;
      expect(data.every((v,i) => i >= k && i < 2 * k && i % 4 === 3 || v === 13)).toBe(true);
      return (x: number, y: number) => data[k + 4 * (x + y * n) + 3];
    };
    const a = field(256), b = field(512);
    let error = 0, seam = 0, exposed = 0;
    for (let j = 0; j < 256; j++) {
      seam += Math.abs(a(0,j)-a(255,j)) + Math.abs(a(j,0)-a(j,255));
      for (let i = 0; i < 256; i++) {
        const x = i * 2, y = j * 2;
        error += Math.abs(a(i,j) - .25 * (b(x,y) + b(x+1,y) + b(x,y+1) + b(x+1,y+1)));
        if(a(i,j)>145) exposed++;
      }
    }
    expect(seam / 512).toBeLessThan(10);
    expect(error / 65536).toBeLessThan(1.5);
    expect(exposed / 65536).toBeGreaterThan(.10);
    expect(exposed / 65536).toBeLessThan(.45);
  });
  it('reserva um quarto de MiB para a textura tridimensional, sem arquivos externos', () => {
    const t = volumeNuvens();
    expect(t.image.data?.byteLength).toBe(256 * 1024);
    expect([t.wrapS, t.wrapT, t.wrapR]).toEqual([RepeatWrapping, RepeatWrapping, RepeatWrapping]);
    t.dispose();
  });
});

import { describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { Fx } from '../src/gfx/fx.ts';
import { U } from '../src/gfx/materials.ts';
import { Bracadas, reflexoNadador, refracao, waterDetail, waterlines } from '../src/gfx/mar.ts';
import { wakeStrength } from '../src/physics/boat.ts';
import { Sea, seaGrid } from '../src/world/sea.ts';
import type { Terrain } from '../src/world/terrain.ts';

describe('mar e embarcações', () => {
  it('fixa a piscina e os ofurôs no convés sem deslocar os vértices do mar', () => {
    const b = {x:12, z:50, y:17.18, r:Math.PI/2, hx:3.65, hz:9};
    const g = seaGrid(15, 12, 200, [b, {...b, redonda:true}]);
    const p = g.getAttribute('position'), start = 1 + 15*12;
    expect(p.getY(start-1)).toBe(0);
    expect(p.getY(start)).toBeCloseTo(b.y);
    expect(p.getX(start)).toBeCloseTo(b.x-b.hz);
    expect(p.getZ(start)).toBeCloseTo(b.z+b.hx);
    expect(p.getX(start+4)).toBeCloseTo(b.x);
    expect(p.getZ(start+4)).toBeCloseTo(b.z);
    expect(Math.max(...g.index!.array)).toBe(p.count-1);
    g.dispose();
  });

  it('só captura o fundo no litoral, lagos e mar próximos, com transição suave antes de desligar', () => {
    expect(refracao(-330, 1.3, false)).toBe(1);
    expect(refracao(25, 4, false)).toBe(1);
    expect(refracao(93.5, 4, false)).toBeCloseTo(.5);
    expect(refracao(-300, 60.5, false)).toBeCloseTo(.5);
    expect(refracao(113, 3, false)).toBe(0);
    expect(refracao(-2, 86, false)).toBe(0);
    expect(refracao(-30, -.5, true)).toBe(0);
    expect(refracao(-20, -3, false)).toBe(0);
    expect(refracao(0, -2.565, false)).toBeCloseTo(.5);
    expect(refracao(-20, -.2, false)).toBe(1);
  });

  it('dissolve a imagem do nadador conforme a câmera se afasta da superfície ou do corpo', () => {
    const nadador = { x: 6, y: 88, z: .8 };
    expect(reflexoNadador({ x: 6, y: -.53, z: 86 }, nadador)).toBe(.8);
    expect(reflexoNadador({ x: 6, y: -4.85, z: 88 }, nadador)).toBeCloseTo(.4);
    expect(reflexoNadador({ x: 6, y: -6.01, z: 88 }, nadador)).toBe(0);
    expect(reflexoNadador({ x: 1, y: -1.5, z: 92 }, nadador)).toBe(0);
    expect(reflexoNadador({ x: 6, y: -.53, z: 88 }, { ...nadador, z: 0 })).toBe(0);
  });

  it('conserva os pontos de impacto das quatro mãos mais recentes no espaço da cena', () => {
    const b = new Bracadas();
    b.tocar(14, 20, 3, .35);
    expect(b.pontos[3]).toBe(0);
    b.tocar(13, 22, 3.25, 3.9);
    b.tocar(15, 24, 4, 1.7);
    b.tocar(13, 28, 4.75, 2.6);
    b.tocar(15, 30, 5, 4.1);
    expect([...b.pontos.subarray(0, 8)]).toEqual([15, 30, 5, 1, 13, 22, 3.25, 1]);
    expect(b.pontos[11]).toBeGreaterThan(0);
    expect(b.pontos[11]).toBeLessThan(b.pontos[15]);
    expect(new Bracadas().pontos.some(Boolean)).toBe(false);
  });

  it('reforça a onda no banco de areia e conserva as amplitudes da praia e do mar aberto', () => {
    const bed: Pick<Terrain, 'y'> = { y: x => -x };
    const sea = new Sea(bed as Terrain);
    sea.amp = 1;
    expect(sea.mask(-.2, 0)).toBeCloseTo(.1);
    expect(sea.mask(.62, 0)).toBeCloseTo(.31);
    expect(sea.mask(13, 0)).toBeCloseTo(1);
    const n = { x: 0, z: 0 };
    sea.time = 7.6;
    sea.height(30, 1, n);
    const h = .001;
    expect(n.x).toBeCloseTo((sea.height(30 + h, 1) - sea.height(30 - h, 1)) / (2 * h), 4);
    expect(n.z).toBeCloseTo((sea.height(30, 1 + h) - sea.height(30, 1 - h)) / (2 * h), 4);
  });

  it('preserva cor, relevo e demais camadas ao gerar luz no fundo e espuma', () => {
    const n = 64, pixels = n * n, data = new Uint8Array(17 * pixels * 4).fill(123);
    waterDetail(data, n);
    const caustic = new Set<number>(), foam = new Set<number>();
    let changed = 0;
    data.forEach((value, i) => {
      const layer = Math.floor(i / (pixels * 4));
      if (i % 4 === 3 && layer === 5) caustic.add(value);
      else if (i % 4 === 3 && layer === 13) foam.add(value);
      else if (value !== 123) changed++;
    });
    expect(changed).toBe(0);
    expect(caustic.size).toBeGreaterThan(32);
    expect(foam.size).toBeGreaterThan(32);
  });

  it('limita a espuma às quatro embarcações próximas e limpa a lista ao sair', () => {
    const boat = (d: number, speed = 0, y = 0, wet = 1) => ({
      kind: 'barco', dist: d, p: { x: d, y, z: 0 },
      v: { model: { W: 2, L: 6 }, b: { f: { x: 0, z: 1 }, u: { y: 1 } }, speedAbs: speed, wake: wakeStrength(wet, speed) },
    }) as unknown as Auto;
    waterlines([boat(15), boat(5), boat(9), boat(30), boat(3, 16), boat(7), boat(1, 0, -4)]);
    expect(U.uBoats.value).toBe(4);
    expect([0, 4, 8, 12].map(i => U.uHull.value[i])).toEqual([3, 5, 7, 9]);
    expect(U.uWash.value[3]).toBe(1);
    expect(U.uWash.value[7]).toBe(0);
    waterlines([boat(3, 21, .4, .05), boat(4, 21, .65, 0)]);
    expect(U.uWash.value[3]).toBeCloseTo(.5);
    expect(U.uWash.value[7]).toBe(0);
    waterlines([boat(60)]);
    expect(U.uBoats.value).toBe(0);
  });

  it('mantém a esteira com o casco parcialmente molhado e afina a ponta durante um salto', () => {
    const wake = new Fx(null, .25).wakes, geo = wake.mesh.geometry;
    const emit = (z: number, wet: number) => wake.add(1, 0, z, .9, wakeStrength(wet, 21), z / 21, 21);
    emit(-1, 0);
    emit(0, .64);
    emit(1, .13);
    emit(2, .05);
    expect(geo.drawRange.count).toBe(24);
    const a = geo.getAttribute('aC'), width = geo.getAttribute('aU');
    expect(a.getW(4)).toBeGreaterThan(a.getW(10));
    expect(a.getW(10)).toBeCloseTo(.5);
    emit(3, 0);
    emit(5, 0);
    emit(9, .57);
    expect(geo.drawRange.count).toBe(36);
    expect(a.getW(13)).toBeCloseTo(.5);
    expect(a.getW(16)).toBe(0);
    expect(width.getZ(16)).toBeLessThan(width.getZ(13));
    expect(geo.getAttribute('position').getZ(16)).toBeLessThan(4);
    emit(10, .57);
    expect(geo.drawRange.count).toBe(48);
    expect(geo.getAttribute('position').getZ(19)).toBe(9);
    expect(a.getW(19)).toBe(0);
    expect(a.getW(22)).toBe(1);
  });

  it('suaviza só os respingos do mar e conserva o tipo de cada partícula após a reciclagem', () => {
    const pool = new Fx(null, .25).smoke;
    const pos = { x: 10, y: .15, z: 12 };
    pool.add({ ...pos, life: .1 });
    pool.add({ ...pos, streak: .03, vy: -2 });
    pool.add({ ...pos, seaSpray: true, life: .25 });
    pool.update(.04);
    const kinds = () => Array.from({ length: pool.n }, (_, i) => Math.sign(pool.iD.getZ(i)));
    // The sea surface is tested only for negative iD.z. Zero is smoke, positive a streak.
    expect(kinds()).toEqual([0, 1, -1]);
    pool.update(.08);
    expect(kinds()).toEqual([-1, 1]);
    pool.update(.16);
    pool.add(pos);
    pool.update(.01);
    expect(kinds()).toEqual([1, 0]);
  });

  it('só desenha a esteira em movimento e não liga dois trechos separados por um salto', () => {
    const wake = new Fx(null, .25).wakes, mesh = wake.mesh;
    const emit = (z: number, t: number) => wake.add(1, 0, z, .8, .9, t, 18);
    emit(1, 0);
    emit(1.1, .1);
    expect(mesh.visible).toBe(false);
    emit(2, .2);
    expect(mesh.visible).toBe(true);
    expect(mesh.geometry.drawRange.count).toBe(12);
    emit(120, .3);
    expect(mesh.geometry.drawRange.count).toBe(12);
    emit(121, .4);
    expect(mesh.geometry.drawRange.count).toBe(24);
    wake.update(10);
    expect(mesh.visible).toBe(false);
    expect(mesh.geometry.drawRange.count).toBe(0);
    emit(122, 11);
    expect(mesh.visible).toBe(false);
  });
});

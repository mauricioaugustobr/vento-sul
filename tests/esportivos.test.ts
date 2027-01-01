import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Matrix4 } from 'three';
import { Fleet, Look } from '../src/gfx/fleet.ts';
import { expect, it } from 'vitest';
import { model } from '../src/actors/looks.ts';
import { parseGLB } from '../src/gfx/glb.ts';
import { Car } from '../src/physics/car.ts';
import { COR_PINCA, ESPORTIVOS } from '../src/physics/esportivos.ts';
import { HULL, MODEL, SPEC, TETO } from '../src/physics/specs.ts';
import { Phys } from '../src/physics/world.ts';
import { leve } from '../tools/leves.ts';

it('mantém 30 carrocerias distintas, com colisões, iluminação e cabine para celular e PC', async () => {
  const rodas = await parseGLB(Uint8Array.from(readFileSync('public/assets/v/wheels.glb')).buffer);
  const formas = new Set<string>(), fotos = new Set<string>();
  expect(new Set(ESPORTIVOS.map(p => p.nome)).size).toBe(30);
  for (const { id, nome, hp, m, drv, gears } of ESPORTIVOS) {
    const ficha = MODEL[id];
    expect(SPEC[id]).toMatchObject({ name:nome, hp, m, drv, gears, seats:2 });
    expect(COR_PINCA[ficha.wheel!]).toBeDefined();
    for (const lod of [0,1,2]) expect(rodas.some(g => g.name === ficha.wheel && g.lod === lod)).toBe(true);
    expect(ficha.axles).toHaveLength(2);
    expect(ficha.seat).toHaveLength(3);
    expect(ficha.steer).toHaveLength(3);
    for (const luz of ['headL','headR','brakeL','brakeR','revL','revR']) expect(ficha.lamps[luz], id).toHaveLength(3);
    expect(Boolean(TETO[id]), id).toBe(id !== 'sp01' && id !== 'sp11');
    expect(HULL[id]).toHaveLength(2);
    for (const casco of HULL[id]) expect(casco.length >= 12 && casco.every(Number.isFinite)).toBe(true);

    const bytes = readFileSync('public/assets/v/' + id + '.glb');
    const foto = readFileSync('public/assets/classificados/' + id + '.webp');
    fotos.add(createHash('sha256').update(foto).digest('hex'));
    for (const mobile of [false, true]) {
      const glb = await parseGLB(Uint8Array.from(mobile ? leve('v', bytes) : bytes).buffer);
      const partes = glb.map(g => g.name + '.' + g.lod);
      expect(partes).toEqual(expect.arrayContaining(['volante.0', 'body.1', 'glass.1', 'body.2']));
      if (!mobile) {
        expect(partes).toEqual(expect.arrayContaining(['body.0', 'doorL.0', 'doorR.0', 'glass.0']));
        const body = glb.find(g => g.name === 'body' && g.lod === 0)!;
        const canais = new Set(body.pbr.filter((_, i) => i % 4 === 3 && body.pbr[i-1] === 50));
        expect([...canais].sort((a,b) => a-b), id).toEqual(Array.from({ length:46 }, (_, i) => i));
        // An LED can survive compression as a single triangle pointing
        // into the dashboard. Check visibility from the seat, not just IDs.
        const frente = new Set<number>(), { pos, pbr, idx } = body;
        for (let i = 0; i < idx.length; i += 3) {
          const a = idx[i], b = idx[i+1], c = idx[i+2];
          if (pbr[4*a+2] !== 50) continue;
          const area = (pos[3*b]-pos[3*a])*(pos[3*c+1]-pos[3*a+1])
                     - (pos[3*c]-pos[3*a])*(pos[3*b+1]-pos[3*a+1]);
          if (area < -1e-7) frente.add(pbr[4*a+3]);
        }
        expect([...canais].filter(k => !frente.has(k)), id).toEqual([]);
        formas.add(createHash('sha256').update(body.pos).digest('hex'));
      }
    }
  }
  expect(formas.size).toBe(30);
  expect(fotos.size).toBe(30);
});

it('as pinças ficam no cubo ao girar as rodas e acompanham o esterçamento e a suspensão', async () => {
  const id = 'sp02';
  const geo = new Map();
  for (const key of ['wheels', id]) {
    const b = readFileSync('public/assets/v/' + key + '.glb');
    for (const g of await parseGLB(Uint8Array.from(b).buffer)) {
      geo.set((key === 'wheels' ? 'w_' : id + '/') + g.name + '.' + g.lod, g);
    }
  }
  const fleet = new Fleet(geo, 1), a = new Look(fleet, id, 0xffcc00, 0, { hero:true });
  const update = (spin:number, steer = 0, y = .31) => {
    a.pose(new Matrix4(), { spin, steer, hubs:[y,y,y,y], bars:0, rotor:0 });
    return a.wheels.map(w => Array.from(fleet.body.mat.slice(w.pinca*16, w.pinca*16+16)));
  };
  expect(a.wheels).toHaveLength(4);
  const slots = a.wheels.map(w => w.pinca);
  expect(slots.every(i => i >= 0)).toBe(true);
  const parada = update(0);
  expect(update(1.4)).toEqual(parada);
  const curva = update(2, .3);
  expect(curva[0]).not.toEqual(parada[0]);
  expect(curva[2]).toEqual(parada[2]);
  expect(update(3, .3, .27)[1][13]).toBeCloseTo(.27);
  a.show(false);
  expect(slots.every(i => !fleet.body.vis[i])).toBe(true);
  a.free();
});

it('permite encontrar todos os esportivos na orla e os torna raros nas ruas de terra', () => {
  const ids = new Set(ESPORTIVOS.map(p => p.id));
  const amostra = (via:string) => {
    const carros = [];
    for (let i = 0; i < 30000; i++) {
      const id = model('orla', via, () => (i + .5) / 30000);
      if (ids.has(id)) carros.push(id);
    }
    return carros;
  };
  const orla = amostra('av');
  expect(new Set(orla)).toEqual(ids);
  expect(amostra('terra').length).toBeLessThan(orla.length / 10);
});

it('mede arrancada, frenagem de 100 km/h e perda de aderência no molhado com os pneus de cada projeto', async () => {
  const p = await Phys.flat();
  p.setRate(60);
  try {
    for (const { id, motor } of ESPORTIVOS) {
      const a = new Car(p, id, 0, .05, 0, 0);
      a.occupied = a.engineOn = a.playerDriving = a.fine = true;
      const medir = (wet:number) => {
        p.wet = wet;
        a.place(0, 0, 0, 0);
        a.box.reset();
        a.ctl.gas = a.ctl.rev = 0;
        for (let i = 0; i < 60; i++) p.one();
        a.ctl.gas = 1;
        const v = 100 / 3.6;
        let t = 0;
        while (t < 600 && a.speed < v) { p.one(); t++; }
        expect(t, id).toBeLessThan(600);
        expect(t, id).toBeGreaterThan(100);
        if (motor === 'eletrico') expect(a.box.gear).toBe(1);
        a.place(0, 0, 0, 0);
        a.b.b.setLinvel({ x:0, y:0, z:v }, true);
        a.b.read();
        for (const w of a.wheels) w.om = v / w.d.r;
        a.ctl.gas = 0;
        a.ctl.rev = 1;
        for (let i = 0; i < 360 && a.speed > .5; i++) p.one();
        expect(a.speed, id).toBeLessThanOrEqual(.5);
        return { t, metros:a.b.p.z };
      };
      const seco = medir(0), chuva = medir(1);
      expect(chuva.t, id).toBeGreaterThan(seco.t);
      expect(seco.metros, id).toBeGreaterThan(21);
      expect(chuva.metros, id).toBeGreaterThan(seco.metros + 3);
      a.remove();
    }
  } finally { p.ev.free(); p.w.free(); }
});

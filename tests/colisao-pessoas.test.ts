import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Legs } from '../src/actors/legs.ts';
import type { Person } from '../src/actors/person.ts';
import type { Game } from '../src/game/game.ts';
import { Par } from '../src/game/par.ts';
import { level, newGame, run } from './headless.ts';

let g: Game, x: number, y: number, z: number;
const extras: Person[] = [];
const rumo = Math.PI / 2;
beforeAll(async () => {
  g = await newGame({ toggleRun: false });
  g.traffic!.density = g.traffic!.parking = 0;
  if (g.peds) g.peds.density = 0;
  [x, y, z] = level(g);
  g.spawnPlayer('teo', x - 2, y + 0.05, z, rumo);
}, 90000);

beforeEach(() => {
  g.player.warp(x - 2, y + 0.05, z, rumo);
  g.cam.snap(rumo);
  run(g, 0.2);
});
afterEach(() => {
  g.input.clear();
  g.par?.remove();
  for (const p of extras.splice(0)) g.dismiss(p);
});

function figurante(dx = 0, dy = 0) {
  const p = g.person('p_shirt', x + dx, y + dy, z, -rumo);
  extras.push(p);
  return p;
}

// Closest approach along the relative motion. At 10 FPS two runners can
// exchange places without ever sharing a position at either sampled end.
function passo(a: Person, b: Person, dt: number) {
  const dx = a.p.x - b.p.x, dz = a.p.z - b.p.z;
  g.update(dt);
  const vx = a.p.x - b.p.x - dx, vz = a.p.z - b.p.z - dz;
  const t = Math.max(0, Math.min(1, -(dx * vx + dz * vz) / (vx * vx + vz * vz || 1)));
  return Math.hypot(dx + t * vx, dz + t * vz);
}

// Keep the keyboard heading steady independently of the follow camera. Inspect
// the entire approach, not just the last frame after two people have crossed.
function andar(p: Person, segundos: number, dt = 1/30, tecla = 'KeyW') {
  let menor = Infinity;
  g.input['press'](tecla);
  for (let t = 0; t < segundos; t += dt) {
    g.cam.yaw = rumo;
    menor = Math.min(menor, passo(g.player.me, p, dt));
  }
  g.input['lift'](tecla);
  return menor;
}

describe('Contato entre pessoas a pé', () => {
  for (const dt of [1/60, 0.1]) it('não atravessa um pedestre correndo a ' + 1/dt + ' FPS', () => {
    const p = figurante();
    g.input['press']('ShiftLeft');
    expect(andar(p, 0.75, dt)).toBeGreaterThan(0.45);
    expect(g.player.me.p.x).toBeGreaterThan(x - 1.1);
  });

  it('respeita o parceiro parado e deixa o jogador contorná-lo pelo lado', () => {
    const par = g.par = new Par(g, 'nando', x, y + 0.05, z, -rumo);
    par.stay = true;
    expect(andar(par.p, 1.5)).toBeGreaterThan(0.45);
    expect(andar(par.p, 0.9, 1/30, 'KeyD')).toBeGreaterThan(0.45);
    expect(Math.abs(g.player.me.p.z - z)).toBeGreaterThan(0.85);
    expect(andar(par.p, 1.2)).toBeGreaterThan(0.45);
    expect(g.player.me.p.x).toBeGreaterThan(x + 0.55);
  });

  for (const [velocidade, dt] of [[1.7, 1/30], [7, 0.1]]) it('mantém separados dois pedestres em sentidos opostos a ' + velocidade + ' m/s', () => {
    g.player.warp(x, y + 0.05, z + 3, rumo);
    const a = figurante(-1.6), b = figurante(1.6);
    a.yaw = rumo;
    const A = new Legs(g, a), B = new Legs(g, b);
    A.go(velocidade, 0); B.go(-velocidade, 0);
    const mover = (dt: number) => { A.step(dt); B.step(dt); };
    g.ticks.push(mover);
    let menor = Infinity;
    try {
      for (let t = 0; t < 4.2 / velocidade + 1; t += dt) menor = Math.min(menor, passo(a, b, dt));
    } finally { g.ticks.splice(g.ticks.indexOf(mover), 1); }
    expect(menor).toBeGreaterThan(0.45);
    expect(menor).toBeLessThan(1);
    expect(a.p.x).toBeGreaterThan(x + 0.3);
    expect(b.p.x).toBeLessThan(x - 0.3);
  });

  it('não empurra a pessoa sentada e mantém o corpo físico junto da imagem', () => {
    const p = figurante();
    p.an.loop = 'sentado'; p.andar = y;
    expect(andar(p, 1.6)).toBeGreaterThan(.55);
    expect(p.p.x).toBeCloseTo(x, 4);
    const w = g.player.walker;
    expect(w.p.x).toBeCloseTo(g.player.me.p.x, 3);
    expect(w.body.translation().x).toBeCloseTo(w.p.x, 3);
    expect(andar(p, .8, 1/30, 'KeyS')).toBeGreaterThan(.55);
    expect(g.player.me.p.x).toBeLessThan(x - 1.5);
  });

  it('separa pessoas criadas no mesmo ponto sem empurrá-las para dentro de paredes', () => {
    const a = figurante(), b = figurante();
    const wall = g.phys.bloco([[x, y + 1, z + .43, 1, 1, .08, 0]]);
    try {
      run(g, .3);
      expect(Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z)).toBeGreaterThan(.55);
      for (const p of [a,b]) {
        expect(p.p.z).toBeLessThan(z + .09);
        expect(g.player.walker.fits(p.p.x, p.p.y + .02, p.p.z)).toBe(true);
      }
    } finally { g.phys.w.removeCollider(wall, false); }
  });

  it('Nando também esbarra em Téo depois de trocar de protagonista', () => {
    const par = g.par = new Par(g, 'nando', x, y + .05, z, rumo);
    try {
      expect(par.swap()).toBe(true);
      expect(g.player.me.id).toBe('nando');
      par.beside(x + 1.7, y, z, -rumo); par.stay = true;
      expect(andar(par.p, 1.4)).toBeGreaterThan(.55);
      expect(g.player.me.p.x).toBeLessThan(par.p.p.x - .55);
    } finally { if (g.player.me.id === 'nando') par.swap(); }
  });

  for (const acima of [false, true]) it('não bloqueia quem está ' + (acima ? 'em outro andar' : 'oculto'), () => {
    const p = figurante(0, acima ? 3.2 : 0);
    if (!acima) p.show(false);
    andar(p, 1.9);
    expect(g.player.me.p.x).toBeGreaterThan(x + 0.7);
  });
});

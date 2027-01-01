import { readFileSync } from 'node:fs';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { Apoio } from '../src/actors/apoio.ts';
import { seatsOf } from '../src/actors/auto.ts';
import { readMoves } from '../src/actors/clips.ts';
import { NEUTRA } from '../src/actors/expressoes.ts';
import { Anim } from '../src/actors/motion.ts';
import { B, qRot, RigDef } from '../src/actors/rig.ts';
import { parseGLB } from '../src/gfx/glb.ts';
import { MODEL, TETO } from '../src/physics/specs.ts';
import type { Hit } from '../src/physics/world.ts';

const dt = 1 / 60;
const pessoas = new Map<string, RigDef>();
const dados = (arquivo: string) => Uint8Array.from(readFileSync('public/assets/' + arquivo)).buffer;
beforeAll(async () => {
  await readMoves(dados('mov.bin'));
  for (const id of ['teo', 'nando', 'p_suit', 'p_lady']) {
    const g = (await parseGLB(dados('p/' + id + '.glb'))).find(g => g.name === 'body' && !g.lod)!;
    pessoas.set(id, new RigDef(id, g));
  }
});

let seed = 739;
beforeEach(() => {
  seed = 739;
  vi.spyOn(Math, 'random').mockImplementation(() => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296));
});
afterEach(() => { vi.restoreAllMocks(); });
function pessoa(id: string) {
  const n = new Anim(pessoas.get(id)!);
  Object.assign(n, { idle: 'parado', idleT: 1, glT: 200, blinkT: 200, wob: .05 });
  return n;
}

for (const id of ['teo', 'nando']) {
  it(id + ' sustenta a cabeça na superfície com os pulsos submersos e chutes alternados', () => {
    const an = pessoa(id);
    an.body = 'nado';
    an.detalhe = true;
    const P = an.r.P;
    let min = 1, max = 0, maxKick = 0, minKick = 1, delta = 0;
    for (let i = 0; i < 420; i++) {
      const l = B.handL * 3, r = B.handR * 3, prev = [P[l], P[l + 1], P[l + 2]];
      an.update(dt, 0, 0, 0);
      if (i < 100) continue;
      // The floating controller sets the surface 1.42 m above the root.
      expect(P[B.head * 3 + 1]).toBeGreaterThan(1.50);
      for (const wrist of [l, r]) {
        expect(P[wrist + 1]).toBeGreaterThan(1.18);
        expect(P[wrist + 1]).toBeLessThan(1.40);
        expect(P[wrist + 2]).toBeGreaterThan(.21);
      }
      min = Math.min(min, P[l]);
      max = Math.max(max, P[l]);
      const kick = P[B.footL * 3 + 2] - P[B.footR * 3 + 2];
      minKick = Math.min(minKick, kick);
      maxKick = Math.max(maxKick, kick);
      delta = Math.max(delta, Math.hypot(P[l] - prev[0], P[l + 1] - prev[1], P[l + 2] - prev[2]));
    }
    expect(max - min).toBeGreaterThan(.20);
    expect(minKick).toBeLessThan(-.36);
    expect(maxKick).toBeGreaterThan(.36);
    expect(delta).toBeLessThan(.015);
  });

  it(id + ' converge os dois olhos no interlocutor durante a fala, mesmo de perto', () => {
    for (const alvo of [[.25, 1.65, 2], [-1, 1.88, 1.1], [.1, 1.6, .55]]) {
      seed = 739;
      const n = pessoa(id), r = n.r, frente: number[] = [];
      Object.assign(n, { look: alvo, loop: 'conversa', vez: 2 });
      let maior = 0, convergencia = 1;
      for (let j = 0; j < 180; j++) {
        n.update(dt, 0, 0, 0);
        if (j < 60) continue;
        let eixo = 0;
        for (const b of [B.eyeL, B.eyeR]) {
          qRot(frente, 0, r.W, b * 4, 0, 0, 1);
          const x = alvo[0] - r.P[b * 3], y = alvo[1] - r.P[b * 3 + 1], z = alvo[2] - r.P[b * 3 + 2];
          const cos = (x * frente[0] + y * frente[1] + z * frente[2]) / Math.hypot(x, y, z);
          maior = Math.max(maior, Math.acos(Math.min(1, cos)) * 180 / Math.PI);
          eixo += frente[0] * (b === B.eyeR ? 1 : -1);
        }
        convergencia = Math.min(eixo, convergencia);
      }
      expect(maior).toBeLessThan(alvo[2] < 1 ? 2 : 1);
      expect(convergencia).toBeGreaterThan(.01);
    }
  });

  it(id + ' usa os braços para explicar algo caminhando, sem sincronizar todos os dedos', () => {
    const altura: number[] = [];
    let diferenca = 0;
    for (const fala of [false, true]) {
      seed = 739;
      const n = pessoa(id), r = n.r;
      Object.assign(n, { look: [.25, 1.65, 2], loop: fala ? 'conversa' : '', vez: fala ? 2 : 0 });
      for (let j = 0; j < 180; j++) {
        n.talk = fala ? .5 + .5 * Math.sin(j * .18) : 0;
        n.update(dt, 0, 1.4, 0);
        const y = Math.max(r.P[B.handL * 3 + 1], r.P[B.handR * 3 + 1]);
        if (!fala) altura[j] = y;
        else if (j >= 60) diferenca += y - altura[j];
      }
      expect(Math.abs(r.q[B.idxL * 4 + 2] - r.q[B.fingL * 4 + 2])).toBeGreaterThan(.02);
    }
    expect(diferenca / 120).toBeGreaterThan(.10);
  });

  it(id + ' repousa o calcanhar ou o antepé na rampa, mesmo de lado', () => {
    for (const [dx, dz, yaw] of [[.19, .26, .5], [0, -.29, Math.PI / 2], [-.1, .39, -1.8]]) {
      const n = pessoa(id), r = n.r, d = r.d, origem = { x: 1, y: 4, z: 0 };
      const piso = (x: number, z: number) => 4 + dx * (x - 1) + dz * z;
      const ray = vi.fn((x: number, _: number, z: number) => ({ y: piso(x, z), nx: -dx, ny: 1, nz: -dz } as Hit));
      r.setRoot(1, 4, 0, yaw);
      n.piso = new Apoio({ ray }, origem, 2);
      n.piso.preparar(yaw, 1, true);
      let erro = 0;
      for (let j = 0; j < 116; j++) {
        n.update(dt, 0, 0, 0);
        if (j < 60) continue;
        for (const pe of [B.footL, B.footR]) {
          const folga = (z: number) => {
            const p = r.point(pe, 0, -d.ank, z * d.h, []);
            return p[1] - piso(p[0], p[2]);
          };
          erro = Math.max(erro, Math.abs(Math.min(folga(-.045), folga(.128))));
        }
      }
      expect(erro).toBeLessThan(.005);
      expect(ray).toHaveBeenCalledTimes(232);
    }
  });
}

it('reaproveita o plano para pedestres próximos, mas amostra de novo após um passo', () => {
  const ray = vi.fn(() => ({ y: 1, nx: 0, ny: 1, nz: 0 } as Hit));
  const p = new Apoio({ ray }, { x: 0, y: 1, z: 0 }, 2);
  p.preparar(.73, 1, false);
  for (let i = 0; i < 60; i++) p.medir(0, 0, 0, dt);
  const antes = ray.mock.calls.length;
  expect(antes).toBeLessThanOrEqual(10);
  p.medir(0, 0, .25, dt);
  expect(ray).toHaveBeenCalledTimes(antes + 1);
});

it('ouve com um sorriso contido e o desfaz sem mover a mandíbula como quem fala', () => {
  // Preserve the listener's own resting expression after the reaction.
  const repouso = pessoa('nando');
  repouso.loop = 'ouve'; repouso.vez = 1;
  for (let j = 0; j < 150; j++) repouso.update(dt, 0, 0, 0);
  seed = 739;
  const n = pessoa('nando');
  n.loop = 'ouve'; n.vez = 1;
  n.escuta = { ...NEUTRA, alegria: .8 };
  for (let j = 0; j < 60; j++) n.update(dt, 0, 0, 0);
  expect(n.expr[0]).toBeGreaterThan(.30);
  expect(n.expr[0]).toBeLessThan(.55);
  expect(n.r.q[B.jaw * 4]).toBeCloseTo(0, 4);
  n.escuta = null;
  for (let j = 0; j < 90; j++) n.update(dt, 0, 0, 0);
  expect(n.expr[0]).toBeCloseTo(repouso.expr[0], 2);
});

it('deixa a boca entreaberta após correr e respeita o fechamento de uma consoante', () => {
  const n = pessoa('teo');
  for (let i = 0; i < 180; i++) n.update(dt, 0, 6, 0);
  for (let i = 0; i < 15; i++) n.update(dt, 0, 0, 0);
  expect(n.r.q[B.jaw * 4]).toBeGreaterThan(.005);
  n.boca = { abertura: 0, largura: -.12, bico: 0, labio: 0 };
  n.update(dt, 0, 0, 0);
  expect(n.r.q[B.jaw * 4]).toBeCloseTo(0, 4);
});

it('ao telefone mantém o cotovelo abaixo do pulso e a mão junto da orelha nas trocas de pose', () => {
  for (const [id, d] of pessoas) {
    const n = pessoa(id), r = n.r;
    n.hold = 'ligar';
    Object.assign(n, { idle: 'parado_f', idleT: 1.8 });
    let folga = 1, erro = 0;
    for (let j = 0; j < 300; j++) {
      n.update(1 / 30, 0, 0, 0);
      if (j < 24) continue;
      const o = r.point(B.head, -.087 * d.h, .06 * d.h, .004), m = r.point(B.handR, -.545 * .08, -.839 * .08, 0);
      erro = Math.max(erro, Math.hypot(m[0] - o[0], m[1] - o[1], m[2] - o[2]));
      folga = Math.min(folga, r.P[B.handR * 3 + 1] - r.P[B.foreR * 3 + 1]);
    }
    expect(folga, id).toBeGreaterThan(.04);
    expect(erro, id).toBeLessThan(.09);
  }
});

function carona(id: string, carro: string) {
  const n = pessoa(id), m = MODEL[carro], banco = seatsOf(carro)[1];
  n.body = banco.body;
  n.ride = { seat: banco.p, teto: TETO[carro], encosto: m.encosto, floor: m.floor, turn: 0, lean: 0, tilt: 0 };
  for (let j = 0; j < 50; j++) n.update(dt, 0, 0, 0);
  return n;
}

it('o passageiro apoia os dois pulsos sobre as próprias coxas em cabines altas e baixas', () => {
  for (const id of pessoas.keys()) for (const carro of ['hum', 'br089', 'br102', 'sp02']) {
    const n = carona(id, carro), r = n.r, P = r.P;
    let menor = 1, maior = -1, avanco = -1;
    for (let j = 0; j < 36; j++) {
      n.ride.lean = Math.sin(j * .30);
      n.ride.tilt = Math.cos(j * .37);
      n.ride.turn = 1.1 * Math.sin(j * .49);
      n.update(dt, 0, 0, 0);
      for (const [coxa, mao] of [[B.thighL, B.handL], [B.thighR, B.handR]]) {
        const normal: number[] = [];
        qRot(normal, 0, r.W, coxa * 4, 0, 0, 1);
        const folga = normal.reduce((s, v, k) => s + v * (P[mao * 3 + k] - P[coxa * 3 + k]), 0) - r.d.coxa;
        menor = Math.min(menor, folga);
        maior = Math.max(maior, folga);
        avanco = Math.max(avanco, P[mao * 3 + 2] - P[(coxa + 1) * 3 + 2]);
      }
    }
    expect(menor, id + ' ' + carro).toBeGreaterThan(.008);
    expect(maior, id + ' ' + carro).toBeLessThan(.050);
    expect(avanco, id + ' ' + carro).toBeLessThan(-.075);
  }
});

it('quando o carona dá ênfase, só uma das mãos se levanta e depois volta ao apoio', () => {
  const n = carona('nando', 'hum'), P = n.r.P;
  const pulsos = [B.handL, B.handR].map(b => b * 3 + 1);
  const base = pulsos.map(k => P[k]);
  n.fala = 1;
  n.emocao = { ...NEUTRA, enfase: 1 };
  for (let j = 0; j < 12; j++) n.update(dt, 0, 0, 0);
  const delta = () => pulsos.map((k, i) => Math.abs(P[k] - base[i]));
  expect(Math.max(...delta())).toBeGreaterThan(.07);
  expect(Math.min(...delta())).toBeLessThan(.006);
  for (let j = 0; j < 30; j++) n.update(dt, 0, 0, 0);
  expect(Math.max(...delta())).toBeLessThan(.006);
});

it('o carona olha para quem dirige durante a conversa e o motorista acompanha a pista', () => {
  const n = carona('nando', 'hum'), m = MODEL.hum;
  const motorista = pessoa('teo');
  motorista.body = 'volante';
  motorista.ride = { seat: seatsOf('hum')[0].p, teto: TETO.hum, encosto: m.encosto, floor: m.floor,
    steer: m.steer, helm: m.helm, turn: 0, lean: 0, tilt: 0 };
  const eixo = (p: Anim) => {
    const f: number[] = [];
    qRot(f, 0, p.r.W, B.eyeL * 4, 0, 0, 1);
    return f;
  };
  motorista.fala = 1;
  n.companhia = [.78, .66, .06];
  for (let j = 0; j < 60; j++) {
    n.update(dt, 0, 0, 0);
    motorista.update(dt, 0, 0, 0);
  }
  expect(eixo(n)[0]).toBeGreaterThan(.90);
  expect(eixo(motorista)[2]).toBeGreaterThan(.98);
  n.companhia = null;
  for (let j = 0; j < 60; j++) n.update(dt, 0, 0, 0);
  expect(eixo(n)[2]).toBeGreaterThan(.94);
});

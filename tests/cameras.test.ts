// The eight cameras: each one shows what its name promises, changes with the same key and never shakes.
import { Vector3 } from 'three';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { seatsOf } from '../src/actors/auto.ts';
import { B } from '../src/actors/rig.ts';
import { VISTAS, type Vista } from '../src/core/settings.ts';
import type { Game } from '../src/game/game.ts';
import type { Bike } from '../src/physics/bike.ts';
import { MODEL } from '../src/physics/specs.ts';
import { assets, level, newGame, run } from './headless.ts';

let g: Game, X: [number, number, number], meu: Auto | null = null; const P = () => g.player, C = () => g.cam, I = () => g.input as unknown as { down: Set<string>; hit: Set<string>; device: string }, usa = (v: Vista, t = 2.5) => { g.set.camera = v; run(g, t); };
const senta = (id: string, yaw = 0): Auto => { P().leave(true); g.scrap(meu); meu = null; const a = (meu = g.auto(id, X[0], X[1] + 0.9, X[2], yaw)); run(g, 0.4); P().sitIn(a, 0); run(g, 0.3); return a; };
/** The camera in the frame of the vehicle: left, up, forward. */
const local = (a: Auto) => { const b = a.v.b, x = C().pos.x - a.p.x, y = C().pos.y - a.p.y, z = C().pos.z - a.p.z; return [x * b.l.x + y * b.l.y + z * b.l.z, x * b.u.x + y * b.u.y + z * b.u.z, x * b.f.x + y * b.f.y + z * b.f.z]; };
beforeEach(() => { if (g) I().down.clear(); });
beforeAll(async () => { g = await newGame(); X = level(g); g.spawnPlayer('teo', X[0], X[1] + 0.1, X[2], 0); I().device = 'teclado'; g.set.camera = 'livre'; /* a street of one's own: nobody drives into the picture */ g.traffic!.density = 0; g.traffic!.paused = true; run(g, 0.5); for (const a of [...g.autos]) if (a.role === 'transito') g.scrap(a); }, 60000);

it('a tecla da câmera passa pelas oito e volta para a livre', () => { const v: string[] = []; g.set.camera = 'livre'; for (let i = 0; i < VISTAS.length; i++) { g.input.tap('camera', true); run(g, 0.05); g.input.tap('camera', false); run(g, 0.05); v.push(g.set.camera); } expect(VISTAS.length).toBe(8); expect(v).toEqual(['olhos', 'volante', 'traseira', 'perto', 'longe', 'cima', 'mapa', 'livre']); });

it('com uma câmera fixa, insistir no mouse não gira nada, mas o jogo percebe', () => { P().leave(true); usa('longe', 0.6); const y0 = C().yaw; for (let i = 0; i < 30; i++) { g.input.dx = 120; run(g, 1 / 30); } expect(Math.abs(C().yaw - y0)).toBeLessThan(0.05); expect(C().teima).toBeGreaterThan(4); usa('livre', 0.1); expect(C().teima).toBe(0); const y1 = C().yaw; g.input.dx = 120; run(g, 1 / 30); expect(Math.abs(C().yaw - y1)).toBeCloseTo(0.264, 2); });

describe('volante', () => {
  for (const id of ['marujo', 'hum', 'vendaval', 'circular', 'apressado', 'duna', 'ferrao', 'arraia', 'andorinha', 'beijaflor']) it(`mostra a estrada, o painel e as mãos: ${id}`, () => {
    const a = senta(id), s = seatsOf(id)[0].p, m = MODEL[id]; usa('volante', 1.2); const [x, y, z] = local(a), b = a.v.b, d = C().dir; expect(Math.abs(x - s[0]), 'de lado').toBeLessThan(0.3); expect(y - s[1], 'altura dos olhos').toBeGreaterThan(0.35); expect(y - s[1], 'altura dos olhos').toBeLessThan(1.75); if (['marujo', 'hum', 'vendaval'].includes(id)) expect(y, 'abaixo do teto').toBeLessThan(m.H - 0.05); expect(z - s[2], 'na frente do encosto').toBeGreaterThan(-0.45); expect(d.x * b.f.x + d.y * b.f.y + d.z * b.f.z, 'olha para a frente').toBeGreaterThan(id === 'ferrao' ? 0.86 : 0.9); expect(d.x * b.u.x + d.y * b.u.y + d.z * b.u.z, 'um pouco para baixo').toBeLessThan(-0.05); expect(C().dentro).toBe(true);
  });
  for (const id of ['marujo', 'pipoca', 'hum', 'vendaval', 'circular', 'apressado', 'duna', 'arraia']) it(`as mãos seguram o volante em dez para as duas, com o dorso à vista: ${id}`, () => {
    const a = senta(id), m = MODEL[id], b = a.v.b, r = P().me.an.r, t = m.helm?.[1] ?? 0.454, R = m.helm?.[0] ?? 0.175, n = [0, -Math.sin(t), Math.cos(t)], alto = [0, Math.cos(t), Math.sin(t)]; usa('volante', 1.8); const puxa = P().me.an.puxa, c = (m.steer ?? m.wheelpos ?? seatsOf(id)[0].wheel!).map((v, k) => v - n[k] * puxa); /* the column comes out to the driver, and the wheel that is drawn with it */ expect((a as unknown as { pose: { puxa: number } }).pose.puxa).toBeCloseTo(puxa, 2);
    const V = (p: number[]) => { const x = p[0] - a.p.x, y = p[1] - a.p.y, z = p[2] - a.p.z; return [x * b.l.x + y * b.l.y + z * b.l.z, x * b.u.x + y * b.u.y + z * b.u.z, x * b.f.x + y * b.f.y + z * b.f.z]; }, dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], sub = (u: number[], v: number[]) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], cruz = (u: number[], v: number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], olho = local(a);
    for (const [i, lado] of [[0, 'esquerda'], [1, 'direita']] as const) { const h = i ? B.handR : B.handL, s = i ? -1 : 1, q = (x: number, y: number, z: number) => V([...r.point(h, x, y, z, [0, 0, 0])]), w = q(0, 0, 0), dedos = sub(q(s * 0.545, -0.839, 0), w), polegar = sub(q(0, 0, 1), w), dorso = i ? cruz(dedos, polegar) : cruz(polegar, dedos), palma = sub(q(s * 0.545 * 0.085, -0.839 * 0.085, 0), c), prof = dot(palma, n), raio = Math.hypot(palma[0], dot(palma, alto)), olhar = sub(olho, w), l = Math.hypot(...olhar);
      expect(Math.hypot(raio - R, prof), `${lado}: palma no aro`).toBeLessThan(0.045); expect(dot(palma, alto) / R, `${lado}: acima do meio`).toBeGreaterThan(0.25); expect(palma[0] * s, `${lado}: do seu lado`).toBeGreaterThan(0.4 * R); expect(dot(dorso, olhar) / l, `${lado}: dorso para o motorista`).toBeGreaterThan(0.2); expect(dot(polegar, alto), `${lado}: polegar para cima`).toBeGreaterThan(0.15); expect(dot(dedos, n), `${lado}: dedos por trás do aro`).toBeGreaterThan(0.2); }
  });
  it('todo volante olha para o motorista: o miolo de um lado, a coluna do outro', async () => {
    const A = await assets(), L = Object.entries(MODEL).filter(([, m]) => (m.parts as string[]).includes('volante')); expect(L.length).toBeGreaterThan(12); for (const [id, m] of L) { const p = A.cars.get(`${id}/volante.0`)!.pos, t = m.helm?.[1] ?? 0.454; let ida = 0, volta = 0; for (let i = 0; i < p.length; i += 3) { const d = -p[i + 1] * Math.sin(t) + p[i + 2] * Math.cos(t); ida = Math.max(ida, d); volta = Math.max(volta, -d); } expect(ida, id + ': coluna para a frente').toBeGreaterThan(0.12); expect(volta, id + ': nada espeta o motorista').toBeLessThan(0.04); }
  });
  it('o volante gira com as mãos, e o olhar volta para a estrada sozinho', () => {
    const a = senta('marujo'); usa('volante', 0.8); const q = a.look.parts.find((p) => p.role === 'volante')!; expect(q).toBeTruthy(); const M = () => [...q.b.mat.slice(q.i * 16, q.i * 16 + 3)], r0 = M(); I().down.add('KeyW'); run(g, 1.6); I().down.add('KeyA'); run(g, 0.7); const r1 = M(), dot = r0[0] * r1[0] + r0[1] * r1[1] + r0[2] * r1[2]; expect(Math.abs(a.steer)).toBeGreaterThan(0.25); expect((a as unknown as { pose: { volante: number } }).pose.volante * a.steer).toBeGreaterThan(0); expect(dot).toBeLessThan(0.995); I().down.clear(); run(g, 1); const cam = C() as unknown as { vy: number }; cam.vy = 1.4; C().idle = 0; run(g, 0.4); expect(Math.abs(cam.vy)).toBeGreaterThan(1); run(g, 3.2); expect(Math.abs(cam.vy)).toBeLessThan(0.05);
  });
  it('a pé, vira a câmera livre', () => { P().leave(true); run(g, 0.5); usa('volante', 0.6); expect(C().volante).toBe(false); expect(C().fixa).toBeNull(); expect(Math.hypot(C().pos.x - P().x, C().pos.z - P().z)).toBeGreaterThan(1.2); });
});

it('um pouco atrás: colada na traseira, mais perto que as outras', () => {
  for (const id of ['marujo', 'ferrao', 'apressado']) { const a = senta(id); I().down.add('KeyW'); usa('traseira', 2.5); const [x, , z] = local(a), vao = -z - MODEL[id].L / 2; expect(Math.abs(x), id).toBeLessThan(0.7); expect(vao, id).toBeGreaterThan(1); expect(vao, id).toBeLessThan(id === 'apressado' ? 7 : 3.6); const d = C().pos.distanceTo(a.p as never); usa('perto', 2); I().down.clear(); if (id !== 'apressado') expect(C().pos.distanceTo(a.p as never), id).toBeGreaterThan(d); /* behind a lorry it has to climb over the roof */ run(g, 1.2); }
});

/** Goes to the start of a long, straight and level street with nothing standing on it, and says which way it runs. */
const reta = (): number => { const L = g.net.lanes.map((l, i) => ({ i, l })).filter(({ l }) => l.edge >= 0 && !g.net.edges[l.edge].bridge && l.len > 85).find(({ i, l }) => { const A = g.net.laneAt(i, 8), B = g.net.laneAt(i, l.len - 8); return A[3] * B[3] + A[4] * B[4] > 0.998 && Math.abs(A[1] - B[1]) < 3; })!; expect(L).toBeTruthy(); const o = g.net.laneAt(L.i, 8); X = [o[0], o[1], o[2]]; return Math.atan2(o[3], o[4]); };

it('mapa: lá do alto, reto para baixo e com o norte em cima, a pé e de carro', () => {
  const alto = () => C().pos.y - P().y, reto = () => { expect(C().dir.y).toBeLessThan(-0.99); expect(Math.cos(C().yaw)).toBeLessThan(-0.99); expect(Math.hypot(C().pos.x - P().x, C().pos.z - P().z)).toBeLessThan(alto() * 0.12); }; P().leave(true); run(g, 0.5); usa('mapa', 4); expect(alto()).toBeGreaterThan(50); reto(); const X0 = X, yaw = reta(), a = senta('marujo', yaw); usa('mapa', 4); expect(alto()).toBeGreaterThan(75); reto(); const antes = alto(); I().down.add('KeyW'); run(g, 4); expect(a.v.speedAbs).toBeGreaterThan(6); expect(alto()).toBeGreaterThan(antes + 8); I().down.clear(); run(g, 1); X = X0;
});

// Project onto the road tangent. Under throttle the front wheel lifts and
// projecting ahead in the frame of the bike would test a point in the sky.
const pistaMoto = (a: Auto, d: number) => {
  const roda = (a.v as Bike).wheels[1];
  return new Vector3().copy(roda.p).addScaledVector(roda.t, d - roda.d.z).project(C().c);
};

it('a pista três metros e meio à frente aparece acima da piloto e do garupa, sem cortar a roda traseira', () => {
  const X0 = X, yaw = reta();
  g.set.camera = 'livre';
  const a = senta('ferrao', yaw), nando = g.person('nando', ...X);
  a.board(nando, 1);
  const confere = (v: Vista) => {
    const pista = pistaMoto(a, 3.5);
    expect(Math.abs(pista.x), v).toBeLessThan(0.1);
    expect(Math.abs(pista.y), v).toBeLessThan(0.5);
    expect(pistaMoto(a, 100).y, 'horizonte ' + v).toBeLessThan(0.9);
    for (const p of [P().me, nando]) {
      const h = p.headPos();
      const topo = new Vector3(h.x, h.y + 0.14, h.z).project(C().c);
      expect(topo.y, v + ' ' + p.id).toBeLessThan(pista.y - 0.02);
    }
    expect(pistaMoto(a, MODEL.ferrao.wheels![1][2]).y, v).toBeGreaterThan(-1);
  };
  for (const v of ['livre', 'traseira', 'perto', 'longe'] as const) {
    usa(v, 1.5);
    confere(v);
  }
  I().down.add('KeyW');
  usa('livre', 2);
  expect(a.v.speed).toBeGreaterThan(6);
  confere('livre');
  I().down.clear();
  X = X0;
});

it('na moto, a tecla de câmera mostra o guidão e depois a pista livre, mesmo com garupa', () => {
  const X0 = X, yaw = reta();
  g.set.camera = 'livre';
  const a = senta('ferrao', yaw);
  a.board(g.person('nando', ...X), 1);
  const troca = () => {
    g.input.tap('camera', true);
    run(g, .05);
    g.input.tap('camera', false);
    run(g, .45);
  };
  I().down.add('KeyW');
  run(g, 1);
  const rumo = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const avanco = () => C().pos.clone().sub(a.p).dot(rumo);
  for (const v of ['olhos', 'volante'] as const) {
    troca();
    expect(g.set.camera).toBe(v);
    expect(a.v.speed).toBeGreaterThan(5);
    expect(avanco()).toBeGreaterThan(v === 'olhos' ? 0 : .45);
    for (const p of a.who) {
      const h = p!.headPos();
      expect(new Vector3(h.x, h.y, h.z).sub(C().pos).dot(C().dir)).toBeLessThan(0);
    }
    // The chassis can tilt back under power. Compare against the street.
    expect(C().dir.dot(rumo)).toBeGreaterThan(.95);
    for (const d of [2, 60]) {
      const pista = pistaMoto(a, d);
      expect(Math.abs(pista.y), v).toBeLessThan(1);
    }
  }
  I().down.clear();
  I().down.add('KeyB');
  run(g, .1);
  expect(avanco()).toBeLessThan(-.85);
  expect(C().dir.dot(rumo)).toBeLessThan(-.95);
  I().down.clear();
  X = X0;
});

it('ao frear sem garupa a cabeça não atravessa a câmera do guidão', () => {
  const X0 = X, yaw = reta();
  g.set.camera = 'olhos';
  const a = senta('ferrao', yaw);
  I().down.add('KeyW');
  run(g, 1.3);
  const velocidade = a.v.speed;
  I().down.clear();
  I().down.add('KeyS');
  for (let i = 0; i < 36; i++) {
    run(g, 1 / 60);
    const h = P().me.headPos();
    const distancia = new Vector3(h.x, h.y, h.z).sub(C().pos).dot(C().dir);
    expect(distancia).toBeLessThan(C().c.near);
  }
  expect(velocidade - a.v.speed).toBeGreaterThan(3);
  I().down.clear();
  X = X0;
});

it('a câmera livre recupera a pista ao sair do mapa e respeita o mouse com o ajuste automático desligado', () => {
  const { fov, autoCam } = g.set;
  g.set.autoCam = false;
  g.set.fov = 50;
  const a = senta('ferrao', .8);
  usa('mapa', 2);
  usa('livre', 1);
  expect(C().dir.dot(a.v.b.f)).toBeGreaterThan(.85);
  expect(C().pitch).toBeLessThan(-.35);
  expect(new Vector3(0, 0, MODEL.ferrao.wheels![1][2]).applyMatrix4(a.M).project(C().c).y).toBeGreaterThan(-1);
  const yaw = C().yaw;
  g.input.dx = 120;
  run(g, 1);
  expect(Math.abs(C().yaw - yaw)).toBeCloseTo(.264, 2);
  g.set.autoCam = autoCam;
  g.set.fov = fov;
});

it('o botão de distância muda a composição sem perder a órbita nem a preferência a pé', () => {
  const X0 = X, yaw = reta(), camera = C(), c = camera.c;
  const aspecto = c.aspect;
  const anterior = { camera: g.set.camera, fov: g.set.fov, cameraPe: g.set.cameraPe, cameraVeiculo: g.set.cameraVeiculo };
  const troca = () => {
    g.input.tap('enquadrar', true); g.input.tap('enquadrar', false);
    run(g, .85);
    expect(g.set.camera).toBe('livre');
    expect(camera.fixa).toBeNull();
  };
  try {
    P().leave(true); g.scrap(meu); meu = null;
    Object.assign(g.set, { camera: 'livre', cameraPe: 2, cameraVeiculo: 2, fov: 62 });
    c.aspect = 16 / 9; c.updateProjectionMatrix();
    P().warp(X[0], X[1] + .15, X[2], yaw);
    camera.snap(yaw); run(g, 1);
    const altura = () => {
      const p = P().me.p, h = P().me.headPos();
      return (new Vector3(h.x, h.y + .12, h.z).project(c).y - new Vector3().copy(p).project(c).y) / 2;
    };
    const media = altura();
    troca();
    expect(g.set.cameraPe).toBe(3);
    expect(c.fov).toBeCloseTo(60, 0);
    expect(altura()).toBeLessThan(media - .07);
    troca();
    expect(g.set.cameraPe).toBe(1);
    expect(c.fov).toBeCloseTo(50, 0);
    expect(altura()).toBeGreaterThan(media + .18);
    const a = senta('marujo', yaw); camera.snap(yaw); run(g, 1.2);
    const abertura = () => {
      const m = a.v.model, canto = (x: number) => new Vector3(x, .35, -m.L / 2).applyMatrix4(a.M).project(c);
      return Math.abs(canto(-m.W / 2).x - canto(m.W / 2).x) / 2;
    };
    const largura = abertura();
    troca(); expect(abertura()).toBeLessThan(largura - .02);
    troca(); expect(abertura()).toBeGreaterThan(largura + .02);
    troca(); expect(abertura()).toBeCloseTo(largura, 1);
    expect(g.set.cameraVeiculo).toBe(2);
    expect(g.set.cameraPe).toBe(1);
    P().leave(true); run(g, 1);
    expect(c.fov).toBeCloseTo(50, 0);
  } finally {
    Object.assign(g.set, anterior);
    c.aspect = aspecto; c.updateProjectionMatrix();
    X = X0;
  }
});

it('nenhuma treme com o carro andando', () => {
  const X0 = X, yaw = reta();
  for (const v of ['volante', 'traseira', 'perto', 'longe', 'cima', 'mapa'] as Vista[]) { const a = senta('marujo', yaw); I().down.add('KeyW'); usa(v, 2.2); let u: number[] | null = null, w: number[] | null = null, pior = 0; for (let i = 0; i < 90; i++) { run(g, 1 / 60); const q = v === 'mapa' || v === 'cima' ? [C().pos.x - a.p.x, C().pos.y - a.p.y, C().pos.z - a.p.z] : local(a); if (u && w) pior = Math.max(pior, Math.hypot(...q.map((k, j) => k - 2 * u![j] + w![j]))); w = u; u = q; } I().down.clear(); expect(pior, v).toBeLessThan(v === 'mapa' || v === 'cima' ? 0.12 : 0.05); } X = X0;
});

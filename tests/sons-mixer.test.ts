import { afterEach, expect, it, vi } from 'vitest';
import type { Auto } from '../src/actors/auto.ts';
import { Audio } from '../src/core/audio.ts';
import type { Game } from '../src/game/game.ts';
import { Boat } from '../src/physics/boat.ts';
import { Car } from '../src/physics/car.ts';
import { Phys } from '../src/physics/world.ts';

// Mesmos limites do celular sem depender de uma tela ou de um dispositivo de áudio.
vi.mock('../src/core/aparelho.ts', () => ({ APARELHO: { movel: false, fraco: true } }));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

// Os testes de síntese medem as amostras. Aqui acompanhamos os destinos dos
// parâmetros e o ciclo de vida dos nós criados pelo mixer real.
class Param {
  value = 0;
  cancelScheduledValues() {}
  setValueAtTime(v: number) {
    if (!Number.isFinite(v)) throw new Error('AudioParam inválido');
    this.value = v;
  }
  setTargetAtTime(v: number) { this.setValueAtTime(v); }
}
class No {
  ligado = false;
  connect() { this.ligado = true; }
  disconnect() { this.ligado = false; }
}
class Fonte extends No {
  playbackRate = new Param();
  tocando = false;
  start() { this.tocando = true; }
  stop() { this.tocando = false; }
}
class Contexto {
  state = 'running';
  currentTime = 0;
  destination = new No();
  fontes: Fonte[] = [];
  createGain() { return Object.assign(new No(), { gain: new Param() }); }
  createBiquadFilter() { return Object.assign(new No(), { frequency: new Param(), Q: new Param() }); }
  createStereoPanner() { return Object.assign(new No(), { pan: new Param() }); }
  createConvolver() { return new No(); }
  createDynamicsCompressor() {
    return Object.assign(new No(), { threshold: new Param(), knee: new Param(), ratio: new Param(), attack: new Param(), release: new Param() });
  }
  createBufferSource() { const s = new Fonte(); this.fontes.push(s); return s; }
}

async function cena(id = 'br007') {
  const P = await Phys.flat(), v = new Car(P, id, 0, .04, 0, 0);
  v.engineOn = v.occupied = true;
  const auto = { v, n: 1, dist: 4, id, kind: 'carro', role: 'jogador', doors: [0, 0], horn: 0 } as unknown as Auto;
  const ray = vi.fn((_x: number, _y: number, _z: number, _dx: number, _dy: number) => false);
  const g = {
    time: 0, paused: false, siren: 0, set: { master: 1, sfx: .6, music: 0, voice: .8 },
    cam: { pos: { x: 0, y: 1.5, z: -4 }, dir: { x: 0, z: 1 }, dentro: false, under: 0 },
    player: { me: { dead: false, an: { crouch: 0 } }, auto: auto as Auto | null, walker: { mode: 'chao', depth: 0 } },
    autos: [auto], env: { time: 12, rain: 0, wet: 0, night: 0, ar: P.ar },
    phys: { ray, wind: P.wind }, ter: { y: () => 0, shore: () => 200, kindAt: () => 0 },
    lay: { spots: {}, blockAt: () => null, roadDist: () => 90 },
    predios: { som: { motor: 0, musica: 0, dentro: 0 } }, apagao: {},
  };
  const a = new Audio(g as unknown as Game);
  const banco = [{ duration: 1 }, { duration: 1 }, { duration: 1 }] as AudioBuffer[];
  vi.spyOn(a, 'get').mockReturnValue(banco);
  vi.spyOn(a, 'need').mockImplementation(() => {});
  const efeitos = vi.spyOn(a, 'at');
  vi.stubGlobal('window', { AudioContext: Contexto });
  a.unlock();
  const ctx = a.ctx as unknown as Contexto;
  const frame = (n = 1) => {
    for (let i = 0; i < n; i++) {
      ctx.currentTime += 1 / 30;
      g.time += 1 / 30;
      a.update(1 / 30);
    }
  };
  return { a, g, ctx, frame, P, v, auto, efeitos };
}

it('acompanha a aceleração, a troca e a retenção de um carro simulado pelo Rapier', async () => {
  const { a, g, frame, P, v, auto, efeitos } = await cena();
  v.ctl.gas = 1;
  for (let i = 0; i < 180; i++) {
    for (let j = 0; j < 4; j++) P.one();
    g.cam.pos.z = v.b.p.z - 4;
    frame();
  }
  const motor = a['motors'].get(auto)!;
  expect(v.box.gear).toBeGreaterThan(1);
  expect(efeitos.mock.calls.some(([n]) => n === 'engate')).toBe(true);
  expect(motor.l.get('admissao')?.g.gain.value).toBeGreaterThan(.02);
  expect(motor.l.get('rolagem')?.g.gain.value).toBeGreaterThan(.04);
  expect(motor.l.get('compressor')?.g.gain.value).toBeGreaterThan(.002);
  v.ctl.gas = 0;
  P.wet = 1;
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 4; j++) P.one();
    g.cam.pos.z = v.b.p.z - 4;
    frame();
  }
  expect(motor.l.get('admissao')?.g.gain.value).toBe(0);
  expect(motor.l.get('retencao')?.g.gain.value).toBeGreaterThan(.01);
  expect(motor.l.get('spray_pneu')?.g.gain.value).toBeGreaterThan(.02);
  expect(motor.l.get('ar')).toBeDefined();
});

it('muda a perspectiva com a porta, abrigo, imersão e pausa e encerra as fontes da cidade', async () => {
  const { a, g, ctx, frame, auto } = await cena();
  g.env.rain = 1;
  g.cam.dentro = true;
  frame();
  const porta = a['outside'].frequency, teto = a['amb'].get('chuva_teto')!.g.gain;
  expect(porta.value).toBeLessThan(3000);
  expect(teto.value).toBeGreaterThan(.2);
  auto.doors[0] = 1;
  frame();
  expect(porta.value).toBeGreaterThan(9000);
  g.phys.ray.mockReturnValue(true);
  frame(15);
  expect(teto.value).toBe(0);
  g.cam.under = 1;
  frame();
  expect(porta.value).toBeLessThan(500);
  expect(a['amb'].get('submerso')!.g.gain.value).toBeGreaterThan(.1);
  g.paused = true;
  a.idle();
  expect(a.world!.gain.value + a['inside'].gain.value).toBe(0);
  g.paused = false;
  frame();
  expect(a['inside'].gain.value).toBe(1);
  g.set.master = g.set.sfx = 0;
  a.levels();
  expect(a['master'].gain.value + a['sfx'].gain.value).toBe(0);
  expect(ctx.fontes.some(s => s.tocando)).toBe(true);
  a.sairDaCidade();
  expect(a['amb'].size + a['motors'].size).toBe(0);
  expect(ctx.fontes.some(s => s.tocando)).toBe(false);
});

it('abre o filtro e troca os sons de chuva gradualmente ao sair da câmera interna', async () => {
  const { a, g, frame } = await cena();
  g.env.rain = 1;
  g.cam.dentro = true;
  frame();
  const filtro = () => a['outside'].frequency.value;
  const chuva = () => a['amb'].get('chuva')!.g.gain.value;
  const teto = () => a['amb'].get('chuva_teto')!.g.gain.value;
  expect(filtro()).toBeCloseTo(2320);
  g.cam.dentro = false;
  frame();
  expect(filtro()).toBeGreaterThan(2320);
  expect(filtro()).toBeLessThan(5400);
  expect(chuva()).toBeGreaterThan(.12);
  expect(chuva()).toBeLessThan(.23);
  expect(teto()).toBeGreaterThan(.22);
  frame(24);
  expect(filtro()).toBeGreaterThan(17800);
  expect(chuva()).toBeCloseTo(.34);
  expect(teto()).toBeCloseTo(.1);
  g.cam.dentro = true;
  frame();
  expect(filtro()).toBeGreaterThan(7300);
  frame(24);
  expect(filtro()).toBeLessThan(2350);
});

it.each(['sp01', 'sp11'])('mantém a chuva ao ar livre no conversível %s', async id => {
  const { a, g, frame } = await cena(id);
  g.env.rain = 1;
  g.cam.dentro = true;
  frame(10);
  expect(a['outside'].frequency.value).toBe(18000);
  expect(a['amb'].get('chuva')!.g.gain.value).toBeCloseTo(.34);
  expect(a['amb'].has('chuva_teto')).toBe(false);
});

it('segue o arco da palheta, termina a volta ao parar a chuva e libera a fonte', async () => {
  const { a, g, auto, frame } = await cena();
  g.cam.dentro = true;
  g.env.rain = .8;
  const pose: { wipe?: number } = { wipe: .125 };
  Object.defineProperty(auto, 'fasePalheta', { get: () => pose.wipe });
  frame();
  const l = a['motors'].get(auto)!.l.get('palheta')!;
  const partida = l.g.gain.value;
  expect(partida).toBeGreaterThan(0);
  expect(l.p.pan.value).toBeGreaterThan(0);
  pose.wipe = .25;
  frame();
  expect(l.g.gain.value).toBeGreaterThan(partida);
  pose.wipe = .5;
  frame();
  expect(l.g.gain.value).toBe(0);
  g.env.rain = 0;
  pose.wipe = .625;
  frame();
  expect(l.p.pan.value).toBeLessThan(0);
  expect(l.g.gain.value).toBeGreaterThan(0);
  pose.wipe = undefined;
  frame(60);
  expect(l.g.gain.value).toBe(0);
  expect(l.src).toBeNull();
});

it('preserva o carro do jogador, limita vozes e raios e libera a rodagem distante', async () => {
  const { a, g, v, auto, frame } = await cena();
  for (const w of v.wheels) { w.touch = true; w.fz = w.d.load * 9.81; }
  v.b.v.z = 29;
  v.rpm = 3200;
  auto.dist = 150;
  for (let n = 2; n < 15; n++) g.autos.push({ ...auto, n, dist: n, role: 'transito' } as Auto);
  frame(30);
  expect(a['motors'].size).toBe(4);
  expect(a['motors'].has(auto)).toBe(true);
  expect(g.phys.ray.mock.calls.length).toBeLessThanOrEqual(14);
  const outro = a['motors'].get(g.autos[1])!;
  const roda = outro.l.get('rolagem')!;
  expect(roda.g.gain.value).toBeGreaterThan(0);
  g.phys.ray.mockImplementation((_x, _y, _z, _dx, dy) => dy < .99);
  frame(30);
  expect(outro['bus'].gain.value).toBeLessThan(.5);
  expect(a['motors'].get(auto)!['bus'].gain.value).toBe(1);
  v.b.p.z = 54;
  frame(65);
  expect(roda.g.gain.value).toBe(0);
  expect(roda.src).toBeNull();
  g.autos.length = 1;
  frame(16);
  expect(a['motors'].size).toBe(1);
});

it('não cria lenta nem som de combustão no elétrico e destaca regeneração', async () => {
  const { a, v, frame, auto } = await cena('br111');
  frame(4);
  const motor = a['motors'].get(auto)!;
  const nivel = () => motor.e.reduce((s, voz) => s + voz.g.gain.value, 0);
  expect(nivel()).toBe(0);
  v.rpm = v.spec.red * .55;
  frame();
  const solto = nivel();
  expect(solto).toBeGreaterThan(0);
  v.regenerating = true;
  frame();
  expect(nivel()).toBeGreaterThan(solto);
  expect(motor.l.has('admissao') || motor.l.has('retencao')).toBe(false);
});

it('silencia a esteira sem contato e evita repetir o impacto da lancha na mesma onda', async () => {
  const { a, g, P, auto, frame, efeitos } = await cena();
  const v = new Boat(P, 'arraia', 0, 0, 0, 0);
  const barco = { ...auto, v, id: 'arraia', kind: 'barco' } as unknown as Auto;
  g.autos[0] = g.player.auto = barco;
  v.b.v.z = 13;
  v.b.v.y = -3;
  frame();
  const motor = a['motors'].get(barco)!;
  expect(motor.l.has('agua')).toBe(false);
  v.wetHull = .32; v.wake = 1;
  frame(2);
  expect(motor.l.get('agua')!.g.gain.value).toBeGreaterThan(.16);
  v.wetHull = v.wake = 0;
  frame();
  expect(motor.l.get('agua')!.g.gain.value).toBe(0);
  v.wetHull = .3; v.wake = .8;
  frame(2);
  expect(efeitos.mock.calls.filter(([n]) => n === 'mergulho')).toHaveLength(1);
});

it('não molha o piso interno e altera o contato conforme a altura da água nos pés', async () => {
  const { a, g } = await cena();
  g.player.auto = null;
  g.env.wet = a.abafa = 1;
  const passo = (piso: string) => a.step(piso, 0, 0, 0, 2, a.g.player.me);
  passo('calcada');
  expect(a['live']).toHaveLength(1);
  a.abafa = 0;
  passo('madeira');
  expect(a['live']).toHaveLength(3);
  g.player.walker.depth = .05;
  passo('agua');
  const raso = a['live'].at(-1)!;
  g.player.walker.depth = .88;
  passo('agua');
  const fundo = a['live'].at(-1)!;
  expect(fundo.k).toBeGreaterThan(raso.k);
  expect(fundo.s.playbackRate.value).toBeLessThan(raso.s.playbackRate.value);
});

it('distingue o sopro de uma passagem de um carro que acompanha a câmera', async () => {
  const { a, g, v, auto, frame } = await cena();
  g.player.auto = null;
  v.rpm = 3400;
  v.b.p.x = 4;
  v.b.v.z = a.ear.vz = 28;
  g.cam.pos.z = v.b.p.z = 28 / 30;
  frame();
  const motor = a['motors'].get(auto)!;
  expect(motor.l.has('ar')).toBe(false);
  a.ear.vz = 0;
  frame();
  const ar = motor.l.get('ar')!;
  expect(ar.g.gain.value).toBeGreaterThan(.04);
  expect(ar.p.pan.value).toBeLessThan(-.5);
  const src = ar.src, pan = vi.spyOn(ar.p.pan, 'setTargetAtTime');
  v.b.v.z = 0;
  frame(16);
  expect(ar.g.gain.value).toBe(0);
  v.b.v.z = 25;
  v.b.p.x = -4;
  frame();
  expect(ar.src).toBe(src);
  expect(ar.p.pan.value).toBeGreaterThan(.5);
  expect(pan).not.toHaveBeenCalled();
});

it('limita o cache de motores sem expulsar as faixas do jogador ao cruzar o trânsito', async () => {
  const { a, auto, frame } = await cena();
  frame();
  const banco = a['bank'], chave = 'motor:m_' + auto.id;
  const faixas = [{}, {}, {}] as AudioBuffer[];
  a['give'](chave, faixas);
  a['give']('loop:chuva', []);
  for (let i = 10; i < 34; i++) a['give']('motor:m_' + (i % 2 === 0 ? 'br0' : 'sp0') + i, []);
  expect([...banco.keys()].filter(k => k.startsWith('motor:'))).toHaveLength(9);
  expect(banco.get(chave)).toBe(faixas);
  expect(banco.has('loop:chuva')).toBe(true);
  expect(banco.has('motor:m_br010')).toBe(false);
});

import { expect, it } from 'vitest';
import { Car } from '../src/physics/car.ts';
import { Phys } from '../src/physics/world.ts';

/** Same road and wheel speeds for the player and the traffic controller. */
async function freia(jogador: boolean, pedal: number, { hz = 120, id = 'marujo', mao = false, kmh = 60, curva = 0, chuva = 0 } = {}) {
  const P = await Phys.flat(), v = kmh / 3.6;
  P.setRate(hz);
  P.wet = chuva;
  const carro = new Car(P, id, 0, 0, 0, 0);
  carro.occupied = carro.engineOn = carro.fine = true;
  carro.playerDriving = jogador;
  P.one(); // Initialise the rigid body's inertia before applying the brakes.
  carro.place(0, 0, 0, 0);
  carro.b.b.setLinvel({ x: 0, y: 0, z: v }, true);
  for (const roda of carro.wheels) roda.om = v / roda.d.r;
  carro.b.read();
  carro.box.gear = 3;
  carro.ctl.rev = pedal;
  carro.ctl.hand = mao;
  carro.ctl.steer = curva;
  let resposta = 0, travou = false, vertical = 1;
  for (let i = 1; i <= hz * 6 && carro.speed > 0.5; i++) {
    P.one();
    if (i === hz / 10) resposta = v - carro.speed;
    if (carro.speed > 5 && carro.wheels.some(w => w.om === 0)) travou = true;
    vertical = Math.min(vertical, carro.b.u.y);
  }
  const distancia = carro.b.p.z, velocidade = carro.speedAbs, lateral = carro.b.p.x;
  P.ev.free(); P.w.free();
  expect(velocidade).toBeLessThan(0.6);
  return { resposta, distancia, travou, vertical, lateral };
}

it.each([60, 120])('o freio do jogador responde nos primeiros 100 ms e encurta a parada a %i Hz', async hz => {
  for (const kmh of [60, 100]) for (const pedal of [0.5, 1]) {
    const normal = await freia(false, pedal, { hz, kmh }), jogador = await freia(true, pedal, { hz, kmh });
    expect(jogador.resposta / normal.resposta).toBeGreaterThan(1.12);
    expect(jogador.distancia / normal.distancia).toBeLessThan(0.85);
    expect(jogador.distancia / normal.distancia).toBeGreaterThan(0.77);
    expect(jogador.travou).toBe(false);
  }
});

it.each([0, 1])('o ABS permite desviar sob frenagem forte com chuva %i', async chuva => {
  const r = await freia(true, 1, { kmh: 100, curva: 0.45, chuva });
  expect(r.lateral).toBeGreaterThan(3);
  expect(r.vertical).toBeGreaterThan(0.95);
  expect(r.travou).toBe(false);
});

it('preserva a frenagem dos pesados e as manobras com o freio de mão', async () => {
  for (const opt of [{ id: 'estradeiro' }, { mao: true }]) {
    expect(await freia(true, 1, opt)).toEqual(await freia(false, 1, opt));
  }
});

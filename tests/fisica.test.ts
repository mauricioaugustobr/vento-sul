// How the machines and the people move: numbers a player would notice if they went wrong. Runs on an endless flat floor.
import { describe, expect, it } from 'vitest';
import { Heli, Plane } from '../src/physics/air.ts';
import { Bike } from '../src/physics/bike.ts';
import { Boat } from '../src/physics/boat.ts';
import { Car } from '../src/physics/car.ts';
import { SPEC } from '../src/physics/specs.ts';
import { Walker } from '../src/physics/walker.ts';
import { Phys } from '../src/physics/world.ts';

const ids = (k: string) => Object.keys(SPEC).filter((i) => SPEC[i].kind === k), KMH = 3.6, deg = 180 / Math.PI;

describe('cars', () => {
  it('BYD Seal tem tração integral, redução única, regeneração e ré limitada', async () => {
    const P = await Phys.flat(), c = new Car(P, 'br111', 0, .05, 0, 0);
    const run = (s: number) => { for (let i = 0; i < Math.round(s / P.h); i++) P.one(); };
    c.occupied = c.engineOn = c.playerDriving = true;
    expect(c.spec).toMatchObject({ name: 'BYD Seal', gears: 1, cyl: 0, drv: 'a', hp: 531 });
    run(1);
    expect(c.box.rpm).toBeLessThan(1);
    c.ctl.gas = 1;
    run(.8);
    expect(c.wheels.every(w => w.drive > 0)).toBe(true);
    run(3);
    expect(c.speed * KMH).toBeGreaterThan(97);
    expect(c.speed * KMH).toBeLessThan(103);
    run(10);
    expect(c.speed * KMH).toBeGreaterThan(176);
    expect(c.speed * KMH).toBeLessThanOrEqual(181);
    expect(c.box.gear).toBe(1);
    c.ctl.gas = 0;
    const speed = c.speed;
    run(2);
    expect(c.speed).toBeLessThan(speed - 2.5);
    expect(c.regenerating).toBe(true);
    expect(c.braking).toBeGreaterThan(.1);
    c.ctl.rev = 1;
    run(11);
    expect(c.box.gear).toBe(0);
    expect(c.regenerating).toBe(false);
    expect(c.speed * KMH).toBeGreaterThan(-46);
    expect(c.speed * KMH).toBeLessThan(-35);
  });
  it.each(ids('carro'))('%s stands, accelerates, brakes and corners without tipping over', async (id) => {
    const P = await Phys.flat(), H = P.h, c = new Car(P, id, 0, 0.05, 0, 0); c.occupied = true; c.engineOn = true; const go = (s: number, f?: (t: number) => void) => { for (let t = 0; t < s; t += H) { f?.(t); P.one(); } };
    const set = (v: number) => { c.place(0, 0, 0, 0); c.b.b.setLinvel({ x: 0, y: 0, z: v }, true); for (const w of c.wheels) w.om = v / w.d.r; c.b.read(); c.box.gear = 3; Object.assign(c.ctl, { gas: 0, rev: 0, steer: 0, hand: false }); };
    go(2); expect(Math.abs(c.b.p.y)).toBeLessThan(0.12); expect(c.speedAbs).toBeLessThan(0.05);
    let t50 = 0, top = 0; c.ctl.gas = 1; go(22, (t) => { const v = c.speed * KMH; top = Math.max(top, v); if (!t50 && v > 50) t50 = t; }); const heavy = id === 'circular' || id === 'estradeiro'; expect(t50).toBeGreaterThan(1); expect(t50).toBeLessThan(heavy ? 14 : 7); expect(top).toBeGreaterThan(heavy ? 70 : 100);
    set(60 / KMH); c.ctl.rev = 1; let z = 0; go(6, () => { if (c.speed > 0.4) z = c.b.p.z; }); expect(z).toBeLessThan(heavy ? 34 : 26);
    let up = 1; set(70 / KMH); go(5, () => { c.ctl.gas = c.speed < 70 / KMH ? 1 : 0; c.ctl.steer = 1; up = Math.min(up, c.b.u.y); }); expect(Math.acos(up) * deg).toBeLessThan(16);
    set(80 / KMH); up = 1; go(5, (t) => { c.ctl.steer = Math.sin(t * 3.4) > 0 ? 1 : -1; up = Math.min(up, c.b.u.y); }); expect(Math.acos(up) * deg).toBeLessThan(20);
  });
});

describe('motorbike', () => {
  it.each([14, 22])('soltar ou inverter a direção encerra a curva sem arrastar a moto a %i m/s', async speed => {
    for (const steer of [0, -1]) {
      const P = await Phys.flat(), b = new Bike(P, 'ferrao', 0, 0.05, 0, 0);
      b.occupied = b.engineOn = b.fine = true;
      P.one();
      b.place(0, 0, 0, 0);
      b.b.b.setLinvel({ x: 0, y: 0, z: speed }, true);
      for (const w of b.wheels) w.om = speed / w.d.r;
      b.b.read(); b.box.gear = 3;
      const turn = (s: number, direction: number) => {
        b.ctl.steer = direction;
        for (let i = 0; i < Math.round(s / P.h); i++) { b.ctl.gas = b.speed < speed ? 0.7 : 0; P.one(); }
      };
      turn(0.6, 1);
      const yaw = b.b.yaw();
      expect(yaw * deg).toBeGreaterThan(12);
      turn(0.65, steer);
      const extra = (b.b.yaw() - yaw) * deg;
      if (steer === 0) expect(Math.abs(extra)).toBeLessThan(7);
      else expect(extra).toBeLessThan(-8);
      expect(b.fallen).toBe(false);
      P.ev.free(); P.w.free();
    }
  });

  it('leans into corners, stays up in a slalom and does not fall when parked', async () => {
    const P = await Phys.flat(), H = P.h, b = new Bike(P, 'ferrao', 0, 0.05, 0, 0); b.occupied = true; b.engineOn = true; b.fine = true; const go = (s: number, f?: (t: number) => void) => { for (let t = 0; t < s; t += H) { f?.(t); P.one(); } };
    const set = (v: number) => { b.place(0, 0, 0, 0); b.b.b.setLinvel({ x: 0, y: 0, z: v }, true); for (const w of b.wheels) w.om = v / w.d.r; b.b.read(); b.box.gear = 3; Object.assign(b.ctl, { gas: 0, rev: 0, steer: 0, hand: false, pitch: 0 }); };
    let top = 0; b.ctl.gas = 1; go(12, () => { top = Math.max(top, b.speed * KMH); }); expect(top).toBeGreaterThan(110); expect(b.fallen).toBe(false);
    set(15); go(4, () => { b.ctl.gas = b.speed < 15 ? 0.6 : 0; b.ctl.steer = 1; }); expect(Math.abs(b.lean) * deg).toBeGreaterThan(15); expect(b.fallen).toBe(false);
    set(22); go(6, (t) => { b.ctl.gas = b.speed < 22 ? 1 : 0; b.ctl.steer = Math.sin(t * 3) > 0 ? 1 : -1; }); expect(b.fallen).toBe(false);
    set(0); b.occupied = false; go(4); expect(b.fallen).toBe(false);
  });
});

describe('bicycle', () => {
  it('is pedalled: gentle start, honest top speed, sprint, freewheel, slalom, and it stands when parked', async () => {
    const P = await Phys.flat(), H = P.h, b = new Bike(P, 'magrela', 0, 0.05, 0, 0); b.occupied = true; b.engineOn = true; b.fine = true; const go = (s: number, f?: (t: number) => void) => { for (let t = 0; t < s; t += H) { f?.(t); P.one(); } };
    let t15 = 0, top = 0, turns = 0, was = 0; b.ctl.gas = 1; go(24, (t) => { const v = b.speed * KMH; top = Math.max(top, v); if (!t15 && v > 15) t15 = t; if (b.crank < was - 3) turns++; was = b.crank; }); expect(b.fallen).toBe(false); expect(t15).toBeGreaterThan(1.2); expect(t15).toBeLessThan(6); expect(top).toBeGreaterThan(26); expect(top).toBeLessThan(44); expect(turns).toBeGreaterThan(14);
    b.ctl.pitch = 1; go(10); expect(b.speed * KMH).toBeGreaterThan(top + 2); expect(b.speed * KMH).toBeLessThan(56); b.ctl.pitch = 0; b.ctl.gas = 0; go(2.5); expect(b.cadence).toBe(0); expect(Math.abs(Math.cos(b.crank))).toBeLessThan(0.1); expect(b.speed * KMH).toBeGreaterThan(20);
    const F = b.pedals([[0, 0, 0], [0, 0, 0]]); expect(Math.hypot(F[0][1] - F[1][1], F[0][2] - F[1][2])).toBeCloseTo(0.34, 2);
    b.place(0, 0, 0, 0); b.b.b.setLinvel({ x: 0, y: 0, z: 6 }, true); for (const w of b.wheels) w.om = 6 / w.d.r; b.b.read(); go(6, (t) => { b.ctl.gas = b.speed < 6 ? 1 : 0; b.ctl.steer = Math.sin(t * 2.6) > 0 ? 1 : -1; }); expect(b.fallen).toBe(false);
    b.place(0, 0, 0, 0); b.occupied = false; go(4); expect(b.fallen).toBe(false);
  });
});

describe('aircraft', () => {
  it.each(ids('aviao'))('%s takes off, flies level by itself, turns and answers the stick', async (id) => {
    const P = await Phys.flat(), H = P.h, a = new Plane(P, id, 0, 0.05, 0, 0); a.occupied = true; a.engineOn = true; const go = (s: number, f?: () => void) => { for (let t = 0; t < s; t += H) { P.one(); f?.(); } };
    go(2); a.ctl.gas = 1; let off = 0; go(40, () => { if (!off && a.airborne && a.b.p.y > 0.5) off = a.b.p.z; }); expect(off).toBeGreaterThan(60); expect(off).toBeLessThan(800);
    a.ctl.pitch = 0; a.ctl.roll = 0; go(6); const y = a.b.p.y; go(8); expect(Math.abs(a.bank) * deg).toBeLessThan(6); expect(a.b.p.y).toBeGreaterThan(y - 25);
    const h0 = Math.atan2(a.b.f.x, a.b.f.z); a.ctl.roll = 1; go(5); expect(a.bank * deg).toBeGreaterThan(15); const turn = Math.atan2(Math.sin(Math.atan2(a.b.f.x, a.b.f.z) - h0), Math.cos(Math.atan2(a.b.f.x, a.b.f.z) - h0)); expect(turn).toBeGreaterThan(0.15); a.ctl.roll = 0; go(5); expect(a.stalled).toBeLessThan(0.5);
  });
  it('the helicopter lifts, hovers, flies forward and settles on the ground', async () => {
    const P = await Phys.flat(), H = P.h, a = new Heli(P, 'beijaflor', 0, 0.05, 0, 0); a.occupied = true; a.engineOn = true; const go = (s: number) => { for (let t = 0; t < s; t += H) P.one(); };
    go(5); a.ctl.lift = 1; go(5); expect(a.b.p.y).toBeGreaterThan(8); a.ctl.lift = 0; go(4); const y = a.b.p.y; go(3); expect(Math.abs(a.b.p.y - y)).toBeLessThan(1.5); expect(a.speed).toBeLessThan(1.5);
    a.ctl.gas = 1; go(9); expect(a.speed).toBeGreaterThan(25); a.ctl.gas = 0; go(9); expect(a.speed).toBeLessThan(6); a.ctl.lift = -1; go(30); a.ctl.lift = 0; go(2); expect(a.b.p.y).toBeLessThan(1); expect(a.hp).toBeGreaterThan(800);
  });
});

describe('boats', () => {
  it.each(ids('barco'))('%s floats on waves, planes and turns without rolling over', async (id) => {
    const sea = { time: 0, isWater: () => true, height(_x: number, z: number, n?: { x: number; z: number }) { const p = z * 0.165 - 1.27 * sea.time; if (n) { n.x = 0; n.z = 0.45 * 0.165 * Math.cos(p); } return 0.45 * Math.sin(p); } };
    const P = await Phys.flat(), H = P.h; P.w.removeCollider(P.solid, false); P.w.step(); const b = new Boat(P, id, 0, 0.1, 0, 0, sea as never); b.occupied = true; b.engineOn = true; const go = (s: number, f?: () => void) => { for (let t = 0; t < s; t += H) { sea.time += H; P.one(); f?.(); } };
    let tilt = 1, top = 0; go(8); expect(Math.abs(b.b.p.y)).toBeLessThan(1.6); b.ctl.gas = 1; go(18, () => { tilt = Math.min(tilt, b.b.u.y); top = Math.max(top, b.speed * KMH); }); expect(top).toBeGreaterThan(id === 'traineira' ? 14 : 45); b.ctl.steer = 1; let yaw = 0; go(6, () => { tilt = Math.min(tilt, b.b.u.y); yaw = Math.max(yaw, b.b.w.y); }); expect(yaw).toBeGreaterThan(0.08); expect(Math.acos(tilt) * deg).toBeLessThan(62); expect(b.b.p.y).toBeGreaterThan(-2);
  });
});

describe('on foot', () => {
  it('walks, jumps, falls and opens the parachute', async () => {
    const P = await Phys.flat(), H = P.h, w = new Walker(P, 0, 0.02, 0); let land = 0; w.onLand = (v) => { land = v; }; const go = (s: number, f?: () => void) => { for (let t = 0; t < s; t += H) { P.one(); f?.(); } };
    go(0.5); w.wish.z = 4.3; go(1.5); expect(w.speed).toBeGreaterThan(3.8); w.wish.z = 0; go(0.5); let top = 0; w.jump = true; go(1, () => { top = Math.max(top, w.p.y); }); expect(top).toBeGreaterThan(0.7); expect(top).toBeLessThan(1.8);
    w.place(50, 300, 0, 0); w.hasChute = true; go(5); expect(w.v.y).toBeLessThan(-30); w.jump = true; go(4); expect(w.mode).toBe('paraquedas'); expect(w.v.y).toBeGreaterThan(-9); go(60, () => { w.brake = w.p.y < 4 ? 1 : 0; }); expect(w.p.y).toBeLessThan(0.3); expect(land).toBeLessThan(9);
  });
});

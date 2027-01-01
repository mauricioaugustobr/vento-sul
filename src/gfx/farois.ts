// Vehicle lamps are placed on the same interpolated frame as their lenses.
import type { Auto } from '../actors/auto.ts';
import { clamp, sat } from '../core/math.ts';
import { FROTA } from '../physics/frota.ts';
import { Q } from './materials.ts';

// Art direction for our fictional models. This tint is also carried by
// each instance, keeping the emitter, its halo and the road in agreement.
const frios = new Set(['vendaval', 'relampago', 'ferrao', 'magrela', 'arraia', 'espuma',
  ...FROTA.filter(m => m.ano >= 2019).map(m => m.id)]);
export function projetor(id: string) { return id.startsWith('sp') || frios.has(id); }

const ponto = { x: 0, y: 0, z: 0 };
const lanterna = [0, .72, .56];

/** The green bow light is opposite the red one in both hull meshes.
 * Never throw a car's white beams from a boat's mast or stern. */
export function luzesDeBordo(a: Auto) {
  const lamp = a.v.model.lamps.tailL;
  if (!lamp) return;
  const f = a.g.fx, p = ponto;
  a.at(lamp[0], lamp[1], lamp[2], p);
  f.glow(p.x, p.y, p.z, .095, 1.9, .035, .018);
  a.at(-lamp[0], lamp[1], lamp[2], p);
  f.glow(p.x, p.y, p.z, .095, .022, 1.15, .16);
  if (a.id === 'arraia') a.at(0, 1.375, -3.05, p);
  else if (a.id === 'traineira') a.at(0, 5.17, -.42, p);
  else return;
  f.glow(p.x, p.y, p.z, .1, 1.8, 1.65, 1.16);
}

/** The traffic and the light presets merge the pair into a single wide
 * footprint. Cars close to the player can afford two distinct shoulders. */
export function farois(a: Auto, face: number) {
  const { model } = a.v, f = a.g.fx;
  const bike = a.kind === 'moto', road = bike || a.kind === 'carro';
  const left = model.lamps.headL ?? model.lamps.headR ?? (model.crank ? lanterna : undefined);
  if (!left) return;
  const right = model.lamps.headR ?? left, cool = a.look.projetor;
  const r = cool ? .93 : 1, g = cool ? .985 : .82, b = cool ? 1.03 : .55;
  const view = sat(face / (a.dist || 1)), p = ponto;
  // Each beam follows pitch and roll over a ramp, and the bike's fork
  // steers the lamp. The sports projector has a limited bend-following yaw.
  const m = a.M.elements;
  const turn = bike ? a.steer : a.v.spec.esportivo ? clamp(a.steer * .066, -.091, .091) : 0;
  const two = right !== left && !bike;
  const split = road && two && a.hero && Math.min(a.g.preset.q.nsl, Q.NSL) >= 3;
  for (let i = 0; i < (two ? 2 : 1); i++) {
    const lamp = i ? right : left;
    if (view > 0) {
      const glow = .14 + 3.55 * view ** 3;
      a.at(bike ? 0 : lamp[0], lamp[1], lamp[2] + .055, p);
      f.glow(p.x, p.y, p.z, bike ? .146 : .166, r * glow, g * glow, b * glow, 1.4);
    }
    if (a.dist >= 110 || (!split && i)) continue;
    const x = split ? lamp[0] : road && two ? (left[0] + right[0]) * .5 : 0;
    a.at(x, lamp[1] + .035, lamp[2] + .11, p);
    const yaw = turn + (split ? (i ? -.051 : .036) : 0);
    const dip = road ? .047 : .07;
    const dx = m[8] + m[0] * yaw - m[4] * dip;
    const dy = m[9] + m[1] * yaw - m[5] * dip;
    const dz = m[10] + m[2] * yaw - m[6] * dip;
    const inv = 1 / Math.hypot(dx, dy, dz);
    const strength = (model.crank ? 5 : bike ? 16 : 23) * (a.hero ? 1 : .7) * (split ? .5 : 1);
    // Negative cos is the dipped-beam flag in the packed cone uniform.
    f.spot(p.x, p.y, p.z, dx * inv, dy * inv, dz * inv, model.crank ? 20 : cool ? 60 : 51,
      road ? (split ? -.82 : -.78) : .8, strength * r, strength * g, strength * b, a.hero ? 90 : 7);
  }
}

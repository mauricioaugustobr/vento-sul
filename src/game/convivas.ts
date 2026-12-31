// Shipboard idle animation. The deck owns the actors, the ordinary pedestrian brain still
// owns interruptions. All movement here is relative to the actor's fixed mark.
import { clip, lay, REF } from '../actors/clips.ts';
import { PAPO, type Loop } from '../actors/motion.ts';
import type { Person } from '../actors/person.ts';
import { B, NB, qMul, type Rig } from '../actors/rig.ts';
import { clamp, smooth } from '../core/math.ts';
import type { Gente, Nivel } from '../world/plantas.ts';

const TOP = new Uint8Array(NB).fill(1, B.spine, B.thighL);
const { sin, cos, PI } = Math;
const windowed = (t: number, start: number, end: number) => smooth(start, start + 0.55, t) * (1 - smooth(end - 0.55, end, t));

/** Overlay the hands and torso of a recording. Never import root motion or a standing hip into a chair. */
function gesture(r: Rig, id: string, t: number, w: number) {
  if (w <= 0) return;
  const c = clip(id);
  lay(c, t * c.fps, w, r.q, null, TOP);
}

// Keep precise contacts (applause, bicycle grips and massage table) on rigs of different sizes.
// Anim still has to blend the pose and turn the head, so bring the IK solution back to joint space.
const inverse = [0, 0, 0, 1];
export function reach(r: Rig, side: number, x: number, y: number, z: number, pitch: number, clap = false) {
  const arm = side ? B.armR : B.armL, s = side ? -1 : 1;
  if (!side) { r.bone(B.hips); r.bone(B.spine); r.bone(B.chest); }
  r.bone(arm - 1); r.bone(arm);
  r.ik(arm, s * x, y, z, 0.65 * s, -1, -0.32);
  r.hand(side, 0, sin(pitch), cos(pitch), clap ? 0 : -s, clap ? cos(pitch) : 0, clap ? -sin(pitch) : 0);
  for (let i = arm; i <= arm + 2; i++) {
    const off = r.d.par[i] * 4;
    for (let j = 0; j < 4; j++) inverse[j] = r.W[off + j] * (j === 3 ? 1 : -1);
    qMul(r.q, i * 4, inverse, 0, r.W, i * 4);
  }
}

/** Solve in the sagittal plane, accounting for the rest orientations of the thigh and shin.
 *  y and z are the drop and forward distance of the ankle from the hip joint. */
function leg(r: Rig, side: number, y: number, z: number, toe: number) {
  const { L1, L2, off } = r.d, i = side ? B.thighR : B.thighL;
  const f = Math.acos(clamp((y * y + z * z - L1 * L1 - L2 * L2) / (2 * L1 * L2), -0.999, 0.999));
  const a = Math.atan2(z, y) + Math.atan2(L2 * sin(f), L1 + L2 * cos(f));
  const hip = -a + Math.atan2(off[(i + 1) * 3 + 2], -off[(i + 1) * 3 + 1]);
  const calf = f - a + Math.atan2(off[(i + 2) * 3 + 2], -off[(i + 2) * 3 + 1]);
  r.set(i, hip);
  r.set(i + 1, calf - hip);
  r.set(i + 2, toe - calf);
  r.set(i + 3, 0);
}

function chair(r: Rig, e: Gente, t: number, clock: number, seed: number, p: Person, dining: boolean) {
  // The base of an actor on a high stool is its footrest. Each cushion is 47–48 cm above that base.
  const cycle = e.papel === 'atleta', audience = e.papel === 'plateia', hipY = (audience ? 0.485 : 0.47) + 0.087 * r.d.h;
  r.hip[0] = r.hip[2] = 0;
  r.hip[1] = hipY - r.d.hipY;
  r.set(B.hips, 0);
  r.set(B.spine, cycle ? 0.35 : 0.03);
  r.set(B.chest, (cycle ? 0.22 : 0.04) + 0.018 * sin(1.8 * t), 0.05 * sin(t * 0.7));
  r.set(B.neck, cycle ? -0.2 : 0);
  r.set(B.head, cycle ? -0.18 : -0.06);
  for (let i = 0; i < 2; i++) {
    const a = t * 6.9 + i * PI, y = r.d.thighY + r.hip[1] - r.d.ank;
    r.set(i ? B.clavR : B.clavL, 0);
    if (cycle) {
      // Pedals are half a revolution apart, the pelvis stays on the saddle.
      leg(r, i, y + 0.115 + 0.158 * cos(a), 0.2 + 0.158 * sin(a), 0.1 + 0.12 * cos(a));
      r.grip(i, 0.82);
      reach(r, i, 0.19, 0.73, 0.59, -0.14);
    } else {
      leg(r, i, y, r.d.L1 + (i ? 0.027 : -0.046), 0);
      r.arm(i, 0.37, 0.08); r.elbow(i, 0.69); r.grip(i, 0.2);
    }
  }
  if (cycle) return;
  if (audience) {
    // Shared cue, individual reaction time, duration and clapping rate.
    const u = (clock + seed * 0.7) % 21, w = windowed(u, 15.8, 19.4 + seed);
    r.add(B.head, 0.036 * sin(t * 3.4) - 0.08, 0.11 * sin(t * 0.61));
    for (let i = 0; i < 2; i++) {
      const beat = (0.5 + 0.5 * cos(t * 16)) ** 1.8;
      r.grip(i, 0.15 - 0.1 * w);
      reach(r, i, 0.145 - w * (0.004 + 0.119 * beat), hipY + 0.12 + 0.255 * w, 0.258 + 0.055 * w, -0.36 + 1.42 * w, true);
    }
    return;
  }
  if (!dining) {
    r.add(B.head, 0.06 * sin(t * 0.9), 0.34 * sin(t * 0.5));
    r.add(B.chest, 0.04 * cos(t), 0.05 * sin(t * 0.77));
    return;
  }
  const u = t % 18;
  gesture(r, 'come', u + 0.25, windowed(u, 0, 3.7));
  gesture(r, 'ouve', u - 10, 0.64 * windowed(u, 10, 14.4));
  const speaking = windowed(u, 5, 8.5);
  gesture(r, 'fala2', u - 5, 0.65 * speaking);
  if (speaking > 0.5) p.murmura = 0.15;
  r.add(B.head, 0.1 * sin(t * 1.4), 0.23 * sin(t * 0.67));
}

/** Each swimmer treads water at their own tempo. The pool floor is 1.38 m below the waterline. */
function swimmer(r: Rig, t: number) {
  const a = 3.15 * t;
  r.hip[1] = 1.59 - r.d.rest[B.head * 3 + 1] + 0.04 * sin(a * 2);
  r.set(B.hips, 0.12, 0.11 * sin(a / 2)); r.set(B.chest, 0.04, 0.12 * cos(a));
  r.set(B.head, -0.21, 0.26 * sin(0.6 * t));
  for (let i = 0; i < 2; i++) {
    const k = i ? 1 : -1, b = i ? B.thighR : B.thighL;
    r.arm(i, 1.29 + 0.21 * cos(a), 0.89 + 0.34 * sin(a), -0.14); r.elbow(i, 0.55 + 0.25 * cos(a)); r.grip(i, 0.1);
    r.set(b, -0.56 + k * 0.25 * cos(a), 0, -k * (0.34 + k * 0.16 * sin(a)));
    r.set(b + 1, 1 + k * 0.48 * sin(a)); r.set(b + 2, 0.43);
  }
}

/** Hands at a workstation. Alternate a reach, a precise motion and a pause to look up. */
function work(r: Rig, role: Gente['papel'], t: number) {
  const phase = t % 9, active = 1 - windowed(phase, 5.8, 8.7), swing = sin(t * 1.8);
  const cooking = role === 'cozinheiro', serving = role === 'garcom', massage = role === 'massagista';
  const lean = massage ? 0.51 : cooking ? 0.32 : 0.18;
  r.set(B.spine, lean * (0.24 + 0.76 * active));
  r.set(B.chest, 0.08 * active, 0.09 * swing, 0.028 * sin(t * 2.7));
  r.set(B.head, (massage ? 0.16 : 0.29) * active, 0.22 * sin(0.84 * t));
  for (let i = 0; i < 2; i++) {
    const s = i ? -1 : 1, h = i ? B.handR : B.handL;
    let arm = 0.65, elbow = 0.79, grip = 0.29, out = 0.08, twist = 0;
    if (cooking) { // One hand steadies the food, the other works over the counter.
      const stir = i ? 0.053 * sin(6.5 * t) : 0;
      r.grip(i, i ? 0.62 : 0.24);
      reach(r, i, 0.14 + stir, 1.08 + stir * 0.55, 0.27 + 0.21 * active + 0.03 * swing, -0.49);
      continue;
    } else if (serving) {
      const reach = smooth(-1, 1, s * swing);
      arm = 0.41 + 0.59 * reach; elbow = 1.03 - 0.53 * reach; grip = 0.23 + 0.35 * reach;
    } else if (massage) {
      const pulse = sin(3.7 * t + i * 1.8);
      r.grip(i, 0.06);
      reach(r, i, 0.115, 1.07 - active * (0.062 + 0.024 * pulse), 0.31 + 0.17 * active + 0.034 * swing, -0.45);
      continue;
    } else if (role === 'dj') {
      arm = i ? 0.86 + 0.12 * swing : 0.72; elbow = i ? 0.5 : 0.75;
      r.add(B.neck, 0.06 * sin(t * 6.28));
      r.set(h, 0, 0.27 * sin(4.3 * t + i), 0);
    } else if (role === 'crianca') {
      // Joystick in one hand, button taps with the other.
      const tap = i ? 0.018 * sin(t * 15) : 0;
      r.grip(i, i ? 0.19 : 0.82, i ? 0.035 : 0.82);
      reach(r, i, i ? 0.19 : 0.19 + 0.03 * swing, (i ? 1.09 : 1.13) + tap, 0.415, i ? -0.48 : -0.21);
      continue;
    } else {
      const reach = 0.5 + 0.5 * s * sin(t * 1.2);
      arm = 0.34 + 0.91 * reach; elbow = 1.04 - 0.62 * reach; out += 0.06 * s * swing;
    }
    r.arm(i, 0.12 + (arm - 0.12) * active, out, twist); r.elbow(i, 0.29 + (elbow - 0.29) * active);
    r.grip(i, grip, role === 'maquinista' ? 0.04 : grip);
  }
}

/** The treadmill has a moving belt, so the running clip's feet must not pin to the floor. */
/** The same articulated pedal stroke, stride and arm curl as the passengers. */
export function exercitar(p: Person, r: Rig, e: Gente, t: number) {
  if (e.loop === 'sentado') {
    chair(r, e, t, t, 0, p, false);
    return true;
  }
  return exercise(r, e, t);
}

function exercise(r: Rig, e: Gente, t: number) {
  if (e.loop === 'trabalha') {
    const c = clip('trote');
    lay(c, t * c.fps, 1, r.q, r.hip);
    for (let i = 0; i < 3; i++) r.hip[i] *= r.d.hipY / REF.hip;
    return true;
  }
  const stretch = 0.5 - 0.5 * cos(t * 1.06);
  r.add(B.chest, 0.06 * stretch, 0.15 * sin(t * 0.75), 0.14 * stretch * sin(t * 0.48));
  for (let i = 0; i < 2; i++) {
    if (e.loop === 'aperta') {
      const curl = 0.5 + 0.5 * sin(t * 2.4 + PI * i);
      r.arm(i, 0.18, 0.19); r.elbow(i, 0.25 + 1.8 * curl); r.grip(i, 0.79);
    } else {
      r.arm(i, 0.18 + stretch * 2.59, 0.18 + 0.28 * sin(stretch * PI));
      r.elbow(i, 0.34 + 0.17 * stretch); r.grip(i, 0.28 - 0.19 * stretch);
    }
  }
  return false;
}

function singing(p: Person, r: Rig, t: number) {
  const verse = 1 - windowed(t % 9, 6.8, 8.9), beat = sin(t * 6.2), sway = sin(t * 1.55);
  if (verse > 0.45) p.murmura = 0.16;
  r.add(B.chest, 0.08 + beat * 0.02, sway * 0.13, 0.052 * sway);
  r.add(B.head, -0.12 * verse, -0.06 * sway, 0.052 * beat);
  r.arm(1, 0.15 + verse * 0.8, 0.12, -0.32); r.elbow(1, 0.32 + 0.95 * verse); r.grip(1, 0.45);
  r.arm(0, 0.26 + 0.21 * sway, 0.32 + 0.23 * sin(t * 1.2)); r.elbow(0, 0.5 + 0.28 * sway);
}

const DANCE: Loop[] = ['lambada', 'danca', 'twist', 'salsa', 'macarena'];
const SERVICE = new Set<Gente['papel']>(['vendedor', 'recepcao', 'marujo', 'garcom', 'capitao']);
const DESK = new Set<Gente['papel']>(['maquinista', 'cozinheiro', 'massagista', 'crianca', 'dj']);

/** Installed once per live ship passenger. Runs in Anim after pedestrian AI, before head tracking,
 *  feet and final pose blending. Returning true leaves both feet to the chair, pool or apparatus. */
export function animarABordo(p: Person, N: Nivel, n: number) {
  const e = N.gente[n], seed = ((n + 1) * 0.61803398875 + N.k * 0.172) % 1, role = e.papel;
  const ped = p.g.peds?.map.get(p), seat = e.loop === 'sentado', rest = e.loop === 'deitado';
  const dance = role !== 'atleta' && DANCE.includes(e.loop as Loop), pool = role === 'banhista' && !e.loop;
  const dining = role === 'hospede' && (N.k !== 4 || e.x > 0);
  const desk = DESK.has(role) || e.loop === 'trabalha' || (role === 'marujo' && e.loop === 'aperta');
  const greeting = SERVICE.has(role) && !desk;
  // Keep conversation groups, cleaning and dance clips. A generic work loop is a full-body
  // hammer blow, and a raised-hands loop is surrender. Neither belongs at a service counter.
  const conversation = (role === 'hospede' || role === 'banhista') && PAPO.has(e.loop as Loop);
  const loop: Loop = seat || rest || dance || role === 'camareira' || conversation ? e.loop as Loop : '';
  p.an.loop = loop;
  if (ped) ped.loop = loop;
  let time = seed * 17;
  p.an.conviva = (r, dt) => {
    if (p.dead || p.down || p.gone || p.tag !== 'civil' || (ped && ped.st !== 'parado')) {
      p.an.conviva = undefined;
      return false;
    }
    time += dt * (0.91 + 0.18 * seed);
    const t = time;
    // A newly selected idle recording may request a blend from standing, even at spawn.
    // These poses already move continuously and must never interpolate through the floor or chair.
    if (seat || rest || pool || (role === 'atleta' && e.loop === 'trabalha')) p.an.ease(0);
    if (seat) { p.watch(null); chair(r, e, t, p.g.time, seed, p, dining); return true; }
    if (rest) {
      p.watch(null);
      r.hip[0] = r.hip[2] = 0; r.hip[1] = 0.115 - r.d.hipY;
      r.set(B.hips, -PI / 2); r.set(B.spine, 0); r.set(B.chest, 0.022 + 0.015 * sin(t * 1.6));
      r.set(B.head, 0.16 + 0.03 * cos(t), 0.22 * sin(t * 0.51));
      // A guest on the treatment table lies still. On deck, one knee bends to plant the foot.
      const bent = role === 'banhista' ? 0.25 + 0.35 * windowed(t % 16, 2, 11) : 0;
      for (let i = 0; i < 2; i++) {
        const b = i ? B.thighR : B.thighL, angle = 0.045 + (i ? bent : 0);
        r.set(b, -angle); r.set(b + 1, angle * 2 + 0.06); r.set(b + 2, 0.05);
        r.set(i ? B.clavR : B.clavL, 0); r.arm(i, -0.12 + 0.018 * sin(t + i), 0.085);
        r.elbow(i, 0.22 + 0.04 * sin(0.7 * t + i)); r.grip(i, 0.19);
      }
      return true;
    }
    if (pool) { p.watch(null); swimmer(r, t); return true; }
    if (p.an.act || p.an.hold) return false;
    // A live conversation already has a speaker, a listener and a mutual gaze from Rodas.
    if (p.an.vez) return false;
    const me = p.g.player.me, dx = me.p.x - p.p.x, dz = me.p.z - p.p.z;
    const near = dx * dx + dz * dz < 11 && Math.abs(me.p.y - p.p.y) < 1 && dx * sin(p.yaw) + dz * cos(p.yaw) > 0;
    const recital = role === 'hospede' && N.k === 0 && me.an.piano?.playing && dx * dx + dz * dz < 72;
    if (recital) p.watch(me.headPos());
    else if (p.talkT <= 0 && (!near || !greeting)) p.watch(null);
    if (dance) { r.add(B.head, 0.054 * cos(6.24 * t), 0.11 * sin(t * 0.72)); return false; }
    if (role === 'cantora') singing(p, r, t);
    else if (role === 'atleta') return exercise(r, e, t);
    else if (desk) work(r, role, t);
    else if (greeting) {
      const u = t % 12;
      if (near) {
        gesture(r, 'acena', u, windowed(u, 0, 2.3));
        gesture(r, 'fala1', u - 3, windowed(u, 3, 6.7) * 0.76);
        if (u > 3.5 && u < 6.1) p.murmura = 0.1;
      } else {
        r.add(B.head, 0.22 * windowed(u, 2.1, 5.1), 0.57 * sin(0.68 * t));
        r.add(B.chest, 0.03 * cos(t), 0.095 * sin(0.68 * t));
      }
    } else if (role === 'camareira') {
      r.add(B.head, 0.14 + 0.08 * sin(t), 0.23 * sin(1.7 * t));
    } else {
      const u = t % 13, glance = windowed(u, 3.5, 8);
      r.add(B.head, 0.2 * glance, 0.34 * sin(0.58 * t));
      r.add(B.chest, 0.1 * glance, 0.14 * sin(0.58 * t));
      if (e.loop === 'acena') gesture(r, 'acena', u - 9, windowed(u, 9, 11.7));
      if (e.loop === 'ri') gesture(r, 'ri', u, windowed(u, 0, 3.2));
    }
    return false;
  };
}

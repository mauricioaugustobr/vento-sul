// How a dog moves. Nothing here is a recording: the paws are put down in the order a dog puts them down, and the body, the neck and the tail follow.
import { TAU, clamp, damp, lerp, sat, smooth } from '../core/math.ts';
import { B, NB, Rig, qAxis, qMul, qRot, type RigDef } from './rig.ts';

export type Pose = 'pe' | 'senta' | 'deita' | 'dorme' | 'cheira' | 'coca' | 'xixi' | 'sacode' | 'brinca';
/** What makes up a pose, in metres and radians: hips up and forward, pitch of hips, spine, chest, neck and head (down is positive), front paws forward, apart, lean of the wrist, hind paws forward, apart, lean of the hock, knees out, and how far each joint of the tail is raised. */
const POSES: Record<Pose, number[]> = {
  //        hy    hz    hp     sp    cp    np     hd     fz    fx     fa    kz    kx     ka    jo   tail
  pe:     [0.470, 0,    0,     0,    0,    0.12, -0.10,  0,    0,     0.169, 0,    0,     0.249, 0.1, -0.35, 0.02, 0.02, 0.02],
  cheira: [0.462, 0.01, 0.20,  0.10, 0.34, 1.32, -0.62,  0.05, 0.004, 0.30,  0.01, 0,     0.26,  0.1, -0.40, 0.03, 0.03, 0.03],
  senta:  [0.158, 0.062, -0.84, 0.05, 0.22, 0.50, 0.10, -0.012, -0.006, 0.05, 0.200, 0.026, 1.44, 0.42, -0.22, 0.40, -0.28, -0.33],
  coca:   [0.158, 0.062, -0.80, 0.10, 0.34, 0.52, 0.34, -0.012, -0.004, 0.05, 0.200, 0.026, 1.44, 0.42, -0.26, 0.40, -0.28, -0.33],
  deita:  [0.128, 0,    -0.13, 0.02, 0.06, -0.10, 0.14,  0.190, 0.004, 1.46,  0.125, 0.050, 1.47,  0.62, -1.16, 0.44, -0.07, -0.35],
  dorme:  [0.097, 0,    -0.10,  0.40, 0.48, 0.86,  0.52,  0,    0,     0.169, 0,    0,     0.249, 0.1, -1.55, -0.8, -0.7, -0.6],
  xixi:   [0.466, 0,    0.02,  0,    0,    0.02, -0.06,  0,    0.004, 0.169, 0,    0.012, 0.249, 0.1, 0.02,  0.08, 0.08, 0.08],
  sacode: [0.462, 0,    0.02,  0,    0.04, 0.42, -0.10,  0,    0.018, 0.169, 0,    0.018, 0.249, 0.2, -0.30, 0, 0, 0],
  brinca: [0.478, -0.02, 0.50, 0.05, 0.08, -0.72, -0.10, 0.175, 0.014, 1.38,  0,    0.014, 0.249, 0.1, 0.10,  0.12, 0.12, 0.12],
};
const NP = POSES.pe.length;
/** Hind left, front left, hind right, front right: when each of them comes down, in parts of a stride. */
const PASSO = [0, 0.22, 0.5, 0.72], TROTE = [0, 0.5, 0.5, 1], GALOPE = [0.19, 0.69, 0.31, 0.81];
const CIMA = [B.thighL, B.armL, B.thighR, B.armR], CAUDA = [B.hair, B.lipL, B.lipR, B.lipU], ABANO = [0.3, 0.3, 0.36, 0.42];
const t3 = [0, 0, 0], q4 = [0, 0, 0, 1], c4 = [0, 0, 0, 1];

export class CaoAnim {
  r: Rig; pose: Pose = 'pe'; private p = [...POSES.pe]; t = Math.random() * 60; /** forward speed and turning speed, smoothed */ v = 0; yr = 0; /** where in the stride */ ph = Math.random(); private marcha = 0; private mt = 0; private mg = 0;
  /** how happy the tail is: 0 still … 1 happy … 1.5 the whole rear goes along */ abano = 0; private wag = 0; private wa = 0; /** 1 = tail between the legs, ears back */ medo = 0; private me = 0; /** ears laid back out of pleasure */ manso = 0; private ma = 0; /** the mouth hangs open, the tongue with it */ ofega = 0; private of = 0; /** 1 = eyes shut */ olhos = 0; private ol = 0; private pisca = 2;
  /** point it looks at, seen from the root */ look: number[] | null = null; private ly = 0; private lp = 0; private lw = 0; /** head to one side, radians */ tomba = 0; private to = 0; /** side of the leg that scratches or is lifted: 1 left, -1 right */ lado = 1; /** the ground under each paw, against the root */ solo = [0, 0, 0, 0]; private so = [0, 0, 0, 0]; /** how a bark goes through the body, 1 → 0 */ private lat = 0; /** collar on */ coleira = false; /** in the water: paddles, only the head shows */ nada = false;
  private snap = new Float32Array(NB * 4); private hipS = [0, 0, 0]; private sk = 0; private st = 1; private mole = 0; /** paws that are on the ground right now, for steps and dust */ pisou: (i: number) => void = () => {}; private no = [true, true, true, true];
  constructor(d: RigDef) { this.r = new Rig(d); }

  /** Barks once: the head goes up and forward, the mouth opens. */
  late() { this.lat = 1; }
  /** Changes the pose; onto the side and up again the whole body is turned over. */
  vai(p: Pose) { if (p === this.pose) return; if ((p === 'dorme') !== (this.pose === 'dorme')) this.ease(p === 'dorme' ? 0.9 : 0.55); this.pose = p; if (p === 'dorme') this.p = [...POSES.dorme]; else if (this.sk > 0) this.p = [...POSES[p]]; }
  /** At once, without passing through anything in between. */
  salta(p: Pose) { this.pose = p; this.p = [...POSES[p]]; this.sk = 0; }
  private ease(s: number) { const { W, d, q, hip } = this.r; for (let i = 0; i < NB; i++) { const p = d.par[i]; if (p < 0) for (let k = 0; k < 4; k++) this.snap[k] = W[k]; else { this.local(p, i); for (let k = 0; k < 4; k++) this.snap[i * 4 + k] = c4[k]; } } void q; for (let k = 0; k < 3; k++) this.hipS[k] = hip[k]; this.sk = 1; this.st = s; }
  /** Rotation of a bone against its parent, into c4. */
  private local(p: number, i: number) { const W = this.r.W; q4[0] = -W[p * 4]; q4[1] = -W[p * 4 + 1]; q4[2] = -W[p * 4 + 2]; q4[3] = W[p * 4 + 3]; qMul(c4, 0, q4, 0, W, i * 4); }

  update(dt: number, v: number, yr: number) {
    const r = this.r, d = r.d, R = d.rest, P = this.p, T = POSES[this.pose], t = (this.t += dt); const kp = damp(this.pose === 'pe' ? 5.5 : this.pose === 'brinca' || this.pose === 'coca' ? 7 : 4.2, dt); for (let i = 0; i < NP; i++) P[i] += (T[i] - P[i]) * kp;
    this.v += (v - this.v) * damp(10, dt); this.yr += (yr - this.yr) * damp(9, dt); const sp = Math.max(0, this.v), w0 = this.yr; for (let i = 0; i < 4; i++) this.so[i] += (this.solo[i] - this.so[i]) * damp(14, dt);
    // walk, trot or gallop, without wavering between two of them
    if (this.marcha === 0 && sp > 1.75) this.marcha = 1; else if (this.marcha === 1 && sp < 1.45) this.marcha = 0; else if (this.marcha === 1 && sp > 4.2) this.marcha = 2; else if (this.marcha === 2 && sp < 3.6) this.marcha = 1;
    this.mt += ((this.marcha > 0 ? 1 : 0) - this.mt) * damp(6, dt); this.mg += ((this.marcha === 2 ? 1 : 0) - this.mg) * damp(6, dt); const mt = this.mt, mg = this.mg, ve = Math.hypot(sp, w0 * 0.24), nada = this.nada;
    /* the length of a stride grows with the speed, as measured on animals of every size */ const L = nada ? 0.5 : Math.max(0.14, 1.08 * Math.pow((ve * ve) / 4.6 + 1e-4, 0.3)), du = Math.min(lerp(lerp(0.64, 0.45, mt), 0.27, mg), 0.44 / L), Ts = ve > 0.02 ? (du * L) / ve : 0, mv = smooth(0.03, 0.3, ve), ph = (this.ph = (this.ph + dt * (nada ? 1.7 : ve / L)) % 1);
    const S = (x: number) => Math.sin(x * TAU), C = (x: number) => Math.cos(x * TAU), quieto = 1 - mv, este = this.pose, sono = este === 'dorme';

    // ---- mood: tail, ears, eyes, tongue
    this.wa += (this.abano - this.wa) * damp(5, dt); this.me += (this.medo - this.me) * damp(6, dt); this.ma += (this.manso - this.ma) * damp(4, dt); this.of += (this.ofega - this.of) * damp(4, dt); this.to += (this.tomba - this.to) * damp(5, dt); this.lat = Math.max(0, this.lat - dt * 4.6); const wa = this.wa, me = this.me, late = Math.sin(Math.PI * Math.min(1, this.lat * 1.15)) * (this.lat > 0 ? 1 : 0); this.wag += dt * TAU * lerp(1.5, 3.7, Math.min(1, wa)); const reb = Math.max(0, wa - 0.55) * Math.sin(this.wag) * 0.11 * (este === 'senta' ? 0.4 : 1);
    this.pisca -= dt; if (this.pisca < -0.13) this.pisca = 1.5 + Math.random() * 4.5; this.ol += (Math.max(this.olhos, this.pisca < 0 ? 1 : 0) - this.ol) * damp(this.pisca < 0 ? 40 : 9, dt);

    // ---- trunk
    r.clear(); const ofg = this.of * Math.sin(t * TAU * 3.1) * 0.012, resp = (0.008 + 0.006 * (sono ? 1 : 0)) * Math.sin(t * TAU * (sono ? 0.28 : 0.42)), flex = mg * C(ph - 0.15), trote = mt * (1 - mg); let bob = mv * (-0.006 * (1 - mt) * C(2 * (ph - 0.33)) - 0.014 * trote * C(2 * (ph - 0.2)) + mg * 0.03 * S(ph - 0.42)), pitch = mv * mg * -0.1 * C(ph - 0.25), roll = mv * 0.03 * (1 - mt) * C(ph - 0.33), yaw = mv * -0.06 * (1 - mg) * C(ph);
    if (nada) { bob = 0.012 * S(ph); pitch = -0.3; roll = 0; } const sh = this.so, frente = (sh[1] + sh[3]) / 2, tras = (sh[0] + sh[2]) / 2, rampa = -Math.atan2(frente - tras, 0.42) * (sono ? 0 : 0.92); const giro = clamp(w0 * 0.1, -0.24, 0.24) * mv; let rola = 0; const treme = este === 'sacode' ? smooth(0, 0.25, t - this.t0) * (1 - smooth(1.05, 1.4, t - this.t0)) : 0, onda = (a: number, f: number) => treme * a * Math.sin(t * TAU * 4.4 - f); if (sono) rola = this.lado * 1.42; else if (este === 'xixi') rola = -this.lado * 0.15 * sat((P[1] + 1) * 1);
    r.hip[0] = mv * 0.008 * C(ph - 0.33) * (1 - mt); r.hip[1] = P[0] - R[1] + bob + tras - 0.03 * mg * mv - (este === 'pe' ? 0.045 * me : 0); r.hip[2] = P[1]; r.set(B.hips, P[2] + pitch + rampa - 0.2 * flex - (este === 'pe' ? 0.16 * me : 0), yaw + reb - giro * 0.3, rola + roll + onda(0.22, 2.4)); r.set(B.spine, P[3] + 0.21 * flex, -yaw * 0.6 - reb * 0.7 + giro + (sono ? -this.lado * 0.03 : 0), onda(0.2, 1.6)); r.set(B.chest, P[4] + 0.17 * flex + resp - 0.05 * late + (este === 'pe' ? 0.26 * me : 0), -yaw * 0.6 - reb * 0.5 + giro + (sono ? -this.lado * 0.05 : 0), onda(0.24, 0.8)); r.bone(B.hips); r.bone(B.spine); r.bone(B.chest);

    // ---- neck and head: towards what it looks at
    let wantY = 0, wantP = 0; const alvo = this.look; if (alvo && !sono) { const Pc = r.P, Wc = r.W; qRot(t3, 0, Wc, B.chest * 4, d.off[B.neck * 3], d.off[B.neck * 3 + 1] + 0.12, d.off[B.neck * 3 + 2] + 0.09); const x = alvo[0] - Pc[6] - t3[0], y = alvo[1] - Pc[7] - t3[1], z = alvo[2] - Pc[8] - t3[2]; q4[0] = -Wc[8]; q4[1] = -Wc[9]; q4[2] = -Wc[10]; q4[3] = Wc[11]; qRot(t3, 0, q4, 0, x, y, z); wantY = Math.atan2(t3[0], t3[2]); /* what is right behind it is not worth breaking one's neck for */ if (Math.abs(wantY) > 2.5) wantY = 0; wantY = clamp(wantY, -1.45, 1.45); wantP = clamp(Math.atan2(-t3[1], Math.hypot(t3[0], t3[2])), -0.95, 0.9); }
    const kl = damp(6.5, dt); this.lw += ((alvo && !sono ? 1 : 0) - this.lw) * damp(5, dt); this.ly += (wantY - this.ly) * kl; this.lp += (wantP - this.lp) * kl; const ly = this.ly, np = lerp(P[5], P[5] * 0.6 + 0.35 * this.lp, este === 'cheira' ? 0 : this.lw), hd = lerp(P[6] - (sono ? 0 : 0.5 * (P[2] + rampa)) * (este === 'pe' ? 1 : 0), this.lp - np, este === 'cheira' ? 0 : this.lw), fareja = este === 'cheira' ? 0.035 * Math.sin(t * TAU * 2.6) : 0;
    r.set(B.neck, np + mv * (0.05 * (1 - mt) * C(2 * (ph - 0.3)) + 0.02 * trote * C(2 * (ph - 0.28)) - 0.1 * mg * C(ph - 0.75)) - 0.13 * late - (sono ? 0 : 0.15 * mg), ly * 0.45 + giro * 1.4 + (sono ? -this.lado * 0.07 : 0) + (este === 'coca' ? this.lado * 0.35 : 0) + (este === 'cheira' ? 0.12 * Math.sin(t * 1.3) : 0), onda(0.34, 0.3)); r.set(B.head, hd - 0.02 * mv * C(2 * (ph - 0.3)) - 0.16 * late + fareja + ofg - (sono ? 0 : 0.1 * mg), ly * 0.52 + giro * 0.8, this.to + onda(0.52, 0) + (este === 'coca' ? -this.lado * 0.45 : 0));
    r.set(B.jaw, 0.36 * this.of + 0.62 * late - 0.02 + 0.03 * this.of * Math.sin(t * TAU * 3.1)); r.set(B.lids, 0.16 * this.of); r.mv[B.lids * 3 + 2] = 0.03 * this.of + 0.004 * this.of * Math.sin(t * TAU * 3.1); const orel = -(0.75 * me + 0.42 * this.ma + 0.3 * mg * mv) + 0.1 * late, cai = 0.12 * mv * (1 + mt) * C(2 * (ph - 0.45)) + onda(0.9, 0.5) * 0.7, mexe = quieto * 0.16 * Math.max(0, Math.sin(t * 0.7 + 1) - 0.82) * 5 * Math.sin(t * 9);
    r.set(B.browL, orel, 0, orel * 0.5 + mexe); r.set(B.browR, orel, 0, -orel * 0.5 + mexe * 0.4); r.set(B.idxL, cai + 0.2 * me, 0, onda(0.7, 0.9)); r.set(B.idxR, cai + 0.2 * me, 0, onda(0.7, 0.9)); const lid = lerp(0.02 + 0.32 * this.ma, 1.12, sat(this.ol)); r.set(B.idx2L, lid); r.set(B.idx2R, lid); const vira = clamp(ly * 0.12, -0.12, 0.12); r.set(B.eyeL, 0, vira); r.set(B.eyeR, 0, vira);
    // the tail: a whip, every joint a little later than the one before
    const chaoR = este === 'senta' || este === 'deita' || este === 'coca', alto = P[14] + 0.42 * sat(wa) * (chaoR ? 0.1 : 1) - 1.55 * me * (este === 'pe' ? 1 : 0.4) + 0.24 * mt * (1 - me), bate = Math.min(1.25, wa) * (1 - me); for (let i = 0; i < 4; i++) r.set(CAUDA[i], (i ? P[14 + i] + (chaoR ? 0 : 0.06 * sat(wa)) - 0.3 * me + 0.12 * mg * mv : alto) + mv * 0.03 * C(2 * ph - i * 0.16) * (1 + mt), ABANO[i] * bate * Math.sin(this.wag - i * 0.75) + quieto * (i ? 0.05 : 0.03) * Math.sin(t * 0.9 - i * 0.7) - giro * 0.5 + onda(0.4, 3 + i * 0.6), 0);
    if (sono) this.deitado(); r.fk(); if (!sono) this.pernas(dt, mv, ph, du, Ts, sp, w0, mt, mg, nada);
    if (this.sk > 0) this.mistura(dt); if (!this.coleira) { /* the collar of a dog that is nobody's stays inside of its chest */ const c = B.fin2L, W = r.W, Q = r.P; for (let k = 0; k < 4; k++) W[c * 4 + k] = W[B.chest * 4 + k]; qRot(t3, 0, W, B.chest * 4, 0, -0.045, 0.05); for (let k = 0; k < 3; k++) Q[c * 3 + k] = Q[B.chest * 3 + k] + t3[k]; }
  }
  /** when the present pose began, for those that end by themselves */ t0 = 0;

  /** Asleep, rolled up like a cinnamon bun: nose at the hind paws, the tail around it all. Now and then a paw runs in a dream. */
  private deitado() {
    const r = this.r, t = this.t, sonho = 0.2 * Math.max(0, Math.sin(t * 0.23) - 0.72) * 3.5 * Math.sin(t * 17), s = this.lado;
    for (let i = 0; i < 2; i++) { const a = i ? -1 : 1, em = a === s ? 1 : 0; r.set(i ? B.clavR : B.clavL, -0.1); r.set(i ? B.armR : B.armL, 0.34 - 0.16 * em, 0, a * (em ? -0.2 : -0.17)); r.set(i ? B.foreR : B.foreL, -1.42 + 0.22 * em + sonho * 0.4); r.set(i ? B.handR : B.handL, 0.85 + sonho); r.set(i ? B.fingR : B.fingL, 0.4); r.set(i ? B.thighR : B.thighL, -0.92 - 0.1 * em, 0, a * (em ? -0.12 : -0.05)); r.set(i ? B.shinR : B.shinL, 1.5 + sonho * 0.3); r.set(i ? B.footR : B.footL, -1.62); r.set(i ? B.toeR : B.toeL, 0.3); }
  }

  private pernas(dt: number, mv: number, ph: number, du: number, Ts: number, sp: number, w0: number, mt: number, mg: number, nada: boolean) {
    const r = this.r, d = r.d, R = d.rest, P = this.p, est = this.pose, t = this.t; void dt;
    for (let i = 0; i < 4; i++) {
      const tr = !(i & 1), a = i < 2 ? 1 : -1, up = CIMA[i], pe = up + 3, jn = up + 2, m0 = Math.hypot(d.off[pe * 3 + 1], d.off[pe * 3 + 2]), a0 = Math.atan2(d.off[pe * 3 + 2], -d.off[pe * 3 + 1]); let off = lerp(lerp(PASSO[i], TROTE[i], mt), GALOPE[i], mg);
      const f = (((ph - off) % 1) + 1) % 1, chao = f < du, u = chao ? f / du : (f - du) / (1 - du), q = chao ? u - 0.5 : 0.5 - (u * u * (3 - 2 * u)); let x = R[pe * 3] + a * (tr ? P[11] : P[8]), y = R[pe * 3 + 1], z = R[pe * 3 + 2] + (tr ? P[10] : P[7]);
      /* what the ground does under the paw while it stands on it */ const Dx = -w0 * z * Ts, Dz = (-sp + w0 * x) * Ts, amp = clamp(Math.abs(Dz) / 0.4, 0, 1.15) * mv, ergue = lerp(lerp(0.05, 0.075, mt), tr ? 0.09 : 0.12, mg) * smooth(0.05, 0.7, Math.hypot(sp, w0 * 0.3)); x = lerp(x, x * 0.72, mt * mv) + Dx * q * mv; z += Dz * q * mv + (tr ? 0.02 : -0.02) * mg * mv; let al = tr ? P[12] : P[9], dedo = 0; const ini = al + 0.12 * amp, fim = al - (tr ? 0.78 : 0.6) * amp;
      if (chao) { al = lerp(ini, fim, u * u); dedo = 0; y += 0.012 * amp * smooth(0.6, 1, u); } else { const s = Math.sin(Math.PI * Math.pow(u, 0.8)); al = lerp(fim, ini, smooth(0.25, 0.95, u)) - (tr ? 0.35 : 0.95) * s * amp; y += ergue * s + 0.012 * amp * (1 - u); dedo = 1.0 * amp * Math.sin(Math.PI * Math.pow(u, 0.55)); }
      if (nada) { const c = Math.sin((ph - off) * TAU), s = Math.cos((ph - off) * TAU); z = R[pe * 3 + 2] + (tr ? -0.05 : 0.06) + 0.12 * c; y = 0.1 + 0.07 * s; al = 0.2 - 0.6 * s; dedo = 0.4; }
      y += this.so[i]; let jo = P[13], cot = 0.12;
      if (tr && a === this.lado && est === 'xixi') { const k = smooth(0.1, 0.9, sat((P[11] - 0.002) / 0.0095)); x = lerp(x, a * 0.255, k); y = lerp(y, 0.315, k); z = lerp(z, -0.27, k); al = lerp(al, 0.95, k); dedo = 0.5 * k; jo = lerp(jo, 2.2, k); }
      if (tr && a === this.lado && est === 'coca') { const k = smooth(0, 0.35, t - this.t0), c = Math.sin(t * TAU * 5.2); x = lerp(x, a * 0.104, k); y = lerp(y, 0.375 + 0.022 * c, k); z = lerp(z, 0.095 + 0.03 * c, k); al = lerp(al, 2.25, k); dedo = -1.2 * k; jo = lerp(jo, 1.5, k); }
      if (!tr) { const cl = up - 1; r.set(cl, clamp(-1.15 * (z - R[pe * 3 + 2]), -0.34, 0.3) * (est === 'deita' ? 0.4 : 1) + (est === 'senta' || est === 'coca' ? 0.3 : 0)); r.bone(cl); r.bone(up); cot = est === 'deita' || est === 'brinca' ? 0.5 : 0.1; }
      const ox = 0, oy = m0 * Math.cos(al), oz = -m0 * Math.sin(al); r.ik(up, x + ox, y + oy, z + oz, tr ? a * jo : a * cot, 0, tr ? 1 : -1); qAxis(r.W, jn * 4, 1, 0, 0, a0 - al); qRot(t3, 0, r.W, jn * 4, d.off[pe * 3], d.off[pe * 3 + 1], d.off[pe * 3 + 2]); for (let k = 0; k < 3; k++) r.P[pe * 3 + k] = r.P[jn * 3 + k] + t3[k]; qAxis(r.W, pe * 4, 1, 0, 0, dedo); if (chao !== this.no[i]) { this.no[i] = chao; if (chao && mv > 0.4) this.pisou(i); }
    }
  }
  /** Fades from the body as it was when the pose changed. */
  private mistura(dt: number) {
    this.sk = Math.max(0, this.sk - dt / this.st); const k = this.sk * this.sk * (3 - 2 * this.sk), r = this.r, S = this.snap, q = r.q; if (k <= 0) return; const loc = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) { const p = r.d.par[i]; if (p < 0) for (let j = 0; j < 4; j++) loc[j] = r.W[j]; else { this.local(p, i); for (let j = 0; j < 4; j++) loc[i * 4 + j] = c4[j]; } }
    for (let i = 0; i < NB * 4; i += 4) { const s = loc[i] * S[i] + loc[i + 1] * S[i + 1] + loc[i + 2] * S[i + 2] + loc[i + 3] * S[i + 3] < 0 ? -1 : 1; let l = 0; for (let j = 0; j < 4; j++) { q[i + j] = lerp(loc[i + j], S[i + j] * s, k); l += q[i + j] * q[i + j]; } l = 1 / Math.sqrt(l); for (let j = 0; j < 4; j++) q[i + j] *= l; } for (let j = 0; j < 3; j++) r.hip[j] = lerp(r.hip[j], this.hipS[j], k); r.fk();
  }
}

import { DynamicDrawUsage, InstancedBufferAttribute } from 'three';
import type { Auto } from '../actors/auto.ts';
import type { Person } from '../actors/person.ts';
import type { Player } from '../actors/player.ts';
import { clamp, smooth } from '../core/math.ts';
import type { Bike } from '../physics/bike.ts';
import type { Car } from '../physics/car.ts';
import { CELL, N, X0, Z0 } from './map.ts';

type Marca = { x: number; z: number; t: number };
type Contato = Marca & { y: number; quadro: number };

/** Local index into the exact jittered roots. Only the few subcells swept
 * by a step or tyre need CPU work. A mark follows its world key across
 * camera-cell changes and the shader handles recovery after contact. */
export class RastroGrama {
  readonly dobra: InstancedBufferAttribute;
  private readonly indice: Int32Array;
  private readonly lado: number;
  private readonly passos: number;
  private readonly marcas = new Map<number, Marca>();
  private readonly anteriores = new WeakMap<object, Contato[]>();
  private quadro = 0;
  private tempo = 0;
  private limpeza = 0;
  private inicio = Infinity;
  private fim = -1;

  constructor(lado: number, porCelula: number) {
    this.lado = lado;
    this.passos = porCelula;
    this.indice = new Int32Array(lado * lado).fill(-1);
    this.dobra = new InstancedBufferAttribute(new Float32Array(lado * lado * 3), 3).setUsage(DynamicDrawUsage);
  }

  remontar() {
    this.indice.fill(-1);
    this.dobra.clearUpdateRanges();
    this.inicio = 0;
    this.fim = -1;
  }

  raiz(ix: number, iz: number, i: number) {
    this.indice[(iz % this.lado) * this.lado + ix % this.lado] = i;
    const r = this.marcas.size ? this.marcas.get(iz * N * this.passos + ix) : undefined;
    if (r) this.dobra.setXYZ(i, r.x, r.z, r.t);
    else this.dobra.setXYZ(i, 0, 0, 0);
    this.fim = i;
  }

  private tocar(raizes: InstancedBufferAttribute, dono: object, roda: number,
    x: number, y: number, z: number, raio: number, forca: number) {
    let pts = this.anteriores.get(dono);
    if (!pts) this.anteriores.set(dono, pts = []);
    const atual = pts[roda] ??= { x, y, z, quadro: -1, t: this.tempo };
    const dt = this.tempo - atual.t;
    // A jump, warp or a frame off the ground must not cut a trail across
    // the field. Otherwise use a capsule so fast wheels never leave dots.
    const ligar = atual.quadro === this.quadro - 1 && dt >= 0 && dt < .28 &&
      Math.hypot(x - atual.x, z - atual.z) < .42 + dt * (roda ? 138 : 12);
    const ax = ligar ? atual.x : x, az = ligar ? atual.z : z, ay = ligar ? atual.y : y;
    atual.x = x; atual.y = y; atual.z = z; atual.t = this.tempo; atual.quadro = this.quadro;
    const dx = x - ax, dz = z - az, d2 = dx * dx + dz * dz;
    const { passos, lado, indice, dobra } = this, k = passos / CELL;
    const x0 = Math.max(0, Math.floor((Math.min(ax, x) - raio - X0) * k));
    const z0 = Math.max(0, Math.floor((Math.min(az, z) - raio - Z0) * k));
    const x1 = Math.min(N * passos - 1, Math.floor((Math.max(ax, x) + raio - X0) * k));
    const z1 = Math.min(N * passos - 1, Math.floor((Math.max(az, z) + raio - Z0) * k));
    const passo = (roda ? .72 : .26) / Math.max(.02, Math.sqrt(d2));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const n = indice[(j % lado) * lado + i % lado];
      if (n < 0) continue;
      const px = raizes.getX(n) - ax, pz = raizes.getZ(n) - az;
      const u = clamp((dx * px + dz * pz) / Math.max(d2, 1e-8), 0, 1);
      const a = px - dx * u, b = pz - dz * u, rr = a * a + b * b;
      // Reject a different level, e.g. a vehicle on a bridge above a lawn.
      if (rr >= raio * raio || Math.abs(raizes.getY(n) - ay - (y - ay) * u) > .39) continue;
      const pressao = forca * smooth(raio * raio, .012, rr);
      const chave = j * N * passos + i;
      let r = this.marcas.get(chave);
      if (r && pressao < Math.hypot(r.x, r.z) * (1 - smooth(.04, .32, this.tempo - r.t))) continue;
      if (!r) this.marcas.set(chave, r = { x: 0, z: 0, t: 0 });
      const vx = a / raio + dx * passo, vz = b / raio + dz * passo;
      const peso = pressao / Math.max(.055, Math.hypot(vx, vz));
      r.x = vx * peso; r.z = vz * peso; r.t = this.tempo;
      dobra.setXYZ(n, r.x, r.z, r.t);
      this.inicio = Math.min(this.inicio, n);
      this.fim = Math.max(this.fim, n);
    }
  }

  atualizar(t: number, raizes: InstancedBufferAttribute, alcance: number,
    jogador: Pick<Player, 'me' | 'walker'>, pessoas: readonly Person[], autos: readonly Auto[]) {
    this.tempo = t;
    this.quadro++;
    if (t >= this.limpeza) {
      for (const [k, r] of this.marcas) if (t - r.t > 1) this.marcas.delete(k);
      this.limpeza = t + 1;
    }
    for (const p of pessoas) {
      if (p.gone || p.hidden || p.auto || p.dist > alcance || (p === jogador.me && jogador.walker.mode !== 'chao')) continue;
      this.tocar(raizes, p, 0, p.p.x, p.p.y, p.p.z, .55, .77);
    }
    for (const a of autos) {
      if (a.gone || a.dist > alcance + 5 || !a.v.ground || (a.kind !== 'carro' && a.kind !== 'moto')) continue;
      // Use the suspension's actual contact patch. A lifted wheel must
      // leave no trace, even when the other wheels support the vehicle.
      const { wheels } = a.v as Bike | Car;
      for (let i = 0; i < wheels.length; i++) {
        const w = wheels[i];
        if (w.touch) this.tocar(raizes, a, i + 1, w.p.x, w.p.y, w.p.z, .23 + w.d.w * .61, .98);
      }
    }
    if (this.fim >= this.inicio) {
      this.dobra.addUpdateRange(3 * this.inicio, 3 * (this.fim + 1 - this.inicio));
      this.dobra.needsUpdate = true;
    }
    this.inicio = Infinity;
    this.fim = -1;
  }
}

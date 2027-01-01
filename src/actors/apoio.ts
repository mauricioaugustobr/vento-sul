// A foot samples the surface below its own contact point, including on a turn.
import { clamp, damp } from '../core/math.ts';
import type { Phys, Vec } from '../physics/world.ts';
import { qMul } from './rig.ts';

const inclina = [0, 0, 0, 1];

/** Filter ankle orientation separately for each leg. Store the last measured
 * tangent plane in world space so a nearby pedestrian can reuse it briefly. */
class Plano {
  x = 0; z = 0; y = 0;
  dx = 0; dz = 0;
  px = 0; py = 0; pz = 0;
  gx = 0; gz = 0;
  tempo = 0;

  altura(x: number, z: number) {
    return this.y + this.dx * (x - this.x) + this.dz * (z - this.z);
  }

  /** Shortest rotation taking up into the local surface normal (-dx,1,-dz).
   * Pre-multiply so the original heel strike, toe-off and yaw are preserved. */
  alinhar(W: Float32Array, e: number) {
    const sq = this.dx * this.dx + this.dz * this.dz;
    if (sq < .000004) return;
    const l = Math.sqrt(1 + sq), f = 1 / Math.sqrt(2 * l * (1 + l));
    inclina[0] = -this.dz * f; inclina[2] = this.dx * f; inclina[3] = (1 + l) * f;
    qMul(W, e, inclina, 0, W, e);
  }
}

export class Apoio {
  private readonly pes = [new Plano(), new Plano()];
  private readonly mundo: Pick<Phys, 'ray'>;
  private readonly origem: Vec;
  private readonly grupos: number;
  private c = 1; private s = 0;
  private peso = 1; private jogador = false;

  constructor(mundo: Pick<Phys, 'ray'>, origem: Vec, grupos: number) {
    this.mundo = mundo; this.origem = origem; this.grupos = grupos;
  }

  preparar(yaw: number, peso: number, jogador: boolean) {
    this.c = Math.cos(yaw); this.s = Math.sin(yaw);
    this.peso = peso; this.jogador = jogador;
  }

  medir(i: number, x: number, z: number, dt: number) {
    const f = this.pes[i], o = this.origem, s = this.s, c = this.c;
    const X = o.x + x * c + z * s, Z = o.z - x * s + z * c;
    if (this.jogador || (f.tempo -= dt) <= 0 || (X - f.px) ** 2 + (Z - f.pz) ** 2 > .04) {
      // One ray per foot on the player. Nearby pedestrians reuse the plane
      // for up to 100 ms, or until the foot has moved 20 cm.
      const hit = this.mundo.ray(X, o.y + .40, Z, 0, -1, 0, .75, this.grupos);
      f.px = X; f.pz = Z; f.tempo = .10;
      if (hit && hit.ny > .65 && hit.y - o.y < .32) {
        f.py = hit.y;
        const k = 1 / Math.max(hit.ny, Math.hypot(hit.nx, hit.nz) / .44);
        f.gx = -hit.nx * k; f.gz = -hit.nz * k;
      } else {
        f.py = o.y; f.gx = f.gz = 0;
      }
    }
    const h = f.py - o.y + f.gx * (X - f.px) + f.gz * (Z - f.pz);
    const k = damp(19, dt);
    f.y += (clamp(h, -.22, .24) * this.peso - f.y) * damp(28, dt);
    f.x = x; f.z = z;
    f.dx += ((f.gx * c - f.gz * s) * this.peso - f.dx) * k;
    f.dz += ((f.gx * s + f.gz * c) * this.peso - f.dz) * k;
    return f;
  }
}

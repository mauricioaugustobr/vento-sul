// Light inside the great halls of a city: as long as the camera is in one of them its box has a light of its own, the way the clinics and the supermarket have.
import type { Vector3, Vector4 } from 'three';
import { hypot } from '../core/math.ts';
import { U } from '../gfx/materials.ts';
import { CIDADE } from '../world/map.ts';
import type { Game } from './game.ts';

export class Salas {
  g: Game; private acesa = false;
  constructor(g: Game) { this.g = g; }
  update() {
    const g = this.g, Q = U.uInQ.value as Vector4; if (g.predios.casa) { this.acesa = false; return; } const c = g.cam.pos, S = CIDADE.salas?.find((s) => hypot(c.x - s.x, c.z - s.z) < s.raio && Math.abs(c.y - s.y) < s.q[1]);
    if (!S) { if (this.acesa) { Q.set(0, 0, 0, 0); this.acesa = false; } return; }
    const e = (0.94 / Math.max(0.3, g.expo)) * g.apagao.claridade(S.x, S.z), k = S.cor ?? [1, 1, 1]; (U.uInP.value as Vector4).set(S.x, S.y, S.z, Math.cos(S.r)); Q.set(S.q[0], S.q[1], S.q[2], Math.sin(S.r)); (U.uInA.value as Vector3).set(e * k[0], e * k[1], e * k[2]); this.acesa = true;
  }
}

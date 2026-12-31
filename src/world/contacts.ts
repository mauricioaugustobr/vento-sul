import { Buckets, smooth } from '../core/math.ts';
import { Contact } from '../gfx/contact.ts';
import { PALMEIRAS } from '../gfx/inteiros.ts';
import type { Inst } from './layout.ts';
import { PREDIOS } from './predios.ts';
import type { Terrain } from './terrain.ts';

// The footprint at the base, not the bounding box of the whole model.
type Foot = readonly [width: number, depth: number, softness: number, opacity: number];
const trunk: Foot = [.16, .16, .73, .64];
const palm: Foot = [.115, .115, .59, .68];
const bush: Foot = [.35, .33, .63, .47];
const post: Foot = [.08, .08, .42, .63];
const small: Foot = [.12, .12, .32, .52];
const feet: Record<string, Foot> = {
  poste: post, poste_s: post, lanterna: post, semaforo: post, guardasol: [.04, .04, .29, .52],
  banco: [.67, .17, .48, .48], mesa: [.37, .35, .42, .4], cadeira: [.18, .18, .29, .35],
  lixeira: small, hidrante: small, orelhao: small, vaso: small, fradinho: small, cone: small,
  barril: [.24, .24, .32, .58], caixa: [.27, .22, .3, .56], jardineira: [.76, .24, .42, .53],
};
const trees = /^(arv_|arauc|banana|macieira|juazeiro|cipreste|platano|ipe_|sama|cer_|caju|seca_|mangue|mata_)/;
const bushes = /^(flor_|mato_|restinga|hort_|videira)/;
const cactus = /^(cacto_|xique)/;
function foot(name: string): Foot | undefined {
  if (feet[name]) return feet[name];
  if (PALMEIRAS.test(name) || cactus.test(name)) return palm;
  if (trees.test(name)) return trunk;
  if (bushes.test(name)) return bush;
}

export interface Placed {
  items: Inst[];
  slot: Int32Array;
  hidden: Uint8Array;
}

/** One instanced draw for all nearby points of contact, including on the low preset. */
export class SceneryContacts {
  readonly shadow: Contact;
  private grid = new Buckets<number>(24);
  private solid: Placed;
  private plants: Placed;
  private terrain: Pick<Terrain, 'y'>;
  private radius: number;

  constructor(solid: Placed, plants: Placed, terrain: Pick<Terrain, 'y'>, small: boolean) {
    this.solid = solid;
    this.plants = plants;
    this.terrain = terrain;
    this.radius = small ? 26 : 44;
    this.shadow = new Contact(small ? 100 : 260);
    // A signed index avoids another object per tree. Slots can be hidden
    // after a collision, so visibility is always read from the live batch.
    solid.items.forEach((p, i) => {
      const building = PREDIOS[p.n];
      if (foot(p.n) || (building && building.est !== 'pilotis' && building.uso !== 'navio')) this.grid.add(p.x, p.z, i);
    });
    plants.items.forEach((p, i) => { if (foot(p.n)) this.grid.add(p.x, p.z, ~i); });
  }

  update(eye: { x: number; y: number; z: number }) {
    const r = this.radius, shadow = this.shadow, ter = this.terrain;
    shadow.begin();
    this.grid.near(eye.x, eye.z, r, key => {
      const group = key < 0 ? this.plants : this.solid, i = key < 0 ? ~key : key;
      if (group.hidden[group.slot[i]]) return;
      const obj = group.items[i], { x, z, s } = obj;
      const d2 = (x - eye.x) ** 2 + (obj.y - eye.y) ** 2 + (z - eye.z) ** 2;
      if (d2 >= r * r) return;
      const fade = 1 - smooth(r * .52, r, Math.sqrt(d2));
      const building = key >= 0 && PREDIOS[obj.n];
      if (building) {
        // Narrow strips along the exterior walls leave the lobby floor free.
        const a = Math.cos(obj.r), b = Math.sin(obj.r);
        const w = building.w * s * .5, d = building.d * s * .5, zc = building.zc * s;
        for (const sign of [-1, 1]) {
          const end = zc + sign * d;
          shadow.add(x + b * end, obj.y + .004, z + a * end, w - .26, .07, obj.r, .99, .40 * fade);
          shadow.add(x + b * zc + a * w * sign, obj.y + .004, z + a * zc - b * w * sign, .07, d - .26, obj.r, .99, .40 * fade);
        }
        return;
      }
      const [w, h, soft, strength] = foot(obj.n)!;
      const k = strength * fade;
      // Trees are planted a little below grade. On a hillside the patch
      // must follow the soil, whereas a kerb or deck has its own elevation.
      let y = obj.y, gx = obj.gx ?? 0, gz = obj.gz ?? 0;
      if (key < 0 || obj.n === 'guardasol' || cactus.test(obj.n)) {
        const ground = ter.y(x, z);
        if (y <= ground + .05 && y >= ground - .75) {
          y = ground;
          gx = ter.y(x + .5, z) - ter.y(x - .5, z);
          gz = ter.y(x, z + .5) - ter.y(x, z - .5);
        }
      }
      shadow.add(x, y + .006, z, w * s, h * s, obj.r, soft * s, k, -gx, -gz);
    });
    shadow.flush();
  }
}

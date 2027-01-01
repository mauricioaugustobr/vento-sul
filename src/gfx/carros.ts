// Only the nearest cars need interiors. The shared wheel meshes and all
// far bodies stay in the original two batches for the whole session.
import { APARELHO } from '../core/aparelho.ts';
import { url } from '../core/assets.ts';
import { LOD, type PoolItem, type Slots, type SlotSize } from './batch.ts';
import type { Fleet, Look } from './fleet.ts';
import { parseGLB, type Geo, type Malha } from './glb.ts';
import { prepararCabines } from './parabrisa.ts';

interface Slot { id: string; keys: string[]; last: number }
type Load = (id: string, full?: boolean) => Promise<Geo[]>;
async function load(id: string, full = false) {
  const r = await fetch(url(`${APARELHO.movel && !full ? 'm/' : ''}v/${id}.glb`));
  if (!r.ok) throw new Error(`${id}: ${r.status}`);
  return parseGLB(await r.arrayBuffer(), true);
}

const maxSize = (a: SlotSize, b: SlotSize) => {
  a.nv = Math.max(a.nv, b.nv); a.ni = Math.max(a.ni, b.ni); a.n = Math.max(a.n, b.n);
};

export class CarDetails {
  looks = new Set<Look>();
  solid: Slots;
  clear: Slots;
  private slots: Slot[] = [];
  private driver?: Slot;
  private pending = new Map<string, Geo[] | null>();
  private retry = new Map<string, number>();
  private frame = 0;
  private load: Load;
  private mobile: boolean;

  constructor(cars: Map<string, Geo>, mobile = APARELHO.movel, fetchModel: Load = load, capacity = mobile ? 5 : 10) {
    this.mobile = mobile;
    this.load = fetchModel;
    this.solid = { nv: 0, ni: 0, n: 0, capacity };
    this.clear = { ...this.solid };
    for (const car of cars.values()) {
      const m = mobile ? car.ex.celular : car.ex.perto;
      if (!m) continue;
      maxSize(this.solid, m.corpo);
      maxSize(this.clear, m.vidro);
    }
    if (this.solid.n) for (let i = 0; i < capacity; i++) this.slots.push({ id: '', keys: [], last: -1 });
  }

  /** Called before allocating the fleet. A close-up must not promote every
   * parked copy of the same model or change the size of the traffic slots. */
  reserveDriver(cars: Map<string, Geo>) {
    if (!this.mobile || !this.solid.n) return;
    const body = { nv: 0, ni: 0, n: 0 }, glass = { ...body };
    for (const car of cars.values()) {
      const m = car.ex.perto ?? car.ex.motorista;
      if (!m) continue;
      maxSize(body, m.corpo);
      maxSize(glass, m.vidro);
    }
    if (!body.n) return;
    this.solid.driver = body;
    this.clear.driver = glass;
    this.driver = { id: '', keys: [], last: -1 };
  }

  modelKey(id: string, hero: boolean) {
    return hero && this.driver?.id === '@' + id ? this.driver.id : id;
  }

  track(look: Look, cars: Map<string, Geo>) {
    // Original models already have their medium body in the startup file.
    if (cars.get(look.id + '/body.2')?.ex.perto ||
        (look.hero && this.driver && cars.get(look.id + '/body.1')?.ex.motorista)) this.looks.add(look);
  }

  private install(f: Fleet, id: string, parts: Geo[], slot: Slot) {
    const full = slot === this.driver;
    const solid: PoolItem[] = [], clear: PoolItem[] = [];
    for (const g of parts) {
      if (g.lod === 2 || (this.mobile && !full && !g.lod && g.name !== 'volante')) continue;
      (g.name.includes('glass') ? clear : solid).push({ key: `${id}/${g.name}.${g.lod}`, g });
    }
    const i = full ? this.slots.length : this.slots.indexOf(slot), old = slot.id;
    // An old or interrupted download can be out of step with the
    // silhouette file. Never leave a half-written slot on screen.
    try {
      if (!solid.some(p => p.g.name === 'body' && p.g.lod === 1) ||
          (full && !solid.some(p => p.g.name === 'body' && p.g.lod === 0))) throw new Error('sem carroceria');
      prepararCabines(solid, clear);
      f.body.pool.replace!(i, solid);
      f.glass.pool.replace?.(i, clear);
    } catch (e) {
      f.body.pool.replace!(i, []);
      f.glass.pool.replace?.(i, []);
      this.retry.set(id, this.frame + 600);
      console.warn('veículo', id, e);
      id = ''; solid.length = clear.length = 0;
    }
    for (const key of slot.keys) f.geo.delete(key);
    slot.keys = [];
    for (const { key, g } of [...solid, ...clear]) {
      (g as Partial<Malha>).fim?.();
      f.geo.set(key, g); slot.keys.push(key);
    }
    slot.id = id; slot.last = this.frame;
    // Parked cars do not receive pose updates, so refresh them too.
    for (const look of this.looks) {
      if (full && !look.hero) continue;
      const key = full ? '@' + look.id : look.id;
      if (key === old || key === id) look.rebuild();
    }
  }

  update(f: Fleet) {
    if (!this.slots.length || (!this.looks.size && !this.pending.size)) return;
    this.frame++;
    const nearest = new Map<string, number>();
    let driver = '';
    for (const a of this.looks) {
      if (!a.visible) continue;
      if (this.driver && a.hero) {
        if ((this.retry.get('@' + a.id) ?? 0) <= this.frame) {
          driver = '@' + a.id;
          // Keep an existing body on screen during the upgrade, but avoid
          // starting a second download just for the lower level of detail.
          if (this.driver.id === driver || (!this.pending.has(a.id) && !this.slots.some(s => s.id === a.id))) continue;
        }
        if (!f.geo.get(a.id + '/body.2')?.ex.perto) continue;
      }
      const d = a.hero ? -1 : a.distance;
      if (d <= 40 * LOD.scale + 14 && d < (nearest.get(a.id) ?? Infinity)) nearest.set(a.id, d);
    }
    // A few metres of hysteresis keep two cars at the cutoff from
    // trading places every frame. The player's car always wins.
    for (const { id } of this.slots) {
      const d = nearest.get(id);
      if (d !== undefined && d > 0) nearest.set(id, Math.max(0, d - 5));
    }
    const wanted = new Set<string>();
    if (driver && driver !== this.driver?.id) wanted.add(driver);
    for (const [id] of [...nearest].sort((a, b) => a[1] - b[1]).slice(0, this.slots.length)) wanted.add(id);
    let free: Slot | undefined;
    for (const slot of this.slots) {
      if (wanted.delete(slot.id)) slot.last = this.frame;
      else if (!free || !slot.id || (free.id && slot.last < free.last)) free = slot;
    }
    for (const [id, data] of this.pending) if (data && !wanted.has(id)) this.pending.delete(id);
    for (const id of wanted) {
      const data = this.pending.get(id);
      const slot = id === driver ? this.driver : free;
      if (data && slot) {
        this.pending.delete(id);
        this.install(f, id, data, slot);
        free = undefined; // one upload per frame
      } else if (data === undefined && this.pending.size < 3 && (this.retry.get(id) ?? 0) <= this.frame) {
        this.pending.set(id, null);
        const request = id === driver ? this.load(id.slice(1), true) : this.load(id);
        request.then(parts => this.pending.set(id, parts), e => {
          this.pending.delete(id); this.retry.set(id, this.frame + 600);
          console.warn('veículo', id, e);
        });
      }
    }
  }
}

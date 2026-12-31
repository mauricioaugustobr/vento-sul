// Only the nearest cars need interiors. The shared wheel meshes and all
// far bodies stay in the original two batches for the whole session.
import { APARELHO } from '../core/aparelho.ts';
import { url } from '../core/assets.ts';
import { LOD, type PoolItem, type SlotSize } from './batch.ts';
import type { Fleet, Look } from './fleet.ts';
import { parseGLB, type Geo, type Malha } from './glb.ts';

interface Slot { id: string; keys: string[]; last: number }
type Load = (id: string) => Promise<Geo[]>;
async function load(id: string) {
  const r = await fetch(url(`${APARELHO.movel ? 'm/' : ''}v/${id}.glb`));
  if (!r.ok) throw new Error(`${id}: ${r.status}`);
  return parseGLB(await r.arrayBuffer(), true);
}

const maxSize = (a: SlotSize, b: SlotSize) => {
  a.nv = Math.max(a.nv, b.nv); a.ni = Math.max(a.ni, b.ni); a.n = Math.max(a.n, b.n);
};

export class CarDetails {
  looks = new Set<Look>();
  solid: SlotSize & { capacity: number };
  clear: SlotSize & { capacity: number };
  private slots: Slot[] = [];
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

  private install(f: Fleet, id: string, parts: Geo[], slot: Slot) {
    const solid: PoolItem[] = [], clear: PoolItem[] = [];
    for (const g of parts) {
      if (g.lod === 2 || (this.mobile && !g.lod && g.name !== 'volante')) continue;
      (g.name.includes('glass') ? clear : solid).push({ key: `${id}/${g.name}.${g.lod}`, g });
    }
    const i = this.slots.indexOf(slot), old = slot.id;
    // An old or interrupted download can be out of step with the
    // silhouette file. Never leave a half-written slot on screen.
    try {
      if (!solid.some(p => p.g.name === 'body' && p.g.lod === 1)) throw new Error('sem carroceria');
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
    for (const look of this.looks) if (look.id === old || look.id === id) look.rebuild();
  }

  update(f: Fleet) {
    if (!this.slots.length || (!this.looks.size && !this.pending.size)) return;
    this.frame++;
    const nearest = new Map<string, number>();
    for (const a of this.looks) {
      if (!a.visible) continue;
      const d = a.hero ? -1 : a.distance;
      if (d <= 40 * LOD.scale + 14 && d < (nearest.get(a.id) ?? Infinity)) nearest.set(a.id, d);
    }
    // A few metres of hysteresis keep two cars at the cutoff from
    // trading places every frame. The player's car always wins.
    for (const { id } of this.slots) {
      const d = nearest.get(id);
      if (d !== undefined && d > 0) nearest.set(id, Math.max(0, d - 5));
    }
    const wanted = new Set([...nearest].sort((a, b) => a[1] - b[1]).slice(0, this.slots.length).map(([id]) => id));
    let free: Slot | undefined;
    for (const slot of this.slots) {
      if (wanted.delete(slot.id)) slot.last = this.frame;
      else if (!free || !slot.id || (free.id && slot.last < free.last)) free = slot;
    }
    for (const [id, data] of this.pending) if (data && !wanted.has(id)) this.pending.delete(id);
    for (const id of wanted) {
      const data = this.pending.get(id);
      if (data && free) {
        this.pending.delete(id);
        this.install(f, id, data, free);
        free = undefined; // one upload per frame
      } else if (data === undefined && this.pending.size < 3 && (this.retry.get(id) ?? 0) <= this.frame) {
        this.pending.set(id, null);
        this.load(id).then(parts => this.pending.set(id, parts), e => {
          this.pending.delete(id); this.retry.set(id, this.frame + 600);
          console.warn('veículo', id, e);
        });
      }
    }
  }
}

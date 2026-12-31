// Public steps follow the reserved alleys. All dimensions, including texture coordinates, are in metres.
import { Buckets, hypot, lerp, obbHit, smooth, type Obb, type V2 } from '../core/math.ts';
import { T, type Ground } from './ground.ts';
import type { Layout, Strip } from './layout.ts';
import { PREFABS } from './prefabs.ts';

interface Section {
  l: V2; r: V2;
  s: number; // distance along the alley
  low: number; // lowest point of the ground under this section
  y: number;
}
type Side = 'l' | 'r';
interface Step { from: Section; to: Section; y: number }

const RISE = .19, SAMPLE = .046;

/** Reuse each cross-section on both sides of a joint, including around a bend.
 * Clip the full width against roads and walks before deciding where to put steps. */
export function escadaria(g: Ground, lay: Layout, strip: Strip) {
  const { p, w } = strip;
  const sections = p.map(([x, z], i) => {
    const a = p[Math.max(i - 1, 0)], b = p[Math.min(i + 1, p.length - 1)];
    const k = w / (2 * (hypot(b[0] - a[0], b[1] - a[1]) || 1));
    const dx = (b[1] - a[1]) * k, dz = (a[0] - b[0]) * k;
    return [[x + dx, z + dz], [x - dx, z - dz]] as [V2, V2];
  });
  let run: Section[] = [], start = 0;
  const finish = () => {
    if (run.length && run[run.length - 1].s - run[0].s > 1.5) flight(g, lay, run);
    run = [];
  };
  for (let i = 1; i < p.length; i++) {
    const len = hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const n = Math.round(len / SAMPLE);
    if (!n) continue;
    for (let j = i === 1 ? 0 : 1; j <= n; j++) {
      const t = j / n, at = (a: V2, b: V2): V2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      const l = at(sections[i - 1][0], sections[i][0]), r = at(sections[i - 1][1], sections[i][1]);
      if (lay.roadDist(...l) < .06 || lay.roadDist(...r) < .06 || lay.roadDist(...at(p[i - 1], p[i])) < .06) {
        if (run.length) finish();
        continue;
      }
      let low = Infinity, high = -Infinity;
      for (let k = 0; k <= 8; k++) {
        const h = lay.ter.y(lerp(l[0], r[0], k / 8), lerp(l[1], r[1], k / 8));
        low = Math.min(low, h); high = Math.max(high, h);
      }
      run.push({ l, r, s: start + len * t, low, y: high + .055 });
    }
    start += len;
  }
  finish();
}

function flight(g: Ground, lay: Layout, a: Section[]) {
  const end = a.length - 1;
  const inset = (q: Section) => Math.min(q.s - a[0].s, a[end].s - q.s);
  // Give pedestrians a landing about every six metres where the hill allows it.
  for (let i = 125; i < end - 40; i += 125) {
    if (Math.abs(a[i + 20].y - a[i - 20].y) > 1.18) continue;
    let h = -Infinity;
    for (let j = i - 9; j <= i + 9; j++) h = Math.max(h, a[j].y);
    for (let j = i - 9; j <= i + 9; j++) a[j].y = h;
  }
  // At a crest the two flights share the highest tread. Give that tread
  // room on both sides before limiting the slope of the approaches.
  for (let i = 1; i < end; i++) {
    if (a[i].y > a[i - 1].y && a[i].y >= a[i + 1].y) {
      let j = i;
      while (j < end && a[j + 1].y === a[i].y) j++;
      if (j < end && a[j + 1].y < a[i].y && j - i < 2) a[i - 1].y = a[j + 1].y = a[i].y;
      i = j;
    }
  }
  // Bridge short steep cuts with retaining walls. Spreading the rise over at
  // least four samples keeps adjacent treads distinct even on the steepest runs.
  const limit = (i: number, j: number) => { a[i].y = Math.max(a[i].y, a[j].y - RISE / 4); };
  for (let i = 1; i <= end; i++) limit(i, i - 1);
  for (let i = end - 1; i >= 0; i--) limit(i, i + 1);
  const base = Math.min(a[0].y, a[end].y);
  for (const q of a) q.y = base + Math.ceil((q.y - base) / RISE - 1e-7) * RISE;

  // One level per interval, always on the high side of the terrain. Join
  // equal intervals into a single slab, retaining vertices on long bends.
  const steps: Step[] = [];
  for (let i = 0; i < end; i++) {
    const y = Math.max(a[i].y, a[i + 1].y), prev = steps[steps.length - 1];
    const maxLen = inset(a[i]) < 1.6 ? .32 : 1.8;
    // Never leave a narrow sliver at the end of a split landing.
    const split = prev && a[i].s - prev.from.s >= maxLen && i + 4 <= end &&
      a[i + 1].y === y && a[i + 2].y === y && a[i + 3].y === y && a[i + 4].y === y;
    if (prev && prev.y === y && !split) prev.to = a[i + 1];
    else steps.push({ from: a[i], to: a[i + 1], y });
  }
  // Ease the ends into the crossfall of the street. A level last slab would
  // leave a high lip at the downhill corner, even if its centre met the road.
  const height = (q: Section, side: Side, y: number) => {
    const d = inset(q);
    if (d >= 1.5 || y < q.low) return y;
    return lerp(lay.ter.y(...q[side]) + .065, y, smooth(0, 1.5, d));
  };
  for (let i = 0; i < steps.length; i++) {
    const { from: u, to: v, y } = steps[i], len = v.s - u.s;
    const prev = steps[i - 1]?.y ?? u.low - .24, next = steps[i + 1]?.y ?? v.low - .24;
    // The two distances distinguish a worn nose from the shaded back of a tread.
    const top = (q: Section, side: Side) => {
      const [x, z] = q[side], d = q.s - u.s;
      const nose = Math.min(prev < y ? d : 10, next < y ? len - d : 10);
      const back = Math.min(prev > y ? d : 10, next > y ? len - d : 10);
      return [x, height(q, side, y), z, side === 'l' ? -1 : 1, nose, back];
    };
    const approach = Math.min(inset(u), inset(v)) < 1.5;
    g.quad(top(u, 'l'), top(v, 'l'), top(v, 'r'), top(u, 'r'), approach ? T.concrete : T.stairs, { up: true });
    const riser = (q: Section, left: Side, right: Side, floor: number) => {
      const corner = (side: Side, h: number, e: number) => [q[side][0], height(q, side, h), q[side][1], e, y - h, h - floor];
      g.quad(corner(left, floor, -1), corner(right, floor, 1), corner(right, y, 1), corner(left, y, -1),
        approach ? T.concrete : T.stairs, { ao: [154, 154, 232, 232] });
    };
    if (prev < y) riser(u, 'l', 'r', prev);
    if (next < y) riser(v, 'r', 'l', next);
    for (const side of ['l', 'r'] as const) {
      const edge = (q: Section, h: number) => [q[side][0], height(q, side, h), q[side][1], q.s, h];
      const [b, c] = side === 'l' ? [v, u] : [u, v];
      g.quad(edge(b, b.low - .3), edge(c, c.low - .3), edge(c, y), edge(b, y),
        T.concrete, { tint: 0xd0c8ba, ao: [105, 105, 218, 218] });
    }
  }
  handrail(g, steps, 'r');
  handrail(g, steps, 'l');
}

/** Painted steel on the descending side and a second rail over high retaining
 * walls. Leave access from both sides at the level stretches between flights. */
function handrail(g: Ground, steps: Step[], side: Side) {
  const other = side === 'r' ? 'l' : 'r', color = 0x376967;
  let last: number[] | undefined, station = -Infinity, joined = false;
  const post = ([x, y, z]: number[], yaw: number) =>
    g.box(x, y - .46, z, .034, .49, .034, yaw, T.concrete, { tint: color, solid: false, bottom: false });
  for (let i = 0; i < steps.length; i++) {
    const { from, to, y } = steps[i], s = (from.s + to.s) / 2;
    if (s - station < 1.55 || s - steps[0].from.s < 1.6 || steps[steps.length - 1].to.s - s < 1.6) continue;
    const delta = Math.abs(steps[Math.min(steps.length - 1, i + 3)].y - steps[Math.max(0, i - 3)].y);
    const exposed = y - Math.min(from.low, to.low) > .95;
    if (!exposed && (side === 'l' || delta < .5)) { last = undefined; joined = false; continue; }
    const point = (q: Section, axis: number) => lerp(q[side][axis], q[other][axis], .055);
    const x = (point(from, 0) + point(to, 0)) / 2, z = (point(from, 1) + point(to, 1)) / 2;
    const top = [x, y + .92, z], yaw = Math.atan2(to.l[0] - from.l[0], to.l[1] - from.l[1]);
    if (last) {
      if (!joined) post(last, yaw);
      post(top, yaw);
      joined = true;
      g.cable([...last, ...top], .051, color);
      const lower = ([x, h, z]: number[]) => [x, h - .46, z];
      if (exposed) g.cable([...lower(last), ...lower(top)], .026, color);
      g.solidQuad([lower(last), lower(top), top, last], T.concrete);
    }
    last = top;
    station = s;
  }
}

/** The house model contains the upper flight, starting at the front door's
 * level. Continue its footing to the hillside, then fit a lower flight along
 * the facade where there is room. Keep the reserved public alleys open. */
export function soleiras(g: Ground, lay: Layout) {
  const added = new Buckets<Obb>(12);
  for (const house of lay.inst) {
    if (!house.n.startsWith('mor_')) continue;
    const model = PREFABS[house.n], floor = model.col![0], { r, s, y } = house;
    const w = floor[3] * s, d = floor[5] * s, front = d + .05 * s;
    const local = (x: number, z: number) => lay.local(house, x, z);
    const soil = (x: number, z: number) => lay.ter.y(...local(x, z));
    const base = (a: number, b: number, z0: number, z1: number, top: number) => {
      const lo = Math.min(soil(a, z0), soil(b, z0), soil(a, z1), soil(b, z1), soil((a + b) / 2, (z0 + z1) / 2));
      if (lo >= top) return;
      const [x, z] = local((a + b) / 2, (z0 + z1) / 2), bottom = lo - .36;
      g.box(x, (top + bottom) / 2, z, (b - a) / 2, (top - bottom) / 2, (z1 - z0) / 2, r, T.concrete,
        { tint: 0xccc5b8, bottom: false });
    };
    // Use the actual ground-floor box and the end points of the stair hull,
    // not the bounding box of the water tank, canopy or upper storeys.
    base(-w, w, -d, d, y - 3 * s);
    const hull = model.hul?.[0];
    let right = w;
    if (hull) {
      let back = front;
      for (let k = 0; k < hull.length; k += 3) {
        right = Math.max(right, hull[k] * s);
        back = Math.min(back, hull[k + 2] * s);
      }
      base(w + .05 * s, right, back, front, y);
    }

    const door = -.76 * w + .45 * s; // opening in barraco() in tools/blender/builds.py
    if (y - soil(door, front) < .22) continue;
    // Prefer a porch linking the doorway and the side stair. In a narrow
    // alley a single landing and a flight against the wall suffice.
    for (const porch of hull ? [true, false] : [false]) {
      const a = door - .62, start = door + .62, z0 = front + (porch ? .94 : 0), z1 = z0 + .96;
      const end = porch ? right - .15 : w, width = end - start;
      const area: Obb = [...local((a + right) / 2, (front + z1) / 2), (right - a) / 2, (z1 - front) / 2, r];
      if (!lay.isFree(area, .02)) continue;
      let free = true;
      added.near(area[0], area[1], 10, b => { if (obbHit(area, b, .08)) free = false; });
      if (!free || [a, start, (start + right) / 2, right].some(x => lay.roadDist(...local(x, z1)) < .32)) continue;
      const toe = Math.max(soil(end, z0), soil(end, z1)) + .06;
      const n = Math.ceil((y - toe) / RISE);
      if (n < 1 || width / n < .22 || toe - soil(end, (z0 + z1) / 2) > .34) continue;
      const rise = (y - toe) / n;
      // A hillside running the other way can engulf the lower steps.
      const edge = (i: number) => start + width * i / n;
      for (let i = 1; i <= n; i++) {
        if (Math.max(soil(edge(i - 1), z0), soil(edge(i - 1), z1)) > y - i * rise - .01) free = false;
      }
      if (!free) continue;
      added.add(area[0], area[1], area);
      if (porch) base(a, right, front, z0, y);
      base(a, start, z0, z1, y);
      const v = (x: number, h: number, z: number, lip = 0, back = 0) => {
        const [px, pz] = local(x, z);
        return [px, h, pz, z === z0 ? -1 : 1, lip, back];
      };
      // The rear face is already closed by the foundation or porch.
      for (let i = 1; i <= n; i++) {
        const l = edge(i - 1), b = edge(i), h = y - rise * i, depth = b - l;
        const p = v(l, h, z0, depth), q = v(l, h, z1, depth), u = v(b, h, z1, 0, depth), t = v(b, h, z0, 0, depth);
        g.quad(p, q, u, t, T.stairs);
        if (i > 1) g.quad(v(l, h, z1, rise), v(l, h, z0, rise), v(l, h + rise, z0, 0, rise), v(l, h + rise, z1, 0, rise),
          T.stairs, { ao: [160, 160, 232, 232] });
        g.quad(v(l, soil(l, z1) - .2, z1), v(b, soil(b, z1) - .2, z1), u, q, T.concrete, { tint: 0xc5bdb1 });
      }
      g.quad(v(end, soil(end, z1) - .2, z1), v(end, soil(end, z0) - .2, z0), v(end, toe, z0), v(end, toe, z1), T.concrete);
      break;
    }
  }
}

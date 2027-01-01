// Finds the way along the streets to the current goal.
import type { Vec } from '../physics/world.ts';
import type { Game } from '../game/game.ts';

export class Gps {
  /** x, z pairs from the player to the goal */ pts: number[] = []; len = 0; colour = ''; private gx = 1e9; private gz = 1e9; private t = 0;
  clear() { this.pts = []; this.len = 0; this.gx = 1e9; }
  update(g: Game, dt: number, goal: Vec | null, colour: string) {
    if(g.mundo?.guia.length && g.rotaBrasil && !g.dir?.run){
      this.pts=g.mundo.guia;this.colour=colour;this.len=g.mundo.falta;this.t=0;
      return;
    }
    this.t -= dt; const P = g.player, p = P.pos, a = P.auto; if (!goal || (a && a.kind !== 'carro' && a.kind !== 'moto')) { if (this.pts.length) this.clear(); return; } this.colour = colour; const moved = Math.hypot(goal.x - this.gx, goal.z - this.gz) > 6; if (!moved && this.t > 0) return; const near = Math.hypot(goal.x - p.x, goal.z - p.z); if (near < 45) {
      if(g.rotaBrasil){
        this.pts=[p.x,p.z,goal.x,goal.z];this.len=near;
        this.gx=goal.x;this.gz=goal.z;this.t=.075;
      }else{this.clear();this.t=.5;}
      return;
    }
    this.t = a ? 0.9 : 1.6; this.gx = goal.x; this.gz = goal.z; const n = g.net, f = a ? a.v.b.f : null, A = n.nearestLane(p.x, p.z, f && a!.v.speed > 3 ? [f.x, f.z] : undefined, 260), B = n.nearestLane(goal.x, goal.z, undefined, 260); if (!A || !B) { this.pts = []; this.len = 0; return; } const L = n.lanes, r = A.lane === B.lane && B.s > A.s ? [A.lane] : n.route(A.lane, B.lane); if (!r.length) { this.pts = []; this.len = 0; return; }
    const o: number[] = [p.x, p.z]; let len = 0; const add = (x: number, z: number) => { const i = o.length, d = Math.hypot(x - o[i - 2], z - o[i - 1]); if (d > 1.2) { o.push(x, z); len += d; } }; r.forEach((id, i) => { const l = L[id], q = l.p; if (i + 1 < r.length && l.edge >= 0 && L[r[i + 1]].edge >= 0 && L[r[i + 1]].he === l.he) return; const s0 = i === 0 || (i === 1 && L[r[0]].he === l.he && L[r[0]].edge >= 0) ? A.s + 4 : -1, s1 = id === B.lane ? B.s : 1e9; for (let k = 0; k < q.length; k += 3) { const s = l.s[k / 3]; if (s < s0 || s > s1) continue; add(q[k], q[k + 2]); } }); const e = n.laneAt(B.lane, B.s); add(e[0], e[2]); add(goal.x, goal.z); this.pts = o; this.len = len;
  }
}

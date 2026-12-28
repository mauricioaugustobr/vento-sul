// An open, level place near the square: nothing within three metres. x, height, z.
import type { Game } from '../src/game/game.ts';
export function VAZIO(g: Game): [number, number, number] {
  const S = g.lay.spots.praca ?? g.lay.spots.chegada; for (let i = 0; i < 1500; i++) { const a = i * 2.4, r = 2 + Math.sqrt(i) * 2.2, x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r, y = g.ter.y(x, z); if (Math.abs(g.lay.ground(x, z) - y) > 0.4) continue; const f0 = g.phys.floor(x, z, y + 4); let ok = Math.abs(f0 - y) < 0.4; for (let j = 0; j < 16 && ok; j++) { const h = j * 0.393, dx = Math.sin(h), dz = Math.cos(h); if (Math.abs(g.phys.floor(x + dx * 2.6, z + dz * 2.6, y + 4) - f0) > 0.3 || g.phys.ray(x, f0 + 0.4, z, dx, 0, dz, 3.4) || g.phys.ray(x, f0 + 1.4, z, dx, 0, dz, 3.4)) ok = false; } if (ok) return [x, f0, z]; } throw new Error('no open place');
}

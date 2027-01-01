// Derives a few convex collision hulls for every vehicle from its lightest mesh: node tools/hulls.ts [id ...]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { parseGLB } from '../src/gfx/glb.ts';
import { FROTA_COMPLETA as FROTA } from '../src/physics/esportivos.ts';

// With IDs, regenerate only those meshes and preserve the other vehicles.
const ids = new Set(process.argv.slice(2));
const target = new URL('../src/physics/hulls.json', import.meta.url);
const dir = new URL('../public/assets/v/', import.meta.url), out: Record<string, number[][]> = ids.size ? JSON.parse(readFileSync(target, 'utf8')) : {}, meta = JSON.parse(readFileSync(new URL('../src/physics/models.json', import.meta.url), 'utf8'));
type Rule = (x: number, y: number, z: number) => boolean;
const car = (belt: number, low = 0.2): Rule[] => [(_x, y) => y >= low && y <= belt, (_x, y) => y >= belt - 0.06];
const RULES: Record<string, Rule[]> = {
  marujo: car(0.95), pipoca: car(0.98), hum: car(0.94, 0.2), jangada: car(1.08, 0.28), boiadeiro: [(_x, y) => y > 0.36 && y < 1.15, (_x, y, z) => y >= 1.1 && z > -0.75], vendaval: car(0.86, 0.16), relampago: car(0.78, 0.14), trovao: car(0.92, 0.19), joaninha: car(0.9), carreto: car(1.25, 0.24),
  circular: [(_x, y) => y > 0.34], estradeiro: [(_x, y, z) => y > 0.42 && z > 1.3, (_x, y, z) => y > 0.55 && z <= 1.3], apressado: [(_x, y, z) => y > 0.42 && z > 1.2, (_x, y, z) => y > 0.55 && z <= 1.2], duna: [(_x, y) => y > 0.26 && y < 1, (_x, y, z) => y >= 0.8 && z < 0.9],
  ferrao: [(x, y) => y > 0.22 && Math.abs(x) < 0.24], magrela: [(x, y) => y > 0.30 && Math.abs(x) < 0.2], arraia: [() => true], espuma: [() => true], traineira: [(_x, y) => y < 1.5, (_x, y, z) => y >= 1.2 && y < 3.2 && z > 0.2],
  andorinha: [(x, y, z) => Math.abs(x) < 0.75 && y > 0.45 && z > -1.4, (x, y, z) => Math.abs(x) < 0.5 && y > 0.6 && z <= -1.2, (x, y, z) => Math.abs(x) > 0.9 && y > 1.6 && z > -2, (_x, y, z) => z < -2.6 && y > 1],
  tuiuiu: [(x, y, z) => Math.abs(x) < 1.7 && y > 1.5 && y < 4.9 && z > -6, (x, y, z) => Math.abs(x) < 1.7 && y > 1.9 && y < 5.2 && z <= -5.4, (x, y, z) => Math.abs(x) >= 1.4 && y > 0.8 && Math.abs(z) < 7.5, (x, y, z) => Math.abs(x) < 0.5 && y > 4.6 && z < -7, (x, y, z) => Math.abs(x) >= 1 && y > 3 && z < -9],
  carcara: [(x, y) => Math.abs(x) < 1 && y > 0.6, (x, _y, z) => Math.abs(x) >= 0.9 && z > -3.2],
  beijaflor: [(_x, y, z) => z > -1.1 && y > 0.42 && y < 2.4, (x, _y, z) => z <= -1 && Math.abs(x) < 0.7, (x, y) => y <= 0.2 && Math.abs(x) > 0.6],
};
for (const { id, tipo } of FROTA) {
  const m = meta[id];
  if (!m) continue;
  const pickup = tipo === 'picape' || id === 'br105';
  const belt = m.door.belt + (pickup ? .02 : .045);
  RULES[id] = car(belt, m.wr * (pickup ? .9 : tipo === 'esportivo' ? .46 : .65));
  // A separate upper hull over the cab keeps the cargo bed open.
  if (pickup) RULES[id][1] = (_, y, z) => y >= belt - .045 && z > m.door.rear - (m.atras ? m.atras[0] + .4 : .32);
}
const DIR: number[][] = []; for (const x of [-1, -0.4, 0, 0.4, 1]) for (const y of [-1, -0.35, 0, 0.35, 1]) for (const z of [-1, -0.4, 0, 0.4, 1]) if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === 1) DIR.push([x, y, z]);
for (const f of readdirSync(dir)) {
  if (ids.size && !ids.has(f.replace('.glb', ''))) continue;
  const k = f.replace('.glb', ''), rules = RULES[k]; if (!rules) continue; const b = readFileSync(new URL(f, dir)), geos = await parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), names = k === 'ferrao' ? ['body', 'steer'] : k === 'andorinha' ? ['body', 'elev'] : ['body', 'glass', 'bodyglass'], P: number[][] = [];
  for (const n of names) { const g = geos.filter((q) => q.name === n).sort((a, c) => c.lod - a.lod)[0]; if (!g) continue; const pv = g.ex.pivot ?? [0, 0, 0]; for (let i = 0; i < g.pos.length; i += 3) P.push([g.pos[i] + pv[0], g.pos[i + 1] + pv[1], g.pos[i + 2] + pv[2]]); }
  out[k] = rules.map((r) => { const q = P.filter((p) => r(p[0], p[1], p[2])), s = new Set<number>(); let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of q) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], p[c]); hi[c] = Math.max(hi[c], p[c]); } const e = [0, 1, 2].map((c) => Math.max(0.05, hi[c] - lo[c])); for (const d of DIR) { let m = -1e9, a = 0; q.forEach((p, i) => { const v = (p[0] * d[0]) / e[0] + (p[1] * d[1]) / e[1] + (p[2] * d[2]) / e[2]; if (v > m) { m = v; a = i; } }); s.add(a); } const o: number[] = []; for (const i of s) { const p = q[i]; o.push(...p.map((v) => Math.round(v * 100) / 100)); if (Math.abs(p[0]) > 0.02) o.push(-Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100, Math.round(p[2] * 100) / 100); } console.log(k, q.length, '->', o.length / 3, lo.map((v) => v.toFixed(2)).join(' '), '|', hi.map((v) => v.toFixed(2)).join(' ')); return o; });
}
for (const k in meta) if (!out[k]) console.log('no hull for', k);
writeFileSync(target, JSON.stringify(out)); console.log((JSON.stringify(out).length / 1024).toFixed(1), 'KB');

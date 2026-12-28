// Whoever walks up to a building meets walls: nobody gets inside of a shell, from where the walls vanish, and rooms have inner sides.
import { describe, expect, it } from 'vitest';
import PREFABS from '../src/world/prefabs.json' with { type: 'json' };
import { assets, newGame } from './headless.ts';
import { raios } from './raios.ts';
import { INTEIROS } from '../src/gfx/inteiros.ts';

type Pf = { w: number; d: number; h: number };
/** Buildings open to visitors, landmarks with sloping or round sides, and the common ones, by city. */
const LUGARES: Record<string, string[]> = {
  saotelmo: ['han_a', 'farol', 'silo', 'terminal', 'upa', 'hot_a', 'pre_c', 'mor_c', 'mor_e', 'cas_a', 'cas_b', 'cas_c', 'cas_d'], ouroalto: ['mina', 'igr_b', 'camara'], candangopolis: ['teatro_p', 'museu_c', 'congresso', 'catedral', 'palacio'],
  saogaroa: ['aud_f', 'gotica_s', 'onda_s', 'mercado_m', 'museu_v'], santaladeira: ['farol_b', 'forte_r', 'mercado_b', 'igr_o', 'hot_c'], barradoboto: ['maloca', 'mercado_fe', 'teatro_o', 'tor_d', 'tor_e'], novaneblina: ['cat_p', 'cantina', 'telef_e', 'enx_a', 'cine_p'], juadosertao: ['milagres', 'matriz_j', 'palhoca', 'galp_j'],
  portotuiuiu: ['casa_pan', 'sede_f', 'pousada_p', 'galpao_c', 'matriz_t', 'barco_h'],
  pontadosventos: ['casa_f', 'mercado_t', 'rest_l', 'clube_r', 'ruina_a', 'fonte_r'],
  guanabela: ['conf_c', 'museu_d', 'estad_m', 'sambo_a', 'est_b', 'merc_gb'],
  arrecifes: ['casa_c'],
  nazarem: ['mercado_vp', 'teatro_nz', 'forte_nz', 'doca_nz', 'basil_nz'],
  fozdopinhao: ['tubo_c', 'estufa_c', 'opera_c'],
  blumenopolis: ['pavil_c'],
  pequinopolis: ['est_go', 'casa_pt'],
  cuiabrasa: ['oca_g'],
  penhadomar: ['conv_p', 'galp_pa', 'forr_t'],
  tresreis: ['fort_e'],
  pontadoseixo: ['hotel_tb', 'piram_pb'],
  cajuacu: ['ocea_se', 'barca_se'],
  deltadaspedras: ['muse_pi', 'estai_pi'],
};
const OLHAR = Array.from({ length: 27 }, (_, r) => { if (r === 26) return [0.01, 1, 0.01]; const e = -0.15 + (r % 5) * 0.27, a = r * 2.399; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; });

describe('interiores', () => {
  it.each(Object.entries(LUGARES))('%s: ninguém entra na casca de um prédio', async (cid, nomes) => {
    const g = await newGame({}, 60, cid), A = await assets(); g.spawnPlayer('teo', 0, 60, 0, 0); const W = g.player.walker, ruins: string[] = [];
    for (const n of nomes) {
      const i = g.lay.inst.find((e) => e.n === n)!, p = (PREFABS as unknown as Record<string, Pf>)[n], G0 = A.world.get(n + '.0')!, G1 = A.world.get(n + '.1'), c = Math.cos(i.r), s = Math.sin(i.r), k = i.s, L = Math.max(0.6, Math.sqrt((p.w * p.d) / 5000)), nx = Math.ceil((p.w * k) / 2 / L) + 4, nz = Math.ceil((p.d * k) / 2 / L) + 4;
      // every place somebody on foot can reach from around the building
      const visto = new Set<number>(), fila: number[][] = [], em = (u: number, v: number) => [i.x + u * c + v * s, i.z - u * s + v * c], entra = (a: number, b: number, y0: number) => { const id = (a + 900) * 2000 + b; if (Math.abs(a) > nx || Math.abs(b) > nz || visto.has(id)) return; const [x, z] = em(a * L, b * L), y = g.phys.floor(x, z, y0 + 0.6); if (Math.abs(y - y0) > 0.5 || !W.fits(x, y + 0.03, z)) return; visto.add(id); fila.push([a, b, y]); };
      for (let a = -nx; a <= nx; a++) for (const b of [-nz, nz]) { const [x, z] = em(a * L, b * L); entra(a, b, g.phys.floor(x, z, i.y + 1.2)); } for (let b = -nz; b <= nz; b++) for (const a of [-nx, nx]) { const [x, z] = em(a * L, b * L); entra(a, b, g.phys.floor(x, z, i.y + 1.2)); } for (let j = 0; j < fila.length; j++) { const [a, b, y] = fila[j]; entra(a + 1, b, y); entra(a - 1, b, y); entra(a, b + 1, y); entra(a, b - 1, y); }
      // from the eyes of somebody standing there: how much of what is seen would be the back of a wall? Phones get a simpler model, unless it is on the list
      for (const [G, onde2] of [[G0, ''], ...(G1 && !INTEIROS.has(n + '.0') && G0.pos.length / 3 > 1200 ? [[G1, ' no celular'] as const] : [])] as const) { const raio = raios(G.pos, G.idx, G.pbr);
      let area = 0, onde = '', vistos = 0, costas = 0; for (const [a, b, y] of fila) { const ver = (d: number[]) => raio((a * L) / k, (y - i.y) / k + 1.62, (b * L) / k, d[0], d[1], d[2], 200)[1], dentro = Math.abs(a * L) < (p.w * k) / 2 - 1 && Math.abs(b * L) < (p.d * k) / 2 - 1 && ver(OLHAR[26]) !== 0; let m = 0, t = 0; for (const d of OLHAR) { const l = ver(d); if (l) t++; if (l < 0) m++; } if (dentro) { vistos += t; costas += m; } if (m > 9) { area += L * L; const [x, z] = em(a * L, b * L); onde = `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`; } }
      if (area > Math.max(2.6, p.w * p.d * 0.012)) ruins.push(`${n}${onde2}: ${area.toFixed(1)} m² dentro da casca, perto de ${onde}`);
      if (costas > vistos * 0.06) ruins.push(`${n}${onde2}: ${((100 * costas) / vistos).toFixed(0)}% do que se vê debaixo do teto são costas de paredes`); }
    }
    expect(ruins).toEqual([]);
  }, 120000);
});

import type { Inst, Layout, Spot } from './layout.ts';
import { CIDADE } from './map.ts';
import { PREFABS } from './prefabs.ts';
import type { Predio } from './predios.ts';

/** Portão e porta das casas já existentes. O bar é a moradia inicial dos dois. */
export interface Lar {
  id: string; nome: string; preco: number; i: Inst; p: Predio; y0: number;
  entrada: Spot; portao?: [number, number];
}
export const ZEFA = 'zefa';
export function local(i: Inst, x: number, y: number, z: number): Spot {
  const c = Math.cos(i.r), s = Math.sin(i.r);
  return { x: i.x + (x * c + z * s) * i.s, y: i.y + y * i.s, z: i.z + (z * c - x * s) * i.s, r: i.r };
}
function planta(w: number, d: number, zc: number, x: number, vao: number, h: number, y: number): Predio {
  return { uso: 'lar', w, d, zc, h0: h, n: 0, fh: 0, mw: 0, md: 0, mh: 0, v: 0, xk: 0, zk: zc - d / 2,
    porta: [x - vao / 2, x + vao / 2, y, zc + d / 2], est: 'reto', ar: [] };
}
function piso(l: Layout, i: Inst, x: number, z: number) {
  const q = local(i, x, 0, z);
  return (l.ground(q.x, q.z) - i.y) / i.s;
}
function bar(l: Layout): Lar | undefined {
  const i = l.inst.find(b => b.n === 'bar');
  if (!i || CIDADE.id !== 'saotelmo') return;
  // O vão comercial é o terceiro dos quatro arcos do sobrado (tools/blender/builds.py).
  const x = 1.1125, z = 5.75, y0 = Math.max(.06, ...[-.76, 0, .76].map(dx => piso(l, i, x + dx, z + .25) + .04));
  const p = planta(9.6, 11.5, 0, x, 1.76, 3.74, y0 + 2.34);
  return { id: ZEFA, i, p, nome: 'Bar da Zefa', preco: 0, y0, entrada: local(i, x, y0, z + 1.48) };
}

export function lares(l: Layout): Lar[] {
  const zefa = bar(l), lista: Lar[] = zefa ? [zefa] : [];
  // Sem sorteio nem alteração da sequência do gerador. Escolhemos lotes planos e afastados
  // entre si, com acesso tanto pelo portão da rua como pela varanda.
  const tipos = new Set(['cas_a', 'cas_b', 'cas_c', 'cas_d']);
  const candidatos = l.inst.filter(i => tipos.has(i.n) && i.s >= .96).map(i => {
    const m = PREFABS[i.n], w = m.w - 3, d = m.d - 9, x = 1.5 - w / 2, z = d / 2 - 1.6;
    const gx = 1.7 - m.w / 2, gz = m.d / 2 - .24;
    const niveis = [piso(l, i, gx, gz + .7), piso(l, i, gx, gz), piso(l, i, x, z + 3), piso(l, i, x, z + .3)];
    const y0 = Math.max(.065, ...niveis.map(y => y + .035));
    const desnivel = y0 - Math.min(...niveis);
    const p = planta(w, d, -1.6, x, 1.10, m.h - 2.1, y0 + 2.13);
    const entrada = local(i, gx, niveis[0] + .04, gz + 1.15);
    return { i, p, gx, gz, y0, desnivel, entrada };
  }).filter(c => c.desnivel < .43 && c.y0 < .49);
  const nomes = ['Casa Ipê', 'Casa Jatobá', 'Casa Jacarandá'];
  const precos = [1600, 4800, 9600];
  for (let n = 0; n < nomes.length; n++) {
    let menor = Infinity, lote: typeof candidatos[number] | undefined;
    for (const a of candidatos) {
      const { x, z } = a.entrada;
      const dist = lista.reduce((d, b) => Math.min(d, Math.hypot(x - b.entrada.x, z - b.entrada.z)), 1000);
      if (dist < 24) continue;
      const custo = a.desnivel * 1400 + Math.max(0, 300 - dist) + Math.hypot(x, z) * .08
        + (a.i.n === ['cas_a', 'cas_c', 'cas_b'][n] ? 0 : 35);
      if (custo < menor) { menor = custo; lote = a; }
    }
    if (!lote) break;
    const { i, p, y0, entrada, gx, gz } = lote;
    lista.push({ id: CIDADE.id + '-casa-' + (n + 1), i, p, y0, entrada, portao: [gx, gz], nome: nomes[n], preco: precos[n] });
  }
  return lista;
}

import type { Inst, Layout, Spot } from './layout.ts';
import { CIDADE } from './map.ts';
import { PREFABS } from './prefabs.ts';
import type { Predio } from './predios.ts';

/** Portão e porta das casas já existentes. O bar é a moradia inicial dos dois. */
export interface Lar {
  id: string; nome: string; preco: number; i: Inst; p: Predio; y0: number;
  entrada: Spot; portao?: [number, number];
}
export const ZEFA = 'zefa', VIVA = 'viva';
/** A unidade fica no comércio local. A loja usa o vão central da vitrine.
 * No sobrado antigo é o arco comercial à direita do centro se o número for par. */
function comercio(l: Layout): Lar | undefined {
  let melhor: Lar | undefined, custo = Infinity;
  const enderecos = Object.values(l.spots);
  for (const i of l.inst) {
    if (!/^(loj_[abe]|sob_[bdfghj])$/.test(i.n) || i.s < .97 || i.s > 1.04) continue;
    const loja = i.n.startsWith('loj'), { w, d } = PREFABS[i.n], z = d / 2;
    const n = Math.round(w / (loja ? 3.6 : 2.35)), bay = (w - (loja ? 0 : .7)) / n;
    const x = n % 2 ? 0 : bay / 2, vao = loja ? 1.84 : Math.min(1.8, bay * .78);
    const niveis = [-.75, 0, .75].flatMap(dx => [.22, 1.34].map(dz => piso(l, i, x + dx, z + dz)));
    const y0 = Math.max(.06, ...niveis.map(y => y + .04)), delta = y0 - Math.min(...niveis);
    if (y0 > .47 || delta > .4) continue;
    const entrada = local(i, x, y0, z + 1.43), s = entrada;
    const valor = Math.hypot(s.x, s.z) * .2 + delta * 380 + (loja ? 0 : 35) + Math.abs(w - 11) * 3;
    if (valor > custo || enderecos.some(q => Math.hypot(q.x - s.x, q.z - s.z) < 8)) continue;
    if (l.inst.some(q => q !== i && Math.hypot(q.x - s.x, q.z - s.z) < 2.27) ||
        l.plants.some(q => Math.hypot(q.x - s.x, q.z - s.z) < 1.65)) continue;
    custo = valor;
    melhor = { id: VIVA, i, p: planta(w, d, 0, x, vao, loja ? 4.37 : 3.89, y0 + 2.38),
      nome: 'Viva', preco: 0, y0, entrada };
  }
  return melhor;
}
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
  const casas = [
    { nome: 'Casa Ipê', preco: 1600, modelo: 'cas_a' },
    { nome: 'Casa Jatobá', preco: 4800, modelo: 'cas_c' },
    { nome: 'Casa Jacarandá', preco: 9600, modelo: 'cas_b' },
  ];
  for (const [n, { nome, preco, modelo }] of casas.entries()) {
    let menor = Infinity, lote: typeof candidatos[number] | undefined;
    for (const a of candidatos) {
      const { x, z } = a.entrada;
      const dist = lista.reduce((d, b) => Math.min(d, Math.hypot(x - b.entrada.x, z - b.entrada.z)), 1000);
      if (dist < 24) continue;
      const custo = a.desnivel * 1400 + Math.max(0, 300 - dist) + Math.hypot(x, z) * .08
        + (a.i.n === modelo ? 0 : 35);
      if (custo < menor) { menor = custo; lote = a; }
    }
    if (!lote) break;
    const { i, p, y0, entrada, gx, gz } = lote;
    lista.push({ id: CIDADE.id + '-casa-' + (n + 1), i, p, y0, entrada, portao: [gx, gz], nome, preco });
  }
  // Os endereços das casas adquiridas nunca mudam para dar lugar ao comércio.
  let centro = comercio(l);
  if (!centro) {
    const lote = candidatos.filter(q => !lista.some(a => a.i === q.i)).sort((a, b) =>
      Math.hypot(a.i.x, a.i.z) - Math.hypot(b.i.x, b.i.z))[0];
    if (lote) centro = { id: VIVA, nome: 'Viva', preco: 0, i: lote.i, p: lote.p,
      y0: lote.y0, entrada: lote.entrada, portao: [lote.gx, lote.gz] };
  }
  if (centro) lista.push(centro);
  return lista;
}

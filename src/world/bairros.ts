// Pequenos centros de São Telmo. As quadras têm sementes próprias para que
// a expansão não altere as fachadas, os apartamentos ou as missões antigas.
import { fbm2, hash2, inPoly, Rng, TAU, type V2 } from '../core/math.ts';
import { assenta } from './cidades/comum.ts';
import type { Block, Layout, Patch } from './layout.ts';
import { SIZE, X0, Z0 } from './map.ts';
import { PREDIOS } from './predios.ts';
import { PREFABS } from './prefabs.ts';
import { BAIRROS_NOVOS, bairroNovo } from './telmo.ts';

interface Perfil {
  avenida: string[]; rua: string[]; arvores: string[]; quanto: number;
  antiga: boolean; rede: boolean; cor: number; quadra?: boolean;
}
const perfis: Record<string, Perfil> = {
  'Alto do Café': {
    avenida: ['sob_c', 'sob_a', 'sob_d', 'loj_b', 'sob_f', 'pre_f'], rua: ['sob_b', 'sob_c', 'cas_a', 'sob_e', 'sob_d'],
    arvores: ['arv_c', 'arv_f', 'arv_e'], quanto: 0.42, antiga: true, rede: false, cor: 0xbf5a39,
  },
  'Jardim das Oficinas': {
    avenida: ['loj_a', 'gal_b', 'oficina', 'pre_b', 'loj_d'], rua: ['cas_b', 'cas_c', 'gal_b', 'gal_a', 'loj_e'],
    arvores: ['arv_a', 'arv_f'], quanto: 0.32, antiga: false, rede: true, cor: 0xe6a338, quadra: true,
  },
  'São Bento': {
    avenida: ['pre_a', 'pre_c', 'pre_e', 'loj_a', 'loj_b', 'loj_e'], rua: ['pre_d', 'cas_a', 'cas_b', 'sob_a', 'loj_c'],
    arvores: ['arv_c', 'arv_e', 'palm_b'], quanto: 0.68, antiga: false, rede: false, cor: 0x487a9d,
  },
  'Praia do Coral': {
    avenida: ['hot_a', 'hot_c', 'pre_f', 'loj_c', 'loj_e'], rua: ['cas_d', 'cas_c', 'sob_b', 'loj_b', 'pre_a'],
    arvores: ['coq_a', 'coq_c', 'palm_a'], quanto: 0.83, antiga: false, rede: false, cor: 0xeb705d,
  },
  'Vila das Pedras': {
    avenida: ['sob_e', 'loj_c', 'pre_d', 'sob_a', 'loj_a'], rua: ['cas_a', 'cas_b', 'sob_e', 'sob_f', 'cas_c'],
    arvores: ['arv_a', 'arv_e', 'arv_f'], quanto: 0.45, antiga: false, rede: true, cor: 0x8972a3, quadra: true,
  },
  'Boa Vista': {
    avenida: ['pre_a', 'pre_f', 'pre_b', 'loj_d', 'loj_e'], rua: ['cas_c', 'cas_d', 'cas_b', 'sob_f', 'loj_b'],
    arvores: ['arv_b', 'arv_e', 'arv_c'], quanto: 0.78, antiga: false, rede: true, cor: 0x50a288, quadra: true,
  },
  'Vale do Cedro': {
    avenida: ['sob_c', 'sob_d', 'loj_a', 'loj_e', 'pre_f'], rua: ['cas_a', 'cas_c', 'cas_d', 'sob_b', 'cas_b'],
    arvores: ['arauc', 'arv_e', 'arv_f'], quanto: 0.84, antiga: true, rede: false, cor: 0x457854,
  },
  'Pontal da Lua': {
    avenida: ['hot_b', 'loj_a', 'pre_a', 'sob_b', 'loj_d'], rua: ['sob_a', 'cas_c', 'sob_f', 'loj_c', 'cas_a'],
    arvores: ['coq_b', 'coq_c', 'palm_b'], quanto: 0.7, antiga: false, rede: true, cor: 0x298f9b, quadra: true,
  },
};

export function perfilBairro(x: number, z: number): Perfil | undefined {
  return perfis[bairroNovo(x, z) ?? ''];
}

type Eixo = { x: number; z: number; r: number };
function piso(l: Layout, b: Block, eixo: Eixo, w: number, d: number, k: Patch['k'], tint = 0xffffff) {
  const poly: V2[] = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, q]) => l.local(eixo, a, q));
  if (!poly.every(([x, z]) => inPoly(b.inner, x, z)) || !l.isFree([eixo.x, eixo.z, w, d, eixo.r], 0.35)) return false;
  l.patches.push({ ...eixo, poly, k, tint });
  return true;
}

// Uma fileira de vagas e uma faixa livre de manobra. A boca do acesso
// atravessa o passeio e a faixa de estacionamento paralelo.
function estacionamento(l: Layout, b: Block) {
  for (const he of b.f.loop) {
    const e = l.net.edges[he >> 1];
    if (e.cls !== 'rua' || e.len < 55) continue;
    const [x, z, r] = l.pose(he, e.len / 2, 11, 0.6), origem = { x, z, r };
    if (!piso(l, b, origem, 10, 5.5, 'asfalto')) continue;
    l.reserve([x, z, 10.2, 5.6, r]);
    const [px, pz] = l.local(origem, 0, 6);
    l.reserve([px, pz, 3.2, e.walk[he & 1] + 3, r]);
    for (const u of [-8, -4.8, -1.6, 1.6, 4.8, 8]) {
      if (l.rng.chance(0.23)) continue;
      const [a, q] = l.local(origem, u, -2.6);
      l.parked.push({ x: a, y: l.ground(a, q), z: q, r: r + (l.rng.chance(0.4) ? Math.PI : 0), k: 'lot' });
    }
    break;
  }
}

function praca(l: Layout, b: Block, p: Perfil, he: number) {
  const [dx, dz] = l.net.dir(he, 20), r = Math.atan2(dz, -dx), centro = { x: b.cx, z: b.cz, r };
  const at = (u: number, v: number) => l.local(centro, u, v);
  for (const u of [-18.5, 18.5]) for (const v of [-18.5, 18.5]) if (!inPoly(b.inner, ...at(u, v))) return false;
  const [cx, cz] = at(-12, 0);
  if (!piso(l, b, { x: cx, z: cz, r }, 5.5, 15.7, 'patio', 0xd7bc9a)) return false;
  b.zone = 'praca';
  const [x, z] = at(-12, -9);
  l.put('kiosk', x, z, r, { c1: p.cor });
  for (const v of [-2, 4, 10]) {
    l.put('mesa', ...at(-12, v), r);
    l.put('vaso', ...at(-16, v), r);
  }
  if (p.quadra) {
    const [x, z] = at(6, 0), o = { x, z, r };
    if (piso(l, b, o, 9.2, 15.7, 'quadra')) {
      for (const s of [-1, 1]) l.put('cesta', ...at(6, s * 13.6), r + (s > 0 ? Math.PI : 0));
      l.reserve([x, z, 9.2, 15.7, r]);
    }
  } else {
    for (const v of [-10, 0, 10]) {
      const [x, z] = at(7, v);
      if (!piso(l, b, { x, z, r }, 8, 3, 'jardim')) continue;
      for (const u of [2, 12]) {
        l.put(p.arvores[0], ...at(u, v), r, { list: l.plants });
        for (const s of [-1, 1]) l.put('flor_a', ...at(u + s * 1.8, v), r, { list: l.plants });
      }
      l.put('banco', ...at(7, v + 3.6), r);
    }
  }
  for (const u of [-18, 18]) for (const v of [-16, 16]) l.put('lanterna', ...at(u, v), r);
  l.reserve([b.cx, b.cz, 18.5, 18.5, r]);
  return true;
}

function quintal(l: Layout, b: Block, p: Perfil) {
  const rng = l.rng, X = b.inner.map(([x]) => x), Z = b.inner.map(([, z]) => z);
  const x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z);
  const industrial = p === perfis['Jardim das Oficinas'];
  for (let k = 0; k < 37; k++) {
    const x = rng.range(x0, x1), z = rng.range(z0, z1);
    if (!inPoly(b.inner, x, z) || !l.isFree([x, z, 1.6, 1.6, 0], 0.4)) continue;
    if (industrial && rng.chance(0.5)) {
      l.put(rng.pick(['pallet', 'caixa', 'barril']), x, z, rng.next() * TAU);
    } else {
      const n = rng.chance(0.64) ? rng.pick(p.arvores) : rng.pick(['banana', 'mato_b', 'flor_a', 'flor_b']);
      l.put(n, x, z, rng.next() * TAU, { list: l.plants, s: rng.range(0.75, 1.1) });
    }
  }
}

function fachadas(l: Layout, b: Block, p: Perfil, pracinha: boolean) {
  const rng = l.rng, frentes = [...b.f.loop].sort((a, q) => l.rank(q) - l.rank(a));
  if (pracinha && praca(l, b, p, frentes[0])) {
    // Nas duas avenidas, a vista da praça fica aberta.
    quintal(l, b, p);
    return;
  }
  if (rng.chance(0.65)) estacionamento(l, b);
  for (const he of frentes) {
    const e = l.net.edges[he >> 1], opcoes = e.cls === 'av' ? p.avenida : p.rua;
    let ultimo = '';
    for (let a = 4; a < e.len - 9;) {
      let n = rng.pick(opcoes);
      if (n === ultimo) n = rng.pick(opcoes);
      const m = PREFABS[n], s = rng.range(0.96, 1.03), w = m.w * s, sobrado = n.startsWith('sob');
      if (a + w > e.len - 3) { a += 5; continue; }
      const [x, z, r] = l.pose(he, a + w / 2, m.d * s, sobrado ? 0.45 : rng.range(1.2, 3.6));
      if (!l.fits(b, n, x, z, r, s, 0.4)) { a += 4; continue; }
      // Nas bordas dos terraços a porta de um prédio visitável precisa
      // continuar ao nível da calçada. Lotes íngremes recebem casas.
      if (PREDIOS[n]) {
        const h = l.ter.y(x, z);
        const desnivel = (u: number, v: number) => Math.abs(l.ter.y(...l.local({ x, z, r }, u * w * 0.5, v * m.d * s * 0.5)) - h);
        if (Math.max(desnivel(-1, 1), desnivel(1, 1), desnivel(-1, -1), desnivel(1, -1)) > 0.13) { a += 4; continue; }
      }
      assenta(l, n, x, z, r, s);
      ultimo = n;
      a += w + (sobrado ? rng.range(0.5, 1.8) : rng.range(2, 5));
    }
  }
  quintal(l, b, p);
}

// Vegetação menos densa longe das ruas. A malha antiga continua com o
// espaçamento, a origem e a sequência aleatória originais.
function mata(l: Layout) {
  const r = l.rng, passo = 17;
  for (let z = Z0 + 30; z < Z0 + SIZE - 30; z += passo) for (let x = X0 + 30; x < X0 + SIZE - 30; x += passo) {
    const a = x + r.range(-7, 7), q = z + r.range(-7, 7);
    if (Math.abs(a) < 1260 && Math.abs(q - 50) < 1260) continue;
    const d = l.ter.shore(a, q);
    if (d < 8 || l.blockAt(a, q) || l.roadDist(a, q) < 3) continue;
    const h = l.ter.y(a, q);
    if (h < 1.25 || !r.chance(1.7 * fbm2(a / 142 + 2, q / 142, 3) - 0.32)) continue;
    const sl = l.ter.slope(a, q), praia = d < 42 && l.ter.kindAt(a, q) === 0;
    const n = sl > 0.78 ? r.pick(['ped_a', 'ped_b', 'ped_d']) : praia ? r.pick(['coq_b', 'restinga', 'coq_c'])
      : h > 46 ? r.pick(['arauc', 'arv_d', 'arauc', 'arv_e']) : r.pick(['arv_a', 'arv_d', 'arv_e', 'arv_b', 'palm_b', 'banana']);
    l.put(n, a, q, r.next() * TAU, { list: l.plants, s: r.range(0.95, 1.55), solid: false, y: h - 0.12 - sl * 0.4 });
  }
}

export function povoarBairros(l: Layout) {
  const rng = l.rng;
  for (const { nome, x, z } of BAIRROS_NOVOS) {
    const blocos = l.blocks.filter(b => bairroNovo(b.cx, b.cz) === nome);
    const distancia = (b: Block) => Math.hypot(b.cx - x, b.cz - z);
    blocos.sort((a, b) => distancia(a) - distancia(b));
    for (const b of blocos) {
      l.rng = new Rng(hash2(Math.round(b.cx), Math.round(b.cz)) * 4294967296);
      fachadas(l, b, perfis[nome], b === blocos[0]);
    }
  }
  l.rng = new Rng(428073);
  l.furniture(true);
  l.rng = new Rng(757106);
  mata(l);
  l.rng = rng;
}

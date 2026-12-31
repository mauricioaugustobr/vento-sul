import { liberarAparelhos, vestiario } from './academia.ts';
import { VIVA, ZEFA, type Lar } from './lares.ts';
import { Obra, mt, PISO, type Movel } from './obra.ts';
import { Planta, type Nivel, type Ponto } from './plantas.ts';
import { PREFABS } from './prefabs.ts';
import type { Caixa } from './predios.ts';

const madeira = mt(0x72442b, PISO.lambri, .58);
const cal = mt(0xf5e6ca), forro = mt(0xf8f0df, PISO.forro);
const meia = mt(0x277575, PISO.azulejo, .41);

/** Um ponto de uso na frente do móvel, inclusive nos apartamentos existentes. */
export function usoMovel(m: Movel, a: Ponto['a'], d: number, raio: number): Ponto {
  return { a, x: m.x + Math.sin(m.r) * d, y: m.y, z: m.z + Math.cos(m.r) * d, r: m.r, raio };
}
export function mobiliar(N: Nivel) {
  const guarda = N.o.moveis.find(m => m.n === 'guarda'), tv = N.o.moveis.find(m => m.n === 'rack_tv');
  if (guarda) N.pontos.push(usoMovel(guarda, 'armario', .84, 1.02));
  if (tv) {
    N.pontos.push(usoMovel(tv, 'televisao', 1.09, 1.26));
    const sofa = N.o.moveis.find(m => m.n === 'sofa');
    if (sofa) N.pontos.push(usoMovel(sofa, 'televisao', .82, 1.17));
  }
}

/** The middle aisle remains clear from the street to the gym. */
function salaViva(N: Nivel, x: number, fundo: number, meio: number, z: number) {
  const { y, o, h } = N, dir = -Math.PI / 2, lado = -x + 1.68, altura = Math.min(h - .18, 2.5);
  const coral = 0xea775e, verde = 0x236964, areia = 0xf1debb;
  const treino = o.comodo({ x0: -x, z0: fundo, x1: x, z1: meio - .07, h, y,
    piso: mt(0x414447, PISO.carpete, .94), teto: forro, rodape: madeira, parede: mt(0xf7ecde),
    destaque: { 1: mt(verde) }, vaos: [{ a: -.82, b: .82, y0: 0, y1: 2.24, s: 0, moldura: madeira }] });
  o.laje(-.82, meio - .1, .82, meio + .1, y + .005, madeira);
  o.placa('ACADEMIA', 0, y + altura, meio + .104, 0, 1.52, .23, 'verde');
  o.placa('VIVA  ·  TREINO', 0, y + altura - .24, fundo + .039, 0, 2.85, .42, 'neon');
  o.placa('COMPRAS', lado, y + altura - .16, meio + .114, 0, 1.54, .29, 'ouro');
  o.movel('balcao', lado, y, meio + 1.44, 0, { c1: verde, c2: areia });
  N.gente.push({ papel: 'vendedor', x: lado, y, z: meio + .64, r: 0, loop: 'bracos' });
  N.pontos.push({ a: 'compras', x: lado, y, z: meio + 2.24, r: Math.PI, raio: .97 });
  o.movel('arara_r', -x + .49, y, z - 1.22, -dir, { c1: coral, c2: areia });
  N.pontos.push({ a: 'roupas', x: -x + 1.3, y, z: z - 1.22, r: -dir, raio: .95 });
  o.placa('MODA', -x + .052, y + altura - .23, z - 1.22, -dir, 1.16, .28, 'verde');
  const cabelo = meio + 1.24, unhas = z - 1.08;
  o.movel('espelho_salao', x - .09, y, cabelo, dir);
  o.movel('cadeira_salao', x - 1.19, y, cabelo, -dir);
  o.placa('CORTES', x - 1.35, y + altura - .31, meio + .11, 0, 1.32, .31, 'ouro');
  N.pontos.push({ a: 'cabelo', x: x - 2.07, y, z: cabelo, r: -dir, raio: 1.02 });
  o.movel('mesa_esmalte', x - .94, y, unhas, dir);
  o.movel('banqueta', x - 1.59, y, unhas, -dir, { s: .79, c1: coral });
  o.placa('MANICURE', x - .05, y + altura - .41, unhas, dir, 1.6, .3, 'verde');
  N.pontos.push({ a: 'manicure', x: x - 2.33, y, z: unhas, r: -dir, raio: .93 });
  N.gente.push({ papel: 'vendedor', x: x - .4, z: unhas, y, r: dir, loop: 'cintura' });
  o.movel('esteira', -x + 1.33, y, fundo + 1.5, Math.PI);
  o.movel('bici_e', -x + 3.52, y, fundo + 1.37, Math.PI);
  const rack = meio - 2.25;
  o.movel('halteres', x - .38, y, rack, dir);
  o.movel('espada', x - .49, y, fundo + .57);
  o.placa('PESOS', x - .07, y + altura - .51, rack, dir, 1.12, .26, 'verde');
  for (const dx of [-1, 1]) {
    const u = dx * x * .54;
    for (const j of [0, 1]) {
      const lz = j ? (meio + fundo) / 2 : (meio + z) / 2;
      o.movel('plafon', u, y + h, lz, 0, { livre: true });
      o.lampada(u, y + h - .22, lz, 5.8, 1.04, j ? [.93, .96, 1] : [1, .89, .8], j ? treino : undefined);
    }
  }
  o.lampada(x - .38, y + 2.16, cabelo, 3.01, .96);
  N.academia = [[-x, fundo, x, meio], [-1.29, meio - .1, 1.29, meio + 1.81]];
  vestiario(N, 0, meio + 1.81, 0, 2.62, 1.66);
  liberarAparelhos(N);
}

/** As duas entradas e as colunas acompanham as medidas dos modelos de fachada. */
export class PlantaLar extends Planta {
  readonly lar: Lar;
  constructor(lar: Lar) { super(lar.i.n, lar.p, lar.i.seed, lar.nome, lar.y0); this.lar = lar; }
  override nivel(): Nivel {
    const { lar, p, y0: y } = this, bar = lar.id === ZEFA, viva = lar.id === VIVA, o = new Obra(), h = (!lar.portao ? 3.62 : 2.92) - y;
    const x = p.w / 2 - .22, z = p.zc + p.d / 2 - .23, fundo = p.zc - p.d / 2 + .23;
    const [a, b, topo, face] = p.porta, xd = (a + b) / 2, divisao = z - (!lar.portao ? 5.22 : viva ? 4.35 : 3.86);
    const N: Nivel = { k: 0, y, h, o, nome: lar.nome, sala: [-x, fundo, x, z], xd,
      casca: [], gente: [], pontos: [], vidraca: null, furos: [[a, b, -.32, topo, face - .47, face + .29]] };
    const passagem = bar ? 1.35 : viva ? 0 : -.25, meiaPorta = .82;
    const vao = { a: passagem - meiaPorta, b: passagem + meiaPorta, y0: 0, y1: 2.24, moldura: madeira };
    const frente = o.comodo({ x0: -x, z0: divisao + .07, x1: x, z1: z, y, h, piso: mt(bar ? 0xe4c79e : 0xe1c4a0, bar ? PISO.hidraulico : PISO.granilite, .58),
      parede: cal, teto: forro, rodape: madeira, barra: { m: bar ? meia : mt(0xc1d0bc), h: 1.08 },
      vaos: [{ ...vao, s: 1, fundo: .14 }, { a, b, y0: 0, y1: topo - y, fundo: .4, moldura: madeira, s: 0 }] });
    o.laje(a, z - .02, b, face + .25, y, mt(0xc69b71, PISO.cimento));
    o.caixa(xd, y - .1, (z + face + .25) / 2, (b - a) / 2, .1, (face + .25 - z) / 2);
    o.laje(xd - .72, z - .92, xd + .72, z - .1, y + .008, mt(0x764831, PISO.tapete, 1));
    if (!lar.portao) {
      for (const s of [-1, 1]) o.portas.push({ n: 'porta_v', tipo: 'corre', x: xd + s * .47, y, z: face - .11, r: 0,
        ate: s * .97, c1: 0x214e54, c2: 0xc2b28c, mx: xd, mz: face, w: b - a, h: topo - y, ax: 0, az: 1 });
    } else this.quintal(N);
    if (viva) {
      salaViva(N, x, fundo, divisao, z);
      const altura = p.h0 - (y + h);
      if (altura > .03) N.casca.push([0, y + h + altura / 2, p.zc, p.w / 2, altura / 2, p.d / 2, 0]);
      o.acende();
      return N;
    }
    if (bar) {
      o.placa('BAR DA ZEFA', -2.12, y + 2.71, divisao + .11, 0, 2.4, .34, 'ouro');
      o.movel('prat_bar', -2.12, y, divisao + .31);
      o.movel('balcao_b', -2.12, y, divisao + 1.83);
      N.gente.push({ papel: 'zefa', x: -2.12, y, z: divisao + 1.02, r: 0, loop: 'cintura' });
      o.movel('geladeira', -3.94, y, divisao + .5);
      for (const u of [-3.01, -1.23]) o.movel('banqueta', u, y, divisao + 2.59, Math.PI, { c1: 0xaa4c32 });
      N.pontos.push({ a: 'balcaoZefa', x: -2.12, y, z: divisao + 2.72, r: Math.PI, raio: 1.16 });
      o.movel('mesa_red', 3.24, y, 3.74, 0, { c1: 0xb6523d, c2: 0xfdf2db });
      for (const s of [-1, 1]) o.movel('cadeira_j', 3.24, y, 3.74 + s * .87, s < 0 ? 0 : Math.PI, { c1: 0x4a837d });
      o.movel('fliper', 3.48, y, divisao + .62, -.15);
      N.pontos.push({ a: 'fliper', x: 3.3, y, z: divisao + 1.7, r: .15, raio: .87 });
      o.movel('quadro_a', -x + .052, y + 1.86, 3.5, Math.PI / 2, { livre: true });
      o.movel('espada', -x + .4, y, z - .43);
      o.movel('lustre', 3.24, y + h, 3.74, 0, { livre: true });
      o.lampada(3.24, y + h - .59, 3.74, 4.5, .95);
      o.lampada(-2.1, y + 2.5, divisao + 1.8, 5.5, 1.3);
      o.placa('QUARTOS', passagem, y + 2.49, divisao + .109, 0, 1.15, .22, 'verde');
    } else {
      o.movel('cozinha', x - .39, y, divisao + 1.74, -Math.PI / 2);
      o.movel('geladeira', x - .44, y, z - .48, -Math.PI / 2);
      o.movel('mesa_j', x - 2.78, y, divisao + 1.92, 0, { c1: 0x568579, c2: 0xdbc698 });
      o.movel('quadro_b', -1.95, y + 1.72, divisao + .12, 0, { livre: true });
      o.movel('palmeirinha', -x + .5, y, divisao + .64);
      o.movel('lustre', x - 2.78, y + h, divisao + 1.92, 0, { livre: true });
      o.lampada(.4, y + h - .4, divisao + 1.92, 6.9, 1.1);
    }
    const quarto = o.comodo({ x0: -x, z0: fundo, x1: x, z1: divisao - .07, y, h,
      piso: mt(0xb58355, PISO.taco, .54), parede: mt(0xf3dfbf), teto: forro, rodape: madeira,
      destaque: { 1: mt(bar ? 0x8faf9e : 0x9cb5bc, PISO.papel) }, vaos: [{ ...vao, s: 0 }] });
    o.laje(vao.a, divisao - .1, vao.b, divisao + .1, y + .005, madeira);
    const meio = (fundo + divisao) / 2;
    for (const [j, u] of [-x + .83, -x + 2.82].entries()) {
      o.movel('cama_s', u, y, fundo + 1.14, 0, { c1: j ? 0x3c858a : 0xc06948, c2: j ? 0xebcf9c : 0xefd7b5 });
      N.pontos.push({ a: 'cama', x: u, y, z: fundo + 2.53, r: Math.PI, raio: .95 });
      o.movel(j ? 'quadro_b' : 'quadro_c', u, y + 1.78, fundo + .04, 0, { livre: true });
    }
    o.movel('criado', -x + 1.83, y, fundo + .35);
    o.movel('guarda', -x + 1.54, y, divisao - .46, Math.PI);
    const tvx = x - .3, sofax = x - 3.63;
    o.movel('sofa', sofax, y, meio, Math.PI / 2, { c1: bar ? 0x23565b : 0x577376, c2: 0xebac56 });
    o.movel('rack_tv', tvx, y, meio, -Math.PI / 2);
    o.laje(sofax + .35, meio - 1.26, tvx - .48, meio + 1.26, y + .008, mt(0xbc744f, PISO.tapete, .9));
    o.movel('luminaria', sofax, y, fundo + .47);
    o.movel('espada', tvx - .14, y, fundo + .57);
    for (const u of [-2.48, 2.46]) {
      o.movel('plafon', u, y + h, meio, 0, { livre: true });
      o.lampada(u, y + h - .18, meio, 5.5, .94, [1, .86, .73], quarto);
    }
    o.lampada(xd, y + 2.22, z - .5, 4, .7, [1, .91, .77], frente);
    const altura = p.h0 - (y + h);
    if (altura > .03) N.casca.push([0, y + h + altura / 2, p.zc, p.w / 2, altura / 2, p.d / 2, 0]);
    mobiliar(N);
    o.acende();
    return N;
  }
  private quintal(N: Nivel) {
    const { lar, p } = this, { o, xd, y } = N, [gx, gz] = lar.portao!, face = p.porta[3];
    // Conservar os muros, as colunas da varanda e o espaço de estacionamento.
    for (const c of PREFABS[lar.i.n].col ?? []) if (c[3] < p.w / 2) N.casca.push([...c] as Caixa);
    N.furos.push([gx - .57, gx + .57, -.4, 2.05, gz - .33, gz + .31]);
    o.portas.push({ n: 'porta_v', tipo: 'corre', x: xd, y, z: face - .14, r: 0, ate: 1.07,
      c1: 0x29585c, c2: 0xb28253, mx: xd, mz: face, w: 1.1, h: 2.13, ax: 0, az: 1 });
    if (lar.id === VIVA) o.placa('VIVA  ·  ACADEMIA E SALÃO', gx + 1.75, 1.7, gz + .18, 0, 2.25, .36, 'verde');
    o.placa(lar.nome.toUpperCase(), xd + 1.33, y + 1.73, face + .09, 0, 1.06, .25, 'azul');
    const pedra = mt(0xb4a692, PISO.cimento, .91);
    o.bloco(xd, y - .105, face + 1.52, 1.57, .2, 3.12, pedra, .94, true);
    for (let j = 0; j < 5; j++) {
      const t = j / 4, u = xd + (gx - xd) * t, z = face + 3.33 + t * (gz - face - 3.36);
      const altura = y + ((lar.entrada.y - lar.i.y) / lar.i.s - y) * t;
      o.bloco(u, altura - .09, z, 1.17, .16, .64, pedra, .94, true);
    }
  }
}

// The wardrobe of the couple: every garment as cut (one file per hero, tools/people/cast.py) and dye. A look is one top, one pair of trousers and one pair of shoes; a fan shirt or a vest goes on top.
import { fmt, type Txt } from '../core/i18n.ts';
import type { Outfit } from '../gfx/crowd.ts';
import { OUTFITS } from '../story/cast.ts';
import type { Colete } from './weapons.ts';

export type Quem = 'teo' | 'nando';
export type Camada = 'blusa' | 'calca' | 'pe';
export interface Look { blusa: string; calca: string; pe: string }
export interface Tom { /** dye; -1 = the hero's own */ c: number; /** second colour: undershirt, stripes, tie */ c2?: number; nome: Txt; /** never sold */ premio?: boolean; estampa?: 'aeroclube' | 'maresia' }
export interface Modelo { camada: Camada; nome: Txt; desc: Txt; preco: number; quem?: Quem; /** thick: a vest needs its wider cut */ grossa?: boolean; /** shoes that go under long trousers in a shorter version, and the trousers that hide the rest */ cano?: boolean; longa?: boolean; tons: Tom[] }

const T = (a: string, b: string, c: string): Txt => [a, b, c];
const COR: Record<string, [number, Txt]> = {
  branco: [0xf4f1ea, T('Branco areia', 'Sand white', 'Blanco arena')], preto: [0x1d1e22, T('Preto', 'Black', 'Negro')], grafite: [0x3d4a52, T('Grafite', 'Graphite', 'Grafito')], vermelho: [0xb3202c, T('Vermelho', 'Red', 'Rojo')], coral: [0xe4572e, T('Coral', 'Coral', 'Coral')], laranja: [0xf28c28, T('Laranja', 'Orange', 'Naranja')], amarelo: [0xf2c230, T('Amarelo ipê', 'Trumpet-tree yellow', 'Amarillo lapacho')], verde: [0x3f8f4f, T('Verde-mata', 'Forest green', 'Verde selva')],
  turquesa: [0x2a9d8f, T('Turquesa', 'Turquoise', 'Turquesa')], mar: [0x2f6f8f, T('Azul-mar', 'Sea blue', 'Azul mar')], noite: [0x1d3f7a, T('Azul-noite', 'Night blue', 'Azul noche')], roxo: [0x5b2a86, T('Roxo', 'Purple', 'Morado')], rosa: [0xd6336c, T('Rosa', 'Pink', 'Rosa')], marrom: [0x6b4028, T('Marrom', 'Brown', 'Marrón')], areia: [0xb99a6b, T('Areia', 'Sand', 'Arena')], mangue: [0x5c6238, T('Verde-mangue', 'Mangrove green', 'Verde manglar')], jeans: [0x3a4a63, T('Azul jeans', 'Denim blue', 'Azul vaquero')], claro: [0x86a4c4, T('Azul desbotado', 'Faded blue', 'Azul desteñido')],
};
/** Dyes by name; `coral+branco` adds the second colour. */
const tons = (l: string): Tom[] => l.split(' ').map((s) => { const [a, b] = s.split('+'); return { c: COR[a][0], c2: b ? COR[b][0] : undefined, nome: COR[a][1] }; });
/** The colours of the ten sets that are sold as a whole. */
const DOS_CONJUNTOS = (s: 12 | 13 | 14, extra = ''): Tom[] => [...OUTFITS.map((q, i): Tom => ({ c: q.o[s] ?? -1, c2: s === 12 ? q.o[15] : undefined, nome: i ? q.name : T('O de sempre', 'The usual one', 'El de siempre'), premio: q.price < 0 })), ...(extra ? tons(extra) : [])];

export const MODELOS: Record<string, Modelo> = {
  jaqueta: { camada: 'blusa', nome: T('Jaqueta', 'Jacket', 'Chaqueta'), desc: T('Serve para vento, briga e primeira impressão.', 'Good for wind, fights and first impressions.', 'Sirve para el viento, la pelea y la primera impresión.'), preco: 180, grossa: true, tons: DOS_CONJUNTOS(12) },
  camisa: { camada: 'blusa', nome: T('Camiseta', 'T-shirt', 'Camiseta'), desc: T('Vai com tudo. Mancha com tudo também.', 'Goes with everything. Stains with everything too.', 'Va con todo. También se mancha con todo.'), preco: 45, tons: [
    ...tons('branco preto vermelho verde noite rosa laranja grafite'),
    { c: 0xffebc7, nome: T('Aeroclube São Telmo', 'São Telmo Flying Club', 'Aeroclub de São Telmo'), estampa: 'aeroclube' },
    { c: 0x112a38, nome: T('Rádio Maresia', 'Radio Maresia', 'Radio Maresia'), estampa: 'maresia' },
  ] },
  regata: { camada: 'blusa', nome: T('Regata', 'Tank top', 'Musculosa'), desc: T('Quarenta graus na sombra. Quem resiste?', 'Forty degrees in the shade. Who can resist?', 'Cuarenta grados a la sombra. ¿Quién resiste?'), preco: 35, tons: tons('turquesa branco preto coral amarelo') },
  xadrez: { camada: 'blusa', nome: T('Camisa xadrez', 'Checked shirt', 'Camisa a cuadros'), desc: T('Festa junina o ano inteiro.', 'June festival all year round.', 'Fiesta de junio todo el año.'), preco: 95, tons: tons('vermelho mar verde grafite') },
  florida: { camada: 'blusa', nome: T('Camisa florida', 'Flowered shirt', 'Camisa floreada'), desc: T('Férias, mesmo na terça-feira.', 'A holiday, even on a Tuesday.', 'Vacaciones, aunque sea martes.'), preco: 110, tons: tons('turquesa coral noite roxo') },
  corta: { camada: 'blusa', nome: T('Corta-vento', 'Windbreaker', 'Cortavientos'), desc: T('O vento sul perde a discussão.', 'The south wind loses the argument.', 'El viento sur pierde la discusión.'), preco: 160, grossa: true, tons: tons('turquesa+amarelo preto+vermelho coral+branco roxo+amarelo') },
  baby: { camada: 'blusa', nome: T('Babylook', 'Baby tee', 'Camiseta ajustada'), desc: T('Justa, mas não prende ninguém.', 'Tight, but it holds nobody back.', 'Ajustada, pero no frena a nadie.'), preco: 55, quem: 'teo', tons: tons('rosa branco preto amarelo') },
  top: { camada: 'blusa', nome: T('Top', 'Crop top', 'Top'), desc: T('Praia, academia ou padaria.', 'Beach, gym or bakery.', 'Playa, gimnasio o panadería.'), preco: 50, quem: 'teo', tons: tons('preto branco coral turquesa') },
  listrada: { camada: 'blusa', nome: T('Camisa listrada', 'Striped shirt', 'Camisa a rayas'), desc: T('Cara de quem resolve pelo telefone.', 'Looks like someone who sorts things out by phone.', 'Cara de quien lo resuelve por teléfono.'), preco: 120, quem: 'nando', tons: tons('branco mar rosa') },
  terno: { camada: 'blusa', nome: T('Paletó', 'Suit jacket', 'Saco'), desc: T('Ninguém revista quem anda de paletó.', 'Nobody searches a person in a suit.', 'Nadie registra a quien anda de saco.'), preco: 680, grossa: true, tons: tons('grafite+vermelho noite+amarelo branco+turquesa preto+roxo') },
  jeans: { camada: 'calca', nome: T('Calça jeans', 'Jeans', 'Vaqueros'), desc: T('Quanto mais usa, melhor fica.', 'The more you wear them, the better they get.', 'Cuanto más se usan, mejor quedan.'), preco: 120, longa: true, tons: DOS_CONJUNTOS(13, 'jeans claro') },
  cargo: { camada: 'calca', nome: T('Calça cargo', 'Cargo trousers', 'Pantalón cargo'), desc: T('Tem bolso até para guardar bolso.', 'It has pockets to keep your pockets in.', 'Tiene bolsillos hasta para guardar bolsillos.'), preco: 130, longa: true, tons: tons('mangue areia preto grafite') },
  legging: { camada: 'calca', nome: T('Legging', 'Leggings', 'Mallas'), desc: T('Corre, pula e não rasga.', 'Runs, jumps and doesn’t rip.', 'Corre, salta y no se rompe.'), preco: 70, quem: 'teo', tons: tons('preto noite roxo coral') },
  short: { camada: 'calca', nome: T('Short jeans', 'Denim shorts', 'Short vaquero'), desc: T('Vento nas pernas, chave no bolso.', 'Wind on your legs, keys in your pocket.', 'Viento en las piernas, llaves en el bolsillo.'), preco: 60, quem: 'teo', tons: tons('claro jeans preto branco') },
  bermuda: { camada: 'calca', nome: T('Bermuda', 'Shorts', 'Bermudas'), desc: T('O uniforme oficial do domingo.', 'The official Sunday uniform.', 'El uniforme oficial del domingo.'), preco: 65, tons: tons('areia preto mangue noite') },
  praia: { camada: 'calca', nome: T('Bermuda florida', 'Flowered shorts', 'Bermudas floreadas'), desc: T('Seca antes de chegar em casa.', 'Dry before you get home.', 'Se seca antes de llegar a casa.'), preco: 70, quem: 'nando', tons: tons('turquesa coral noite') },
  social: { camada: 'calca', nome: T('Calça social', 'Dress trousers', 'Pantalón de vestir'), desc: T('Para casamento, audiência e golpe.', 'For weddings, hearings and scams.', 'Para bodas, audiencias y estafas.'), preco: 150, longa: true, tons: tons('grafite noite branco preto') },
  botina: { camada: 'pe', nome: T('Botina', 'Work boots', 'Botines'), desc: T('Pisou, tá pisado.', 'What it steps on stays stepped on.', 'Lo que pisa, pisado queda.'), preco: 140, cano: true, tons: DOS_CONJUNTOS(14, 'marrom preto areia') },
  texana: { camada: 'pe', nome: T('Bota texana', 'Cowboy boots', 'Botas tejanas'), desc: T('Faz toque-toque até no tapete.', 'Goes clip-clop even on carpet.', 'Hace toc-toc hasta en la alfombra.'), preco: 320, cano: true, tons: tons('marrom preto branco vermelho') },
  galocha: { camada: 'pe', nome: T('Galocha', 'Rubber boots', 'Botas de goma'), desc: T('Enchente? Que enchente?', 'Flood? What flood?', '¿Inundación? ¿Qué inundación?'), preco: 55, cano: true, tons: tons('amarelo verde vermelho preto') },
  tenis: { camada: 'pe', nome: T('Tênis', 'Trainers', 'Zapatillas'), desc: T('Para correr atrás ou para correr de.', 'For running after or running from.', 'Para correr detrás o para correr de.'), preco: 160, cano: true, tons: DOS_CONJUNTOS(14, 'branco preto vermelho turquesa') },
  sapato: { camada: 'pe', nome: T('Sapato social', 'Dress shoes', 'Zapatos de vestir'), desc: T('Brilha mais que o futuro.', 'Shinier than the future.', 'Brilla más que el futuro.'), preco: 190, tons: tons('marrom preto') },
  chinelo: { camada: 'pe', nome: T('Chinelo de dedo', 'Flip-flops', 'Ojotas'), desc: T('Calçado, arma e calço de porta.', 'Footwear, weapon and doorstop.', 'Calzado, arma y tope de puerta.'), preco: 15, tons: tons('noite preto verde rosa amarelo') },
};
export const CAMADAS: { id: Camada; nome: Txt }[] = [{ id: 'blusa', nome: T('Blusas', 'Tops', 'Blusas') }, { id: 'calca', nome: T('Calças', 'Trousers', 'Pantalones') }, { id: 'pe', nome: T('Calçados', 'Shoes', 'Calzado') }];
const SEU: Record<Quem, string> = { teo: 'botina', nando: 'tenis' };
/** One of the ten sets, as the garments it is made of. */
export const conjunto = (i: number, q: Quem): Look => ({ blusa: `jaqueta.${i}`, calca: `jeans.${i}`, pe: `${SEU[q]}.${i}` });
/** What buying a set puts into the wardrobe: it is there for both of them. */
export const doConjunto = (i: number): string[] => ['jaqueta', 'jeans', 'botina', 'tenis'].map((m) => `${m}.${i}`);
export const PADRAO: Record<Quem, Look> = { teo: conjunto(0, 'teo'), nando: conjunto(0, 'nando') };
/** What a new game starts with. */
export const DE_CASA = ['jaqueta.0', 'jeans.0', 'botina.0', 'tenis.0', 'camisa.0', 'chinelo.0'];
export const partes = (id: string): [string, number] => { const [m, n] = id.split('.'); return [m, +n || 0]; };
export const modelo = (id: string): Modelo => MODELOS[partes(id)[0]];
export const tom = (id: string): Tom => { const [m, n] = partes(id); return MODELOS[m].tons[n] ?? MODELOS[m].tons[0]; };
/** The colours the two were born with, for a dye of -1 (tools/people/cast.py). Shoes have a usual colour of their own, whoever wears them. */
const PROPRIA: Record<Quem, Record<'blusa' | 'calca', number>> = { teo: { blusa: 0xd8622a, calca: 0x3a4a63 }, nando: { blusa: 0x1f6f78, calca: 0x2b303a } }, SAPATARIA: Record<string, number> = { botina: 0x6b4028, tenis: 0xf0eee9 };
export const corDe = (id: string, q: Quem): number => { const c = tom(id).c, m = modelo(id).camada; return c >= 0 ? c : m === 'pe' ? SAPATARIA[partes(id)[0]] ?? 0xf0eee9 : PROPRIA[q][m]; };
/** Picture of a garment as one of the two wears it, or of a whole set by its number (tools/roupas.mjs takes them). */
export const retratoDe = (q: Quem, id: string | number): string => `assets/roupas/${q}-${String(id).replace('.', '-')}.webp`;
export const existe = (id: string | undefined, c: Camada, q: Quem): boolean => { if (!id) return false; const [m, n] = partes(id), M = MODELOS[m]; return !!M && M.camada === c && !!M.tons[n] && (!M.quem || M.quem === q); };
/** Garments of one layer that fit one of the two. */
export const doTipo = (c: Camada, q: Quem): string[] => Object.keys(MODELOS).filter((m) => MODELOS[m].camada === c && (!MODELOS[m].quem || MODELOS[m].quem === q));
/** Everything of a look that still exists, the rest from the usual clothes. */
export const inteiro = (l: Partial<Look> | undefined, q: Quem): Look => ({ blusa: existe(l?.blusa, 'blusa', q) ? l!.blusa! : PADRAO[q].blusa, calca: existe(l?.calca, 'calca', q) ? l!.calca! : PADRAO[q].calca, pe: existe(l?.pe, 'pe', q) ? l!.pe! : PADRAO[q].pe });
/** Dyes of a cut that can be had: prizes only show once they are owned. */
export const tingidas = (m: string, armario: string[]): number[] => MODELOS[m].tons.map((_, i) => i).filter((i) => !MODELOS[m].tons[i].premio || armario.includes(`${m}.${i}`));
/** A second dye of something already owned costs less than the first. */
export const precoDe = (id: string, armario: string[]): number => { const [m] = partes(id), M = MODELOS[m]; return armario.includes(id) ? 0 : armario.some((q) => partes(q)[0] === m) ? Math.max(5, Math.round((M.preco * 0.4) / 5) * 5) : M.preco; };
/** Name of a garment with its dye. */
export const nomeDe = (id: string): Txt => fmt(T('{r}: {c}', '{r}: {c}', '{r}: {c}'), { r: modelo(id).nome, c: tom(id).nome });
/** The files that make up a look. */
export function pecas(q: Quem, l: Look, camisa = '', colete: Colete | '' = ''): string[] {
  const b = camisa ? 'camisa' : partes(l.blusa)[0], c = partes(l.calca)[0], p = partes(l.pe)[0], o = [MODELOS[p].cano && MODELOS[c].longa ? p + '_c' : p, c, b]; if (colete) o.push(colete + (MODELOS[b].grossa ? '_g' : '')); return o.map((n) => `${q}.${n}`);
}
/** The colours of a look by slot: 12 top, 13 trousers, 14 shoes, 15 trim. */
export function cores(l: Look): Outfit { const o: Outfit = {}, b = tom(l.blusa), c = tom(l.calca); if (b.c >= 0) o[12] = b.c; if (c.c >= 0) o[13] = c.c; o[14] = corDe(l.pe, 'teo'); if (b.c2 !== undefined) o[15] = b.c2; return o; }
/** Dresses one of the two. */
export function vestir(p: { id: string; wear(o: Outfit, pecas?: string[], camisa?: string, estampa?: string): void }, l: Look, camisa = '', colete: Colete | '' = '') {
  const q: Quem = p.id === 'nando' ? 'nando' : 'teo';
  p.wear(cores(l), pecas(q, l, camisa, colete), camisa, camisa || tom(l.blusa).estampa);
}

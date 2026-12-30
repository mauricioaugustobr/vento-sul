// The passport of Brazil: every city has a few sights; whoever goes there and takes the picture gets a stamp, and learns something true.
import { fmt, money, type Txt } from '../core/i18n.ts';
import { CIDADE } from '../world/map.ts';
import type { Game } from './game.ts';
import type { Director } from './director.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
/** Sights of São Telmo; the other cities bring their own. */
export const POSTAIS_ST: NonNullable<typeof CIDADE.postais> = [
  { k: 'bondeTopo', nome: T('Bondinho da Candeia', 'Candeia Cable Car', 'Teleférico de la Candeia'), fato: T('O Bondinho do Pão de Açúcar abriu em 1912. Foi o primeiro do Brasil e o terceiro do mundo.', 'The Sugarloaf cable car opened in 1912. It was the first in Brazil and the third in the world.', 'El teleférico del Pan de Azúcar abrió en 1912. Fue el primero de Brasil y el tercero del mundo.'), r: 7 },
  { k: 'farol', nome: T('Farol da Ponta', 'Point Lighthouse', 'Faro de la Punta'), fato: T('O Farol da Barra, em Salvador, existe desde 1698 e é o mais antigo das Américas.', 'The Barra lighthouse in Salvador dates from 1698 and is the oldest in the Americas.', 'El Faro da Barra, en Salvador, existe desde 1698 y es el más antiguo de las Américas.'), r: 8 },
  { k: 'igreja', nome: T('Igreja Matriz', 'Mother Church', 'Iglesia Matriz'), fato: T('As fitinhas do Bonfim medem 47 centímetros: o comprimento do braço direito da imagem do Senhor do Bonfim.', 'The Bonfim ribbons are 47 centimetres long: the length of the right arm of the statue of Our Lord of Bonfim.', 'Las cintas de Bonfim miden 47 centímetros: el largo del brazo derecho de la imagen del Señor de Bonfim.'), r: 7 },
  { k: 'navio', nome: T('Cais do Rainha do Atlântico', 'Quay of the Rainha do Atlântico', 'Muelle del Rainha do Atlântico'), fato: T('O Porto de Santos é o maior da América Latina e recebe perto de um milhão de cruzeiristas por temporada.', 'The port of Santos is the largest in Latin America and sees close to a million cruise passengers a season.', 'El puerto de Santos es el mayor de América Latina y recibe cerca de un millón de cruceristas por temporada.'), r: 9 },
  { k: 'mirante', nome: T('Mirante da Serra', 'Mountain Lookout', 'Mirador de la Sierra'), fato: T('A Mata Atlântica já cobriu cerca de 15% do Brasil. Restam por volta de 12% dela em pé.', 'The Atlantic Forest once covered about 15% of Brazil. Some 12% of it is still standing.', 'La Mata Atlántica cubrió cerca del 15% de Brasil. Queda en pie alrededor del 12%.'), r: 8 },
];
export const postaisDe = (c = CIDADE) => c.postais ?? (c.id === 'saotelmo' ? POSTAIS_ST : []);
export const id = (k: string, c = CIDADE.id) => `${c}.${k}`;
export const quantos = (l: string[], c = CIDADE.id) => l.filter((q) => q.startsWith(c + '.')).length;
const PREMIO = 400;

/** The picture, the stamp and the story of the place. */
export function carimba(g: Game, d: Director, k: string) {
  const L = postaisDe(), q = L.find((p) => p.k === k), s = d.save, P = g.player; if (!q || s.postais.includes(id(k))) return; s.postais.push(id(k)); const n = quantos(s.postais), N = L.length; P.busy = 1.5; const m = P.me, hold = m.an.hold, item = m.item; m.an.hold = 'filmar'; m.item = 'celular';
  g.combat.after(0.75, () => { g.audio?.ui('foto'); g.hud?.fade(0.6, 0.02); }); g.combat.after(0.87, () => g.hud?.fade(0, 0.5)); g.combat.after(1.5, () => { if (m.an.hold === 'filmar') { m.an.hold = hold; m.item = item; } }); g.combat.after(0.9, () => g.hud?.toast(q.nome, q.fato, 'foto')); g.combat.after(1.4, () => g.audio?.ui('caixa'));
  if (n >= N) {
    // The last stamp and the reward are saved together. Only the celebration waits.
    P.money += PREMIO;
    g.combat.after(5, () => { g.audio?.ui('ganhou'); g.hud?.banner(fmt(T('{c} carimbada', '{c}: page complete', '{c}: página completa'), { c: CIDADE.nome }), fmt(T('Todos os cartões-postais da cidade. {n} de prêmio.', 'Every sight of the city. {n} as a reward.', 'Todas las postales de la ciudad. {n} de premio.'), { n: money(PREMIO) }), 'lugar'); });
  } else g.combat.after(3, () => g.hud?.toast(fmt(T('Passaporte: {n} de {N}', 'Passport: {n} of {N}', 'Pasaporte: {n} de {N}'), { n, N }), CIDADE.nome, 'foto'));
  d.store();
}

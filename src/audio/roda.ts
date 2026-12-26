import type { Partitura } from './partitura.ts';

// Alexina de Magalhães Pinto, Cantigas das Creanças e do Povo e Danças Populares.
// Livraria Francisco Alves, 1916. Printed page 49 gives both endings of O limão.
const livro = 'Alexina de Magalhães Pinto · 1916 · ';
const url = 'https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=';
function melodia(frases: [string, (number | [number, number])[]][], vezes: number) {
  const notas: number[][] = [], versos: [number, string][] = [];
  let t = 0;
  for (let i = 0; i < vezes; i++) {
    for (const [frase, ns] of frases) {
      versos.push([t, frase]);
      for (const n of ns) {
        const [m, d] = typeof n === 'number' ? [n, 0.5] : n;
        if (m) notas.push([t, d, m]);
        t += d;
      }
    }
  }
  return { notas, versos };
}
// E-flat major. The pickup leads into the dotted rhythm of the first complete bar.
const peixe = melodia([
  ['Como pode viver o peixe', [70, 70, [70, .75], [68, .125], [68, .125], 65, 72, 72, 70]],
  ['Sem ser dentro d’água fria?', [67, 70, 70, 68, 65, 62, [63, .75], [0, .25]]],
  ['Assim posso eu viver', [67, 70, 70, 68, 65, 72, 72, 70]],
  ['Sem a tua companhia.', [67, 70, 70, 68, 65, 62, [63, .75], [0, .25]]],
  ['Sem a tua, sem a tua,', [67, 70, 70, 68, 65, 72, 72, 70]],
  ['Sem a tua companhia.', [67, 70, 70, 68, 65, 62, [63, 1]]],
], 2);
const limao = melodia([
  ['O limão andou na roda, ó limão', [[64, .25], [65, .25], 67, 72, 72, 72, 71, [69, .25], [67, .25], 65]],
  ['Ele andou de mão em mão, ó limão', [[65, .25], [67, .25], 69, 72, 71, 69, 69, [67, .25], [65, .25], 64]],
  ['Não chores, fulana,', [67, 67, [65, .25], [64, .25], 62]],
  ['Não chores, fulana, não.', [65, 65, [64, .25], [62, .25], 60]],
  ['Tira um verso ao teu amor, ó limão', [[64, .25], [69, .25], 67, 65, 64, 62, 62, [60, .25], [59, .25], 60]],
  ['O limão andou na roda, ó limão', [[64, .25], [65, .25], 67, 72, 72, 72, 71, [69, .25], [67, .25], 65]],
  ['Ele andou de mão em mão, ó limão', [[65, .25], [67, .25], 69, 72, 71, 69, 69, [67, .25], [65, .25], 64]],
  ['Não chores, fulana,', [67, 67, [65, .25], [64, .25], 62]],
  ['Não chores, fulana, não.', [65, 65, [64, .25], [62, .25], 60]],
  ['Tira um verso ao teu amor, ó limão', [[64, .25], [69, .25], 67, 65, 64, 62, 65, 64, 62, 60]],
], 1);
export const RODA: Partitura[] = [
  { titulo: 'Peixe Vivo', autor: 'Tradicional · Minas Gerais', edicao: livro + 'p. 134–135', fonte: url + '139', bpm: 90, ...peixe },
  { titulo: 'O Limão', autor: 'Tradicional · Rio de Janeiro', edicao: livro + 'p. 48–49', fonte: url + '53', bpm: 84, ...limao },
];

import type { Partitura } from './partitura.ts';

// Melodias tradicionais, transcritas das pautas de Alexina de Magalhães Pinto.
// A própria autora registra na p. 204 a conclusão em 1911 e a impressão em 1916.
// https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=208
// A página do PDF é a página impressa mais quatro. A ortografia foi atualizada.
const livro = 'Alexina de Magalhães Pinto, Cantigas das Creanças e do Povo e Danças Populares, Francisco Alves, 1916';
const pdf = 'https://digital.bbm.usp.br/bitstream/bbm/7999/1/45000036107_Output.o.pdf#page=';

// Cada pauta traz a primeira quadra. Repetimos a melodia para as demais quadras
// impressas na página anterior. Uma batida vale uma semínima, inclusive na anacruse.
function cantiga(titulo: string, pagina: number, bpm: number, periodo: number,
  melodia: number[][], entradas: [number, number, number, number],
  quadras: [string, string, string, string][]): Partitura {
  const notas: number[][] = [];
  const versos: [number, string][] = [];
  quadras.forEach((linhas, i) => {
    const inicio = i * periodo;
    for (const [t, duracao, midi] of melodia) notas.push([inicio + t, duracao, midi]);
    linhas.forEach((linha, j) => versos.push([inicio + entradas[j], linha]));
  });
  return {
    titulo, autor: 'Tradição popular brasileira', bpm, notas, versos,
    edicao: `${livro}, pp. ${pagina - 1}–${pagina}`, fonte: pdf + (pagina + 4),
  };
}

export const CANTIGAS: Partitura[] = [
  // 3/4, três bemóis. O mi de “ao” tem bequadro. A anacruse ocupa um tempo.
  cantiga('Terezinha de Jesus', 65, 112, 24, [
    [0, .5, 67], [.5, .5, 63],
    [1, 1, 60], [2, 1, 60], [3, .5, 67], [3.5, .5, 63],
    [4, 1, 60], [5, 1, 60], [6, .5, 67], [6.5, .5, 67],
    [7, 1, 68], [8, 1, 67], [9, .5, 65], [9.5, .5, 64],
    [10, 1, 65], [12, .5, 65], [12.5, .5, 65],
    [13, .5, 65], [13.5, .5, 65], [14, 1, 63], [15, .5, 62], [15.5, .5, 60],
    [16, 1, 68], [17, 1, 67], [18, .5, 67], [18.5, .5, 68],
    [19, 1, 67], [20, 1, 65], [21, .5, 63], [21.5, .5, 62],
    [22, 1, 60],
  ], [0, 6, 12, 18], [
    ['Terezinha de Jesus', 'De uma queda foi ao chão.', 'Acudiram três cavaleiros,', 'Todos três, chapéu na mão.'],
    ['O primeiro foi seu pai,', 'O segundo seu irmão', 'E o terceiro foi aquele', 'A quem ela deu a mão.'],
    ['Terezinha levantou-se,', 'Levantou-se lá do chão', 'E, sorrindo, disse ao noivo', '“Eu te dou meu coração!”'],
  ]),
  // 3/4, dó maior. Só a primeira pauta de três sistemas da p. 70 pertence a esta cantiga.
  cantiga('O Cravo e a Rosa', 70, 100, 24, [
    [0, .5, 67],
    [.5, 1, 67], [1.5, .5, 64], [2, .5, 72], [2.5, .5, 71], [3, .5, 69],
    [3.5, 1, 67], [4.5, 1, 64], [6, .5, 69],
    [6.5, 1, 69], [7.5, .5, 65], [8, .5, 72], [8.5, .5, 71], [9, .5, 69],
    [9.5, 1, 67], [10.5, .5, 67], [11.5, 1, 67],
    [12.5, 1, 72], [13.5, .5, 72], [14, .5, 71], [14.5, .5, 74], [15, .5, 72],
    [15.5, 1, 71], [16.5, .5, 69], [17.5, 1, 69],
    [18.5, 1, 67], [19.5, .5, 71], [20, .5, 69], [20.5, .5, 65], [21, .5, 62],
    [21.5, 1, 60], [22.5, 1, 60],
  ], [0, 6, 11.5, 17.5], [
    ['O cravo brigou co’a rosa,', 'Defronte da nossa casa.', 'O cravo saiu ferido,', 'A rosa espedaçada.'],
    ['O cravo ficou doente,', 'A rosa foi visitar.', 'A rosa teve um desmaio,', 'O cravo pôs-se a chorar.'],
  ]),
  // 2/4, dois bemóis. “Menina” está sob as notas da p. 41, mas não na quadra da p. 40.
  cantiga('Sapo Jururu', 41, 72, 16, [
    [0, .75, 65], [.75, .25, 67], [1, .5, 65], [1.5, .5, 62],
    [2, 1, 70], [3.5, .5, 65],
    [4, 1, 67], [5, .5, 65], [5.5, .5, 62],
    [6, .75, 63], [6.75, .25, 63],
    [8, .75, 72], [8.75, .25, 72], [9, .5, 72], [9.5, .5, 74],
    [10, .75, 75], [10.75, .25, 72], [11, .25, 69], [11.25, .25, 65], [11.5, .25, 65],
    [12, .75, 69], [12.75, .25, 69], [13, .5, 69], [13.5, .5, 67],
    [14, .5, 65], [14.5, 1, 70],
  ], [0, 3.5, 8, 12], [
    ['Sapo jururu,', 'Na beira do rio.', 'Quando o sapo grita, menina,', 'É porque está com frio.'],
    ['Sapo jururu,', 'Na beira do mar.', 'Quando o sapo grita, menina,', 'É porque quer casar.'],
  ]),
];

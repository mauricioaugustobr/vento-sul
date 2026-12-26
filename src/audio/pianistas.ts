import type { Partitura } from './partitura.ts';

// Transcrições das edições indicadas abaixo. Os andamentos e a distribuição
// das pequenas notas de ornamento são escolhas de interpretação para o jogo.
type Compasso = number[][];
function compassos(tempos: number, barras: Compasso[], inicio = 0) {
  return barras.flatMap((barra, i) =>
    barra.map(([t, d, ...notas]) => [inicio + i * tempos + t, d, ...notas]));
}

// Bach, compassos 1–19, até o retorno a dó maior. Em cada meio compasso
// a segunda voz entra uma semicolcheia depois do baixo e fica ligada.
function bach() {
  const harmonias = [
    [60, 64, 67, 72, 76], [60, 62, 69, 74, 77], [59, 62, 67, 74, 77], [60, 64, 67, 72, 76],
    [60, 64, 69, 76, 81], [60, 62, 66, 69, 74], [59, 62, 67, 74, 79], [59, 60, 64, 67, 72],
    [57, 60, 64, 67, 72], [50, 57, 62, 66, 72], [55, 59, 62, 67, 71], [55, 58, 64, 67, 73],
    [53, 57, 62, 69, 74], [53, 56, 62, 65, 71], [52, 55, 60, 67, 72], [52, 53, 57, 60, 65],
    [50, 53, 57, 60, 65], [43, 50, 55, 59, 65], [48, 52, 55, 60, 64],
  ];
  return compassos(2, harmonias.flatMap(([baixo, voz, a, b, c]) => {
    const metade = [[0, 2, baixo], [.25, 1.75, voz],
      ...[a, b, c, a, b, c].map((n, i) => [.5 + i * .25, .25, n])];
    return [metade, metade];
  }));
}

// Mozart, tema inteiro antes da variação I. As duas seções têm ritornelo.
function mozart() {
  const par = (n: number, a: number, b: number) => [[0, 1, a, n], [1, 1, b, n]];
  const frase = [par(72, 48, 60), par(79, 64, 60), par(81, 65, 60),
    par(79, 64, 60), par(77, 62, 57), par(76, 60, 55)];
  const fim = [[0, 2, 48, 72]];
  const a = [...frase, [[0, 1, 53, 74], [1, 1, 55], [1, .75, 74], [1.75, .25, 76]], fim];
  const volta = (n: number, acima: number) =>
    [[0, .625, n], [.625, .125, acima], [.75, .125, n], [.875, .125, n - 2]];
  const b = [par(79, 64, 55), par(77, 62, 55), par(76, 60, 55), par(74, 59, 55),
    par(79, 64, 55), par(77, 62, 55),
    [[0, 1, 60], ...volta(76, 77), [1, .75, 60, 76], [1.75, .25, 62, 77]],
    [[0, 2, 55], [0, 1, 60, 76], [1, 1, 59, 74]], ...frase,
    [[0, 1, 53], ...volta(74, 76), [1, 1, 55], [1, .75, 74], [1.75, .25, 76]], fim];
  return compassos(2, [...a, ...a, ...b, ...b]);
}

// Beethoven, 3/8, uma batida por colcheia. Anacruse, primeira seção
// repetida e volta do tema, até a cadência anterior ao segundo episódio.
function beethoven() {
  const grupo = (t: number, ...ns: number[]) => ns.map((n, i) => [t + i / 2, .5, n]);
  const arpejo = (baixo: number[], n: number, a: number, b: number, c: number, d = 1) =>
    [[0, d, n], ...grupo(0, ...baixo), ...grupo(1.5, a, b, c)];
  const la = [45, 52, 57], mi = [40, 52, 56];
  const motivo = grupo(0, 76, 75, 76, 71, 74, 72);
  const tema = [motivo, arpejo(la, 69, 60, 64, 69), arpejo(mi, 71, 64, 68, 71),
    arpejo(la, 72, 64, 76, 75), motivo, arpejo(la, 69, 60, 64, 69), arpejo(mi, 71, 64, 72, 71)];
  const volta = [
    arpejo(la, 69, 71, 72, 74),
    arpejo([48, 55, 60], 76, 67, 77, 76, 1.5),
    arpejo([43, 55, 59], 74, 65, 76, 74, 1.5),
    arpejo(la, 72, 64, 74, 72, 1.5),
    [[0, 1, 71], ...grupo(0, 40, 52, 64, 64, 76, 64)],
    grupo(0, 76, 76, 88, 75, 76, 75),
    [[0, 1, 76], ...grupo(.5, 75, 76, 75, 76, 75)],
    ...tema,
  ];
  return [...grupo(0, 76, 75), ...compassos(3, [
    ...tema, [[0, 2, 69], ...grupo(0, ...la), ...grupo(2, 76, 75)],
    ...tema, ...volta, ...volta, [[0, 1, 69], ...grupo(0, ...la)],
  ], 1)];
}

// Chopin, prelúdio completo. O mi de anacruse ocupa a última semínima
// do compasso inicial. As ligaduras atravessam as barras 5–6, 7–8 e 15–16.
function chopin() {
  const acorde = [52, 62, 64, 68, 71];
  const resposta = [[0, 2, ...acorde], [2, 1, 74, 78]];
  const ascensao = [[0, 1, 45], [0, .75, 72, 75], [.75, .25, 73, 76]];
  return [[0, 1, 64], ...compassos(3, [
    [[0, 1, 40], [0, .75, 71], [.75, .25, 73], [1, 1, ...acorde], [2, 1, ...acorde]],
    resposta,
    [...ascensao, [1, 1, 57, 64, 73, 81], [2, 1, 57, 64, 73, 81]],
    [[0, 2, 57, 64, 73, 81], [2, 1, 64, 73]],
    [[0, 1, 40], [0, .75, 61, 70], [.75, .25, 71], [.75, 4.25, 62],
      [1, 1, 52, 59, 66, 74], [2, 1, 52, 59, 66, 74]],
    [[0, 2, 52, 59, 66, 74], [2, 1, 62, 68]],
    [[0, 1, 33], [0, .75, 62, 68], [.75, .25, 69], [.75, 1.25, 61],
      [1, 1, 52, 57, 64, 73], [2, 1, 52, 57, 61, 64], [2, 3, 73]],
    [[0, 2, 52, 57, 61, 64], [2, 2, 64]],
    [[0, 1, 40, 68], [0, .75, 73], [.75, .25, 74], [1, 1, ...acorde], [2, 1, ...acorde]],
    resposta,
    [...ascensao, [1, 2, 73, 76], [1, 1, 57, 64, 69, 81, 85], [2, 1, 57, 64, 69, 81, 85]],
    [[0, 2, 54, 61, 64, 66, 70, 73, 76, 82, 85], [2, 1, 70, 73]],
    [[0, 1, 35], [0, .75, 70, 73], [.75, .25, 74], [.75, 1.25, 71],
      [1, 1, 54, 62, 78], [2, 1, 54, 62, 69, 78]],
    [[0, 2, 52, 59, 62, 68, 78], [2, 1, 62, 68]],
    [[0, 1, 33], [0, .75, 62, 71], [.75, .25, 61], [.75, .125, 69], [.875, 4.125, 69],
      [1, 1, 52, 57, 64, 73, 81], [2, 1, 52, 57, 64, 73, 81]],
    [[0, 2, 57, 64, 73, 81]],
  ], 1)];
}

// Joplin, introdução e primeiro tema, com as duas casas de repetição.
// A última casa termina aqui no dó, antes da anacruse do próximo tema.
function joplin() {
  const oitava = (n: number) => [n, n + 12];
  const baixo = (...acordes: number[][]) => acordes.map((ns, i) => [i / 2, .5, ...ns]);
  const sincopa = ([a, b, c, d, e, f, g]: number[][]) =>
    [[0, .25, ...a], [.25, .25, ...b], [.5, .25, ...c], [.75, .5, ...d],
      [1.25, .25, ...e], [1.5, .25, ...f], [1.75, .25, ...g]];
  function descida(n: number) {
    return [[0, .25, ...oitava(n + 5)], [.25, .25, ...oitava(n + 7)], [.5, .25, ...oitava(n + 3)],
      [.75, .5, ...oitava(n)], [1.25, .25, ...oitava(n + 2)]];
  }
  const chamada = [[1.5, .25, 62], [1.75, .25, 63]];
  const intro = [
    [...descida(69), [1.5, .5, ...oitava(67)]],
    [...descida(57), [1.5, .5, ...oitava(55)]],
    [...descida(45), [1.5, .25, ...oitava(45)], [1.75, .25, ...oitava(44)]],
    [[0, .5, 43, 55], [1, .5, 31, 43, 67, 71, 74, 79], [1.5, .5, 55, 59], ...chamada],
  ];
  const doMaior = [52, 55, 60], doAgudo = [72, 76, 84], re = [74, 77, 86], mi = [76, 79, 88];
  const entrada = [...baixo([48], doMaior, oitava(43), [55, 58, 60]),
    [0, .25, 64], [.25, .5, 72], [.75, .25, 64], [1, .5, 72], [1.5, .25, 64], [1.75, 1.25, 72]];
  const subida = [...baixo(oitava(41), [57, 60], oitava(40), [55, 60]),
    [1, .25, 72], [1.25, .25, ...doAgudo], [1.5, .25, ...re], [1.75, .25, 75, 78, 87]];
  const floreio = [[0, .25, ...mi], [.25, .25, ...doAgudo], [.5, .25, ...re], [.75, .5, ...mi],
    [1.25, .25, 71, 74, 83], [1.5, .5, ...re]];
  const resposta = [...baixo([43], doMaior, [43], [53, 55, 59]), ...floreio];
  const acordeLongo = [0, 1.5, ...doAgudo];
  const oitavas = sincopa([76, 72, 74, 76, 72, 74, 72].map(oitava));
  const tema = [
    entrada, subida, resposta,
    [...baixo([48], doMaior, doMaior, [55, 59]), acordeLongo, ...chamada],
    entrada,
    [...baixo(oitava(41), [57, 60], oitava(40), oitava(39)),
      [1, .5, 72], [1.5, .25, 69, 72, 81], [1.75, .25, 67, 72, 79]],
    [...baixo(oitava(38), [50, 54, 57, 60], [50], [54, 57, 60]),
      ...sincopa([[66, 72, 78], oitava(69), oitava(72), oitava(76), oitava(74), oitava(72), oitava(69)])],
    [...baixo([55, 59], oitava(43), oitava(45), oitava(47)), [0, 1.5, ...re], ...chamada],
    entrada, subida, resposta,
    [...baixo([48], doMaior, [55, 60, 64]), acordeLongo, [1.5, .25, 72, 84], [1.75, .25, 74, 86]],
    [...baixo(oitava(48), [55, 60, 64], oitava(46), [55, 60, 64]), ...oitavas],
    [...baixo(oitava(45), [57, 60, 65], oitava(44), [56, 60, 65]), ...oitavas],
    [...baixo(oitava(43), [55, 60, 64], [43], [55, 59]), ...floreio],
  ];
  return compassos(2, [...intro, ...tema,
    [...baixo([48, 55, 60], oitava(43), oitava(45), oitava(47)), acordeLongo, ...chamada],
    ...tema, [...baixo([48, 55, 60], oitava(43), oitava(36)), [0, 1.25, ...doAgudo]],
  ]);
}

export const PIANISTAS: Partitura[] = [
  {
    titulo: 'Für Elise', autor: 'Ludwig van Beethoven', bpm: 144, notas: beethoven(),
    edicao: 'Neue Briefe Beethovens, ed. Ludwig Nohl, J. G. Cotta, 1867, pp. 28–29 · WoO 59',
    fonte: 'https://upload.wikimedia.org/wikipedia/commons/7/7c/IMSLP103834-PMLP14377-F%C3%BCr_Elise,_Beethoven-WoO.059,_1867.pdf',
  },
  {
    titulo: 'Prelúdio em dó maior', autor: 'Johann Sebastian Bach', bpm: 68, notas: bach(),
    edicao: 'Bach-Gesellschaft XIV, ed. Franz Kroll, Breitkopf & Härtel, 1866, p. 3 · BWV 846, c. 1–19',
    fonte: 'https://vmirror.imslp.org/files/imglnks/usimg/9/96/IMSLP02206-BWV0846.pdf#page=3',
  },
  {
    titulo: 'Ah, vous dirai-je, maman', autor: 'Wolfgang Amadeus Mozart', bpm: 100, notas: mozart(),
    edicao: 'Mozarts Werke XXI, nº 6, Breitkopf & Härtel, 1878, p. 36 · K. 265, tema',
    fonte: 'https://vmirror.imslp.org/files/imglnks/usimg/7/70/IMSLP24784-PMLP55775-Mozart_12_Variations_K.265.pdf',
  },
  {
    titulo: 'Prelúdio em lá maior', autor: 'Frédéric Chopin', bpm: 76, notas: chopin(),
    edicao: 'Friedrich Chopin’s Werke VI, Breitkopf & Härtel, 1878, p. 7 · Op. 28, nº 7',
    fonte: 'https://vmirror.imslp.org/files/imglnks/usimg/3/3f/IMSLP254000-PMLP02344-39087013480829op28.pdf#page=9',
  },
  {
    titulo: 'The Entertainer', autor: 'Scott Joplin', bpm: 86, notas: joplin(),
    edicao: 'The Entertainer, A Rag Time Two Step, John Stark & Son, 1902, pp. 2–3 · Introdução e tema A',
    fonte: 'https://vmirror.imslp.org/files/imglnks/usimg/8/80/IMSLP02607-Joplin_-_The_Entertainer.pdf#page=2',
  },
];

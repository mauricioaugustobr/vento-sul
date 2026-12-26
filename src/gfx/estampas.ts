// Local screen prints, in millimetres on the same four panels as the fan shirts.
type C = CanvasRenderingContext2D;
const areia = '#ffebc7', tinta = '#124052', azul = '#112a38', coral = '#ff623e', ouro = '#ffb538', espuma = '#6be7ce';
const forma = (c: C, cor: string, d: string) => { c.fillStyle = cor; c.fill(new Path2D(d)); };
function disco(c: C, cor: string, x: number, y: number, r: number) {
  c.fillStyle = cor; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill();
}
function nome(c: C, s: string, y: number, w: number, h: number, cor: string) {
  c.save(); c.font = h + 'px Anton, Impact, sans-serif'; c.textAlign = 'center'; c.fillStyle = cor;
  c.translate(0, y); c.scale(w / c.measureText(s).width, 1); c.fillText(s, 0, 0); c.restore();
}
function asas(c: C, lado: number) {
  if (lado) {
    c.translate(0,210);
    for (const x of [-1,1]) {
      c.save(); c.scale(x,1);
      forma(c,tinta,'M41 -25H153L136 -8H41ZM44 -2H128L113 13H44Z');
      forma(c,coral,'M40 19H106L92 33H40Z'); c.restore();
    }
    disco(c,tinta,0,0,38); disco(c,areia,0,0,32);
    forma(c,coral,'M0 -26L22 18L0 9L-22 18Z');
    nome(c,'SÃO TELMO',78,167,34,tinta); return;
  }
  c.translate(0, 344); c.scale(.78,.78);
  disco(c, ouro, 0, 0, 125);
  c.save(); c.clip(new Path2D('M-125 0A125 125 0 1 0 125 0A125 125 0 1 0 -125 0'));
  c.fillStyle = coral; c.fillRect(-130, -33, 260, 160);
  for (let i = 0; i < 6; i++) { c.fillStyle = areia; c.fillRect(-130, -34 + i * 17, 260, 2 + i); }
  forma(c, tinta, 'M-145 54L-77 11L-62 24L-34 6L4 40L37 31L68 46L112 11L136 27V140H-145Z');
  forma(c, areia, 'M-140 65Q-72 50 -10 66T144 64V140H-140Z');
  for (let j = 0; j < 4; j++) {
    const y = 75 + 14 * j;
    forma(c, tinta, 'M-135 '+y+'q63 -13 130 0t145 -2v8q-68 16 -145 3t-130 0Z');
  }
  c.restore();
  // A single-engine propeller plane with a white keyline and a trailing stripe.
  c.save(); c.rotate(-.37);
  const plane = new Path2D('M-145 -13L-125 -52L-109 -52L-107 -20L-38 -16L-62 -96L-39 -96L23 -18L68 -18Q95 -47 113 -20L133 -13L133 9L68 14L-26 105L-55 105L-21 13L-107 1L-137 19L-151 18L-129 -2Z');
  c.strokeStyle = areia; c.lineWidth = 12; c.lineJoin = 'round'; c.stroke(plane); c.fillStyle = tinta; c.fill(plane);
  forma(c, areia, 'M-111 -9L118 -6L110 0L-105 -5ZM78 -18Q95 -36 105 -18Z');
  c.fillStyle = tinta; c.fillRect(141,-34,5,65); c.fillStyle = coral; c.fillRect(-50,83,45,9); c.restore();
  nome(c, 'AEROCLUBE', -140, 242, 55, tinta); nome(c, 'SÃO TELMO', 181, 204, 43, tinta);
  for (const x of [-1,1]) { c.save(); c.scale(x,1); forma(c, coral, 'M110 151H150L142 159H110ZM110 165H138L129 173H110Z'); c.restore(); }
}
function maresia(c: C, lado: number) {
  c.translate(lado ? 0 : 75, lado ? 340 : 228);
  const k = lado ? .9 : .33; c.scale(k,k);
  disco(c, coral, 19,-25,110);
  c.save(); c.beginPath(); c.arc(19,-25,110,0,2*Math.PI); c.clip();
  c.fillStyle = ouro; c.fillRect(-115,-140,270,48);
  for (let i = 0; i < 6; i++) { c.fillStyle = azul; c.fillRect(-115,-50 + i*13,260,2+i); } c.restore();
  const wave = 'M-158 48C-87 55 -123 -114 -4 -99Q54 -94 53 -44C15 -83 -12 -20 46 5Q88 22 157 -5Q118 47 32 49Q-49 72 -158 48Z';
  c.strokeStyle = azul; c.lineWidth = 12; c.stroke(new Path2D(wave)); forma(c, espuma, wave);
  forma(c, azul, 'M-137 46C-79 37 -103 -62 -25 -75C-91 -45 -65 37 -137 46ZM-99 47C-46 20 -81 -40 -20 -58C-56 -34 -28 30 -99 47ZM-52 43C-21 21 -50 -22 -22 -36C-38 -2 -8 22 56 31Z');
  forma(c, areia, 'M-103 1Q-90 -99 -17 -105Q48 -111 56 -45Q29 -74 11 -44Q12 -65 -15 -62Q-38 -78 -62 -47Q-82 -45 -103 1Z');
  for (const [x,y,r] of [[-99,-88,8],[-65,-113,5],[-80,-127,9],[-111,-62,4],[66,-25,5]]) disco(c,areia,x,y,r);
  nome(c, 'MARESIA', 131, 303, 86, areia);
  if (lado) {
    nome(c, 'R Á D I O', -152, 146, 33, espuma); nome(c, 'S Ã O   T E L M O', 175, 189, 27, espuma);
    for (const x of [-1,1]) for (let i=0;i<3;i++) {
      c.beginPath(); c.arc(64*x,-166,29+i*13,(x<0?1:0)*Math.PI-.63,(x<0?1:0)*Math.PI+.63);
      c.strokeStyle = espuma; c.lineWidth=6; c.stroke();
    }
  }
}
export const LOCAIS = [
  { id: 'aeroclube', base: areia, gola: tinta, filete: coral, desenha: asas },
  { id: 'maresia', base: azul, gola: espuma, filete: ouro, desenha: maresia },
];
export type Local = typeof LOCAIS[number];

// Reuse one small repeating tile. Tiny flecks of light and shadow follow the knit.
let trama: CanvasPattern | null = null;
export function malha(c: C) {
  if (!trama) {
    const t = document.createElement('canvas'); t.width = t.height = 128;
    const g = t.getContext('2d')!, a = g.createImageData(128, 128);
    let seed = 375;
    for (let i = 0; i < a.data.length; i += 4) {
      seed = Math.imul(seed,1664525) + 1013904223 | 0;
      const fio = ((i >> 2) + (i >> 10)) % 3 === 0, claro = seed > 0;
      a.data[i] = a.data[i+1] = a.data[i+2] = claro ? 255 : 0;
      a.data[i+3] = ((seed >>> 21) & 7) + (fio ? 5 : 0);
    }
    g.putImageData(a,0,0); trama = c.createPattern(t,'repeat');
  }
  c.save(); c.resetTransform(); c.fillStyle = trama!; c.fillRect(0,0,c.canvas.width,c.canvas.height); c.restore();
}

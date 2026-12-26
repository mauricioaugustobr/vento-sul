// Baile do Catete. The two repeating fabrics sit side by side on one sheet.
type C = CanvasRenderingContext2D;

// Baile do Catete. As pontas das faixas entram nos vãos entre losangos.
function catete(c: C) {
  const ameixa = '#391636', vinho = '#891e42', coral = '#ff6158', creme = '#ffdeaf', gema = '#ffbd23';
  c.fillStyle = ameixa; c.fillRect(0, 0, 512, 512);
  for (let y = -128; y <= 640; y += 256) {
    c.beginPath();
    for (let x = -128; x <= 640; x += 128) c.lineTo(x, y + (x % 256 ? 60 : -60));
    for (const [i, cor] of [vinho, coral, ameixa, creme].entries()) {
      c.lineWidth = [160, 90, 51, 16][i]; c.strokeStyle = cor; c.stroke();
    }
  }
  for (let y = 0; y <= 512; y += 256) {
    for (let x = 0; x <= 512; x += 256) {
      const par = (x + y) % 512 === 0;
      const cores = par ? [ameixa, creme, coral, vinho, ameixa, gema] : [ameixa, coral, vinho, creme, ameixa, gema];
      for (const [i, r] of [123, 110, 96, 72, 56, 33].entries()) {
        c.fillStyle = cores[i]; c.beginPath();
        c.moveTo(x, y - r); c.lineTo(x + r * .85, y);
        c.lineTo(x, y + r); c.lineTo(x - r * .85, y); c.fill();
      }
    }
  }
}

export function folhaDico(c: C) {
  c.save();
  c.beginPath(); c.rect(0, 0, 512, 848); c.clip();
  c.scale(1, 848 / 512);
  catete(c);
  c.restore();

  // Ten double pinstripes per repeat in the trousers.
  c.save();
  c.translate(512, 0);
  c.scale(512 / 170, 1);
  c.fillStyle = '#bd6b37'; c.fillRect(0, 0, 170, 848);
  for (let i = 0; i < 10; i++) {
    c.fillStyle = '#854625'; c.fillRect(5 + 17 * i, 0, 3, 848);
    c.fillStyle = '#f4c894'; c.fillRect(8 + 17 * i, 0, 1.5, 848);
  }
  c.restore();
}

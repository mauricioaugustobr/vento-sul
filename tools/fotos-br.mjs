// Estúdio offline da frota. Lê as malhas detalhadas do Blender, sem alterar o jogo.
// node tools/fotos-br.mjs br001 br004   |   node tools/fotos-br.mjs --acompanhar --leve
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { existsSync, mkdirSync, statSync, readFileSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setPriority, constants } from 'node:os';
import { setTimeout as esperar } from 'node:timers/promises';
import sharp from 'sharp';

const raiz = dirname(dirname(fileURLToPath(import.meta.url)));
const pasta = join(raiz, 'assets-src', 'fotos');
mkdirSync(pasta, { recursive: true });
sharp.concurrency(1);
sharp.cache(false);
if (process.argv.includes('--baixa')) setPriority(constants.priority.PRIORITY_BELOW_NORMAL);
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const rodas = (await io.read(join(raiz, 'public/assets/v/wheels.glb'))).getRoot().listNodes();
const frota = readFileSync(join(raiz, 'tools/blender/frota.csv'), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(';')[0]);
const escala = 2, width = 1152 * escala, height = 648 * escala;
const z = new Float32Array(width * height);
const buffer = new Float32Array(width * height * 12);
const tela = Buffer.alloc(width * height * 3);
const { min, max, abs, sqrt, exp } = Math;
const paleta = [
  'ae231b','f1b32b','15629b','376772','328f7b','932e47','38598e','9ea7aa','c94e26','363e49',
  '31687c','663247','c5192f','aeb3b8','4d7290','e7e4da','146293','77172e','524c4d','a2a7a9',
  'c52b19','263d58','a4262b','b9671f','73a798','385aa6','47704e','c3d6ce','b13c25','1d4b70',
  '426e72','777e86','e8e6dc','ba3925','464468','21465c','647780','842930','b3aa95','156044',
  '2b4d8e','964d2a','176c9d','984454','9c9b9b','70303c','bfa161','677e87','b2392b','254475',
  '825e3f','c7c9c9','1f4770','86472b','6c747b','2f607a','9a2432','2a635d','665744','b33931',
  '263b50','166ea2','50575e','b5241f','6e3946','496676','b0b3ae','49474a','536578','ae8352',
  '881e2f','3f4856','cb4f1f','325875','bf1930','edab12','456b7e','782636','c4c2b8','217c93',
  '6d7882','3b596a','763c35','698187','483b3c','8b2832','2a70aa','ad6833','e0ded2','90251d',
  'd5d5ce','39597a','2b323a','a2b5b8','557668','2f5e85','a21929','2e5b4c','804733','89cbbf',
  '71aab9','a3461e','5f2a37','435b72','852d2b','d6ab35','25453e','bcc9ac','a91422','374878','8fbcd2',
];

// Os pivôs das portas e do volante vêm dos nós. Orientação, bitola, diâmetro e
// largura dos quatro pneus seguem o mesmo contrato de src/gfx/fleet.ts.
function geometria(node, deslocamento = [0, 0, 0], escala = [1, 1, 1]) {
  const prim = node.getMesh().listPrimitives()[0];
  const atributo = k => prim.getAttribute(k).getArray();
  const pos = atributo('POSITION'), nor = atributo('NORMAL');
  const cor = atributo('COLOR_0'), pbr = atributo('_PBR');
  const v = new Float32Array(pos.length / 3 * 12);
  const normal = nor instanceof Int8Array ? 127 : nor instanceof Int16Array ? 32767 : 1;
  const unidade = pos instanceof Int16Array ? 32767 : 1;
  const t = node.getTranslation();
  for (let i = 0, j = 0, k = 0; i < pos.length; i += 3, j += 4, k += 12) {
    for (let f = 0; f < 3; f++) {
      v[k + f] = (pos[i + f] / unidade + t[f]) * escala[f] + deslocamento[f];
      v[k + 3 + f] = nor[i + f] / (normal * escala[f]);
    }
    const inv = 1 / (Math.hypot(v[k + 3], v[k + 4], v[k + 5]) || 1);
    v[k + 3] *= inv; v[k + 4] *= inv; v[k + 5] *= inv;
    v[k + 6] = cor[j]; v[k + 7] = cor[j + 1]; v[k + 8] = cor[j + 2]; v[k + 9] = cor[j + 3] / 255;
    v[k + 10] = pbr[j] / 255; v[k + 11] = pbr[j + 1] / 255;
  }
  return { v, pbr, indices: prim.getIndices().getArray(), vidro: node.getName().includes('glass') };
}

async function montar(arquivo) {
  const nos = (await io.read(arquivo)).getRoot().listNodes().filter(n => n.getName().endsWith('.0'));
  const modelo = nos.find(n => n.getName() === 'body.0').getExtras();
  const pecas = nos.map(n => geometria(n));
  const roda = rodas.find(n => n.getName() === modelo.wheel + '.0');
  if (!roda) throw Error('Roda ausente ' + modelo.wheel);
  for (const lado of [-1, 1]) for (const eixo of modelo.axles) {
    pecas.push(geometria(roda, [lado * modelo.track, modelo.wr, eixo],
      [lado * modelo.ww, modelo.wr, lado * modelo.wr]));
  }
  return { pecas, modelo };
}

function camera({ pecas, modelo: m }, tras) {
  const angulo = tras ? 2.31 : .785, elevacao = tras ? .223 : .201;
  const s = Math.sin(angulo), c = Math.cos(angulo), q = Math.sin(elevacao), h = Math.cos(elevacao);
  const altura = m.H * .45, dist = m.L * 2.33;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const p of pecas) {
    const v = p.v, xy = p.proj = new Float64Array(v.length / 4);
    for (let i = 0, j = 0; i < v.length; i += 12, j += 3) {
      const a = v[i] * c - v[i + 2] * s, b = v[i] * s + v[i + 2] * c;
      const y = v[i + 1] - altura;
      const iz = 1 / (dist - b * h - y * q);
      xy[j] = a * iz; xy[j + 1] = (b * q - y * h) * iz; xy[j + 2] = iz;
      x0 = min(x0, xy[j]); x1 = max(x1, xy[j]); y0 = min(y0, xy[j + 1]); y1 = max(y1, xy[j + 1]);
    }
  }
  const f = min(width * .85 / (x1 - x0), height * .845 / (y1 - y0));
  if (!(f > width && f < 5 * width)) throw Error('Geometria fora do enquadramento');
  const cx = width * .5 - f * (x0 + x1) / 2, cy = height * .506 - f * (y0 + y1) / 2;
  for (const { proj } of pecas) for (let i = 0; i < proj.length; i += 3) {
    proj[i] = cx + f * proj[i]; proj[i + 1] = cy + f * proj[i + 1];
  }
  return { f, cx, cy, s, c, q, h, dist, altura };
}

// Rasterização em perspectiva. O teste de profundidade usa 1/z. O vidro
// recebe outra passagem depois que o interior e os conjuntos ópticos estão prontos.
function rasterizar({ proj: xy, v, pbr, indices }) {
  for (let t = 0; t < indices.length; t += 3) {
    const i = indices[t] * 3, j = indices[t + 1] * 3, k = indices[t + 2] * 3;
    const x0 = xy[i], y0 = xy[i + 1], x1 = xy[j], y1 = xy[j + 1], x2 = xy[k], y2 = xy[k + 1];
    const a = Math.ceil(min(x0, x1, x2)), b = Math.floor(max(x0, x1, x2));
    const d = Math.ceil(min(y0, y1, y2)), e = Math.floor(max(y0, y1, y2));
    if (a > b || d > e) continue;
    const det = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (abs(det) < 1e-7) continue;
    const du = (y2 - y0) / det, dv = (y0 - y1) / det;
    const dz0 = xy[i + 2], dz1 = xy[j + 2], dz2 = xy[k + 2];
    const p = i * 4, r = j * 4, s = k * 4;
    for (let y = d; y <= e; y++) {
      let u = (a - x0) * du - (y - y0) * (x2 - x0) / det;
      let w = (a - x0) * dv + (y - y0) * (x1 - x0) / det;
      for (let x = a, q = y * width + a; x <= b; x++, q++, u += du, w += dv) {
        if (u < -1e-8 || w < -1e-8 || u + w > 1.00000001) continue;
        const f0 = (1 - u - w) * dz0, f1 = u * dz1, f2 = w * dz2, iz = f0 + f1 + f2;
        if (iz <= z[q]) continue;
        z[q] = iz;
        const B = q * 12, l0 = f0 / iz, l1 = f1 / iz, l2 = f2 / iz;
        for (let m = 3; m < 12; m++) buffer[B + m] = v[p + m] * l0 + v[r + m] * l1 + v[s + m] * l2;
        buffer[B] = pbr[indices[t] * 4 + 2]; buffer[B + 1] = pbr[indices[t] * 4 + 3];
        buffer[B + 2] = v[p + 1] * l0 + v[r + 1] * l1 + v[s + 1] * l2;
      }
    }
  }
}

const saturar = x => max(0, min(1, x));
function suave(x) { const t = saturar(x); return t * t * (3 - 2 * t); }
function filme(x) {
  const a = x > .65 ? .65 + .35 * (1 - exp(-2.8 * (x - .65))) : x;
  return min(255, Math.round(255 * sqrt(max(0, a))));
}

// Faixas de luz no teto, painéis laterais, parede escura e ciclorama claro.
// A largura das transições cresce com a rugosidade do material.
function estudio(x, y, z, altura, rugo) {
  const t = .026 + rugo * rugo * .55;
  const v = y + .11 * (altura - .85);
  const teto = suave((v - .30 + t) / (.33 + t)) * (.78 + .35 * z);
  const chao = suave((-v - .09 + t) / (.11 + t)) * (.58 + .18 * y);
  const lateral = suave((.054 + t - abs(v - .30 - .1 * z)) / (2 * t)) * suave((abs(x) - .14) * 3);
  const fundo = suave((.16 + t - abs(z - .52)) / (2 * t)) * suave((y - .04) * 4);
  const fita = suave((.12 + t - abs(x + .49)) / (2 * t)) * suave((v - .42) * 3);
  const luz = suave((.19 + t - abs(z + .60)) / (2 * t)) * suave((y - .46) * 2.5);
  return .035 + teto + chao + (lateral * 3.5 + fundo * 1.5 + fita * 4.3 + luz * 1.9) / (1 + 7 * rugo * rugo);
}

function fundo(q, x, y, u, v, cam, m) {
  const { h, s, c, dist, altura } = cam;
  const queda = cam.q + v * h;
  const k = (altura + dist * cam.q - .007) / max(.001, queda);
  const eixo = dist * h - k * (h - v * cam.q);
  const a = abs(eixo * s + k * u * c), b = eixo * c - k * u * s;
  const nivel = 222 + 22 * y / height - 16 * (x / width - .44) ** 2 - 5 * (y / height - .68) ** 2;
  let sombra = 1;
  if (a < m.W + 1 && abs(b) < m.L) {
    const dx = max(0, a - m.W * .33), dz = max(0, abs(b) - m.L * .35);
    const pneu = min(abs(b - m.axles[0]), abs(b - m.axles[1]));
    const da = max(0, abs(a - m.track) - m.ww * .39), db = max(0, pneu - m.wr * .17);
    const base = exp(-4.3 * (dx * dx + .63 * dz * dz));
    const difusa = exp(-1.3 * (dx * dx + .8 * dz * dz));
    const contato = exp(-24 * (da * da + db * db));
    const borracha = exp(-440 * (da * da + db * db));
    sombra = (1 - .59 * base) * (1 - .21 * difusa) * (1 - .66 * contato) * (1 - .92 * borracha);
  }
  tela[q] = (nivel - 3) * sombra; tela[q + 1] = nivel * sombra; tela[q + 2] = (nivel + 4) * sombra;
}

function iluminar(cam, modelo, tinta, vidro) {
  const { f, cx, cy, s, c, q, h } = cam;
  const [r, g, b] = tinta.match(/../g).map(x => (+('0x' + x) / 255) ** 2);
  for (let y = 0; y < height; y++) {
    const v = (y - cy) / f;
    for (let x = 0, k = y * width; x < width; x++, k++) {
      const B = 12 * k, a = k * 3, tipo = buffer[B];
      if (vidro && tipo !== 3) continue;
      const u = (x - cx) / f;
      if (!z[k]) { fundo(a, x, y, u, v, cam, modelo); continue; }
      const inv = 1 / sqrt(1 + u * u + v * v);
      const vx = ((h - v * q) * s - u * c) * inv, vy = (q + v * h) * inv, vz = ((h - v * q) * c + u * s) * inv;
      let nx = buffer[B + 3], ny = buffer[B + 4], nz = buffer[B + 5];
      const n = 1 / sqrt(nx * nx + ny * ny + nz * nz + 1e-12);
      nx *= n; ny *= n; nz *= n;
      const cos = nx * vx + ny * vy + nz * vz;
      const rx = 2 * cos * nx - vx, ry = 2 * cos * ny - vy, rz = 2 * cos * nz - vz;
      const ao = buffer[B + 9], altura = buffer[B + 2];
      const Fresnel = (1 - abs(cos)) ** 5;
      const pintura = tipo === 1 || tipo === 2;
      const rugo = pintura ? .13 : buffer[B + 10], metal = pintura ? .21 : buffer[B + 11];
      const reflexo = estudio(rx, ry, rz, altura, rugo);
      if (vidro) {
        const lente = buffer[B + 1] > 127;
        const t = (lente ? .91 : .49) * (1 - .75 * Fresnel);
        const e = reflexo * (.038 + .44 * Fresnel) * (.5 + .5 * ao);
        tela[a] = filme((tela[a] / 255) ** 2 * t * (lente ? 1 : .79) + .88 * e);
        tela[a + 1] = filme((tela[a + 1] / 255) ** 2 * t * (lente ? 1 : .94) + .97 * e);
        tela[a + 2] = filme((tela[a + 2] / 255) ** 2 * t + 1.06 * e);
        continue;
      }
      const luz = max(0, .55 * nx + .76 * ny + .35 * nz);
      const recorte = max(0, -.59 * nx + .58 * ny - .56 * nz);
      const base = (.38 + .23 * ny + .64 * luz + .72 * recorte) * (1 - metal);
      const brilho = (pintura ? .044 : .034) * (1 - .93 * rugo) + Fresnel * (1 - .85 * rugo);
      const baixa = .47 + .53 * suave(altura / .62);
      const relevo = (.14 + .86 * ao ** 1.6) * baixa;
      const espelho = reflexo * brilho * relevo * (1 - metal);
      const energia = (base + reflexo * metal + (tipo >= 4 && tipo <= 9 ? .16 : 0)) * relevo;
      const R = tipo === 1 ? r : tipo === 2 ? .026 : (buffer[B + 6] / 255) ** 2;
      const G = tipo === 1 ? g : tipo === 2 ? .030 : (buffer[B + 7] / 255) ** 2;
      const A = tipo === 1 ? b : tipo === 2 ? .034 : (buffer[B + 8] / 255) ** 2;
      tela[a] = filme(energia * R * 1.04 + espelho * .96);
      tela[a + 1] = filme(energia * G + espelho);
      tela[a + 2] = filme(energia * A + espelho * 1.04);
    }
  }
}

async function fotografar(carro, tras, tinta, destino) {
  const cam = camera(carro, tras);
  z.fill(0);
  for (const vidro of [false, true]) {
    for (const p of carro.pecas) if (p.vidro === vidro) rasterizar(p);
    iluminar(cam, carro.modelo, tinta, vidro);
  }
  let cobertura = 0;
  for (let i = 0; i < z.length; i += 17) if (z[i]) cobertura++;
  if (cobertura < z.length * .17 / 17) throw Error('Poucos pixels visíveis em ' + destino);
  const tmp = destino + '.tmp';
  await sharp(tela, { raw: { width, height, channels: 3 } }).resize(width / escala, height / escala)
    .jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toFile(tmp);
  renameSync(tmp, destino);
}

const args = process.argv.slice(2), acompanhar = args.includes('--acompanhar'), refazer = args.includes('--refazer');
const ids = args.filter(a => !a.startsWith('--'));
const lista = ids.length ? ids : frota;
const pendentes = new Set(lista);
const alterado = arq => existsSync(arq) ? statSync(arq).mtimeMs : 0;
let ultimo = Date.now();
do {
  for (const id of lista) {
    if (!frota.includes(id)) throw Error('Identificador inválido ' + id);
    const arq = join(raiz, 'assets-src', 'v', id + '.glb');
    const frente = join(pasta, id + '-f.jpg'), tras = join(pasta, id + '-t.jpg');
    const data = alterado(arq);
    if (!data || (acompanhar && Date.now() - data < 1800)) continue;
    if ((!refazer || !pendentes.has(id)) && min(alterado(frente), alterado(tras)) > data) { pendentes.delete(id); continue; }
    const t = Date.now(), tinta = paleta[+id.slice(2) - 1];
    try {
      const carro = await montar(arq);
      await fotografar(carro, false, tinta, frente);
      await fotografar(carro, true, tinta, tras);
    } catch (erro) {
      if (!acompanhar) throw erro;
      console.error(id, erro.message);
      continue;
    }
    pendentes.delete(id); ultimo = Date.now();
    console.log(id, tinta, ((ultimo - t) / 1000).toFixed(1) + 's', pendentes.size, 'pendentes');
    // O Blender usa todos os núcleos durante a exportação. Ceder ao menos
    // metade do tempo e não acumular modelos em memória enquanto ele trabalha.
    if (args.includes('--leve')) await esperar(Math.min(2500, ultimo - t));
  }
  if (acompanhar && pendentes.size) await esperar(6000);
} while (acompanhar && pendentes.size && Date.now() - ultimo < 3600000);
if (pendentes.size) console.log('Ainda sem GLB:', [...pendentes].join(' '));

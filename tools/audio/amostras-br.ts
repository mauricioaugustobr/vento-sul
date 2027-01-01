// node tools/audio/amostras-br.ts [br001 br002 ...] · Node 22.18+ e FFmpeg com libmp3lame.
// Prévia para a galeria. O jogo sintetiza o áudio em tempo real e não carrega os MP3.
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { SR } from '../../src/audio/dsp.ts';
import { make } from '../../src/audio/make.ts';
import { MOTORES, giros, temTurbo } from '../../src/audio/motores.ts';
import { clamp, sat, smooth } from '../../src/core/math.ts';
import { FROTA_COMPLETA as FROTA } from '../../src/physics/esportivos.ts';

const DESTINO = resolve(import.meta.dirname, '../../assets-src/roncos');
const N = 4 * SR;
const compressor = make({ kind: 'loop', name: 'compressor', id: 0 });

function amostra(x: Float32Array, fase: number) {
  const i = Math.floor(fase);
  return x[i] + (x[(i + 1) % x.length] - x[i]) * (fase - i);
}

// Reproduz os três loops do worker como no mixer, em mono, com a câmera parada.
// A curva demonstra lenta, arrancada, troca de marcha, retomada e alívio do acelerador.
function acelerar({ id, hp, m, gears, top }: typeof FROTA[number]) {
  const perfil = MOTORES[id], { idle, red, familia } = perfil;
  const { rate, out } = make({ kind: 'motor', name: 'm_' + id, id: 1, motor: { ...perfil, kind: 'carro', perfil } });
  const ev = familia === 'eletrico', turbo = temTurbo(perfil), base = giros(perfil);
  const troca = 2.25 - .63 * smooth(.045, .14, hp / m), queda = .43 - .16 * smooth(4, 9, gears);
  const fase = [0, 0, 0], pcm = new Float32Array(N);
  let rpm = idle, carga = 0, pressao = 0, turbina = 0, ganho = 0, y = 0, z = 0, pico = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR, muda = !ev && t >= troca && t < troca + .17;
    const alvo = ev ? red * (.81 * smooth(0, 3.3, t) - .14 * smooth(3.25, 4, t))
      : idle + (red - idle) * (.91 * smooth(.45, troca + .04, t)
        - queda * smooth(troca, troca + .16, t) + (queda - .08) * smooth(troca + .16, 3.32, t)
        - .31 * smooth(3.22, 3.98, t));
    rpm += (alvo - rpm) / (SR * .04);
    const u = rpm / red, pedal = smooth(ev ? 0 : .41, ev ? .25 : .54, t) * (1 - smooth(3.14, 3.32, t));
    carga += (pedal - carga) * 9 / SR;
    const força = muda ? carga * .14 : carga;
    const volume = ev ? smooth(.08, 1.8, u * top / 3.6) * (.041 + .085 * força + .042 * u)
      : .1 + .13 * força + .15 * u + .09 * força * u;
    ganho += (volume - ganho) / (SR * (muda ? .018 : .045));

    const j = rpm < base[1] ? 0 : 1;
    const ang = sat(Math.log(Math.max(1, rpm) / base[j]) / Math.log(base[j + 1] / base[j])) * Math.PI / 2;
    for (let k = 0; k < 3; k++) fase[k] = (fase[k] + rate / SR * clamp(rpm / base[k], .25, 3)) % out[k].length;
    const som = amostra(out[j], fase[j]) * Math.cos(ang) + amostra(out[j + 1], fase[j + 1]) * Math.sin(ang);
    const corte = 860 + 2600 * u + (1500 + 6500 * u) * força, f = 1 - Math.exp(-2 * Math.PI * corte / SR);
    y += f * (som - y);
    z += f * (y - z);
    let valor = z * ganho;
    if (turbo) {
      const meta = força * smooth(.18, .67, u);
      pressao += (meta - pressao) * (meta > pressao ? 5 : 8) / SR;
      const alivio = Math.max(0, pressao - meta) * (familia === 'turbo' ? .071 : .027);
      const passo = (.36 + pressao * .68) * (.72 + perfil.caixa / 2200);
      turbina = (turbina + compressor.rate / SR * passo) % compressor.out[0].length;
      valor += amostra(compressor.out[0], turbina) * (.035 * pressao + alivio);
    }
    pcm[i] = valor * smooth(0, .04, t) * (1 - smooth(3.45, 3.96, t));
    pico = Math.max(pico, Math.abs(pcm[i]));
  }
  if (!(pico > 0)) throw new Error(id + ' sem sinal válido');
  const ajuste = (ev ? .48 : .78) / pico;
  for (let i = 0; i < N; i++) pcm[i] *= ajuste;
  return pcm;
}

const ffmpeg = (args: string[], input?: Float32Array) => execFileSync('ffmpeg', [
  '-v', 'error', '-xerror', '-filter_threads', '1', '-threads', '1', ...args,
], { input, windowsHide: true });

function gravar(arquivo: string, pcm: Float32Array) {
  ffmpeg(['-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', 'pipe:0',
    '-map_metadata', '-1', '-c:a', 'libmp3lame', '-threads', '1', '-b:a', '96k', '-write_xing', '1', arquivo], pcm);
  // Ler do disco faz o decodificador respeitar o atraso do codec registrado pelo LAME.
  const dados = ffmpeg(['-i', arquivo, '-threads', '1', '-f', 'f32le', 'pipe:1']);
  if (dados.length !== N * 4) throw new Error(arquivo + ' com duração incorreta');
  const x = new Float32Array(dados.buffer, dados.byteOffset, N);
  let energia = 0, pico = 0;
  for (let i = 0; i < N; i++) {
    energia += x[i] ** 2;
    pico = Math.max(pico, Math.abs(x[i]));
  }
  if (!(pico < 1 && Math.sqrt(energia / N) > .02)) throw new Error(arquivo + ' com nível inválido');
  return statSync(arquivo).size;
}

const pedidos = new Set(process.argv.slice(2));
const carros = FROTA.filter(c => !pedidos.size || pedidos.has(c.id));
if (pedidos.size && carros.length !== pedidos.size) throw new Error('Código fora do catálogo');
mkdirSync(DESTINO, { recursive: true });
let bytes = 0;
for (const carro of carros) {
  bytes += gravar(resolve(DESTINO, carro.id + '.mp3'), acelerar(carro));
  console.log(carro.id, carro.nome);
}
console.log(carros.length, 'MP3 verificados,', bytes, 'bytes');

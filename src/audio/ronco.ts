// Renderizado uma vez por carro no mesmo worker dos demais efeitos.
import { SR, filt, ring, rr, white, type Buf, type Kind } from './dsp.ts';
import { temTurbo, type MotorBR } from './motores.ts';

const TAU = 2 * Math.PI;
// A camada aguda (compressor) é independente. Até o perfil mais brilhante
// cabe em 11 kHz, evitando manter três buffers a 44,1 kHz por carro.
export const TAXA_RONCO = SR / 2;
const filtro = (s: Buf, k: Kind, hz: number, q?: number) => filt(s, k, hz * SR / TAXA_RONCO, q);

/** Remove DC e deixa folga para a sobreposição de duas faixas de giro. */
function nivel(x: Buf, rms: number): Buf {
  let dc = 0, energia = 0;
  for (let i = 0; i < x.length; i++) dc += x[i];
  dc /= x.length;
  for (let i = 0; i < x.length; i++) {
    x[i] -= dc;
    energia += x[i] * x[i];
  }
  const ganho = rms / Math.sqrt(energia / x.length + 1e-12);
  dc = 0;
  for (let i = 0; i < x.length; i++) {
    x[i] = .84 * Math.tanh(ganho * x[i]);
    dc += x[i];
  }
  dc /= x.length;
  for (let i = 0; i < x.length; i++) x[i] -= dc;
  return x;
}

/** Componentes do rotor, inversor e redução. Sem pulsos de combustão. */
function eletrico(m: MotorBR, rpm: number, carga: number): Buf {
  const voltas = Math.max(1, Math.round(.82 * rpm / 60)), n = Math.round(TAXA_RONCO * voltas * 60 / rpm);
  const x = ring(white(n / SR), y => filtro(y, 'bp', (570 + 700 * carga) * m.tone, .9));
  const inversor = Math.round((2730 + 1400 * carga) * m.tone * n / TAXA_RONCO);
  // A segunda redução também fecha um número inteiro de ciclos no loop.
  const voltas2 = Math.round(voltas * (m.rotor2 ?? 0));
  for (let i = 0; i < n; i++) {
    const t = TAU * i / n, a = t * voltas, b = 4 * a + .1 * Math.sin(a);
    x[i] = (.42 + .32 * carga) * x[i] + .26 * Math.sin(2 * a) + .28 * Math.sin(b)
         + (.28 - .19 * carga) * Math.sin(2 * b + .6) + .063 * Math.sin(11 * a)
         + .016 * Math.sin(inversor * t + .7 * Math.sin(4 * a));
    if (voltas2) {
      const rotor = t * voltas2;
      x[i] = .76 * x[i] + .23 * Math.sin(2 * rotor) + (.16 + .08 * carga) * Math.sin(5 * rotor + .16 * Math.sin(rotor));
    }
  }
  return nivel(x, .22);
}

/** O eixo elétrico auxiliar continua sob carga enquanto a caixa troca a marcha.
 * Período fechado de um segundo para a camada poder seguir a velocidade da roda. */
export function eixoHibrido(): Buf {
  const x = new Float32Array(SR);
  for (let i = 0; i < x.length; i++) {
    const t = TAU * i / SR;
    x[i] = .27 * Math.sin(353*t) + .19 * Math.sin(706*t + .12*Math.sin(43*t))
         + .063 * Math.sin(1412*t) + .035 * Math.sin(2087*t);
  }
  return x;
}

/** O compressor tem inércia própria e continua girando entre as marchas. */
export function assobio(): Buf {
  const x = ring(white(1), y => filt(y, 'bp', 3140, .8));
  for (let i = 0; i < x.length; i++) {
    const t = TAU * i / x.length;
    x[i] += .16 * Math.sin(1810 * t + .82 * Math.sin(7 * t)) + .047 * Math.sin(3620 * t);
  }
  return nivel(x, .25);
}

// Força de cada cilindro em ordem de ignição. Nos boxer o caminho de
// duas saídas de escape é maior, alterando o intervalo ouvido na ponteira.
const PULSOS: Record<number, number[]> = {
  3: [1, -.86, .21], 4: [.9, -.72, .32, -.48], 6: [1, -.52, .17, .58, -.76, -.19],
  8: [1, -.34, -.71, .48, -.27, .84, .12, -.92],
  10: [1, -.52, .38, -.85, .65, -.14, .81, -.38, .12, -.96],
  12: [1, -.5, .33, -.9, .68, -.26, .44, -.81, .18, -.38, .83, -.61],
};

// Os pulsos continuam faseados pelo virabrequim. Na saída de uma bancada
// cruzada, os intervalos passam por 270°, 180°, 90° e 180° a cada ciclo.
const CRUZADA = [0, 1, 1, 0, 1, 0, 0, 1];

/** Ciclos inteiros de 720 graus. Filtros circulares e pulsos que atravessam
 * a borda conservam a fase mesmo quando o loop reinicia em plena aceleração. */
export function ronco(m: MotorBR, rpm: number): Buf {
  const r = rpm / m.red;
  if (m.familia === 'eletrico') return eletrico(m, rpm, r);
  const ciclos = Math.max(4, Math.round(.85 * rpm / 120)), n = Math.round(TAXA_RONCO * ciclos * 120 / rpm);
  const passo = n / (ciclos * m.cyl), ruido = m.aspereza;
  const diesel = m.familia === 'diesel' || m.familia === 'turbodiesel', boxer = m.familia === 'boxer';
  const carb = m.familia === 'carburado', multi = m.familia === 'multivalvulas';
  const escape = new Float32Array(n), ar = new Float32Array(n), metal = new Float32Array(n);
  const entrada = m.bancadas ? new Float32Array(n) : null;
  const largura = Math.min(.64 * passo, TAXA_RONCO * (.0026 + .002 * m.litros / m.cyl) / m.tone);
  const tremor = (.008 + .047 * ruido) * (1 - .65 * r), padrao = PULSOS[m.cyl];
  // O segundo tubo é um pouco mais comprido. Só o escape sofre o atraso
  // do coletor. A admissão e os ruídos mecânicos conservam a fase original.
  const percurso = Math.round(TAXA_RONCO * (.00021 + .000024 * m.litros));
  const diferenca = m.bancadas === 'cruzadas' ? .18 : .135;
  const tam = Math.round(Math.min(TAXA_RONCO * .018, passo * 1.65)), tempo = Math.round(passo * .37);
  const pulso = new Float32Array(tam), puff = new Float32Array(tam), queda = new Float32Array(tam);
  for (let j = 0; j < tam; j++) {
    const u = j / largura, ataque = Math.exp(-u * (diesel ? 2.8 : 1.95));
    // Saída brusca dos gases e rarefação.
    pulso[j] = ataque * (1 - Math.exp(-u * (diesel ? 48 : 24))) - .15 * Math.exp(-u * .65);
    puff[j] = Math.exp(-4 * j / tam);
    queda[j] = Math.exp(-10 * j / tam);
  }
  for (let i = 0; i < ciclos * m.cyl; i++) {
    const cil = i % m.cyl;
    const lado = m.bancadas === 'cruzadas' ? CRUZADA[cil] : cil % 2;
    const atraso = m.bancadas ? lado * percurso :
      boxer && (cil === 1 || cil === 2) ? Math.round(.0025 * TAXA_RONCO) : 0;
    const inicio = Math.round((i + rr(-tremor, tremor)) * passo) + n;
    const forca = 1 + ruido * (.40 * padrao[cil] + rr(-.21, .21));
    const saida = m.bancadas ? forca * (1 + (lado ? -1 : 1) * diferenca) : forca;
    const batida = (diesel ? .44 : boxer ? .22 : .05) * (1 + ruido) * (1 - .28 * r);
    const f = TAU * rr(.94, 1.06) * (diesel ? 2040 : boxer ? 3220 : 3820) / TAXA_RONCO;
    for (let j = 0; j < tam; j++) {
      escape[(inicio + atraso + j) % n] += saida * pulso[j];
      if (entrada) entrada[(inicio + j) % n] += forca * pulso[j];
      ar[(inicio + j) % n] += forca * rr(-1, 1) * puff[j];
      metal[(inicio + j + tempo) % n] += batida * Math.sin(f * j) * queda[j];
    }
  }

  const grave = ring(escape, y => filtro(y, 'bp', m.tubo, 2.1));
  const medio = ring(escape, y => filtro(y, 'bp', m.tubo * (boxer ? 2.6 : 2.1), 2.7));
  const admissao = ring(entrada ?? escape, y => filtro(y, 'bp', m.caixa, multi ? 3.8 : 2.6));
  const sopro = ring(ar, y => filtro(y, 'bp', m.caixa * (1.8 + 2.3 * r), diesel ? 1.4 : .9));
  // Fluxo contínuo sob os ataques, mais aparente com o duplo corpo aberto.
  const fluxo = ring(white(n / SR), y => filtro(y, 'bp', m.caixa * (1.07 + .7 * r), .72));
  const x = ring(escape, y => filtro(filtro(y, 'lp', m.caixa * (1.9 + 2.4 * r)), 'hp', 32));
  const volta = Math.round(TAXA_RONCO / (4 * m.tubo)), ganho = (multi ? 1.4 : carb ? 1.1 : .83) * (.72 + 1.3 * r);
  const abafador = temTurbo(m) ? .44 : .63, caixa = (carb ? .27 : multi ? .23 : .18) * (.35 + r);
  for (let i = 0; i < n; i++) {
    const reflexo = escape[(n + i - volta) % n], ventoinha = boxer ? .054 * Math.sin(TAU * ciclos * 28 * i / n) : 0;
    x[i] = x[i] * abafador + grave[i] * (1.46 + .21 * m.litros)
         + medio[i] * (1.35 + ruido * .65) + admissao[i] * ganho
         - (.21 + ruido * .26) * reflexo + metal[i] + ventoinha
         + sopro[i] * (diesel ? .44 : .24 + .28 * r + (carb ? .15 : 0)) + fluxo[i] * caixa;
  }
  return nivel(x, .35 + .07 * r);
}

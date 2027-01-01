import { clamp, hash2, hypot, Rng, sat, smooth } from '../core/math.ts';
import type { Game } from '../game/game.ts';
import type { Cidade } from '../world/map.ts';

type Ponto = { x: number; y: number; z: number };
type Ouvinte = Ponto & { rx: number; rz: number };
type Cena = Pick<Game, 'ter' | 'lay' | 'phys' | 'sea'>;

const BAIRROS: Record<string, number> = {
  'Centro Novo': 1, 'Orla Dourada': .6, 'Cidade Velha': .6, 'Vila das Dunas': .6,
  'Cais do Norte': .42, 'Morro da Candeia': .42, 'Sopé': .42, 'Marina': .42,
};
const USO: Record<string, number> = { centro: 1, velha: .6, orla: .6 };

/** Amostra a vizinhança poucas vezes por segundo. A direção das fontes fica
 * no mundo e é projetada sobre o eixo direito da câmera a cada quadro. */
export class Paisagem {
  cidade = 0;
  verde = 0;
  brejo = 0;
  paredes = 0;
  coberto = 0;
  mar = 0;
  margem = 0;
  onda = 0;
  queda = 0;
  private beiraX = 0;
  private beiraZ = 0;
  private quedaX = 0;
  private quedaZ = 0;
  private rng = new Rng(914);
  private aveT = .48;
  private sapoT = 1.12;

  amostra(g: Cena, mapa: Cidade, bairro: string, p: Ponto, altura: number) {
    const { x, y, z } = p, ter = g.ter, baixo = 1 / (1 + (altura / 55) ** 2);
    const s = ter.shore(x, z), tipo = ter.kindAt(x, z), zona = mapa.povo?.[bairro];
    const perto = !!g.lay.blockAt(x, z) || g.lay.roadDist(x, z) < 25;
    const urbano = (zona ? USO[zona] ?? .42 : BAIRROS[bairro] ?? .08) * (perto ? 1 : .22);
    const terra = smooth(-20, 1, s), agua = tipo !== 5 && Math.abs(s) < 160;
    const exposta = !mapa.seca && mapa.costa.length > 0 && tipo !== 3 && tipo !== 6;
    this.cidade = urbano * baixo * smooth(-100, 0, s);
    this.verde = (1 - .76 * urbano) * terra * baixo;
    this.brejo = agua ? (1 - smooth(7, 48, Math.abs(s))) * baixo * (1 - .75 * urbano) *
      (tipo === 3 || bairro === 'Mangue Velho' ? 1 : exposta ? 0 : .55) : 0;
    this.paredes = .055 + (.035 + urbano * .25) * baixo;
    // Um raio só contra a geometria fixa. Teto de carro é tratado à parte.
    this.coberto = altura < 55 && !!g.phys.ray(x, y + .08, z, 0, 1, 0, 17) ? 1 : 0;

    this.mar = this.margem = this.onda = this.beiraX = this.beiraZ = 0;
    if (agua || (exposta && s < 0)) {
      const dx = ter.shore(x - 14, z) - ter.shore(x + 14, z);
      const dz = ter.shore(x, z - 14) - ter.shore(x, z + 14);
      const l = Math.max(1, hypot(dx, dz));
      const k = baixo * (1 - smooth(93, 160, Math.abs(s)));
      // Em alto-mar a arrebentação recua. Não existe mar no limite de um mapa de terra.
      this.mar = exposta ? (.31 * k / (1 + (s / 39) ** 2) + .042 * baixo * (1 - smooth(0, 92, s))) *
        (tipo === 2 ? .42 : 1) : 0;
      this.margem = (exposta && tipo !== 2 ? .052 : .22) * k / (1 + (s / 22) ** 2);
      const direcao = smooth(-26, 8, s) * .76;
      this.beiraX = dx / l * direcao;
      this.beiraZ = dz / l * direcao;
      if (k > 0 && this.mar > .01) {
        const d = clamp(s + 17, 0, 96) / l;
        this.onda = smooth(-.18, .36, g.sea.height(x + d * dx, z + d * dz));
      }
    }

    // A névoa das cachoeiras usa a posição do pé da queda. Exclui as fontes de vapor.
    let total = 0, dirX = 0, dirZ = 0;
    if (mapa.nevoa) for (const q of mapa.nevoa) {
      if (q.s !== undefined) continue;
      const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, q.y - y, dz);
      const raio = 23 + q.r, nivel = (1 - smooth(raio * 2, raio * 4, d)) * q.n / (7 * (1 + (d / raio) ** 2));
      total += nivel;
      dirX += dx * nivel / Math.max(q.r, d, 1);
      dirZ += dz * nivel / Math.max(q.r, d, 1);
    }
    this.queda = .42 * sat(total);
    this.quedaX = .86 * dirX / Math.max(.001, total);
    this.quedaZ = .86 * dirZ / Math.max(.001, total);
  }

  ladoAgua(e: Ouvinte) { return this.beiraX * e.rx + this.beiraZ * e.rz; }
  ladoQueda(e: Ouvinte) { return this.quedaX * e.rx + this.quedaZ * e.rz; }

  /** Células de 18 m dão endereços estáveis às chamadas. Um sorteio local
   * escolhe quem responde, sem consumir a sequência aleatória da simulação. */
  fauna(dt: number, g: Cena, e: Ouvinte, aves: number, sapos: number) {
    this.aveT -= dt * (.45 + aves);
    this.sapoT -= dt * (.42 + sapos);
    const ave = this.aveT <= 0 && aves > .045;
    if (!ave && (this.sapoT > 0 || sapos <= .045)) return;
    const rng = this.rng;
    if (ave) this.aveT = rng.range(1.7, 5.6);
    else this.sapoT = rng.range(.8, 3.2);
    const cx = Math.floor(e.x / 18), cz = Math.floor(e.z / 18), inicio = rng.int(9);
    for (let j = 0; j < 9; j++) {
      const i = (j + inicio) % 9, a = cx + i % 3 - 1, b = cz + Math.floor(i / 3) - 1;
      const x = (a + .14 + .72 * hash2(a, b)) * 18, z = (b + .14 + .72 * hash2(a, b + 43)) * 18;
      const s = g.ter.shore(x, z);
      if (ave ? s < 1 : s < -2 || s > 9) continue;
      if (g.lay.roadDist(x, z, false) < 1) continue;
      const y = Math.max(0, g.ter.y(x, z)) + (ave ? 3 + 5 * hash2(a, b + 12) : .2);
      const d = Math.hypot(x - e.x, y - e.y, z - e.z);
      if (d < 4 || d > 32) continue;
      return {
        nome: ave ? 'canto' : 'coaxo', x, y, z,
        ganho: (ave ? .19 * aves : .22 * sapos) * rng.range(.72, 1),
        taxa: (.86 + .28 * hash2(a, b + 21)) * rng.range(.96, 1.04),
      };
    }
  }
}

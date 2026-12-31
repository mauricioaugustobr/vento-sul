import { mt, PISO } from './obra.ts';
import type { Acao, Nivel } from './plantas.ts';

export type Aparelho = Extract<Acao, 'esteira' | 'bici_e' | 'halteres'>;
export const aparelho = (a: string): a is Aparelho => a === 'esteira' || a === 'bici_e' || a === 'halteres';

/** A through changing room. Its long walls keep the central passage open,
 * so neither entering nor leaving the gym needs a menu or a teleport. */
export function vestiario(N: Nivel, x: number, z: number, r: number, largura: number, prof: number) {
  const { o, y } = N, c = Math.cos(r), s = Math.sin(r), w = largura / 2, h = Math.min(2.28, N.h - .22);
  const xy = (u: number, d: number): [number, number] => [x + u * c - d * s, z - u * s - d * c];
  const ponto = (u: number, d: number, altura: number): [number, number, number] => {
    const [a, b] = xy(u, d); return [a, y + altura, b];
  };
  const azulejo = mt(0xe9e1cd, PISO.azulejo, .33), borda = mt(0x215758);
  for (const k of [-1, 1]) {
    o.bloco(...ponto(k * w, prof / 2, h / 2), .088, h, prof, azulejo, .96, true, r);
    o.bloco(...ponto(k * w, prof / 2, .09), .118, .18, prof, borda, .82, false, r);
    o.bloco(...ponto(k * w, .017, h / 2), .13, h, .075, borda, .9, false, r);
  }
  o.bloco(...ponto(0, prof / 2, .004), largura, .008, prof, mt(0xb37e57, PISO.taco), .9, false, r);
  o.bloco(...ponto(0, .049, h - .04), largura + .13, .21, .122, borda, 1, false, r);
  o.placa('VESTIÁRIO', ...ponto(0, -.016, h - .04), r, 1.74, .184, 'ouro');
  o.placa('VESTIÁRIO', ...ponto(0, .118, h - .04), r + Math.PI, 1.74, .184, 'ouro');
  o.movel('vest_armarios', ...ponto(-w + .28, prof / 2, 0), r + Math.PI / 2);
  o.movel('vest_banco', ...ponto(w - .28, prof / 2, 0), r - Math.PI / 2);
  o.lampada(...ponto(0, prof / 2, h - .08), 2.86, .75);
  const [a, b] = xy(.84 - w, prof / 2);
  N.pontos.push({ a: 'vestiario', x: a, y, z: b, r, raio: Math.min(.9, prof / 2) });
}

/** A área de uso fica no piso livre atrás da esteira e à frente do suporte de pesos.
 * O vínculo com o móvel evita ocupar outra estação ao lado ou uma com passageiro. */
export function liberarAparelhos(N: Nivel) {
  for (const m of N.o.moveis) {
    if (!aparelho(m.n)) continue;
    const c = Math.cos(m.r), s = Math.sin(m.r);
    const d = m.n === 'esteira' ? -1.26 : m.n === 'bici_e' ? -.98 : 1.17;
    const treino = m.n === 'halteres' ? 1.39 : m.n === 'bici_e' ? -.3 : -.1;
    const ocupado = N.gente.some(p => p.papel === 'atleta' &&
      Math.hypot(p.x - m.x - s * treino, p.z - m.z - c * treino) < .76);
    if (ocupado) continue;
    N.pontos.push({ a: m.n, aparelho: m, x: m.x + s * d, y: m.y, z: m.z + c * d, r: m.r, raio: 1.03 });
  }
}

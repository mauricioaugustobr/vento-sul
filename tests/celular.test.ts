// What a phone gets instead: lighter model files, and cars of others that look for the road less often.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseGLB, type Geo } from '../src/gfx/glb.ts';
import { Car } from '../src/physics/car.ts';
import { Phys } from '../src/physics/world.ts';
import { faz, lista } from '../tools/leves.ts';

const R = fileURLToPath(new URL('../public/assets/', import.meta.url)), abre = (b: Buffer): Promise<Geo[]> => parseGLB(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), igual = (a: ArrayLike<number>, b: ArrayLike<number>) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

describe('celular', () => {
  it('os arquivos leves têm todos os modelos, iguais aos do computador, e metade do peso', async () => {
    let antes = 0, depois = 0; for (const f of lista()) {
      const o = readFileSync(R + f), m = faz(f), A = await abre(o), B = await abre(m), nomes = new Set(B.map((g) => g.name)); antes += o.length; depois += m.length;
      for (const g of A) if (!(f.startsWith('v/') && g.name.startsWith('door'))) expect(nomes.has(g.name), `${f} ${g.name}`).toBe(true);
      for (const g of B) { const q = A.find((x) => x.name === g.name && x.lod === g.lod)!; expect(q, `${f} ${g.name}.${g.lod}`).toBeTruthy(); expect(g.lod, `${f} ${g.name}`).toBeLessThan(3); if (g.nv < 6000) expect(igual(g.pos, q.pos) && igual(g.idx, q.idx) && igual(g.col, q.col) && igual(g.nor, q.nor), `${f} ${g.name}.${g.lod}`).toBe(true); }
      if (f.startsWith('p/')) { const com = (L: Geo[]) => L.find((g) => g.ex.bones); if (com(A)) expect(com(B)!.ex.bones, f).toEqual(com(A)!.ex.bones); }
    }
    expect(depois).toBeLessThan(antes * 0.55);
  });

  it('o carro dos outros anda igual procurando o chão só de vez em quando', async () => {
    const anda = async (folga: number) => {
      const P = await Phys.flat(); P.setRate(60); P.folga = folga; P.bloco([[0, 0.05, 60, 6, 0.05, 2, 0]]); const c = new Car(P, 'marujo', 0, 0.05, 0, 0), go = (s: number, f?: () => void) => { for (let t = 0; t < s; t += P.h) { P.one(); f?.(); } }; c.occupied = true; c.engineOn = true;
      go(2); const parado = c.b.p.y; let alto = 0, z6 = 0; c.ctl.gas = 0.6; go(7, () => { if (Math.abs(c.b.p.z - 60) < 3) alto = Math.max(alto, c.b.p.y); }); z6 = c.b.p.z; const v = c.speed; c.ctl.gas = 0; c.ctl.rev = 1; go(5, () => { if (c.speed < 0.5) c.ctl.rev = 0; }); return { parado, alto, z6, v, fim: c.b.p.z, pe: c.b.u.y };
    };
    const [a, b] = [await anda(0), await anda(3)]; expect(Math.abs(a.parado - b.parado)).toBeLessThan(0.01); expect(b.z6 / a.z6).toBeCloseTo(1, 1); expect(b.v / a.v).toBeCloseTo(1, 1); expect(b.fim - b.z6).toBeLessThan((a.fim - a.z6) * 1.1); expect(b.alto, 'sobe no quebra-molas').toBeGreaterThan(a.alto - 0.04); expect(b.pe).toBeGreaterThan(0.98);
  });
});

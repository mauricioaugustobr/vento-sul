// One door to every generated sound, used by the worker and, where workers are not allowed, directly.
import { SFX } from './bank.ts';
import { SR, seed } from './dsp.ts';
import { LOOPS, STREET, motor, speeds, type Motor } from './loops.ts';
import { TAXA_RONCO } from './ronco.ts';
import { VSR, cry } from './voz.ts';

export interface Job { id: number; kind: 'sfx' | 'loop' | 'motor' | 'rua' | 'grito'; name: string; motor?: Motor; pitch?: number; tract?: number; k?: number }
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 100000; };
export function make(j: Job): { rate: number; out: Float32Array[] } {
  seed(hash(j.kind + j.name));
  switch (j.kind) {
    case 'sfx': return { rate: SR, out: SFX[j.name]?.() ?? [] };
    case 'loop': return { rate: SR, out: LOOPS[j.name] ? [LOOPS[j.name]()] : [] };
    case 'motor': {
      const m = j.motor!;
      return { rate: m.perfil ? TAXA_RONCO : SR, out: speeds(m).map(r => motor(m, r)) };
    }
    case 'rua': return { rate: SR, out: STREET() };
    default: return { rate: VSR, out: [cry(j.name, j.pitch!, j.tract!, j.k!)] };
  }
}

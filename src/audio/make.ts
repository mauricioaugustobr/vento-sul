// One door to every generated sound, used by the worker and, where workers are not allowed, directly.
import { SFX } from './bank.ts';
import { SR, seed } from './dsp.ts';
import { LOOPS, STREET, motor, speeds, type Motor } from './loops.ts';
import { VSR, cry, murmur, type Say } from './voz.ts';

export interface Job { id: number; kind: 'sfx' | 'loop' | 'motor' | 'rua' | 'voz' | 'grito'; name: string; motor?: Motor; say?: Say; pitch?: number; tract?: number; k?: number }
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 100000; };
export function make(j: Job): { rate: number; out: Float32Array[] } {
  seed(hash(j.kind + j.name)); switch (j.kind) { case 'sfx': return { rate: SR, out: SFX[j.name]?.() ?? [] }; case 'loop': return { rate: SR, out: LOOPS[j.name] ? [LOOPS[j.name]()] : [] }; case 'motor': return { rate: SR, out: speeds(j.motor!).map((r) => motor(j.motor!, r)) }; case 'rua': return { rate: SR, out: STREET() }; case 'voz': return { rate: VSR, out: [murmur(j.name, j.say!)] }; default: return { rate: VSR, out: [cry(j.name, j.pitch!, j.tract!, j.k!)] }; }
}

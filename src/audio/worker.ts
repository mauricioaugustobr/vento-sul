// Calculates sounds away from the game loop.
import { make, type Job } from './make.ts';
self.onmessage = (e: MessageEvent<Job>) => { const r = make(e.data); (self as unknown as Worker).postMessage({ id: e.data.id, rate: r.rate, out: r.out }, r.out.map((x) => x.buffer as ArrayBuffer)); };

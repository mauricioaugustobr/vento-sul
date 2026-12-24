// Recorded sound effects. tools/audio/sons.py calculates them; they travel in a few packs that are fetched when a sound of the pack is first needed.

/** sound: pack, [first byte, bytes] of every variant, exact seconds of the repeating part (loops only) */
type Index = Record<string, [string, [number, number][], number?]>;
/** Silence before and after the repeating part in a loop file is not silence but more of the same: any stretch of the exact length repeats without a seam. */
const LEAD = 0.06;

export class Sons {
  private ix: Index = {}; private packs = new Map<string, Promise<ArrayBuffer | null>>(); private c: BaseAudioContext | null = null; base: string; ready: Promise<void>;
  constructor(base = './sons/') { this.base = base; this.ready = typeof fetch === 'function' && typeof window !== 'undefined' ? this.load() : Promise.resolve(); }
  private async load() { try { const r = await fetch(this.base + 'index.json'); if (r.ok) this.ix = (await r.json()) as Index; } catch { /* the calculated sounds take over */ } }
  has(n: string) { return n in this.ix; }
  names(): string[] { return Object.keys(this.ix); }
  private pack(k: string): Promise<ArrayBuffer | null> { let p = this.packs.get(k); if (!p) { p = fetch(`${this.base}${k}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => { this.packs.delete(k); return null; }); this.packs.set(k, p); } return p; }
  /** Decodes all variants of a sound; browsers allow this before the first touch. */
  async get(n: string): Promise<AudioBuffer[] | null> {
    const e = this.ix[n]; if (!e) return null; const b = await this.pack(e[0]); if (!b) return null; const c = (this.c ??= new OfflineAudioContext(1, 1, 48000)); try { const L = await Promise.all(e[1].map(([o, l]) => c.decodeAudioData(b.slice(o, o + l)))); return L.map((x) => (e[2] ? cut(x, Math.round(LEAD * x.sampleRate), Math.round(e[2] * x.sampleRate)) : cut(x, start(x)))); } catch { return null; }
  }
}
/** First audible sample: some browsers leave the silence of the encoder at the front. */
function start(b: AudioBuffer): number { const x = b.getChannelData(0), n = Math.min(x.length, b.sampleRate * 0.12); for (let i = 0; i < n; i++) if (Math.abs(x[i]) > 0.004) return Math.max(0, i - 24); return 0; }
function cut(b: AudioBuffer, from: number, n = b.length - from): AudioBuffer { n = Math.min(n, b.length - from); if (from <= 0 && n >= b.length) return b; const o = new AudioBuffer({ length: Math.max(1, n), numberOfChannels: 1, sampleRate: b.sampleRate }); o.copyToChannel(b.getChannelData(0).subarray(from, from + n) as Float32Array<ArrayBuffer>, 0); return o; }

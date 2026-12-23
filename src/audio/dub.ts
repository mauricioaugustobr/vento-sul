// Recorded speech. All spoken lines are in Brazilian Portuguese; the clips sit in a few packs that are fetched when a chapter needs them.

interface Index { packs: string[]; /** clip: pack, first byte, bytes, milliseconds */ l: Record<string, [number, number, number, number]> }
/** FNV-1a: the same function runs in tools/voz to name the clips. */
export function key(who: string, text: string): string { let h = 0x811c9dc5; const s = who + '|' + text; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }

export class Dub {
  private ix: Index | null = null; private packs = new Map<number, Promise<ArrayBuffer | null>>(); private clips = new Map<string, Promise<AudioBuffer | null>>(); base: string;
  constructor(base = './vozes/') { this.base = base; }
  async load() { try { const r = await fetch(this.base + 'index.json'); if (r.ok) this.ix = (await r.json()) as Index; } catch { /* the game works without voices */ } }
  /** Seconds the recording lasts, or 0 when there is none. */
  secs(who: string, text: string): number { const c = this.ix?.l[key(who, text)]; return c ? c[3] / 1000 : 0; }
  private pack(i: number): Promise<ArrayBuffer | null> { let p = this.packs.get(i); if (!p) { p = fetch(this.base + this.ix!.packs[i]).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => { this.packs.delete(i); return null; }); this.packs.set(i, p); } return p; }
  /** Fetches a whole pack before its first line is needed. */
  prepare(name: string) { const i = this.ix?.packs.findIndex((p) => p.startsWith(name)) ?? -1; if (i >= 0) void this.pack(i); }
  clip(c: BaseAudioContext, who: string, text: string): Promise<AudioBuffer | null> | null {
    const k = key(who, text), e = this.ix?.l[k]; if (!e) return null; let q = this.clips.get(k); if (!q) { q = this.pack(e[0]).then((b) => (b ? c.decodeAudioData(b.slice(e[1], e[1] + e[2])) : null)).catch(() => null); this.clips.set(k, q); if (this.clips.size > 40) this.clips.delete(this.clips.keys().next().value!); } return q;
  }
}

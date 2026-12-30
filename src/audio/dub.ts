// Recorded speech. All spoken lines are in Brazilian Portuguese; the clips sit in a few packs that are fetched when a chapter needs them.

interface Index { packs: string[]; /** clip: pack, first byte, bytes, milliseconds */ l: Record<string, [number, number, number, number]> }
/** FNV-1a: the same function runs in tools/voz to name the clips. */
export function key(who: string, text: string): string { let h = 0x811c9dc5; const s = who + '|' + text; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }

export class Dub {
  private ix: Index | null = null;
  private loading?: Promise<void>;
  private prepared = new Set<string>();
  private packs = new Map<number, Promise<ArrayBuffer | null>>();
  private clips = new Map<string, Promise<AudioBuffer | null>>();
  base: string;
  constructor(base = './vozes/') { this.base = base; }

  // Revalidate on first use. A new release can change offsets inside a pack
  // without changing its filename. Keep successful data in memory thereafter.
  private fetch(file: string) {
    return fetch(this.base + file, { cache: 'no-cache', signal: AbortSignal.timeout?.(20000) });
  }
  load(): Promise<void> {
    return this.loading ??= this.fetch('index.json').then(async r => {
      if (!r.ok) return;
      const ix = await r.json() as Index;
      if (Array.isArray(ix?.packs) && ix.l) this.ix = ix;
    }).catch(() => { /* offline */ }).finally(() => { if (!this.ix) this.loading = undefined; });
  }
  /** Seconds the recording lasts, or 0 when there is none. */
  secs(who: string, text: string): number { const c = this.ix?.l[key(who, text)]; return c ? c[3] / 1000 : 0; }
  private pack(i: number): Promise<ArrayBuffer | null> {
    let p = this.packs.get(i);
    if (!p) {
      p = this.fetch(this.ix!.packs[i]).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
      this.packs.set(i, p);
      void p.then(b => { if (!b && this.packs.get(i) === p) this.packs.delete(i); });
    }
    return p;
  }
  /** May be called every frame near a shop, even while the index is loading.
   * Preload only once. A failed preload is retried when someone speaks. */
  prepare(name: string) {
    if (this.prepared.has(name)) return;
    this.prepared.add(name);
    void this.load().then(() => {
      const i = this.ix?.packs.indexOf(name + '.bin') ?? -1;
      if (i >= 0) void this.pack(i);
    });
  }
  clip(c: BaseAudioContext, who: string, text: string): Promise<AudioBuffer | null> | null {
    if (!this.ix) return this.load().then(() => this.ix ? this.clip(c, who, text) : null);
    const k = key(who, text), e = this.ix.l[k];
    if (!e) return null;
    const previous = this.clips.get(k);
    if (previous) return previous;
    const [i, offset, bytes] = e, pack = this.pack(i);
    const clip = pack.then(async b => {
      if (!b) return null;
      try {
        if (offset + bytes <= b.byteLength) return await c.decodeAudioData(b.slice(offset, offset + bytes));
      } catch { /* invalid or incomplete download */ }
      if (this.packs.get(i) === pack) this.packs.delete(i);
      return null;
    });
    this.clips.set(k, clip);
    if (this.clips.size > 40) this.clips.delete(this.clips.keys().next().value!);
    void clip.then(b => { if (!b && this.clips.get(k) === clip) this.clips.delete(k); });
    return clip;
  }
}

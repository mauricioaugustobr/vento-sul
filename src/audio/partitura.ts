/** Beat positions start at zero. Simultaneous notes share a row, independent voices may overlap. */
export interface Partitura {
  titulo: string;
  autor: string;
  edicao: string;
  fonte: string;
  bpm: number;
  /** [start in beats, duration in beats, ...MIDI pitches] */
  notas: number[][];
  /** [start in beats, line to sing] */
  versos?: [number, string][];
}
export const duracao = (p: Partitura) => p.notas.reduce((t, n) => Math.max(t, n[0] + n[1]), 0);
export const segundos = (p: Partitura) => duracao(p) * 60 / p.bpm;
export function linha(p: Partitura, beat: number) {
  const versos = p.versos ?? [];
  const i = versos.findLastIndex(([a]) => beat >= a);
  const fim = versos[i + 1]?.[0] ?? duracao(p);
  const inicio = versos[i]?.[0] ?? 0;
  const parte = i < 0 ? 0 : Math.min(1, Math.max(0, (beat - inicio) / (fim - inicio)));
  return { i, atual: versos[i]?.[1] ?? '', proxima: versos[i + 1]?.[1] ?? '', parte };
}

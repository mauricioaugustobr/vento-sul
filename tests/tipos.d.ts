declare module '*/extract.mjs' { export function collect(): { texts: { t: [string, string, string]; at: string; who?: string }[]; lines: { who: string; t: string[]; at: string }[]; loose: string[]; clash: unknown[] }; }
declare module '*/dicionarios.mjs' { export function check(l: string): string[]; export function langs(): string[]; }
declare module '*/linhas.mjs' { export const lines: { k: string; pack: string; who: string; text: string }[]; }

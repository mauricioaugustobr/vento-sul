// Graphics cards turn pow() of a negative number into "not a number", and the bloom then paints it as a coloured glow.
// Software renderers hide the mistake, so the shader text itself is checked.
import { describe, expect, it } from 'vitest';
import * as G from '../src/gfx/glsl.ts';

const src = (Object.entries(G) as [string, unknown][]).filter((e) => typeof e[1] === 'string') as [string, string][];
/** First argument of every call of `f`. */
function bases(s: string, f: string): string[] { const out: string[] = []; for (let i = s.indexOf(f + '('); i >= 0; i = s.indexOf(f + '(', i + 1)) { if (/\w/.test(s[i - 1] ?? '')) continue; let d = 0, j = i + f.length; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') d--; else if (s[j] === ',' && d === 1) break; } out.push(s.slice(i + f.length + 1, j)); } return out; }

describe('shaders', () => {
  it('nunca eleva um número que pode ser negativo', () => {
    const bad = src.flatMap(([n, s]) => bases(s, 'pow').filter((b) => !/^(vec3\()?(max|abs|clamp)\(/.test(b)).map((b) => `${n}: pow(${b}`)); expect([...new Set(bad)]).toEqual([]);
  });
  it('limita o que é interpolado na borda dos triângulos', () => { expect(G.OBJ_FRAG).toContain('s.ao=clamp(vC.a,0.,1.)'); expect(G.OBJ_FRAG).toContain('s.a=max(vC.rgb,0.)'); expect(G.OBJ_FRAG).toMatch(/s\.r=clamp\(vB\.x/); });
  it('não deixa número inválido chegar ao brilho da tela', () => { expect(G.COMMON).toMatch(/vec3 applyFog[\s\S]*return min\(max\(vec3\(0\.\),mix/); expect(G.DOWN_FRAG).toContain('min(max(texture('); });
});

// Graphics cards turn pow() of a negative number into "not a number", and the bloom then paints it as a coloured glow.
// Software renderers hide the mistake, so the shader text itself is checked.
import { describe, expect, it } from 'vitest';
import * as G from '../src/gfx/glsl.ts';
import { MARKER_FRAG } from '../src/gfx/marker.ts';
import { Contact } from '../src/gfx/contact.ts';
import { U } from '../src/gfx/materials.ts';
import { MODEL } from '../src/physics/specs.ts';
import { Env, type Weather } from '../src/world/env.ts';
import { Sea } from '../src/world/sea.ts';
import type { Terrain } from '../src/world/terrain.ts';

const src = (Object.entries(G) as [string, unknown][]).filter((e) => typeof e[1] === 'string') as [string, string][];
src.push(['MARKER_FRAG', MARKER_FRAG]);
/** First argument of every call of `f`. */
function bases(s: string, f: string): string[] { const out: string[] = []; for (let i = s.indexOf(f + '('); i >= 0; i = s.indexOf(f + '(', i + 1)) { if (/\w/.test(s[i - 1] ?? '')) continue; let d = 0, j = i + f.length; for (; j < s.length; j++) { if (s[j] === '(') d++; else if (s[j] === ')') d--; else if (s[j] === ',' && d === 1) break; } out.push(s.slice(i + f.length + 1, j)); } return out; }

describe('shaders', () => {
  it('mantém o topo do marcador transparente mesmo se o pixel ultrapassa a borda com MSAA', () => {
    expect(MARKER_FRAG).toContain('h=clamp(vS.y,0.,1.)');
    expect(MARKER_FRAG).toContain('pow(max(0.,1.-h),2.2)');
    expect(MARKER_FRAG).toContain('a=clamp(a*uMk.y*far,0.,1.)');
  });
  it('nunca eleva um número que pode ser negativo', () => {
    const bad = src.flatMap(([n, s]) => bases(s, 'pow').filter((b) => !/^(vec3\()?(max|abs|clamp)\(/.test(b)).map((b) => `${n}: pow(${b}`)); expect([...new Set(bad)]).toEqual([]);
  });
  it('limita o que é interpolado na borda dos triângulos', () => { expect(G.OBJ_FRAG).toContain('s.ao=clamp(vC.a,0.,1.)'); expect(G.OBJ_FRAG).toContain('s.a=max(vC.rgb,0.)'); expect(G.OBJ_FRAG).toMatch(/s\.r=clamp\(vB\.x/); });
  it('não deixa número inválido chegar ao brilho da tela', () => { expect(G.COMMON).toMatch(/vec3 applyFog[\s\S]*return min\(max\(vec3\(0\.\),mix/); expect(G.DOWN_FRAG).toContain('min(max(texture('); });
});

describe('luz e sombra nas ruas', () => {
  it('conserva a luz quente no horizonte nublado e a luz fria na sombra', () => {
    const env = new Env(new Sea({} as Terrain));
    env.frozen = true;
    env.setTime(17.5);
    env.set('nublado', true);
    env.update(.016, 12);
    expect(U.uHor.value.x).toBeGreaterThan(U.uHor.value.z);
    expect(U.uAmbT.value.z).toBeGreaterThan(U.uAmbT.value.x);
    const glow = U.uGlow.value.length();
    env.set('temporal', true);
    env.update(.016, 13);
    expect(U.uGlow.value.length()).toBeLessThan(glow);
  });

  it('mantém as cores válidas durante o ciclo diário, inclusive com relâmpagos', () => {
    const env = new Env(new Sea({} as Terrain));
    env.frozen = true;
    for (const w of ['limpo', 'nublado', 'neblina', 'chuva', 'temporal'] as Weather[]) {
      env.set(w, true);
      for (let h = 0; h < 24; h += .5) {
        env.setTime(h);
        env.flash = w === 'temporal' && h === 12 ? 1 : 0;
        env.update(.016, h * 75);
        const values = [U.uZen, U.uHor, U.uGlow, U.uSunC, U.uAmbT, U.uAmbS, U.uAmbB, U.uAtm, U.uCloud].flatMap(u => u.value.toArray());
        expect(values.every(v => Number.isFinite(v) && v >= 0), w + ' ' + h).toBe(true);
        expect(U.uSun.value.length()).toBeCloseTo(1);
        if (h === 0) expect(U.uGlow.value.length()).toBe(0);
      }
    }
  });

  it('preserva detalhes dos carros e a profundidade da pista longe da origem', () => {
    // WebGL usa float32. No km 100, somar 2 mm ao mundo antes de subtrair
    // a câmera já basta para fundir uma lente com a carroceria.
    const f = Math.fround, km = f(100_000), eye = f(km - 4), lens = f(.002);
    expect(f(km + lens)).toBe(km);
    expect(f(lens + f(km - eye)) - f(km - eye)).toBeCloseTo(lens, 6);
    expect(G.OBJ_VERT).toContain('R*pos+(M[3].xyz-cameraPosition)');
    for (const stage of [G.GROUND_VERT, G.TERRAIN_VERT, G.LEAF_VERT, G.WATER_VERT, G.SIGN_VERT, G.GRASS_VERT, G.SPR_VERT]) {
      expect(stage).toContain('mat3(viewMatrix)*(p-cameraPosition)');
      expect(stage).toContain('gl_Position=worldClip(');
    }
  });

  it('encaixa a sombra nos eixos e limpa os pneus quando um pedestre reutiliza a vaga', () => {
    const contact = new Contact(1), m = MODEL.vendaval;
    const tire = contact.mesh.geometry.getAttribute('iTire');
    contact.begin();
    contact.add(0, 0, 0, m.W / 2 - .12, m.L / 2 - .16, 0, .42, .8, 0, 0, m);
    contact.flush();
    expect(tire.getX(0)).toBeCloseTo(m.track!);
    expect(tire.getY(0)).toBeCloseTo(m.axles![0]);
    expect(tire.getZ(0)).toBeCloseTo(m.axles![1]);
    expect(tire.getW(0)).toBeGreaterThan(0);
    contact.begin();
    contact.add(0, 0, 0, .14, .1, 0, .42, .78);
    contact.flush();
    expect(tire.getW(0)).toBe(0);
  });
});

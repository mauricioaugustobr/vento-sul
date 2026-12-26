import { expect, it } from 'vitest';
import { sceneSamples } from '../src/gfx/samples.ts';

it('uses supported coverage samples at desktop walking resolutions without exceeding the extra memory budget', () => {
  expect(sceneSamples([4], 0, true, 794 * 446)).toBe(4);
  expect(sceneSamples([4, 2], 0, true, 1632 * 918)).toBe(4);
  expect(sceneSamples([4, 2], 0, true, 1920 * 1080)).toBe(2);
  expect(sceneSamples([4], 0, true, 1920 * 1080)).toBe(0);
  expect(sceneSamples([4, 2], 0, true, 3840 * 2160)).toBe(0);
});

it('leaves light mobile presets on the edge filter and never requests unsupported MSAA', () => {
  expect(sceneSamples([4], 0, false, 800 * 400)).toBe(0);
  expect(sceneSamples([4, 2], 4, true, 3840 * 2160)).toBe(4);
  expect(sceneSamples([8, 2], 4, false, 1440 * 720)).toBe(2);
  expect(sceneSamples([], 4, true, 1280 * 720)).toBe(0);
});

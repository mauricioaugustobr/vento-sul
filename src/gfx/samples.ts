/** WebGL requires a sample count supported by both the HDR colour and depth
 * buffers. On desktop, use spare memory at reduced resolutions for coverage.
 * Keep a full-screen resize from allocating an oversized multisample target. */
export function sceneSamples(supported: number[], requested: number, desktop: boolean, pixels: number) {
  const limit = requested || (desktop ? 4 : 0);
  // 8 bytes of RGBA16F and 4 of depth per sample. High and ultra already
  // budget for their own MSAA, the lighter presets get at most 76.8 MB extra.
  let best = 0;
  for (const n of supported) {
    if (n >= 2 && n <= limit && n > best && (requested || pixels * n <= 6_400_000)) best = n;
  }
  return best;
}

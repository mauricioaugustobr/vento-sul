// Lookdev contact-sheet renderer for character faces in the real WebGL2 engine.
// Usage: node tools/people/lookdev.mjs [tag=base] [ids=teo,nando] [--expr]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const outDir = join(here, '.cache/qa/lookdev');
mkdirSync(outDir, { recursive: true });

const args = process.argv.slice(2);
const exprMode = args.includes('--expr');
const positional = args.filter(a => !a.startsWith('--'));
const tag = positional[0] ?? 'base';
const ids = (positional[1] ?? 'teo,nando').split(',').filter(Boolean);

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = exprMode ? 5214 : 5213;
const CDP_PORT = exprMode ? 9230 : 9229;
const W = 540, H = 540;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function waitUrl(u, tries = 80) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(u); if (r.ok) return r; } catch {}
    await sleep(250);
  }
  throw new Error('Timeout waiting for ' + u);
}

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map();
    ws.addEventListener('message', ev => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
      } else if (m.method === 'Runtime.consoleAPICalled') {
        const txt = (m.params.args ?? []).map(a => a.value ?? a.description ?? '').join(' ');
        if (txt && !txt.includes('vite')) console.log('[page]', txt.slice(0, 600));
      } else if (m.method === 'Runtime.exceptionThrown') {
        console.error('[page error]', m.params.exceptionDetails?.exception?.description ?? m.params.exceptionDetails?.text);
      }
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  }
  async screenshot() {
    const r = await this.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
    return Buffer.from(r.data, 'base64');
  }
  close() { this.ws.close(); }
}

function shotsFor(id) {
  const baseActor = { id, x: 0, y: 0, z: 0, yaw: 0, n: 60, t: 3, set: { blinkT: 5, glT: 9, mood: 0, calm: 0 } };
  if (exprMode) {
    return [
      { label: 'Repouso', list: [baseActor], cam: { head: { az: 0.14, el: -0.02, d: 0.56, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
      { label: 'Sorriso ("Prazer, Dona Zefa!")', list: [{ ...baseActor, fala: { texto: 'Prazer, Dona Zefa! Que alegria te ver!', at: 0.35 } }], cam: { head: { az: 0.18, el: -0.02, d: 0.56, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
      { label: 'Firmeza / Raiva ("Não está à venda!")', list: [{ ...baseActor, fala: { texto: 'O hangar não está à venda! Larga isso agora!', at: 0.45 } }], cam: { head: { az: 0.18, el: -0.02, d: 0.56, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
      { label: 'Pergunta ("Que verdade?")', list: [{ ...baseActor, fala: { texto: 'Que verdade? Como assim falha do piloto?!', at: 0.32 } }], cam: { head: { az: 0.18, el: -0.02, d: 0.56, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
      { label: 'Tristeza ("Eu devia ter vindo antes...")', list: [{ ...baseActor, fala: { texto: 'Eu sei, Zefa... Eu devia ter vindo antes.', at: 0.50 } }], cam: { head: { az: 0.18, el: -0.02, d: 0.56, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
      { label: 'Vogal Aberta ("Ah! Olha!")', list: [{ ...baseActor, fala: { texto: 'Ah! Olha só quem apareceu!', at: 0.12 } }], cam: { head: { az: 0.12, el: -0.02, d: 0.48, y: -0.03 }, fov: 26, h: 10.6, fundo: 0x263544 } },
      { label: 'Bico / "U" ("Tudo bem?")', list: [{ ...baseActor, fala: { texto: 'Uau, tudo bem por aí?', at: 0.18 } }], cam: { head: { az: 0.28, el: -0.02, d: 0.48, y: -0.03 }, fov: 26, h: 10.6, fundo: 0x263544 } },
      { label: 'Firmeza 3/4 (Pôr do sol)', list: [{ ...baseActor, fala: { texto: 'Vocês ouviram! Deixa a antena e vai embora!', at: 0.40 } }], cam: { head: { az: 0.56, el: -0.02, d: 0.58, y: -0.02 }, fov: 28, h: 16.9, fundo: 0x263544 } },
    ];
  }
  return [
    { label: 'Frente (Manhã)', list: [baseActor], cam: { head: { az: 0.0, el: -0.02, d: 0.56, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
    { label: '3/4 Esq (Manhã)', list: [baseActor], cam: { head: { az: 0.58, el: -0.02, d: 0.58, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
    { label: 'Perfil 90° (Manhã)', list: [baseActor], cam: { head: { az: 1.46, el: -0.01, d: 0.60, y: -0.02 }, fov: 28, h: 10.6, fundo: 0x263544 } },
    { label: 'Macro Olhos/Boca', list: [baseActor], cam: { head: { az: 0.22, el: -0.01, d: 0.36, y: -0.015 }, fov: 26, h: 10.6, fundo: 0x263544 } },
    { label: 'Pôr do Sol (SSS)', list: [baseActor], cam: { head: { az: 0.46, el: -0.02, d: 0.58, y: -0.02 }, fov: 28, h: 17.25, fundo: 0x263544 } },
    { label: 'Nublado / Sombra', list: [baseActor], cam: { head: { az: 0.28, el: -0.02, d: 0.58, y: -0.02 }, fov: 28, h: 12.2, weather: 'nublado', fundo: 0x263544 } },
    { label: 'Noite (Lâmpada)', list: [baseActor], cam: { head: { az: 0.28, el: -0.02, d: 0.58, y: -0.02 }, fov: 28, h: 21.5, lamp: [0.65, 2.05, 0.85, 7, 2.2, 1.85, 1.4], fundo: 0x101620 } },
    { label: '3/4 Dir (Estúdio)', list: [baseActor], cam: { head: { az: -0.56, el: -0.02, d: 0.58, y: -0.02 }, fov: 28, h: 10.2, fundo: 0x263544 } },
  ];
}

const vite = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const userDataDir = join(outDir, `_chrome_profile_${PORT}`);
rmSync(userDataDir, { recursive: true, force: true });
let chrome, cdp;
try {
  await waitUrl(`http://127.0.0.1:${PORT}/dev/people.html`);
  chrome = spawn(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu-sandbox',
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${userDataDir}`,
    `--window-size=${W},${H}`,
    'about:blank',
  ], { stdio: 'ignore' });
  const pages = await (await waitUrl(`http://127.0.0.1:${CDP_PORT}/json`)).json();
  const target = pages.find(p => p.type === 'page') ?? pages[0];
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  cdp = new CDP(ws);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/dev/people.html` });
  await sleep(900);
  await cdp.eval(`new Promise((res, rej) => { const t0 = Date.now(); const tick = () => window.ready ? res(true) : Date.now() - t0 > 60000 ? rej('timeout') : setTimeout(tick, 150); tick(); })`);

  for (const id of ids) {
    const shots = shotsFor(id);
    const cols = 4, rows = Math.ceil(shots.length / cols), pad = 12, headH = 54, labelH = 26;
    const cellW = W, cellH = H + labelH;
    const totalW = cols * cellW + (cols + 1) * pad;
    const totalH = headH + rows * cellH + (rows + 1) * pad;
    const composites = [];
    let svg = `<svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#101820"/>`;
    svg += `<text x="16" y="37" font-family="Segoe UI, Arial" font-weight="700" font-size="26" fill="#F4F0E8">Lookdev / ${id.toUpperCase()} — ${tag}${exprMode ? ' (Expressões)' : ''}</text>`;
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      await cdp.eval(`window.scene(${JSON.stringify(s.list)}, ${JSON.stringify(s.cam)})`);
      await sleep(40);
      const png = await cdp.screenshot();
      const col = i % cols, row = Math.floor(i / cols);
      const left = pad + col * (cellW + pad), top = headH + pad + row * (cellH + pad);
      composites.push({ input: png, left, top: top + labelH });
      svg += `<text x="${left + 4}" y="${top + 19}" font-family="Segoe UI, Arial" font-weight="600" font-size="16" fill="#D4DFE8">${s.label}</text>`;
    }
    const outFile = join(outDir, `${id}-${tag}${exprMode ? '-expr' : ''}.png`);
    await sharp(Buffer.from(svg + '</svg>')).composite(composites).png().toFile(outFile);
    console.log('Saved', outFile);
  }
} finally {
  try { cdp?.close(); } catch {}
  try { chrome?.kill(); } catch {}
  try { vite?.kill(); } catch {}
  await sleep(300);
  try { rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}
